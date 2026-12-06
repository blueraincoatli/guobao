# 过保 · 3D实验版交付

2026-12-06。独立分支：`codex/three-visual-lab`。本轮已执行 HANDOFF-3D-NEXT.md 第7节，并纳入随后两张装甲控制台参考图：手牌靠左、右侧显示牌效与操作/设置、边缘错层和斜切。

## 打开与带走

双击根[启动3D实验.cmd](./启动3D实验.cmd)，打开 <http://127.0.0.1:8790/three-lab/index.html>。需要 Node.js 20+ 和 WebGL2；运行时不需要 npm 或 CDN。不关闭原8787客厅。

独立包：[dist/guobao-three-lab.zip](./dist/guobao-three-lab.zip)，解压后双击 start.cmd。最终来源提交、是否干净、SHA256、文件数与大小以 [dist/three-lab-LATEST.json](./dist/three-lab-LATEST.json) 为准；旁边 .sha256 可校验。保留原正式发行包。

正式入口、战斗入口、引擎、档案与服务源码仍与 `feature/overnight-playable` 的 `bfe4c96` 一致；未合并、未推送、未公网发布。当前工作区另外出现的 Pages 测试/打包文件属于其他任务，没有暂存、修改或混入本实验提交。独立包从干净检出构建。

## 本轮完成

- 删除 BUS/03 三块前立板、整幅贴花、相关固定螺钉和1.46深的外围箱体；外框现在为0.12厚装配梁，下沿紧贴舱口，前面没有留下同样高度的黑墙。
- 按真实轮廓重新取景，并压缩底部空占位。在相同1440×960窗口，近侧一排格中心跨度从561.66px增加到738.93px，约 **31.6%**；这是屏幕投影的增长，卡面仍为1.40×1.96、5:7。较低默认视角保持。
- 新制后场与工场背景，钢梁、检修门、管线、地面透视清晰可辨。暖左/冷右照明与原角色、棋盘方向协调。新图只放在实验的 assets 内，正式共享背景未覆盖。
- 左右分数升级为有螺钉、金属外框、凹入显示屏和侧边装配脊梁的仪表。每路仍只显示真实威力；领先灯和预演前后数值来自真实 lanes，取消立即恢复。定位按棋格四角投影避让，不靠中心点判断遮挡。
- 按新参考制作横向装甲控制台：银灰护板、炭黑凹槽、少量暗红检修盖、线束窗口，顶/底边缘有高低变化、斜切和缺口。五张真实手牌在左侧托盘；右侧显示所选牌名、接口/威力、真实牌效、预演提示及确认等操作。
- 设置移入右侧面板，顶栏保留快捷入口。手机控制台上下排列，手牌横向滑动；桌面五牌完整左排，功能文字与操作不重叠。

## 保留的结构与规则

15格1.56深机械舱、格框与机架真实孔洞、无整块舱底板；44类4320个基础零件、834件检修组件；6个烟灰半透明罩、9个裸露电路模块；近黑哑光枪灰、18段彩色线束、30个微型LED、局部书法/编号/磨损均保留。

真实接口1级内套筒、2级接触臂、3级外环分段升降，支持预演取消、降级、重开和减少动态。跨格细弧线、起势虚线和移动亮点继续为0；反馈只用受影响格局部舱光，最多两个有限范围点光源。侧边仪表的装配支撑不跨越棋格，也不表达牌间规则关系。

真实引擎、3课、AI实局、飞线、绝技、起势、预演/取消/确认、场上查牌和七类公开回放保留。角色外观只由公开部署状态驱动；插画不镜像，卡面5:7、手牌插画1:1、5×5范围保持。实验不读写收藏/牌组档案。

## 验证与截图

TypeScript严格检查和Vite构建通过。浏览器、材质、接口分级、布局、完整对局检查均通过，0脚本错误。独立包另做 CRC32/SHA256、重复构建一致、离线资源、启动与 WebGL2 故障回退检查，记录在 tests/three-lab-release-results.json。

六尺寸1920×1080、1440×900、1024×768、768×1024、390×844、320×780：15格四角完整可见；仪表与真实投影棋格无面积交叠；数字逐路对齐；无横向溢出；切取景/画质不改变规则状态。新增检查同时核对真实预演/当前数字、五牌排列、牌效与按钮避让及设置展开状态。

完整AI实局：己方15次操作，13次部署、1次起势、1次绝技，含真实飞线，最终13:11。30次重开资源不累积，图形中断恢复、减少动态和高/低画质通过。没有额外做无关规则压力测试。

- [默认全景](./design/flow-v1/screenshots/three-lab-initial.png)
- [五张手牌与右侧面板](./design/three-lab/references/layout-console-five-cards.png)
- [9张牌的真实中盘](./design/flow-v1/screenshots/three-lab-midgame.png)
- [预演4→7及牌效](./design/flow-v1/screenshots/three-lab-layout-preview.png)
- [满盘真实终局](./design/flow-v1/screenshots/three-lab-result.png)
- [深舱近看](./design/flow-v1/screenshots/three-lab-socket-closeup.png)
- [冷光工场](./design/flow-v1/screenshots/three-lab-industrial.png)
- [手机控制台](./design/three-lab/references/layout-console-mobile.png)

设计判断见 [DESIGN-REVIEW.md](./design/flow-v1/three-lab/DESIGN-REVIEW.md)。放大测量见 [composition-validation.json](./design/three-lab/references/composition-validation.json)。

## 资源与提交

背景和控制台由内置 image_gen 生成；完整提示词分别在 [background-generation.json](./design/three-lab/references/background-generation.json) 与 [console-generation.json](./design/three-lab/references/console-generation.json)。资源为 three-lab/assets 下的 service-court.png、service-bay.png、console-fascia.png；可随独立包使用，不依赖生成目录。

- `432a20b`：删除厚前围与前板、重新取景。
- `aef31dd`：清晰工业背景资源与生成记录。
- `26fc6f0`：装甲手牌托盘、右侧功能/设置面板、真实计分仪表和六尺寸验证。
- 后续结算文案、交付与发行验证提交见本分支 git log；最终ZIP来源见 LATEST。

## 留给试玩确认

1. 新棋盘占比、低角度和人物边缘裁切是否舒服？
2. 装甲控制台的银灰/暗红比例与错层轮廓是否合适；五张手牌和右侧牌效是否够清楚？
3. 背景结构是否适度，是否会抢走棋盘注意力？
4. 实际设备上计分仪表、接口1—3级和局部舱光是否易读；高画质是否流畅？

人物仍为原2D透明立绘与真实鞋底接触影，尚未制作3D人体/骨骼。自动截图和开发机性能记录不代表真人审美或实体手机/电视验收。以上问题无需现在参与，实验仍与正式程序隔离。
