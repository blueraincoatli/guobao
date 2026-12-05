/* 在独立样稿页通过 agent-browser eval 执行；检查真实变换后的脚点和点击区域。 */
(async function () {
  var api = window.BattlePreview, failures = [], cases = 0;
  var maxContactError = 0, maxGroundError = 0, maxScoreError = 0;
  var original = api.getState(), ids = api.fighters.map(function (fighter) { return fighter.id; });
  function check(condition, message) { if (!condition) failures.push(message); }
  async function settle() {
    await Promise.all(Array.from(document.querySelectorAll('.fighter-art')).map(function (img) { return img.decode(); }));
    await new Promise(function (resolve) { requestAnimationFrame(function () { requestAnimationFrame(resolve); }); });
    await new Promise(function (resolve) { setTimeout(resolve, 35); });
  }
  api.reset();
  for (var background of ['alley', 'abstract']) {
    api.setBackground(background);
    for (var left of ids) for (var right of ids) for (var wound of [false, true]) {
      api.setFighter(0, left); api.setFighter(1, right);
      if (api.getState().windup !== wound) api.toggleWindup();
      await settle(); cases++;
      var arena = document.querySelector('.arena'), rect = arena.getBoundingClientRect();
      var ground = rect.top + Number(arena.dataset.groundLocalY);
      for (var side of [0, 1]) {
        var figure = document.getElementById(side ? 'fighter-right' : 'fighter-left');
        var anchors = Array.from(figure.querySelectorAll('.foot-anchor')).map(function (anchor) { return anchor.getBoundingClientRect(); });
        var groundError = Math.abs(Math.max(anchors[0].top, anchors[1].top) - ground);
        maxGroundError = Math.max(maxGroundError, groundError);
        check(groundError < .15, [background, left, right, wound, side, 'ground', groundError].join('/'));
        anchors.forEach(function (anchor, foot) {
          var shadow = document.querySelector('.foot-shadow[data-side="' + side + '"][data-foot="' + foot + '"] .foot-contact').getBoundingClientRect();
          var error = Math.hypot(anchor.left - shadow.left - shadow.width / 2, anchor.top - shadow.top - shadow.height / 2);
          maxContactError = Math.max(maxContactError, error);
          check(error < .15, [background, left, right, wound, side, foot, 'contact', error].join('/'));
        });
      }
      check(JSON.stringify(api.getState().board) === JSON.stringify(original.board), '换人/背景改变初始盘面');
    }
  }
  api.setFighter(0, 'linjin'); api.setFighter(1, 'baici'); api.setBackground('alley');
  if (!api.getState().windup) api.toggleWindup();
  api.reset(); await settle();
  document.querySelectorAll('#board .lane').forEach(function (lane, row) {
    var tiles = Array.from(lane.querySelectorAll('[data-ti]')).map(function (tile) { return tile.getBoundingClientRect(); });
    var center = (Math.min.apply(null, tiles.map(function (r) { return r.top; })) + Math.max.apply(null, tiles.map(function (r) { return r.bottom; }))) / 2;
    Array.from(document.querySelectorAll('.projected-score')).slice(row * 2, row * 2 + 2).forEach(function (score) {
      var r = score.getBoundingClientRect(); maxScoreError = Math.max(maxScoreError, Math.abs(center - r.top - r.height / 2));
    });
  });
  check(maxScoreError < .15, '逐路分数未对齐');
  var hitCount = 0;
  document.querySelectorAll('[data-ti]').forEach(function (tile) {
    tile.scrollIntoView({block: 'center'});
    var r = tile.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (hit && hit.closest('[data-ti]') === tile) hitCount++;
  });
  check(hitCount === 15, '棋盘中心命中数量=' + hitCount);
  api.selectCard(0); var preview = api.previewAt(2);
  check(!!preview && preview.board[7].card.power === 5, '侧步救5分牌预览失败');
  api.reset(); await settle(); window.scrollTo(0, 0);
  check(document.querySelectorAll('#hand .art-cell').length === 125, '手牌范围格数量改变');
  check(!getComputedStyle(document.querySelector('.scene-background')).filter.includes('blur'), '背景重复模糊');
  check(document.documentElement.scrollWidth <= innerWidth, '横向溢出');
  return {viewport: [innerWidth, innerHeight], cases: cases, maxContactErrorPx: maxContactError, maxGroundErrorPx: maxGroundError, maxScoreErrorPx: maxScoreError, tileCenterHits: hitCount, failures: failures};
})();
