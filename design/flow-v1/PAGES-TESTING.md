# iPhone / iPad 单人试玩包

本包是《义体过保》V15.6 原主程序的静态发行版，不含 3D 实验版。
保留单人 AI 对战、街区征战、收藏、六个牌组槽、三个短练习及存档导入导出。
首页以单人对战为主要入口；原主程序和规则文件未因打包被修改。

## 部署到 Cloudflare Pages

1. 登录 Cloudflare，进入 Workers & Pages，新建 Pages 项目，选择直接上传静态资源（Direct Upload / Upload assets）。
2. 上传 dist/guobao-pages-solo.zip。ZIP 根目录就是 index.html，没有额外的外层目录。
   如果控制台要求目录，解压后上传包含 index.html、assets、game、pages、battle 的目录。
3. 发布后，把 Cloudflare 实际提供的 HTTPS 地址发给孩子。无需构建命令、Node.js 服务或 Worker。
4. 先在真实 iPhone / iPad 上用 Safari 打开，完成一局单人对战，再检查刷新后的收藏和牌组。

这个 ZIP 专供 Pages 上传，不是 iOS 安装包。不要把 ZIP 发到手机后在“文件”预览中启动游戏。
后续若改用 Git 集成，构建命令为 node design/flow-v1/tools/build-pages-release.cjs，
输出目录为 dist/pages-solo（构建脚本同时生成该目录与 ZIP）。
该包没有 Pages Functions，也没有 Worker 入口。

## 孩子怎么开始

用 Safari 打开发布链接，点击“进入赛场”。
建议先玩“先打一手”的三个短练习，再选“单人对战”或“街区征战”。
单人对战自由使用全部 48 张卡；征战使用收藏牌组并获得成长奖励。
被封锁到没有落牌位置时，可以查看棋盘下方的“应急接入”：双方每局各2次，占一回合恢复受临时保护的三级空接口，供下一次部署使用。
可以通过 Safari 的分享菜单“添加到主屏幕”，以后从图标进入。
手机和平板均可竖屏操作；需要更多空间时可横屏。

这是联网打开的网页试玩版，没有实现离线缓存。添加到主屏幕不等于安装离线 App。
离开家后可使用蜂窝网络或其他 Wi-Fi，不依赖家里的电脑开启。

## 存档

存档只保存在当前设备、当前网址的浏览器中，没有账号或云同步。
请使用固定的正式 pages.dev 地址或固定自定义域名，不要每次换预览地址。
孩子的设备首次打开会建立自己的档案，不会带入家长电脑里的收藏。
更换网址、设备或清理 Safari 数据前，从首页“场景设置”导出存档备份。
请避免使用无痕浏览；iPhone 和 iPad 之间可手动导出、导入备份。
同一标签页内刷新结算页会保留最近一局的真实分数与奖励显示；开始新对局后清除旧结算，不重复发奖。进行中的对局仍不支持刷新续局。

## 和朋友对战

这个 Pages 包不提供互联网房间。其他人能打开同一链接，但各自与 AI 对战。
原主程序的三设备客厅需要 Node.js 房间后端，不能通过上传 server.cjs 到 Pages 运行。
原始完整包仍由 tools/build-release.cjs 生成，可部署到支持 Node.js / WebSocket 的服务器。
若全部托管在 Cloudflare，联机后端需适配 Workers + Durable Objects，
并把“公共棋盘 + 两位玩家”的流程调整为适合两部移动设备建房、加入。

## 验证范围

打包校验会检查 ZIP、资源完整性、文件哈希以及原引擎不变；浏览器验证记录另存于 tests。
WebKit 自动化接近 Safari 内核环境，不能替代真实 iPhone / iPad 的触控和显示验收。
本文件交付时尚未在你的 Cloudflare 账号创建或发布项目。
