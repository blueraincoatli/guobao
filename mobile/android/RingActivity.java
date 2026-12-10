package game.guobao.ring;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.widget.TextView;
import org.json.JSONArray;
import java.io.*;
import java.net.*;
import java.nio.file.Files;
import java.util.*;
import java.util.zip.*;

public class RingActivity extends Activity {
    private static boolean started;
    private static volatile String failure;
    private static native int launch(String script, String ready, String addresses);
    private File ready, addresses;
    private WebView web;
    private TextView status;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        ready = new File(getCacheDir(), "listening");
        addresses = new File(getCacheDir(), "addresses.json");
        status = new TextView(this);
        status.setPadding(30,60,30,30);
        status.setText("正在启动本机拳赛服务…");
        setContentView(status);
        if (!started) {
            started = true;
            ready.delete();
            new Thread(() -> {
                try {
                    File game = gameDirectory();
                    System.loadLibrary("node");
                    System.loadLibrary("ring");
                    launch(new File(game,"host.cjs").getPath(),ready.getPath(),addresses.getPath());
                    failure = "房间服务已停止";
                } catch (Throwable e) { failure = e.toString(); }
            }, "game-host").start();
        }
        waitForRoom(0);
    }

    private File gameDirectory() throws Exception {
        long version = getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
        File root = new File(getFilesDir(), "game-" + version);
        if (new File(root, "host.cjs").isFile()) return root;
        File staging = Files.createTempDirectory(getFilesDir().toPath(), "game-install-").toFile();
        unpack(staging);
        if (!new File(staging, "host.cjs").isFile() || !staging.renameTo(root))
            throw new IOException("游戏资源安装失败");
        return root;
    }

    private void unpack(File root) throws IOException {
        try (ZipInputStream zip = new ZipInputStream(getAssets().open("game.zip"))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if (entry.isDirectory()) continue;
                File file = new File(root,entry.getName());
                if (!file.getCanonicalPath().startsWith(root.getCanonicalPath()+File.separator)) throw new IOException("资源路径无效");
                file.getParentFile().mkdirs();
                try (FileOutputStream out = new FileOutputStream(file)) {
                    byte[] buffer = new byte[32768]; int length;
                    while ((length = zip.read(buffer)) != -1) out.write(buffer,0,length);
                }
            }
        }
    }
    @Override public void onResume() {
        super.onResume();
        JSONArray ips = new JSONArray();
        try {
            for (NetworkInterface nic : Collections.list(NetworkInterface.getNetworkInterfaces()))
                for (InetAddress ip : Collections.list(nic.getInetAddresses()))
                    if (ip instanceof Inet4Address && ip.isSiteLocalAddress()) ips.put(ip.getHostAddress());
        } catch (Exception ignored) { /* 页面也允许手动填写网关地址。 */ }
        try {
            File temp = new File(getCacheDir(),"addresses.tmp");
            Files.write(temp.toPath(), ips.toString().getBytes("UTF-8"));
            temp.renameTo(addresses);
        } catch (IOException e) { failure = e.toString(); }
    }
    private void waitForRoom(int attempt) {
        if (isFinishing() || isDestroyed()) return;
        if (failure != null || attempt > 300) { status.setText("启动失败，请重新打开应用。\n"+(failure == null ? "服务启动超时" : failure)); return; }
        if (ready.isFile()) {
            try {
                String port = new String(Files.readAllBytes(ready.toPath()),"UTF-8").trim();
                int number = Integer.parseInt(port);
                web = new WebView(this);
                web.getSettings().setJavaScriptEnabled(true);
                web.getSettings().setDomStorageEnabled(true);
                web.getSettings().setAllowFileAccess(false);
                web.setWebViewClient(new WebViewClient());
                web.setWebChromeClient(new WebChromeClient());
                setContentView(web);
                web.loadUrl("http://127.0.0.1:"+number+"/event.html");
            } catch(Exception e) { status.setText("无法打开拳赛："+e); }
        } else status.postDelayed(() -> waitForRoom(attempt+1),100);
    }
    @Override protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
