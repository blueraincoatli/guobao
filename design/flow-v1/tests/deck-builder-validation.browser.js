(async function () {
  'use strict';
  var results = [];
  function check(ok, name, detail) { results.push({name:name,ok:!!ok,detail:detail}); if (!ok) throw Error(name+': '+JSON.stringify(detail)); }
  function click(selector) { var b=document.querySelector(selector);check(!!b,'找到控件',selector);check(!b.disabled,'控件可用',selector);b.click(); }
  function wait() { return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); }
  function close() { var b=document.querySelector('[data-action="close-inspector"]');if(b)b.click(); }
  function norm(points) { return JSON.stringify(points.map(p=>p.join(',')).sort()); }
  var before = localStorage.getItem('starlane_save_v1');
  Flow.update({setupCustom:false,setupDrafts:{},deck:'territory',cards:Flow.data.decks[0].cards.slice()});
  Flow.go('setup'); await wait();
  check(document.querySelectorAll('#setup-pool .setup-card-row').length===Flow.data.cards.length,'进入配置立即呈现完整牌库');
  check(!document.querySelector('.setup-view-switch'),'没有隐藏牌库的旧视图切换');
  check(document.querySelector('.setup-presets')&&!document.querySelector('.setup-presets').open,'预组收为次级起点');
  check(document.querySelectorAll('.setup-presets [data-action=deck]').length===3,'3套预组有明确载入入口');
  var pool=document.querySelector('#setup-pool'),equipped=document.querySelector('#setup-equipped');
  if(innerWidth>760){
    check(getComputedStyle(pool).display!=='none'&&getComputedStyle(equipped).display!=='none','桌面牌库和当前牌组同时可见');
    check(pool.getBoundingClientRect().right<=equipped.getBoundingClientRect().left,'桌面两区互不重叠');
  }
  for(var tile of document.querySelectorAll('#setup-pool .setup-card-row')){
    var card=Flow.data.cards.find(c=>c.id===tile.dataset.cardId),grid=tile.querySelector('.setup-range');
    function positions(selector){return Array.from(grid.querySelectorAll(selector)).map(c=>{var n=Array.from(grid.children).indexOf(c);return [Math.floor(n/5)-2,n%5-2];});}
    check(grid.children.length===25,'完整25格 '+card.id);
    check(norm(positions('.extend,.compound'))===norm(card.Y)&&norm(positions('.effect,.compound'))===norm(card.R),'牌库显示真实范围 '+card.id);
    check(grid.querySelectorAll('.origin').length===1,'唯一定位原点 '+card.id);
  }
  click('[data-action=new]');
  check(Flow.state.setupCustom&&Flow.state.cards.length===0,'从空牌组开始');
  check(document.querySelector('.setup-start').disabled,'空组禁止开赛');
  check(Flow.deck().title==='自选牌组','流程识别自选方案');
  Flow.go('home');await wait();
  check(document.querySelector('.eh-deck-count').textContent.trim()==='0 张','空自选牌组在首页准确显示0张');
  Flow.go('setup');await wait();
  click('#setup-pool [data-action=add][data-id=c01]');
  if(innerWidth<=760) click('[data-action=view][data-view=deck]');
  click((innerWidth<=760?'#setup-equipped':'#setup-pool')+' [data-action=inspect][data-id=c01]');
  click('.setup-inspector [data-action=remove][data-id=c01]');close();await wait();
  check(document.activeElement!==document.body&&document.activeElement.getClientRects().length>0,'详情移除最后一张后关闭回到可见控件');
  if(innerWidth<=760){
    click('[data-action=view][data-view=pool]');click('#setup-pool [data-action=add][data-id=c01]');
    click('[data-action=view][data-view=deck]');click('#setup-equipped [data-action=remove][data-id=c01]');
    check(document.activeElement.dataset.focus==='new','手机牌组移除最后一张后焦点可用');
    click('[data-action=view][data-view=pool]');
  }
  click('#setup-pool [data-action=add][data-id=c01]');
  click('#setup-pool [data-action=add][data-id=c01]');
  check(Flow.state.cards.length===2&&Flow.state.cards.every(id=>id==='c01'),'自主选牌加入两张');
  check(document.querySelector('#setup-pool [data-action=add][data-id=c01]').disabled,'同名普通上限2');
  check(document.querySelectorAll('#setup-equipped .setup-card-row').length===1,'已选同名合并且显示完整卡面');
  check(document.querySelector('#setup-equipped .setup-range').children.length===25,'当前牌组同样显示完整范围');
  click('#setup-pool [data-action=add][data-id=u01]');
  var other=Flow.data.cards.find(c=>c.type==='summon'&&c.id!=='u01');
  check(!!other&&document.querySelector('#setup-pool [data-action=add][data-id='+other.id+']').disabled,'禁装合计上限1');
  check(document.querySelector('#setup-pool [data-action=add][data-id=u01]').disabled,'史诗同名上限1');
  var custom=Flow.state.cards.slice();
  document.querySelector('.setup-presets').open=true;
  click('[data-action=deck][data-id=enhance]');
  check(Flow.state.cards.length===15&&!Flow.state.setupCustom,'载入完整15张预组');
  click('#setup-equipped [data-action=remove][data-id=c01]');
  var changed=Flow.state.cards.slice();
  check(changed.length===14&&document.querySelector('.setup-start').disabled,'删除一张后禁止开赛');
  click('[data-action=deck][data-id=rebuild]');
  click('[data-action=deck][data-id=enhance]');
  check(JSON.stringify(Flow.state.cards)===JSON.stringify(changed),'切换预组后保留各自修改');
  click('[data-action=new]');
  check(JSON.stringify(Flow.state.cards)===JSON.stringify(custom),'返回自选草稿保留原选牌');
  var search=document.getElementById('setup-search');search.value='u01';search.dispatchEvent(new Event('input',{bubbles:true}));
  check(document.querySelectorAll('#setup-pool .setup-card-row').length===1&&document.querySelector('#setup-pool .setup-card-row').dataset.cardId==='u01','按ID搜索牌库');
  check(document.querySelectorAll('#setup-equipped .setup-card-row').length===2,'搜索不隐藏已选牌组');
  search=document.getElementById('setup-search');search.value='不存在的卡牌';search.dispatchEvent(new Event('input',{bubbles:true}));
  check(document.querySelectorAll('#setup-pool .setup-card-row').length===0&&document.querySelector('#setup-pool .setup-empty'),'空搜索反馈');
  search=document.getElementById('setup-search');search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));
  var filter=document.getElementById('setup-filter');filter.value='spell';filter.dispatchEvent(new Event('change',{bubbles:true}));
  check(document.querySelectorAll('#setup-pool .setup-card-row').length===Flow.data.cards.filter(c=>c.type==='spell').length,'协议类型筛选');
  filter=document.getElementById('setup-filter');filter.value='all';filter.dispatchEvent(new Event('change',{bubbles:true}));
  click('#setup-pool [data-action=inspect][data-id=c03]');
  var d=document.querySelector('.setup-inspector');
  check(d&&!document.getElementById('flow-dialog').open&&d.querySelectorAll('.setup-range-cell').length===25,'点牌打开非模态检视栏');
  click('.setup-inspector [data-action=add][data-id=c03]');
  check(Flow.state.cards.includes('c03'),'放大详情可加入牌组');
  close();await wait();
  check(document.activeElement.dataset.focus==='pool-inspect-c03','关闭详情回到原牌焦点');
  if(innerWidth<=760){
    click('[data-action=view][data-view=deck]');
    check(getComputedStyle(document.querySelector('#setup-equipped')).display!=='none','手机查看当前牌组');
    check(getComputedStyle(document.querySelector('#setup-pool')).display==='none','手机当前牌组使用完整阅读空间');
    click('[data-action=view][data-view=pool]');
    window.scrollTo(0,900);await wait();
    var bar=document.querySelector('.setup-mobile-bar').getBoundingClientRect();
    check(bar.top>=-1&&bar.bottom<=innerHeight,'手机滚动时牌组张数导航始终可见',bar.top);
  }
  click('[data-action=deck][data-id=territory]');click('[data-action=reset]');
  click('#setup-pool [data-action=remove][data-id=c01]');
  click('#setup-pool [data-action=add][data-id=c05]');
  check(Flow.state.cards.length===15&&!document.querySelector('.setup-start').disabled,'自主替换后15张通过开赛检查');
  check(document.querySelector('#setup-pool [data-action=add][data-id=c05]').disabled,'满15张不能超装');
  for(var deck of Flow.data.decks){
    click('[data-action=deck][data-id='+deck.id+']');click('[data-action=reset]');
    check(JSON.stringify(Flow.state.cards)===JSON.stringify(deck.cards),'恢复真实预组 '+deck.id);
  }
  check(document.documentElement.scrollWidth<=innerWidth+1,'无横向溢出');
  var thumb=document.querySelector('#setup-pool .setup-thumb');
  check(thumb.offsetWidth>=90,'牌库保留可判读尺寸',thumb.offsetWidth);
  check(Math.abs(thumb.offsetWidth/thumb.offsetHeight-5/7)<.01,'牌面5:7比例');
  var chosen=Flow.state.cards.slice();Flow.go('home');await wait();Flow.go('setup');await wait();
  check(JSON.stringify(Flow.state.cards)===JSON.stringify(chosen),'离开返回配置保留装配');
  check(localStorage.getItem('starlane_save_v1')===before,'正式存档不变');
  Flow.update({setupCustom:false,deck:'territory',cards:Flow.data.decks[0].cards.slice(),setupDrafts:{}});Flow.go('setup');await wait();window.scrollTo(0,0);
  return {date:'2026-12-05',viewport:[innerWidth,innerHeight],passed:true,results:results};
})();
