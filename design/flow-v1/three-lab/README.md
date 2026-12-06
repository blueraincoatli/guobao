# Three.js独立视觉实验

此入口与正式画面分离，没有被正式index.html或battle/index.html引用。Git实验分支codex/three-visual-lab，不合并到正式画面。规则复用game/engine.js，渲染器只接收公开盘面和motion；不会读写玩家档案。

先运行根启动义体过保客厅.cmd，然后打开 http://127.0.0.1:8787/three-lab/index.html 。需HTTP服务与WebGL2，运行时无需npm或CDN。

当前：15格机械底座、PBR照明、接口光晕、布线能量流、真实预演与落牌、摧毁/成长粒子、三课与自由试打、接口近看、低画质、减少动态及图形中断恢复。卡牌使用既有插画和文本纹理，人物仍为既有2D立绘，并非已完成3D人体。

深凹机械舱已实现：15格框架与整块棋盘均为真实挖孔网格，舱深0.78场景单位，没有整块平底板；内部装入分层散热片、空心插槽、线圈、活塞、管束及舱壁加强肋，复用27类实例化零件。分数恢复为两侧逐路投影对齐。

源码在design/three-lab/src，固定Three.js 0.187.0、TypeScript 7.0.2与Vite 8.4.1。修改后在design/three-lab运行npm ci，再npm run build，生成本目录runtime/scene.js。Three.js MIT许可保留在THREE-LICENSE.txt。

已完成真实页面验证：射线点选、只读预演、献祭成长、640粒子上限、30次重开资源不累积、窄屏/减少动态、WebGL中断恢复，0脚本错误。性能数字只代表本机自动浏览器，不代表实体手机结论。
