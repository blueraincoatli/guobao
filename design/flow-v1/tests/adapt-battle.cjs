// 将独立牌局样稿复制为流程专用版本；不修改原样稿。
const fs = require('node:fs');
const path = require('node:path');
const base = path.resolve(__dirname, '..');
const source = path.resolve(base, '../battle-v1');
let html = fs.readFileSync(path.join(source,'index.html'),'utf8').replaceAll('assets/','../assets/');
html=html.replace('<script src="preview.js" defer></script>','<script src="../data.js" defer></script>\n  <script src="../card-ui.js" defer></script>\n  <script src="../card-copy.js" defer></script>\n  <script src="preview.js" defer></script>\n  <script src="placement.js" defer></script>\n  <script src="bridge.js" defer></script>\n  <script src="hardware.js" defer></script>');
html=html.replace('<link rel="stylesheet" href="style.css">','<link rel="stylesheet" href="style.css">\n  <link rel="stylesheet" href="../hud.css">\n  <link rel="stylesheet" href="hardware.css">\n  <link rel="stylesheet" href="placement.css">\n  <link rel="stylesheet" href="../card-ui.css">\n  <link rel="stylesheet" href="../device-card.css">');
html=html.replace('<link rel="stylesheet" href="../device-card.css">','<link rel="stylesheet" href="../device-card.css">\n  <link rel="stylesheet" href="team-colors.css">\n  <link rel="stylesheet" href="effect-language.css">');
html=html.replace('<script src="hardware.js" defer></script>','<script src="hardware.js" defer></script>\n  <script src="effect-language.js" defer></script>');
html=html.replace('class="board-underbar">','class="board-underbar"><span class="bus-hud" aria-hidden="true">I/O LINK <i></i> 03-BUS / 15-NODE</span>');
html=html.replace('>卡面</button>','>方向对照</button>').replace('id="samples-title">卡面','id="samples-title">方向对照').replace('<button class="quiet-button" id="reset"','<button class="quiet-button" id="side-toggle" type="button">林烬 →</button>\n        <button class="quiet-button" id="reset"');
html=html.replace('<button type="button" class="quiet-button" id="sample-mirror" aria-pressed="false">镜像</button>','<span class="sample-direction-note">左方 → / ← 右方 · 自动朝向</span>');
html=html.replace('<small>视觉样稿</small>','<small>示例牌局</small>');
html=html.replace('<nav class="top-actions" aria-label="样稿操作">','<nav class="top-actions" aria-label="样稿操作"><a class="quiet-button battle-help-link" href="../help.html#battle" target="_blank">帮助</a>').replace('<span class="sample-direction-note">左方 → / ← 右方 · 自动朝向</span>','');
fs.writeFileSync(path.join(base,'battle/index.html'),html);
let css=fs.readFileSync(path.join(source,'style.css'),'utf8').replaceAll('assets/','../assets/');
css+='\n/* 流程版：保留原场景投影，只补充自动方向与审阅状态。 */\n.game{min-height:calc(100svh - 96px);grid-template-rows:48px minmax(400px,1fr) var(--hand-row-height) 30px}.topbar{grid-template-columns:1fr 1.3fr}.topbar>.wordmark{display:none}.match-title{justify-content:flex-start;letter-spacing:.28em}.top-actions{gap:14px}.field-card>.art-grid{position:absolute;top:0;left:0;width:100%;height:auto;aspect-ratio:1;pointer-events:none;--art-image:none}.field-card>.art-grid .art-cell:before{display:none}.field-card>.art-grid .art-cell{border-color:#f5ecd33b}.field-card>.art-grid .art-cell.is-self:after{border-width:1px}.field-card>.art-grid .art-cell.is-y:after{border-width:1px}.field-card>.art-grid .art-cell.is-r:after{border-width:1px}.field-power,.field-name{z-index:5}.samples-dialog{width:min(1020px,calc(100% - 32px))}.sample-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}.sample-direction-note{color:var(--muted);font-size:11px}.sample-direction{display:block;font-size:11px;color:var(--warm);margin-bottom:8px;letter-spacing:.12em}.sample-wrap[data-side="1"] .sample-direction{color:var(--cool)}.hand-dock[data-side="1"]{--warm:var(--cool)}.hand-dock[data-side="1"] .hand-card.is-selected{filter:drop-shadow(0 0 8px #7ed9df55)}.top-actions button[aria-pressed="true"]{color:var(--cool)}.sample-wrap .card-face{max-width:200px;margin:auto}.sample-wrap .card-name{font-size:23px}.sample-wrap .sample-effect{min-height:38px}.page-footer{justify-content:flex-start}\n@media(max-width:760px){.game{grid-template-rows:46px minmax(390px,1fr) var(--hand-row-height) 36px}.topbar{grid-template-columns:1fr auto}.match-title{font-size:10px;letter-spacing:.1em;gap:5px}.match-title i{display:none}.top-actions{gap:8px}.quiet-button{font-size:10px;padding:10px 2px}.sample-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.samples-dialog{padding:18px}.samples-heading{margin-bottom:15px}.sample-direction-note{font-size:9px;max-width:135px}.sample-wrap .card-name{font-size:19px}.sample-legend{gap:8px;flex-wrap:wrap}.page-footer small{font-size:9px}}\n';
css+='\n@media(min-width:1130px){:root{--plane-width:clamp(690px,50.3vw,1000px);--hand-width:clamp(108px,7.65vw,146px)}.game{min-height:100svh}}\n';
fs.writeFileSync(path.join(base,'battle/style.css'),css);
let js=fs.readFileSync(path.join(source,'preview.js'),'utf8').replaceAll('assets/','../assets/');
js=js.replace('var selected = null;', 'var activeSide = 0;\n  var selected = null;');
js=js.replace('var initialBoard = makeBoard();','var initialBoard = makeBoard();\n  if (typeof window !== "undefined" && window.FlowData) window.FlowData.cards.forEach(function (c) { CARDS[c.id] = Object.assign({}, CARDS[c.id] || {}, c, { art: "../" + c.art, effect: window.CardCopy.text(c), shortEffect: window.CardCopy.text(c) }); });');
js=js.replace("var TYPE_NAMES = { unit: '单位', spell: '法术', replace: '献祭', summon: '召唤' };","var TYPE_NAMES = { unit: '配件', spell: '协议', replace: '换装', summon: '禁装' };");
const faceBegin=js.indexOf('  function cardFace('),faceEnd=js.indexOf('  function currentView()',faceBegin);
js=js.slice(0,faceBegin)+`  function cardFace(card, mirror) {
    return '<div class="card-face type-'+card.type+'" data-cid="'+card.id+'">'+
      '<div class="card-art" style="--art-image:url(\\\''+card.art+'\\\')"><img src="'+card.art+'" alt="" draggable="false">'+rangeGrid(card,!!mirror)+'</div>'+
      '<span class="card-model">'+(card.model?card.model.split(' ')[0]:card.id.toUpperCase())+'</span>'+window.CardUI.footer(card)+'</div>';
  }
`+js.slice(faceEnd);
js=js.replace('cardFace(card, false)','cardFace(card, activeSide === 1)');
js=js.replaceAll('HAND[selected], pickedTile, 0','HAND[selected], pickedTile, activeSide');
js=js.replaceAll('CARDS[HAND[selected]], index, 0','CARDS[HAND[selected]], index, activeSide');
js=js.replaceAll('CARDS[HAND[selected]], pickedTile, 0','CARDS[HAND[selected]], pickedTile, activeSide');
js=js.replace('var hand = document.getElementById(\'hand\');', 'var hand = document.getElementById(\'hand\');\n    document.querySelector(".hand-dock").dataset.side = String(activeSide);\n    document.querySelector(".hand-dock").setAttribute("aria-label", FIGHTERS.filter(function(f){return f.id === selectedFighters[activeSide];})[0].name + "的五张示例手牌");\n    document.querySelector(".opponent-hand").setAttribute("aria-label", FIGHTERS.filter(function(f){return f.id === selectedFighters[1-activeSide];})[0].name + "的五张隐藏手牌");');
js=js.replace("'<b class=\"field-power\">'", "'<b class=\"field-power\">'");
// 场上覆盖层根据卡牌所有者，绝不根据地盘所有者。
js=js.replace("'<b class=\"field-power\">'", "'<b class=\"field-power\">'");
js=js.replace("draggable=\"false\"><b class=\"field-power\">' + displayedCard.power + '</b><span class=\"field-name\">' + meta.name + '</span></span>'", "draggable=\"false\">' + rangeGrid(CARDS[displayedCard.cid], displayedCard.owner === 1) + window.CardUI.footer(Object.assign({},CARDS[displayedCard.cid],{power:displayedCard.power})) + '</span>'");
const begin=js.indexOf('  function renderSamples() {');
const end=js.indexOf('  function setFighter(',begin);
js=js.slice(0,begin)+`  function renderSamples() {
    if (!mounted) return;
    var root = document.getElementById('sample-grid');
    root.innerHTML = '<div class="sample-legend"><span><i class="legend-self"></i>原点</span><span><i class="legend-y"></i>拓展</span><span><i class="legend-r"></i>技能</span><span><i class="legend-both"></i>复合</span></div>' +
      ['c03','c11','s01','u01'].map(function(id) { return [0,1].map(function(side) { return '<figure class="sample-wrap" data-side="'+side+'"><b class="sample-direction">'+(side===0?'左方 →':'← 右方')+'</b>'+cardFace(CARDS[id],side===1)+'<figcaption><span class="sample-type">'+TYPE_NAMES[CARDS[id].type]+'</span><p class="sample-effect">'+(CARDS[id].shortEffect || '')+'</p></figcaption></figure>'; }).join(''); }).join('');
    watchAssets(root);
  }
  function setSide(side) {
    activeSide=side===1?1:0;clearSelection();
    document.getElementById('side-toggle').textContent=FIGHTERS.filter(function(f){return f.id===selectedFighters[activeSide];})[0].name+(activeSide===0?' →':' ←');
    document.getElementById('side-toggle').setAttribute('aria-pressed',String(activeSide===1));
    document.querySelector('.turn-indicator').setAttribute('aria-label',FIGHTERS.filter(function(f){return f.id===selectedFighters[activeSide];})[0].name+'行动');
    return activeSide;
  }
`+js.slice(end);
js=js.replace('getState: function () { return { selected:', 'setSide: setSide, renderSamples: renderSamples,\n    getState: function () { return { activeSide: activeSide, selected:');
js=js.replace("  document.getElementById('sample-mirror').addEventListener('click', function () { sampleMirror = !sampleMirror; this.setAttribute('aria-pressed', String(sampleMirror)); renderSamples(); });", "  document.getElementById('side-toggle').addEventListener('click', function () { setSide(1-activeSide); });");
js=js.replaceAll('阵地','接口').replaceAll('拓地','布线').replaceAll('威力','威力').replaceAll('>拓展</span>','>布线</span>').replaceAll('>技能</span>','>作用</span>');
const previewTarget=path.join(base,'battle/preview.js');
if(fs.existsSync(previewTarget)&&fs.readFileSync(previewTarget,'utf8').includes('function commitAt(')){console.log('保留现有本地落牌与拖动预览实现。');}
else fs.writeFileSync(previewTarget,js);
console.log('已复制最新牌局并适配流程与自动镜像');
