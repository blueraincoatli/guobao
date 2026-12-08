/* 注入共用引擎的摧毁事件结算；所有移除路径必须经过同一入口。 */
'use strict';
function destroyCard(state,index,actor){
  var tile=state.board[index],victim=tile.card;
  if(!victim)return;
  var watchers=state.board.map(function(tile){return tile.card;}).filter(function(card){
    var effect=card&&CMAP[card.cid].eff;
    return card&&card!==victim&&card.owner===victim.owner&&card.power>0&&effect&&effect.type==='deathGrow';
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
    if(!state.board.some(function(tile){return tile.card===card;})||card.power<=0)return;
    var effect=CMAP[card.cid].eff;
    var index=state.board.findIndex(function(tile){return tile.card===card;});
    changePower(state,index,effect.amt,'deathGrow',index);
    state.log.push('　回收成长：'+CMAP[card.cid].name+' 威力+'+effect.amt+'（现'+card.power+'）');
  });});
}
function resolvePlacement(state,p,card,ti){
  state.powerChanges=[];
  state.expandedTargets=[];
  resolvePlacementBase(state,p,card,ti);
  flushDestructionGrowth(state);
  releaseReconnect(state,p);
}
module.exports=[destroyCard,flushDestructionGrowth,resolvePlacement];
