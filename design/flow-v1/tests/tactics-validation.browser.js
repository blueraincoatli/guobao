(async function(){
  var assertions=0,groups=[],before=JSON.stringify(FlowData),save=localStorage.getItem('starlane_save_v1');
  function check(ok,name){assertions++;if(!ok)throw Error(name);}
  function click(id){document.getElementById(id).click();}
  function choose(id){document.querySelector('[data-card="'+id+'"]').click();}
  function marks(offsets,row,col,face){return offsets.map(p=>[row+p[0],col+p[1]*face]).filter(p=>p[0]>=0&&p[0]<3&&p[1]>=0&&p[1]<5).map(p=>p[0]*5+p[1]).sort((a,b)=>a-b).join(',');}
  function verify(card,proposal){
    choose(card.id);click(proposal?'mode-candidate':'mode-current');
    var current=proposal||card;
    check(document.querySelectorAll('.setup-range-cell').length===25,card.id+' 完整25格');
    for(var face of [1,-1]){
      click(face===1?'face-right':'face-left');
      var grid=Array.from(document.querySelectorAll('.setup-range-cell'));
      function offsets(selector){return grid.map((e,i)=>e.matches(selector)?[(Math.floor(i/5)-2),(i%5-2)]:null).filter(Boolean).map(p=>p.join(',')).sort().join(';');}
      function expect(points){return points.map(p=>[p[0],p[1]*face].join(',')).sort().join(';');}
      check(offsets('.extend,.compound')===expect(current.Y),card.id+' 5x5布线镜像');
      check(offsets('.effect,.compound')===expect(current.R),card.id+' 5x5作用镜像');
      for(var index=0;index<15;index++){
        var row=Math.floor(index/5),col=index%5;
        document.querySelector('#projection-board [data-row="'+row+'"][data-col="'+col+'"]').click();
        var cells=Array.from(document.querySelectorAll('#projection-board .tactics-board-cell'));
        function indices(selector){return cells.map((e,i)=>e.matches(selector)?i:-1).filter(i=>i>=0).join(',');}
        check(indices('.is-y,.is-both')===marks(current.Y,row,col,face),card.id+' Y投影 '+index+' '+face);
        check(indices('.is-r,.is-both')===marks(current.R,row,col,face),card.id+' R投影 '+index+' '+face);
        check(cells.filter(e=>e.classList.contains('is-origin')).length===1,'唯一锚点');
      }
    }
  }
  check(document.querySelectorAll('[data-card]').length===41,'41卡均可选择');
  for(var card of FlowData.cards)verify(card);
  groups.push('41卡×15锚点×2朝向真实DOM几何与镜像');
  for(var p of TacticsAudit.proposals)verify(FlowData.cards.find(c=>c.id===p.id),p);
  groups.push('6个候选的同样几何覆盖，未连涂跳过格');
  choose('c05');click('mode-candidate');click('face-right');document.querySelector('#projection-board [data-row="0"][data-col="1"]').click();
  var texts=Array.from(document.querySelectorAll('.tactics-lane>p')).map(e=>e.textContent);
  check(/R 1/.test(texts[0])&&/R 0/.test(texts[1])&&/R 0/.test(texts[2]),'跨两行供能的上中下裁剪');
  choose('c18');click('mode-candidate');
  texts=Array.from(document.querySelectorAll('.tactics-lane>p')).map(e=>e.textContent);
  check(/Y 2/.test(texts[0])&&/Y 1/.test(texts[1])&&/Y 2/.test(texts[2]),'边路跨接上中下2/1/2');
  var input=document.getElementById('card-search');input.value='c05';input.dispatchEvent(new Event('input',{bubbles:true}));
  check(document.querySelectorAll('[data-card]').length===1,'搜索卡ID');
  input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));
  var select=document.getElementById('range-filter');select.value='candidate';select.dispatchEvent(new Event('change',{bubbles:true}));
  check(document.querySelectorAll('[data-card]').length===6,'筛选六个范围候选');
  select.value='all';select.dispatchEvent(new Event('change',{bubbles:true}));
  var type=document.getElementById('type-filter');type.value='spell';type.dispatchEvent(new Event('change',{bubbles:true}));
  check(document.querySelectorAll('[data-card]').length===4,'筛选四协议');
  type.value='all';type.dispatchEvent(new Event('change',{bubbles:true}));
  choose('c01');check(document.getElementById('mode-candidate').disabled,'无候选牌禁用切换');
  check(JSON.stringify(FlowData)===before,'正式卡表显示数据未被候选污染');
  check(localStorage.getItem('starlane_save_v1')===save,'正式存档不变');
  check(document.documentElement.scrollWidth<=innerWidth+1,'无横向溢出');
  await Promise.all(Array.from(document.images).map(i=>i.decode().catch(()=>{})));
  check(Array.from(document.images).every(i=>i.naturalWidth>0),'卡图离线加载');
  check(document.querySelectorAll('.card-interface-port').length===1,'硬件接口保留');
  choose('c18');click('mode-candidate');click('face-right');document.querySelector('#projection-board [data-row="0"][data-col="1"]').click();window.scrollTo(0,0);
  return {date:'2026-12-05',viewport:[innerWidth,innerHeight],passed:true,assertions,groups,flowDataUnchanged:true,saveUnchanged:true};
})();
