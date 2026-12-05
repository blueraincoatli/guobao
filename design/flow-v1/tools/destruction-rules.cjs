/* 注入共用引擎的摧毁事件结算；所有移除路径必须经过同一入口。 */
'use strict';
function destroyCard(state,index){
  var victim=state.board[index].card;
  if(!victim)return;
  var watchers=state.board.map(function(tile){return tile.card;}).filter(function(card){
    var effect=card&&CMAP[card.cid].eff;
    return card&&card!==victim&&card.owner===victim.owner&&card.power>0&&effect&&effect.type==='deathGrow';
  });
  state.board[index].card=null;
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
    card.power+=effect.amt;
    state.log.push('　回收成长：'+CMAP[card.cid].name+' 威力+'+effect.amt+'（现'+card.power+'）');
  });});
}
function resolvePlacement(state,p,card,ti){
  resolvePlacementBase(state,p,card,ti);
  flushDestructionGrowth(state);
}
module.exports=[destroyCard,flushDestructionGrowth,resolvePlacement];
