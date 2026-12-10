(function () {
  'use strict';

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  function currentFighter() {
    return Flow.fighter() || { id: 'linjin', name: '林烬', art: 'assets/fighter-player.webp', tag: '余烬未熄', line: '保修期结束，才轮到我上场。', number: '01' };
  }

  function visual(fighter, variant) {
    var feet = {
      linjin: [[14.16, 96.16], [84.86, 99.67]],
      baici: [[26.66, 97.92], [76.76, 92.77]],
      youzhun: [[19.43, 98.24], [81.84, 99.15]],
      lishan: [[21.78, 98.70], [75.34, 98.37]]
    };
    var contacts = feet[fighter.id] || feet.linjin;
    return '<div class="eh-figure eh-figure-' + variant + '" aria-hidden="true">' +
      '<div class="eh-figure-halo"></div>' +
      contacts.map(function (point) {
        return '<i class="eh-contact" style="left:' + point[0] + '%;top:' + point[1] + '%"></i>';
      }).join('') +
      '<img src="' + esc(fighter.art) + '" alt="" draggable="false">' +
      '</div>';
  }

  function backgroundClass() {
    return Flow.state.background === 'abstract' ? ' eh-abstract' : '';
  }

  function showRules() {
    Flow.showDialog('街区规则',
      '<div class="eh-rules">' + '<p><a href="help.html#battle" target="_blank">打开完整帮助 →</a></p>' +
      '<p class="eyebrow">STREET RULES / 01</p>' +
      '<p class="eh-dialog-lead">用十五张牌，在三条路上争出高下。</p>' +
      '<ol><li><strong>找到接口</strong><span>硬件底座上的1—3个通电插座表示接口等级；达到配件需求，即可装入。</span></li>' +
      '<li><strong>布线与注入</strong><span>金色范围连通接口，青色作用区执行技能；配件、协议、换装与禁装各有用途。范围自动朝向对手。</span></li>' +
      '<li><strong>赢下这条路</strong><span>每路比较卡牌威力，仅胜方把该路分数计入总分。总分较高的一方获胜。</span></li></ol>' +
      '<div class="eh-range-key"><span><i class="eh-key-origin"></i>装配原点</span><span><i class="eh-key-expand"></i>布线范围</span><span><i class="eh-key-skill"></i>作用区</span></div>' +
      '<p class="muted eh-dialog-note">三设备客厅模式：两位玩家各用手机查看手牌，电脑连接投影，仅显示公共棋盘。</p>' +
      '</div>');
  }

  function showSettings(root) {
    var dialog = Flow.showDialog('场景设置',
      '<div class="eh-settings">' +
      '<p class="eyebrow">MAKE IT YOUR RING</p>' +
      '<fieldset><legend>场地背景</legend><div class="eh-setting-scenes">' +
      '<label><input type="radio" name="eh-background" value="alley"' + (Flow.state.background !== 'abstract' ? ' checked' : '') + '><span class="eh-scene-thumb eh-scene-alley"></span><span>后巷赛场</span></label>' +
      '<label><input type="radio" name="eh-background" value="abstract"' + (Flow.state.background === 'abstract' ? ' checked' : '') + '><span class="eh-scene-thumb eh-scene-abstract"></span><span>工业光场</span></label>' +
      '</div></fieldset>' +
      '<label class="eh-motion-setting"><span><strong>减少动态</strong><small>减少界面中的非必要过渡</small></span><input type="checkbox" name="eh-reduced-motion"' + (Flow.state.reducedMotion ? ' checked' : '') + '></label>' +
      '<label class="sound-level">音效音量<input type="range" min="0" max="100" step="5" data-sound-volume><output></output></label>' +
      '<p class="muted eh-dialog-note">角色、双方牌组、组牌草稿和设置会自动保存在本机浏览器。</p>' +
      '<div class="eh-save-actions"><button type="button" class="btn" data-save-export>导出存档备份</button><label class="btn">导入备份<input type="file" accept=".json,application/json" data-save-import hidden></label></div>' +
      '<p class="muted eh-dialog-note" data-save-status>'+esc(window.GuobaoProfile&&window.GuobaoProfile.error()||'备份包含同一地址下的旧版收藏。更换设备、访问地址或清理浏览器前，请先导出。当前试玩仍可自由使用全部卡牌。')+'</p></div>');
    if (!dialog || !dialog.querySelectorAll) return;
    window.GuobaoSound.syncControls();
    dialog.querySelector('[data-save-export]').onclick=function(){Flow.exportSave();};
    dialog.querySelector('[data-save-import]').onchange=function(event){var file=event.target.files[0];if(!file)return;Flow.importSave(file).catch(function(error){dialog.querySelector('[data-save-status]').textContent=error.message;});};
    dialog.querySelectorAll('input[name="eh-background"]').forEach(function (input) {
      input.addEventListener('change', function () {
        if (!input.checked) return;
        Flow.update({ background: input.value });
        var scene = root.querySelector('.eh-scene');
        if (scene) scene.classList.toggle('eh-abstract', input.value === 'abstract');
      });
    });
    var motion = dialog.querySelector('input[name="eh-reduced-motion"]');
    if (motion) motion.addEventListener('change', function () {
      Flow.update({ reducedMotion: motion.checked });
      var scene = root.querySelector('.eh-scene');
      if (scene) scene.classList.toggle('eh-still', motion.checked);
    });
  }

  function bindCommon(root) {
    var hostLink=root.querySelector('a[href="room.html"]');
    if(hostLink && Flow.threeSetup)hostLink.onclick=async function(event){
      event.preventDefault();
      if(hostLink.getAttribute('aria-busy')==='true')return;
      hostLink.setAttribute('aria-busy','true');
      try{await Flow.threeSetup.createRoom();}
      catch(error){Flow.showDialog('创建客厅失败','<p>'+esc(error.message)+'</p>');hostLink.removeAttribute('aria-busy');}
    };
    var records=root.querySelector('[data-record-book]');
    if(records)records.onclick=Flow.showRecordBook;
    root.querySelectorAll('[data-eh-mode]').forEach(function(button){button.addEventListener('click',function(){Flow.startMode(button.dataset.ehMode);});});
    root.querySelectorAll('[data-eh-route]').forEach(function (button) {
      button.addEventListener('click', function () { Flow.go(button.getAttribute('data-eh-route')); });
    });
    var rules = root.querySelector('[data-eh-rules]');
    if (rules) rules.addEventListener('click', showRules);
    var settings = root.querySelector('[data-eh-settings]');
    if (settings) settings.addEventListener('click', function () { showSettings(root); });
  }

  FlowPages.enter = function (root) {
    var fighter = (Flow.data.fighters || []).find(function (item) { return item.id === 'linjin'; }) || currentFighter();
    root.innerHTML = '<section class="eh-scene eh-enter' + backgroundClass() + (Flow.state.reducedMotion ? ' eh-still' : '') + '" aria-labelledby="eh-enter-title">' +
      '<div class="eh-backdrop" aria-hidden="true"></div><div class="eh-floor-line" aria-hidden="true"></div>' +
      '<div class="eh-enter-copy"><p class="eyebrow eh-kicker"><span class="eh-live-mark"></span>地下拳手 / 策略卡牌</p>' +
      '<h1 id="eh-enter-title" class="eh-title">义体过<span>保</span><i aria-hidden="true"></i></h1>' +
      '<p class="eh-english">OUT OF WARRANTY</p>' +
      '<p class="eh-manifesto">义体会过保，<br>拳头不会。</p>' +
      '<div class="eh-entry-actions"><button class="btn primary eh-enter-button" data-eh-route="home">进入赛场 <span aria-hidden="true">→</span></button>' +
      '</div></div>' +
      '<div class="eh-enter-art">' + visual(fighter, 'enter') + '</div>' +
      '<div class="eh-enter-name"><span class="eyebrow">FIGHTER / 01</span><strong>林烬</strong><span>「保修期结束，才轮到我上场。」</span></div>' +
      '<div class="eh-edition"><span>GUO BAO</span><span>STREET CARD DUEL</span></div>' +
      '</section>';
    bindCommon(root);
  };

  FlowPages.home = function (root) {
    var fighter = currentFighter();
    var deck = Flow.deck() || { name: '抢线', title: '抢线预组' };
    var cards = Array.isArray(Flow.state.cards) ? Flow.state.cards : (deck.cards || []);
    var cardCount = cards.length;
    root.innerHTML = '<section class="eh-scene eh-home' + backgroundClass() + (Flow.state.reducedMotion ? ' eh-still' : '') + '" aria-labelledby="eh-home-title">' +
      '<div class="eh-backdrop" aria-hidden="true"></div><div class="eh-floor-line" aria-hidden="true"></div>' +
      '<div class="eh-home-art"><span class="eh-ghost-number" aria-hidden="true">' + esc(fighter.number || '01') + '</span>' + visual(fighter, 'home') +
      '<div class="eh-fighter-caption"><span class="eyebrow">FIGHTER / ' + esc(fighter.number || '01') + '</span><h2>' + esc(fighter.name) + '</h2><p>' + esc(fighter.tag || '街区拳手') + '</p></div></div>' +
      '<div class="eh-home-menu"><p class="eyebrow eh-kicker"><span class="eh-live-mark"></span>后巷公开赛 · 随时上场</p>' +
      '<h1 id="eh-home-title">今晚，<br>打出你的路。</h1>' +
      '<p class="eh-home-quote">' + esc(fighter.line || '下一场，轮到你。') + '</p>' +
      '<div class="eh-current-loadout"><span class="eyebrow">READY TO FIGHT</span><p><strong>' + esc(fighter.name) + '</strong><span class="eh-loadout-slash">/</span>' + esc(deck.name || deck.title) + '<span class="eh-deck-count">' + cardCount + ' 张</span></p></div>' +
      '<div class="eh-main-actions"><a class="btn primary eh-fight-button" href="room.html"><span><small>LIVING ROOM</small>三设备客厅</span><b aria-hidden="true">→</b></a>' +
      '<button class="btn eh-deck-button" data-eh-mode="pvp"><span><small>TWO PLAYERS</small>电脑同屏双人</span><b aria-hidden="true">→</b></button>' +
      '<button class="btn eh-deck-button" data-eh-mode="ai"><span><small>SOLO MATCH</small>单人对战</span><b aria-hidden="true">→</b></button>' +
      '<button class="btn eh-deck-button" data-eh-route="challenge">街区征战 · 收藏成长</button><button class="btn text" data-eh-route="practice">先打一手 · 三个短练习</button><button class="btn text" data-eh-route="collection">收藏与兑换</button>' +
      '<button class="btn text" data-eh-route="setup">调整人物与牌组</button></div>' +
      '<div class="eh-secondary-actions"><button class="btn text" data-record-book>我的战绩册</button><span aria-hidden="true">/</span><button class="btn text" data-eh-rules>帮助</button><span aria-hidden="true">/</span><button class="btn text" data-eh-settings>场景设置</button></div>' +
      '</div>' +
      '<div class="eh-home-bottom"><span>义体过保之后，照样上场。</span><span class="eyebrow">NO WARRANTY. ALL FIGHT.</span></div></section>';
    const actions = root.querySelector('.eh-main-actions');
    const first = document.createElement('button');
    first.className = 'btn first-lesson'; first.type = 'button';
    const completed=window.GuobaoProfile.masteredLessons();
    const nextLesson=['wiring','counter','recycle'].find(id=>!completed.includes(id));
    first.textContent=completed.length?(nextLesson?'继续练习':'重温练习'):'先打一手';
    first.onclick=()=>nextLesson?Flow.startPractice(nextLesson):Flow.go('practice');
    const solo=actions.querySelector('[data-eh-mode="ai"]');
    if(solo)actions.prepend(solo);
    actions.prepend(first);
    const practice = actions.querySelector('[data-eh-route="practice"]');
    practice.textContent = '三个短练习';
    let last = '';
    try { last = localStorage.getItem('guobao_last_mode') || ''; } catch (_) {}
    const choice = [...actions.children].find(n => (n.dataset.ehMode || n.dataset.ehRoute || n.getAttribute('href')) === last);
    const primary = choice || first;
    actions.prepend(primary);
    primary.classList.add('home-primary');
    actions.addEventListener('click',e => {
      const n=e.target.closest('button,a');
      if(n)try {localStorage.setItem('guobao_last_mode',n.dataset.ehMode || n.dataset.ehRoute || n.getAttribute('href') || 'wiring');} catch (_) {}
    });
    if(Flow.threeSetup?.canContinue){
      const resume=document.createElement('button');resume.className='btn home-primary';
      resume.textContent='继续上局';resume.onclick=Flow.threeSetup.continueGame;
      primary.classList.remove('home-primary');actions.prepend(resume);
    }
    bindCommon(root);
  };
}());
