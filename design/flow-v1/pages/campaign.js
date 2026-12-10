(function(){
  'use strict';
  var C=window.GuobaoCampaign,P=window.GuobaoProfile;
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function shell(root,title,body){root.innerHTML='<section class="campaign-page"><header class="campaign-top"><h1 class="page-title">'+title+'</h1><button class="btn" data-campaign-home>返回首页</button></header>'+body+'</section>';root.querySelector('[data-campaign-home]').onclick=function(){Flow.go('home');};}
  FlowPages.challenge=function(root){
    var c=P.campaign(),have=C.owned(c);
    shell(root,'街区征战','<p class="campaign-balance">星尘 '+C.balance(c)+' · 收藏 '+have.length+'/'+Flow.data.cards.length+'</p><div class="campaign-tools"><button class="btn" data-collection>收藏与兑换</button><button class="btn" data-loadout>调整收藏牌组</button></div><div class="campaign-grid">'+GuobaoChallenges.map(function(n,i){var f=Flow.data.fighters.find(function(f){return f.id===n.fighter;});return '<article class="campaign-card"><img src="'+esc(f.art)+'" alt="'+esc(n.name)+'"><h2>'+n.name+'</h2><p>'+n.style+'</p><p>胜场 '+C.wins(c,i)+' · 胜利星尘 '+(60+C.difficulty[i]*20)+'<br>首胜：'+esc(Flow.data.cards.find(function(x){return x.id===C.rewards[i];}).name)+(C.first(c,i)?'（已领取）':'')+'</p><button class="btn primary" data-challenge="'+i+'">收藏牌组征战</button><button class="btn" data-borrow="'+i+'">全卡自由试打</button></article>';}).join('')+'</div><p class="muted">败场15星尘，平局30。首胜后胜利有50%机会获得一张未解锁掉落牌。自由试打与练习不发奖励。</p>');
    root.querySelector('[data-collection]').onclick=function(){Flow.go('collection');};root.querySelector('[data-loadout]').onclick=function(){Flow.startChallenge(0,false);};
    root.querySelectorAll('[data-challenge],[data-borrow]').forEach(function(b){b.onclick=function(){Flow.startChallenge(Number(b.dataset.challenge||b.dataset.borrow),b.hasAttribute('data-borrow'));};});
  };
  FlowPages.collection=function(root){
    let notice='', filter='all', expanded=Flow.data.cards.find(card=>card.id===Flow.threeSetup?.rewardCard)?.id||'';
    function cardTile(card,owned,dust){
      const cost=C.price(card),id=esc(card.id);
      const art=Flow.threeSetup?'<img loading="lazy" decoding="async" width="360" height="504" src="three-lab/assets/setup-cards/'+encodeURIComponent(card.id)+'.webp" alt="">':'';
      const label=owned?'已解锁':dust>=cost?'兑换 · '+cost+' 星尘':'还差 '+(cost-dust)+' 星尘';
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
      shell(root,'收藏与星尘','<p class="campaign-balance">星尘 '+dust+' · 已解锁 '+have.length+'/'+Flow.data.cards.length+'</p>'+
        '<div class="campaign-tools"><button class="btn '+(canPack?'primary':'')+'" data-pack '+(canPack?'':'disabled')+'>'+(complete?'已集齐':dust<160?'开包 · 还差 '+(160-dust)+' 星尘':'开包 · 160 星尘')+'</button><button class="btn '+(canPack?'':'primary')+'" data-challenges>去街区征战</button></div>'+
        '<p class="campaign-notice" role="status">'+esc(notice||'街区征战获得星尘，可指定兑换一张卡，也可开包获得一张未解锁的卡。')+'</p>'+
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
          notice='获得 '+Flow.data.cards.find(card=>card.id===expanded).name+' · 使用 '+(-tx.dust)+' 星尘';
        }catch(e){notice=e.message;}
        render();
        const acquired=root.querySelector('[data-card="'+expanded+'"] summary');
        (acquired||root.querySelector('[data-filter]')).focus();
      });
    }
    render();
    if(expanded){
      const reward=root.querySelector('[data-card][open]');
      if(reward){reward.closest('article').classList.add('new-reward');reward.querySelector('summary').focus();reward.scrollIntoView({block:'center'});}
    }
  };
  window.CampaignSlots=function(root){
    if(!Flow.state.campaign)return;
    var c=P.campaign(),container=document.createElement('div');container.className='campaign-slot-tools';
    container.innerHTML='<label>收藏牌组 <select data-slot>'+c.slots.map(function(s,i){return '<option value="'+i+'" '+(c.slot===i?'selected':'')+'>'+esc(s.name)+' · '+s.cards.length+'/15</option>';}).join('')+'</select></label><input data-slot-name aria-label="牌组名称" maxlength="24" value="'+esc(c.slots[c.slot].name)+'"><button class="btn" data-slot-save>保存当前牌组</button><span role="status" data-slot-status></span>';
    root.querySelector('.setup-header').after(container);
    container.querySelector('[data-slot]').onchange=function(e){var index=Number(e.target.value);P.updateCampaign(function(c){c.slot=index;});Flow.update({cards:P.campaign().slots[index].cards.slice(),setupCustom:true,setupDrafts:{}});Flow.go('setup');};
    container.querySelector('[data-slot-save]').onclick=function(){var name=container.querySelector('[data-slot-name]').value.trim()||'牌组'+(c.slot+1);try{P.updateCampaign(function(value){value.slots[value.slot]={name:name,cards:Flow.state.cards.slice()};});container.querySelector('[data-slot-status]').textContent='已保存';container.querySelector('option:checked').textContent=name+' · '+Flow.state.cards.length+'/15';}catch(e){container.querySelector('[data-slot-status]').textContent=e.message;}};
  };
})();
