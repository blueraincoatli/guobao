/* 长按检视真实场上牌；不修改选牌、落点或预演，松手即收起。 */
(function(){
  'use strict';
  var api=window.BattlePreview,board=document.getElementById('board'),plane=document.getElementById('board-plane');
  var tip=document.createElement('section'),press=null,timer=0,blockedUntil=0,described=null,consumedPointer=null;
  tip.className='field-inspection';tip.id='field-inspection';tip.hidden=true;tip.setAttribute('role','tooltip');tip.setAttribute('aria-live','polite');
  tip.innerHTML='<header><strong id="field-inspection-title"></strong><span class="field-inspection-owner"></span></header><p class="field-inspection-effect"></p><p class="field-inspection-power"></p><p class="field-inspection-note"></p>';
  document.body.appendChild(tip);
  function hide(){tip.hidden=true;if(described){described.removeAttribute('aria-describedby');described=null;}}
  function cancel(){clearTimeout(timer);timer=0;if(press&&press.shown)blockedUntil=performance.now()+650;press=null;hide();}
  function open(index,x,y){
    var s=api.getState(),tile=s.board[index],card=tile&&tile.card,meta=card&&api.cards[card.cid];if(!meta)return false;
    hide();
    tip.querySelector('strong').textContent=meta.name;
    tip.querySelector('.field-inspection-owner').textContent=card.owner===s.activeSide?'己方':'敌方';
    tip.querySelector('.field-inspection-effect').textContent=meta.effect||'无额外技能，按牌面金色格布线。';
    tip.querySelector('.field-inspection-power').textContent='当前威力 '+card.power+' / 基础威力 '+meta.power+' · 需求 '+meta.rank+'级';
    tip.querySelector('.field-inspection-note').textContent=card.wire?'已飞线：'+(card.wire==='up'?'斜上':'斜下')+'，部署威力减少1。':'';
    described=board.querySelector('[data-ti="'+index+'"]');described.setAttribute('aria-describedby',tip.id);
    var tileBox=described.getBoundingClientRect();
    if(typeof x!=='number')x=tileBox.left+tileBox.width/2;
    if(typeof y!=='number')y=tileBox.top+tileBox.height/2;
    tip.hidden=false;var box=tip.getBoundingClientRect(),viewport=window.visualViewport;
    var leftEdge=viewport?viewport.offsetLeft:0,topEdge=viewport?viewport.offsetTop:0,width=viewport?viewport.width:innerWidth,height=viewport?viewport.height:innerHeight;
    var left=Math.max(leftEdge+12,Math.min(leftEdge+width-box.width-12,x-box.width/2));
    var top=y-box.height-24;if(top<topEdge+12)top=y+28;
    tip.style.left=left+'px';tip.style.top=Math.max(topEdge+12,Math.min(topEdge+height-box.height-12,top))+'px';return true;
  }
  function tileAt(e){
    var ghost=e.target.closest('#placement-ghost');if(ghost)return Number(ghost.dataset.tile);
    var tile=e.target.closest('#board [data-ti]');return tile?Number(tile.dataset.ti):-1;
  }
  plane.addEventListener('pointerdown',function(e){
    if(e.button!==0||e.isPrimary===false){cancel();return;}
    cancel();blockedUntil=0;consumedPointer=null;
    var index=tileAt(e),tile=api.getState().board[index];if(!tile||!tile.card)return;
    press={id:e.pointerId,index:index,x:e.clientX,y:e.clientY,instance:tile.card.instance,shown:false};
    timer=setTimeout(function(){
      timer=0;if(!press)return;var current=api.getState().board[press.index];if(!current||!current.card||current.card.instance!==press.instance){cancel();return;}
      press.shown=true;consumedPointer=press.id;blockedUntil=performance.now()+650;
      if(window.BattlePlacement)window.BattlePlacement.cancelGesture();
      open(press.index,press.x,press.y);
    },400);
  },true);
  document.addEventListener('pointermove',function(e){
    if(!press||press.id!==e.pointerId)return;
    var shown=press.shown;if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>=6)cancel();
    if(shown){if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}
  },{capture:true,passive:false});
  document.addEventListener('pointerup',function(e){
    var consumed=consumedPointer===e.pointerId;
    if(!consumed&&(!press||press.id!==e.pointerId))return;var shown=consumed||press.shown;cancel();
    if(shown){consumedPointer=null;blockedUntil=performance.now()+650;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();}
  },true);
  document.addEventListener('pointercancel',function(e){if(consumedPointer===e.pointerId)consumedPointer=null;cancel();},true);
  plane.addEventListener('click',function(e){if(performance.now()<blockedUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
  plane.addEventListener('contextmenu',function(e){var tile=api.getState().board[tileAt(e)];if(tile&&tile.card)e.preventDefault();});
  board.addEventListener('keydown',function(e){var tile=e.target.closest('[data-ti]');if(tile&&(e.key==='i'||e.key==='I')&&!e.repeat){e.preventDefault();open(Number(tile.dataset.ti));}});
  document.addEventListener('keyup',function(e){if(e.key==='i'||e.key==='I')cancel();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')cancel();});
  window.addEventListener('blur',cancel);window.addEventListener('scroll',cancel,{capture:true,passive:true});window.addEventListener('resize',cancel);
  document.addEventListener('visibilitychange',function(){if(document.hidden)cancel();});
  window.BattleInspection={open:open,close:cancel};
})();
