/* 本文件只用于固定盘面的视觉预览，不接入正式对局、抽牌或电脑决策。 */
(function () {
  'use strict';

  var CARDS = {
    c03: { id: 'c03', name: '侧步', original: '星云蟹', type: 'unit', rank: 1, power: 1,
      art: 'assets/card-step.png', Y: [[0, 1], [1, 1]], R: [],
      effect: '1级，威力1。向前、前下方各拓展一格。', shortEffect: '1级，威力1。向前、前下方各拓展一格。' },
    s01: { id: 's01', name: '共振', original: '星潮涨落', type: 'spell', rank: 0, power: 0,
      art: 'assets/card-boost.png', Y: [], R: [[-1, 0], [0, -1], [0, 1], [1, 0]],
      effect: '相邻四格友军威力 +2。不占格，不延伸阵地。', shortEffect: '相邻四格友军威力 +2。不占格。' },
    r01: { id: 'r01', name: '换骨', original: '星屑转生', type: 'replace', rank: 0, power: 4,
      art: 'assets/card-replace.png', Y: [[0, 1]], R: [],
      effect: '摧毁一张友军，在原格部署4点威力；向前拓地，无视等级。', shortEffect: '摧毁一张友军，原格部署4点威力；向前拓地。无视等级。' },
    u01: { id: 'u01', name: '过载', original: '星冕降临', type: 'summon', rank: 3, power: 5,
      art: 'assets/card-overdrive.png', Y: [[0, 1]], R: [[-1, 0], [0, -1], [0, 1], [1, 0]],
      effect: '3级，威力5。相邻四格所有卡牌 -2；归零摧毁，圣盾免疫。每副限1张。', shortEffect: '3级，威力5。相邻四格所有卡牌 -2，归零摧毁。圣盾免疫，每副限1张。' }
  };
  var FIGHTERS = [
    { id: 'linjin', name: '林烬', art: 'assets/fighter-player.png', facing: 1 },
    { id: 'baici', name: '白瓷', art: 'assets/fighter-baici.png', facing: -1 },
    { id: 'youzhun', name: '游隼', art: 'assets/fighter-male-agile.png', facing: 1 },
    { id: 'lishan', name: '砾山', art: 'assets/fighter-male-heavy.png', facing: -1 }
  ];
  var FIGHTER_FEET = {
    linjin: [{ x: .1416, y: .9616, span: .0898 }, { x: .8486, y: .9967, span: .1104 }],
    baici: [{ x: .2666, y: .9792, span: .0986 }, { x: .7676, y: .9277, span: .1035 }],
    youzhun: [{ x: .1943, y: .9824, span: .1045 }, { x: .8184, y: .9915, span: .1133 }],
    lishan: [{ x: .2178, y: .987, span: .1104 }, { x: .7534, y: .9837, span: .1133 }]
  };
  var FIELD_CARDS = {
    c01: { name: '直拳', art: 'assets/card-step.png' },
    c04: { name: '重击', art: 'assets/card-boost.png' },
    c08: { name: '铁卫', art: 'assets/card-overdrive.png' },
    c14: { name: '回身', art: 'assets/card-replace.png' }
  };
  var HAND = ['c03', 's01', 'r01', 'u01', 'c03'];
  var TYPE_NAMES = { unit: '单位', spell: '法术', replace: '献祭', summon: '召唤' };
  var BACKGROUNDS = {
    alley: { name: '后巷', art: 'assets/background-alley.png', sourceWidth: 1672, sourceHeight: 941,
      horizon: { x: .51, y: .60 }, ground: { x: .5, y: .705 } },
    abstract: { name: '工业光场', art: 'assets/background-abstract.png', sourceWidth: 1672, sourceHeight: 941,
      horizon: { x: .52, y: .665 }, ground: { x: .5, y: .755 } }
  };
  var selected = null;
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

  function isLegal(board, card, index, side) {
    side = side === 1 ? 1 : 0;
    var tile = board[index];
    if (!tile || !card) return false;
    if (card.type === 'spell') return tile.owner === side;
    if (card.type === 'replace') return !!tile.card && tile.card.owner === side;
    return tile.owner === side && !tile.card && tile.pawns >= card.rank;
  }
  function scores(board) {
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
    side = side === 1 ? 1 : 0;
    var card = CARDS[cid];
    if (!isLegal(board, card, index, side)) return null;
    var next = clone(board), mirror = side === 0 ? 1 : -1, changed = {}, expanded = [], affected = [], removed = [];
    if (card.type !== 'spell') {
      next[index].card = { cid: card.id, owner: side, power: card.power, instance: 'preview-' + card.id };
      expanded = rangeIndices(index, card.Y, mirror);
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
        if (card.id === 's01' && unit.owner === side) { unit.power += 2; changed[i] = 2; }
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
    return '<span class="art-grid" role="img" aria-label="' + card.original + '，五乘五阵地与技能范围">' + rangeCells(card, mirror).map(function (cell) {
      return '<i class="art-cell is-' + cell.state + '" data-state="' + cell.state + '" data-row="' + cell.row + '" data-col="' + cell.col + '" style="--cell-x:' + (cell.col * 25) + '%;--cell-y:' + (cell.row * 25) + '%" aria-hidden="true">' + (cell.state === 'both' ? '<i class="cell-xray"></i>' : '') + '</i>';
    }).join('') + '</span>';
  }
  function cardFace(card, sample) {
    var rank = '';
    for (var i = 0; i < card.rank; i++) rank += '<i></i>';
    return '<div class="card-face type-' + card.type + '" data-cid="' + card.id + '">' +
      '<div class="card-art" style="--art-image:url(\'' + card.art + '\')"><img src="' + card.art + '" alt="" draggable="false">' + rangeGrid(card, sample && sampleMirror) + '</div>' +
      '<div class="card-top"><span class="rank-mark" aria-label="' + (card.rank ? card.rank + '级' : TYPE_NAMES[card.type]) + '">' + rank + '</span><b class="power-number">' + (card.type === 'spell' ? '' : card.power) + '</b></div>' +
      '<span class="card-name">' + card.name + '</span><div class="card-bottom"><i class="card-type-symbol" aria-hidden="true"></i></div></div>';
  }
  function currentView() {
    return selected !== null && pickedTile !== null ? previewRule(initialBoard, HAND[selected], pickedTile, 0) : null;
  }
  function activeWindup(board) {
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
    hand.innerHTML = HAND.map(function (id, index) {
      var card = CARDS[id];
      return '<button class="hand-card' + (selected === index ? ' is-selected' : '') + '" type="button" data-hand-index="' + index + '" aria-pressed="' + (selected === index) + '" aria-label="' + card.name + '，' + card.original + '，' + TYPE_NAMES[card.type] + '">' + cardFace(card, false) + '</button>';
    }).join('');
    hand.querySelectorAll('button').forEach(function (button) { button.addEventListener('click', function () { selectCard(Number(button.dataset.handIndex)); }); });
    watchAssets(hand);
  }
  function renderSelection() {
    if (!mounted) return;
    var bar = document.getElementById('selection-bar');
    bar.classList.toggle('is-active', selected !== null);
    if (selected === null) { bar.innerHTML = '<span class="idle-prompt" aria-hidden="true"></span>'; return; }
    var card = CARDS[HAND[selected]];
    bar.innerHTML = '<div class="selected-copy"><b class="selected-name">' + card.name + '</b><span class="selected-effect">' + card.effect + '</span></div>' +
      '<div class="selection-controls">' + (pickedTile !== null ? '<button type="button" id="clear-preview">收起预览</button>' : '') + '<button type="button" id="clear-selection">取消</button></div>';
    document.getElementById('clear-selection').addEventListener('click', clearSelection);
    var clear = document.getElementById('clear-preview');
    if (clear) clear.addEventListener('click', function () { pickedTile = null; renderBoard(); renderSelection(); });
  }
  function renderBoard() {
    if (!mounted) return;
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
            var legal = selected !== null && isLegal(initialBoard, CARDS[HAND[selected]], index, 0);
            var removed = preview && preview.removed.indexOf(index) >= 0;
            var displayedCard = tile.card || (removed ? initialBoard[index].card : null);
            var classes = 'slot ground-' + tile.owner + (displayedCard ? ' occupied' : '') + (legal ? ' is-legal' : '') + (pickedTile === index ? ' is-picked' : '');
            if (preview && preview.expanded.indexOf(index) >= 0) classes += ' is-expanded';
            if (preview && preview.affected.indexOf(index) >= 0) classes += ' is-affected';
            if (removed) classes += ' was-removed';
            if (wound && index === 8) classes += ' windup-entry';
            if (wound && index === 7) classes += ' windup-target';
            html += '<button type="button" class="' + classes + '" data-ti="' + index + '" aria-label="第' + (r + 1) + '行第' + (c + 1) + '格' + (legal ? '，可预览' : '') + '"' + (!legal ? ' aria-disabled="true"' : '') + '>';
            if (displayedCard) {
              var meta = CARDS[displayedCard.cid] || FIELD_CARDS[displayedCard.cid];
              html += '<span class="field-card owner-' + displayedCard.owner + (preview && preview.placement === index ? ' preview-card' : '') + '"><img src="' + meta.art + '" alt="" draggable="false"><b class="field-power">' + displayedCard.power + '</b><span class="field-name">' + meta.name + '</span></span>';
            } else if (tile.owner === -1) html += '<span class="neutral-pin" aria-hidden="true"></span>';
            html += '<span class="ground-pips" aria-label="' + (tile.owner < 0 ? '中立' : selectedFighters[tile.owner] === 'linjin' ? '林烬' : FIGHTERS.filter(function (f) { return f.id === selectedFighters[tile.owner]; })[0].name) + '，' + tile.pawns + '级">';
            for (var pawn = 0; pawn < tile.pawns; pawn++) html += '<i></i>';
            html += '</span>';
            if (preview && preview.changed[index]) html += '<span class="preview-change' + (preview.changed[index] < 0 ? ' loss' : '') + '">' + (preview.changed[index] > 0 ? '+' : '') + preview.changed[index] + '</span>';
            html += '</button>';
          }
        } else html += scoreHtml;
      }
      html += '</div>';
    }
    var root = document.getElementById('board'); root.innerHTML = html;
    root.querySelectorAll('[data-ti]').forEach(function (button) { button.addEventListener('click', function () { previewAt(Number(button.dataset.ti)); }); });
    document.getElementById('fighter-right').classList.toggle('is-wound', !!wound);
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
      });
    });
  }
  /* 脚锚点和立绘共用一个变换容器。先按contain的真实内容区放锚，再读变换后的点；
     镜像/起势旋转后仍以两脚最低的实际点贴地，不用旋转后整图bbox猜鞋底。 */
  function positionFightersOnGround() {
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
    var groundY = Math.max(minGround, Math.min(maxGround, mappedGround));
    var ground = groundY - arenaRect.top, positioned = [];
    arena.style.setProperty('--ground-y', ground + 'px');
    arena.dataset.groundLocalY = ground.toFixed(3);
    arena.dataset.sceneHorizonY = horizon.y.toFixed(3);
    arena.dataset.sceneGroundY = groundY.toFixed(3);
    [0, 1].forEach(function (side) {
      var figure = document.getElementById(side === 0 ? 'fighter-left' : 'fighter-right');
      var visual = figure.querySelector('.fighter-visual'), image = figure.querySelector('.fighter-art');
      var style = getComputedStyle(visual), width = parseFloat(style.width), height = parseFloat(style.height);
      if (!width || !height) return;
      var fit = fitFighter(width, height, FIGHTER_FEET[selectedFighters[side]], image.naturalWidth, image.naturalHeight);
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
    frame.style.setProperty('--panel-shadow-y', (groundY - frameRect.top - 10) + 'px');
    sceneGeometry = { background: selectedBackground, annotation: 'visual-estimate',
      cover: { sourceWidth: profile.sourceWidth, sourceHeight: profile.sourceHeight, box: { left: backgroundRect.left, top: backgroundRect.top, width: backgroundRect.width, height: backgroundRect.height },
        scale: mapping.scale, drawnWidth: mapping.drawnWidth, drawnHeight: mapping.drawnHeight, offsetX: mapping.offsetX, offsetY: mapping.offsetY },
      horizon: horizon, ground: { mappedY: mappedGround, usedY: groundY, minY: minGround, maxY: maxGround,
        constrained: Math.abs(groundY - mappedGround) > .01, mode: compactRow ? 'compact-row' : 'background' },
      panel: { lowerEdgeY: panelBottom, shadowCenterY: groundY, groundGap: groundY - panelBottom },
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
    if (index < 0 || index >= HAND.length || index % 1) return false;
    selected = index;
    if (pickedTile !== null && !isLegal(initialBoard, CARDS[HAND[selected]], pickedTile, 0)) pickedTile = null;
    renderHand(); renderSelection(); renderBoard(); return true;
  }
  function previewAt(index) {
    if (selected === null || !isLegal(initialBoard, CARDS[HAND[selected]], index, 0)) return false;
    pickedTile = index; renderBoard(); renderSelection(); return clone(currentView());
  }
  function clearSelection() { selected = null; pickedTile = null; renderHand(); renderSelection(); renderBoard(); }
  function reset() { selected = null; pickedTile = null; windupVisible = true; renderHand(); renderSelection(); renderBoard(); }
  function toggleWindup(value) { windupVisible = typeof value === 'boolean' ? value : !windupVisible; renderBoard(); return windupVisible; }
  function renderSamples() {
    if (!mounted) return;
    var root = document.getElementById('sample-grid');
    root.innerHTML = '<div class="sample-legend" aria-label="范围图例"><span><i class="legend-self"></i>原点</span><span><i class="legend-y"></i>拓展</span><span><i class="legend-r"></i>技能</span><span><i class="legend-both"></i>复合</span></div>' +
      ['c03', 's01', 'r01', 'u01'].map(function (id) { return '<figure class="sample-wrap">' + cardFace(CARDS[id], true) + '<figcaption><span class="sample-type">' + TYPE_NAMES[CARDS[id].type] + '</span><p class="sample-effect">' + CARDS[id].shortEffect + '</p></figcaption></figure>'; }).join('');
    watchAssets(root);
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
  var api = {
    cards: clone(CARDS), fighters: clone(FIGHTERS), hand: HAND.slice(), initialBoard: clone(initialBoard),
    fighterFeet: clone(FIGHTER_FEET), fitFighter: fitFighter,
    backgrounds: clone(BACKGROUNDS), mapScene: mapScene, castFootShadow: castFootShadow,
    getSceneGeometry: function () { return sceneGeometry ? clone(sceneGeometry) : null; },
    isLegal: isLegal, scores: scores, previewRule: previewRule, rangeCells: rangeCells, rangeGrid: rangeGrid,
    selectCard: selectCard, previewAt: previewAt, reset: reset, toggleWindup: toggleWindup, setFighter: setFighter, setBackground: setBackground,
    getState: function () { return { selected: selected, pickedTile: pickedTile, windup: windupVisible, fighters: selectedFighters.slice(), background: selectedBackground, board: clone(initialBoard), preview: currentView() }; }
  };
  if (typeof window !== 'undefined') window.BattlePreview = api;
  if (typeof document === 'undefined') return;
  mounted = true;
  document.getElementById('background-toggle').addEventListener('click', function () { setBackground(selectedBackground === 'alley' ? 'abstract' : 'alley'); });
  document.getElementById('reset').addEventListener('click', reset);
  document.getElementById('windup-toggle').addEventListener('click', function () { toggleWindup(); });
  document.getElementById('samples-open').addEventListener('click', function () { renderSamples(); document.getElementById('samples-dialog').showModal(); });
  document.getElementById('samples-close').addEventListener('click', function () { document.getElementById('samples-dialog').close(); });
  document.getElementById('sample-mirror').addEventListener('click', function () { sampleMirror = !sampleMirror; this.setAttribute('aria-pressed', String(sampleMirror)); renderSamples(); });
  document.querySelectorAll('[data-change-fighter]').forEach(function (button) { button.addEventListener('click', function () { openFighterPicker(Number(button.dataset.changeFighter)); }); });
  document.getElementById('fighters-close').addEventListener('click', function () { document.getElementById('fighters-dialog').close(); });
  document.querySelectorAll('dialog').forEach(function (dialog) { dialog.addEventListener('click', function (event) { if (event.target === dialog) { var box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } }); });
  window.addEventListener('resize', scheduleProjection);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(scheduleProjection).observe(document.getElementById('board-plane'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleProjection);
  Object.keys(BACKGROUNDS).forEach(function (id) { var image = new Image(); image.src = BACKGROUNDS[id].art; });
  watchAssets(document); renderHand(); renderSelection(); renderBoard();
})();
