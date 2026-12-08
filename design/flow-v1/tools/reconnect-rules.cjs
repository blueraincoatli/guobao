/* 应急接入只恢复部署机会，不移除敌牌、不修改威力。 */
'use strict';
function interfaceProtected(tile,actor){
  return tile.reconnectGuard===1-actor;
}
function releaseReconnect(state,actor){
  state.board.forEach(function(tile){if(tile.reconnectGuard===actor)delete tile.reconnectGuard;});
}
function reconnectOptions(state,actor,hand){
  if(!state||!isSeat(actor)||state.phase!=='playing'||state.lesson||(state.reconnectSpent||[0,0])[actor]>=RECONNECT_LIMIT)return [];
  if(!hand)hand=state.seat===actor?state.hand||[]:state.hands?state.hands[actor]:[];
  if(!hand.some(function(id){return isDeployCard(CMAP[id]);}))return [];
  if(!state.board.some(function(tile){return tile.card&&tile.card.owner===actor;}))return [];
  // 只救被封锁的局面；已有空接口或可换装时不能借此跳过接口培养。
  if(state.board.some(function(tile){return !tile.card&&tile.owner===actor&&tile.pawns>0;}))return [];
  if(movesForState(state,actor,hand.filter(function(id){return CMAP[id]&&CMAP[id].type!=='spell';})).length)return [];
  return state.board.map(function(tile,i){return !tile.card&&!interfaceProtected(tile,actor)?i:-1;}).filter(function(i){return i>=0;});
}
function applyReconnect(state,actor,index){
  state.powerChanges=[];
  consumeWindup(state,actor,null,-1);
  releaseReconnect(state,actor);
  var tile=state.board[index];tile.owner=actor;tile.pawns=RECONNECT_LEVEL;tile.reconnectGuard=actor;
  if(!state.reconnectSpent)state.reconnectSpent=[0,0];
  state.reconnectSpent[actor]++;
}
function previewReconnect(view,actor,index,hand){
  if(!integer(index)||reconnectOptions(view,actor,hand).indexOf(index)<0)return null;
  var state=hydrate(view);applyReconnect(state,actor,index);
  return {board:copy(state.board),lanes:scores(state.board),expanded:[index],affected:[],changed:{},removed:[],placement:null,windup:marksFor(state),powerChanges:[],reconnectSpent:state.reconnectSpent.slice()};
}
module.exports=[interfaceProtected,releaseReconnect,reconnectOptions,applyReconnect,previewReconnect];
