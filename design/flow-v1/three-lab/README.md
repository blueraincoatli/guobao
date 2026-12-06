# Three.js独立视觉实验

此入口与正式画面分离，没有被正式index.html或battle/index.html引用。Git实验分支codex/three-visual-lab，不合并到正式画面。规则复用game/engine.js，渲染器只接收公开盘面和motion；不会读写玩家档案。

双击根“启动3D实验.cmd”，打开 http://127.0.0.1:8790/three-lab/index.html 。独立端口8790，不会停止或替换原8787客厅。需Node.js 20+、HTTP服务与WebGL2，运行时无需npm或CDN。直接file://打开不作为本实验的运行入口。

当前：15格深凹机械舱、PBR反射与后巷/工场两套照明、接口光晕、布线能量流、真实预演与落牌、场上查牌、锁扣闭合、旧件弹出、冲击环与能量弧线、摧毁/成长粒子、起势入口及目标连线、三课与完整AI试打、七类真实公开动作回放、四拳手切换、胜负/平局结算、接口近看、画质/曝光/光效/粒子调节、减少动态及图形中断恢复。卡牌使用既有插画和文本纹理，人物仍为既有2D立绘，并非已完成3D人体。

深凹机械舱已实现：15格框架与整块棋盘均为真实挖孔网格，舱深0.78场景单位，没有整块平底板；内部装入分层散热片、空心插槽、线圈、活塞、管束及舱壁加强肋，复用27类实例化零件。分数恢复为两侧逐路投影对齐。

源码在design/three-lab/src，固定Three.js 0.187.0、TypeScript 7.0.2与Vite 8.4.1。修改后在design/three-lab运行npm ci，再npm run build，生成本目录runtime/scene.js。Three.js MIT许可保留在THREE-LICENSE.txt。

已完成真实页面验证：射线点选、只读预演、献祭成长、640粒子上限、30次重开资源不累积、窄屏/减少动态、WebGL中断恢复，0脚本错误。性能数字只代表本机自动浏览器，不代表实体手机结论。

完整AI实局额外通过真实飞线、起势与绝技操作，13:11正常结算；1920/1440/1024/768/390/320六尺寸核对15格可见、分数逐路对齐。公开回放由真实引擎行动导出，不含手牌/牌库；可运行design/three-lab/tools/build-replays.cjs重新生成。

独立ZIP：项目根运行 `node design/three-lab/tools/build-lab-release.cjs`，得到dist/guobao-three-lab.zip。解压后双击start.cmd；包内有正式UI基线供“返回正式入口”使用，没有你的存档。SHA256和来源记录在dist/three-lab-LATEST.json。打包器拒绝把本实验对正式程序的修改混入发行。

端口冲突时设置THREE_LAB_PORT，例如PowerShell `$env:THREE_LAB_PORT='8791'`；需要家庭网络设备访问可另设THREE_LAB_HOST=0.0.0.0。本轮没有更改防火墙、安装常驻服务或公开部署。关闭启动窗口/Ctrl+C即停止。

设计自检见DESIGN-REVIEW.md；仓库交付清单在项目根DELIVERY-3D.md，独立包的运行与边界以本文件为准。未把三设备正式对局改成3D，未制作3D人物/骨骼，未完成实体手机或电视试玩。
