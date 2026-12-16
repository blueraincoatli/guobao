/* 技能色彩只改变显示：预览保持可逆，确认后的红色残影不参与棋盘或计分。 */
(function () {
  'use strict';
  var board = document.getElementById('board');
  var api = window.BattlePreview;
  if (!board || !api) return;

  var lastPreview = null, active = null, timer = 0, epoch = 0;
  var kinds = ['shield', 'destroy', 'loss', 'gain', 'expand', 'range'];

  function fingerprint(value) { return JSON.stringify(value); }
  function slot(index) { return board.querySelector('[data-ti="' + index + '"]'); }
  function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      new URLSearchParams(location.search).get('motion') === 'reduce';
  }
  function semanticMap(view) {
    var map = {};
    if (!view) return map;
    (view.affected || []).forEach(function (i) { map[i] = 'range'; });
    (view.blocked || []).forEach(function (hit) { map[hit.ti] = 'shield'; });
    (view.expanded || []).forEach(function (i) { map[i] = 'expand'; });
    Object.keys(view.changed || {}).forEach(function (i) {
      if (view.changed[i] > 0) map[i] = 'gain';
      else if (view.changed[i] < 0) map[i] = 'loss';
    });
    (view.removed || []).forEach(function (i) { map[i] = 'destroy'; });
    (view.removedInterfaces || []).forEach(function(i){map[i]='destroy';});
    return map;
  }
  function changeLabel(view,index){
    var amount=(view.changed||{})[index],changes=(view.powerChanges||[]).filter(function(change){return change.ti===Number(index);});
    var kinds=changes.map(function(change){return change.kind;}).filter(function(kind,i,list){return list.indexOf(kind)===i;});
    var label=kinds.length>1?'合计 ':kinds[0]==='grow'?'成长 ':kinds[0]==='deathGrow'?'回收 ':'';
    return label+(amount>0?'+':'')+amount;
  }
  function resetMarks() {
    board.querySelectorAll('[data-effect]').forEach(function (tile) {
      kinds.forEach(function (kind) { tile.classList.remove('effect-' + kind); });
      tile.classList.remove('effect-commit');
      tile.removeAttribute('data-effect');
      tile.removeAttribute('data-effect-phase');
    });
    board.querySelectorAll('.effect-cell-overlay').forEach(function (node) { node.remove(); });
    board.querySelectorAll('.effect-impact-number').forEach(function(node){node.remove();});
    document.querySelectorAll('.effect-transfer-layer').forEach(function(node){node.remove();});
  }
  function paint(map, phase) {
    resetMarks();
    Object.keys(map).forEach(function (index) {
      var tile = slot(index);
      if (!tile) return;
      tile.dataset.effect = map[index];
      tile.dataset.effectPhase = phase;
      tile.classList.add('effect-' + map[index]);
      if (phase === 'commit') tile.classList.add('effect-commit');
      var overlay = document.createElement('span');
      overlay.className = 'effect-cell-overlay';
      if(map[index]==='shield'){
        overlay.textContent='屏蔽生效';
        overlay.setAttribute('role','status');
      }else overlay.setAttribute('aria-hidden', 'true');
      tile.appendChild(overlay);
    });
  }
  function clearTransient() {
    epoch++;
    if (timer) { clearTimeout(timer); timer = 0; }
    active = null;
    board.querySelectorAll('.effect-departure-layer').forEach(function (node) { node.remove(); });
  }
  function rememberPreview(s) {
    if (!s.preview || s.selected === null || s.pickedTile === null) return;
    var remnants = {};
    (s.preview.removed || []).forEach(function (index) {
      var tile = slot(index), face = tile && tile.querySelector('.field-card');
      if (!face) return;
      var copy = face.cloneNode(true), original = s.board[index] && s.board[index].card;
      copy.classList.add('effect-departure-card');
      if (original && copy.querySelector('.card-value')) {
        copy.querySelector('.card-value').textContent = original.power;
        copy.querySelector('.card-value').setAttribute('aria-label', '威力' + original.power);
      }
      remnants[index] = copy;
    });
    lastPreview = {
      index: s.pickedTile, side: s.activeSide, handLength: s.hand.length,
      target: fingerprint(s.preview.board), map: semanticMap(s.preview), remnants: remnants
    };
  }
  function render(s) {
    s = s || api.getState();
    clearTransient();
    rememberPreview(s);
    paint(semanticMap(s.preview), 'preview');
  }
  function position(s) {
    s = s || api.getState();
    if (active) {
      if (fingerprint(s.board) === active.target && s.selected === null) return;
      clearTransient();
    }
    rememberPreview(s);
    paint(semanticMap(s.preview), 'preview');
  }
  function clear() {
    clearTransient();
    resetMarks();
    lastPreview = null;
  }
  function playMotion(motion){
    if(!motion||!motion.preview||!motion.after||fingerprint(api.getState().board)!==fingerprint(motion.after.board))return false;
    clearTransient();var token=epoch;active={target:fingerprint(motion.after.board),token:token};
    paint(semanticMap(motion.preview),'commit');
    var frame=document.querySelector('.board-frame'),rect=frame.getBoundingClientRect(),source=slot(motion.placement.ti),origin=source&&source.getBoundingClientRect();
    var svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('effect-transfer-layer');svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);frame.appendChild(svg);
    Object.keys(motion.preview.changed||{}).forEach(function(index){
      var amount=motion.preview.changed[index],tile=slot(index);if(!amount||!tile)return;
      var label=document.createElement('span');label.className='effect-impact-number';label.textContent=(motion.preview.removed||[]).indexOf(Number(index))>=0?'击破':changeLabel(motion.preview,index);tile.appendChild(label);
      if(!origin||Number(index)===motion.placement.ti)return;
      var target=tile.getBoundingClientRect(),path=document.createElementNS(svg.namespaceURI,'path');
      var x1=origin.left+origin.width/2-rect.left,y1=origin.top+origin.height/2-rect.top,x2=target.left+target.width/2-rect.left,y2=target.top+target.height/2-rect.top;
      path.setAttribute('d','M '+x1+' '+y1+' Q '+((x1+x2)/2)+' '+(Math.min(y1,y2)-30)+' '+x2+' '+y2);path.setAttribute('class',amount>0?'is-gain':'is-loss');svg.appendChild(path);
    });
    if(motion.placement.ability&&['youzhun','lishan'].indexOf(motion.placement.ability)>=0&&source){var interfaceLabel=document.createElement('span');interfaceLabel.className='effect-impact-number';interfaceLabel.textContent=motion.placement.ability==='youzhun'?'接通':'拆除';source.appendChild(interfaceLabel);}
    if(motion.placement.reconnect&&source){var reconnectLabel=document.createElement('span');reconnectLabel.className='effect-impact-number';reconnectLabel.textContent='接入';source.appendChild(reconnectLabel);}
    (motion.preview.removed||[]).forEach(function(index){
      var before=motion.before.board[index],tile=slot(index);if(!tile||!before.card||api.getState().board[index].card)return;
      var card=before.card,meta=api.cards[card.cid],layer=document.createElement('span');
      layer.className='effect-departure-layer';layer.setAttribute('aria-hidden','true');
      layer.innerHTML='<span class="field-card owner-'+card.owner+'"><img src="'+meta.art+'" alt="">'+api.rangeGrid(meta,card.owner===1)+window.CardUI.footer(Object.assign({},meta,{power:card.power}))+'</span>';
      tile.appendChild(layer);
    });
    timer=setTimeout(function(){if(!active||active.token!==token||epoch!==token)return;timer=0;clearTransient();resetMarks();},reducedMotion()?350:1200);
    return true;
  }
  document.addEventListener('guobao-placement-committed', function (event) {
    var s = api.getState(), cached = lastPreview, detail = event.detail || {};
    if (!cached || cached.index !== detail.index || cached.side !== detail.side ||
        cached.handLength !== s.hand.length + 1 || cached.target !== fingerprint(s.board)) return;
    clearTransient();
    var token = epoch;
    active = { target: cached.target, token: token };
    paint(cached.map, 'commit');
    Object.keys(cached.remnants).forEach(function (index) {
      var tile = slot(index);
      if (!tile || s.board[index].card) return;
      var layer = document.createElement('span');
      layer.className = 'effect-departure-layer';
      layer.setAttribute('aria-hidden', 'true');
      layer.dataset.effectToken = String(token);
      layer.appendChild(cached.remnants[index]);
      tile.appendChild(layer);
    });
    lastPreview = null;
    timer = setTimeout(function () {
      if (!active || active.token !== token || epoch !== token) return;
      timer = 0;
      clearTransient();
      resetMarks();
    }, reducedMotion() ? 160 : 360);
  });
  window.addEventListener('pagehide', clear);
  document.addEventListener('visibilitychange', function () { if (document.hidden) clear(); });
  window.BattleEffects = { render: render, position: position, clear: clear, semanticMap: semanticMap,changeLabel:changeLabel,playMotion:playMotion };
  render();
}());
