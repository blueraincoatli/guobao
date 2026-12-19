'use strict';
const assert=require('node:assert/strict'),S=require('../game/street-story'),E=require('../game/engine'),C=require('../game/campaign');
const roster=require('../game/challenges');
const {test}=require('./street-balance.cjs');
assert.equal(roster.length,4);
const win={winner:0,total:[15,12]},loss={winner:1,total:[2,9]},tie={winner:-1,total:[7,7]};
const c=C.migrate();
for(let i=0;i<4;i++)C.recordSolo(c,'solo-'+i,i,win,true);
for (const hero of roster.map(n=>n.fighter)) {
  assert.equal(S.progress(c,hero),0,'单人胜利不能跳关');
  const opponents=new Set();
  for(let index=0;index<S.count;index++) {
    const b=S.bout(hero,index),ref={hero,index};
    assert(!opponents.has(b.opponent.id)&&hero!==b.opponent.id);
    opponents.add(b.opponent.id);
    assert(E.validateDeck(b.deck).valid);
    assert.equal(S.resolve({npc:b.npc,campaign:false,story:ref}),null);
    assert.equal(S.resolve({npc:b.npc,campaign:true,story:ref,solo:true}),null);
    assert.equal(S.resolve({npc:b.npc,campaign:true,story:ref}).opponent.id,b.opponent.id);
    const key='story-'+hero+'-'+index;
    C.recordSolo(c,key+'-lost',b.npc,loss,true,ref);
    C.recordSolo(c,key+'-tie',b.npc,tie,true,ref);
    assert.equal(S.progress(c,hero),index);
    const old=structuredClone(c),before=C.balance(c);
    const tx=C.recordSolo(c,key,b.npc,win,true,ref);
    assert.equal(C.recordSolo(c,key,b.npc,win,true,ref),tx);
    assert.equal(S.progress(c,hero),index+1);
    assert.equal(C.balance(c)-before,60+20*C.difficulty[b.npc]);
    assert(C.valid(c));assert.equal(S.progress(C.merge(old,c),hero),index+1);
    assert.equal(S.progress(C.merge(c,old),hero),index+1);
    assert.deepEqual(test(hero,index,52),test(hero,index,52));
  }
  assert.equal(opponents.size,5);
}
assert(!S.bout('__proto__',0));
assert(!S.bout('baici',5));
for(const id of ['hongling','linghao']){
  assert.deepEqual(E.create({fighters:[id,id]}).view(-1).fighters,['linjin','baici']);
  const m=E.create({street:true,fighters:['linjin',id],seed:11});
  m.act(0,{type:'ready'});m.act(1,{type:'ready'});
  const v=m.view(-1),piece=(cid,owner,power)=>({cid,owner,power,instance:cid+'-'+owner});
  v.board[6].card=piece('c01',0,2);v.board[7].card=piece('c04',1,3);v.board[8].card=piece('c26',0,4);
  const copy=structuredClone(v);
  if(id==='linghao'){
    assert(!E.previewAbility(v,1,8),'屏蔽甲免疫回震');
    const a=E.previewAbility(v,1,6);
    assert.equal(a.board[6].card,null);assert.equal(a.board[7].card.power,5);
    assert.deepEqual(a.board,JSON.parse(JSON.stringify(E.simulateAction(v,1,{type:'ability',ti:6}).board)));
  }else{
    assert(!E.previewAbility(v,1,6));
    const a=E.previewAbility(v,1,0);
    assert.equal(a.board[0].owner,1);assert.equal(a.board[0].pawns,1);
    assert.deepEqual(a.board,JSON.parse(JSON.stringify(E.simulateAction(v,1,{type:'ability',ti:0}).board)));
    const protectedView=structuredClone(v);protectedView.board[0].reconnectGuard=0;
    assert(!E.previewAbility(protectedView,1,0));
  }
  assert.deepEqual(v,copy);
}
console.log('四线五关、旧战绩隔离、奖励去重、合档、双机绝技、屏蔽与同种子复现通过');
