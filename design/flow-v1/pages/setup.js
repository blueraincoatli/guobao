(function () {
  'use strict';
  var closeActiveInspector=null;
  // 宽屏在牌组下方提交，窄屏在吸顶栏提交。转屏时移动同一个勾选框，保留本局选择。
  const compactSetup=window.matchMedia('(max-width:760px), (max-height:610px)');
  function placeRankedChoice(choice) {
    if (!choice) return;
    const page=choice.closest('.deck-builder') || document.querySelector('.deck-builder');
    const start=page?.querySelector(compactSetup.matches?'.setup-mobile-bar [data-action="start"]':'.setup-equipped-footer .setup-start');
    if(start){
      const focus=choice.contains(document.activeElement);
      start.before(choice);
      if(focus)choice.querySelector('input').focus({preventScroll:true});
    }
  }
  compactSetup.addEventListener('change',()=>placeRankedChoice(document.querySelector('.setup-ranked')));
  document.addEventListener('click',function(event){
    if(closeActiveInspector&&window.Flow&&Flow.getRoute()==='setup'&&!event.target.closest('.setup-card-select,.setup-inspector,.deck-comparison,button,input,select,a,summary'))closeActiveInspector(false);
  });

  var TYPE_NAMES = { unit: '配件', spell: '协议', replace: '换装', summon: '禁装' };
  var RARITY_NAMES = { common: '普通', rare: '稀有', epic: '史诗' };
  var FALLBACK_ART = { unit: 'assets/parts-step.png', spell: 'assets/parts-boost.png', replace: 'assets/parts-replace.png', summon: 'assets/parts-overdrive.png' };
  var warmCards=[];
  window.Flow.preloadSetupCards=function(){
    if(!Flow.threeSetup||warmCards.length)return;
    function warm(){
      if(warmCards.length)return;
      warmCards=Flow.data.cards.slice(0,12).map(function(card){var image=new Image();image.decoding='async';image.fetchPriority='low';image.src=CardCopy.setupArt(card,true);return image;});
    }
    if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:1500});else setTimeout(warm,200);
  };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (s) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s];
    });
  }
  function type(card) { return card.type || 'unit'; }
  function maxCopies(card) { return card.rar === 'epic' || type(card) === 'summon' ? 1 : 2; }
  function countCards(ids) {
    var counts = Object.create(null);
    ids.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
    return counts;
  }
  function inspect(ids, map) {
    var counts = countCards(ids), errors = [], low = 0, summons = 0;
    if (ids.length !== 15) errors.push('需要15张，当前' + ids.length + '张');
    Object.keys(counts).forEach(function (id) {
      var card = map[id];
      if (!card) { errors.push('有无法识别的卡牌'); return; }
      if (counts[id] > maxCopies(card)) errors.push(card.name + '超过同名上限' + maxCopies(card) + '张');
      if (type(card) === 'summon') summons += counts[id];
      if (type(card) === 'unit' && Number(card.rank) === 1) low += counts[id];
    });
    if (summons > 1) errors.push('禁装合计最多1张');
    return { counts: counts, errors: errors, low: low, summons: summons, valid: errors.length === 0 };
  }
  function range(card) {
    var yellow = (card.Y || []).map(function (p) { return p.join(','); });
    var cyan = (card.R || []).map(function (p) { return p.join(','); });
    var html = '';
    for (var row = 0; row < 5; row += 1) {
      for (var col = 0; col < 5; col += 1) {
        var key = [row - 2, col - 2].join(',');
        var y = yellow.indexOf(key) >= 0, r = cyan.indexOf(key) >= 0;
        var cls = row === 2 && col === 2 ? ' origin' : y && r ? ' compound' : y ? ' extend' : r ? ' effect' : '';
        html += '<i class="setup-range-cell' + cls + '"></i>';
      }
    }
    return '<span class="setup-range" aria-hidden="true">' + html + '</span>';
  }
  function describeRange(points) {
      return points.length ? points.map(function (p) {
        return (p[0] < 0 ? '上' + Math.abs(p[0]) : p[0] > 0 ? '下' + p[0] : '') + (p[1] < 0 ? '左' + Math.abs(p[1]) : p[1] > 0 ? '右' + p[1] : '') || '原点';
      }).join('、') : '无';
    }
  function rangeText(card) {
    return '标准朝右。布线：' + describeRange(card.Y || []) + '；作用区：' + describeRange(card.R || []) + '。';
  }
  function preview(card, thumbnail, eager) {
    if (window.Flow.threeSetup) {
      var label = card.name + '，接口 ' + card.rank + (type(card) === 'spell' ? '，协议' : '，威力 ' + card.power);
      return '<img class="setup-card-preview setup-device' + (thumbnail ? ' setup-thumb' : '') +
        '" data-cid="' + esc(card.id) + '" width="'+(thumbnail?210:360)+'" height="'+(thumbnail?266:504)+'" decoding="async" ' +
        (thumbnail ? 'loading="'+(eager?'eager':'lazy')+'" ' : '') + 'src="' + esc(CardCopy.setupArt(card,thumbnail)) +
        '" alt="' + esc(label) + '">';
    }
    return '<div class="setup-card-preview type-' + type(card) + (card.rar === 'epic' ? ' is-epic' : '') + (thumbnail ? ' setup-thumb' : '') + '" data-cid="' + esc(card.id) + '">' +
      '<div class="setup-card-art"><img src="' + esc(card.art || FALLBACK_ART[type(card)] || FALLBACK_ART.unit) + '" alt="' + (thumbnail ? '' : esc(card.name) + '部件示意') + '">' + range(card) + '</div>' + window.CardUI.footer(card) + '</div>';
  }

  window.FlowPages.setup = function (root) {
    var flow = window.Flow, data = flow.data;
    var cards = data.cards || [], fighters = data.fighters || [], decks = data.decks || [];
    var map = Object.create(null);
    cards.forEach(function (card) { map[card.id] = card; });
    if (!fighters.length || !decks.length || !cards.length) {
      root.innerHTML = '<div class="screen-inner setup-page"><h1 class="page-title">装配资料未就绪</h1><button class="btn" data-action="home">返回首页</button></div>';
      root.querySelector('button').onclick = function () { flow.go('home'); };
      return;
    }
    function currentDeck() { return decks.filter(function (d) { return d.id === flow.state.deck; })[0] || decks[0]; }
    function currentFighter() { return fighters.filter(function (f) { return f.id === flow.state.fighter; })[0] || fighters[0]; }
    if (!Array.isArray(flow.state.cards) || (!flow.state.cards.length && !flow.state.setupInitialized)) {
      flow.update({ cards: currentDeck().cards.slice(), setupInitialized: true });
    }
    var restored=flow.state.setupEditorRestore;delete flow.state.setupEditorRestore;
    var selected = restored&&map[restored.selected]?restored.selected:flow.state.cards[0] || cards[0].id;
    var filter = restored?restored.filter:'all', query = restored?restored.query:'', notice = restored?'已恢复离开商店前的组牌草稿。':'', showDeck = !!(restored&&restored.showDeck);
    var selectedScope = restored?restored.selectedScope:'pool';
    var inspectorOpen = !!(restored&&restored.inspectorOpen), pinned = restored&&map[restored.pinned]?restored.pinned:null;
    const compareOwned=flow.state.campaign && map[flow.state.compareOwned];
    delete flow.state.compareOwned;
    if(compareOwned){pinned=compareOwned.id;showDeck=true;notice='选择当前牌组中的一张牌，与「'+compareOwned.name+'」比较。';}
    if (!flow.state.setupDrafts) flow.update({ setupDrafts: {} });
    var unlocked=null,credits=0;
    function refreshCollection(){if(flow.state.campaign){var archive=GuobaoProfile.campaign();unlocked=new Set(GuobaoCampaign.owned(archive));credits=GuobaoCampaign.balance(archive);}else{unlocked=null;credits=0;}}
    function draftKey() { return flow.state.setupCustom ? 'custom' : flow.state.deck; }
    function savedSlots(){return flow.state.campaign?GuobaoProfile.campaign().slots:flow.state.namedDecks||Array(6).fill(null);}
    function activeSlot(){return flow.state.campaign?GuobaoProfile.campaign().slot:flow.state.activeDeck;}
    function assemblyName() { var slot=savedSlots()[activeSlot()];return slot?slot.name:flow.state.setupCustom ? '自选牌组' : currentDeck().title; }
    function isLocked(card){if(!flow.state.campaign)return false;if(!unlocked)refreshCollection();return !unlocked.has(card.id);}
    function rememberDraft() {
      var drafts = Object.assign({}, flow.state.setupDrafts);
      drafts[draftKey()] = flow.state.cards.slice();
      var patch={setupDrafts:drafts};
      if(!flow.state.campaign && flow.state.namedDecks && flow.state.namedDecks[flow.state.activeDeck]){
        patch.namedDecks=flow.state.namedDecks.slice();
        patch.namedDecks[flow.state.activeDeck]=Object.assign({},patch.namedDecks[flow.state.activeDeck],{cards:flow.state.cards.slice()});
      }
      flow.update(patch);
      if(flow.state.campaign){
        try{GuobaoProfile.updateCampaign(function(c){c.slots[c.slot].cards=flow.state.cards.slice();});flow.state.campaignSaveFailed=false;}
        catch(error){flow.state.campaignSaveFailed=true;notice=error.message;}
      }
    }
    rememberDraft();
    function addReason(card, report) {
      if(isLocked(card))return '尚未解锁，请到商店购买';
      if (flow.state.cards.length >= 15) return '已满15张，先移除一张';
      if ((report.counts[card.id] || 0) >= maxCopies(card)) return '同名已达' + maxCopies(card) + '张上限';
      if (type(card) === 'summon' && report.summons >= 1) return '禁装合计最多1张';
      return '';
    }
    function detail(card, report) {
      var model = '<div class="setup-model"><span><small>MODULE / </small>' + esc(card.model || card.id.toUpperCase()) + '</span><strong class="setup-rarity rarity-'+esc(card.rar)+'">'+esc(RARITY_NAMES[card.rar] || card.rar)+'</strong></div>';
      return '<aside class="setup-detail" aria-label="卡牌详情">' +
        '<div class="setup-section-label"><span>03 / 模块检视</span><span>' + esc(card.id.toUpperCase()) + '</span></div>' +
        preview(card, false) +
        model +
        (CardCopy.text(card) ? '<p class="setup-card-effect">' + esc(CardCopy.text(card)) + '</p>' : '') +
        '<div class="setup-range-legend"><span><i class="origin"></i>原点</span><span><i class="extend"></i>布线</span><span><i class="effect"></i>作用区</span><span><i class="compound"></i>复合</span></div>' +
        '<span class="setup-sr-only">' + esc(rangeText(card)) + '</span>' +
        '<div class="setup-detail-actions"><button class="btn" data-action="remove" data-id="' + esc(card.id) + '" data-focus="detail-remove" ' + (!(report.counts[card.id] > 0) ? 'disabled' : '') + ' aria-label="移除一张' + esc(card.name) + '">移除</button>' +
        '<span>' + (report.counts[card.id] || 0) + ' / ' + maxCopies(card) + '</span><button class="btn" data-action="add" data-id="' + esc(card.id) + '" data-focus="detail-add" ' + (addReason(card, report) ? 'disabled' : '') + ' title="' + esc(addReason(card, report) || '加入一张') + '">加入</button></div>' +
        '<p class="setup-limit-note">' + esc(addReason(card, report)) + '</p><a class="setup-help-link" href="help.html#card-' + esc(card.id) + '" target="_blank">详细规则</a></aside>';
    }

    function cardList(rows, report, scope) {
      return rows.map(function (c,index) {
        var number = report.counts[c.id] || 0, reason = addReason(c, report);
        var prefix = scope + '-';
        var locked=isLocked(c);
        return '<article class="setup-card-row' + (selected === c.id && selectedScope === scope ? ' is-selected' : '') + (number ? ' is-equipped' : '') + (locked?' is-locked':'') + '" role="listitem" data-card-id="' + esc(c.id) + '">' +
          '<button type="button" class="setup-card-select" data-action="inspect" data-scope="' + scope + '" data-id="' + esc(c.id) + '" data-focus="' + prefix + 'inspect-' + esc(c.id) + '" aria-label="' + esc(c.name + (locked?'，尚未解锁，查看购买说明。':'，已装入' + number + '张。') + rangeText(c) + ' 查看详情') + '">' + preview(c, true,index<12) + (locked?'<span class="setup-lock-badge">未解锁</span>':'') + '<span class="setup-card-meta">' + esc(TYPE_NAMES[type(c)]) + '<small>' + esc(RARITY_NAMES[c.rar]) + '</small></span></button>' +
          '<div class="setup-quantity"><button type="button" data-action="remove" data-id="' + esc(c.id) + '" data-focus="' + prefix + 'remove-' + esc(c.id) + '" aria-label="移除一张' + esc(c.name) + '" ' + (!number ? 'disabled' : '') + '>−</button><span aria-label="已装入' + number + '张">' + number + '<small>张</small></span><button type="button" data-action="add" data-id="' + esc(c.id) + '" data-focus="' + prefix + 'add-' + esc(c.id) + '" aria-label="加入一张' + esc(c.name) + '" title="' + esc(reason || '加入一张') + '" ' + (reason ? 'disabled' : '') + '>+</button></div></article>';
      }).join('');
    }
    function comparison() {
      var first = map[pinned], second = map[selected], ids = flow.state.cards;
      var outgoing = selectedScope==='deck' && ids.includes(second.id) ? second : ids.includes(first.id) ? first : second;
      var incoming = outgoing === first ? second : first;
      var proposed = ids.slice(), index = proposed.indexOf(outgoing.id);
      if (index >= 0) proposed[index] = incoming.id;
      var report = flow.validateCards(proposed);
      if(flow.state.campaign && !GuobaoCampaign.owned(GuobaoProfile.campaign()).includes(incoming.id)){ report={valid:false,errors:['这张卡尚未解锁']}; }
      var dialog = document.createElement('dialog');
      dialog.className = 'deck-comparison';
      dialog.setAttribute('aria-label','卡牌对比');
      function column(card) {
        return '<article><h3>'+esc(card.name)+'</h3>'+preview(card,false)+'</article>';
      }
      function compareRow(label,left,right){
        return '<tr'+(left===right?' class="same-value"':'')+'><th scope="row">'+label+'</th><td>'+esc(left)+'</td><td>'+esc(right)+'</td></tr>';
      }
      const rows=[
        compareRow('接口需求',outgoing.rank,incoming.rank),
        compareRow('基础威力',type(outgoing)==='spell'?'—':outgoing.power,type(incoming)==='spell'?'—':incoming.power),
        compareRow('布线',describeRange(outgoing.Y||[]),describeRange(incoming.Y||[])),
        compareRow('作用范围',describeRange(outgoing.R||[]),describeRange(incoming.R||[])),
        compareRow('功能',CardCopy.text(outgoing),CardCopy.text(incoming))
      ].join('');
      var swap = index >= 0 && report.valid;
      dialog.innerHTML = '<header><h2>卡牌对比</h2><button class="btn text" data-compare-close>返回组牌</button></header>'+
        '<div class="compare-cards">'+column(outgoing)+column(incoming)+'</div>'+
        '<table class="compare-values"><caption>以向右出牌为准</caption><thead><tr><td></td><th scope="col">'+(index>=0?'换下 · ':'')+esc(outgoing.name)+'</th><th scope="col">'+(index>=0?'换入 · ':'')+esc(incoming.name)+'</th></tr></thead><tbody>'+rows+'</tbody></table>'+
        (index < 0 ? '' : '<footer><p>'+ (swap ? '换下「'+esc(outgoing.name)+'」，换上「'+esc(incoming.name)+'」。' : esc(report.errors.join('，'))) +
        '</p><button class="btn primary" data-compare-swap '+(swap?'':'disabled')+'>确认替换</button></footer>');
      root.querySelector('.deck-builder').appendChild(dialog);
      dialog.onclose=function(){dialog.remove();};
      dialog.querySelector('[data-compare-close]').onclick=function(){dialog.close();};
      var replace=dialog.querySelector('[data-compare-swap]');
      if(replace)replace.onclick=function(){
        if(!swap)return;
        dialog.close();
        flow.update({cards:proposed,setupInitialized:true});rememberDraft();
        window.GuobaoSound.play('socket');
        pinned=null;selected=incoming.id;inspectorOpen=true;
        notice='已用'+incoming.name+'替换'+outgoing.name;
        render('pool-inspect-'+incoming.id);
      };
      dialog.showModal();
    }
    function refreshInspector() {
      var host=root.querySelector('.setup-fighter'),old=root.querySelector('.setup-inspector');
      if(old)old.remove();
      host.classList.toggle('is-inspecting',inspectorOpen);
      root.querySelector('.setup-page').classList.toggle('has-setup-inspector',inspectorOpen);
      root.style.removeProperty('--setup-inspector-height');
      root.querySelectorAll('[data-action="inspect"]').forEach(function(button){
        var active=inspectorOpen&&button.dataset.id===selected&&button.dataset.scope===selectedScope;
        button.setAttribute('aria-pressed',String(active));
        button.closest('.setup-card-row').classList.toggle('is-selected',active);
      });
      if(!inspectorOpen)return;
      var card=map[selected]||cards[0],panel=document.createElement('section');
      panel.className='setup-inspector';panel.setAttribute('aria-label','卡牌检视');
      panel.innerHTML='<header class="setup-inspector-heading"><h2>'+esc(card.name)+'</h2><button type="button" data-action="close-inspector" aria-label="收起卡牌检视">收起</button></header>'+detail(card,inspect(flow.state.cards,map));
      if(isLocked(card)){
        var cost=GuobaoCampaign.price(card),hint=document.createElement('div');hint.className='setup-locked-note';hint.setAttribute('role','status');
        hint.innerHTML='<strong>尚未解锁，暂不能加入牌组</strong><p>在商店购买后即可使用。单人对战可赚取信用点。</p><button class="btn" data-action="shop" data-id="'+esc(card.id)+'">前往购买 · '+cost+' 信用点</button><small>余额 '+credits+' 信用点'+(credits<cost?' · 还差 '+(cost-credits):'')+'。往返商店会保留当前组牌草稿。</small>';
        panel.querySelector('.setup-inspector-heading').after(hint);
      }
      var pin=document.createElement('button');pin.type='button';pin.className='btn compare-pin';pin.dataset.action='pin';
      pin.textContent=pinned?'取消固定 · '+map[pinned].name:'固定这张牌作比较';
      pin.setAttribute('aria-pressed',String(!!pinned));
      (panel.querySelector('.setup-locked-note')||panel.querySelector('.setup-inspector-heading')).after(pin);
      if(pinned){var hint=document.createElement('p');hint.className='compare-hint';hint.textContent='点另一张牌，查看两张牌的差异。';pin.after(hint);}
      host.appendChild(panel);
      root.style.setProperty('--setup-inspector-height',Math.ceil(panel.getBoundingClientRect().height)+'px');
    }
    function closeInspector(restoreFocus) {
      if(!inspectorOpen)return;
      inspectorOpen=false;refreshInspector();
      if(restoreFocus){var opener=root.querySelector('[data-focus="'+selectedScope+'-inspect-'+selected+'"]');if(!opener||!opener.getClientRects().length)opener=root.querySelector(window.matchMedia('(max-width:760px)').matches&&showDeck?'#setup-equipped [data-action="new"]':'#setup-search');if(opener)opener.focus({preventScroll:true});}
    }
    closeActiveInspector=closeInspector;
    function render(focusKey, selection) {
      refreshCollection();
      var retainedImages=new Map();
      root.querySelectorAll('.setup-card-list img.setup-device').forEach(function(image){var key=image.getAttribute('src');if(!retainedImages.has(key))retainedImages.set(key,[]);retainedImages.get(key).push(image);});
      var fighter = currentFighter(), ids = flow.state.cards, report = inspect(ids, map);
      flow.threeSetup?.warmLineup?.(ids,fighter.id,!!flow.state.reducedMotion);
      if(flow.state.campaign&&ids.some(function(id){return map[id]&&isLocked(map[id]);})){report.valid=false;report.errors.push('牌组含未解锁卡牌，请先购买或移除。');}
      var rows = cards.filter(function (c) {
        return (filter === 'all' || type(c) === filter) && (!query || (c.name + ' ' + (c.model || '') + ' ' + c.id).toLowerCase().indexOf(query.toLowerCase()) >= 0);
      });
      var equipped = Object.keys(report.counts).map(function (id) { return map[id]; }).filter(Boolean);
      var oldList = root.querySelector('#setup-equipped .setup-card-list');
      var deckScroll = oldList ? oldList.scrollTop : restored&&restored.deckScroll||0;
      var oldPool = root.querySelector('#setup-pool .setup-card-list');
      var poolScroll = oldPool ? oldPool.scrollTop : restored&&restored.poolScroll||0;
      var seatTitle=flow.state.mode==='pvp'?'玩家'+(flow.state.setupSeat+1)+' · 赛前装配':flow.state.mode==='room'?(flow.threeSetup?(flow.threeSetup.playerSeat?'右席':'左席')+' · 赛前装配':'你的赛前装配'):'赛前装配';
      const story=flow.state.threeChallenge&&flow.state.story&&GuobaoStreet.bout(flow.state.story.hero,flow.state.story.index);
      if(story)seatTitle='第'+(story.index+1)+'战 · 对阵'+story.opponent.name;
      else if(flow.state.threeChallenge)seatTitle=(flow.state.campaign?'收藏征战':'全卡试打')+' · 对阵'+GuobaoChallenges[flow.state.challengeIndex].name;
      var startLabel=flow.state.mode==='room'?'装配就绪':flow.state.mode==='pvp'&&flow.state.setupSeat===0?'下一位配置':'确认开赛';
      root.innerHTML = '<div class="setup-page screen-inner card-grid-setup deck-builder">' +
        '<header class="setup-header"><div><p class="eyebrow">PRE-FIGHT / 装配区</p><h1 class="page-title">'+seatTitle+'</h1>' + (flow.state.mode==='pvp'?'<nav class="setup-seat-picker" aria-label="双方配置"><button data-action="seat" data-seat="0" aria-pressed="'+(flow.state.setupSeat===0)+'">玩家一</button><button data-action="seat" data-seat="1" aria-pressed="'+(flow.state.setupSeat===1)+'">玩家二</button></nav>':'') + '</div><div class="setup-header-actions"><a class="btn text" href="help.html#decks" target="_blank">帮助</a><button class="btn text" data-action="home" data-focus="home">'+(flow.state.threeChallenge?'返回街区征战':'返回首页')+'</button></div></header>' +
        '<div class="setup-layout"><section class="setup-fighter" aria-label="选择拳手"><div class="setup-section-label"><span>01 / 拳手</span><span>NO. ' + esc(fighter.number || '01') + '</span></div>' +
        '<div class="setup-fighter-stage"><div class="setup-fighter-type" aria-hidden="true">' + esc(fighter.name) + '</div><span class="setup-ground"></span><img class="setup-fighter-art" src="' + esc(fighter.art) + '" alt="' + esc(fighter.name) + '全身立绘"><div class="setup-fighter-info"><span>' + esc(fighter.tag) + '</span><h2>' + esc(fighter.name) + '</h2><p>' + esc(story?story.tip:fighter.line) + '</p></div></div>' +
        (fighter.ability?'<p class="setup-ability"><strong>绝技 · '+esc(fighter.ability.name)+'</strong> '+esc(fighter.ability.text)+' <small>每局一次，占一回合，不抽牌。</small></p>':'')+
        (story?'<div class="story-loadout"><strong>对手绝技 · '+esc(story.opponent.ability.name)+'</strong><span>'+esc(story.opponent.ability.text)+'</span></div>':
        '<div class="setup-fighter-picker" aria-label="四位拳手">' + fighters.map(function (f) {
          return '<button class="setup-fighter-option' + (fighter.id === f.id ? ' is-selected' : '') + '" data-action="fighter" data-id="' + esc(f.id) + '" data-focus="fighter-' + esc(f.id) + '" aria-pressed="' + (fighter.id === f.id) + '"><img src="' + esc(f.art) + '" alt=""><span>' + esc(f.name) + '</span></button>';
        }).join('') + '</div>') + '<details class="setup-presets"><summary>载入预组</summary><div class="setup-deck-picker" aria-label="载入预组">' + decks.map(function (d) {
          return '<button data-action="deck" data-id="' + esc(d.id) + '" data-focus="deck-' + esc(d.id) + '" class="' + (!flow.state.setupCustom && d.id === flow.state.deck ? 'is-selected' : '') + '"><span>' + esc(d.title) + '</span><small>15张</small></button>';
        }).join('') + '</div></details></section>' +
        '<nav class="setup-mobile-bar" aria-label="组牌区域"><button data-action="view" data-view="pool" data-focus="view-pool" aria-pressed="' + !showDeck + '">完整牌库</button><button data-action="view" data-view="deck" data-focus="view-deck" aria-pressed="' + showDeck + '">当前牌组 <b>' + ids.length + '/15</b></button><button data-action="start" ' + (!report.valid ? 'disabled' : '') + '>'+startLabel+' →</button></nav>' +
        '<section class="setup-assembly" id="setup-pool" aria-label="完整牌库"><div class="setup-section-label"><span>02 / 完整牌库</span><span>' + cards.length + ' MODULES</span></div><div class="setup-library-title"><h2>牌库</h2></div>' +
        '<button class="btn setup-mobile-new" data-action="new" data-focus="new-pool">' + (flow.state.setupCustom ? '清空重选' : flow.state.setupDrafts.custom ? '返回自选草稿' : '从空牌组开始') + '</button><div class="setup-pool-tools"><label class="setup-sr-only" for="setup-search">按卡名或模块ID搜索</label><input id="setup-search" data-focus="search" type="search" value="' + esc(query) + '" placeholder="搜索卡牌"><label class="setup-sr-only" for="setup-filter">卡牌类型</label><select id="setup-filter" data-focus="filter">' + ['all','unit','spell','replace','summon'].map(function (value) { return '<option value="' + value + '"' + (filter === value ? ' selected' : '') + '>' + (TYPE_NAMES[value] || '全部类型') + '</option>'; }).join('') + '</select></div>' +
        '<div class="setup-gallery-heading"><span>' + (flow.state.campaign?'已解锁 '+unlocked.size+' / '+cards.length:rows.length+' / '+cards.length+' 种 · '+(flow.state.mode==='ai'?'全卡试打':'自由组牌')) + '</span>'+(flow.state.campaign?'<button type="button" data-action="shop">商店 · '+credits+' 信用点</button>':'')+'</div><div class="setup-range-legend setup-grid-legend"><span><i class="origin"></i>原点</span><span><i class="extend"></i>布线</span><span><i class="effect"></i>作用</span><span><i class="compound"></i>复合</span></div>' +
        '<div class="setup-card-list" role="list" tabindex="0" aria-label="可用牌库卡牌网格">' + (cardList(rows, report, 'pool') || '<p class="setup-empty">没有匹配卡牌</p>') + '</div></section>' +
        '<aside class="setup-equipped' + (showDeck ? ' is-open' : '') + '" id="setup-equipped" aria-label="当前牌组"><div class="setup-section-label"><span>03 / 当前牌组</span><span>LOADOUT</span></div><div class="setup-equipped-heading"><div><h2>' + esc(assemblyName()) + '</h2></div><strong>' + ids.length + '<small>/15</small></strong></div>' +
        '<div class="setup-equipped-tools"><button class="setup-reset" data-action="new" data-focus="new">' + (flow.state.setupCustom ? '清空重选' : flow.state.setupDrafts.custom ? '返回自选草稿' : '从空牌组开始') + '</button><button class="setup-reset" data-action="reset" data-focus="reset"' + (flow.state.setupCustom ? ' hidden' : '') + '>恢复此预组</button></div>' +
        '<div class="setup-card-list" role="list" tabindex="0" aria-label="当前牌组卡牌网格">' + (cardList(equipped, report, 'deck') || '<p class="setup-empty">尚未选牌</p>') + '</div>' +
        '<div class="setup-equipped-footer"><p class="setup-deck-stats">' + equipped.length + '种 / ' + ids.length + '张 · 1阶 ' + report.low + '张 · 禁装 ' + report.summons + '/1</p><div class="setup-status" role="status" aria-live="polite"><b class="' + (!report.valid ? 'is-warning' : '') + '">' + (report.valid ? '已就绪' : ids.length===15 ? '请调整牌组' : '还需选入 ' + (15 - ids.length) + ' 张') + '</b><p>' + esc(report.errors.filter(function(e){return e.indexOf('需要15张')!==0;}).join('；')) + '</p><span class="setup-notice'+(notice?'':' setup-sr-only')+'">' + esc(notice) + '</span></div><button class="btn primary setup-start" data-action="start" data-focus="start" ' + (!report.valid ? 'disabled' : '') + '>'+startLabel+' <span aria-hidden="true">→</span></button><a class="setup-help-link" href="help.html#decks" target="_blank">组牌规则</a></div></aside></div></div>';
      if(flow.state.mode==='room'||flow.state.mode==='pvp'){
        const side=flow.state.mode==='pvp'?flow.state.setupSeat:0;
        const identity=document.createElement('div');
        identity.className='setup-player';
        identity.innerHTML='<button class="btn" type="button" data-rename><strong></strong> · 改名</button>';
        const label=identity.querySelector('strong');
        label.textContent=GuobaoProfile.playerName(side);
        identity.querySelector('button').onclick=()=>flow.editPlayer(side,label);
        if(flow.threeSetup?.online){
          if(flow.threeSetup.roomNumber){
            const room=root.querySelector('.setup-header .page-title');
            room.textContent='房间号 '+flow.threeSetup.roomNumber;
            root.querySelector('.setup-header .eyebrow').textContent=seatTitle;
            const copy=document.createElement('button');
            copy.className='btn room-copy';
            copy.textContent='复制号码';
            copy.onclick=async()=>{
              try{
                await navigator.clipboard.writeText(flow.threeSetup.roomNumber);
                copy.textContent='已复制';
              }catch{
                const selection=window.getSelection();
                selection.selectAllChildren(room.firstChild);
                copy.textContent='可长按复制';
              }
            };
            room.append(copy);
          }
          const choice=document.createElement('label');
          choice.className='setup-ranked';
          choice.innerHTML='<input type="checkbox" data-ranked aria-labelledby="ranked-title" aria-describedby="ranked-note"><span><strong id="ranked-title">参加天梯</strong><small id="ranked-note">双方勾选后计分并公开昵称</small></span>';
          const box=choice.querySelector('input');
          box.checked=flow.threeSetup.ranked;
          box.onchange=()=>{flow.threeSetup.ranked=box.checked;};
          placeRankedChoice(choice);
        }
        root.querySelector('.setup-header-actions').prepend(identity);
      }
      root.querySelector('#setup-equipped .setup-card-list').scrollTop = deckScroll;
      root.querySelectorAll('.setup-card-list img.setup-device').forEach(function(image){var saved=retainedImages.get(image.getAttribute('src'));if(saved&&saved.length){var previous=saved.shift();previous.loading=image.loading;image.replaceWith(previous);}});
      if(flow.state.mode==='ai'&&!flow.state.threeChallenge&&!flow.state.challengeMatch){
        var opponent=document.createElement('label');opponent.className='setup-opponent';
        opponent.innerHTML='<span>电脑对手</span><select id="setup-opponent" aria-label="选择电脑对手">'+window.GuobaoChallenges.map(function(n){return '<option value="'+esc(n.fighter)+'"'+(n.fighter===(flow.state.soloOpponent||'baici')?' selected':'')+'>'+esc(n.name)+' · '+esc(n.style)+'</option>';}).join('')+'</select>';
        opponent.querySelector('select').onchange=function(event){flow.update({soloOpponent:event.target.value});flow.rememberSeat();};
        root.querySelector('.setup-header-actions').prepend(opponent);
      }
      if(flow.state.campaign||flow.threeSetup)root.querySelector('.setup-presets').hidden=true;
      {
        var slots=savedSlots(),active=activeSlot(),bar=document.createElement('div');bar.className='setup-saved-decks';
        bar.innerHTML='<label for="setup-saved-deck">我的牌组</label><select id="setup-saved-deck"><option value="">未存入槽位</option>'+slots.map(function(slot,i){return '<option value="'+i+'"'+(active===i?' selected':'')+'>'+esc(slot?slot.name:'空槽位 '+(i+1))+(slot?' · '+slot.cards.length+'张':'')+'</option>';}).join('')+'</select><button class="btn" type="button" data-save-deck>保存 / 命名</button>';
        root.querySelector('.setup-equipped-tools').before(bar);
        bar.querySelector('select').onchange=function(event){
          if(event.target.value==='')return;
          rememberDraft();var index=Number(event.target.value),saved=savedSlots()[index];
          if(flow.state.campaign)GuobaoProfile.updateCampaign(function(c){c.slot=index;});
          flow.update({activeDeck:index,setupCustom:true,cards:saved?saved.cards.slice():[],setupInitialized:true});
          notice=saved?'已切换至「'+saved.name+'」，后续修改自动保存。':'空槽位，选牌后点击保存 / 命名。';render();
        };
        bar.querySelector('[data-save-deck]').onclick=function(){
          var dialog=flow.showDialog('保存牌组','<form class="setup-save-form"><label>保存到<select name="slot">'+savedSlots().map(function(slot,i){return '<option value="'+i+'"'+(activeSlot()===i?' selected':'')+'>'+esc(slot?slot.name:'空槽位 '+(i+1))+'</option>';}).join('')+'</select></label><label>牌组名称<input name="name" maxlength="24" required value="'+esc(assemblyName())+'"></label><p>草稿会自动保留，不足15张也可保存；开赛前需配齐合法牌组。</p><button class="btn primary" type="submit">保存并使用</button></form>');
          dialog.querySelector('form').onsubmit=function(event){event.preventDefault();var form=event.target,index=Number(form.elements.slot.value),name=form.elements.name.value.trim();if(!name){form.elements.name.focus();return;}
            if(flow.state.campaign){GuobaoProfile.updateCampaign(function(c){c.slots[index]={name:name,cards:flow.state.cards.slice()};c.slot=index;});flow.update({setupCustom:true});}
            else{var saved=savedSlots().slice();saved[index]={name:name,cards:flow.state.cards.slice()};flow.update({namedDecks:saved,activeDeck:index,setupCustom:true});}
            dialog.close();notice=flow.state.saveFailed?'保存失败，请导出备份。':'已保存「'+name+'」，可用上方列表切换。';render();
          };
        };
      }
      if(flow.threeSetup && !flow.state.campaign){
        var reset=root.querySelector('[data-action="reset"]');reset.hidden=false;reset.textContent='恢复入门牌组';
      }
      var saveStatus=document.createElement('p');saveStatus.className='setup-save-status';saveStatus.textContent=flow.state.campaign?(flow.state.campaignSaveFailed?'草稿保存失败，请导出备份':'已自动保留组牌草稿 · 往返商店不会丢失'):flow.threeSetup?(flow.state.saveFailed?'浏览器无法保存本次编辑':'已自动保存本席牌组'):window.GuobaoProfile&&window.GuobaoProfile.error()||'已自动保存在本机 · 首页设置可导出备份';root.querySelector('.setup-equipped-footer').appendChild(saveStatus);
      root.querySelector('#setup-pool .setup-card-list').scrollTop = poolScroll;
      refreshInspector();
      if (focusKey) {
        var target = root.querySelector('[data-focus="' + focusKey + '"]');
        if (target && !target.disabled) {
          target.focus({ preventScroll: true });
          if (selection && typeof target.setSelectionRange === 'function') target.setSelectionRange(selection[0], selection[1]);
        }
      }
    }
    root.onclick = function (event) {
      if (!root.querySelector('.setup-page') || event.target.closest('.deck-comparison')) return;
      var button = event.target.closest('button[data-action]');
      if (!button || !root.contains(button) || button.disabled) {
        if(!event.target.closest('.setup-inspector,input,select,a,summary'))closeInspector(false);
        return;
      }
      var fromInspector = !!button.closest('.setup-inspector');
      refreshCollection();
      var action = button.dataset.action, id = button.dataset.id, focusKey = button.dataset.focus;
      if(action==='shop'){
        rememberDraft();
        flow.openShop(id,{selected:selected,selectedScope:selectedScope,filter:filter,query:query,showDeck:showDeck,inspectorOpen:inspectorOpen,pinned:pinned,
          poolScroll:root.querySelector('#setup-pool .setup-card-list').scrollTop,deckScroll:root.querySelector('#setup-equipped .setup-card-list').scrollTop,
          pageScroll:window.scrollY,inspectorScroll:root.querySelector('.setup-inspector')?.scrollTop||0});
        return;
      }
      if(action==='pin'){pinned=pinned?null:selected;refreshInspector();return;}
      if(action==='close-inspector'){closeInspector(true);return;}
      if(action==='inspect'){
        inspectorOpen=!(inspectorOpen&&selected===id&&selectedScope===(button.dataset.scope||'pool'));
        selected=id;selectedScope=button.dataset.scope||'pool';refreshInspector();
        if(pinned && pinned!==selected)comparison();
        return;
      }
      var ids = flow.state.cards.slice(), report = inspect(ids, map);
      var presetsOpen = root.querySelector('.setup-presets').open;
      notice = '';
      if (action === 'home') { flow.go(flow.state.threeChallenge?'challenge':'home'); return; }
      if (action === 'seat') { rememberDraft();flow.selectSetupSeat(Number(button.dataset.seat));return; }
      if (action === 'start') {
        if(report.valid){
          root.querySelectorAll('[data-action="start"]').forEach(function(b){b.disabled=true;});
          flow.confirmSetup().catch(function(error){if(!root.querySelector('.setup-page'))return;notice=error.message||'尚未连接，请重试';render(focusKey);});
        }
        return;
      }
      if (action === 'fighter' && !flow.state.story) flow.update({ fighter: id });
      if (action === 'deck') {
        if(flow.state.campaign){notice='收藏模式请使用六个牌组槽；全卡预组在自由试打中使用。';render();return;}
        var deck = decks.filter(function (d) { return d.id === id; })[0];
        if (!deck) return;
        rememberDraft();
        flow.update({ deck: id, setupCustom: false, activeDeck:null, cards: (flow.state.setupDrafts[id] || deck.cards).slice(), setupInitialized: true });
        selected = flow.state.cards[0] || cards[0].id;
        notice = '已载入' + deck.title + '，可从牌库自由调整。';
      }
      if (action === 'new') {
        rememberDraft();
        var draft = flow.state.setupCustom ? [] : flow.state.setupDrafts.custom || [];
        flow.update({ setupCustom: true, activeDeck:null, cards: draft.slice(), setupInitialized: true });
        showDeck = false;
        notice = draft.length ? '已恢复自选草稿。' : '从完整牌库选入15张。';
      }
      if (action === 'reset') {
        if(flow.state.campaign)return;
        flow.update({ cards: currentDeck().cards.slice(), setupCustom:false, activeDeck:null, setupInitialized: true });
        notice = '已恢复原始15张预组。';
      }
      if (action === 'view') showDeck = button.dataset.view === 'deck';
      if (action === 'add' && map[id] && !addReason(map[id], report)) {
        ids.push(id); selected = id;
        flow.update({ cards: ids, setupInitialized: true });
        window.GuobaoSound.play('socket');
        notice = '已加入' + map[id].name + '。';
      }
      if (action === 'remove' && ids.indexOf(id) >= 0) {
        ids.splice(ids.indexOf(id), 1);
        flow.update({ cards: ids, setupInitialized: true });
        window.GuobaoSound.play('release');
        notice = '已移除一张' + (map[id] ? map[id].name : id) + '。';
        if (!ids.includes(id) && focusKey && focusKey.indexOf('deck-') === 0) focusKey = ids.length ? 'deck-inspect-' + ids[0] : 'new';
      }
      if (['deck','new','reset','add','remove'].indexOf(action) >= 0) rememberDraft();
      render(focusKey);
      root.querySelector('.setup-presets').open = presetsOpen;
      if (action === 'view' || action === 'new') {
        var region = root.querySelector(action === 'view' && showDeck ? '#setup-equipped' : '#setup-pool');
        region.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      if (fromInspector) {
        var inspectorButton=root.querySelector('.setup-inspector [data-focus="'+focusKey+'"]');
        if(inspectorButton&&!inspectorButton.disabled)inspectorButton.focus({preventScroll:true});
      }
      if (!fromInspector && (action === 'add' || action === 'remove') && document.activeElement === document.body) {
        var fallback = root.querySelector('[data-focus="pool-inspect-' + id + '"]');
        if (!fallback || !fallback.getClientRects().length) fallback = root.querySelector('#setup-equipped [data-action=inspect], #setup-equipped [data-action=new]');
        if (fallback) fallback.focus({ preventScroll: true });
      }
    };
    root.oninput = function (event) {
      if (event.target.id !== 'setup-search') return;
      query = event.target.value;
      render('search', [event.target.selectionStart, event.target.selectionEnd]);
    };
    root.onchange = function (event) {
      if (event.target.id !== 'setup-filter') return;
      filter = event.target.value;
      render('filter');
    };
    root.onkeydown = function(event){if(event.key==='Escape'&&inspectorOpen&&!event.target.closest('.deck-comparison')){event.preventDefault();closeInspector(true);}};
    render();
    if(restored)requestAnimationFrame(function(){window.scrollTo(0,restored.pageScroll||0);var panel=root.querySelector('.setup-inspector');if(panel)panel.scrollTop=restored.inspectorScroll||0;});
  };
}());
