(function () {
  'use strict';
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function fighter(id){return Flow.data.fighters.filter(function(f){return f.id===id;})[0]||Flow.data.fighters[0];}
  window.FlowPages.result=function(root){
    var result=Flow.state.result;
    if(!result||!Array.isArray(result.lanes)||!Array.isArray(result.total)){
      root.innerHTML='<section class="result-screen"><div class="screen-inner result-empty"><h1 class="page-title">尚无对局结果</h1><button class="btn primary" type="button" data-result-route="home">返回首页</button></div></section>';
      root.querySelector('[data-result-route]').onclick=function(){Flow.go('home');};return;
    }
    var players=result.fighters.map(fighter),names=result.names||players.map(function(f){return f.name;}),winner=result.winner,draw=winner===-1;
    var hero=players[draw?0:winner],opponent=players[draw?1:1-winner];
    var lanes=result.lanes,total=result.total;
    var laneMarkup=lanes.map(function(lane,index){
      var side=lane[0]>lane[1]?0:lane[1]>lane[0]?1:-1,awarded=side<0?0:lane[side],sum=lane[0]+lane[1];
      return '<div class="result-lane'+(side===0?' is-won':'')+'" aria-label="第'+(index+1)+'路：'+esc(names[0])+' '+lane[0]+'，'+esc(names[1])+' '+lane[1]+'，'+(side<0?'平局计零分':esc(names[side])+'计入'+awarded+'分')+'">'+
        '<span class="result-lane-index">0'+(index+1)+'</span><span class="result-lane-value result-own">'+lane[0]+'</span>'+ 
        '<span class="result-lane-track" aria-hidden="true"><i style="width:'+(sum?lane[0]/sum*100:50)+'%"></i></span><span class="result-lane-value result-other">'+lane[1]+'</span>'+ 
        '<span class="result-lane-award">'+(side<0?'0':'+'+awarded)+'<small>'+(side<0?'平局':esc(players[side].name))+'</small></span></div>';
    }).join('');
    root.innerHTML='<section class="result-screen'+(draw?' is-draw':'')+'">'+
      '<div class="result-world" aria-hidden="true"></div><div class="result-inner screen-inner">'+
      '<header class="result-topline"><span class="eyebrow">AFTER THE LAST MOVE / 结算</span><span class="result-sample">对局结束</span></header>'+ 
      '<div class="result-layout"><div class="result-portrait">'+
      '<div class="result-portrait-grid" aria-hidden="true"></div><span class="result-vertical" aria-hidden="true">WARRANTY VOID</span>'+ 
      '<span class="result-victory-ghost" aria-hidden="true">'+(draw?'DRAW':'WIN')+'</span><div class="result-contact" aria-hidden="true"></div>'+ 
      '<img class="result-fighter" src="'+esc(hero.art)+'" alt="'+(draw?'拳手':'获胜者')+esc(hero.name)+'全身立绘">'+
      (draw?'<img class="result-draw-fighter" src="'+esc(opponent.art)+'" alt="拳手'+esc(opponent.name)+'全身立绘">':'')+
      '<div class="result-winner-name"><span class="eyebrow">'+(draw?'DRAW / 平局':'WINNER / '+esc(hero.number))+'</span><strong class="result-winner-real">'+esc(draw?players[0].name+' / '+players[1].name:hero.name)+'</strong><span>'+esc(draw?'势均力敌':hero.tag)+'</span></div></div>'+ 
      '<div class="result-summary"><div class="result-heading"><span class="eyebrow">'+(draw?'EVEN SCORE':'MATCH COMPLETE')+'</span><h1 class="page-title">'+(draw?'不分胜负':'胜负已定')+'<span>'+esc(draw?'再打一次。':names[winner]+'胜出')+'</span></h1></div>'+ 
      '<div class="result-scoreboard" style="--score-digits:'+Math.max(String(total[0]).length,String(total[1]).length)+'" aria-label="最终总分'+total[0]+'比'+total[1]+'">'+
      '<div class="result-score-side'+(winner===0?' is-victor':winner===1?' is-defeated':'')+'"><span>'+esc(names[0])+'</span><strong>'+total[0]+'</strong><small>'+(draw?'平局':winner===0?'胜出':'终局')+'</small></div>'+ 
      '<span class="result-score-colon" aria-hidden="true">:</span><div class="result-score-side result-score-loser'+(winner===1?' is-victor':winner===0?' is-defeated':'')+'"><span>'+esc(names[1])+'</span><strong>'+total[1]+'</strong><small>'+(draw?'平局':winner===1?'胜出':'终局')+'</small></div></div>'+ 
      '<section class="result-lanes" aria-labelledby="result-lanes-title"><div class="result-section-heading"><h2 id="result-lanes-title">三路得分</h2></div>'+laneMarkup+'</section>'+ 
      (result.reward?'<p class="campaign-notice">'+(result.rankText?esc(result.rankText)+' · ':'')+'信用点 +'+result.reward.dust+(result.reward.cards.length?' · 新卡：'+result.reward.cards.map(function(id){return esc(Flow.data.cards.find(function(c){return c.id===id;}).name);}).join('、'):'')+'</p>':'')+(result.rewardError?'<p role="alert">'+esc(result.rewardError)+'</p>':'')+
      '<div class="result-actions"><button class="btn" data-result-route="collection">收藏与商店</button><button class="btn" data-result-route="challenge">选择下一位对手</button><button class="btn primary" type="button" data-result-route="battle">再来一局 <span aria-hidden="true">→</span></button><button class="btn" type="button" data-result-route="home">返回首页</button><button class="btn text" type="button" data-result-route="setup">调整配置</button></div>'+
      '<p class="result-disclaimer">'+(Flow.state.liveConfig&&Flow.state.liveConfig.mode==='ai'&&!Flow.state.liveConfig.practice?'<button type="button" class="btn" data-record-book>我的战绩册</button> ':'')+'<a href="help.html#battle" target="_blank">帮助</a></p></div></div></div></section>';
    var records=root.querySelector('[data-record-book]');
    if(records)records.onclick=Flow.showRecordBook;
    root.querySelectorAll('[data-result-route]').forEach(function(button){button.onclick=function(){Flow.go(button.dataset.resultRoute);};});
  };
})();
