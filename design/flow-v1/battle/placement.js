/* 原手牌连续放大；单一悬浮牌在棋盘本地坐标中移动。拖动只改变预览。 */
(function () {
  'use strict';
  var api=window.BattlePreview,game=document.getElementById('game'),board=document.getElementById('board');
  var plane=document.getElementById('board-plane'),hand=document.getElementById('hand');
  var inspector=document.createElement('div');inspector.id='hand-inspection-info';inspector.className='hand-inspection-info';inspector.hidden=true;
  inspector.setAttribute('aria-live','polite');
  inspector.innerHTML='<div class="inspection-copy"><p class="inspector-effect"></p><p class="inspector-status" role="status"></p><div class="flyline-options" hidden><span>飞线（威力 −1）</span><button type="button" data-wire="">直行</button><button type="button" data-wire="up">斜上</button><button type="button" data-wire="down">斜下</button></div></div><button type="button" class="inspector-close" aria-label="取消选牌">×</button>';
  var dock=document.querySelector('.hand-dock');dock.appendChild(inspector);
  var ghost=document.createElement('span');ghost.id='placement-ghost';ghost.className='placement-ghost';ghost.hidden=true;
  ghost.dataset.placementGrip='true';ghost.setAttribute('aria-hidden','true');plane.appendChild(ghost);
  var deltas=document.createElement('div');deltas.id='effect-floaters';deltas.setAttribute('aria-hidden','true');document.body.appendChild(deltas);
  var drag=null,blockUntil=0,signature='',annotationFrame=0,annotationUntil=0;
  function state(){return api.getState();}
  function positionAnnotation(){
    var button=hand.querySelector('.is-selected');
    if(inspector.hidden||!button)return;
    var box=dock.getBoundingClientRect(),card=button.getBoundingClientRect(),note=inspector.getBoundingClientRect();
    var left=inspector.dataset.side==='left'?card.left-box.left-note.width-12:card.right-box.left+12;
    inspector.style.left=Math.max(12,Math.min(box.width-note.width-12,left))+'px';
    inspector.style.top=(card.top-box.top-note.height-8)+'px';
  }
  function followAnnotation(){
    annotationUntil=performance.now()+360;
    if(annotationFrame)return;
    function frame(){annotationFrame=0;positionAnnotation();if(!inspector.hidden&&performance.now()<annotationUntil)annotationFrame=requestAnimationFrame(frame);}
    annotationFrame=requestAnimationFrame(frame);
  }
  function renderDeltas(s){
    var view=s.preview;
    deltas.innerHTML=view?Object.keys(view.changed).map(function(key){
      var value=view.changed[key],tile=board.querySelector('[data-ti="'+key+'"]');if(!tile||!value)return '';
      var r=tile.getBoundingClientRect();
      return '<span class="effect-floater'+(value<0?' is-loss':'')+'" data-effect-tile="'+key+'" style="left:'+(r.left+r.width/2)+'px;top:'+(value<0?r.top+r.height*.24:r.top-8)+'px">'+(window.BattleEffects?window.BattleEffects.changeLabel(view,key):(value>0?'+':'')+value)+'</span>';
    }).join(''):'';
  }
  function position(){
    var s=state();renderDeltas(s);
    /* 文案绝对定位在牌的上侧，不参与手牌布局，也不推动其他牌。 */
    inspector.dataset.side=s.selected>=Math.max(1,hand.children.length-2)?'left':'right';
    Array.prototype.forEach.call(hand.children,function(button){button.style.setProperty('--inspection-scale','1.12');});
    positionAnnotation();
    if(window.BattleEffects)window.BattleEffects.position(s);
    if(s.selected===null||s.pickedTile===null){ghost.hidden=true;return;}
    var tile=board.querySelector('[data-ti="'+s.pickedTile+'"]');if(!tile)return;
    var x=0,y=0,node=tile;
    while(node&&node!==plane){x+=node.offsetLeft;y+=node.offsetTop;node=node.offsetParent;}
    ghost.style.width=tile.offsetWidth+'px';ghost.style.height=tile.offsetHeight+'px';
    if(ghost.hidden){
      ghost.classList.remove('can-move');ghost.style.transform='translate3d('+x+'px,'+y+'px,0)';
      ghost.hidden=false;ghost.getBoundingClientRect();ghost.classList.add('can-move');
    }else ghost.style.transform='translate3d('+x+'px,'+y+'px,0)';
    ghost.dataset.tile=String(s.pickedTile);
  }
  function render(){
    var s=state(),visible=s.selected!==null;
    if(window.BattleEffects)window.BattleEffects.render(s);
    inspector.hidden=!visible;game.classList.toggle('has-card-inspection',visible);renderDeltas(s);
    if(!visible){signature='';ghost.hidden=true;if(annotationFrame){cancelAnimationFrame(annotationFrame);annotationFrame=0;}if(drag)stop(false);game.classList.remove('is-card-dragging');position();return;}
    inspector.querySelector('.inspector-status').textContent=s.pickedTile===null?'无可用落点':'';
    var id=s.hand[s.selected],key=id+'-'+s.activeSide+'-'+s.selected+'-'+(s.wire||'');
    var wiring=inspector.querySelector('.flyline-options');wiring.hidden=!s.live||['c04','c08'].indexOf(id)<0;
    wiring.querySelectorAll('button').forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.wire===(s.wire||'')));});
    if(key!==signature){
      if(drag)stop(false);
      ghost.dataset.side=String(s.activeSide);
      var meta=api.cards[id],wired=s.live?window.GuobaoEngine.flylineCard(meta,s.wire):meta;
      ghost.innerHTML=api.cardFace(wired||meta,s.activeSide===1);
      inspector.querySelector('.inspector-effect').textContent=api.cards[id].effect||'';
      inspector.querySelector('.inspector-effect').title=api.cards[id].effect||'';
      signature=key;
    }
    inspector.classList.toggle('has-copy',!!(inspector.querySelector('.inspector-effect').textContent||inspector.querySelector('.inspector-status').textContent));
    position();followAnnotation();
  }
  function stop(cancel){
    if(!drag)return;var old=drag;drag=null;game.classList.remove('is-card-dragging');
    if(old.moved)blockUntil=performance.now()+450;
    if(plane.hasPointerCapture(old.id))plane.releasePointerCapture(old.id);
    if(cancel&&state().selected!==null)api.previewAt(old.startTile);
    position();
  }
  plane.addEventListener('pointerdown',function(e){
    if(e.button!==0||drag||!e.target.closest('[data-placement-grip]'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,startTile:state().pickedTile,moved:false};plane.setPointerCapture(e.pointerId);e.preventDefault();
  });
  plane.addEventListener('pointermove',function(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
    drag.moved=true;game.classList.add('is-card-dragging');
    var tile=document.elementsFromPoint(e.clientX,e.clientY).map(function(el){return el.closest&&el.closest('#board [data-ti]');}).filter(Boolean)[0];
    var s=state();if(!tile||s.selected===null)return;
    var index=Number(tile.dataset.ti);
    if(index!==s.pickedTile&&api.isLegal(s.board,api.cards[s.hand[s.selected]],index,s.activeSide))api.previewAt(index);
  });
  plane.addEventListener('pointerup',function(e){
    if(!drag||drag.id!==e.pointerId)return;
    var moved=drag.moved;stop(false);blockUntil=performance.now()+450;
    if(!moved)api.commitAt(state().pickedTile);
    e.preventDefault();
  });
  plane.addEventListener('pointercancel',function(){stop(true);});
  plane.addEventListener('lostpointercapture',function(){if(drag)stop(true);});
  board.addEventListener('keydown',function(e){
    var focused=e.target.closest('[data-ti]');if(!focused||Number(focused.dataset.ti)!==state().pickedTile)return;
    var s=state(),steps={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();api.commitAt(s.pickedTile);return;}
    var d=steps[e.key];if(!d)return;e.preventDefault();
    for(var i=1;i<5;i++){var r=Math.floor(s.pickedTile/5)+d[0]*i,c=s.pickedTile%5+d[1]*i;if(r<0||r>2||c<0||c>4)break;var index=r*5+c;if(api.isLegal(s.board,api.cards[s.hand[s.selected]],index,s.activeSide)){api.previewAt(index);board.querySelector('[data-ti="'+index+'"]').focus({preventScroll:true});break;}}
  });
  inspector.querySelector('.inspector-close').addEventListener('click',function(){api.clearSelection();});
  inspector.querySelectorAll('[data-wire]').forEach(function(button){button.onclick=function(){api.setWire(button.dataset.wire);};});
  document.addEventListener('pointerdown',function(){if(!drag)blockUntil=0;},true);
  window.addEventListener('blur',function(){stop(true);});window.addEventListener('scroll',position,{passive:true});window.addEventListener('resize',position);
  window.BattlePlacement={render:render,position:position,suppressClick:function(){return performance.now()<blockUntil;},cancelGesture:function(){stop(false);blockUntil=performance.now()+650;}};
  render();
}());
