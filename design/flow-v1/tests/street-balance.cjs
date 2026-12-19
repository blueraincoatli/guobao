'use strict';
const assert=require('node:assert/strict');
const E=require('../game/engine.js'),S=require('../game/street-story.js'),C=require('../game/campaign.js');
const heroes=['linjin','baici','youzhun','lishan'];
function test(hero,index,seed,skill=1){
  const b=S.bout(hero,index);
  const m=E.create({street:true,seed,decks:[C.starter,b.deck],fighters:[hero,b.opponent.id]});
  m.act(0,{type:'ready'});m.act(1,{type:'ready'});
  let turns=0;
  while(m.view(-1).phase!=='ended'&&turns++<80){
    const p=m.view(-1).turn;
    const a=p===1?S.choose(m,index):m.chooseAction(0,{depth:skill});
    assert(a,'缺少合法行动');
    const r=m.act(p,a);assert(r.ok,r.error);
    if(r.motion)m.finish();
  }
  const v=m.view(0);
  assert(v.result);
  return {points:v.result.total[1]-v.result.total[0],win:v.result.winner===1?1:v.result.winner===0?0:.5,turns};
}
function measure(n,start,skill){
  for(let i=0;i<S.count;i++){
    const scores=heroes.map(hero=>{
      const runs=Array.from({length:n},(_,s)=>test(hero,i,start+s,skill));
      return ['win','points','turns'].map(x=>runs.reduce((sum,r)=>sum+r[x],0)/n);
    });
    const avg=k=>scores.reduce((sum,row)=>sum+row[k],0)/scores.length;
    console.log(S.bout('linjin',i).name,'对手得分率',(avg(0)*100).toFixed(1)+'%','平均净胜分',avg(1).toFixed(2),'平均手数',avg(2).toFixed(1),'四条线',scores.map(row=>Math.round(row[0]*100)).join('/'));
  }
}
if(require.main===module)measure(Number(process.argv[2]||20),Number(process.argv[3]||1),Number(process.argv[4]||1));
module.exports={test,measure};
