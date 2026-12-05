# 义体过保候选包

本包包含42卡规则、完整页面、本地字体和美术；运行无npm依赖。Node.js要求20或更新版本，推荐24 LTS。未包含玩家存档、密钥或测试截图。MANIFEST.json列出源码提交和所有发行文件SHA256。

## 本地启动

Windows双击start.cmd；Linux/macOS运行 `sh start.sh`。打开 `http://127.0.0.1:8787/index.html`，客厅使用 `/room.html`。也可以直接运行 `node server.cjs`。默认监听全部网卡，PORT可改变端口，HOST可指定监听地址；仅本机使用可设HOST=127.0.0.1。

健康检查：`GET /healthz`，返回ok、规则版本、卡牌数。关闭启动窗口或Ctrl+C停止；服务器重启不保存进行中的房间。更新时先通知玩家结束，再停止旧进程、解压新版、启动并新建房间。不要在同一端口保留旧进程。

## HTTPS公网部署

本次只交付包，没有创建公共站点。准备服务器与指向它的域名后，在包目录复制.env.example为.env，填写真实DOMAIN，开放80/443端口，运行：

```sh
docker compose up -d --build
docker compose ps
docker compose logs --tail=50 game caddy
```

Caddy自动申请证书并转发WebSocket；游戏端口不发布到宿主机。HTTPS域名下 `/index.html` 为首页，`/room.html` 为客厅；两名玩家可通过不同网络访问同一个域名。必须始终使用同一HTTPS来源，PUBLIC_ORIGIN由compose配置为该域名；WebSocket使用WSS并检查同源Origin。

已有反向代理时，可直接运行 `PUBLIC_ORIGIN=https://你的域名 HOST=127.0.0.1 PORT=8787 node server.cjs`，代理到127.0.0.1:8787并透传WebSocket升级。Windows用PowerShell的 `$env:PUBLIC_ORIGIN='https://你的域名'` 等设置变量后启动。

应用包按相同输入生成相同字节；容器示例采用node:24-alpine与caddy:2-alpine滚动标签。正式运维如需容器镜像完全复现，应在部署时把两个镜像固定为已审查的digest。本轮未安装Docker、未构建镜像、未申请证书或验证异地实体设备。

## 存档与验收

收藏、六牌组和成长仅存于本机浏览器，按访问来源隔离。更换域名、端口或设备前从首页“场景设置”导出备份；新地址导入。旧版收藏原文保留，新版交易账本合并，较早备份不会撤销新消费。没有账号或云存档，联机和全卡试打不发征战奖励。

上线前由真人确认：两部手机与公共棋盘、断线重连、双方私牌隔离、一次整局结算、手机横竖屏和投影可读性。当前是候选版，自动对局数据不代表难度或经济已配平。
