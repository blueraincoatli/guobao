(async function(){
  var results=[];
  function check(ok,name,detail){results.push({name:name,ok:!!ok,detail:detail});if(!ok)throw Error(name+': '+JSON.stringify(detail));}
  function click(selector){var node=document.querySelector(selector);check(!!node,'控件存在',selector);node.click();}
  function frame(){return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}
  function coord(cell){var index=Array.from(cell.parentElement.children).indexOf(cell);return [Math.floor(index/5)-2,index%5-2];}
  Flow.go('setup');await frame();
  for(var deck of Flow.data.decks){
    click('[data-action="deck"][data-id="'+deck.id+'"]');click('[data-action="reset"]');
    var tiles=Array.from(document.querySelectorAll('#setup-equipped .setup-card-row'));
    check(tiles.length===new Set(deck.cards).size,'预组每种牌直接呈现 '+deck.id);
    check(Flow.state.cards.length===15,'预组总量15张');
    for(var tile of tiles){
      var data=Flow.data.cards.find(c=>c.id===tile.dataset.cardId),grid=tile.querySelector('.setup-range');
      check(grid.children.length===25,'缩略卡25格 '+data.id);
      var y=Array.from(grid.querySelectorAll('.extend,.compound')).map(coord),r=Array.from(grid.querySelectorAll('.effect,.compound')).map(coord);
      function norm(a){return JSON.stringify(a.map(c=>c.join(',')).sort());}
      check(norm(y)===norm(data.Y)&&norm(r)===norm(data.R),'缩略范围与真实数据一致 '+data.id);
      check(grid.querySelectorAll('.origin').length===1,'唯一完整原点 '+data.id);
      var expected=deck.cards.filter(id=>id===data.id).length;
      check(Number(tile.querySelector('.setup-quantity>span').firstChild.textContent)===expected,'同名合并数量正确 '+data.id);
    }
  }
  click('[data-action="remove"][data-id="c01"]');check(Flow.state.cards.length===14&&document.querySelector('.setup-start').disabled,'移除后禁止不完整牌组开赛');
  click('[data-action="add"][data-id="c01"]');check(Flow.state.cards.length===15&&!document.querySelector('.setup-start').disabled,'补齐后恢复开赛');
  click('[data-action="view"][data-view="pool"]');
  check(document.querySelectorAll('#setup-pool .setup-card-row').length===41,'卡池41张均显示牌面');
  var input=document.getElementById('setup-search');input.value='u01';input.dispatchEvent(new Event('input',{bubbles:true}));
  check(document.querySelectorAll('#setup-pool .setup-card-row').length===1&&document.querySelector('#setup-pool .setup-card-row').dataset.cardId==='u01','按ID搜索卡牌');
  input=document.getElementById('setup-search');input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
  var filter=document.getElementById('setup-filter');filter.value='spell';filter.dispatchEvent(new Event('change',{bubbles:true}));
  check(document.querySelectorAll('#setup-pool .setup-card-row').length===4,'类型筛选协议');
  filter=document.getElementById('setup-filter');filter.value='all';filter.dispatchEvent(new Event('change',{bubbles:true}));
  click('[data-action="view"][data-view="deck"]');click('[data-action="inspect"][data-id="c03"]');
  var compact=matchMedia('(max-width:760px)').matches;
  {
    var dialog=document.getElementById('flow-dialog');check(dialog.open&&dialog.classList.contains('setup-inspector-dialog'),'窄屏触发放大检视');
    check(dialog.querySelectorAll('.setup-range-cell').length===25,'弹窗完整25格');
    dialog.querySelector('[data-action="remove"]').click();check(Flow.state.cards.length===14,'弹窗可移除');
    dialog.querySelector('[data-action="add"]').click();check(Flow.state.cards.length===15,'弹窗可加入');
    dialog.close();
  }
  var thumb=document.querySelector('.setup-thumb');
  check(thumb.offsetWidth>=90,'缩略图保留可判断的范围尺寸',thumb.offsetWidth);
  check(Math.abs(thumb.offsetWidth/thumb.offsetHeight-5/7)<.01,'缩略牌体5:7');
  check(document.documentElement.scrollWidth<=innerWidth+1,'页面无横向溢出');
  click('[data-action="deck"][data-id="territory"]');
  return {date:'2026-12-05',viewport:[innerWidth,innerHeight],passed:true,results:results};
})();
