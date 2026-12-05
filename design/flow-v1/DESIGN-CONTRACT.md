> 历史记录（2026-12-06归档标记）：本文描述当时样稿/候选，不是当前规则或开发边界。当前42卡与候选版请读 [CURRENT-TACTICS.md](./CURRENT-TACTICS.md)、[README.md](./README.md) 和根 CURRENT-PLAN.md。旧41卡、无两格范围、无存档等描述已失效。

# 《义体过保》完整流程 · 制作契约

日期：2026-12-05。工作目录限 design/flow-v1/，其他目录只读。零依赖、普通 script，保证 file:// 离线使用。

## 用户追加要求与最终优先级

最新V12（2026-12-05）：以用户红框为准，选中手牌只放大12%，能力单行放右上侧、右两张放左上侧，手牌紧凑且完全不受文字占位推动。取消大牌预留高度，整体场景下移；人物另按红草图下移31%前景深度，名字/脚影跟随，棋盘与其地影保持原位。左右阵营的屏幕/卡边/接头/地面插座明显暖橙与冷蓝，牌色严格按牌主而非脚下地盘。技能减分紫色、摧毁红色离场再清空、增益绿、拓展金、纯范围虚线；取消和重置清理旧效果。V11顶置引线/大空白方案作废，详细测试与截图见HANDOFF的V12。

最新V11（2026-12-05）：短能力位于棋盘和手牌之间，用短引线关联选中原牌；不能放回最下方。中文牌名使用本地Fusion Pixel像素字体，同尺寸统一字号、放大时随卡缩放，不按字数自动缩小。手牌接头与地面插座必须共用八边钢圈、定位缺口、三角金触点、青绿灯色以及1—3竖排构型；选中接头与合法空落点同步提亮。协议/换装蓝色服务口不伪装等级接口；预览单位的空落点仍保留地面原插座。详细验收与资产许可见HANDOFF的V11。

最新V10（2026-12-05，已实现并浏览器验收，待用户视觉反馈）：选中原手牌节点在手牌区平滑放大，固定预留展开空间，不遮棋盘与两侧人物，手机其他手牌让位。盘上只有一个稳定ghost，直接位于board-plane内，与格子同尺寸同透视，24px/手机16px离地、独立地面投影，换格280ms连续移动，中途改目标从当前画面接续；减少动态直接到位。保留拖动仅预览、再次点击确认和实时数值反馈。节点、几何、动画与原生输入证据见HANDOFF.md开头；此前侧栏大牌已移除。


V9保留交互契约（大牌位置已由V10替代）：每次选牌定位首个合法格，拖动小牌磁吸其他合法格只更新预演，释放不能提交；再次点击当前格才更新本页盘面并消耗对应手牌。受影响牌有发光+X/−X，底部威力与两侧行分同步，移走/取消恢复。取消/Escape只清选择；reset恢复固定初盘与5张手牌。preview.js提供commitAt(index)、clearSelection()及getState().hand；placement.js/css负责原位放大和拖拽。未接AI、补抽或41卡完整规则，范围试验仍只读投影。操作解释只进帮助。

最新V8文字原则（2026-12-05）：主界面只保留操作名、卡名/能力、关键数值、必要错误状态与现行/候选标识。禁止长解释、战术分析、制作/资产说明、重复操作指引常驻。完整规则与41卡原文集中help.html供主动查询；战术长文仍在TACTICS-AUDIT.md。简短能力统一card-copy.js，必须保留“部署/注入”等一次性触发点，不能把一次性技能写成持续光环。保留aria-label、焦点和状态播报，不用删文字的名义删可访问性。

历史V7：赛前核心为从完整牌库自组选入15张。三套“抢线/增幅/换装”是配好的预组，只能作为载入起点，不能表现成三类牌库。默认展开41卡牌库，桌面与当前牌组完整卡面并排；手机保留张数/区域切换导航。允许空组开始、自由增减、搜索筛选。各预组与自选草稿分别用Flow.state.setupDrafts保存，仅内存；Flow.deck()根据setupCustom返回自选信息。所有尺寸通过原生弹窗放大详情，移除最后一张后焦点回可见控件；首页必须能显示0张。

历史V6：组牌页必须直接展示每种卡牌及其5×5范围，不再采用纯文字列表。同名卡合并数量；桌面卡牌为主、详情右侧，窄屏两列并提供原生放大检视。数量/上限/15张限制与搜索筛选保持。

最新V4：安装轨/法兰必须和金属底仓左边缘相交，接口使用锁环、护套、定位键与凹入触点，不能退回小立方体。线缆加粗、贴壳、有卡箍，不能在外面形成大弯。接口与底仓共用100×140卡体根坐标，禁止锚定读数栏。

最新V3：整卡作为拟物硬件，上方超薄1:1范围显示屏，下方金属/PCB底仓带厚度与侧壁。接口从底仓边缘伸出、线缆回绕背部；牌名/分值在前面读数窗。复合格统一绿色完整单格，不再使用对角金青分区。device-card.css为本轮最终材质层。

卡面最新要求：接口、牌名、分值共用插画下方的信息条；1—3级为可数的机械电子接口及绕向边缘/背后的短线缆。禁止重新放回插画左上。原点为撑满整格的切角定位框与断开刻度，移除贯穿中心的田字十字线；金斜纹/青点阵/双色分区须可辨。

当前实现以 CYBER-NAMING.md 为41卡主题映射，旧原型名仅保存在legacyName中，不展示。类型为配件/协议/换装/禁装，数值文案为威力；接口等级通过1—3个实体供能插座表达，扩展称布线。三预组显示抢线/增幅/换装，ID与规则保持不变。下方最初分工中的旧别名和原名可见约定已被本节替代。

全部卡图改为assets/parts-*.png透明独立待装配部件，保留原图作历史。手牌/场上/详情均有金属斜切折线、电路、型号与克制HUD。得分使用本地Doto点阵字体（SIL OFL 1.1，assets/fonts随附许可），Consolas仍用于其他英文小字。最新截图与验收必须在此整合完成后生成。

## 视觉

深煤灰 #0d100f / #131615，奶白 #ede8dc，弱文字 #9a9e91；暖橙 #e99c5b、金 #e5c36e、冷青 #7ed9df。工业赛事、斜切边、细线与大字号；不要后台仪表盘。字体 Microsoft YaHei UI / Microsoft YaHei / sans-serif，英文数字 Consolas。背景复用 assets/background-alley.png，不追加整幅 blur。人物用四张原创透明 PNG，大幅立绘与地面接触影。主按钮暖金，次按钮细线，常态圆角不超过 3px。

## 主代理所有权

index.html、theme.css、flow.js、data.js、battle/ 全部、README.md、验收与截图文件。共享全局在各页面脚本执行前已存在：

```js
window.FlowPages = {};
window.Flow = {
  state: { fighter: 'linjin', deck: 'territory', cards: [], background: 'alley', reducedMotion: false },
  data: { fighters: [], decks: [], cards: [] },
  go: function(route) {},
  update: function(patch) {},
  fighter: function() {},
  deck: function() {},
  showDialog: function(title, html) {}
};
```

每个 fighter: {id,name,art,tag,line,number}，每个 deck: {id,name,title,desc,cards:[15个真实ID]}；card: {id,name,original,type,rank,power,rar,Y,R,flavor,art}。assets路径从 flow-v1/index.html 为基准，直接 assets/xxx.png。

页面注册：`FlowPages.enter = function(root){ root.innerHTML=...; /* 仅给root内元素绑事件 */ };` 同理 home/setup/result。不写body，不改共享文件。每次路由会重新挂载。切页用 Flow.go('home'/'setup'/'battle'/'result'/'enter')。Flow.update({...})更新状态；共享状态仅内存，刷新回默认，不写正式存档。可额外暴露专用审阅入口但不依赖。

主内容挂载在 `<main id="screen" tabindex="-1">` 内，宽度100%，最小高度 calc(100svh - 96px)。全局顶栏56px、页脚40px。页面通过各自类名前缀避免冲突。

共享CSS：`.eyebrow`小英文/编号、`.page-title`标题、`.muted`弱文、`.btn`细线次按钮、`.btn.primary`暖金主按钮、`.btn.text`无底、`.wordmark`义体过保字标、`.screen-inner`自适应36px内边距。CSS变量 `--coal --ink --muted --warm --cool --gold`。共享按钮min-height44px，focus-visible清晰。各页需做 <=760px 和320px排版，不能横溢。非必要动效服从 prefers-reduced-motion。

## 页面文件分工

- A独占 pages/entry-home.js 与 pages/entry-home.css：enter/home两页与规则/设置入口；主视觉用林烬，首页可用 Flow.fighter()。进入→home→setup；规则/设置用 Flow.showDialog。设置仅背景和减少动态，写Flow.update。
- B独占 pages/setup.js 与 pages/setup.css：四人选择、三副真实15张预组、可增删数量与上限反馈。牌名原卡表为准；四张已有提案别名可用但须能看原名。人物/牌组写Flow.update，开赛go battle。非法牌组禁用开赛并说明原因。卡图仅四张，其他卡复用类型图且明确是示意，避免把相同图误称完整卡画。
- C独占 pages/result.js 与 pages/result.css、overview.html 与 overview.css：胜利页和截图索引。固定最终三路[[7,4],[8,5],[3,6]]，胜路计分总分15:6，获胜者Flow.fighter()，对手白瓷(若主选白瓷则林烬)。页面清楚标注示例结算。再来一局go battle，返回首页go home，可回配置。截图文件预定 screenshots/01-enter.png、02-home.png、03-setup.png、04-battle.png、05-result.png、06-mirror.png。overview可链接这些及index.html#路由。
- 主代理：共享壳、数据、牌局适配、自动方向镜像、串联、整合验证、截图总览拼图。

## 范围

静态牌局可选牌/落点预演，不要求实现完整对局。进入结算按钮须明确“查看示例结算”。配置角色贯穿首页/牌局/结算；牌组只关联赛前选择，不驱动固定盘面，交付中写清。保留最新棋盘3×5/5:7/透视/逐路侧分/人物接地。双方范围只翻dc、绝不翻插画；右方出牌时手牌自动朝左。增加同卡左右范围审阅与坐标验收。
