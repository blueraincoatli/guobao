# 义体过保 3D 完整版整理交接

更新于 2026-12-09。工作目录为 `D:\Blood of The Queen`。

用户准备在新会话中继续完整整理 3D 版。本会话收尾任务是保存交接，后续开发从本文件继续。

## 续接进度（2026-12-09）

2026-12-10 续接：3D 首页的街区征战、全卡自由试打和三项短练习已接入 3D 棋盘。收藏牌组使用既有六槽档案，星尘、解锁卡及战绩复用共享成长账本。实机路径与发行验证见 [DELIVERY-3D.md](DELIVERY-3D.md) 和 [征战与练习回归](design/flow-v1/tests/three-lab-progression.cjs)。

[默认入口](http://127.0.0.1:8790/three-lab/index.html) 已接入出阵配置、入门牌组替换与保存、正常随机单人局、同屏交接及三端客厅。训练与回放仍有独立局面入口。3D 自由对战的两席配置单独保存在本机，收藏与成长战绩沿用原入口。

用户用之前的 **3D 竖屏截图** 确认了布局。顶部保留两位角色的全身动作和名字，中间为接近满宽的正视棋盘，下方装甲控制台使用单行横滑手牌。窄屏五列棋格两旁各预留 20 像素给分数条和间隙，右端手牌可横滑到完整可见。下文“两行三列”是此前讨论的方案。后续竖屏以本段和[本次实拍](design/flow-v1/screenshots/three-complete-portrait.png)为准。

完整发行包和复测入口见[本次交付](DELIVERY-3D.md)。关键回归命令是 `node design/flow-v1/tests/three-lab-complete.cjs` 和 `node design/flow-v1/tests/three-lab-release.cjs`。后一个脚本从 ZIP 提取文件并在独立目录启动，校验逐项哈希、八段视频、终局六场景、配置、同屏及两个手机座位。手机使用浏览器模拟，实体机体验待核对。

## 原交接目标与当时状态

将现有 3D 视觉试打接入完整游戏流程，重点完成入门牌组与编辑、双人座位、手机竖屏专用布局、终局展示和可独立运行的发行包。

目前可实际游玩的是 3D 单人试打、固定训练局面和公开回放。主程序的配置、收藏、战绩与客厅流程在 2D 入口中已有实现，3D 接入工作待完成。

最新入口为 [3D 单人试打](http://127.0.0.1:8790/three-lab/index.html?scenario=ai)。默认不带 scenario 参数会进入训练局面，完整版本需要整理正常的进入流程。

代码包含大量未提交修改及未跟踪资源。当前分支为 `codex/three-visual-lab`，HEAD 为 `57484c6`。新会话先运行 `git status --short`，保留现有修改及素材，按文件确认工作范围。

## 用户已确认的产品方向

### 入门牌组与构筑

2D 显示数据里有三套通用预组，抢线、增幅、换装，四位角色共用。定义位于 [data.js](design/flow-v1/data.js)。收藏征战另有基础起始牌组。

用户担心成熟、好用的预组会使玩家长期直接使用，缺少自己编辑的动力，已认可下面的方向。

- 默认提供一套通用基础入门牌组，让新手直接开局。
- 起始牌组稳定、易懂，并有清楚的改造空间。
- 玩家完成对局后，从有目的地替换一两张牌开始，逐步学习构筑。
- 角色差异先通过绝技与配件搭配体现。
- 优先保存玩家编辑后的牌组供下一次使用，并提供恢复入门牌组的操作。
- 抢线、增幅、换装等成熟套路可用于进阶教学或自由试验入口。具体呈现方式在实现时结合现有流程决定。

基础牌组可复用 [campaign.js](design/flow-v1/game/campaign.js) 导出的 `starter`。现有规则校验、同名上限和 15 张牌限制沿用引擎。

目前 3D 的 `start()` 直接创建引擎对局，使用固定测试 seed，并自动为双方 ready。入门牌组选择、编辑和保存仍待接入。

### 双人技能显示

用户询问了顶部居中按钮在双人局中的归属，已讨论的方案如下。

- 两人同屏时，按钮随当前操作座位切换，并明确显示行动方角色名。
- 两人各用手机时，每台手机固定显示本机玩家的绝技、接入次数，对手回合显示等待状态。
- 公共观战屏展示双方公开技能状态，操作由玩家端完成。

目前 3D 的 `own()`、`canAct()` 和技能次数读取固定使用座位 0，电脑控制座位 1。切换角色选择器会更新左方角色绝技名称，但双人座位切换仍待实现。

接入时复用 2D 的引擎、房间客户端和服务端视图隔离。公开棋盘使用公开 view，本机手牌只读取本机座位的数据。按双方独立记录绝技、应急接入、起势和牌组。

### 手机竖屏

用户指出 2D 竖版有大量专门布局调整，已认可完整 3D 手机版沿用其操作结构，再融入 3D 棋盘和硬件卡牌。

目标布局从上到下为以下区域。

1. 紧凑角色栏，包含双方头像、名字与当前回合。
2. 三路棋盘，左右分数逐路对齐，支持点格预演、再次点同格确认。
3. 本机操作条，包含绝技、应急接入与醒目的轮空。
4. 手牌区，参考 2D 两行三列的排布，让手牌同时可见，并给选牌说明安排空间。
5. 牌效、起势说明和设置按需展开。

优先让棋盘、手牌与主要按钮在一屏内可操作。人物大小、信息密度和操作区高度需要针对窄屏重新分配。

当前 3D 竖屏已有正面取景、人物上置、双指缩放/平移和适配后的分数仪表。现有页面仍按人物、棋盘、技能条、横滑手牌、说明控制台纵向排列，部分内容需向下滚动。

对照入口如下。

- [2D 手机专用布局](design/flow-v1/battle/phone.css)
- [2D 牌面硬件样式](design/flow-v1/device-card.css)
- [2D 技能操作](design/flow-v1/battle/live.js)
- [2D 手机全屏处理](design/flow-v1/game/mobile-display.js)
- [3D 页面与样式](design/flow-v1/three-lab/index.html)
- [3D 布局样式](design/flow-v1/three-lab/style.css)
- [3D 取景及触控](design/three-lab/src/renderer.ts)

## 本会话已实现的内容

### 对局结束的完整演出

用户确认的顺序为以下流程。

**逐路计分 → 总分汇总 → 短暂闪白并淡入胜负短片 → 保留结算统计**

- 上、中、下路依次展示双方威力。
- 每路只有威力较高的一方计入该路威力，平路双方计入 0。
- 每路结算时，得分逐步累加到双方总分。
- 汇总后停留片刻，再通过一次短暂闪白和淡入过渡进入短片。
- 短片先播败者受击倒地，再播胜者亮相定姿。
- 胜者定姿时显示统一的 `WINNER` 与胜者角色名，所有座位可共用。
- 用户曾指出字母挤在一起，当前字距已调整为 `.1em`。
- 胜者短片结束后保留约 1.1 秒，再淡出到统计。
- 最终统计保留三路明细和双方总分，点击“再来一局”才关闭。
- 平局完成逐路计分后进入统计。减少动态模式直接展示统计。
- 支持跳过、重开和离开页面时清理时间轴、视频与光效。

主要源码如下。

- [score-count.ts](design/three-lab/src/score-count.ts) 负责逐路计分和统计表生成。
- [knockout.ts](design/three-lab/src/knockout.ts) 负责计分、过渡、视频、判词与收尾。
- [main.ts](design/three-lab/src/main.ts) 的 `showEnding()` 负责接入真实终局。
- [fighter-light.ts](design/three-lab/src/fighter-light.ts) 提供人物 WebGL 光效，支持临时切换演出挂载位置。

素材来源为用户提供的 `C:/Users/Hongyu Li/Downloads/ko.zip`，其中有四位角色各自的 victory/defeat MP4。原压缩包已检查，内容为八段视频。

整理后的运行素材位于 [knockout](design/flow-v1/three-lab/assets/knockout/)。每个角色对应 `角色ID-defeat.mp4` 和 `角色ID-victory.mp4`。角色 ID 为 linjin、baici、youzhun、lishan。

当前运行素材已裁剪、提速并编码为 H.264/AAC、1120×640、30fps、faststart。败者段约 1.93 秒，胜者段约 2.8 秒。胜者动作按用户解释作为胜利亮相使用。

### 角色动作、尺寸与亮度

- 角色采用透明动作图集和立绘，棋盘、卡牌与控制台采用 Three.js。
- 动作播放器位于 [fighter-moves.ts](design/three-lab/src/fighter-moves.ts)。
- 图集位于 [moves](design/flow-v1/three-lab/assets/moves/)。
- 动作包括待机、攻击、受击和挑衅，并按真实对局事件触发。
- 林烬显示尺寸已缩至原来的 88%，静态立绘和动作统一缩放，脚影随之调整。
- 用户反馈左方持续偏暗，检查发现林烬原动作素材本身更暗。当前通过角色级 CSS 提亮至 1.25 倍，左右换边保持一致。
- 亮度校正在 `.lab-fighter[data-fighter=linjin]` 上生效，待机与攻击共用。
- 林烬尺寸和亮度的最新修改已通过桌面、窄屏和左右换边核对。

### 绝技、应急接入、轮空与起势

用户要求绝技、应急接入采用醒目的独立操作按钮，并要求轮空醒目。

- 当前独立区域 ID 为 `tactical-actions`。
- 桌面按钮居中放在顶部，竖屏放在棋盘下方。
- 绝技显示角色专属名称、剩余次数和可用状态。
- 应急接入显示剩余次数，并说明无部署落点时可用。
- 使用完、缺少目标、等待己方行动和回放等状态各有文字反馈。
- 轮空使用独立橙色按钮，并保留行动前确认。
- 确认部署与取消保持次级样式。用户认可直接点击棋盘确认，点击其他牌切换。
- “起势”改为“起势·下手击破”，旁边有“起势怎么用”展开说明。
- 选择起势入口时，牌效区域会说明锁定的敌牌和下一手的兑现条件。

起势的真实规则可查 [engine.js](design/flow-v1/game/engine.js) 的 `optionsFor()`、`liveWindup()`、`consumeWindup()`。

每方每局一次，占用本次行动、不抽牌。选择可以部署的己方入口，锁定其正前方未屏蔽的敌牌。对方行动后，自己下一手在该入口部署配件或禁装，击破原目标。入口被夺、原目标被替换、改走别处、轮空等会使起势失效。说明需与这套规则一致。

## 启动与浏览器问题

从根目录运行 `启动3D实验.cmd`，或运行以下命令。

```powershell
node design/three-lab/tools/serve-lab.cjs
```

需要 Node.js 20+ 与 WebGL2。构建后的运行资源为本地文件。

交接时 8790 服务运行于 node 进程 49316。进程号仅供本次定位，新会话通过 URL、监听端口和命令行重新确认。

本会话定位并处理过两类真实问题。

### 本地 HTML 触发画布跨域异常

直接用 file 协议打开页面，会在材质的 `getImageData()` 中触发 tainted canvas 异常。通过本地 HTTP 入口已验证正常。

`main.ts` 在 file 协议下会展示启动说明与 HTTP 链接。卡图加载设置了 `crossOrigin = 'anonymous'`。新会话实际运行和测试使用 HTTP。

### 旧服务进程导致视频 404

服务脚本更新后，旧 node 进程仍继续使用原处理逻辑，八段 MP4 返回 404，演出便退到统计页。

已核实进程命令行后重启 3D 服务，并验证八段视频均返回 video/mp4，支持 byte range，浏览器可完成播放。

[serve-lab.cjs](design/three-lab/tools/serve-lab.cjs) 当前对八个明确的 knockout 路径提供视频服务。正式 server.cjs 的 MIME 列表尚需在完整版本接入时核对，特别是使用不同启动入口的情况。

## 代码与视觉约束

先阅读 [3D 目录规则](design/three-lab/AGENTS.md)。

- 中文沟通，代码新增内容使用普通字符，遵循用户的 emoji 限制。
- 实验源码在 `design/three-lab/src`。
- 页面、CSS、资源与生成运行脚本在 `design/flow-v1/three-lab`。
- 源码变更后运行构建，生成 `runtime/scene.js`。
- 当前控制台外壳、布局、金属仓、透明卡屏、侧接口和背部排线已有用户确认。
- 视觉依据从 `references/FINAL-DESIGN.md`、`references/FINAL-CONSOLE-DESIGN.png` 与 `references/CURRENT-2D-CARDS.md` 进入。
- 原有棋盘取景、实体深舱、卡牌一致性和有限光效需要保留。
- 跨格细弧线与移动亮点此前已按用户意见移除。
- 手机布局按本交接的最新方向重排。

历史的 [HANDOFF-3D-NEXT.md](HANDOFF-3D-NEXT.md) 和 [DELIVERY-3D.md](DELIVERY-3D.md) 提供旧设计背景与早期验证记录。当前工作状态、用户方向和后续任务以本文件为准。

## 构建与验证

已有依赖位于 `design/three-lab/node_modules`。常用命令从仓库根目录执行。

```powershell
npm --prefix design/three-lab run build
node design/flow-v1/tests/three-lab-ending.cjs
node design/flow-v1/tests/three-lab-skills.cjs
```

本会话最近验证情况如下。

- TypeScript 检查和 Vite 构建通过。
- `three-lab-ending.cjs` 在终局改造后通过桌面、320px 手机、平局、跳过、减少动态、计分中重开六种情况，核对真实引擎得分与展示总分一致。
- 后续按钮及亮度调整后，`three-lab-skills.cjs` 在 1440、390、320px 三种尺寸通过绝技、接入预演、取消、消耗和真实执行。
- 额外浏览器检查覆盖四角色绝技名称与次数、林烬左右换边亮度、起势说明、轮空确认及取消。
- 终局全套验证在最新按钮调整后仍需作为新版整体验收的一部分再次运行。
- 手机相关检查采用浏览器模拟，实体设备体验待验证。

浏览器测试默认依赖 `.cache/mobile-qa/node_modules/playwright`，本机 Chrome 路径为 `C:/Program Files/Google/Chrome/Application/chrome.exe`。部分旧脚本依赖环境变量。

```powershell
$env:PLAYWRIGHT_MODULE=(Resolve-Path '.cache/mobile-qa/node_modules/playwright').Path
$env:CHROMIUM_EXECUTABLE='C:/Program Files/Google/Chrome/Application/chrome.exe'
```

已知旧测试问题需要结合真实接口处理。

- `three-lab-game-browser.cjs` 曾跑到终局，但失败于“应真实发动起势”的断言。该随机行动脚本的起势可用性需要核对，不能据此宣布整个玩法通过。
- `three-lab-portraits.cjs` 仍引用 `pixelBox`、`screenBox` 等旧审计字段，当前 `fighterAudit()` 接口已变化，需要同步测试语义。
- 设置展开后可用其内部 summary 收起，自动化点击时需注意面板会覆盖顶部快捷设置按钮。

## 打包待修与旧产物状态

用户先提出整理完整 3D 版，随后暂停讨论了构筑与手机布局。本会话尚未生成新的完整发行包。

`dist/guobao-three-lab.zip` 和 `dist/three-lab-LATEST.json` 的现存产物日期为 2026-12-07。最新角色动作、终局演出、按钮和亮度修订位于工作区中。

现有 [build-lab-release.cjs](design/three-lab/tools/build-lab-release.cjs) 仍是旧实验打包器。

1. 它会强制对照 `feature/overnight-playable` 并拒绝实验目录外的差异。当前工作区已有真实的 2D、手机与赛事变更，该检查会成为发行整理的阻碍。应按最新完整版本目标更新检查范围，并通过资源清单、哈希及解压运行验证保证完整性。
2. 当前 server.cjs 会引用 `tournament.cjs`，旧打包器的顶层收集列表需补齐运行依赖。
3. `assets` 的文件收集正则仍偏旧，需要核对 WebP、JSON 及新版页面引用。
4. MP4 已加入二进制处理与 three-lab 文件收集，需在新包中验证字节一致性与 HTTP 分段读取。
5. 包内 START-HERE、入口和清单仍使用旧实验版说明，应跟随最终功能更新。

完整版本交付时，应从新 ZIP 解压到独立目录，启动解压后的服务，验证页面资源、视频、正常对局、逐路计分和再次开局。来源、版本、依赖与限制写入随包说明。

## 新会话建议执行顺序

1. 阅读本文件、目录 AGENTS 和当前 git 状态，启动现有 3D 页面确认基线。
2. 梳理 2D 的配置、牌组编辑、存档、房间和结果接口，确定 3D 复用入口。
3. 完成基础入门牌组、编辑保存与正常单人开局流程。
4. 接入双人座位与各端视图，让技能、手牌和确认操作跟随正确玩家。
5. 按 2D 手机操作结构完成 3D 专用竖屏重排，核对棋盘、手牌与按钮的一屏可操作性。
6. 回归当前动作、技能、逐路计分、KO 短片、最终统计与重开流程。
7. 修整发行打包，解压验收，再更新交付文档。

本会话交接完成后，由用户在新会话继续实现。
