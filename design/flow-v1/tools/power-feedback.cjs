/* 记录本次行动的真实威力来源；预演、AI与正式行动共用。 */
'use strict';
function changePower(state,index,amount,kind,source){
  var target=state.board[index].card;
  if(!target||!amount)return;
  target.power+=amount;
  var changes=state.powerChanges||(state.powerChanges=[]);
  changes.push({ti:index,amount:amount,kind:kind,source:source});
}
// 每个核心单独记录已获得的被动威力。外部强化不占额度，受伤也不重置。
function growOnDeployment(state,index,card){
  var target=state.board[index].card;
  var used=target.growth||0;
  var amount=Math.min(card.eff.amt,card.eff.limit-used);
  if(amount<=0)return;
  target.growth=used+amount;
  changePower(state,index,amount,'grow',index);
  state.log.push(card.name+' 威力+'+amount+'（被动成长 '+target.growth+'/'+card.eff.limit+'）');
}
module.exports=[changePower,growOnDeployment];
