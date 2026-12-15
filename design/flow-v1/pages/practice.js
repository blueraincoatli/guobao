(function(){
  'use strict';
  FlowPages.practice=function(root){
    const topics=[['basic','新手练习'],['puzzle','残局挑战'],['map','特殊地图']];
    const items=GuobaoEngine.training,learned=GuobaoProfile.masteredLessons();
    let rewards;
    try{rewards=GuobaoProfile.trainingRewards();}catch(e){rewards=null;}
    const decks=GuobaoProfile.trainingDecks();
    let active=learned.filter(id=>['wiring','counter','recycle'].includes(id)).length===3?'puzzle':'basic';
    let slot=decks.find(d=>d.active)?.id||'starter';
    try{
      const last=sessionStorage.getItem('guobao_training_tab');
      if(topics.some(t=>t[0]===last))active=last;
    }catch(e){}
    root.innerHTML='<section class="campaign-page training-page"><header class="campaign-top"><div><small>TRAINING / 训练记录　'+learned.length+' / '+items.length+'</small><h1 class="page-title">训练场</h1></div><button class="btn" data-practice-home>返回首页</button></header>'+
      '<nav class="training-switch" aria-label="训练类型">'+topics.map(([kind,label])=>{
        const completed=items.filter(x=>x.kind===kind&&learned.includes(x.id)).length;
        return '<button data-topic="'+kind+'">'+label+' <small>'+completed+'/3</small></button>';
      }).join('')+'</nav><div class="training-content"></div><p class="training-foot">残局与特殊地图各有一次全通奖。重复通关不再发放，训练不计战绩和段位。</p></section>';
    function diagram(item){
      const html=item.board.map(t=>{
        const value=t.card?t.card.power:t.pawns||'';
        return '<i class="owner-'+t.owner+(t.card?' occupied':'')+'">'+value+'</i>';
      }).join('');
      return '<div class="training-grid" aria-hidden="true">'+html+'</div>';
    }
    function show(kind){
      root.querySelectorAll('[data-topic]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.topic===kind)));
      const group=items.filter(x=>x.kind===kind),next=group.find(x=>!learned.includes(x.id));
      const text={basic:'每课只出一手，可先预演，再点落点确认。',puzzle:'只剩最后一手。选牌并落子，总分超过对方即可过关。',map:'与电脑打完整局。开局直接出牌，可使用绝技和应急接入。'};
      const area=root.querySelector('.training-content');
      const reward=rewards?.[kind];
      area.innerHTML='<p>'+text[kind]+'</p>'+
        (kind==='basic'?'':'<div class="training-prize" role="status"></div>')+
        (kind==='map'?'<div class="training-slot"><label>出战牌组 <select data-training-slot></select></label><button class="btn text" data-edit-deck>装配牌组 →</button><span>可选已保存的完整收藏牌组</span></div>':'')+
        '<div class="training-legend"><span>己方</span><span>电脑</span>　空框为接口等级，实格为牌面威力</div>'+
        '<div class="training-cards">'+group.map((x,i)=>{
          const done=learned.includes(x.id);
          return '<article class="campaign-card training-case"><div class="training-caption"><small>0'+(i+1)+'　'+(done?'已通过':kind==='map'?'对手 · '+x.opponent:kind==='basic'?'基础':'末手')+'</small><h2>'+x.title+'</h2></div>'+
            diagram(x)+'<p>'+x.prompt+'</p><button class="btn'+(x===next?' primary':'')+'" data-lesson="'+x.id+'">'+(done?(kind==='basic'?'已掌握 · 重练':'再次挑战'):kind==='map'?'进入地图':kind==='puzzle'?'解残局':'开始练习')+'</button></article>';
        }).join('')+'</div>';
      if(kind!=='basic'){
        const prize=area.querySelector('.training-prize');
        prize.textContent=reward?(reward.fresh?'已补发':reward.received?'已领取':'首次全通 '+reward.count+'/3')+' · '+reward.label:'奖励暂时无法读取，重新进入训练场可补发。';
      }
      const choice=area.querySelector('[data-training-slot]');
      if(choice){
        decks.forEach(d=>choice.add(new Option(d.name,d.id)));
        choice.value=slot;
        choice.onchange=()=>{slot=choice.value;};
        area.querySelector('[data-edit-deck]').onclick=()=>Flow.startMode('ai');
      }
      area.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{
        try{sessionStorage.setItem('guobao_training_tab',kind);}catch(e){}
        Flow.startPractice(b.dataset.lesson,kind==='map'?slot:undefined);
      });
    }
    root.querySelector('[data-practice-home]').onclick=()=>Flow.go('home');
    root.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>show(b.dataset.topic));
    show(active);
  };
})();
