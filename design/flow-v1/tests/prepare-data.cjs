// 仅在卡表发生变化时运行；只读正式游戏，输出独立样稿数据。
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const base = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.resolve(base, '../../星冠对决-v4.html'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(source.match(/var CARDS\s*=\s*(\[[\s\S]*?\n\]);/)[0] + source.match(/var STYLE_DECKS\s*=\s*(\[[\s\S]*?\n\]);/)[0], ctx);
// 显示层独立换题材；正式卡表、存档 ID 和规则数值保持只读。
const naming = {
 c01:['前推驱动','PD-02 基础直推伺服','向前方拓展一个接口。基础威力 2。'],
 c02:['抬升接头','UP-01 双轴抬升接头','向上方和前方各拓展一个接口。基础威力 1。'],
 c03:['侧步驱动','SD-01 斜向步态驱动','向前方和下斜前方各拓展一个接口；出牌方向改变时，前后方向自动镜像。'],
 c04:['强扭电机','TM-03 高扭矩直推电机','向前方拓展一个接口。基础威力 3。'],
 c05:['供能接头','PW-02 上斜供能接头','向前方拓展一个接口；部署时，技能范围内的友方牌威力 +2。'],
 c06:['干扰探针','EM-02 下斜干扰探针','向前方拓展一个接口；部署时，技能范围内的敌方牌威力 -2，降至 0 或以下则摧毁。'],
 c13:['散扰线圈','EM-01 双点散扰线圈','向前方拓展一个接口；部署时，技能范围内的敌方牌威力 -1，降至 0 或以下则摧毁。'],
 c14:['双向接口','BI-02 前后贯通接口','向前方和后方各拓展一个接口。基础威力 2。'],
 c07:['下挂支架','BR-04 下挂式分线支架','向前方和下方各拓展一个接口。基础威力 4。'],
 c08:['重拳伺服','PS-05 重拳动力伺服','向前方拓展一个接口。基础威力 5。'],
 c09:['独立电池','BT-03 独立输出电池','不拓展接口。仅需 1 级接口，基础威力 3。'],
 c10:['胜路增压','LB-04 胜路稳压阀','向前方拓展一个接口；所在路获胜时，总分额外 +4。'],
 c11:['脉冲助推','PB-02 斜接脉冲助推器','向前方和上斜前方拓展接口；部署时，技能范围内的友方牌威力 +2。'],
 c15:['三向分线','TH-04 三向动力分线器','向前方、上方和下方各拓展一个接口。基础威力 4。'],
 c19:['双路供能','DP-01 双路低压供能器','向前方拓展一个接口；部署时，技能范围内的友方牌威力 +1。'],
 c21:['斜接助推','OB-02 斜接供能支架','向上斜前方拓展一个接口；部署时，技能范围内的友方牌威力 +2。'],
 c12:['高功供能','HP-03 高功率供能器','向前方和上方拓展接口；部署时，技能范围内的友方牌威力 +3。'],
 c16:['重载动力','HD-06 三级重载动力组','需 3 级接口。向前方拓展一个接口，基础威力 6。'],
 c17:['熔断刃','FC-01 下斜熔断切割器','向前方拓展一个接口；部署时，摧毁技能范围内的敌方牌。具有屏蔽效果的牌可免疫。'],
 c18:['三叉接口','TR-05 三叉前端接口','向前方、上斜前方和下斜前方各拓展一个接口。基础威力 5。'],
 c20:['深度干扰','EM-03 双点深度干扰器','向前方拓展一个接口；部署时，技能范围内的敌方牌威力 -3，降至 0 或以下则摧毁。'],
 c22:['极限动力','MAX-07 极限输出动力组','需 3 级接口。向前方拓展一个接口，基础威力 7。'],
 c23:['数据分接','DS-01 扩展数据分接器','向前方拓展一个接口；部署时，额外从牌组抽 1 张牌。'],
 c24:['断供探针','CUT-01 双点断供探针','向前方拓展一个接口；部署时，技能范围内的敌方接口等级 -1，降至 0 则变为中立。'],
 c25:['自适应核','AD-01 自适应功率核心','向前方连通一个接口。在场时，每失去一张其他己方场上牌，本牌威力 +1，成长无上限。换装献祭和主动拆解也计入，外部强化另计。'],
 c26:['屏蔽装甲','SH-03 主动屏蔽装甲','向前方和上方拓展接口。本牌免疫敌方减益、摧毁，以及双方的过载脉冲减威力效果。'],
 c27:['拆解回收臂','RC-02 双点拆解回收臂','向前方拓展一个接口；部署时，摧毁技能范围内威力最高的一张友方牌，本牌增加等同于其当前威力的威力。'],
 c28:['爆闪线圈','NV-02 三点爆闪线圈','向前方拓展一个接口；部署时，技能范围内所有牌威力 -2，降至 0 或以下则摧毁。具有屏蔽效果的牌可免疫。'],
 c29:['反测增幅','RF-02 双点反测增幅器','向前方拓展一个接口；部署时，技能范围内每有一张敌方牌，本牌威力 +2。'],
 c30:['断网震荡器','CUT-03 三点断网震荡器','不拓展接口。部署时，技能范围内的敌方接口等级 -1，降至 0 则变为中立。'],
 c31:['缓存接头','DS-01L 轻型缓存接头','向前方拓展一个接口；部署时，额外从牌组抽 1 张牌。'],
 c32:['重载屏蔽甲','SH-06 三向重载屏蔽甲','向前方、上方和下方拓展接口。本牌免疫敌方减益、摧毁，以及双方的过载脉冲减威力效果。'],
 s01:['供能注入','IN-P2 十字供能协议','以任意己方接口为注入点，相邻四格的友方牌威力 +2。不占格，不拓展接口。'],
 s02:['干扰注入','IN-E2 十字干扰协议','以任意己方接口为注入点，相邻四格的敌方牌威力 -2，降至 0 或以下则摧毁。不占格，不拓展接口。'],
 s03:['断供指令','IN-C1 十字断供协议','以任意己方接口为注入点，相邻四格的敌方接口等级 -1，降至 0 则变为中立。不占格，不拓展接口。'],
 s04:['数据刷新','IN-D2 数据刷新协议','以任意己方接口为注入点，从牌组抽 2 张牌。不占格，不拓展接口。'],
 r01:['热插拔','SW-04 标准热插拔组件','摧毁一张己方牌并在原格换装，无视接口等级；向前方拓展一个接口。基础威力 4。'],
 r02:['功率转接','SW-01 功率继承转接桥','摧毁一张己方牌并在原格换装，无视接口等级；本牌基础威力 1，加上旧牌当前威力；向前方拓展一个接口。'],
 r03:['余热重构','SW-03 余热功率重构器','摧毁一张己方牌并在原格换装，无视接口等级；本牌基础威力 3，加上旧牌当前威力；向前方拓展一个接口。'],
 u01:['过载','MIL-N2 军用过载脉冲组','需 3 级接口。向前方拓展接口；部署时，相邻四格的所有牌威力 -2，降至 0 或以下则摧毁，具有屏蔽效果的牌可免疫。整副牌组的禁装合计限 1 张。'],
 u02:['同频联动','MIL-L1 军用同频联动阵列','需 3 级接口。向前方及两侧斜前方拓展接口；部署时，本路每有一张其他己方牌，本牌威力 +1。整副牌组的禁装合计限 1 张。']
};
const typeLabels = {unit:'配件',spell:'协议',replace:'换装',summon:'禁装'};
const arts = {unit:'parts-step.png',spell:'parts-boost.png',replace:'parts-replace.png',summon:'parts-overdrive.png'};
const cards = ctx.CARDS.map(c => {
 const entry = naming[c.id];
 if(!entry) throw new Error('缺少题材映射：'+c.id);
 const type = c.type || 'unit';
 const art = c.id==='c08'||c.id==='c04'||c.eff&&c.eff.type==='shield' ? 'parts-overdrive.png' : c.id==='c14' ? 'parts-replace.png' : c.eff&&['buff','grow','draw'].includes(c.eff.type) ? 'parts-boost.png' : arts[type];
 return {id:c.id,name:entry[0],original:entry[0],legacyName:c.name,model:entry[1],type,typeLabel:typeLabels[type],rank:c.rank,power:c.power,rar:c.rar,Y:c.Y,R:c.R,...(c.eff?{eff:c.eff}:{}),flavor:entry[2].replaceAll('威力','威力').replaceAll('技能范围','作用区').replaceAll('拓展','连通'),art:'assets/'+art};
});
const deckCopy = [
 ['抢线 · 三线突进','抢线','用抬升接头、侧步驱动与双向接口连通多路，三向分线接续扩展；断供指令削减敌方接口等级，争取新的部署入口。'],
 ['增幅 · 核心共振','增幅','先装自适应核，其他己方牌被摧毁时积累威力；让主力处于供能接头、脉冲助推和供能注入的技能范围内。'],
 ['换装 · 余烬重构','换装','以己方旧配件作为换装入口，无视接口等级重新部署；功率转接与余热重构保留旧牌当前威力，干扰注入削弱敌牌。']
];
const decks = ctx.STYLE_DECKS.map((d,i) => ({...d,name:deckCopy[i][0],title:deckCopy[i][1],desc:deckCopy[i][2].replaceAll('威力','威力').replaceAll('技能范围','作用区').replaceAll('扩展','布线')}));
const fighters = [
 {id:'linjin',name:'林烬',art:'assets/fighter-player.webp',tag:'灰烬未冷',line:'保修早过了。还能打。',number:'01'},
 {id:'baici',name:'白瓷',art:'assets/fighter-baici.webp',tag:'瓷面裂痕',line:'裂了，再接上。',number:'02'},
 {id:'youzhun',name:'游隼',art:'assets/fighter-male-agile.webp',tag:'极速掠袭',line:'他们只看见我的残影。',number:'03'},
 {id:'lishan',name:'砾山',art:'assets/fighter-male-heavy.webp',tag:'重装压境',line:'旧零件，也有硬骨头。',number:'04'}
];
const invariantFields = ['id','rank','power','rar','Y','R','eff'];
cards.forEach((card,i) => {
 const sourceCard = ctx.CARDS[i];
 invariantFields.forEach(key => {
  if(JSON.stringify(card[key])!==JSON.stringify(sourceCard[key])) throw new Error(card.id+' 规则值发生变化：'+key);
 });
 if(card.type!==(sourceCard.type||'unit')) throw new Error(card.id+' 类型发生变化');
 if(card.original!==card.name) throw new Error(card.id+' 显示名不一致');
 if(/星空|星光|星云|星核|银河|阵地|红区|黄区|法术|献祭|召唤/.test([card.name,card.model,card.flavor].join(' '))) throw new Error(card.id+' 包含旧题材用语');
 if(/\p{Extended_Pictographic}/u.test(JSON.stringify(card))) throw new Error(card.id+' 包含 emoji');
});
if(cards.length!==41 || new Set(cards.map(c=>c.id)).size!==41 || Object.keys(naming).length!==41) throw new Error('卡牌数量或 ID 异常');
decks.forEach((deck,i) => {
 if(JSON.stringify(deck.cards)!==JSON.stringify(ctx.STYLE_DECKS[i].cards)) throw new Error(deck.id+' 预组发生变化');
});
fs.writeFileSync(path.join(base,'data.js'),'// 独立赛博朋克显示层；卡牌 ID、类型、范围、效果与预组读取自正式游戏。\nwindow.FlowData = '+JSON.stringify({fighters,decks,cards,typeLabels},null,2)+';\n');
console.log(JSON.stringify({cards:cards.length,decks:decks.map(d=>({id:d.id,total:d.cards.length}))}));
