(function(){
  'use strict';
  var params=new URLSearchParams(location.search);
  var api=window.BattlePreview;
  api.setFighter(0,params.get('fighter')||'linjin');
  api.setFighter(1,params.get('opponent')||'baici');
  api.setBackground(params.get('background')||'alley');
  api.setSide(0);
  document.querySelectorAll('[data-change-fighter]').forEach(function(button){button.disabled=true;button.setAttribute('aria-label','赛前已选择人物');});
  var fixedStyle=document.createElement('style');fixedStyle.textContent=(window.parent!==window?'.game{min-height:0!important}':'')+'.portrait-hit,.switch-caret{display:none}.fighter-switch:disabled{opacity:1;cursor:default}@media(max-width:760px){.quiet-button{min-height:44px}}';document.head.appendChild(fixedStyle);
  function notifySize(){if(window.parent!==window)window.parent.postMessage({type:'guobao-battle-size',height:Math.ceil(document.getElementById('game').getBoundingClientRect().height)},'*');}
  window.addEventListener('load',notifySize);
  if(window.ResizeObserver)new ResizeObserver(notifySize).observe(document.body);
  if(params.get('motion')==='reduce'){
    var style=document.createElement('style');style.textContent='*,*:before,*:after{animation:none!important;transition:none!important}';document.head.appendChild(style);
  }
  document.addEventListener('keydown',function(event){
    if(document.querySelector('dialog[open]'))return;
    if(event.key>='1'&&event.key<='5'){api.selectCard(Number(event.key)-1);event.preventDefault();}
    if(event.key==='Escape')api.clearSelection();
  });
})();
