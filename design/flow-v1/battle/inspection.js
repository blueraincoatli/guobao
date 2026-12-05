/* 已落牌详情只读真实公开盘面，不读取预演结果或任何私牌。 */
(function(){
  'use strict';
  var api=window.BattlePreview,board=document.getElementById('board'),dialog=document.createElement('dialog');
  dialog.className='field-inspection';dialog.id='field-inspection';dialog.setAttribute('aria-labelledby','field-inspection-title');
  dialog.innerHTML='<div class="samples-heading"><h2 id="field-inspection-title"></h2><button type="button" class="quiet-button">关闭</button></div><div class="field-inspection-body"><div class="field-inspection-card"></div><div><p class="field-inspection-owner"></p><p class="field-inspection-power"></p><p class="field-inspection-effect"></p><p class="field-inspection-note"></p></div></div>';
  document.body.appendChild(dialog);dialog.querySelector('button').onclick=function(){dialog.close();};
  dialog.onclick=function(e){if(e.target===dialog){var r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}};
  function open(index){
    var s=api.getState(),tile=s.board[index],card=tile&&tile.card,meta=card&&api.cards[card.cid];if(!meta)return false;
    dialog.querySelector('h2').textContent=meta.name;
    var wired=card.wire&&window.GuobaoEngine?window.GuobaoEngine.flylineCard(meta,card.wire):meta;
    dialog.querySelector('.field-inspection-card').innerHTML=api.cardFace(Object.assign({},wired||meta,{power:card.power}),card.owner===1);
    dialog.querySelector('.field-inspection-owner').textContent='玩家'+(card.owner+1)+' · '+['上','中','下'][tile.r]+'路第'+(tile.c+1)+'格';
    dialog.querySelector('.field-inspection-power').textContent='当前威力 '+card.power+' / 基础威力 '+meta.power+' · 需求 '+meta.rank+'级';
    dialog.querySelector('.field-inspection-effect').textContent=meta.effect||'无额外技能，按牌面金色格布线。';
    dialog.querySelector('.field-inspection-note').textContent=(card.wire?'已飞线：'+(card.wire==='up'?'斜上':'斜下')+'，部署威力减少1。':'')+'金色格表示布线，青色格表示技能作用区。部署效果在落牌时结算；查牌不会再次触发。';
    if(!dialog.open)dialog.showModal();return true;
  }
  board.addEventListener('click',function(e){var button=e.target.closest('[data-ti]');if(!button)return;var i=Number(button.dataset.ti),s=api.getState();
    if(!s.board[i].card)return;
    if(s.abilityPicking&&window.GuobaoEngine.abilityOptions(window.GuobaoLive.getView(),s.activeSide).indexOf(i)>=0)return;
    /* 选牌时合法目标仍先执行落点交互，右键可随时查牌。 */
    if(s.selected!==null&&api.isLegal(s.board,api.cards[s.hand[s.selected]],i,s.activeSide))return;
    if(open(i)){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  board.addEventListener('contextmenu',function(e){var button=e.target.closest('[data-ti]');if(button&&open(Number(button.dataset.ti)))e.preventDefault();});
  window.BattleInspection={open:open,close:function(){if(dialog.open)dialog.close();}};
})();
