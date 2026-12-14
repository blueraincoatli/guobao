'use strict';
const fs=require('node:fs'),path=require('node:path'),E=require('../../flow-v1/game/engine.js');
const wanted=['flyline','ability','enhance','debuff','corebreak','protocol','replace'],found={};
const titles={flyline:'斜向飞线',ability:'角色绝技',enhance:'强化供能',debuff:'干扰减损',corebreak:'核心破坏',protocol:'协议注入',replace:'热插拔换装'};
for(let seed=1;seed<=32&&wanted.some(k=>!found[k]);seed++){
 const m=E.create({seed,decks:[E.decks[seed%3].cards,E.decks[(seed+1)%3].cards],fighters:[['linjin','baici','youzhun','lishan'][seed%4],['linjin','baici','youzhun','lishan'][(seed+1)%4]]});m.act(0,{type:'ready'});m.act(1,{type:'ready'});
 for(let turn=0;turn<85&&m.view(-1).phase!=='ended';turn++){
  const v=m.view(-1),action=m.chooseAction(v.turn),response=m.act(v.turn,action,v.revision);if(!response.ok)throw Error(response.error);
  const motion=response.motion;
  if(motion){
   const cid=motion.placement.cid,card=E.cards[cid],tags=[];
   if(action.wire)tags.push('flyline');if(action.type==='ability')tags.push('ability');if(card?.type==='spell')tags.push('protocol');if(card?.type==='replace')tags.push('replace');
   motion.before.board.forEach((t,i)=>{const old=t.card,next=motion.after.board[i].card,same=old&&next&&old.instance===next.instance;
    if(same&&next.power>old.power&&card?.eff?.type==='buff')tags.push('enhance');if(same&&next.power<old.power)tags.push('debuff');
    if(old&&!same&&['grow','deathGrow'].includes(E.cards[old.cid].eff?.type))tags.push('corebreak');
   });
   for(const tag of tags)if(!found[tag])found[tag]={id:tag,title:titles[tag],source:{seed,revision:v.revision,side:v.turn,action},motion};m.finish();
  }
 }
}
if(wanted.some(k=>!found[k]))throw Error('未找到公开动作样本：'+wanted.filter(k=>!found[k]).join(','));
const data=wanted.map(k=>found[k]);
function normalize(value,seed){if(!value||typeof value!=='object')return;for(const key of Object.keys(value)){if(key==='instance'&&typeof value[key]==='string')value[key]='replay-'+seed+'-card-'+value[key].split('-card-').pop();else if(key==='id'&&typeof value[key]==='string'&&value[key].startsWith('gb-'))value[key]='replay-'+seed;else normalize(value[key],seed);}}
data.forEach(x=>normalize(x.motion,x.source.seed));const json=JSON.stringify(data);if(/"(?:hand|hands|decks|debugState)"\s*:/.test(json))throw Error('回放不能包含私牌或牌库');
fs.writeFileSync(path.resolve(__dirname,'../../flow-v1/three-lab/replays.js'),'/* 从真实引擎行动导出的公开回放；不包含手牌或牌库。 */\nwindow.ThreeLabReplays='+JSON.stringify(data,null,2)+';\n');console.log(JSON.stringify({replays:data.map(x=>({id:x.id,seed:x.source.seed,revision:x.source.revision})),bytes:json.length}));
