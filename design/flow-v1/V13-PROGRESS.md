# V13 上下文快照（已收口）

更新：2026-12-05。本文件为制作中的简短快照，最终交接以主代理更新的 HANDOFF.md 为准。

## 目标与约束

- 最新赛博画面接入旧版全部41卡规则、真实抽牌/回合/起势/结算，支持本机同屏和电脑对手。
- 三设备客厅：电脑/投影仅公共棋盘，两部手机各自配置拳手与15张牌组、持有本席私牌。
- 始终中文交谈；代码不新增 emoji。旧正式 HTML 作为只读规则参照。
- 当前接口约束见 LIVE-CONTRACT.md；V12紧凑手牌、选牌二次确认、拖动只预演及既有视觉约束继续有效。

## 文件所有权与接口

- 主代理：battle/preview.js、live.js/css、effect-language 扩展、battle入口及最终整合/视觉验证。
- live_engine：game/engine.js、tools/build-engine.cjs、引擎测试。UMD `GuobaoEngine.create()`；match的 view/act/finish/choose；公共 view(-1) 无 hand；debugState 不用于UI和网络。
- lan_room：server.cjs、game/room-client.js、room页面和根启动cmd、LAN测试。服务端按连接绑定seat，客户端不可指定行动身份；同源 WebSocket、暂停断连、resumeToken恢复。
- live_flow：flow.js、pages/entry-home.js、setup.js、result.js及必要样式。父向牌局iframe传配置，接真实结果；手机通过临时连接configure后由iframe恢复同席。
- live_context_review：仅只读架构/私密性复核及本快照，不编辑其他人负责的文件。

## 已有证据

- tests/live-engine-results.json 标记通过：41卡双向/15锚点/两种盘面规则差分；主代理已收到2460组、18局完成的报告。
- tests/lan-results.json 标记通过：3个独立浏览器上下文，18行动完成同一真实结算；含投影无hand、跨席伪造拒绝、重复行动拒绝、断连动画暂停/重连、过期revision、motion无手牌及静态越界404等。
- 以上是各所有者生成的已有证据，本审阅者未重复规则差分或LAN全套测试。主代理仍在进行实际新UI联调与验收，不能据此宣称最终画面已完成。

## 独立只读审阅结论

- server对投影固定view(-1)，额外删除hand；玩家视图由connection.seat生成；motion.before/after及preview仅公开盘面，没有全部hands/decks/lockedCard。
- 行动调用match.act(client.seat,...)，消息中的伪造seat无效；host无法行动；私密恢复令牌只发本席，存当前标签页sessionStorage。
- 正式分数按每路胜者得分累计；Flow.acceptResult与引擎规则一致，校验total/winner；父仅接受当前牌局iframe的source；无固定样例结算。
- 动画服务端在任意必须设备断连时暂停，保留剩余时间，重连后继续。页面离开清本地AI/结算主timer及room连接。
- 已向主代理报告并获确认修复：同revision重连仍残留断线文案；lobby空board渲染；落牌标记旧timer污染风险。

## 最终收口

- 主代理已完成实际新UI三端18手到7:13结算、手机消息私牌检查、本地不同角色完整配置/交接/结算及AI实际行动。证据与新截图见HANDOFF首节V13。
- 已修活动局配置导航保护，server终局允许configure再start采用新配置；DOM赛中换人由bridge禁用；手机控制器大卡横滑为明确的私密控台方案，桌面仍紧凑五牌。
- 当前默认8787客厅服务以可停止前台会话运行；实体手机/物理投影待现场确认。下面保留初审历史，以本节及HANDOFF最新为准。

## 初审历史

- 已报主代理：手机牌局父页“返回配置”可进入setup，但server在room.match存在时始终拒绝configure，包含ended；因此下一局也不能重新选拳手/牌组。需明确活动对局返回操作，以及终局后的重配策略。
- 已报主代理：live模式原赛中换人按钮仍可能仅改变渲染拳手而未改变权威match；建议禁用，避免真实配置与画面不一致。
- 已报主代理：live.css控制器手机手牌设112px和横向滚动，与V12五牌紧凑不横滑存在冲突；最终由主代理结合最新用户意图收口。
- 最终真实UI整局、电脑对手、同屏交接、两手机实际配置及投影验收由主代理和对应所有者继续完成，完成后更新HANDOFF并处理历史“未接入真实规则”的过时说明。
