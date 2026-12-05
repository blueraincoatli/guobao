/* 硬件卡牌共用部件：侧边接头、绕背线缆与下方读数仓。 */
(function () {
  'use strict';
  var connectorSerial = 0;
  function escape(value) { return String(value).replace(/[&<>"']/g, function(c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  /* 手持接头和地面插座共用同一正面：八边钢圈、定位缺口、三角触点。 */
  function socketLayout(rank) { return rank >= 3 ? [-27.5, 0, 27.5] : rank === 2 ? [-17.5, 17.5] : [0]; }
  function socketMarkup(x, y, scale, idle) {
    return '<g class="interface-socket'+(idle?' is-idle':'')+'" data-interface-standard="gb-3pin-v1" transform="translate('+x+' '+y+') scale('+scale+')">'+
      '<path class="socket-shell" d="M-8 -12 H8 L13 -7 V7 L8 12 H-8 L-13 7 V-7Z"/>'+
      '<path class="socket-bevel" d="M-7 -10 H7 L11 -6 V6 L7 10 H-7 L-11 6 V-6Z"/>'+
      '<path class="socket-latch" d="M-9 -7 V-4 M9 4 V7 M-5 10 H5"/>'+
      '<circle class="socket-ring" r="8.5"/><circle class="socket-well" r="6.3"/>'+
      '<path class="socket-notch" d="M-1.4 -10.4 H1.4 V-6.2 H-1.4Z"/>'+
      '<g class="socket-contacts"><circle cx="0" cy="-2.5" r="1.15"/><circle cx="-2.6" cy="2.1" r="1.15"/><circle cx="2.6" cy="2.1" r="1.15"/></g></g>';
  }
  function ports(rank, type) {
    var serial='edge-metal-'+(++connectorSerial), nodes='';
    var defs='<defs><linearGradient id="'+serial+'" x1="0" y1="0" x2=".65" y2="1"><stop stop-color="#f7fbff"/><stop offset=".16" stop-color="#d5e0e8"/><stop offset=".31" stop-color="#8394a2"/><stop offset=".49" stop-color="#172832"/><stop offset=".58" stop-color="#647e90"/><stop offset=".72" stop-color="#ecf3f8"/><stop offset=".83" stop-color="#adbdc7"/><stop offset="1" stop-color="#3e5263"/></linearGradient></defs>';
    var mount='<path class="interface-mount-shadow" d="M-3 102 H3 L5 105 V133 L2 136 H-3Z"/><path class="interface-mount-rail" d="M-3 103 H1 L3 105 V132 L1 134 H-3Z" fill="url(#'+serial+')"/>'+
      '<path class="edge-rail-seam" d="M1 104 V133"/><path class="edge-feed-guide" d="M-2 105 V132"/>';
    var cable='<path class="harness-route" d="M0 104 Q-4 104 -4 108 V129 Q-4 133 0 133"/>';
    var straps=[108,120,131].map(function(y){return '<g class="edge-cable-strap" transform="translate(0 '+y+')"><path d="M-6 -1.2 H-.5 L1 .3 V1.5 H-6Z"/><circle cx=".1" cy=".2" r=".55"/></g>';}).join('');
    var levels=socketLayout(rank).map(function(y){return 119+y*.4;});
    levels.slice(0,rank).forEach(function(y){
      nodes+='<g class="card-interface-port" data-mount-y="'+y+'" transform="translate(0 '+y+')">'+
        '<path class="edge-flange" d="M-3 -5.5 H1 L4 -3 V3 L1 5.5 H-3 L-5 3 V-3Z" fill="url(#'+serial+')"/>'+
        '<path class="edge-neck" d="M-8 -3.6 L-2 -4.4 V4.4 L-8 3.6Z" fill="url(#'+serial+')"/>'+
        '<path class="edge-collar-ribs" d="M-6 -4 V4 M-4 -4.2 V4.2"/>'+
        socketMarkup(-6.6,0,.4,false)+
        '<rect class="edge-led-bezel" x="-1.1" y="-4.2" width="3.2" height="4.4" rx=".8"/><rect class="edge-status-led" x="-.5" y="-3.6" width="2" height="3.2" rx=".45"/><path class="edge-led-core" d="M.5 -3.2 V-1.1"/>'+
        '<circle class="edge-flange-fastener" cx="1.2" cy="2.5" r=".75"/></g>';
    });
    var label = rank ? '需要' + rank + '级接口' : type === 'spell' ? '协议注入，无接口等级需求' : '热插拔，无接口等级需求';
    if (!rank) nodes='<g class="card-service-port"><path class="edge-flange" d="M-3 111 H1 L4 114 V125 L1 128 H-3 L-6 125 V114Z" fill="url(#'+serial+')"/><path class="edge-service-collar" d="M-8 113 L-3 112 V127 L-8 126 L-10 123 V116Z" fill="url(#'+serial+')"/><path class="edge-socket-recess" d="M-8.4 116 L-6 115 V124 L-8.4 123Z"/><path class="edge-gold-pins" d="M-8 117 H-6.6 M-8 119 H-6.6 M-8 121 H-6.6"/><path class="edge-status-led" d="M1 116 V119"/></g>';
    return '<span class="card-interfaces" data-level="'+rank+'" role="img" aria-label="'+label+'"><svg viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true" focusable="false">'+defs+mount+'<g class="interface-cable-back">'+cable+'</g><g class="interface-cable">'+cable+'</g><g class="interface-cable-highlight">'+cable+'</g>'+straps+nodes+'</svg></span>';
  }
  function footer(card) {
    var value = card.type === 'spell' ? '<span class="card-value card-protocol-value" aria-label="协议">I/O</span>' : '<b class="card-value power-number" aria-label="威力'+card.power+'">'+card.power+'</b>';
    return '<span class="device-enclosure" aria-hidden="true"></span>'+ports(card.rank,card.type)+'<div class="card-readout" data-card-type="'+card.type+'"><span class="card-name">'+escape(card.name)+'</span>'+value+'</div>';
  }
  window.CardUI = { ports: ports, footer: footer, socketLayout: socketLayout, socketMarkup: socketMarkup };
})();
