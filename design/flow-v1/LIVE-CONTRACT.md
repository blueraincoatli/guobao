# V13 真实对局接入契约

用户要以新画面真正试玩，并保留三设备客厅模式：电脑/投影公共棋盘，两部手机分别私密手牌。当前工作范围允许新增根启动入口/本地服务，不改旧版规则语义；原星冠对决-v4.html留作规则来源和回归参照。禁止新增emoji。

## 文件所有权

- 主代理：battle/preview.js、placement.js/css、bridge.js、index.html及新battle/live.js/css；根义体过保.html入口、整合/浏览器验证/交接。
- engine代理：game/engine.js、tools/build-engine.cjs、tests/live-engine*.cjs/json。只抽取原41卡规则，提供浏览器与Node共用UMD。
- lan代理：server.cjs、game/room-client.js、room.html/js/css、启动义体过保客厅.cmd、tests/lan*.cjs/json。本地HTTP+WebSocket权威房间，服务器持有私牌，只按seat发视图。
- flow代理：flow.js、pages/entry-home.js、pages/setup.js、pages/result.js及必要各自CSS；禁止改battle/*。配置和真实结果接入。

每位工作者都不是独自在代码库，不回退他人修改；依接口整合，冲突先联系主代理。

## engine 接口（全局 GuobaoEngine，Node module.exports）

- `cards` 为卡ID映射，`decks` 为三预组对象数组（cards字段），`validateDeck(ids)` 返回 `{valid,errors}`。
- `create({decks:[ids,ids],fighters:[id,id],names:[name,name],seed?})` 返回match；必须拒绝非法牌组。
- `match.view(seat)` 返回只含公开盘面与该座位手牌的JSON视图；seat -1公共不含手牌；不得出现对手牌库内容/对手手牌内容。字段：id,revision,phase（swap/playing/animating/ended）,turn,swapDone[2],board[15],lanes[[n,n]x3],hand（仅seat 0/1）,handCounts[2],deckCounts[2],seat,fighters[2],names[2],windup[2],windupSpent[2],result（未结束null）,notice。windup公开mark为{ti,target,active}，不序列化lockedCard引用。result为{lanes:[[n,n]x3],total:[n,n],winner:-1/0/1}。
- `match.act(seat,action,revision?)` 返回`{ok,error?,motion?}`。支持 `{type:'swap',indices:[hi]}`, `{type:'ready'}`, `{type:'place',hi,ti}`, `{type:'pass'}`, `{type:'windup',ti}`。按真实回合/阶段/座位/范围校验，重复或过期revision拒绝。置换结束双方均ready才开打。
- place为真实抽牌/规则落牌；phase=animating并锁行动，turn仍保持刚出牌方。返回motion为{before:公共视图,after:公共视图,placement:{p,hi,ti,cid},preview:同下previewView结果}，没有私牌。调用`match.finish()`结束动画后才换手、自动处理真正无法行动的轮空/双方连续轮空结算。pass/windup也正常消耗行动且必要时结算。
- `match.choose(seat)`复用原公开信息AI，返回{hi,ti}或null；不得读对手手牌。`match.debugState()`仅测试/服务端使用，UI和网络不调用/不下发。
- `previewView(view,seat,cid,ti)`复用原resolvePlacement，返回 `{board,lanes,expanded:[ti],affected:[ti],changed:{ti:delta},removed:[ti],placement:ti|null,windup}`；预演不抽牌、不改传入view、不调用随机。单位替换/成长/护盾/起势/胜路加成等均应真实。`legal(view,seat,cid,ti)` 与 `windupOptions(view,seat)` 可对公开视图计算。
- 棋子卡牌增设稳定instance仅用于UI与起势公开标记，不能改变规则。分数包含原lane bonus。随机由seed内部rng，不全局替换Math.random。

## battle 视图及通信

- battle/index.html默认真实本地对局，`?demo=1`才保留旧固定样稿。新UI必须仍支持全部41卡、预演取消、拖动只预演、二次确认。
- 父流程iframe加载后子页面postMessage `{type:'guobao-live-ready'}`；父回 `{type:'guobao-live-config',config:{mode:'pvp'|'ai',decks:[ids,ids],fighters:[id,id],names:[name,name],background,reducedMotion}}`。child未收配置之前不正式启动；独立打开则用默认抢线/增幅及两人。
- child真实结算post `{type:'guobao-live-result',result,fighters,names}`；父验证source后保存Flow.state.result并路由result。result页禁止固定15:6或随意访问result跳假结算。
- 真实状态由本地match或room-client提供，`BattlePreview`保留渲染API，新增setLiveView(view,controller)契约由主代理实现。投影视图永不拥有private hand，手机只渲染自己seat.hand。
- 本地pvp每回合先交接遮罩，点身份才显示手牌；ai只显示玩家0；动画期间不显示新抽牌，锁重复提交；取消/返回/重开清计时器。

## 局域网协议与room-client

- 服务端静态HTTP服务本目录（不暴露根/用户文件），监听0.0.0.0，默认端口可用环境PORT覆盖；根/路径404等要安全，校验WebSocket Origin同源。
- REST `POST /api/rooms` 配置默认三预组，返回 `{roomId,hostToken,joinCode,joinUrl}`；`GET /api/network`返回可用IPv4地址/端口给主机展示/二维码。无跨域允许。
- WebSocket `/ws` 首条join `{type:'join',roomId,role:'host'|'player',token?,joinCode?,resumeToken?}`；host token只能公共视图，玩家凭joinCode先到先得seat，服务器发私密resumeToken，只认该connection绑定seat，不能由消息伪造座位。刷新用sessionStorage恢复当前seat；断开暂停，重连恢复，不重开。
- 消息：joined `{type:'joined',roomId,role,seat,resumeToken?,view,players}`；state `{type:'state',view,players,motion?}`；error `{type:'error',message}`。view每连接分别生成。预演仅本机，不广播给投影/对手。
- host控制 `{type:'start',revision?,config?}`，等两席加入且各自config就绪后创建match。player赛前 `{type:'configure',fighter,cards,name?}`（服务端validateDeck），用真实独立牌组；赛中 `{type:'action',action,revision,actionId}`。
- server place后广播公共motion和各私有view，约850ms后finish再广播。断开时停止行动推进/计时器，视图标记paused（可附字段）。服务器不能把debugState或room对象广播。
- `GuobaoRoom.connect({roomId,role,token?,joinCode?})` 返回client `{send(obj),close(),onstate(fn),onerror(fn),onjoined(fn)}`。事件可在加入前注册，或client保存最新state；WebSocket重连必须用resumeToken，断开/恢复状态告知UI。
- room.html为客厅创建/加入入口，电脑创建后用新battle/index.html?room=...&role=host&token=...作为公共投影，不显示手牌；手机加入后先配置自己的拳手/15张牌组，再进同battle/index.html?room=...&role=player&code=...。客户端配置流程可复用Flow.setup，通过URL控制房间模式。
- 界面只给用户必要连接动作、地址/二维码/人数/开始，不显示实现术语。局域网启动cmd中文说明路径稳定，不改防火墙或系统配置，不新增开机常驻服务。
