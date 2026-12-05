(async function(){
  'use strict';
  var b=BattlePreview,ui=CardUI,results=[];
  function check(ok,name,detail){results.push({ok:!!ok,name:name,detail:detail});if(!ok)throw Error(name+': '+JSON.stringify(detail));}
  function wait(){return new Promise(function(r){setTimeout(r,400);});}
  function rect(e){return e.getBoundingClientRect();}
  function overlap(a,c){return a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top;}
  b.reset();b.setSide(0);await document.fonts.ready;
  check(Array.from(document.fonts).some(function(f){return f.family.includes('Fusion Pixel SC')&&f.status==='loaded';}),'本地中文像素字体已实际加载');
  var original=JSON.stringify(b.getState().board),height=document.querySelector('.game').offsetHeight;
  for(var h=0;h<5;h++){
    b.selectCard(h);await wait();
    var card=rect(document.querySelector('.hand-card.is-selected')),note=rect(document.querySelector('#hand-inspection-info')),board=rect(document.querySelector('#board-plane'));
    var underbar=rect(document.querySelector('.board-underbar'));
    check(note.top>=underbar.bottom-1&&note.bottom<=card.top-5,'短能力/取消位于棋盘与所选手牌之间 '+h,{note:note.toJSON(),card:card.toJSON()});
    check(!overlap(note,board)&&!overlap(note,card),'标注不遮棋盘或手牌 '+h);
    check(note.left>=0&&note.right<=innerWidth+1,'标注留在视口内 '+h);
    check(getComputedStyle(document.querySelector('.inspection-leader')).pointerEvents==='none','引线不拦截操作 '+h);
    var dot=document.querySelector('.inspection-leader circle').getBoundingClientRect();
    check(Math.abs(dot.left+dot.width/2-(card.left+card.width/2))<1&&Math.abs(dot.top+dot.height/2-(card.top-6))<1,'引线指向当前放大牌 '+h);
    var sizes=Array.from(document.querySelectorAll('#hand .card-name'),function(e){return getComputedStyle(e).fontSize;});
    check(new Set(sizes).size===1,'同尺寸手牌牌名统一字号，不因字数变化 '+h,sizes);
    check(document.querySelector('.game').offsetHeight===height&&JSON.stringify(b.getState().board)===original,'标注与选牌不改布局高度或盘面 '+h);
  }
  b.selectCard(3);await wait();
  check(document.querySelector('[data-ti="11"] .slot-hardware').querySelectorAll('.interface-socket').length===3,'三级待放目标保留3个地面插座');
  check(document.querySelector('.hand-card.is-selected').querySelectorAll('.card-interface-port').length===3,'三级手牌有3个同形接头');
  var fieldSocket=document.querySelector('#board .interface-socket'),handSocket=document.querySelector('#hand .interface-socket');
  check(fieldSocket.dataset.interfaceStandard===handSocket.dataset.interfaceStandard,'手牌与棋盘使用同一接口标准');
  function mark(e){return e.innerHTML.replace(/\s+/g,' ');}
  check(mark(fieldSocket)===mark(handSocket),'接头与插座共用完全相同的正面几何');
  check(fieldSocket.querySelectorAll('.socket-contacts circle').length===3&&!!fieldSocket.querySelector('.socket-notch'),'共同的三角金触点与定位缺口');
  check(getComputedStyle(fieldSocket).getPropertyValue('--socket-light')===getComputedStyle(handSocket).getPropertyValue('--socket-light'),'双方接口共用青绿灯色');
  check(getComputedStyle(document.querySelector('[data-ti="11"] .socket-ring')).filter!=='none'&&getComputedStyle(document.querySelector('.hand-card.is-selected .socket-ring')).filter!=='none','选中接头和可用插座同时提亮');
  b.clearSelection();await wait();
  check(getComputedStyle(document.querySelector('.inspection-leader')).display==='none'&&document.querySelector('#hand-inspection-info').hidden,'取消收起能力与引线');
  var host=document.createElement('div');host.style.cssText='position:fixed;top:-10000px;left:0;width:230px;pointer-events:none';document.body.appendChild(host);
  try{
    for(var width of [45,110,204]){
      var fontSizes=[];
      FlowData.cards.forEach(function(c){
        host.innerHTML=b.cardFace(b.cards[c.id],false);
        var face=host.firstElementChild;face.style.width=width+'px';face.style.height=width*1.4+'px';
        var label=face.querySelector('.card-name'),range=document.createRange();range.selectNodeContents(label);
        var text=range.getBoundingClientRect(),box=rect(label);fontSizes.push(getComputedStyle(label).fontSize);
        check(text.width<=box.width+1&&box.height<=parseFloat(getComputedStyle(label).lineHeight)+1,'完整牌名不换行/溢出 '+width+'px '+c.id,{name:c.name,width:text.width,available:box.width});
        check(face.querySelectorAll('.card-interface-port').length===c.rank,'接头数量等于真实等级 '+c.id+' / '+width);
      });
      check(new Set(fontSizes).size===1,'全部41卡在相同尺寸下字号一致 '+width,fontSizes[0]);
    }
  }finally{host.remove();}
  b.setSide(1);b.selectCard(3);await wait();
  var errorNote=rect(document.querySelector('#hand-inspection-info')),errorCard=rect(document.querySelector('.hand-card.is-selected'));
  check(errorNote.bottom<=errorCard.top-5&&document.querySelector('.inspector-status').textContent==='无可用落点','无合法落点时错误与能力仍在空隙内');
  check(document.documentElement.scrollWidth<=innerWidth+1,'无横向溢出');
  b.setSide(0);b.reset();b.selectCard(1);b.previewAt(6);await wait();
  return {date:'2026-12-05',passed:true,viewport:[innerWidth,innerHeight],results:results};
})();
