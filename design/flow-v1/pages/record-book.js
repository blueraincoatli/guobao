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
    var opponent=GuobaoChallenges[t.npc]?.name||GuobaoStreet.machines[t.npc-4]?.name||'街区对手';
    var when=new Date(t.match.at).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'});
    return '<li><span>'+when+' · '+opponent+'</span><strong>'+t.match.total.join(' ∶ ')+'</strong><span>'+outcome+'</span></li>';
  }
  Flow.editPlayer=function(side,label){
    const dialog=Flow.showDialog(side?'同屏玩家二':'玩家昵称',
      '<form class="player-edit"><label for="nickname">昵称 · 1–12 个字</label>'+
      '<input id="nickname" autocomplete="off" maxlength="24" required>'+
      '<p>可用文字、数字、空格、间隔号、短横线和下划线。'+
      (side?'此昵称只用于同屏对战。':'对手可看到昵称，改名保留战绩。天梯在下一场排位结算时更新昵称。')+'</p>'+
      '<p role="alert"></p><button class="btn primary">保存昵称</button></form>');
    const input=dialog.querySelector('#nickname');
    input.value=GuobaoProfile.playerName(side);
    input.select();
    dialog.querySelector('form').onsubmit=function(event){
      event.preventDefault();
      try{
        GuobaoProfile.rename(input.value,side);
        label.textContent=GuobaoProfile.playerName(side);
        dialog.close();
      }catch(error){dialog.querySelector('[role=alert]').textContent=error.message;}
    };
  };

  async function loadLadder(root){
    const online=document.querySelector('[data-online-match]');
    if(!online || new URL(online.href).origin!==location.origin){
      root.innerHTML='<a href="https://play.heedvice.com/three-lab/index.html?ladder=1" target="_top">前往在线版查看真人天梯 →</a>';
      return;
    }
    root.textContent='正在读取名次…';
    try{
      const response=await fetch('/api/ladder',{cache:'no-store'});
      if(!response.ok)throw Error();
      const {me,top}=await response.json();
      const summary=document.createElement('strong');
      summary.textContent=me?'我的排名  #'+me.place+' · '+me.score+' 分 · '+me.wins+' 胜 / '+me.games+' 局':'尚未上榜 · 双方装配时勾选「参加天梯」即可排位';
      const list=document.createElement('ol');
      top.forEach((p,i)=>{
        const row=document.createElement('li');
        if(p.mine)row.className='mine';
        for(const value of ['#'+(i+1),p.name+(p.mine?'（我）':''),p.wins+' 胜',p.score+' 分']){
          const cell=document.createElement('span');cell.textContent=value;row.append(cell);
        }
        list.append(row);
      });
      const play=document.createElement('a');
      play.href=online.href;play.target='_top';play.textContent='创建双人房间 →';
      root.replaceChildren(summary,list,play);
      if(!top.length)list.textContent='还没有排位记录。';
    }catch(_){root.textContent='天梯暂时无法读取，请稍后重新打开。';}
  }

  Flow.showRecordBook=function(){
    var book,rank;
    try{
      const archive=GuobaoProfile.campaign();
      book=GuobaoCampaign.recordBook(archive);
      rank=GuobaoCampaign.soloRank(archive);
    }
    catch(e){
      var dialog=Flow.showDialog('我的战绩册','<p role="alert"></p>');
      dialog.querySelector('[role="alert"]').textContent=e.message;return;
    }
    const panel=Flow.showDialog('天梯与战绩','<div class="record-book">'+
      '<section class="solo-rank"><span>单人段位 · <b data-player></b></span><strong>'+rank.tier.name+'　'+rank.score+' 分</strong>'+
      (rank.tier.next?'<progress max="100" value="'+(100-rank.tier.remaining)+'" aria-label="晋级进度"></progress>距'+rank.tier.next+'还差 '+rank.tier.remaining+' 分':'已达最高段位')+
      ' · 历史最高 '+rank.peak+' 分</section>'+
      '<p>单人对战和收藏征战计分，胜 +25，负 −15，平局不变，最低 0 分。全卡试打只记战绩。</p>'+
      '<h3>在线天梯 · 前 50 名</h3><div class="ladder" aria-live="polite"></div>'+
      '<details><summary>排位规则</summary><p>双方勾选后公开昵称与战绩。初始 1000 分，按对手分数和胜负用 Elo 计算，战胜高分对手加分更多。同一对手每天最多计 3 局，北京时间零点重置。游客天梯身份保存在浏览器 Cookie 中，绑定邮箱后可在其他设备登录恢复。</p></details>'+
      '<h3>我的战绩册</h3><p>本机单人对战与街区征战</p>'+
      '<dl>'+stat('累计得分',book.points)+stat('单局最高',book.best===null?'—':book.best)+
      stat('已记录对局',book.played)+stat('胜局',book.wins)+'</dl>'+
      (book.unscored?'<p>含 '+book.unscored+' 场没有比分的旧战绩，仅计入场次与胜局。</p>':'')+
      '<h3>我的成就</h3><ul>'+milestone('打完第一局',1,book.played,'局')+
      milestone('拿下首胜',1,book.wins,'胜')+milestone('累计拿到 100 分',100,book.points,'分')+'</ul>'+
      '<h3>最近对局</h3>'+(book.recent.length?'<ul class="book-matches">'+book.recent.map(recent).join('')+'</ul>':
      '<p>打完一场单人对局，这里就会留下你的比分。</p>')+'</div>');
    panel.querySelector('[data-player]').textContent=GuobaoProfile.playerName(0);
    if(Flow.threeSetup?.showLogs){
      const logs=document.createElement('button');
      logs.className='btn';logs.textContent='对局日志 · 最近 10 局';
      logs.onclick=Flow.threeSetup.showLogs;
      panel.querySelector('.solo-rank').after(logs);
    }
    loadLadder(panel.querySelector('.ladder'));
  };
})();
