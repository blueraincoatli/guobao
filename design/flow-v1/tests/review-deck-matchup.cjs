// 生产 AI、保留起手、每个种子互换先后手。输出均从换装方视角统计。
'use strict';
const E=require('../game/engine.js');
const fighters=['linjin','baici','youzhun','lishan'];
const original=['c01','c01','c02','c34','c03','c39','c14','c09','c04','c06','c13','c38','c24','s02','c18'];
const [group='current',offset='0',opponent='territory']=process.argv.slice(2);
const deck=opponent==='enhance'?E.decks[1].cards:group==='baseline'?original:E.decks[0].cards;
const bySeat=[[0,0,0],[0,0,0]],byFighter=Object.fromEntries(fighters.map(id=>[id,[0,0,0]]));
for(let k=Number(offset);k<Number(offset)+32;k++){
  for(const seat of [0,1]){
    const roles=[fighters[k%4],fighters[(k>>2)%4]],decks=[deck,E.decks[2].cards];
    if(seat===0){roles.reverse();decks.reverse();}
    const match=E.create({seed:(0xa6c48b71+Math.imul(k,0x9e3779b1))>>>0,fighters:roles,decks});
    for(const side of [0,1])match.act(side,{type:'ready'});
    let view=match.view(-1);
    while(view.phase!=='ended'){
      const response=match.act(view.turn,match.chooseAction(view.turn));
      if(!response.ok)throw Error(response.error);
      if(response.motion)match.finish();
      view=match.view(-1);
    }
    const outcome=view.result.winner===seat?0:view.result.winner<0?1:2;
    bySeat[seat][outcome]++;byFighter[roles[seat]][outcome]++;
  }
}
console.log(JSON.stringify({group,offset:Number(offset),opponent,order:['胜','平','负'],bySeat,byFighter}));
