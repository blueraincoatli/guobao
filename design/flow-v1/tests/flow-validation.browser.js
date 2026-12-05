(async function () {
  'use strict';
  var results = [];
  function assert(ok, name, detail) { results.push({name:name,ok:!!ok,detail:detail}); if(!ok)throw new Error(name+': '+JSON.stringify(detail)); }
  function wait(){return new Promise(function(resolve){requestAnimationFrame(function(){requestAnimationFrame(resolve);});});}
  async function route(id){Flow.go(id);await wait();await Promise.all(Array.from(document.images).map(function(i){return i.decode().catch(function(){});}));}
  function click(selector){var b=document.querySelector(selector);assert(!!b,'找到交互控件',selector);b.click();}
  var saveBefore=localStorage.getItem('starlane_save_v1');
  await route('enter');click('[data-eh-route="home"]');await wait();assert(Flow.getRoute()==='home','进入到首页');
  click('[data-eh-rules]');assert(document.getElementById('flow-dialog').open,'规则弹窗打开');document.getElementById('flow-dialog').close();
  click('[data-eh-settings]');var background=document.querySelector('input[value="abstract"]');background.checked=true;background.dispatchEvent(new Event('change',{bubbles:true}));assert(Flow.state.background==='abstract','场景设置生效');
  var motion=document.querySelector('[name="eh-reduced-motion"]');motion.checked=true;motion.dispatchEvent(new Event('change',{bubbles:true}));assert(Flow.state.reducedMotion&&document.body.classList.contains('reduce-motion'),'减少动态生效');document.getElementById('flow-dialog').close();
  Flow.update({background:'alley',reducedMotion:false});
  click('[data-eh-route="setup"]');await wait();assert(Flow.getRoute()==='setup','首页到配置');
  for(var fighter of Flow.data.fighters){click('[data-action="fighter"][data-id="'+fighter.id+'"]');assert(Flow.state.fighter===fighter.id&&document.querySelector('.setup-fighter-info').textContent.includes(fighter.name),'人物选择 '+fighter.name);}
  for(var deck of Flow.data.decks){click('[data-action="deck"][data-id="'+deck.id+'"]');click('[data-action="reset"]');assert(JSON.stringify(Flow.state.cards)===JSON.stringify(deck.cards)&&!document.querySelector('[data-action="start"]').disabled,'真实15张预组 '+deck.id);}
  click('[data-action="remove"][data-id="c01"]');assert(Flow.state.cards.length===14&&document.querySelector('[data-action="start"]').disabled,'14张时禁止开赛');
  click('[data-action="add"][data-id="c01"]');assert(Flow.state.cards.length===15&&!document.querySelector('[data-action="start"]').disabled,'补齐15张可开赛');
  assert(document.querySelector('[data-action="add"][data-id="c01"]').disabled,'满组禁继续添加');
  click('[data-action="view"][data-view="pool"]');var search=document.getElementById('setup-search');search.value='u01';search.dispatchEvent(new Event('input',{bubbles:true}));assert(document.querySelectorAll('#setup-pool .setup-card-row').length===1&&document.querySelector('#setup-pool .setup-card-row').textContent.includes('过载'),'按真实ID搜索卡池');
  click('[data-action="reset"]');
  for(var f of Flow.data.fighters){Flow.update({fighter:f.id});await route('battle');assert(document.querySelector('iframe').src.includes('fighter='+f.id),'牌局接收人物 '+f.name);await route('result');assert(document.querySelector('.result-winner-name').textContent.includes(f.name),'结算人物 '+f.name);assert(document.querySelector('.result-scoreboard').getAttribute('aria-label')==='最终总分15比6','按胜路计分15比6');}
  click('[data-result-route="battle"]');await wait();assert(Flow.getRoute()==='battle','再来一局');click('#battle-result');await wait();click('[data-result-route="home"]');await wait();assert(Flow.getRoute()==='home','结算返回首页');
  var layouts=[];
  for(var page of ['enter','home','setup','battle','result']){await route(page);var broken=Array.from(document.images).filter(function(i){return !i.naturalWidth;}).map(function(i){return i.src;});assert(!broken.length,page+'人物素材加载',broken);assert(document.documentElement.scrollWidth<=innerWidth+1,page+'无横向溢出',{scroll:document.documentElement.scrollWidth,width:innerWidth});layouts.push({page:page,width:innerWidth,height:innerHeight,documentHeight:document.documentElement.scrollHeight});}
  assert(localStorage.getItem('starlane_save_v1')===saveBefore,'正式存档未改变');
  Flow.update({fighter:'linjin',deck:'territory',cards:Flow.data.decks[0].cards.slice(),background:'alley',reducedMotion:false});await route('enter');
  window.FlowValidation={date:'2026-12-05',viewport:[innerWidth,innerHeight],passed:true,results:results,layouts:layouts};return window.FlowValidation;
})();
