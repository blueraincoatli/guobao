/* 注入共用引擎的摧毁事件结算；所有移除路径必须经过同一入口。 */
'use strict';
function destroyCard(state,index,actor,cause){
  var tile=state.board[index],victim=tile.card;
  if(!victim)return;
  // 过载也可能移除己方牌，只有换装献祭和成功拆解属于主动回收。
  var recover=state.legacyRecovery||(actor===victim.owner&&(cause==='replace'||cause==='devour'));
  var watchers=state.board.map(function(tile){return tile.card;}).filter(function(card){
    var effect=card&&CMAP[card.cid].eff;
    return card&&card!==victim&&card.owner===victim.owner&&card.power>0&&effect&&
      (effect.type==='grow'||(recover&&effect.type==='deathGrow'));
  });
  tile.card=null;
  if(actor===1-victim.owner){
    tile.owner=-1;
    tile.pawns=0;
    delete tile.reconnectGuard;
  }
  if(!watchers.length)return;
  var events=state.destructionEvents||(state.destructionEvents=[]);
  if(events.length>=100){state.log.push('摧毁触发达到100次上限，停止追加成长事件。');return;}
  events.push({watchers:watchers});
}
function flushDestructionGrowth(state){
  var events=state.destructionEvents||[];
  delete state.destructionEvents;
  /* FIFO；整次行动的移除先结算，已被移除的核心不能靠成长救回。 */
  events.forEach(function(event){event.watchers.forEach(function(card){
    var index=state.board.findIndex(function(tile){return tile.card===card;});
    if(index<0||card.power<=0)return;
    var meta=CMAP[card.cid],effect=meta.eff;
    var amount=state.legacyRecovery&&effect.type==='deathGrow'?1:effect.amt;
    changePower(state,index,amount,effect.type,index);
    if(effect.type==='grow'){
      // 只累计自适应核的被动增量，供检视和日志显示。
      card.growth=(card.growth||0)+amount;
      state.log.push(meta.name+' 威力+'+amount+'（被动成长 +'+card.growth+'）');
    }else{
      state.log.push('　回收成长：'+meta.name+' 威力+'+amount+'（现'+card.power+'）');
    }
  });});
}
function resolvePlacement(state,p,card,ti){
  state.powerChanges=[];
  state.blocked=[];
  state.expandedTargets=[];
  resolvePlacementBase(state,p,card,ti);
  flushDestructionGrowth(state);
  releaseReconnect(state,p);
}
module.exports=[destroyCard,flushDestructionGrowth,resolvePlacement];
