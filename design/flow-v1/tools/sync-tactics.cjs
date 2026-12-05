'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),E=require('../game/engine.js'),root=path.resolve(__dirname,'..'),ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'data.js'),'utf8'),ctx);vm.runInNewContext(fs.readFileSync(path.join(root,'card-copy.js'),'utf8'),ctx);
const points=ps=>ps.length?ps.map(p=>'['+p.join(',')+']').join(' '):'无',types={unit:'配件',spell:'协议',replace:'换装',summon:'禁装'};
const text=`# 当前42卡战术与规则

版本：${E.version}。从真实卡表和共用短能力生成，运行 node tools/sync-tactics.cjs 更新。详细坐标见[帮助](./help.html#cards)，可在[当前范围页](./tactics.html)切换朝向、锚点与飞线。

每人15张，起手5张，正常出牌补抽。普通/稀有同名最多2张，史诗同名最多1张，禁装整副最多1张。3×5共享棋盘，每路只由胜方计入该路威力。卡牌归属与脚下接口归属独立。

## 三个可直接试的决策

1. 布线争入口：练习wiring，用c01前推驱动部署到中路第2列（索引6），将前方第3列接通。c09只向上下布线，不能替代前推。
2. 低威力拆起势：练习counter，用2威力c14双向接口部署到6，跨到8抢走敌人的起势入口，保住7上的8威力主力。c04威力更高，但直推不能抢到8。
3. 献祭养核心：练习recycle，在6用r01热插拔替换c01，让5上的c33从2长到3。献祭会触发其他存活回收核；被献祭的核心不能自己继续成长。

抢线预组重视跳格与斜向入口；强化预组需要先放目标再用一次性增益；换装预组先装回收核再献祭、拆解。对方林烬可威胁低威力核心，砾山可拆空入口，游隼可跨两格接二级，白瓷可加3抢回单路。绝技占整个回合，不抽牌，也结束自己未兑现的起势。

c04/c08飞线将威力减1，正前布线改斜上或斜下。右方只镜像水平偏移，插画不翻转。两格范围没有遮挡或射线路径；越界坐标逐项忽略。c09命中己方上下接口时加2级、最高3级；敌方只夺取，不额外升级。

c25在己方之后的非协议部署后成长；c33在场时其他己方牌每被摧毁一张成长1。死亡时记录当时已有核心，整次行动后仅给仍存活的原实例结算；不复活，不回溯旧死亡。s01只强化上、下、前方三格友牌各1。

## AI与验收边界

实际单人使用统一行动搜索：普通部署、飞线、绝技与起势共同评分，最多6000次模拟；比较公开可能反制和己方原手牌后续。对方可能回应由公开42卡表推测，不表示知道其持牌，不读取对方手牌/牌库，也不预知补抽。搜索有裁剪，仍可能漏招。固定种子8局里已观测飞线、绝技和起势；自动结果不构成人类难度或配平结论。

## 逐卡事实

偏移[行,前向列]，上负下正。以下布线为标准模式，飞线另见上文。能力触发点以文字为准，空R不代表没有被动。

| ID | 名称 | 类型 | 接口 | 威力 | Y布线 | R作用 | 能力 |
|---|---|---|---:|---:|---|---|---|
`+ctx.window.FlowData.cards.map(card=>`| ${card.id} | ${card.name} | ${types[card.type]} | ${card.rank} | ${card.power} | ${points(card.Y)} | ${points(card.R)} | ${ctx.window.CardCopy.text(card).replace(/\|/g,'/')} |`).join('\n')+'\n';
fs.writeFileSync(path.join(root,'CURRENT-TACTICS.md'),text);console.log('已同步42卡当前战术说明');
