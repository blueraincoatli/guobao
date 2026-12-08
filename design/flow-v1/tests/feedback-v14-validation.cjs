'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../game/engine.js'),profileFactory=require('../game/profile.js');
const report={passed:false,checks:[],randomTurns:0,greedyTurns:0,abilities:0,flylines:0};
const clone=x=>JSON.parse(JSON.stringify(x));
function check(name,fn){fn();report.checks.push(name);}
function fixture(fighter,seat=0){const m=E.create({fighters:seat?[fighter,fighter]:[fighter,'baici'],seed:5});m.act(0,{type:'ready'});m.act(1,{type:'ready'});return m.view(seat);}
function card(cid,owner,power){return {cid,owner,power:power??E.cards[cid].power,instance:'test-'+cid};}
function invariant(m,decks){const s=m.debugState();for(let p=0;p<2;p++)assert.deepEqual([...s.hands[p],...s.decks[p],...s.played[p]].sort(),decks[p].slice().sort());const ids=s.board.filter(t=>t.card).map(t=>t.card.instance);assert.equal(ids.length,new Set(ids).size);s.board.forEach(t=>{assert(t.pawns>=0&&t.pawns<=3);if(t.card){assert(t.card.power>0);assert.equal(t.owner,t.card.owner,'有牌格必须仍属于牌主');}});assert(!Object.hasOwn(m.view(-1),'hand'));}
check('四角色技能双向、免疫、无效目标、预演不改盘面',()=>{
  for(const p of [0,1])for(const fighter of Object.keys(E.abilities)){
    const v=fixture(fighter,p);v.fighters[p]=fighter;v.board[6].card=card('c04',p,4);v.board[7].card=card('c04',1-p,2);v.board[8].card=card('c26',1-p,3);Object.assign(v.board[9],{card:null,owner:1-p,pawns:3});
    const before=JSON.stringify(v),ti={linjin:7,baici:6,youzhun:p?3:1,lishan:9}[fighter],next=E.previewAbility(v,p,ti);assert(next);assert.equal(JSON.stringify(v),before);
    if(fighter==='linjin'){assert.equal(next.board[7].card,null);assert(!E.previewAbility(v,p,8));}
    if(fighter==='baici')assert.equal(next.board[6].card.power,7);
    if(fighter==='youzhun'){assert.equal(next.board[ti].owner,p);assert.equal(next.board[ti].pawns,2);}
    if(fighter==='lishan'){assert.equal(next.board[9].owner,-1);assert.equal(next.board[9].pawns,0);}
    v.abilitySpent[p]=true;assert.equal(E.abilityOptions(v,p).length,0);assert.equal(E.previewAbility(v,p,ti),null);report.abilities++;
  }
});
check('绝技真实提交、每局一次、占回合、不消耗或抽牌、取消自己的起势',()=>{
  for(const fighter of Object.keys(E.abilities)){
    let tested=false;
    for(let seed=1;seed<10&&!tested;seed++){
      const m=E.create({fighters:[fighter,'baici'],seed});m.act(0,{type:'ready'});m.act(1,{type:'ready'});
      for(let turn=0;turn<30&&m.view(-1).phase!=='ended';turn++){
        const v=m.view(-1),p=v.turn,targets=E.abilityOptions(v,p);
        if(p===0&&targets.length){const hand=m.view(0).hand.slice(),counts=v.deckCounts.slice(),preview=E.previewAbility(v,p,targets[0]),r=m.act(p,{type:'ability',ti:targets[0]},v.revision);assert(r.ok);assert.equal(m.view(-1).phase,'animating');assert.deepEqual(m.view(0).hand,hand);assert.deepEqual(m.view(-1).deckCounts,counts);assert.deepEqual(m.view(-1).board,preview.board);assert(m.view(-1).abilitySpent[p]);assert.equal(m.view(-1).windup[p],null);assert(!m.act(p,{type:'ability',ti:targets[0]}).ok);m.finish();assert.equal(E.abilityOptions(m.view(-1),p).length,0);tested=true;break;}
        const action=m.chooseAction(p,{depth:1});assert(m.act(p,action).ok);if(m.view(-1).phase==='animating')m.finish();
      }
    }
    assert(tested,fighter+'真实技能应可使用');
  }
});
check('飞线双向预演、代价、真实落牌与非法方向拒绝',()=>{
  for(const p of [0,1])for(const wire of ['up','down']){
    const v=fixture('youzhun',p),ti=p?9:5,next=E.previewView(v,p,'c04',ti,wire),dr=wire==='up'?-1:1,target=ti+dr*5+(p?-1:1);
    assert.equal(next.board[ti].card.power,2);assert.equal(next.board[target].owner,p);assert.deepEqual(next.expanded,[target]);assert.equal(next.board[ti+(p?-1:1)].owner,-1);report.flylines++;
  }
  assert.equal(E.previewView(fixture('linjin'),0,'c01',0,'up'),null);
  for(let seed=1;seed<100;seed++){const m=E.create({seed});m.act(0,{type:'ready'});m.act(1,{type:'ready'});const v=m.view(0),hi=v.hand.indexOf('c04');if(hi<0)continue;const before=JSON.stringify(m.debugState());assert(!m.act(0,{type:'place',hi,ti:5,wire:'invalid'}).ok);assert.equal(JSON.stringify(m.debugState()),before);const pre=E.previewView(v,0,'c04',5,'up');assert(m.act(0,{type:'place',hi,ti:5,wire:'up'}).ok);assert.deepEqual(m.view(-1).board.map(t=>t.card?.power),pre.board.map(t=>t.card?.power));assert.equal(m.view(-1).board[5].card.wire,'up');return;}
  throw Error('没有取得飞线测试手牌');
});
check('群体增益降为1、低阶正前攻击、远距摧毁与屏蔽',()=>{
  for(const p of [0,1]){
    const v=fixture('linjin',p),ti=7,front=p?6:8,back=p?8:6;
    v.board[ti].owner=p;
    [2,12,front,back].forEach(i=>{v.board[i].card=card('c04',p,3);});
    const before=JSON.stringify(v),preview=E.previewView(v,p,'s01',ti);
    assert.deepEqual(preview.affected.slice().sort((a,b)=>a-b),[2,12,front].sort((a,b)=>a-b));
    [2,12,front].forEach(i=>assert.equal(preview.board[i].card.power,4));
    assert.equal(preview.board[back].card.power,3,'身后的友军不获得加成');
    assert.equal(JSON.stringify(v),before,'供能注入预演不能改动真实盘面');
  }
  const v=fixture('linjin');v.board[1].card=card('c04',0,3);v.board[5].card=card('c04',0,3);let next=E.previewView(v,0,'s01',0);assert.equal(next.board[1].card.power,4);assert.equal(next.board[5].card.power,4);
  v.board[1].card=card('c04',1,1);next=E.previewView(v,0,'c06',0);assert.equal(next.board[1].card,null);assert.equal(E.cards.c06.rank,1);
  v.board[0].pawns=2;v.board[2].card=card('c04',1,9);assert.equal(E.previewView(v,0,'c17',0).board[2].card,null);v.board[2].card=card('c26',1,3);assert(E.previewView(v,0,'c17',0).board[2].card);
});
check('接口倍增真正形成三级落点，敌方接口只夺取、不会直接升三级',()=>{
  for(const p of [0,1]){const v=fixture('youzhun',p),ti=p?9:5,next=E.previewView(v,p,'c09',ti);assert.equal(next.board[ti-5].pawns,3);assert.equal(next.board[ti+5].pawns,3);assert(E.legal(next,p,'c18',ti-5));assert.equal(next.board[ti].card.power,1);
    v.board[ti-5].owner=1-p;v.board[ti-5].pawns=1;assert.equal(E.previewView(v,p,'c09',ti).board[ti-5].pawns,1);}
});
check('本机档案、旧收藏备份合并、损坏和存储拒绝',()=>{
  const memory=new Map(),storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},P=profileFactory(storage),data={version:1,lineups:[{cards:['c01']},{cards:['c02']}]};assert(P.save(data));assert.deepEqual(P.load().lineups,data.lineups);
  memory.set('starlane_save_v1',JSON.stringify({owned:['c01','u01'],dust:12}));const backup=P.backup();memory.set('starlane_save_v1',JSON.stringify({owned:['c02','u02'],dust:20}));P.restore(backup,()=>true);assert.deepEqual(JSON.parse(memory.get('starlane_save_v1')).owned.sort(),['c01','c02','u01','u02']);assert.equal(JSON.parse(memory.get('starlane_save_v1')).dust,20);
  const old=P.backup();assert.throws(()=>P.restore('{bad'));assert.equal(P.backup().replace(/"exportedAt":.*\n/,''),old.replace(/"exportedAt":.*\n/,''));assert(!profileFactory({getItem:()=>null,setItem:()=>{throw Error('quota');}}).save(data));
});
check('固定种子与相同行动可以重放',()=>{
  function replay(){const m=E.create({seed:4242,fighters:['youzhun','lishan']});m.act(0,{type:'ready'});m.act(1,{type:'ready'});let n=0;while(m.view(-1).phase!=='ended'&&n++<80){const v=m.view(-1),a=m.chooseAction(v.turn,{depth:1});assert(m.act(v.turn,a).ok);if(m.view(-1).phase==='animating')m.finish();}const s=m.debugState();return {board:s.board.map(t=>{if(t.card)delete t.card.instance;return t;}),result:s.result,played:s.played,abilities:s.abilitySpent};}assert.deepEqual(replay(),replay());
});
check('10000个随机合法回合的牌张守恒、实例唯一与正常结束',()=>{
  let rnd=177;function random(n){rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd%n;}
  let games=0;
  while(report.randomTurns<10000){const decks=[E.decks[games%3].cards,E.decks[(games+1)%3].cards],fighters=Object.keys(E.abilities),m=E.create({decks,seed:games,fighters:[fighters[games%4],fighters[(games+1)%4]]});m.act(0,{type:'ready'});m.act(1,{type:'ready'});let n=0;
    while(m.view(-1).phase!=='ended'&&n++<90){const v=m.view(m.view(-1).turn),p=v.seat,actions=[];for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++)if(E.legal(v,p,v.hand[hi],ti)){actions.push({type:'place',hi,ti});if(['c04','c08'].includes(v.hand[hi]))for(const wire of ['up','down'])actions.push({type:'place',hi,ti,wire});}E.abilityOptions(v,p).forEach(ti=>actions.push({type:'ability',ti}));E.reconnectOptions(v,p).forEach(ti=>actions.push({type:'reconnect',ti}));E.windupOptions(v,p).forEach(o=>actions.push({type:'windup',ti:o.ti}));assert(actions.length);assert(m.act(p,actions[random(actions.length)]).ok);invariant(m,decks);if(m.view(-1).phase==='animating')m.finish();report.randomTurns++;}
    assert.equal(m.view(-1).phase,'ended');games++;
  }
  report.randomGames=games;
});
check('24000次洗牌的四张指定卡相对顺序无显著偏差',()=>{
  const ids=Object.values(E.cards).filter(c=>c.type==='unit').slice(0,15).map(c=>c.id),four=ids.slice(0,4),counts={};
  for(let seed=0;seed<24000;seed++){const s=E.create({decks:[ids,ids],seed}).debugState(),order=s.hands[0].concat(s.decks[0]).filter(id=>four.includes(id)).join(',');counts[order]=(counts[order]||0)+1;}
  assert.equal(Object.keys(counts).length,24);report.shuffleChiSquare=Object.values(counts).reduce((sum,n)=>sum+(n-1000)**2/1000,0);assert(report.shuffleChiSquare<41.6);
});
check('贪心AI超过1000个实际回合，不在有技能可用时错误轮空',()=>{
  let games=0;while(report.greedyTurns<1000){const m=E.create({seed:games,fighters:[Object.keys(E.abilities)[games%4],Object.keys(E.abilities)[(games+1)%4]]});m.act(0,{type:'ready'});m.act(1,{type:'ready'});let n=0;while(m.view(-1).phase!=='ended'&&n++<90){const p=m.view(-1).turn,action=m.chooseAction(p,{depth:1});assert.notEqual(action.type,'pass');assert(m.act(p,action).ok);if(m.view(-1).phase==='animating')m.finish();report.greedyTurns++;}assert.equal(m.view(-1).phase,'ended');games++;}report.greedyGames=games;
});
report.passed=true;fs.writeFileSync(path.join(__dirname,'feedback-v14-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
