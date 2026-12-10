"""Build the offline host from the game sources and the pinned nodejs-mobile runtime."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
MOBILE = ROOT / "mobile"
CACHE = ROOT / ".cache/mobile-host"
DIST = ROOT / "dist/mobile-host"
GAME = ROOT / "design/flow-v1"
HASHES = {
    "android": "bd7321eaa1a7602fbe0bb87302df2d79d87835cf4363fbdd17c350dbb485c2af",
    "ios": "8c5ca3a0d1e38de7f182a5642593e82593b820efd375a14b3ecafc4bcfee620e",
}


def run(*args):
    subprocess.run([str(arg) for arg in args], check=True)


def runtime(target):
    name = f"nodejs-mobile-v18.20.4-{target}.zip"
    archive = CACHE / name
    if not archive.exists():
        urllib.request.urlretrieve("https://github.com/nodejs-mobile/nodejs-mobile/releases/download/v18.20.4/" + name, archive)
    if hashlib.sha256(archive.read_bytes()).hexdigest() != HASHES[target]:
        raise RuntimeError(f"Runtime checksum mismatch: {archive}")
    with zipfile.ZipFile(archive) as package:
        package.extractall(CACHE / target)
    return CACHE / target


def game_files():
    # Reuse the release file list without generating a separate desktop release.
    names = json.loads(subprocess.check_output(["node", str(GAME/"tools/build-release.cjs"), "--list"], encoding="utf-8"))
    for name in names:
        if Path(name).suffix in {".js",".css",".html",".webp",".png",".svg",".json",".woff",".woff2",".ttf",".txt",".cjs"}:
            yield GAME/name, name
    yield MOBILE/"host.cjs", "host.cjs"
    for notice in sorted((MOBILE/"licenses").glob("*.txt")):
        yield notice, "licenses/"+notice.name


def build_android(args, files):
    sdk = Path(args.android_sdk)
    tools = sorted((sdk/"build-tools").iterdir())[-1]
    ndk = sorted((sdk/"ndk").iterdir())[-1]
    toolchain = next((ndk/"toolchains/llvm/prebuilt").iterdir())
    android = sorted((sdk/"platforms").glob("android-*/android.jar"))[-1]
    source = MOBILE/"android"
    work = CACHE/"apk"
    work.mkdir(exist_ok=True)
    libs = runtime("android")
    for directory in ("classes","dex","assets"):
        (work/directory).mkdir(exist_ok=True)
    with zipfile.ZipFile(work/"assets/game.zip","w",zipfile.ZIP_DEFLATED) as game:
        for file, name in files:
            game.write(file,name)
    win = os.name == "nt"
    suffix = ".exe" if win else ""
    batch = ".bat" if win else ""
    javac = shutil.which("javac")
    if not javac: raise RuntimeError("Install JDK 17 or newer")
    run(javac,"--release","8","-encoding","UTF-8","-classpath",android,"-d",work/"classes",source/"RingActivity.java")
    run(tools/("d8"+batch),"--min-api","26","--lib",android,"--output",work/"dex",*sorted((work/"classes").rglob("*.class")))
    apk = work/"base.apk"
    run(tools/("aapt2"+suffix),"link","-I",android,"--manifest",source/"AndroidManifest.xml","-A",work/"assets","-o",apk)
    with zipfile.ZipFile(apk,"a",zipfile.ZIP_DEFLATED) as package:
        package.write(work/"dex/classes.dex","classes.dex")
        for abi, target in [("arm64-v8a","aarch64-linux-android"),("x86_64","x86_64-linux-android"),("armeabi-v7a","arm-linux-androideabi")]:
            clang_target = "armv7a-linux-androideabi" if abi == "armeabi-v7a" else target
            library = libs/"bin"/abi/"libnode.so"
            out = work/abi/"libring.so"
            out.parent.mkdir(exist_ok=True)
            run(toolchain/"bin"/("clang++"+suffix),"--target="+clang_target+"26","-std=c++17","-O2","-shared","-fPIC",
                "-I"+str(libs/"include/node"),source/"start.cpp",library,"-Wl,-z,max-page-size=16384","-o",out)
            for lib in (library, out, toolchain/"sysroot/usr/lib"/target/"libc++_shared.so"):
                package.write(lib,"lib/"+abi+"/"+lib.name)
    aligned = work/"aligned.apk"
    run(tools/("zipalign"+suffix),"-f","4",apk,aligned)
    # Only a local test key is created. Store distribution uses its own signing identity.
    key = CACHE/"ring-test.jks"
    if not key.exists():
        run("keytool","-genkeypair","-keystore",key,"-storepass","android","-keypass","android","-alias","ring",
            "-keyalg","RSA","-keysize","2048","-validity","3650","-dname","CN=Guobao LAN Test")
    dest = DIST/"guobao-hotspot.apk"
    run(tools/("apksigner"+batch),"sign","--ks",key,"--ks-pass","pass:android","--out",dest,aligned)
    run(tools/("apksigner"+batch),"verify",dest)
    return dest


def build_ios(args, files):
    framework = runtime("ios")/"NodeMobile.xcframework/ios-arm64"
    app = CACHE/"ipa/Payload/GuobaoRing.app"
    app.mkdir(parents=True,exist_ok=True)
    shutil.copytree(framework/"NodeMobile.framework",app/"Frameworks/NodeMobile.framework",dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns("Headers","Modules","_CodeSignature"))
    shutil.copyfile(MOBILE/"ios/Info.plist",app/"Info.plist")
    for file,name in files:
        target = app/"game"/name
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(file,target)
    sdk = Path(args.ios_sdk or subprocess.check_output(["xcrun","--sdk","iphoneos","--show-sdk-path"],text=True).strip()).resolve()
    frameworks = sdk/"System/Cryptexes/OS/System/Library/Frameworks"
    webkit = ["-F",frameworks] if frameworks.exists() else []
    llvm = Path(args.llvm) if args.llvm else None
    obj = CACHE/"ios-host.o"
    run(llvm/"clang" if llvm else "clang","-target","arm64-apple-ios15.0","-isysroot",sdk,"-F",framework,*webkit,
        "-fobjc-arc","-fblocks","-Oz","-c",MOBILE/"ios/main.m","-o",obj)
    linker = [llvm/"ld.lld","-flavor","darwin"] if llvm else ["xcrun","ld"]
    run(*linker,"-arch","arm64","-platform_version","ios","15.0","16.5","-syslibroot",sdk,"-F",framework,*webkit,
        "-framework","NodeMobile","-framework","UIKit","-framework","Foundation","-framework","WebKit","-framework","CoreGraphics",
        "-lobjc","-lSystem","-rpath","@executable_path/Frameworks",obj,"-o",app/"GuobaoRing")
    dest = DIST/"guobao-hotspot-ios-unsigned.ipa"
    with zipfile.ZipFile(dest,"w",zipfile.ZIP_DEFLATED) as archive:
        for file in sorted(app.rglob("*")):
            if not file.is_file(): continue
            entry = zipfile.ZipInfo(file.relative_to(app.parents[1]).as_posix())
            entry.create_system = 3
            entry.external_attr = (0o100755 if file.name in {"GuobaoRing","NodeMobile"} else 0o100644) << 16
            archive.writestr(entry,file.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    return dest


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("target",choices=["android","ios","both"])
    parser.add_argument("--android-sdk",default=os.getenv("ANDROID_HOME") or os.getenv("ANDROID_SDK_ROOT"))
    parser.add_argument("--ios-sdk",help="Optional local iPhoneOS SDK path")
    parser.add_argument("--llvm",help="Optional LLVM bin directory for a cross-build")
    args = parser.parse_args()
    CACHE.mkdir(parents=True,exist_ok=True)
    DIST.mkdir(parents=True,exist_ok=True)
    files = list(game_files())
    if args.target in ("android","both"):
        print(build_android(args,files),flush=True)
    if args.target in ("ios","both"):
        print(build_ios(args,files),flush=True)
