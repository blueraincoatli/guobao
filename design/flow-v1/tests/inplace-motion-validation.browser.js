(async function(){
  'use strict';
  var b=BattlePreview,results=[];
  function check(ok,name,detail){results.push({ok:!!ok,name:name,detail:detail});if(!ok)throw Error(name+' '+JSON.stringify(detail));}
  function wait(ms){return new Promise(function(r){setTimeout(r,ms);});}
  function rect(e){return e.getBoundingClientRect();}
  function intersects(a,c){return a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top;}
  function point(){var m=new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.placement-ghost')).transform);return {x:m.m41,y:m.m42};}
  b.reset();b.setSide(0);await wait(400);
  var nodes=Array.from(document.querySelectorAll('.hand-card')),ghost=document.querySelector('.placement-ghost');
  var before=rect(document.querySelector('#board-plane')).toJSON(),height=document.querySelector('.game').offsetHeight,scroll=scrollY;
  var baseWidth=rect(nodes[1]).width,baseBoard=JSON.stringify(b.getState().board);
  b.selectCard(1);await wait(100);var mid=rect(nodes[1]).width;await wait(300);var expanded=rect(nodes[1]);
  var reduced=matchMedia('(prefers-reduced-motion:reduce)').matches||new URLSearchParams(location.search).get('motion')==='reduce';
  check(reduced||mid>baseWidth+.3&&mid<expanded.width-.3,'手牌小幅缩放存在中间帧',{base:baseWidth,mid:mid,end:expanded.width,reduced:reduced});
  for(var h=0;h<5;h++){
    b.selectCard(h);await wait(380);
    var selected=document.querySelector('.hand-card.is-selected'),r=rect(selected),board=rect(document.querySelector('#board-plane'));
    check(selected===nodes[h],'选牌保留原手牌节点 '+h);
    check(!intersects(r,board),'原位大牌避开整个棋盘 '+h);
    check(!intersects(r,rect(document.querySelector('#fighter-right')))&&!intersects(r,rect(document.querySelector('#fighter-left'))),'原位大牌避开两侧人物 '+h);
    check(r.left>=0&&r.right<=innerWidth+1,'边缘手牌展开留在屏幕内 '+h,r.toJSON());
    check(Math.abs(r.width/r.height-5/7)<.005,'大牌保持5比7 '+h);
    check(Math.abs(board.top-before.top)<.1&&Math.abs(board.bottom-before.bottom)<.1,'选牌与切牌不移动棋盘 '+h);
    check(document.querySelector('.game').offsetHeight===height&&scrollY===scroll,'选牌不改变页面高度或自动滚屏 '+h);
    if(innerWidth<=520){
      nodes.forEach(function(e,i){if(i!==h)check(!intersects(rect(e),r),'窄屏其他手牌可见 '+h+'/'+i);});
    }
  }
  b.selectCard(0);await wait(380);var start=point();
  b.previewAt(6);await wait(80);var halfway=point();
  check(document.querySelector('.placement-ghost')===ghost,'换格保留同一个悬浮牌节点');
  if(!reduced)check(halfway.y>start.y+2&&halfway.y<parseFloat(ghost.style.transform.split(',')[1])-2,'换格有连续中间位置',{start:start,mid:halfway,target:ghost.style.transform});
  var retargetStart=point();b.previewAt(2);var immediate=point();
  check(reduced||Math.hypot(immediate.x-retargetStart.x,immediate.y-retargetStart.y)<2,'中途改目标从当前画面位置接续');
  await wait(360);var target=point();
  check(Math.abs(target.y-start.y)<1&&target.x>start.x,'连续改目标到最新格子，不排队走旧路径',{start:start,end:target});
  var tile=rect(document.querySelector('[data-ti="2"]')),floating=rect(ghost.querySelector('.card-face'));
  check(Math.abs(floating.width/tile.width-1)<.04&&Math.abs(floating.height/tile.height-1)<.04,'抬起后仍与目标格同尺寸同透视');
  check(tile.top-floating.top>10,'悬浮牌与地面有清晰离地间距',{lift:tile.top-floating.top});
  check(getComputedStyle(ghost,'::before').filter!=='none','独立地面软投影');
  check(JSON.stringify(b.getState().board)===baseBoard&&b.getState().hand.length===5,'连续运动仅预览，不提交');
  b.clearSelection();await wait(380);
  check(ghost.hidden&&nodes.every(function(e){return !e.classList.contains('is-selected');}),'取消隐藏悬浮牌并还原原手牌');
  check(Math.abs(rect(document.querySelector('#board-plane')).top-before.top)<.1,'取消后棋盘原位');
  check(document.documentElement.scrollWidth<=innerWidth+1,'无横向溢出');
  return {date:'2026-12-05',passed:true,viewport:[innerWidth,innerHeight],reduced:reduced,results:results};
})();
