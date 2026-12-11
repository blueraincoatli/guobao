# 手机局域网拳赛

一部手机运行房间，其余人用安卓或 iPhone 的浏览器加入。所有游戏页面、二维码、卡牌图片和对局规则都在房主安装包里。玩的时候可以没有电脑和互联网。

## 第一次安装

- **安卓房主**将 [APK](../dist/mobile-host/guobao-hotspot.apk) 传到手机，在系统安装器中打开。试玩包使用本地测试签名，支持 Android 8 及以上。
- **iPhone 房主**使用 [iOS 房主包](../dist/mobile-host/guobao-hotspot-ios-unsigned.ipa)。这是供个人开发签名的 arm64 IPA，最低 iOS 15。可以在已配置的 AltStore Classic 中，从「My Apps」点加号导入，用自己的 Apple ID 签名安装。第一次配置 AltStore Classic、启用开发者模式或以后刷新个人签名，按其安装说明操作。当前没有 TestFlight 邀请。[AltStore Classic 安装说明](https://faq.altstore.io/altstore-classic/how-to-install-altstore-classic)
- **朋友**只需要手机浏览器。如果两部手机都提前安装了房主端，出门时可以任选一部建房。

## 现场开一场

1. 有 Wi-Fi 时，所有人连同一个能让设备互访的 Wi-Fi。没有路由器时，房主开个人热点，让朋友先在系统设置里连上。热点密码由房主分享。
2. 房主打开「义体过保拳赛」，输入称呼，选「参赛」或「观战」，点「创建赛事」。iOS 如果询问本地网络权限，请允许。
3. 在「邀请朋友」里展示二维码。朋友用系统相机扫码，输入各自的称呼，就能参赛或观战。房主已经在房内。
4. 等所有选手入场，房主点「开始单循环赛」。每场两人分别组牌，双方装配就绪后自动开赛，其他人看到公共棋盘。每对选手交手一次，胜者 3 分，平局各 1 分。4 人共 6 场，6 人共 15 场。

房主应用在比赛期间保持前台和亮屏。房主关闭应用或被系统中断后，在同一部手机重新打开即可恢复本届赛程、积分和最近确认的一手。选手用原浏览器打开同一地址，双方回到座位后继续。保留应用数据和浏览器存储，使用原来的网络地址和端口。

扫码后页面打不开时，先核对二维码下的 IP。热点模式可以在朋友手机的 Wi-Fi 详情里查看「路由器」或「网关」，在房主的「邀请朋友」里选「手动填写」，输入该地址后再扫。普通 Wi-Fi 应填写**房主手机在该 Wi-Fi 的 IP**。开启客户端隔离的访客 Wi-Fi 可能禁止设备互访，这时可以改用个人热点。

## 从源码构建

构建脚本使用与桌面版相同的发布文件清单，并校验 nodejs-mobile v18.20.4 运行库的 SHA-256。需要 Python 3、Node.js 和对应平台工具链。首次下载构建依赖时需要联网。

- 安卓需要 JDK 17+、Android SDK（含平台、build-tools 和 NDK）。运行 `python mobile/build.py android --android-sdk <SDK目录>`。本地试玩签名保存在未纳入版本管理的 `.cache/mobile-host`。
- macOS 安装 Xcode 后运行 `python3 mobile/build.py ios` 生成待签名 IPA。交叉编译可通过 `--ios-sdk`、`--llvm` 指定 iPhoneOS SDK 与带 Mach-O 链接支持的 LLVM。
- 使用 Node.js 24 运行 `node design/flow-v1/tests/hotspot-event.cjs` 验证赛程、席位、私牌隔离、重连、真实落牌、结算与自动换场。
