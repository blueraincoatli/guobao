'use strict';
const assert=require('node:assert/strict'),E=require('../game/engine.js');
for(const [practice,cid,ti,bad]of [['wiring','c01',6,'c09'],['counter','c14',6,'c04'],['recycle','r01',6,'c04']]){
 for(const correct of [true,false]){
  const m=E.create({practice}),v=m.view(0),before=JSON.stringify(v),id=correct?cid:bad,target=practice==='recycle'&&!correct?0:ti;
  const preview=E.previewView(v,0,id,target);assert(preview);assert.equal(JSON.stringify(m.view(0)),before);assert.equal(v.phase,'playing');assert(!m.act(0,{type:'pass'}).ok);
  const r=m.act(0,{type:'place',hi:v.hand.indexOf(id),ti:target},v.revision);assert(r.ok);assert.equal(m.view(0).phase,'animating');assert.deepEqual(m.view(0).board,preview.board.map((t,i)=>{const card=m.view(0).board[i].card;return {...t,card:t.card?{...t.card,instance:card.instance}:null};}));m.finish();assert.equal(m.view(0).lesson.success,correct);assert.equal(m.view(0).phase,'ended');assert.equal(m.view(0).result,null);assert(!m.act(0,{type:'place',hi:0,ti}).ok);
 }
}
console.log(JSON.stringify({passed:true,checks:6,scope:'三个练习正误路径、预演只读、真实部署与一手完成、不发正式结果'}));
