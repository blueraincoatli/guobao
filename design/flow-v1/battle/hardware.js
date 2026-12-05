(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  var NS = 'http://www.w3.org/2000/svg';

  function svg(markup, className) {
    var node = document.createElementNS(NS, 'svg');
    node.setAttribute('class', className);
    node.setAttribute('viewBox', '0 0 100 140');
    node.setAttribute('preserveAspectRatio', 'none');
    node.setAttribute('aria-hidden', 'true');
    node.setAttribute('focusable', 'false');
    node.innerHTML = markup;
    return node;
  }

  function screw(x, y) {
    return '<g class="hw-screw" transform="translate(' + x + ' ' + y + ')"><circle r="1.7"/><path d="M-1 -.6 L1 .6"/></g>';
  }

  function socket(x, y, idle) {
    return '<g class="hw-port'+(idle?' hw-port-idle':'')+'">'+window.CardUI.socketMarkup(x,y,1,idle)+'</g>';
  }

  function base(level, occupied) {
    var ports = window.CardUI.socketLayout(level).map(function(y){return [50,70+y];});
    var body = '<path class="hw-chassis" d="M12 2 H78 L98 22 V120 L83 138 H15 L2 125 V14 Z"/>' +
      '<path class="hw-bevel" d="M14 6 H76 L94 24 V118 L81 134 H17 L6 123 V16 Z"/>' +
      '<path class="hw-upper-plate" d="M15 10 H73 L89 26 V35 H79 L72 28 H28 L20 36 H11 V18 Z"/>' +
      '<path class="hw-lower-plate" d="M11 105 H24 L33 114 H70 L80 104 H89 V117 L78 130 H21 L11 120 Z"/>' +
      '<path class="hw-inset" d="M27 31 H72 L84 43 V99 L69 111 H31 L16 98 V44 Z"/>' +
      '<g class="hw-trace"><path d="M9 27 V53 L19 63 V84 L10 93 V111 M91 33 V57 L81 67 V91 L90 100 V114"/>' +
      '<path d="M13 25 V50 L23 60 V88 L14 97 M87 29 V54 L77 64 V94 L86 103"/>' +
      '<path d="M28 13 H65 L78 26 M27 127 H64 L76 115 M25 17 H61 L70 26 M29 123 H61 L71 113"/></g>' +
      '<g class="hw-bus"><path d="M5 44 H10 M5 48 H10 M5 52 H10 M5 88 H10 M5 92 H10 M5 96 H10 M90 42 H95 M90 46 H95 M90 50 H95 M90 88 H95 M90 92 H95 M90 96 H95"/></g>' +
      '<g class="hw-chip"><path d="M22 20 H37 V26 H22 Z M63 116 H78 V122 H63 Z"/>' +
      '<path class="hw-chip-pins" d="M24 18 V20 M28 18 V20 M32 18 V20 M35 18 V20 M65 122 V125 M69 122 V125 M73 122 V125 M76 122 V125"/></g>' +
      '<g class="hw-rivets">' + screw(13, 13) + screw(85, 28) + screw(14, 119) + screw(81, 126) + '</g>' +
      '<g class="hw-meter"><path d="M40 13 H43 M46 13 H49 M52 13 H55 M58 13 H61"/><path d="M27 119 H30 M33 119 H36 M39 119 H42"/></g>';
    if (!occupied) {
      ports.forEach(function (point, i) {
        var left = i % 2 === 0;
        var x = point[0], y = point[1];
        body += '<path class="hw-feed" d="M' + (left ? 15 : 85) + ' ' + (y - 17) + ' H' + (left ? x - 18 : x + 18) + ' L' + (left ? x - 10 : x + 10) + ' ' + (y - 9) + '"/>';
        body += socket(x, y, level === 0);
      });
      body += '<path class="hw-status" d="M35 132 H65"/><path class="hw-status-ticks" d="M39 130 V134 M45 130 V134 M51 130 V134 M57 130 V134 M63 130 V134"/>';
    }
    return svg(body, 'slot-hardware');
  }

  function cardFrame() {
    return svg('<path class="hw-card-outer" d="M1 12 V1 H92 L99 9 V132 L92 139 H8 L1 132 V26"/>' +
      '<path class="hw-card-inner" d="M4 24 V14 L14 4 H90 L96 11 V129 L90 136 H10 L4 130 V106"/>' +
      '<path class="hw-card-fold" d="M92 1 V9 H99 M99 132 H92 V139 M1 113 H4 M1 117 H4 M1 121 H4"/>' +
      '<path class="hw-card-circuit" d="M8 28 V66 L5 70 V103 M92 34 V74 L95 78 V112 M9 130 H25 L29 134 H61 M38 7 H62 L68 13 H76"/>' +
      '<path class="hw-card-ticks" d="M7 42 H9 M7 47 H9 M7 52 H9 M91 88 H93 M91 93 H93 M91 98 H93 M40 4 V7 M45 4 V7 M50 4 V7 M55 4 V7 M60 4 V7"/>' +
      '<circle class="hw-card-led" cx="8" cy="108" r="1.4"/><circle class="hw-card-led" cx="91" cy="29" r="1.3"/>', 'card-hardware');
  }

  function decorateCards(root) {
    root.querySelectorAll('.field-card, .card-face').forEach(function (card) {
      if (!card.querySelector('.card-hardware')) card.appendChild(cardFrame());
    });
  }

  function decorateBoard(board) {
    board.querySelectorAll('.slot').forEach(function (slot) {
      if (slot.querySelector('.slot-hardware')) return;
      var pips = slot.querySelector('.ground-pips');
      var level = pips ? Math.min(3, pips.querySelectorAll('i').length) : 0;
      slot.setAttribute('data-hw-level', String(level));
      slot.insertBefore(base(level, slot.classList.contains('occupied')), slot.firstChild);
    });
    decorateCards(board);
  }

  function observeRoot(id, decorate, stableHand) {
    var root = document.getElementById(id);
    if (!root) return;
    decorate(root);
    if (typeof MutationObserver === 'undefined') return;
    // 稳定手牌只替换按钮内的卡面；忽略装饰自身的子节点，避免反复处理SVG。
    new MutationObserver(function (records) {
      if (records.some(function (record) { return record.target === root || stableHand && record.target.classList.contains('hand-card'); })) decorate(root);
    }).observe(root, { childList: true, subtree: !!stableHand });
  }

  function init() {
    observeRoot('board', decorateBoard);
    observeRoot('hand', decorateCards, true);
    observeRoot('placement-ghost', decorateCards);
    observeRoot('sample-grid', decorateCards);
    var plane = document.getElementById('board-plane');
    if (plane) plane.classList.add('hardware-plane');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
