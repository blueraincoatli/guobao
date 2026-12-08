/* 记录本次行动的真实威力来源；预演、AI与正式行动共用。 */
'use strict';
function changePower(state,index,amount,kind,source){
  var target=state.board[index].card;
  if(!target||!amount)return;
  target.power+=amount;
  var changes=state.powerChanges||(state.powerChanges=[]);
  changes.push({ti:index,amount:amount,kind:kind,source:source});
}
module.exports=[changePower];
