/* 离线只读审阅：范围按离散坐标投影，不解释落牌资格和效果。 */
(function () {
  'use strict';
  var data = window.FlowData || {}, audit = {proposals:[]};
  var cards = data.cards || [], proposals = audit.proposals || [];
  var params = new URLSearchParams(window.location.search);
  var state = { id: params.get('card') || 'c05', wire:'',candidate:false, facing: 1, row: 1, col: 1, query: '', type: 'all', range: 'all' };
  function byId(list, id) { return list.filter(function (item) { return item.id === id; })[0]; }
  function el(id) { return document.getElementById(id); }
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function points(range) { return (range || []).map(function (p) { return [p[0], p[1] * state.facing]; }); }
  function has(range, row, col) { return range.some(function (p) { return p[0] === row && p[1] === col; }); }
  function rangeClass(y, r, origin) { return (y && r ? ' is-both' : y ? ' is-y' : r ? ' is-r' : '') + (origin ? ' is-origin' : ''); }
  function projected(range, row, col) { return points(range).map(function (p) { return [p[0] + row, p[1] + col]; }); }
  function inside(p) { return p[0] >= 0 && p[0] < 3 && p[1] >= 0 && p[1] < 5; }
  function stats(card, row, col) {
    var y = projected(card.Y, row, col), r = projected(card.R, row, col), outside = {};
    y.concat(r).forEach(function (p) { if (!inside(p)) outside[p.join(',')] = true; });
    return { y: y.filter(inside).length, r: r.filter(inside).length, yOut: y.filter(function (p) { return !inside(p); }).length, rOut: r.filter(function (p) { return !inside(p); }).length, out: Object.keys(outside).length };
  }
  function grid(card, row, col, mini) {
    var y = projected(card.Y, row, col), r = projected(card.R, row, col), html = '';
    for (var rr = 0; rr < 3; rr += 1) {
      for (var cc = 0; cc < 5; cc += 1) {
        var isY = has(y, rr, cc), isR = has(r, rr, cc), origin = rr === row && cc === col;
        var cls = 'tactics-board-cell' + rangeClass(isY, isR, origin);
        var label = ['上', '中', '下'][rr] + '路，第' + (cc + 1) + '列' + (origin ? '，当前锚点' : '') + (isY ? '，Y布线' : '') + (isR ? '，R作用区' : '');
        html += mini ? '<i class="' + cls + '"></i>' : '<button type="button" class="' + cls + '" data-row="' + rr + '" data-col="' + cc + '" aria-label="' + label + '" aria-pressed="' + origin + '"><small>' + (rr + 1) + '/' + (cc + 1) + '</small>' + (isY || isR ? '<span>' + (isY && isR ? 'Y+R' : isY ? 'Y' : 'R') + '</span>' : '') + '</button>';
      }
    }
    return html;
  }
  function rangeGrid(card) {
    var y = points(card.Y), r = points(card.R), html = '';
    for (var row = -2; row <= 2; row += 1) {
      for (var col = -2; col <= 2; col += 1) {
        var isY = has(y, row, col), isR = has(r, row, col);
        html += '<i class="setup-range-cell' + (row === 0 && col === 0 ? ' origin' : isY && isR ? ' compound' : isY ? ' extend' : isR ? ' effect' : '') + '"></i>';
      }
    }
    return '<span class="setup-range" aria-hidden="true">' + html + '</span>';
  }
  function selected() { return byId(cards, state.id) || cards[0]; }
  function proposal() { return byId(proposals, state.id); }
  function activeCard() {
    var card = selected(), option = proposal();
    return window.GuobaoEngine.flylineCard(card,state.wire)||card;
  }
  function renderList() {
    var visible = cards.filter(function (card) {
      return (!state.query || (card.id + ' ' + card.name + ' ' + (card.model || '')).toLowerCase().indexOf(state.query) >= 0) && (state.type === 'all' || card.type === state.type) && (state.range === 'all' || state.range === 'effect' && (card.R || []).length || state.range === 'candidate' && byId(proposals, card.id));
    });
    el('list-count').textContent = visible.length + ' / ' + cards.length;
    el('card-list').innerHTML = visible.length ? visible.map(function (card) {
      return '<button type="button" class="tactics-card-option" data-card="' + esc(card.id) + '" aria-pressed="' + (state.id === card.id) + '"><small>' + esc(card.id) + '</small><span>' + esc(card.name) + '<em>' + esc(card.typeLabel || (data.typeLabels || {})[card.type] || card.type) + ' / Y ' + (card.Y || []).length + ' · R ' + (card.R || []).length + '</em></span>' + (byId(proposals, card.id) ? '<b>候选</b>' : '') + '</button>';
    }).join('') : '<p class="tactics-empty">没有符合条件的卡牌。</p>';
  }
  function renderDetail() {
    var card = selected();if(['c04','c08'].indexOf(card.id)<0)state.wire='';var active = activeCard(), option = proposal();
    el('wire-mode').disabled=['c04','c08'].indexOf(card.id)<0;el('wire-mode').value=state.wire;
    var ability = window.CardCopy ? window.CardCopy.text(active) : '';
    if (!option) state.candidate = false;
    el('mode-current').setAttribute('aria-pressed', !state.candidate);
    el('mode-candidate').setAttribute('aria-pressed', state.candidate);
    el('mode-candidate').disabled = !option;
    el('mode-candidate').title = option ? '仅投影范围候选，尚未配平' : '这张卡没有范围候选';
    el('card-detail').innerHTML = '<p class="tactics-mode-note' + (state.candidate ? ' is-candidate' : '') + '">' + (state.candidate ? esc(option.name) + ' / 候选 · 未配平' : '现行') + '</p>' +
      '<div class="setup-card-preview tactics-device" role="img" aria-label="' + esc(card.name) + '，' + (state.candidate ? '候选' : '现行') + '5乘5范围，' + (state.facing === 1 ? '朝右' : '朝左') + '"><div class="setup-card-art"><img src="' + esc(card.art) + '" alt="">' + rangeGrid(active) + '</div>' + window.CardUI.footer(active) + '</div>' +
      '<div class="tactics-card-heading"><h3>' + esc(card.name) + '</h3><span>' + esc(card.id) + ' / ' + esc(card.typeLabel) + '</span></div>' +
      (ability ? '<p class="tactics-effect">' + esc(ability) + '</p>' : '');
  }
  function renderProjection() {
    var card = activeCard(), s = stats(card, state.row, state.col), names = ['上路', '中路', '下路'];
    var option = proposal();
    el('projection-context').textContent = card.name + ' / ' + (state.candidate && option ? (option.name || card.name) + ' · 候选未配平' : '现行');
    el('projection-context').classList.toggle('is-candidate', state.candidate && !!option);
    el('projection-board').innerHTML = grid(card, state.row, state.col, false);
    el('face-right').setAttribute('aria-pressed', state.facing === 1);
    el('face-left').setAttribute('aria-pressed', state.facing === -1);
    el('projection-stats').innerHTML = '<div><b>' + s.y + ' / ' + (card.Y || []).length + '</b><span>有效 Y 布线</span></div><div><b>' + s.r + ' / ' + (card.R || []).length + '</b><span>有效 R 作用</span></div><div><b>' + s.out + '</b><span>越界格</span></div>';
    el('comparison-column').textContent = '第 ' + (state.col + 1) + ' 列';
    el('lane-comparison').innerHTML = names.map(function (name, row) {
      var lane = stats(card, row, state.col);
      return '<figure class="tactics-lane"><figcaption>' + name + (state.row === row ? ' / 当前' : '') + '</figcaption><div class="tactics-board" role="img" aria-label="' + name + '第' + (state.col + 1) + '列：有效布线' + lane.y + '格，作用区' + lane.r + '格，越界' + lane.out + '格">' + grid(card, row, state.col, true) + '</div><p>Y ' + lane.y + ' · R ' + lane.r + '<br>越界 ' + lane.out + ' 格</p></figure>';
    }).join('');
  }
  function render() { renderList(); renderDetail(); renderProjection(); }
  if (!cards.length || !window.CardUI) { el('card-detail').innerHTML = '<p class="tactics-empty">卡牌数据未就绪，请检查本地 data.js 与 card-ui.js。</p>'; return; }
  if (!byId(cards, state.id)) state.id = byId(cards, 'c05') ? 'c05' : cards[0].id;
  if (!proposal()) state.candidate = false;
  el('card-list').addEventListener('click', function (event) { var button = event.target.closest('[data-card]'); if (!button) return; state.id = button.getAttribute('data-card'); if (!proposal()) state.candidate = false; render(); var selectedButton = el('card-list').querySelector('[data-card="' + state.id + '"]'); if (selectedButton) selectedButton.focus({ preventScroll: true }); });
  el('card-search').addEventListener('input', function () { state.query = this.value.trim().toLowerCase(); renderList(); });
  el('type-filter').addEventListener('change', function () { state.type = this.value; renderList(); });
  el('range-filter').addEventListener('change', function () { state.range = this.value; renderList(); });
  el('wire-mode').addEventListener('change',function(){state.wire=this.value;renderDetail();renderProjection();});
  el('mode-current').addEventListener('click', function () { state.candidate = false; renderDetail(); renderProjection(); });
  el('mode-candidate').addEventListener('click', function () { if (!proposal()) return; state.candidate = true; renderDetail(); renderProjection(); });
  el('face-right').addEventListener('click', function () { state.facing = 1; renderDetail(); renderProjection(); });
  el('face-left').addEventListener('click', function () { state.facing = -1; renderDetail(); renderProjection(); });
  el('projection-board').addEventListener('click', function (event) { var button = event.target.closest('[data-row]'); if (!button) return; state.row = Number(button.getAttribute('data-row')); state.col = Number(button.getAttribute('data-col')); renderProjection(); el('projection-board').querySelector('[data-row="' + state.row + '"][data-col="' + state.col + '"]').focus({ preventScroll: true }); });
  el('projection-board').addEventListener('keydown', function (event) {
    var move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key], button = event.target.closest('[data-row]');
    if (!move || !button) return;
    event.preventDefault();
    var row = Math.max(0, Math.min(2, Number(button.getAttribute('data-row')) + move[0])), col = Math.max(0, Math.min(4, Number(button.getAttribute('data-col')) + move[1]));
    el('projection-board').querySelector('[data-row="' + row + '"][data-col="' + col + '"]').focus();
  });
  render();
})();
