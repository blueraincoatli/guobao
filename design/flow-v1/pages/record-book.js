(function(){
  'use strict';
  function stat(label,value){
    return '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
  }
  function milestone(name,goal,current,unit){
    var earned=current>=goal;
    return '<li class="book-milestone'+(earned?' earned':'')+'"><strong>'+name+'</strong><span>'+
      (earned?'已达成':current+' / '+goal+' '+unit)+'</span></li>';
  }
  function recent(t){
    var outcome=t.winner===0?'胜':t.winner===1?'负':'平';
    var opponent=GuobaoChallenges[t.npc].name;
    var when=new Date(t.match.at).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'});
    return '<li><span>'+when+' · '+opponent+'</span><strong>'+t.match.total.join(' ∶ ')+'</strong><span>'+outcome+'</span></li>';
  }
  Flow.showRecordBook=function(){
    var book;
    try{book=GuobaoCampaign.recordBook(GuobaoProfile.campaign());}
    catch(e){
      var dialog=Flow.showDialog('我的战绩册','<p role="alert"></p>');
      dialog.querySelector('[role="alert"]').textContent=e.message;return;
    }
    Flow.showDialog('我的战绩册','<div class="record-book"><p>本机单人对战与街区征战</p>'+
      '<dl>'+stat('累计得分',book.points)+stat('单局最高',book.best===null?'—':book.best)+
      stat('已记录对局',book.played)+stat('胜局',book.wins)+'</dl>'+
      (book.unscored?'<p>含 '+book.unscored+' 场没有比分的旧战绩，仅计入场次与胜局。</p>':'')+
      '<h3>我的成就</h3><ul>'+milestone('打完第一局',1,book.played,'局')+
      milestone('拿下首胜',1,book.wins,'胜')+milestone('累计拿到 100 分',100,book.points,'分')+'</ul>'+
      '<h3>最近对局</h3>'+(book.recent.length?'<ul class="book-matches">'+book.recent.map(recent).join('')+'</ul>':
      '<p>打完一场单人对局，这里就会留下你的比分。</p>')+'</div>');
  };
})();
