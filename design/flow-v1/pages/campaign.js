(function(){
  'use strict';
  var C=window.GuobaoCampaign,P=window.GuobaoProfile;
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function shell(root,title,body){var returning=Flow.getRoute()==='collection'&&Flow.hasSetupReturn();root.innerHTML='<section class="campaign-page"><header class="campaign-top"><h1 class="page-title">'+title+'</h1><button class="btn'+(returning?' primary':'')+'" data-campaign-home'+(returning?' data-return-setup':'')+'>'+(returning?'返回组牌':'返回首页')+'</button></header>'+body+'</section>';root.querySelector('[data-campaign-home]').onclick=function(){if(returning)Flow.returnToSetup();else Flow.go('home');};}
  FlowPages.challenge=function(root){
    if(Flow.threeSetup)return window.renderStreetStory(root);
    var c=P.campaign(),have=C.owned(c);
    shell(root,'街区征战','<p class="campaign-balance">信用点 '+C.balance(c)+' · 收藏 '+have.length+'/'+Flow.data.cards.length+'</p><div class="campaign-tools"><button class="btn" data-collection>收藏与商店</button><button class="btn" data-loadout>调整收藏牌组</button></div><div class="campaign-grid">'+GuobaoChallenges.map(function(n,i){var f=Flow.data.fighters.find(function(f){return f.id===n.fighter;});return '<article class="campaign-card"><img src="'+esc(f.art)+'" alt="'+esc(n.name)+'"><h2>'+n.name+'</h2><p>'+n.style+'</p><p>胜场 '+C.wins(c,i)+' · 胜利信用点 '+(60+C.difficulty[i]*20)+'<br>首胜：'+esc(Flow.data.cards.find(function(x){return x.id===C.rewards[i];}).name)+(C.first(c,i)?'（已领取）':'')+'</p><button class="btn primary" data-challenge="'+i+'">收藏牌组征战</button><button class="btn" data-borrow="'+i+'">全卡自由试打</button></article>';}).join('')+'</div><p class="muted">败场15信用点，平局30。首胜后胜利有50%机会获得一张未解锁掉落牌。自由试打不发奖励。训练场的残局和特殊地图各有一次全通奖。</p>');
    root.querySelector('[data-collection]').onclick=function(){Flow.go('collection');};root.querySelector('[data-loadout]').onclick=function(){Flow.startChallenge(0,false);};
    root.querySelectorAll('[data-challenge],[data-borrow]').forEach(function(b){b.onclick=function(){Flow.startChallenge(Number(b.dataset.challenge||b.dataset.borrow),b.hasAttribute('data-borrow'));};});
  };
  FlowPages.collection=function(root){
    let notice='', filter='all', expanded=Flow.data.cards.find(card=>card.id===(Flow.shopCard()||Flow.threeSetup?.rewardCard))?.id||'';
    function cardTile(card,owned,dust){
      const cost=C.price(card),id=esc(card.id);
      const art=Flow.threeSetup?'<img loading="lazy" decoding="async" width="210" height="266" src="three-lab/assets/setup-cards/thumbs/'+encodeURIComponent(card.id)+'.webp" alt="">':'';
      const label=owned?'已解锁':dust>=cost?'兑换 · '+cost+' 信用点':'还差 '+(cost-dust)+' 信用点';
      return '<article class="campaign-card'+(owned?'':' locked')+'"><details data-card="'+id+'" '+(expanded===card.id?'open':'')+'><summary>'+art+'<strong>'+esc(card.name)+'</strong></summary>'+
        '<p>接口 '+card.rank+' · '+(card.type==='spell'?'协议':'威力 '+card.power)+'</p><p>'+esc(CardCopy.text(card))+'</p><a href="help.html#card-'+id+'" target="_blank">范围与完整规则</a>'+(owned?'<button class="btn" data-compare-owned="'+id+'">与当前牌组比较</button>':'')+'</details>'+
        '<button class="btn" data-buy="'+id+'" '+(owned||dust<cost?'disabled':'')+'>'+label+'</button></article>';
    }
    function render(){
      const c=P.campaign(),have=C.owned(c),dust=C.balance(c),complete=have.length===Flow.data.cards.length,canPack=dust>=160&&!complete;
      const cards=Flow.data.cards.filter(card=>{
        const owned=have.includes(card.id);
        return filter==='all'||(filter==='owned'?owned:!owned&&(filter!=='available'||C.price(card)<=dust));
      });
      shell(root,'收藏与商店','<p class="campaign-balance">信用点 '+dust+' · 已解锁 '+have.length+'/'+Flow.data.cards.length+'</p>'+
        '<div class="campaign-tools"><button class="btn '+(canPack?'primary':'')+'" data-pack '+(canPack?'':'disabled')+'>'+(complete?'已集齐':dust<160?'开包 · 还差 '+(160-dust)+' 信用点':'开包 · 160 信用点')+'</button><button class="btn '+(canPack?'':'primary')+'" data-challenges>去街区征战</button></div>'+
        '<p class="campaign-notice" role="status">'+esc(notice||(Flow.hasSetupReturn()?'组牌草稿已保留，购买后点「返回组牌」即可继续编辑。':'单人对战与街区征战获得信用点，可指定购买一张卡，也可开包获得一张未解锁的卡。'))+'</p>'+
        '<label>筛选 <select data-filter><option value="all">全部</option><option value="owned">已拥有</option><option value="missing">未拥有</option><option value="available">可兑换</option></select></label>'+
        '<div class="campaign-grid collection-grid">'+(cards.map(card=>cardTile(card,have.includes(card.id),dust)).join('')||'当前没有符合条件的卡牌')+'</div>');
      const select=root.querySelector('[data-filter]');
      select.value=filter;
      select.onchange=()=>{filter=select.value;expanded='';render();root.querySelector('[data-filter]').focus();};
      root.querySelector('[data-challenges]').onclick=()=>Flow.go('challenge');
      root.querySelectorAll('[data-compare-owned]').forEach(button=>button.onclick=()=>Flow.startChallenge(Flow.state.challengeIndex||0,false,button.dataset.compareOwned));
      root.querySelectorAll('[data-card]').forEach(details=>details.ontoggle=()=>{
        if(details.open)expanded=details.dataset.card;
        else if(expanded===details.dataset.card)expanded='';
      });
      root.querySelectorAll('[data-buy],[data-pack]').forEach(button=>button.onclick=()=>{
        try{
          const tx=P.updateCampaign(c=>C.purchase(c,Flow.data.cards,button.dataset.buy));
          expanded=tx.cards[0];
          notice='获得 '+Flow.data.cards.find(card=>card.id===expanded).name+' · 使用 '+(-tx.dust)+' 信用点'+(Flow.hasSetupReturn()?'。返回组牌即可选入此牌，原草稿已保留。':'');
        }catch(e){notice=e.message;}
        render();
        const acquired=root.querySelector('[data-card="'+expanded+'"] summary');
        (acquired||root.querySelector('[data-filter]')).focus();
      });
    }
    render();
    if(expanded){
      const reward=root.querySelector('[data-card][open]');
      if(reward){reward.closest('article').classList.add('new-reward');reward.querySelector('summary').focus({preventScroll:true});requestAnimationFrame(function(){if(root.contains(reward))reward.scrollIntoView({block:'center',behavior:'instant'});});}
    }
  };
})();
