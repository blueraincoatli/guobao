(function(){
  'use strict';
  var b=BattlePreview,results=[];
  function check(ok,name,detail){results.push({ok:!!ok,name:name,detail:detail});if(!ok)throw Error(name+': '+JSON.stringify(detail));}
  function coords(cells,state){return cells.filter(function(c){return c.state===state;}).map(function(c){return[c.row,c.col];});}
  function same(a,v){return JSON.stringify(a)===JSON.stringify(v);}
  var original=JSON.stringify(b.getState().board);
  check(same(coords(b.rangeCells(b.cards.c03,false),'y'),[[2,3],[3,3]]),'侧步左方拓展',coords(b.rangeCells(b.cards.c03,false),'y'));
  check(same(coords(b.rangeCells(b.cards.c03,true),'y'),[[2,1],[3,1]]),'侧步右方拓展，行不反转',coords(b.rangeCells(b.cards.c03,true),'y'));
  check(same(coords(b.rangeCells(b.cards.c11,false),'r'),[[3,3]])&&same(coords(b.rangeCells(b.cards.c11,true),'r'),[[3,1]]),'非对称技能左右对照',{left:coords(b.rangeCells(b.cards.c11,false),'r'),right:coords(b.rangeCells(b.cards.c11,true),'r')});
  check(same(coords(b.rangeCells(b.cards.u01,false),'both'),[[2,3]])&&same(coords(b.rangeCells(b.cards.u01,true),'both'),[[2,1]]),'过载复合格保留双状态',{left:coords(b.rangeCells(b.cards.u01,false),'both'),right:coords(b.rangeCells(b.cards.u01,true),'both')});
  [0,1,0,1].forEach(function(side){b.setSide(side);b.selectCard(0);var grid=document.querySelector('.hand-card .art-grid');var visible=Array.from(grid.querySelectorAll('.is-y')).map(function(c){return[+c.dataset.row,+c.dataset.col];});check(same(visible,side===0?[[2,3],[3,3]]:[[2,1],[3,1]]),'手牌自动朝向且重复切换不累计 '+side,visible);});
  b.setSide(0);b.selectCard(0);var left=b.previewAt(2);check(same(left.expanded,[3,8]),'左方落点实际拓展坐标',left.expanded);
  b.setSide(1);b.selectCard(0);var right=b.previewAt(8);check(same(right.expanded,[7,12]),'右方落点实际拓展坐标',right.expanded);
  var field=document.querySelector('[data-ti="12"] .field-card');check(field.classList.contains('owner-1')&&field.querySelector('.is-y').dataset.col==='1','地盘易主不改变牌主朝向');
  b.setSide(0);b.selectCard(3);var summon=b.previewAt(11);check(same(summon.expanded,[12])&&same(summon.affected,[6,10,12]),'过载预演拓展技能坐标同方向',{expanded:summon.expanded,affected:summon.affected});
  check(JSON.stringify(b.getState().board)===original,'全部预览不修改固定盘面');
  check(document.querySelectorAll('.hand .art-cell').length===125,'五张手牌125格');
  check(!Array.from(document.querySelectorAll('.card-art img,.card-name')).some(function(el){return getComputedStyle(el).transform.includes('-1');}),'插画与文字保持正向');
  b.reset();b.setSide(0);b.renderSamples();
  check(document.querySelectorAll('.sample-wrap').length===8,'四种范围左右并排');
  var origin=document.querySelector('.sample-wrap .is-self').getBoundingClientRect();
  check(document.querySelector('[data-ti="7"] .field-card .art-grid').childElementCount===25,'场上卡面保留25格');
  window.MirrorValidation={date:'2026-12-05',passed:true,results:results};return window.MirrorValidation;
})();
