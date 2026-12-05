(async function(){
  'use strict';
  var b=BattlePreview,results=[];
  function check(ok,name,detail){results.push({ok:!!ok,name:name,detail:detail});if(!ok)throw Error(name+': '+JSON.stringify(detail));}
  function wait(ms){return new Promise(function(r){setTimeout(r,ms||420);});}
  function rect(e){return e.getBoundingClientRect();}
  function overlap(a,c){return a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top;}
  b.reset();b.setSide(0);await document.fonts.ready;await wait();
  var buttons=Array.from(document.querySelectorAll('.hand-card')),offsets=buttons.map(function(e){return e.offsetLeft;}),board=rect(document.querySelector('#board-plane')).toJSON(),height=document.querySelector('.game').offsetHeight;
  var normalTop=Math.min.apply(null,buttons.map(function(e){return rect(e).top;}));
  check(normalTop-board.bottom<120,'未选牌时棋盘与手牌之间不留大块空白',{gap:normalTop-board.bottom});
  check(rect(document.querySelector('#fighter-left')).top>75,'人物已下移，顶部留空间');
  var geometry=b.getSceneGeometry();
  check(innerWidth>850?Math.abs(geometry.ground.depthRatio-.31)<.001:geometry.ground.depthOffset===0,'桌面人物进入31%前景深度，手机不盖棋盘');
  check(Math.abs(geometry.ground.usedY-geometry.panel.shadowCenterY-geometry.ground.depthOffset)<.02,'人物落脚线与面板地影分离');
  [0,1].forEach(function(side){var front=Math.max.apply(null,geometry.feet.filter(function(f){return f.side===side;}).map(function(f){return f.y+geometry.arena.top;}));check(Math.abs(front-geometry.ground.usedY)<.05,'下移后鞋底仍贴合人物地面 '+side);});
  for(var h=0;h<5;h++){
    b.selectCard(h);await wait();
    var card=rect(buttons[h]),note=rect(document.querySelector('#hand-inspection-info')),panel=document.querySelector('#hand-inspection-info');
    check(buttons.every(function(e,i){return Math.abs(e.offsetLeft-offsets[i])<.1;}),'能力文字不占位、不推开手牌 '+h);
    check(Math.abs(card.width/buttons[h].offsetWidth-1.12)<.025,'选中只放大12% '+h);
    check(note.bottom<=card.top-6,'能力位于手牌上侧 '+h);
    check(panel.dataset.side===(h>=3?'left':'right'),'前三张右上方，右两张左上方 '+h);
    if(innerWidth>850)check(h>=3?note.right<=card.left-10:note.left>=card.right+10,'桌面严格左右上侧，不在牌正上方 '+h);
    check(!overlap(note,board)&&buttons.every(function(e){return !overlap(note,rect(e));}),'文字不挡棋盘或任何手牌 '+h);
    check(note.left>=0&&note.right<=innerWidth+1,'窄屏文案限制在视口内 '+h);
    check(getComputedStyle(panel).whiteSpace==='nowrap'&&getComputedStyle(document.querySelector('.inspection-copy')).whiteSpace==='nowrap','能力始终单行 '+h);
    check(Math.abs(rect(document.querySelector('#board-plane')).top-board.top)<.1&&document.querySelector('.game').offsetHeight===height,'选牌不顶动场景 '+h);
  }
  check(!document.querySelector('.hand-scroll,.hand-layout,.inspection-leader'),'没有插入文字空位、横滑手牌或顶置引线');
  b.reset();b.selectCard(0);await wait();
  var warm=getComputedStyle(document.querySelector('#hand .card-art')).backgroundImage;
  check(warm.includes('130, 69, 30'),'左方屏幕为琥珀暖色',warm);
  var leftRing=getComputedStyle(document.querySelector('[data-ti="0"] .socket-ring')).stroke,rightRing=getComputedStyle(document.querySelector('[data-ti="14"] .socket-ring')).stroke;
  check(leftRing!==rightRing,'双方阵地插座灯色明显区分',{left:leftRing,right:rightRing});
  var enemyOnFriendly=document.querySelector('[data-ti="12"]');
  check(enemyOnFriendly.classList.contains('ground-0')&&enemyOnFriendly.querySelector('.field-card').classList.contains('owner-1'),'地盘易主后牌主与牌色独立');
  var enemyInk=getComputedStyle(enemyOnFriendly.querySelector('.field-card')).getPropertyValue('--team-line').trim();
  check(enemyInk==='#53d4ff','我方地盘上的敌牌保持冷蓝色',enemyInk);
  b.setSide(1);b.selectCard(0);await wait();
  var cool=getComputedStyle(document.querySelector('#hand .card-art')).backgroundImage;
  check(cool!==warm&&cool.includes('21, 88, 121'),'右方手牌显示屏自动改为冷蓝',cool);
  check(document.querySelector('#placement-ghost').dataset.side==='1','悬浮牌自动按出牌方染色');
  b.setSide(0);b.reset();b.selectCard(3);b.previewAt(11);await wait();
  var original=JSON.stringify(b.getState().board);
  check(document.querySelector('[data-ti="10"]').dataset.effect==='loss','实际减分格子为紫色语义');
  check(getComputedStyle(document.querySelector('[data-ti="10"]')).getPropertyValue('--effect-tone').trim()==='#cb8cff','减分使用紫色辉光');
  check(document.querySelector('[data-ti="12"]').dataset.effect==='destroy','归零摧毁优先用红色');
  check(getComputedStyle(document.querySelector('[data-ti="12"]')).getPropertyValue('--effect-tone').trim()==='#ff736d','摧毁使用红色');
  check(document.querySelector('[data-ti="6"]').dataset.effect==='range','空技能范围只作虚线，不伪造减分');
  b.clearSelection();await wait(30);
  check(!document.querySelector('#board [data-effect],.effect-cell-overlay'),'取消恢复常态阵营颜色');
  check(JSON.stringify(b.getState().board)===original,'颜色预演不改真实盘面');
  b.selectCard(1);b.previewAt(6);await wait(30);
  check(document.querySelector('[data-ti="1"]').dataset.effect==='gain','真实增益用绿色');
  b.reset();b.selectCard(3);b.previewAt(11);await wait(30);
  b.commitAt(11);
  check(b.getState().board[12].card===null&&document.querySelector('[data-ti="12"] .effect-departure-layer'),'提交先保留红色离场残影，真盘清空');
  BattlePlacement.position();
  check(!!document.querySelector('.effect-departure-layer'),'投影回调不提前移除红色离场');
  await wait(410);
  check(!document.querySelector('.effect-departure-layer,#board [data-effect]'),'红色离场结束后清空显示');
  b.reset();b.selectCard(3);b.previewAt(11);b.commitAt(11);b.reset();b.selectCard(1);b.previewAt(6);await wait(410);
  check(b.getState().hand.length===5&&document.querySelector('[data-ti="1"]').dataset.effect==='gain'&&!document.querySelector('.effect-departure-layer'),'重置中断残影，旧计时器不污染新预览');
  check(document.documentElement.scrollWidth<=innerWidth+1,'无横向溢出');
  return {date:'2026-12-05',passed:true,viewport:[innerWidth,innerHeight],results:results};
})();
