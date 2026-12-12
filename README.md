# 义体过保

赛博朋克地下拳赛题材的回合制卡牌游戏，支持单人对战、电脑同屏双人，以及电脑公共棋盘与两部手机私牌的客厅模式。

## 开始试玩

- 单人对战默认使用已解锁收藏：从入门牌组开始，实战获得信用点，再到商店购买新卡。未解锁卡有购买入口；往返商店与刷新会保留未完成的组牌草稿。六个收藏牌组槽、旧余额与解锁记录继续保留；全卡自由试打可从街区征战进入。

- [互联网 3D 双人试玩](https://play.heedvice.com/)从 3D 首页选择「在线双人对战」，再创建房间、分享邀请链接。两人在各自的浏览器组牌，装配就绪后自动开始 3D 对局。房间服务运行在 Cloudflare Workers 免费档，玩家可以用原标签页刷新重连。

- 3D 完整版使用 Node.js 20+。双击 `启动3D实验.cmd`，打开 [3D 出阵配置](http://127.0.0.1:8790/three-lab/index.html)。独立发行包解压后运行 `start.cmd`，也可使用 `sh start.sh`。[3D 玩法与配置说明](design/flow-v1/three-lab/README.md)

- 离线：打开根目录的 `义体过保.html`。
- 手机热点或同一 Wi-Fi 均可组局。房主安装手机端创建赛事，其他人扫码进入。每场两人出战，支持 2–6 人单循环与观战。见[手机房主安装与玩法](mobile/README.md)。
- 客厅对战：安装 Node.js 后双击 `启动义体过保客厅.cmd`，保持窗口开启，电脑打开启动窗口给出的地址，两部同一网络的手机扫码加入。
- 公网部署：见 [当前试玩与部署说明](design/flow-v1/README.md)。

## 昵称和天梯

首页点昵称即可改名，点「天梯与战绩」查看单人段位、最近对局和在线排名。同屏玩家二可在自己的装配页改名。昵称、收藏和单人战绩都随本机备份保存。

- 单人对战和收藏征战共用段位。每胜一局加 25 分，每负一局减 15 分，平局不变，最低 0 分。每 100 分晋升一段，从黑铁到拳王。已有收藏对局按比分记录重算，全卡试打、练习和没有比分的旧记录不计分。
- 在线双人沿用邀请房间。两位玩家使用不同浏览器身份，装配时都勾选「参加天梯」才会公开昵称并计分。其余对局为友谊赛。天梯按 Elo 计算，起始 1000 分，K 值 32。每天与同一对手最多计入 3 局，按北京时间自然日计算。榜单展示前 50 名和自己的排名，昵称在下一次计分时更新。
- 在线身份保存在该站点的浏览器 Cookie 中，有效期一年。清理 Cookie、换浏览器或更换设备将使用新身份。导入本机备份不会转移在线积分。发布在线版需同时更新 Worker、静态资源与配置中的 Ladder 数据库迁移。

## 开发入口

- [本轮交付与试玩清单](DELIVERY.md)
- [当前进度与交接](HANDOFF.md)
- [下一会话交接与夜间目标](HANDOFF-NEXT.md)
- [当前开发计划](CURRENT-PLAN.md)
- [规则、玩法与设计](设计文档-赛博朋克义体改造.md)
- [当前程序与验证说明](design/flow-v1/README.md)
- [浏览器与 Node 共用引擎](design/flow-v1/game/engine.js)

调整规则后，依次运行：

```powershell
node design/flow-v1/tools/build-engine.cjs
node design/flow-v1/tools/sync-help.cjs
node design/flow-v1/tools/sync-tactics.cjs
node design/flow-v1/tests/death-grow-validation.cjs
node design/flow-v1/tests/feedback-v14-validation.cjs
node design/flow-v1/tests/live-engine-validation.cjs
```

引擎与显示数据由生成器同步维护。旧入口继续兼容；`星冠对决-v4.html` 保留为历史规则来源。

## 版本管理

当前源码、美术素材、设计截图和已有验证记录均纳入 Git。依赖、缓存、私钥、本机配置和玩家导出的存档备份由 `.gitignore` 排除。玩家数据保存在浏览器中，不随仓库同步。
