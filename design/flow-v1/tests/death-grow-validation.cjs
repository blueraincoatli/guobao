'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../game/engine.js');
const report={passed:false,checks:[]};
function check(name,fn){fn();report.checks.push(name);}
function card(cid,owner,power){return {cid,owner,power:power??E.cards[cid].power,instance:'fixture-'+cid+'-'+owner+'-'+Math.random()};}
function view(){const v=E.create().view(0);v.phase='playing';v.board.forEach(t=>{t.owner=0;t.pawns=3;t.card=null;});return v;}
check('自适应核仍是一级1威力，新牌二级2威力，48卡与换装预组合规',()=>{
  assert.equal(E.cards.c25.rank,1);assert.equal(E.cards.c25.power,1);assert.equal(E.cards.c25.eff.type,'grow');assert(!Object.hasOwn(E.cards.c25.eff,'limit'));
  assert.equal(E.cards.c33.rank,2);assert.equal(E.cards.c33.power,2);assert.equal(Object.keys(E.cards).length,48);assert(E.decks[2].cards.includes('c33'));E.decks.forEach(d=>assert(E.validateDeck(d.cards).valid));
});
check('左右两方被减分归零均成长，每张各计一次，两核心独立成长',()=>{
  for(const owner of [0,1]){
    const v=view(),actor=1-owner,ti=7,home=owner?4:0,second=owner?14:10,front=actor?1:3;
    v.board[home].card=card('c33',owner);v.board[second].card=card('c33',owner);v.board[front].card=card('c04',owner,1);v.board[front+10].card=card('c04',owner,1);v.board[ti].owner=actor;
    const before=JSON.stringify(v),next=E.previewView(v,actor,'c13',ti);assert.equal(next.board[home].card.power,4);assert.equal(next.board[second].card.power,4);assert.equal(next.removed.length,2);assert.equal(next.changed[home],2);assert.equal(next.changed[second],2);assert.equal(JSON.stringify(v),before);
  }
});
check('换装献祭一次成长，被换装的核心不能继续触发',()=>{
  const v=view();v.board[0].card=card('c33',0);v.board[5].card=card('c33',0,6);
  const next=E.previewView(v,0,'r01',5);assert.equal(next.board[0].card.power,3);assert.equal(next.board[5].card.cid,'r01');assert.equal(next.board[5].card.power,4);
});
check('主动拆解触发成长，回收臂仍继承受害牌的原威力',()=>{
  const v=view();v.board[0].card=card('c33',0);v.board[2].card=card('c04',0,5);
  const next=E.previewView(v,0,'c27',6);assert.equal(next.board[0].card.power,3);assert.equal(next.board[2].card,null);assert.equal(next.board[6].card.power,7);
});
check('敌方直接摧毁与减分协议触发成长，旧标记不触发',()=>{
  const v=view();v.board[0].card=card('c33',0);v.board[7].card=card('c04',0,7);v.board[9].owner=1;
  assert.equal(E.previewView(v,1,'c17',9).board[0].card.power,3);
  v.board[7].card.power=2;v.board[8].owner=1;assert.equal(E.previewView(v,1,'s02',8).board[0].card.power,3);
  v.windup=[null,{ti:8,target:7,active:true}];assert.equal(E.previewView(v,1,'c01',8).board[0].card.power,2);
});
check('核心与其他友军同次被消灭时不会靠成长复活，存活核心累加两次',()=>{
  const v=view();v.board[0].card=card('c33',0);v.board[3].card=card('c04',0,1);v.board[8].card=card('c33',0,2);
  const next=E.previewView(v,0,'c28',7);assert.equal(next.board[3].card,null);assert.equal(next.board[8].card,null);assert.equal(next.board[0].card.power,4);assert(!Object.hasOwn(next,'destructionEvents'));
});
check('敌牌死亡、非致命减分、屏蔽、仅抢接口和普通部署不会误触发',()=>{
  const v=view();v.board[0].card=card('c33',0);v.board[7].card=card('c04',1,1);assert.equal(E.previewView(v,0,'c06',6).board[0].card.power,2);
  v.board[7].card=card('c04',0,5);v.board[8].owner=1;assert.equal(E.previewView(v,1,'c06',8).board[0].card.power,2);
  v.board[7].card=card('c26',0,1);assert.equal(E.previewView(v,1,'c06',8).board[0].card.power,2);
  assert.equal(E.previewView(v,0,'c01',5).board[0].card.power,2);v.fighters=['lishan','baici'];v.board[9].owner=1;assert.equal(E.previewAbility(v,0,9).board[0].card.power,2);
});
check('林烬绝技击杀触发对方核心成长，预演包含核心加分与真实行分',()=>{
  const v=view();v.fighters=['linjin','baici'];v.board[4].card=card('c33',1);v.board[7].card=card('c04',1,2);const before=JSON.stringify(v),next=E.previewAbility(v,0,7);assert.equal(next.board[4].card.power,3);assert.equal(next.changed[4],1);assert.equal(next.board[7].card,null);assert.deepEqual(next.lanes,E.scores(next.board));assert.equal(JSON.stringify(v),before);
});
check('自适应核与回收核互相落牌不成长，失去其他己方牌才各加一次',()=>{
  for(const owner of [0,1]){
    const v=view();v.board[0].card=card('c25',owner);v.board[5].owner=owner;
    const next=E.previewView(v,owner,'c33',5);
    assert.equal(next.board[5].card.power,2);assert.equal(next.board[0].card.power,1);
    v.board=next.board;v.board[10].card=card('c04',owner);v.fighters[1-owner]='linjin';
    const killed=E.previewAbility(v,1-owner,10);
    assert.equal(killed.board[0].card.power,2);assert.equal(killed.board[5].card.power,3);
    assert.equal(killed.board[0].card.growth,1);
  }
});
check('自适应核按张累计，敌我同次损失只算己方，核心不能靠成长复活',()=>{
  const v=view();v.board[0].card=card('c25',0);
  v.board[3].card=card('c04',0,1);v.board[8].card=card('c25',0,2);v.board[13].card=card('c04',1,1);
  const next=E.previewView(v,0,'c28',7);
  assert.equal(next.board[3].card,null);assert.equal(next.board[8].card,null);assert.equal(next.board[13].card,null);
  assert.equal(next.board[0].card.growth,2);assert.equal(next.board[0].card.power,3);
  v.board[0].card.growth=3;v.board[0].card.power=4;
  const continued=E.previewView(v,0,'c28',7);
  assert.equal(continued.board[0].card.growth,5);assert.equal(continued.board[0].card.power,6);
});
check('自适应核只在拆解成功时成长，非致命减分、屏蔽和禁装落牌不触发',()=>{
  const v=view();v.board[0].card=card('c25',0);v.board[2].card=card('c04',0,5);
  assert.equal(E.previewView(v,0,'c27',6).board[0].card.power,2);
  v.board[8].owner=1;v.board[7].card=card('c04',0,5);
  assert.equal(E.previewView(v,1,'c06',8).board[0].card.power,1);
  v.board[7].card=card('c26',0,1);
  assert.equal(E.previewView(v,1,'c06',8).board[0].card.power,1);
  assert.equal(E.previewView(v,0,'u02',10).board[0].card.power,1);
});
check('真实出牌的献祭成长和预演一致，重复提交不追加成长',()=>{
  const sequence=[['c09',5],['c01',4],['c33',0],['c04',9],['r01',5]],decks=[E.decks[2].cards,E.decks[1].cards];let tested=false;
  for(let seed=1;seed<2000&&!tested;seed++){
    const m=E.create({decks,seed});m.act(0,{type:'ready'});m.act(1,{type:'ready'});let complete=true;
    for(let i=0;i<sequence.length;i++){const [cid,ti]=sequence[i],v=m.view(m.view(-1).turn),hi=v.hand.indexOf(cid);if(hi<0||!E.legal(v,v.seat,cid,ti)){complete=false;break;}const before=JSON.stringify(v),preview=E.previewView(v,v.seat,cid,ti);assert.equal(JSON.stringify(v),before);const r=m.act(v.seat,{type:'place',hi,ti},v.revision);assert(r.ok);if(i===4){assert.equal(m.view(-1).board[0].card.power,3);assert.equal(r.motion.preview.changed[0],1);assert.deepEqual(m.view(-1).board.map(t=>t.card?.power),preview.board.map(t=>t.card?.power));assert(!m.act(v.seat,{type:'place',hi,ti},v.revision).ok);assert.equal(m.view(-1).board[0].card.power,3);report.seed=seed;}m.finish();}
    tested=complete;
  }
  assert(tested,'应找到从接口倍增到部署核心再献祭的真实牌序');
});
report.passed=true;fs.writeFileSync(path.join(__dirname,'death-grow-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
