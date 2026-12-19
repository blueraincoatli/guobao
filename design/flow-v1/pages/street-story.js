(function(){
  'use strict';
  // 剧情画面只在正式棋盘的菜单内显示。旧试玩留用原有对手列表。
  const S=window.GuobaoStreet,C=window.GuobaoCampaign,P=window.GuobaoProfile;
  const pad=n=>String(n).padStart(2,'0');
  const face=id=>S.machines.find(m=>m.id===id)?.art||'assets/portraits/thumbs/'+id+'.webp';
  const badge=(id,name)=>'<img class="street-face" data-actor="'+id+'" src="'+face(id)+'" alt=""><span>'+name+'</span>';
  function extras(){
    const c=P.campaign();
    const rows=GuobaoChallenges.map((n,i)=>{
      const first=C.first(c,i)?'首胜已领取':'首胜得'+Flow.data.cards.find(x=>x.id===C.rewards[i]).name;
      return '<article><div class="street-thumb">'+badge(n.fighter,n.name)+'</div><div><strong>'+n.style+'</strong>'+
        '<p class="campaign-prize">每胜奖励 '+(60+C.difficulty[i]*20)+' 信用点 · '+C.wins(c,i)+' 胜</p><small>'+first+'</small></div>'+
        '<div class="street-free-actions"><button class="btn" data-challenge="'+i+'">收藏牌组</button><button class="btn" data-borrow="'+i+'">全卡自由试打</button></div></article>';
    }).join('');
    const dialog=Flow.showDialog('自由挑战','<div class="street-free"><p>这里的胜负不会推进剧情。收藏牌组照常结算，全卡试打不发奖励。</p>'+rows+'</div>');
    dialog.querySelectorAll('[data-challenge],[data-borrow]').forEach(b=>b.onclick=()=>{
      dialog.close();
      Flow.startChallenge(Number(b.dataset.challenge||b.dataset.borrow),b.hasAttribute('data-borrow'));
    });
  }
  window.renderStreetStory=function(root){
    const fighters=Flow.data.fighters;
    const requested=Flow.threeSetup.storyHero;
    let hero=fighters.find(f=>f.id===requested)||Flow.fighter();
    Flow.threeSetup.storyHero=null;
    let selected=-1,showEnding=true;
    function render(focus){
      const c=P.campaign(),story=S.story(hero.id),next=S.progress(c,hero.id),complete=next===S.count;
      if(selected<0)selected=Math.min(next,S.count-1);
      const bout=S.bout(hero.id,selected);
      const epilogue=complete&&showEnding;
      const rivals=Array.from({length:S.count},(_,i)=>S.bout(hero.id,i));
      const title=epilogue?story.title+' · 尾声':story.title;
      const heroCopy=epilogue?story.ending:story.intro.join('');
      const reward=60+C.difficulty[bout.npc]*20;
      const card=Flow.data.cards.find(x=>x.id===C.rewards[bout.npc]);
      const cast=fighters.map(f=>{
        const n=S.progress(c,f.id);
        return '<button type="button" data-story-hero="'+f.id+'" aria-label="'+f.name+'，已胜 '+n+' 场" aria-pressed="'+(f.id===hero.id)+'">'+
          badge(f.id,f.name)+(n===S.count?'<b>通关</b>':'')+'</button>';
      }).join('');
      const track=rivals.map((b,i)=>{
        const state=i<next?'已胜':i===next?'本场':'未解锁';
        return '<button type="button" data-story-stage="'+i+'" aria-label="第'+(i+1)+'战 '+b.opponent.name+'，'+state+'" aria-pressed="'+(selected===i)+'"'+
          (i>next?' disabled':'')+(i===next?' aria-current="step"':'')+'><b>'+(i<next?'已胜':pad(i+1))+'</b>'+
          '<span class="street-thumb">'+badge(b.opponent.id,b.opponent.name)+'</span></button>';
      }).join('');
      root.innerHTML='<section class="street" data-hero="'+hero.id+'">'+
        '<header class="street-head"><button type="button" data-campaign-home aria-label="返回首页">← <span>首页</span></button>'+
        '<h1>街区征战·剧情模式</h1><div><button data-collection>商店 <b>'+C.balance(c)+' 信用点</b></button><button data-street-free>自由挑战</button></div></header>'+
        '<div class="street-content"><article class="street-hero">'+
        '<picture><source media="(max-width: 800px), (max-aspect-ratio: 4/5)" srcset="assets/portraits/mobile/'+hero.id+'.webp"><img src="assets/portraits/'+hero.id+'.webp" alt="" fetchpriority="high"></picture>'+
        '<div class="street-caption" aria-live="polite"><div class="street-kicker">拳手 '+hero.number+' <i></i> '+title+'</div>'+
        '<h2>'+hero.name+'</h2><p>'+heroCopy+'</p></div>'+
        '<nav aria-label="选择剧情主角" class="street-cast">'+cast+'</nav></article>'+
        '<section class="street-bill" aria-label="街区赛程">'+
        '<div class="street-ticket"><div><strong>空白返修单</strong><span>原厂联保　/　限用一次</span></div><p>'+S.premise+'</p><i aria-hidden="true">核准</i></div>'+
        '<div class="street-trackhead"><strong>五擂赛程</strong><span>'+next+' / '+S.count+' 已胜</span>'+
          (complete?'<button data-story-ending>'+ (epilogue?'回看开篇':'查看结局')+'</button>':'')+'</div>'+
        '<nav class="street-track" aria-label="选择已开放的擂台">'+track+'</nav>'+
        '<article class="street-round" data-stage="'+selected+'" aria-live="polite">'+
        '<div class="street-venue"><span>第 '+pad(selected+1)+' 战</span><i></i>'+bout.name+'<b>'+bout.level+'</b></div>'+
        '<h2>对阵'+bout.opponent.name+'<small>'+(bout.npc>=4?bout.opponent.style+' · ':'绝技 · ')+bout.opponent.ability.name+'</small></h2>'+
        '<p class="street-scene">'+bout.line+'</p><p class="street-tip">'+bout.tip+'</p></article>'+
        '<div class="street-bottom"><p>胜利 <b>+'+reward+' 信用点</b>　'+(C.first(c,bout.npc)?'首胜奖励已领':'首胜 · '+card.name)+'</p>'+
        '<button class="street-start" data-story-start data-loadout>'+(selected<next?'重赛':'备战')+'第'+(selected+1)+'场<span>收藏牌组</span><i aria-hidden="true">→</i></button></div>'+
        '</section></div></section>';
      root.querySelector('[data-campaign-home]').onclick=()=>Flow.go('home');
      root.querySelector('[data-collection]').onclick=()=>Flow.go('collection');
      root.querySelector('[data-street-free]').onclick=extras;
      root.querySelectorAll('[data-story-hero]').forEach(button=>button.onclick=()=>{
        hero=fighters.find(f=>f.id===button.dataset.storyHero);
        Flow.update({fighter:hero.id});Flow.rememberSeat();
        selected=-1;showEnding=true;
        render('[data-story-hero="'+hero.id+'"]');
      });
      root.querySelectorAll('[data-story-stage]').forEach(button=>button.onclick=()=>{
        selected=Number(button.dataset.storyStage);
        render('[data-story-stage="'+selected+'"]');
      });
      const toggle=root.querySelector('[data-story-ending]');
      if(toggle)toggle.onclick=()=>{showEnding=!showEnding;render('[data-story-ending]');};
      root.querySelector('[data-story-start]').onclick=()=>Flow.startStory(hero.id,selected);
      if(focus)root.querySelector(focus).focus({preventScroll:true});
    }
    render();
  };
})();
