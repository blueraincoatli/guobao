'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const E=require('../game/engine.js'),report={passed:false,probes:0,checks:[]};
const clone=value=>JSON.parse(JSON.stringify(value));
function check(name,fn){fn();report.checks.push(name);}
function view(seat=0){const v=E.create({seed:42}).view(seat);v.phase='playing';v.board.forEach(t=>{t.owner=seat;t.pawns=3;});return v;}
function put(v,i,cid,owner,power=5){v.board[i].card={cid,owner,power,instance:'fixture-'+i};}
function indices(ti,offsets,seat){
  const result=[];
  for(const [dr,dc] of offsets){const r=Math.floor(ti/5)+dr,c=ti%5+dc*(seat?-1:1);if(r>=0&&r<3&&c>=0&&c<5)result.push(r*5+c);}
  return result;
}
function totals(board){
  return [0,1,2].map(row=>{
    const powers=[0,0],bonuses=[0,0];
    for(const tile of board.filter(t=>t.r===row))if(tile.card){powers[tile.card.owner]+=tile.card.power;bonuses[tile.card.owner]+=tile.card.bonus||0;}
    if(powers[0]>powers[1])powers[0]+=bonuses[0];else if(powers[1]>powers[0])powers[1]+=bonuses[1];
    return powers;
  });
}
check('所有直接加减威力牌：左右方/15锚点/牌归属与接口归属分离，范围外不改威力',()=>{
  for(const card of Object.values(E.cards).filter(c=>['buff','debuff','nova'].includes(c.eff?.type)))for(const p of [0,1])for(let ti=0;ti<15;ti++)for(const owner of [0,1]){
    const v=view(p);
    v.board.forEach((t,i)=>{t.owner=1-owner;put(v,i,i%4===0?'c26':'c01',owner);});
    v.board[ti].owner=p;if(card.type!=='spell')v.board[ti].card=null;
    const before=JSON.stringify(v),next=E.previewView(v,p,card.id,ti),targets=indices(ti,card.R,p);
    assert(next);assert.equal(JSON.stringify(v),before);
    for(let i=0;i<15;i++){
      if(card.type!=='spell'&&i===ti){assert.equal(next.board[i].card.power,card.power);continue;}
      const old=v.board[i].card,shield=E.cards[old.cid].eff?.type==='shield';
      let amount=0;
      if(targets.includes(i)){
        if(card.eff.type==='buff'&&owner===p)amount=card.eff.amt;
        if(!shield&&(card.eff.type==='nova'||card.eff.type==='debuff'&&owner!==p))amount=-card.eff.amt;
      }
      assert.equal(next.board[i].card.power,5+amount,`${card.id} seat=${p} anchor=${ti} target=${i}`);
      assert.equal(next.changed[i]||0,amount);
    }
    assert.deepEqual(next.affected,targets);assert.deepEqual(next.lanes,totals(next.board));report.probes++;
  }
});
check('屏蔽提示仅在伤害或摧毁被抵挡时出现，预演与结算一致',()=>{
  for(const p of [0,1]){
    const v=view(p),front=p?6:8;
    put(v,front,'c26',p,3);
    assert.deepEqual(E.previewView(v,p,'c06',7).blocked,[]);
    assert.deepEqual(E.previewView(v,p,'s01',7).blocked,[]);
    assert.deepEqual(E.previewView(v,p,'u01',7).blocked,[{ti:front,kind:'nova',amount:2}]);
    v.board[front].card.owner=1-p;
    assert.deepEqual(E.previewView(v,p,'s02',7).blocked,[{ti:front,kind:'debuff',amount:2}]);
    put(v,front+(p?-1:1),'c32',1-p,4);
    assert.equal(E.previewView(v,p,'c17',7).blocked[0].kind,'destroy');
    put(v,front+5,'c36',p,3);
    assert.deepEqual(E.previewView(v,p,'c28',7).blocked.map(hit=>hit.ti),[front,front+5]);
  }
  const m=E.create({practice:'surge'}),v=m.view(0),a=E.previewView(v,0,'c28',6);
  assert.deepEqual(a.blocked,[{ti:2,kind:'nova',amount:2}]);
  const r=m.act(0,{type:'place',hi:1,ti:6});
  assert.deepEqual(r.motion.preview.blocked,a.blocked);m.finish();
  assert.equal(m.view(0).board[2].card.power,3);assert.deepEqual(m.view(0).result.total,[7,6]);
});
check('协议击破仅触发锚点上的自适应核，回收核不成长',()=>{
  for(const p of [0,1]){
    const v=view(p);put(v,7,'c25',p,2);put(v,8,'c01',p,1);put(v,0,'c33',p,2);
    // 脚下接口属于施法者，锚点上的牌可以属于另一方。
    v.board[7].card.power=4;v.board[8].card.owner=1-p;
    put(v,6,'c01',1-p,1);put(v,9,'c01',1-p,1);
    const preview=E.previewView(v,p,'s02',7);
    assert.equal(preview.board[7].card.power,4,'只消灭敌牌，不触发己方回收');
    v.board[7].card.owner=1-p;v.board[0].card.owner=1-p;
    const next=E.previewView(v,p,'s02',7);
    assert.equal(next.board[7].card.power,5);assert.equal(next.changed[7],1);
    assert(!next.changed[0]);
    assert.deepEqual(next.powerChanges.filter(x=>x.ti===7).map(x=>x.kind),['grow']);
  }
});
check('侧步/前推/强扭只布线或提供自身威力，普通落牌不会触发自适应核',()=>{
  for(const p of [0,1])for(const cid of ['c01','c03','c04','c09','c13']){
    const v=view(p);put(v,0,'c25',p,2);put(v,14,'c01',p,4);put(v,4,'c01',1-p,4);
    const next=E.previewView(v,p,cid,7);
    assert.equal(next.board[0].card.power,2);assert.equal(next.board[14].card.power,4);
    assert.equal(next.board[4].card.power,4);
    assert.deepEqual(next.powerChanges.filter(x=>x.amount>0),[]);
    assert.deepEqual(next.lanes,totals(next.board));
  }
});
check('自适应核只按被移除的牌主成长，协议、配件击杀与换装均只计一次',()=>{
  for(const p of [0,1]){
    const v=view(p);
    put(v,0,'c25',p,1);put(v,14,'c25',1-p,1);
    const target=p?6:8;
    put(v,target,'c04',1-p,1);
    const spell=E.previewView(v,p,'s02',7);
    assert.equal(spell.board[target].card,null);
    assert.deepEqual(spell.powerChanges.filter(e=>e.kind==='grow'),[{ti:14,amount:1,kind:'grow',source:14}]);
    const unit=E.previewView(v,p,'c06',7);
    assert.equal(unit.board[target].card,null);
    assert.equal(unit.board[0].card.power,1);
    assert.equal(unit.board[14].card.power,2);
    put(v,7,'c04',p);
    const swap=E.previewView(v,p,'r01',7);
    assert.equal(swap.board[0].card.power,2);
    assert.equal(swap.board[14].card.power,1);
  }
});
check('两张自适应核独立累加，受伤后和成长超过三次后仍正常加分',()=>{
  for(const p of [0,1]){
    const v=view(p);
    put(v,0,'c25',p,2);v.board[0].card.growth=3;
    put(v,14,'c25',p,6);v.board[14].card.growth=2;
    put(v,7,'c01',p);
    const preview=E.previewView(v,p,'r01',7);
    assert.equal(preview.board[0].card.growth,4);
    assert.equal(preview.board[0].card.power,3);
    assert.equal(v.board[0].card.growth,3);
    assert.equal(preview.board[14].card.growth,3);
    assert.equal(preview.board[14].card.power,7);
    assert.deepEqual(preview.powerChanges,[{ti:0,amount:1,kind:'grow',source:0},{ti:14,amount:1,kind:'grow',source:14}]);
    assert.equal(v.board[14].card.growth,2);
  }
});
check('返修与被动分开，实战、预演、AI模拟与按操作恢复均在第四次继续成长',()=>{
  const deck=['c25','c01','c01','c04','c04','c06','c06','c03','c03','c05','c09','r01','r01','r02','r03'];
  const config={seed:56,matchId:'gb-growth-test',fighters:['baici','linjin'],decks:[deck,E.decks[1].cards]};
  const m=E.create(config),journal=[];
  function submit(match,p,action){
    const result=match.act(p,action);
    assert(result.ok,result.error);
    if(result.motion)assert(match.finish().ok);
    if(match===m)journal.push([p,action]);
  }
  for(const p of [0,1])submit(m,p,{type:'ready'});
  submit(m,0,{type:'place',hi:m.view(0).hand.indexOf('c25'),ti:0});
  submit(m,1,{type:'pass'});
  submit(m,0,{type:'ability',ti:0});
  assert.equal(m.view(0).board[0].card.power,4);
  submit(m,1,{type:'pass'});
  submit(m,0,{type:'place',hi:m.view(0).hand.indexOf('c01'),ti:5});
  assert.equal(m.view(0).board[0].card.power,4);
  assert.equal(m.view(0).board[0].card.growth,undefined);
  for(let i=1;i<=4;i++){
    submit(m,1,i===4?{type:'ability',ti:0}:{type:'pass'});
    const v=m.view(0),move=E.searchActions(v,0,v.hand).find(a=>a.type==='place'&&a.ti===5&&E.cards[a.cid].type==='replace');
    const preview=E.previewView(v,0,move.cid,move.ti);
    const ai=E.simulateAction(v,0,move);
    submit(m,0,move);
    const core=m.view(-1).board[0].card;
    assert.equal(core.growth,i);
    assert.equal(core.power,4+i-(i===4?3:0));
    assert.deepEqual(core,preview.board[0].card);
    assert.deepEqual(core,ai.board[0].card);
    assert.equal(preview.powerChanges.filter(e=>e.kind==='grow').length,1);
  }
  const resumed=E.create(config);
  for(const [p,action] of journal)submit(resumed,p,action);
  assert.deepEqual(resumed.view(0),m.view(0));
});
check('接口倍增器仅上下升级空接口，不替换或强化目标牌，不修改有牌格接口',()=>{
  for(const p of [0,1]){
    const v=view(p);v.board[2].pawns=1;v.board[12].pawns=2;put(v,2,'c01',1-p,4);put(v,12,'c01',p,5);
    const next=E.previewView(v,p,'c09',7);
    assert.equal(next.board[2].pawns,1);assert.equal(next.board[12].pawns,2);
    assert.equal(next.board[2].card.power,4);assert.equal(next.board[12].card.power,5);assert.deepEqual(next.changed,{});
    assert.deepEqual(next.lanes,totals(next.board));
  }
});
check('48卡两方15锚点的差分完整，越界不绕行，相同输入不污染后续预演',()=>{
  for(const c of Object.values(E.cards))for(const p of [0,1])for(let ti=0;ti<15;ti++){
    const v=view(p);put(v,0,'c25',p,3);put(v,14,'c33',p,2);
    if(c.type==='replace')put(v,ti,'c01',p,5);else if(c.type!=='spell')v.board[ti].card=null;
    const original=JSON.stringify(v),next=E.previewView(v,p,c.id,ti);
    assert(next);assert.deepEqual(E.previewView(v,p,c.id,ti),next);assert.equal(JSON.stringify(v),original);
    for(let i=0;i<15;i++){
      const old=v.board[i].card,after=next.board[i].card;
      const amount=i===ti&&c.type!=='spell'?after.power-c.power:old&&!after?-old.power:old&&after?after.power-old.power:0;
      assert.equal(next.changed[i]||0,amount,`${c.id}@${ti}/${p}: ${i}差分`);
    }
    assert.deepEqual(next.expanded,c.type==='spell'?[]:indices(ti,c.Y,p).filter(i=>!v.board[i].card));assert.deepEqual(next.lanes,totals(next.board));report.probes++;
  }
});
check('重复牌有实际取舍，同类型同接口同威力同范围同能力的完全重复卡被拒绝',()=>{
  const signatures=new Map();
  for(const c of Object.values(E.cards)){
    const sorted=points=>points.map(x=>x.join(',')).sort();
    const key=JSON.stringify([c.type,c.rank,c.power,sorted(c.Y),sorted(c.R),c.eff||null,c.socketBoost||1]);
    assert(!signatures.has(key),`${c.id}与${signatures.get(key)}完全重复`);signatures.set(key,c.id);
  }
  assert(E.cards.c07.power>E.cards.c15.power);assert(E.cards.c15.Y.length>E.cards.c07.Y.length);
  assert.equal(E.cards.c04.Y.length,0);assert.equal(E.cards.c01.Y.length,1);assert(E.cards.c04.power>E.cards.c01.power);
  assert.equal(E.cards.c22.Y.length,0);assert(E.cards.c22.power>E.cards.c16.power);assert(E.cards.c16.power>E.cards.c32.power);
  assert.notDeepEqual(E.cards.r02.Y,E.cards.r03.Y);assert.equal(E.cards.c06.eff.amt,1);
});
check('显示资料、卡面能力与规则输入一致',()=>{
  const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../data.js'),'utf8'),ctx);vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../card-copy.js'),'utf8'),ctx);
  for(const c of ctx.window.FlowData.cards)for(const key of ['rank','power','Y','R','eff','socketBoost'])assert.deepEqual(clone(c[key]??null),clone(E.cards[c.id][key]??null),c.id+'.'+key);
  assert(ctx.window.CardCopy.text(E.cards.c09).includes('不增加牌的威力'));assert(ctx.window.CardCopy.text(E.cards.c25).includes('不限距离'));
});
report.passed=true;fs.writeFileSync(path.join(__dirname,'scoring-regression-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
