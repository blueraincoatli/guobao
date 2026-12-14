(function(){
  'use strict';
  FlowPages.practice=function(root){
    const mastered=window.GuobaoProfile.masteredLessons();
    const next=['wiring','counter','recycle'].find(id=>!mastered.includes(id));
    root.innerHTML='<section class="campaign-page"><header class="campaign-top"><h1 class="page-title">先打一手</h1><button class="btn" data-practice-home>返回首页</button></header><p>一手一课，可预演、取消、重试。练习不消耗收藏，也不发奖励。</p><div class="campaign-grid">'+[
      ['wiring','布线争入口','让前方空格变成自己的接口。'],['counter','斜线夺接口','从中路斜向布线，夺取上路的敌方接口。'],['recycle','献祭养核心','旧牌换装，回收核同时成长。']
    ].map(function(x,i){return '<article class="campaign-card"><span>0'+(i+1)+'</span><h2>'+x[1]+'</h2><p>'+x[2]+'</p><button class="btn'+(x[0]===next?' primary':'')+'" data-lesson="'+x[0]+'">'+(mastered.includes(x[0])?'已掌握 · 重练':x[0]===next?'开始这一课':'直接开始')+'</button></article>';}).join('')+'</div></section>';
    root.querySelector('[data-practice-home]').onclick=function(){Flow.go('home');};root.querySelectorAll('[data-lesson]').forEach(function(b){b.onclick=function(){Flow.startPractice(b.dataset.lesson);};});
  };
})();
