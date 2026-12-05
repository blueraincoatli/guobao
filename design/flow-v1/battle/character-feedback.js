(function(){
  'use strict';
  var P=window.GuobaoPresentation,cards=window.GuobaoEngine.cards,timers=[],generation=0,lastKey='',ending='',panel=null,matchId='';
  function figures(){return [document.getElementById('fighter-left'),document.getElementById('fighter-right')];}
  function reduced(){return document.body.classList.contains('live-reduced')||window.matchMedia('(prefers-reduced-motion:reduce)').matches;}
  function stable(view){P.installed(view,cards).forEach(function(side,p){
    var figure=figures()[p],rig=figure.querySelector('.public-rig');if(!rig){rig=document.createElement('div');rig.className='public-rig';figure.appendChild(rig);}
    var label=side.lanes.map(function(n,i){return '第'+(i+1)+'路'+n+'件';}).join('，')+'，核心'+side.cores+'件';
    rig.setAttribute('aria-label','公开已安装：'+label);rig.dataset.cores=side.cores;rig.innerHTML=side.lanes.map(function(n,i){return '<span data-rig-lane="'+i+'" data-count="'+n+'" class="'+(n?'is-lit':'')+'">'+Array.from({length:5},function(_,j){return '<i class="'+(j<n?'is-lit':'')+'"></i>';}).join('')+'</span>';}).join('')+'<b class="'+(side.cores?'is-lit':'')+'" aria-hidden="true"></b>';
  });}
  function clear(){generation++;timers.forEach(clearTimeout);timers=[];lastKey='';ending='';matchId='';figures().forEach(function(f){delete f.dataset.reaction;delete f.dataset.finale;delete f.dataset.finaleVariant;delete f.dataset.acting;});if(panel)panel.remove();panel=null;}
  function sync(view,motion){
    if(matchId!==view.id){clear();matchId=view.id;}
    stable(view);var key=view.id+':'+view.revision;
    if(motion&&key!==lastKey){lastKey=key;var token=generation,actor=figures()[motion.placement.p];actor.dataset.acting='true';timers.push(setTimeout(function(){if(token===generation)delete actor.dataset.acting;},1100));P.reactions(motion,cards).forEach(function(reaction,p){var figure=figures()[p];delete figure.dataset.reaction;void figure.offsetWidth;figure.dataset.reaction=reaction;timers.push(setTimeout(function(){if(token===generation)delete figure.dataset.reaction;},1100));});}
  }
  function finish(view,done){
    if(ending===view.id)return;ending=view.id;var token=generation,f=P.finale(view);
    figures().forEach(function(figure,p){figure.dataset.finale=f.poses[p];figure.dataset.finaleVariant=f.variant;});
    panel=document.createElement('section');panel.className='finale-banner';panel.setAttribute('role','status');panel.dataset.variant=f.variant;
    panel.innerHTML='<strong>'+(f.winner<0?'不分胜负':'胜负已定')+'</strong><span>'+view.result.total[0]+' : '+view.result.total[1]+'</span><button type="button">跳过演出</button>';
    panel.querySelector('strong').textContent=f.winner<0?'不分胜负':(view.names||['左方','右方'])[f.winner]+'胜出';
    document.getElementById('game').appendChild(panel);var complete=false;
    function end(){if(complete||token!==generation)return;complete=true;if(panel)panel.remove();panel=null;done();}
    panel.querySelector('button').onclick=end;timers.push(setTimeout(end,reduced()?0:1150));
  }
  window.CharacterFeedback={sync:sync,finish:finish,clear:clear};
})();
