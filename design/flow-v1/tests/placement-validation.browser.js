(async function(){
  var b=BattlePreview,results=[];function check(ok,name,detail){results.push({ok:!!ok,name,detail});if(!ok)throw Error(name+JSON.stringify(detail));}
  function wait(){return new Promise(r=>setTimeout(r,380));}
  function overlap(a,c){return a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top;}
  b.reset();b.setSide(0);var original=JSON.stringify(b.getState().board);
  for(var h=0;h<5;h++){
    b.selectCard(h);await wait();var s=b.getState(),first=s.board.findIndex((t,i)=>b.isLegal(s.board,b.cards[s.hand[h]],i,s.activeSide));
    check(s.pickedTile===first,'选牌自动选择首个合法格 '+h);
    check(JSON.stringify(s.board)===original,'选牌不改盘面 '+h);
    check(document.querySelectorAll('.placement-ghost:not([hidden])').length===1,'只有一张盘上悬浮牌 '+h);
    var pane=document.querySelector('.hand-card.is-selected').getBoundingClientRect(),board=document.getElementById('board-plane').getBoundingClientRect();
    check(!overlap(pane,board),'放大检视不挡棋盘 '+h,{pane:pane.toJSON(),board:board.toJSON()});
    var ghost=document.querySelector('.placement-ghost').getBoundingClientRect(),tile=document.querySelector('[data-ti="'+s.pickedTile+'"]').getBoundingClientRect();
    check(Math.abs(ghost.width/tile.width-1)<.04&&Math.abs(ghost.height/tile.height-1)<.04,'悬浮小牌与格子同尺寸 '+h);
    check(document.querySelector('.placement-ghost').closest('#board-plane')!==null,'悬浮小牌继承棋盘透视 '+h);
    var button=document.querySelector('.hand-card.is-selected');
    check(Math.abs(pane.width/button.offsetWidth-1.12)<.025,'选中只小幅放大12% '+h,pane.width);
  }
  b.selectCard(1);b.previewAt(6);await wait();
  check(b.getState().preview.changed[1]===2&&b.getState().preview.changed[7]===2,'供能预览两张牌+2');
  check(document.querySelector('[data-ti="1"] .card-value').textContent.trim()==='4'&&document.querySelector('[data-ti="7"] .card-value').textContent.trim()==='7','牌底威力同步4和7');
  check(document.querySelector('[data-effect-tile="1"]').textContent==='+2'&&document.querySelector('[data-effect-tile="7"]').textContent==='+2','受影响牌上方浮动+2');
  check(getComputedStyle(document.querySelector('.effect-floater')).textShadow!=='none','效果字有发光');
  check(document.querySelector('[data-score-row="0"].projected-score.side-0').firstChild.textContent==='4'&&document.querySelector('[data-score-row="1"].projected-score.side-0').firstChild.textContent==='7','两侧行总分同步');
  b.previewAt(0);await wait();
  check(!document.querySelector('[data-effect-tile="7"]'),'移动到新格不累积旧浮字');
  check(document.querySelector('[data-ti="7"] .card-value').textContent.trim()==='5','移走后旧目标恢复5');
  check(JSON.stringify(b.getState().board)===original,'所有效果预览仍不改盘面');
  b.clearSelection();await wait();check(document.querySelectorAll('.effect-floater').length===0&&document.getElementById('hand-inspection-info').hidden,'取消收起检视和效果');
  b.selectCard(0);var slot=document.querySelector('[data-ti="6"]');slot.click();check(b.getState().pickedTile===6&&b.getState().board[6].card===null,'首次点击其他合法格仅预览');
  check(slot===document.querySelector('[data-ti="6"]'),'预览保留格子节点供拖拽与焦点');
  slot.click();check(b.getState().board[6].card.cid==='c03'&&b.getState().hand.length===4,'再次点击当前格才落牌并消耗1手牌');
  slot.click();check(b.getState().hand.length===4,'重复点击不重复提交');
  b.clearSelection();check(b.getState().board[6].card.cid==='c03','取消不撤回已落牌');
  b.reset();check(JSON.stringify(b.getState().board)===original&&b.getState().hand.length===5,'重置恢复初盘5张牌');
  b.selectCard(1);b.previewAt(6);var expected=JSON.stringify(b.getState().preview.board);b.commitAt(6);await wait();
  check(JSON.stringify(b.getState().board)===expected,'正式落牌与预览结果一致');
  check(b.getState().board[1].card.power===4&&b.getState().board[7].card.power===7,'确认供能后数值保留');
  b.reset();b.setSide(1);b.selectCard(3);await wait();check(b.getState().pickedTile===null&&document.querySelectorAll('.placement-ghost:not([hidden])').length===0,'没有合法格不造假悬浮落点');
  b.setSide(0);b.selectCard(3);b.previewAt(11);await wait();
  check(document.querySelector('[data-effect-tile="12"]').textContent==='-2','过载减益浮字');
  check(document.querySelector('[data-ti="12"] .card-value').textContent.trim()==='0','归零的牌预览威力0');
  check(document.documentElement.scrollWidth<=innerWidth+1,'无横向溢出');
  b.reset();b.selectCard(1);b.previewAt(6);await wait();
  return {date:'2026-12-05',passed:true,viewport:[innerWidth,innerHeight],results};
})();
