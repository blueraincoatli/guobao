/* Run inside the isolated agent-browser test page. Does not ship with the game. */
window.GBCheck = {
  results: [],
  active: false,
  assert: function (condition, message) {
    if (!condition) throw new Error(message);
  },
  button: function (text) {
    return Array.from(document.querySelectorAll('button')).find(function (b) {
      return b.textContent.trim() === text;
    });
  },
  wait: function (predicate, timeout) {
    var start = performance.now();
    return new Promise(function (resolve, reject) {
      function tick() {
        if (predicate()) return resolve();
        if (performance.now() - start > (timeout || 12000)) return reject(new Error('wait timeout'));
        setTimeout(tick, 40);
      }
      tick();
    });
  },
  clickMove: function (p, mv) {
    this.assert(G.turn === p && !lockedBattle(), 'move must start on an unlocked turn');
    var before = JSON.stringify({board:G.board,hands:G.hands,decks:G.decks,windup:G.windup});
    document.querySelectorAll('.hand-scroll .cardchip')[mv.hi].click();
    document.querySelector('[data-ti="' + mv.ti + '"]').click();
    this.assert(before === JSON.stringify({board:G.board,hands:G.hands,decks:G.decks,windup:G.windup}), 'UI preview mutated game');
    this.button('确认出牌').click();
    this.assert(G.busy && G.turn === p, 'turn changed before animation');
    this.assert(!document.querySelector('.hand-area'), 'hand exposed during animation');
    var after = JSON.stringify({board:G.board,hands:G.hands,decks:G.decks});
    this.assert(!playLocalMove(p,mv.hi,mv.ti), 'duplicate placement was accepted');
    this.assert(after === JSON.stringify({board:G.board,hands:G.hands,decks:G.decks}), 'duplicate placement mutated game');
  },
  runCurrent: async function (label) {
    this.active = true;
    var record = {label:label, status:'running', playerMoves:0, aiMoves:0, handoffs:0, samples:[]};
    this.results.push(record);
    var game = G, started = performance.now();
    try {
      while (G === game && !G.ended) {
        this.assert(performance.now()-started < 180000, 'game exceeded 180 seconds');
        if (lockedBattle()) { await new Promise(function(r){setTimeout(r,60);}); continue; }
        var p = G.turn;
        if (G.mode === 'ai' && p === 1) { await new Promise(function(r){setTimeout(r,60);}); continue; }
        var ready = Array.from(document.querySelectorAll('button')).find(function(b){return /^我是/.test(b.textContent);});
        if (ready) {
          this.assert(!document.querySelector('.hand-area') && !document.querySelector('.hand-scroll'), 'handoff exposed hand');
          ready.click(); record.handoffs++;
        }
        if (!G.swapDone[p]) { this.button('确认出阵').click(); continue; }
        var moves = legalMoves(p), best = null, value = -Infinity;
        moves.forEach(function(mv){
          var view = previewMove(p,mv.hi,mv.ti);
          var score = aiBoardValue(p,view) + aiSafetyValue(p,view,G.hands[p].filter(function(_,i){return i!==mv.hi;}));
          if(score>value){value=score;best=mv;}
        });
        if (!best) { await new Promise(function(r){setTimeout(r,60);}); continue; }
        this.clickMove(p,best); record.playerMoves++;
        record.samples.push({side:p,cid:best.cid,ti:best.ti,busy:G.busy});
        await new Promise(function(r){setTimeout(r,100);});
      }
      this.assert(G === game && G.ended && G.result, 'game did not reach settlement');
      this.assert(!G.busy, 'settlement appeared before final animation completed');
      this.assert(document.getElementById('overlayRoot').textContent.indexOf('总分')>=0, 'settlement modal missing');
      record.status='passed'; record.score=G.result.total; record.elapsedMs=Math.round(performance.now()-started);
      record.aiMoves=G.log.filter(function(s){return s.indexOf(G.names[1]+' 在')===0;}).length;
      record.finalLog=G.log.slice(-6);
    } catch(e) { record.status='failed'; record.error=e.stack; }
    this.active=false;
    return record;
  }
};
'browser checks loaded';
