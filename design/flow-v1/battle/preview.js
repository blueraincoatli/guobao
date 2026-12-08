/* 共享场景渲染器：真实规则由GuobaoEngine持有，demo=1保留美术样稿。 */
(function () {
  'use strict';

  var CARDS = {
    c03: { id: 'c03', name: '侧步', original: '星云蟹', type: 'unit', rank: 1, power: 1,
      art: '../assets/card-step.png', Y: [[0, 1], [1, 1]], R: [],
      effect: '1级，威力1。向前、前下方各拓展一格。', shortEffect: '1级，威力1。向前、前下方各拓展一格。' },
    s01: { id: 's01', name: '共振', original: '星潮涨落', type: 'spell', rank: 0, power: 0,
      art: '../assets/card-boost.png', Y: [], R: [[-1, 0], [0, 1], [1, 0]],
      effect: '上、下、前方三格友军威力 +1。不占格，不延伸接口。', shortEffect: '上、下、前方三格友军威力 +1。不占格。' },
    r01: { id: 'r01', name: '换骨', original: '星屑转生', type: 'replace', rank: 0, power: 4,
      art: '../assets/card-replace.png', Y: [[0, 1]], R: [],
      effect: '摧毁一张友军，在原格部署4点威力；向前布线，无视等级。', shortEffect: '摧毁一张友军，原格部署4点威力；向前布线。无视等级。' },
    u01: { id: 'u01', name: '过载', original: '星冕降临', type: 'summon', rank: 3, power: 5,
      art: '../assets/card-overdrive.png', Y: [[0, 1]], R: [[-1, 0], [0, -1], [0, 1], [1, 0]],
      effect: '3级，威力5。相邻四格所有卡牌 -2；归零摧毁，圣盾免疫。每副限1张。', shortEffect: '3级，威力5。相邻四格所有卡牌 -2，归零摧毁。圣盾免疫，每副限1张。' }
  };
  var FIGHTERS = [
    { id: 'linjin', name: '林烬', art: '../assets/fighter-player.png', facing: 1 },
    { id: 'baici', name: '白瓷', art: '../assets/fighter-baici.png', facing: -1 },
    { id: 'youzhun', name: '游隼', art: '../assets/fighter-male-agile.png', facing: 1 },
    { id: 'lishan', name: '砾山', art: '../assets/fighter-male-heavy.png', facing: -1 }
  ];
  var FIGHTER_FEET = {
    linjin: [{ x: .1416, y: .9616, span: .0898 }, { x: .8486, y: .9967, span: .1104 }],
    baici: [{ x: .2666, y: .9792, span: .0986 }, { x: .7676, y: .9277, span: .1035 }],
    youzhun: [{ x: .1943, y: .9824, span: .1045 }, { x: .8184, y: .9915, span: .1133 }],
    lishan: [{ x: .2178, y: .987, span: .1104 }, { x: .7534, y: .9837, span: .1133 }]
  };
  var FIELD_CARDS = {
    c01: { name: '直拳', art: '../assets/card-step.png' },
    c04: { name: '重击', art: '../assets/card-boost.png' },
    c08: { name: '铁卫', art: '../assets/card-overdrive.png' },
    c14: { name: '回身', art: '../assets/card-replace.png' }
  };
  var HAND = ['c03', 's01', 'r01', 'u01', 'c03'];
  var TYPE_NAMES = { unit: '配件', spell: '协议', replace: '换装', summon: '禁装' };
  var BACKGROUNDS = {
    alley: { name: '后巷', art: '../assets/background-alley.png', sourceWidth: 1672, sourceHeight: 941,
      horizon: { x: .51, y: .60 }, ground: { x: .5, y: .705 } },
    abstract: { name: '工业光场', art: '../assets/background-abstract.png', sourceWidth: 1672, sourceHeight: 941,
      horizon: { x: .52, y: .665 }, ground: { x: .5, y: .755 } }
  };
  var activeSide = 0;
  var selected = null, selectedWire='';
  var pickedTile = null;
  var windupVisible = true;
  var sampleMirror = false;
  var selectedFighters = ['linjin', 'baici'];
  var selectedBackground = 'alley';
  var pickerSide = 0;
  var mounted = false;
  var projectionFrame = 0;
  var overlayFrame = 0;
  var sceneGeometry = null;
  var liveView = null, liveController = null, windupPicking = false,abilityPicking=false,reconnectPicking=false;

  function canControl() { return !liveView || !!(liveController && liveController.control && liveController.control()); }
  function liveMarks() { return liveView ? ((currentView() || {}).windup || liveView.windup || [null,null]) : [null,null]; }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function fitFighter(width, height, feet, naturalWidth, naturalHeight) {
    naturalWidth = naturalWidth || 1024; naturalHeight = naturalHeight || 1536;
    var scale = Math.min(width / naturalWidth, height / naturalHeight);
    var fittedWidth = naturalWidth * scale, fittedHeight = naturalHeight * scale;
    var left = (width - fittedWidth) / 2, top = height - fittedHeight;
    return { width: fittedWidth, height: fittedHeight, left: left, top: top, points: feet.map(function (foot) {
      return { x: left + foot.x * fittedWidth, y: top + foot.y * fittedHeight, span: foot.span * fittedWidth };
    }) };
  }
  /* 视觉地平线是对背景插画的人工标注；cover映射是精确计算，不等于恢复物理摄影机。 */
  function mapScene(width, height, profile, positionX, positionY) {
    positionX = typeof positionX === 'number' && isFinite(positionX) ? positionX : .5;
    positionY = typeof positionY === 'number' && isFinite(positionY) ? positionY : .58;
    var scale = Math.max(width / profile.sourceWidth, height / profile.sourceHeight);
    var drawnWidth = profile.sourceWidth * scale, drawnHeight = profile.sourceHeight * scale;
    var offsetX = (width - drawnWidth) * positionX, offsetY = (height - drawnHeight) * positionY;
    function point(normalized) { return { x: offsetX + normalized.x * drawnWidth, y: offsetY + normalized.y * drawnHeight }; }
    return { scale: scale, drawnWidth: drawnWidth, drawnHeight: drawnHeight, offsetX: offsetX, offsetY: offsetY,
      horizon: point(profile.horizon), ground: point(profile.ground) };
  }
  function castFootShadow(point, horizon, span) {
    var dx = horizon.x - point.x, dy = horizon.y - point.y;
    var distance = Math.sqrt(dx * dx + dy * dy), depth = Math.max(0, point.y - horizon.y);
    var ux = distance ? dx / distance : 0, uy = distance ? dy / distance : 0;
    var length = Math.min(distance * .20, Math.max(span * .8, Math.min(88, depth * .30 + span * .65)));
    var forward = Math.min(5, span * .14), nearWidth = span * 1.22;
    var farWidth = span * .48 * (1 - (distance ? length / distance : 0) * .45);
    var near = { x: point.x - ux * forward, y: point.y - uy * forward };
    var far = { x: point.x + ux * length, y: point.y + uy * length };
    return { near: near, far: far, nearWidth: nearWidth, farWidth: farWidth, length: length, depth: depth,
      polygon: [{ x: near.x - nearWidth / 2, y: near.y }, { x: near.x + nearWidth / 2, y: near.y },
        { x: far.x + farWidth / 2, y: far.y }, { x: far.x - farWidth / 2, y: far.y }] };
  }
  function makeBoard() {
    var board = [];
    for (var r = 0; r < 3; r++) for (var c = 0; c < 5; c++) {
      board.push({ r: r, c: c, owner: c === 0 ? 0 : c === 4 ? 1 : -1, pawns: c === 0 || c === 4 ? 1 : 0, card: null });
    }
    function ground(i, owner, pawns) { board[i].owner = owner; board[i].pawns = pawns; }
    function place(i, owner, id, power, rank) {
      ground(i, owner, rank);
      board[i].card = { cid: id, owner: owner, power: power, instance: 'opening-' + i };
    }
    place(1, 0, 'c01', 2, 1); place(7, 0, 'c08', 5, 2); place(10, 0, 'c04', 3, 1);
    place(4, 1, 'c14', 2, 1); place(9, 1, 'c08', 5, 2); place(12, 1, 'c01', 2, 1);
    ground(2, 0, 1); ground(6, 0, 1); ground(8, 1, 1); ground(11, 0, 3); ground(13, 1, 1);
    /* 固定美术情景：三级空格可示范召唤；下方敌牌脚下已被夺格。牌仍归原主。 */
    ground(12, 0, 2);
    return board;
  }
  var initialBoard = makeBoard();
  var fixedBoard = clone(initialBoard), fixedHand = HAND.slice();
  if (typeof window !== "undefined" && window.FlowData) window.FlowData.cards.forEach(function (c) { CARDS[c.id] = Object.assign({}, CARDS[c.id] || {}, c, { art: "../" + c.art, effect: window.CardCopy.text(c), shortEffect: window.CardCopy.text(c) }); });

  function isLegal(board, card, index, side) {
    side = side === 1 ? 1 : 0;
    var tile = board[index];
    if (!tile || !card) return false;
    if (card.type === 'spell') return tile.owner === side;
    if (card.type === 'replace') return !!tile.card && tile.card.owner === side;
    return tile.owner === side && !tile.card && tile.pawns >= card.rank;
  }
  function scores(board) {
    if(liveView && window.GuobaoEngine)return window.GuobaoEngine.scores(board);
    return [0, 1, 2].map(function (r) {
      var score = [0, 0];
      board.forEach(function (t) { if (t.r === r && t.card) score[t.card.owner] += t.card.power; });
      return score;
    });
  }
  function rangeIndices(index, offsets, mirror) {
    var r = Math.floor(index / 5), c = index % 5;
    return offsets.map(function (offset) { return [r + offset[0], c + offset[1] * mirror]; })
      .filter(function (coord) { return coord[0] >= 0 && coord[0] < 3 && coord[1] >= 0 && coord[1] < 5; })
      .map(function (coord) { return coord[0] * 5 + coord[1]; });
  }
  function previewRule(board, cid, index, side) {
    if(liveView && window.GuobaoEngine)return window.GuobaoEngine.previewView(Object.assign({},liveView,{board:board}),side,cid,index,selectedWire);
    side = side === 1 ? 1 : 0;
    var card = CARDS[cid];
    if (!isLegal(board, card, index, side)) return null;
    var next = clone(board), mirror = side === 0 ? 1 : -1, changed = {}, expanded = [], affected = [], removed = [];
    if (card.type !== 'spell') {
      next[index].card = { cid: card.id, owner: side, power: card.power, instance: 'preview-' + card.id };
      expanded = rangeIndices(index, card.Y, mirror).filter(function(i){return !next[i].card;});
      expanded.forEach(function (i) {
        var tile = next[i];
        if (tile.owner === side) tile.pawns = Math.min(3, tile.pawns + 1);
        else { if (tile.owner === -1) tile.pawns = 1; tile.owner = side; }
      });
    }
    if (card.type === 'spell' || card.type === 'summon') {
      affected = rangeIndices(index, card.R, mirror);
      affected.forEach(function (i) {
        var unit = next[i].card;
        if (!unit) return;
        if (card.id === 's01' && unit.owner === side) { unit.power += card.eff.amt; changed[i] = card.eff.amt; }
        if (card.id === 'u01' && unit.cid !== 'c26' && unit.cid !== 'c32') {
          unit.power -= 2; changed[i] = -2;
          if (unit.power <= 0) { removed.push(i); next[i].card = null; }
        }
      });
    }
    return { board: next, expanded: expanded, affected: affected, changed: changed, removed: removed, placement: card.type === 'spell' ? null : index };
  }
  function rangeCells(card, mirror) {
    var direction = mirror ? -1 : 1, cells = [];
    for (var row = 0; row < 5; row++) for (var col = 0; col < 5; col++) {
      var dr = row - 2, dc = col - 2;
      var y = card.Y.some(function (off) { return off[0] === dr && off[1] * direction === dc; });
      var effect = card.R.some(function (off) { return off[0] === dr && off[1] * direction === dc; });
      cells.push({ row: row, col: col, state: dr === 0 && dc === 0 ? 'self' : y && effect ? 'both' : y ? 'y' : effect ? 'r' : 'empty' });
    }
    return cells;
  }
  /* 每格使用同一插画的同位置裁片。镜像只改变规则偏移，不镜像插画。 */
  function rangeGrid(card, mirror) {
    return '<span class="art-grid" role="img" aria-label="' + card.original + '，五乘五接口与技能范围">' + rangeCells(card, mirror).map(function (cell) {
      return '<i class="art-cell is-' + cell.state + '" data-state="' + cell.state + '" data-row="' + cell.row + '" data-col="' + cell.col + '" style="--cell-x:' + (cell.col * 25) + '%;--cell-y:' + (cell.row * 25) + '%" aria-hidden="true">' + (cell.state === 'both' ? '<i class="cell-xray"></i>' : '') + '</i>';
    }).join('') + '</span>';
  }
  function cardFace(card, mirror) {
    return '<div class="card-face type-'+card.type+'" data-cid="'+card.id+'">'+
      '<div class="card-art" style="--art-image:url(\''+card.art+'\')"><img src="'+card.art+'" alt="" draggable="false">'+rangeGrid(card,!!mirror)+'</div>'+
      '<span class="card-model">'+(card.model?card.model.split(' ')[0]:card.id.toUpperCase())+'</span>'+window.CardUI.footer(card)+'</div>';
  }
  function currentView() {
    if(reconnectPicking&&pickedTile!==null)return window.GuobaoEngine.previewReconnect(liveView,activeSide,pickedTile);
    if(abilityPicking&&pickedTile!==null)return window.GuobaoEngine.previewAbility(liveView,activeSide,pickedTile);
    return selected !== null && pickedTile !== null ? previewRule(initialBoard, HAND[selected], pickedTile, activeSide) : null;
  }
  function activeWindup(board) {
    if(liveView)return (liveView.windup||[]).some(function(mark){return mark&&mark.active;});
    return windupVisible && board[8].owner === 1 && !board[8].card && board[7].card && board[7].card.instance === 'opening-7';
  }
  function watchAssets(scope) {
    if (!scope) return;
    scope.querySelectorAll('img').forEach(function (img) {
      img.addEventListener('error', function () { img.classList.add('asset-missing'); scheduleProjection(); });
      img.addEventListener('load', function () { img.classList.remove('asset-missing'); scheduleProjection(); });
      if (img.complete && !img.naturalWidth) img.classList.add('asset-missing');
    });
  }
  function renderHand() {
    if (!mounted) return;
    var hand = document.getElementById('hand');
    document.querySelector(".hand-dock").dataset.side = String(activeSide);
    document.querySelector(".hand-dock").setAttribute("aria-label", FIGHTERS.filter(function(f){return f.id === selectedFighters[activeSide];})[0].name + "的" + HAND.length + "张手牌");
    document.querySelector(".opponent-hand").setAttribute("aria-label", FIGHTERS.filter(function(f){return f.id === selectedFighters[1-activeSide];})[0].name + "的五张隐藏手牌");
    /* 选择和取消只更新状态，保留原按钮与卡面，让原位缩放能连续过渡。 */
    var shown = liveView && liveController && liveController.showHand && !liveController.showHand() ? [] : HAND;
    shown.forEach(function (id, index) {
      var card = CARDS[id];
      var button = hand.children[index];
      if (!button) {
        button = document.createElement('button'); button.type = 'button'; button.className = 'hand-card';
        button.addEventListener('click', function () { selectCard(Number(this.dataset.handIndex)); });
        hand.appendChild(button);
      }
      var faceKey = id + '-' + activeSide;
      if (button.dataset.faceKey !== faceKey) {
        button.innerHTML = cardFace(card, activeSide === 1);
        var readout = button.querySelector('.card-readout');
        readout.dataset.spec = card.rank ? card.rank + '级' : TYPE_NAMES[card.type];
        button.dataset.faceKey = faceKey; watchAssets(button);
      }
      button.dataset.handIndex = String(index);
      button.classList.toggle('is-selected', selected === index);
      button.setAttribute('aria-pressed', String(selected === index));
      button.setAttribute('aria-label', card.name + '，' + TYPE_NAMES[card.type]);
    });
    while (hand.children.length > shown.length) hand.lastElementChild.remove();
    if(liveView){
      var hidden=document.querySelector('.opponent-hand'),count=(liveView.handCounts||[0,0])[1-activeSide]||0;
      hidden.innerHTML=Array(count+1).join('<i></i>');hidden.setAttribute('aria-label','对手剩余'+count+'张手牌');
    }
  }
  function renderSelection() {
    if (!mounted) return;
    var bar = document.getElementById('selection-bar');
    bar.classList.toggle('is-active', selected !== null);
    if (selected === null) { bar.innerHTML = '<span class="idle-prompt" aria-hidden="true"></span>'; if(window.BattlePlacement)window.BattlePlacement.render(); return; }
    var card = CARDS[HAND[selected]];
    bar.innerHTML = '<div class="selected-copy"><b class="selected-name">' + card.name + '</b><span class="selected-effect">' + card.effect + '</span></div>' +
      '<div class="selection-controls">' + '<button type="button" id="clear-selection">取消</button></div>';
    document.getElementById('clear-selection').addEventListener('click', clearSelection);
    var clear = document.getElementById('clear-preview');
    if (clear) clear.addEventListener('click', function () { pickedTile = null; renderBoard(); renderSelection(); });
    if(window.BattlePlacement)window.BattlePlacement.render();
  }
  function renderBoard() {
    if (!mounted) return;
    var focused=document.activeElement&&document.activeElement.closest?document.activeElement.closest('#board [data-ti]'):null;
    var focusIndex=focused?focused.dataset.ti:null;
    var preview = currentView(), board = preview ? preview.board : initialBoard;
    var laneScores = scores(board), baseScores = scores(initialBoard), html = '', wound = activeWindup(board);
    for (var r = 0; r < 3; r++) {
      html += '<div class="lane" role="group" aria-label="第' + (r + 1) + '行">';
      for (var side = 0; side <= 1; side++) {
        var delta = laneScores[r][side] - baseScores[r][side];
        var scoreHtml = '<span class="lane-score score-source side-' + side + (laneScores[r][side] > laneScores[r][1 - side] ? ' is-leading' : '') + '" data-score-row="' + r + '" data-score-side="' + side + '" aria-hidden="true" aria-label="' + FIGHTERS.filter(function (f) { return f.id === selectedFighters[side]; })[0].name + ' ' + laneScores[r][side] + '分">' + laneScores[r][side] + (delta ? '<small class="score-delta">' + (delta > 0 ? '+' : '') + delta + '</small>' : '') + '</span>';
        if (side === 0) {
          html += scoreHtml;
          for (var c = 0; c < 5; c++) {
            var index = r * 5 + c, tile = board[index];
            var legal = canControl() && (reconnectPicking?window.GuobaoEngine.reconnectOptions(liveView,activeSide).indexOf(index)>=0:abilityPicking?window.GuobaoEngine.abilityOptions(liveView,activeSide).indexOf(index)>=0:windupPicking ? window.GuobaoEngine.windupOptions(liveView,activeSide).some(function(o){return o.ti===index;}) : selected !== null && isLegal(initialBoard, CARDS[HAND[selected]], index, activeSide));
            var removed = preview && preview.removed.indexOf(index) >= 0;
            var displayedCard = tile.card || (removed ? initialBoard[index].card : null);
            /* 待放牌只悬浮预演；空落点仍显示原来的接口，便于对照接头数量。 */
            var occupied = displayedCard && (!(preview && preview.placement === index) || initialBoard[index].card);
            var classes = 'slot ground-' + tile.owner + (occupied ? ' occupied' : '') + (legal ? ' is-legal' : '') + (pickedTile === index ? ' is-picked' : '');
            if (preview && preview.expanded.indexOf(index) >= 0) classes += ' is-expanded';
            if (preview && preview.affected.indexOf(index) >= 0) classes += ' is-affected';
            if (removed) classes += ' was-removed';
            if(liveView){liveMarks().forEach(function(mark){if(mark&&mark.active){if(mark.ti===index)classes+=' windup-entry';if(mark.target===index)classes+=' windup-target';}});}
            else {if (wound && index === 8) classes += ' windup-entry';if (wound && index === 7) classes += ' windup-target';}
            html += '<button type="button" class="' + classes + '" data-ti="' + index + '" aria-label="第' + (r + 1) + '行第' + (c + 1) + '格' + (legal ? '，可预览' : '') + '"' + (!legal && !initialBoard[index].card ? ' aria-disabled="true"' : '') + '>';
            if (displayedCard && !(preview && preview.placement === index)) {
              var meta = CARDS[displayedCard.cid] || FIELD_CARDS[displayedCard.cid];
              if(displayedCard.wire&&window.GuobaoEngine)meta=window.GuobaoEngine.flylineCard(meta,displayedCard.wire)||meta;
              html += '<span class="field-card owner-' + displayedCard.owner + (preview && preview.placement === index ? ' preview-card' : '') + '"><img src="' + meta.art + '" alt="" draggable="false">' + rangeGrid(meta, displayedCard.owner === 1) + window.CardUI.footer(Object.assign({},meta,{power:removed?0:displayedCard.power})) + '</span>';
            } else if (tile.owner === -1) html += '<span class="neutral-pin" aria-hidden="true"></span>';
            html += '<span class="ground-pips" aria-label="' + (tile.owner < 0 ? '中立' : selectedFighters[tile.owner] === 'linjin' ? '林烬' : FIGHTERS.filter(function (f) { return f.id === selectedFighters[tile.owner]; })[0].name) + '，' + tile.pawns + '级">';
            for (var pawn = 0; pawn < tile.pawns; pawn++) html += '<i></i>';
            html += '</span>';
            if(tile.reconnectGuard===0||tile.reconnectGuard===1)html+='<span class="reconnect-protection" title="应急接口保护：对方不能夺取、降级或拆除，持续到接入方下次行动结束">护</span>';
            if (preview && preview.changed[index]) html += '<span class="preview-change' + (preview.changed[index] < 0 ? ' loss' : '') + '" aria-hidden="true">' + (preview.changed[index] > 0 ? '+' : '') + preview.changed[index] + '</span>';
            html += '</button>';
          }
        } else html += scoreHtml;
      }
      html += '</div>';
    }
    var root = document.getElementById('board');
    var oldSlots=Array.prototype.slice.call(root.querySelectorAll('[data-ti]'));
    if(oldSlots.length===15){
      var holder=document.createElement('div');holder.innerHTML=html;
      holder.querySelectorAll('[data-ti]').forEach(function(next,index){
        var old=oldSlots[index];Array.prototype.slice.call(old.attributes).forEach(function(a){old.removeAttribute(a.name);});
        Array.prototype.slice.call(next.attributes).forEach(function(a){old.setAttribute(a.name,a.value);});
        old.innerHTML=next.innerHTML;next.replaceWith(old);
      });
      root.replaceChildren.apply(root,Array.prototype.slice.call(holder.childNodes));
    }else root.innerHTML=html;
    root.querySelectorAll('[data-ti]').forEach(function (button) { if(button.placementBound)return;button.placementBound=true;button.addEventListener('click', function (event) { if(event.detail>0 && window.BattlePlacement && window.BattlePlacement.suppressClick())return; var index=Number(button.dataset.ti); if(index===pickedTile)commitAt(index);else previewAt(index); }); });
    if(focusIndex!==null){var focusTile=root.querySelector('[data-ti="'+focusIndex+'"]');if(focusTile)focusTile.focus({preventScroll:true});}
    document.getElementById('fighter-right').classList.toggle('is-wound', !!wound);
    if(liveView){var marks=liveMarks();document.getElementById('fighter-left').classList.toggle('is-wound',!!(marks[0]&&marks[0].active));document.getElementById('fighter-right').classList.toggle('is-wound',!!(marks[1]&&marks[1].active));}
    document.getElementById('windup-toggle').setAttribute('aria-pressed', String(windupVisible));
    watchAssets(root);
    scheduleProjection();
  }
  /* 棋盘本体保持5:7；只量投影后的平面边界，未倾斜 HUD 使用其各行实际屏幕位置。
     frame/overlay 不参与透视，所以屏幕 rect 减 frame rect 才是有效的本地坐标。 */
  function scheduleProjection() {
    if (!mounted) return;
    if (projectionFrame) cancelAnimationFrame(projectionFrame);
    if (overlayFrame) cancelAnimationFrame(overlayFrame);
    projectionFrame = requestAnimationFrame(function () {
      projectionFrame = 0;
      var frame = document.querySelector('.board-frame');
      var plane = document.getElementById('board-plane');
      if (!frame || !plane || !plane.offsetHeight) return;
      var frameRect = frame.getBoundingClientRect(), planeRect = plane.getBoundingClientRect();
      var oldTop = parseFloat(plane.style.top) || 0;
      var projectedOffset = planeRect.top - frameRect.top - oldTop;
      var edgePadding = 8;
      frame.style.height = (planeRect.height + edgePadding * 2) + 'px';
      plane.style.top = (edgePadding - projectedOffset) + 'px';
      overlayFrame = requestAnimationFrame(function () {
        overlayFrame = 0;
        positionFightersOnGround();
        positionProjectedScores();
        renderWindup();
        if(window.BattlePlacement)window.BattlePlacement.position();
      });
    });
  }
  /* 脚锚点和立绘共用一个变换容器。先按contain的真实内容区放锚，再读变换后的点；
     镜像/起势旋转后仍以两脚最低的实际点贴地，不用旋转后整图bbox猜鞋底。 */
  function positionFightersOnGround() {
    if (getComputedStyle(document.getElementById('game')).getPropertyValue('--phone-layout').trim()) return;
    var arena = document.querySelector('.arena'), arenaRect = arena.getBoundingClientRect();
    var arenaStyle = getComputedStyle(arena);
    var compactRow = parseFloat(arenaStyle.getPropertyValue('--ground-row-height')) || 0;
    var rowHeight = compactRow || arenaRect.height;
    var inset = parseFloat(arenaStyle.getPropertyValue('--ground-inset')) || 0;
    var background = document.querySelector('.scene-background'), backgroundRect = background.getBoundingClientRect();
    var backgroundStyle = getComputedStyle(background), profile = BACKGROUNDS[selectedBackground];
    var mapping = mapScene(backgroundRect.width, backgroundRect.height, profile,
      parseFloat(backgroundStyle.backgroundPositionX) / 100, parseFloat(backgroundStyle.backgroundPositionY) / 100);
    var horizon = { x: backgroundRect.left + mapping.horizon.x, y: backgroundRect.top + mapping.horizon.y };
    var mappedGround = backgroundRect.top + mapping.ground.y;
    var baseline = arenaRect.top + Math.min(arenaRect.height, rowHeight) - inset;
    var minGround = baseline - (compactRow ? 12 : 32), maxGround = baseline + (compactRow ? 6 : 16);
    /* 棋盘沿用原接地线；人物在桌面进入更近的前景，不能把两者一起下移。 */
    var panelGroundY = Math.max(minGround, Math.min(maxGround, mappedGround));
    var figures = [0, 1].map(function (side) {
      var figure = document.getElementById(side === 0 ? 'fighter-left' : 'fighter-right');
      var visual = figure.querySelector('.fighter-visual'), image = figure.querySelector('.fighter-art');
      var style = getComputedStyle(visual), width = parseFloat(style.width), height = parseFloat(style.height);
      return { side: side, figure: figure, visual: visual, fit: width && height ? fitFighter(width, height, FIGHTER_FEET[selectedFighters[side]], image.naturalWidth, image.naturalHeight) : null };
    });
    var referenceHeight = Math.max.apply(null, figures.map(function (entry) { return entry.fit ? entry.fit.height : 0; }));
    var depthRatio = innerWidth > 850 && !compactRow ? .31 : 0;
    var fighterDepthOffset = referenceHeight * depthRatio;
    var groundY = panelGroundY + fighterDepthOffset;
    var ground = groundY - arenaRect.top, positioned = [];
    arena.style.setProperty('--ground-y', ground + 'px');
    arena.dataset.groundLocalY = ground.toFixed(3);
    arena.dataset.sceneHorizonY = horizon.y.toFixed(3);
    arena.dataset.sceneGroundY = groundY.toFixed(3);
    figures.forEach(function (entry) {
      var side = entry.side, figure = entry.figure, visual = entry.visual, fit = entry.fit;
      if (!fit) return;
      var name = figure.querySelector('.fighter-name'), light = figure.querySelector('.fighter-light');
      if (name) name.style.transform = 'translateY(' + fighterDepthOffset + 'px)';
      if (light) light.style.transform = 'translateY(' + fighterDepthOffset + 'px)';
      figure.dataset.foregroundOffset = fighterDepthOffset.toFixed(3);
      var anchors = Array.prototype.slice.call(visual.querySelectorAll('.foot-anchor'));
      visual.dataset.fighter = selectedFighters[side];
      fit.points.forEach(function (point, i) { anchors[i].style.left = point.x + 'px'; anchors[i].style.top = point.y + 'px'; });
      var before = anchors.map(function (anchor) { return anchor.getBoundingClientRect(); });
      var lowest = Math.max.apply(null, before.map(function (point) { return point.top; }));
      var front = before[0].top >= before[1].top ? 0 : 1;
      var oldShift = parseFloat(visual.style.getPropertyValue('--ground-shift')) || 0;
      visual.style.setProperty('--ground-shift', (oldShift + groundY - lowest) + 'px');
      anchors.forEach(function (anchor, i) {
        var point = anchor.getBoundingClientRect();
        positioned.push({ side: side, foot: i, front: i === front, x: point.left - arenaRect.left, y: point.top - arenaRect.top, span: Math.max(10, fit.points[i].span) });
      });
    });
    document.getElementById('contact-shadows').innerHTML = positioned.map(function (point) {
      return '<span class="foot-shadow side-' + point.side + '" data-side="' + point.side + '" data-foot="' + point.foot + '" data-front="' + point.front + '" style="left:' + point.x.toFixed(3) + 'px;top:' + point.y.toFixed(3) + 'px;--foot-span:' + point.span.toFixed(3) + 'px"><i class="foot-reflection"></i><i class="foot-soft"></i><i class="foot-contact"></i></span>';
    }).join('');
    var localHorizon = { x: horizon.x - arenaRect.left, y: horizon.y - arenaRect.top };
    positioned.forEach(function (point) { point.cast = castFootShadow(point, localHorizon, point.span); });
    renderGroundProjections(arenaRect, positioned);
    var frame = document.querySelector('.board-frame'), frameRect = frame.getBoundingClientRect();
    var panelBottom = document.getElementById('board-plane').getBoundingClientRect().bottom;
    frame.style.setProperty('--panel-shadow-y', (panelGroundY - frameRect.top - 10) + 'px');
    sceneGeometry = { background: selectedBackground, annotation: 'visual-estimate',
      cover: { sourceWidth: profile.sourceWidth, sourceHeight: profile.sourceHeight, box: { left: backgroundRect.left, top: backgroundRect.top, width: backgroundRect.width, height: backgroundRect.height },
        scale: mapping.scale, drawnWidth: mapping.drawnWidth, drawnHeight: mapping.drawnHeight, offsetX: mapping.offsetX, offsetY: mapping.offsetY },
      horizon: horizon, ground: { mappedY: mappedGround, usedY: groundY, minY: minGround + fighterDepthOffset, maxY: maxGround + fighterDepthOffset,
        constrained: Math.abs(panelGroundY - mappedGround) > .01, mode: compactRow ? 'compact-row' : 'foreground-offset',
        baseY: panelGroundY, depthOffset: fighterDepthOffset, depthRatio: depthRatio, referenceHeight: referenceHeight },
      panel: { lowerEdgeY: panelBottom, shadowCenterY: panelGroundY, groundGap: panelGroundY - panelBottom },
      arena: { left: arenaRect.left, top: arenaRect.top, width: arenaRect.width, height: arenaRect.height }, feet: positioned };
  }
  function renderGroundProjections(arenaRect, feet) {
    var svg = document.getElementById('ground-projections');
    svg.setAttribute('viewBox', '0 0 ' + arenaRect.width + ' ' + arenaRect.height);
    var defs = '<defs>';
    feet.forEach(function (foot, index) {
      var xs = foot.cast.polygon.map(function (point) { return point.x; }), ys = foot.cast.polygon.map(function (point) { return point.y; });
      var left = Math.min.apply(null, xs) - 12, top = Math.min.apply(null, ys) - 12;
      var width = Math.max.apply(null, xs) - left + 12, height = Math.max.apply(null, ys) - top + 12;
      defs += '<filter id="ground-cast-soft-' + index + '" filterUnits="userSpaceOnUse" x="' + left + '" y="' + top + '" width="' + width + '" height="' + height + '"><feGaussianBlur stdDeviation="2.2"/></filter>';
      defs += '<linearGradient id="ground-cast-' + index + '" gradientUnits="userSpaceOnUse" x1="' + foot.cast.near.x + '" y1="' + foot.cast.near.y + '" x2="' + foot.cast.far.x + '" y2="' + foot.cast.far.y + '"><stop offset="0" stop-color="#020704" stop-opacity=".27"/><stop offset="1" stop-color="#020704" stop-opacity=".025"/></linearGradient>';
    });
    svg.innerHTML = defs + '</defs>' + feet.map(function (foot, index) {
      return '<polygon class="ground-cast" data-side="' + foot.side + '" data-foot="' + foot.foot + '" points="' + foot.cast.polygon.map(function (point) { return point.x.toFixed(3) + ',' + point.y.toFixed(3); }).join(' ') + '" fill="url(#ground-cast-' + index + ')" filter="url(#ground-cast-soft-' + index + ')"/>';
    }).join('');
  }
  function positionProjectedScores() {
    var frame = document.querySelector('.board-frame');
    var overlay = document.getElementById('score-overlay');
    var origin = frame.getBoundingClientRect();
    var gap = parseFloat(getComputedStyle(frame).getPropertyValue('--score-offset')) || 26;
    var fragment = document.createDocumentFragment();
    document.querySelectorAll('#board .lane').forEach(function (lane) {
      var boxes = Array.prototype.map.call(lane.querySelectorAll('[data-ti]'), function (tile) { return tile.getBoundingClientRect(); });
      var top = Math.min.apply(null, boxes.map(function (box) { return box.top; }));
      var bottom = Math.max.apply(null, boxes.map(function (box) { return box.bottom; }));
      var left = Math.min.apply(null, boxes.map(function (box) { return box.left; }));
      var right = Math.max.apply(null, boxes.map(function (box) { return box.right; }));
      lane.querySelectorAll('.score-source').forEach(function (source) {
        var score = source.cloneNode(true), side = Number(source.dataset.scoreSide);
        score.classList.remove('score-source'); score.classList.add('projected-score');
        score.removeAttribute('aria-hidden');
        score.style.left = ((side === 0 ? left - gap : right + gap) - origin.left) + 'px';
        score.style.top = ((top + bottom) / 2 - origin.top) + 'px';
        fragment.appendChild(score);
      });
    });
    overlay.replaceChildren(fragment);
  }
  function renderWindup() {
    if (!mounted) return;
    if(liveView){
      var marks=liveMarks(),svg=document.getElementById('windup-line'),frame=document.querySelector('.board-frame').getBoundingClientRect();
      svg.style.display=marks.some(function(m){return m&&m.active;})?'':'none';
      svg.setAttribute('viewBox','0 0 '+frame.width+' '+frame.height);
      var group=svg.querySelector('.live-windup-lines');if(!group){group=document.createElementNS('http://www.w3.org/2000/svg','g');group.setAttribute('class','live-windup-lines');svg.appendChild(group);}
      document.getElementById('windup-path').style.display='none';document.getElementById('windup-source').style.display='none';
      group.innerHTML=marks.map(function(mark,p){if(!mark||!mark.active)return '';var a=document.querySelector('[data-ti="'+mark.ti+'"]').getBoundingClientRect(),b=document.querySelector('[data-ti="'+mark.target+'"]').getBoundingClientRect();return '<path style="color:'+(p===0?'#ffb15b':'#53d4ff')+'" marker-end="url(#windup-arrow)" d="M '+(a.left+a.width/2-frame.left)+' '+(a.top+a.height/2-frame.top)+' L '+(b.left+b.width/2-frame.left)+' '+(b.top+b.height/2-frame.top)+'"/>';}).join('');return;
    }
    var view = currentView(), wound = activeWindup(view ? view.board : initialBoard);
    var svg = document.getElementById('windup-line'); svg.style.display = wound ? '' : 'none';
    if (!wound) return;
    var frame = document.querySelector('.board-frame').getBoundingClientRect();
    var a = document.querySelector('[data-ti="8"]').getBoundingClientRect();
    var b = document.querySelector('[data-ti="7"] .field-card').getBoundingClientRect();
    var x1 = a.left + a.width / 2 - frame.left, y = a.top + a.height / 2 - frame.top;
    var x2 = b.right + 5 - frame.left, y2 = b.top + b.height * .56 - frame.top;
    var length = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y) * (y2 - y));
    var startX = x1 + (x2 - x1) * Math.min(5 / length, .2), startY = y + (y2 - y) * Math.min(5 / length, .2);
    svg.setAttribute('viewBox', '0 0 ' + frame.width + ' ' + frame.height);
    document.getElementById('windup-path').setAttribute('d', 'M ' + startX + ' ' + startY + ' L ' + x2 + ' ' + y2);
    document.getElementById('windup-source').setAttribute('cx', x1);
    document.getElementById('windup-source').setAttribute('cy', y);
  }
  function selectCard(index) {
    if(liveView){if(!canControl())return false;if(liveView.phase==='swap'){if(liveController.toggleSwap)liveController.toggleSwap(index);return true;}if(liveView.phase!=='playing')return false;windupPicking=false;}
    if (index < 0 || index >= HAND.length || index % 1) return false;
    selected = index;
    selectedWire='';abilityPicking=false;reconnectPicking=false;
    pickedTile = null; for(var i=0;i<initialBoard.length;i++){if(isLegal(initialBoard,CARDS[HAND[selected]],i,activeSide)){pickedTile=i;break;}}
    renderHand(); renderSelection(); renderBoard(); if(liveController&&liveController.controls)liveController.controls();return true;
  }
  function previewAt(index) {
    if(liveView&&!canControl())return false;
    if(reconnectPicking){if(window.GuobaoEngine.reconnectOptions(liveView,activeSide).indexOf(index)<0)return false;pickedTile=index;renderBoard();renderSelection();return clone(currentView());}
    if(abilityPicking){if(window.GuobaoEngine.abilityOptions(liveView,activeSide).indexOf(index)<0)return false;pickedTile=index;renderBoard();renderSelection();return clone(currentView());}
    if(windupPicking){if(!window.GuobaoEngine.windupOptions(liveView,activeSide).some(function(o){return o.ti===index;}))return false;pickedTile=index;renderBoard();renderSelection();return true;}
    if (selected === null || !isLegal(initialBoard, CARDS[HAND[selected]], index, activeSide)) return false;
    pickedTile = index; renderBoard(); renderSelection(); return clone(currentView());
  }
  function commitAt(index) {
    if(liveView){
      if(!canControl()||pickedTile!==index)return false;
      if(reconnectPicking)return liveController.reconnect(index);
      if(abilityPicking)return liveController.ability(index);
      if(windupPicking){if(liveController.windup)liveController.windup(index);return true;}
      if(selected===null||!isLegal(initialBoard,CARDS[HAND[selected]],index,activeSide))return false;
      return liveController.commit(selected,index,selectedWire);
    }
    if(selected===null || pickedTile!==index || !isLegal(initialBoard,CARDS[HAND[selected]],index,activeSide))return false;
    var view=currentView();if(!view)return false;
    initialBoard=clone(view.board);
    HAND.splice(selected,1);
    selected=null;pickedTile=null;
    renderHand();renderSelection();renderBoard();
    if(mounted)document.dispatchEvent(new CustomEvent('guobao-placement-committed',{detail:{index:index,side:activeSide}}));
    return true;
  }
  function clearSelection() { selected = null; selectedWire='';pickedTile = null; windupPicking=false;abilityPicking=false;reconnectPicking=false;renderHand(); renderSelection(); renderBoard();if(liveController&&liveController.controls)liveController.controls(); }
  function toggleReconnect(){if(!liveView||!canControl()||liveView.phase!=='playing')return false;var enabled=!reconnectPicking;clearSelection();reconnectPicking=enabled&&window.GuobaoEngine.reconnectOptions(liveView,activeSide).length>0;renderHand();renderBoard();renderSelection();if(liveController.controls)liveController.controls();return reconnectPicking;}
  function toggleAbility(){if(!liveView||!canControl()||liveView.phase!=='playing')return false;var enabled=!abilityPicking;clearSelection();abilityPicking=enabled&&window.GuobaoEngine.abilityOptions(liveView,activeSide).length>0;renderHand();renderBoard();renderSelection();if(liveController.controls)liveController.controls();return abilityPicking;}
  function setWire(value){if(!liveView||!canControl()||selected===null||!window.GuobaoEngine.flylineCard(CARDS[HAND[selected]],value))return false;selectedWire=value;renderHand();renderSelection();renderBoard();return true;}
  function reset() { if(liveView){if(liveController.reset)liveController.reset();return;}initialBoard=clone(fixedBoard);HAND.splice.apply(HAND,[0,HAND.length].concat(fixedHand)); selected = null; pickedTile = null; windupVisible = true; renderHand(); renderSelection(); renderBoard(); }
  function toggleWindup(value) { if(liveView){if(!canControl()||liveView.phase!=='playing')return false;abilityPicking=false;reconnectPicking=false;windupPicking=!windupPicking;selected=null;pickedTile=null;renderHand();renderBoard();renderSelection();if(liveController.controls)liveController.controls();return windupPicking;}windupVisible = typeof value === 'boolean' ? value : !windupVisible; renderBoard(); return windupVisible; }
  function renderSamples() {
    if (!mounted) return;
    var root = document.getElementById('sample-grid');
    root.innerHTML = '<div class="sample-legend"><span><i class="legend-self"></i>原点</span><span><i class="legend-y"></i>布线</span><span><i class="legend-r"></i>作用</span><span><i class="legend-both"></i>复合</span></div>' +
      ['c03','c11','s01','u01'].map(function(id) { return [0,1].map(function(side) { return '<figure class="sample-wrap" data-side="'+side+'"><b class="sample-direction">'+(side===0?'左方 →':'← 右方')+'</b>'+cardFace(CARDS[id],side===1)+'<figcaption><span class="sample-type">'+TYPE_NAMES[CARDS[id].type]+'</span><p class="sample-effect">'+(CARDS[id].shortEffect || '')+'</p></figcaption></figure>'; }).join(''); }).join('');
    watchAssets(root);
  }
  function setSide(side) {
    if(liveView)return activeSide;
    activeSide=side===1?1:0;clearSelection();
    document.getElementById('side-toggle').textContent=FIGHTERS.filter(function(f){return f.id===selectedFighters[activeSide];})[0].name+(activeSide===0?' →':' ←');
    document.getElementById('side-toggle').setAttribute('aria-pressed',String(activeSide===1));
    document.querySelector('.turn-indicator').setAttribute('aria-label',FIGHTERS.filter(function(f){return f.id===selectedFighters[activeSide];})[0].name+'行动');
    return activeSide;
  }
  function setFighter(side, id) {
    var fighter = FIGHTERS.filter(function (f) { return f.id === id; })[0];
    if (!fighter || (side !== 0 && side !== 1)) return false;
    selectedFighters[side] = id;
    if (mounted) {
      var figure = document.getElementById(side === 0 ? 'fighter-left' : 'fighter-right');
      var image = figure.querySelector('.fighter-art');
      image.classList.remove('asset-missing'); image.src = fighter.art; image.alt = fighter.name + '全身立绘，面向棋盘';
      figure.querySelector('.fighter-visual').style.setProperty('--facing', (side === 0 ? 1 : -1) === fighter.facing ? '1' : '-1');
      figure.querySelector('[data-fighter-name]').textContent = fighter.name;
      figure.querySelector('.portrait-hit').setAttribute('aria-label', '切换' + fighter.name);
      document.querySelector('.arena').setAttribute('aria-label', FIGHTERS.filter(function (f) { return f.id === selectedFighters[0]; })[0].name + '与' + FIGHTERS.filter(function (f) { return f.id === selectedFighters[1]; })[0].name + '的三路棋盘');
      renderBoard();
    }
    return true;
  }
  function openFighterPicker(side) {
    pickerSide = side;
    var root = document.getElementById('fighter-picker');
    root.innerHTML = FIGHTERS.map(function (f) { return '<button class="fighter-option" type="button" data-fighter-id="' + f.id + '" aria-pressed="' + (selectedFighters[side] === f.id) + '"><img src="' + f.art + '" alt="" draggable="false"><span>' + f.name + '</span></button>'; }).join('');
    root.querySelectorAll('button').forEach(function (button) { button.addEventListener('click', function () { setFighter(pickerSide, button.dataset.fighterId); document.getElementById('fighters-dialog').close(); }); });
    watchAssets(root); document.getElementById('fighters-dialog').showModal();
  }
  function setBackground(id) {
    if (!Object.prototype.hasOwnProperty.call(BACKGROUNDS, id)) return false;
    selectedBackground = id;
    if (mounted) {
      var next = id === 'alley' ? 'abstract' : 'alley';
      var button = document.getElementById('background-toggle');
      document.getElementById('game').dataset.background = id;
      button.dataset.background = id;
      button.setAttribute('aria-pressed', String(id === 'abstract'));
      button.setAttribute('aria-label', '背景：' + BACKGROUNDS[id].name + '。切换至' + BACKGROUNDS[next].name);
      button.title = '当前：' + BACKGROUNDS[id].name + '；切换为' + BACKGROUNDS[next].name;
      scheduleProjection();
    }
    return true;
  }
  function setLiveView(view,controller){
    if(!view||!view.board)return false;
    var same=liveView&&view.id===liveView.id&&view.revision===liveView.revision&&view.phase===liveView.phase;
    liveView=clone(view);liveController=controller||liveController;
    activeSide=view.seat===0||view.seat===1?view.seat:view.turn||0;
    initialBoard=clone(view.board);HAND.splice.apply(HAND,[0,HAND.length].concat(view.hand||[]));
    if(!same||!canControl()){selected=null;selectedWire='';pickedTile=null;windupPicking=false;abilityPicking=false;reconnectPicking=false;}
    (view.fighters||[]).forEach(function(id,side){if(selectedFighters[side]!==id&&FIGHTERS.some(function(f){return f.id===id;}))setFighter(side,id);});
    renderHand();renderBoard();renderSelection();
    document.getElementById('side-toggle').textContent=(view.names||selectedFighters)[view.turn||0]+'行动';
    return true;
  }
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')!=='1'){
    initialBoard=initialBoard.map(function(t){return {r:t.r,c:t.c,owner:t.c===0?0:t.c===4?1:-1,pawns:t.c===0||t.c===4?1:0,card:null};});
    HAND.length=0;windupVisible=false;
  }
  var api = {
    cards: clone(CARDS), fighters: clone(FIGHTERS), hand: HAND.slice(), initialBoard: clone(initialBoard),
    fighterFeet: clone(FIGHTER_FEET), fitFighter: fitFighter,
    backgrounds: clone(BACKGROUNDS), mapScene: mapScene, castFootShadow: castFootShadow,
    getSceneGeometry: function () { return sceneGeometry ? clone(sceneGeometry) : null; },
    isLegal: isLegal, scores: scores, previewRule: previewRule, rangeCells: rangeCells, rangeGrid: rangeGrid,
    selectCard: selectCard, previewAt: previewAt, commitAt: commitAt, clearSelection: clearSelection, cardFace: cardFace, reset: reset, toggleWindup: toggleWindup, setFighter: setFighter, setBackground: setBackground,
    setSide: setSide, renderSamples: renderSamples,
    setLiveView:setLiveView,setWire:setWire,toggleAbility:toggleAbility,toggleReconnect:toggleReconnect,
    getState: function () { return { activeSide: activeSide, hand: HAND.slice(), selected: selected, wire: selectedWire, pickedTile: pickedTile, windup: windupVisible, windupPicking:windupPicking,abilityPicking:abilityPicking,reconnectPicking:reconnectPicking,live:liveView?{id:liveView.id,revision:liveView.revision,phase:liveView.phase,seat:liveView.seat}:null,fighters: selectedFighters.slice(), background: selectedBackground, board: clone(initialBoard), preview: currentView() }; }
  };
  if (typeof window !== 'undefined') window.BattlePreview = api;
  if (typeof document === 'undefined') return;
  mounted = true;
  document.getElementById('background-toggle').addEventListener('click', function () { setBackground(selectedBackground === 'alley' ? 'abstract' : 'alley'); });
  document.getElementById('reset').addEventListener('click', reset);
  document.getElementById('windup-toggle').addEventListener('click', function () { toggleWindup(); });
  document.getElementById('samples-open').addEventListener('click', function () { renderSamples(); document.getElementById('samples-dialog').showModal(); });
  document.getElementById('samples-close').addEventListener('click', function () { document.getElementById('samples-dialog').close(); });
  document.getElementById('side-toggle').addEventListener('click', function () { setSide(1-activeSide); });
  document.querySelectorAll('[data-change-fighter]').forEach(function (button) { button.addEventListener('click', function () { openFighterPicker(Number(button.dataset.changeFighter)); }); });
  document.getElementById('fighters-close').addEventListener('click', function () { document.getElementById('fighters-dialog').close(); });
  document.querySelectorAll('dialog').forEach(function (dialog) { dialog.addEventListener('click', function (event) { if (event.target === dialog) { var box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } }); });
  window.addEventListener('resize', scheduleProjection);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(scheduleProjection).observe(document.getElementById('board-plane'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleProjection);
  Object.keys(BACKGROUNDS).forEach(function (id) { var image = new Image(); image.src = BACKGROUNDS[id].art; });
  watchAssets(document); renderHand(); renderSelection(); renderBoard();
})();
