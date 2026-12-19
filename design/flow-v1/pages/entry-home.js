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

  function portrait(id, size) {
    return 'assets/portraits/' + (size ? size + '/' : '') + encodeURIComponent(id) + '.webp';
  }

  function visual(fighter, variant) {
    if (variant === 'home') {
      return '<picture><source media="(max-width: 760px)" srcset="' + portrait(fighter.id, 'mobile') + '">' +
        '<img class="eh-figure-home" data-portrait="' + esc(fighter.id) + '" fetchpriority="high" alt="" draggable="false" src="' +
        portrait(fighter.id) + '"></picture>';
    }
    var feet = {"linjin":[[18.16,99.09],[78.91,99.15]],"baici":[[24.12,98.7],[71.88,98.37]],"youzhun":[[21.39,98.5],[76.07,98.57]],"lishan":[[21.68,98.96],[76.76,98.96]]};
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
      '<div class="eh-rules">' + '<p><a href="help.html#battle" target="_blank">打开完整帮助 →</a></p><button class="btn" data-review-lessons>训练场 · 教程、残局与特殊地图</button>' +
      '<p class="eyebrow">STREET RULES / 01</p>' +
      '<p class="eh-dialog-lead">用十五张牌，在三条路上争出高下。</p>' +
      '<ol><li><strong>找到接口</strong><span>硬件底座上的1—3个通电插座表示接口等级；达到配件需求，即可装入。</span></li>' +
      '<li><strong>布线与注入</strong><span>金色范围连通接口，青色作用区执行技能；配件、协议、换装与禁装各有用途。范围自动朝向对手。</span></li>' +
      '<li><strong>赢下这条路</strong><span>每路比较卡牌威力，仅胜方把该路分数计入总分。总分较高的一方获胜。</span></li></ol>' +
      '<div class="eh-range-key"><span><i class="eh-key-origin"></i>装配原点</span><span><i class="eh-key-expand"></i>布线范围</span><span><i class="eh-key-skill"></i>作用区</span></div>' +
      '<p class="muted eh-dialog-note">三设备客厅模式：两位玩家各用手机查看手牌，电脑连接投影，仅显示公共棋盘。</p>' +
      '</div>');
    document.querySelector('[data-review-lessons]').onclick=function(){document.getElementById('flow-dialog').close();Flow.go('practice');};
  }

  function showSettings(root) {
    var dialog = Flow.showDialog('场景设置',
      '<div class="eh-settings">' +
      '<p class="eyebrow">MAKE IT YOUR RING</p>' +
      '<fieldset><legend>场地背景</legend><div class="eh-setting-scenes">' +
      '<label><input type="radio" name="eh-background" value="alley"' + (Flow.state.background !== 'abstract' ? ' checked' : '') + '><span class="eh-scene-thumb eh-scene-alley"></span><span>后巷赛场</span></label>' +
      '<label><input type="radio" name="eh-background" value="abstract"' + (Flow.state.background === 'abstract' ? ' checked' : '') + '><span class="eh-scene-thumb eh-scene-abstract"></span><span>工业光场</span></label>' +
      '</div></fieldset>' +
      '<label class="eh-motion-setting"><span><strong>减少动态</strong><small id="eh-motion-note">勾选后，自动跳过开场动画并关闭屏幕闪烁效果。</small>' +
      (matchMedia('(prefers-reduced-motion: reduce)').matches ? '<small>系统已开启减少动态，取消勾选后仍会生效。</small>' : '') +
      '</span><input type="checkbox" name="eh-reduced-motion" aria-describedby="eh-motion-note"' + (Flow.state.reducedMotion ? ' checked' : '') + '></label>' +
      '<label class="sound-level">总音量<input type="range" min="0" max="100" step="5" data-sound-volume><output></output></label><div class="arena-mix" role="group" aria-label="赛场声音"><label><input type="checkbox" data-sound-layer="music">金属伴奏</label><label><input type="checkbox" data-sound-layer="crowd">观众声</label></div>' +
      '<p class="muted eh-dialog-note">角色、双方牌组、组牌草稿和设置会自动保存在本机浏览器。</p>' +
      '<div class="eh-save-actions"><button type="button" class="btn" data-save-export>导出存档备份</button><label class="btn">导入备份<input type="file" accept=".json,application/json" data-save-import hidden></label></div>' +
      (!Flow.threeSetup?.enterRoom?'<p class="muted eh-dialog-note">要跨设备继续，请先导出备份，再到<a href="https://play.heedvice.com/" target="_blank" rel="noopener">公网版</a>的场景设置导入，回首页绑定邮箱。</p>':'')+
      '<p class="muted eh-dialog-note" data-save-status>'+esc(window.GuobaoProfile&&window.GuobaoProfile.error()||'备份包含同一地址下的旧版收藏。更换设备、访问地址或清理浏览器前，请先导出。单人对战使用已解锁卡牌，全卡试打从街区征战右上角的“自由挑战”进入。')+'</p></div>');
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
    // Stay inside the running game so the warmed WebGL contexts survive room creation.
    const online=root.querySelector('[data-online-match]');
    if(online && Flow.threeSetup?.enterRoom)online.target='_self';
    var hostLink=root.querySelector('a[href="room.html"]');
    if(hostLink && hostLink.dataset.localRoom==='launcher')hostLink.onclick=function(event){
      event.preventDefault();
      Flow.showDialog('三设备客厅','<p>电脑显示公共棋盘，两位玩家各用一部手机扫码加入，查看自己的手牌。</p><p>请先在电脑启动《义体过保》本地版，让电脑与两部手机连接同一 Wi-Fi，再打开本机客厅创建房间。</p><a class="btn primary" href="http://127.0.0.1:8790/three-lab/index.html" target="_top">打开本机客厅版</a>');
    };
    else if(hostLink && Flow.threeSetup)hostLink.onclick=async function(event){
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
      button.addEventListener('click', function () { var next=button.getAttribute('data-eh-route');if(next==='setup'&&root.querySelector('.eh-home'))Flow.startMode('ai');else Flow.go(next); });
    });
    var rules = root.querySelector('[data-eh-rules]');
    if (rules) rules.addEventListener('click', showRules);
    var playIntro=root.querySelector('[data-play-intro]');
    if(playIntro)playIntro.onclick=Flow.threeSetup.replayIntro;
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
    if(Flow.state.mode==='ai')try{var archive=GuobaoProfile.campaign();cards=archive.slots[archive.slot].cards;}catch(_){}
    var cardCount = cards.length;
    root.innerHTML = '<section class="eh-scene eh-home' + backgroundClass() + (Flow.state.reducedMotion ? ' eh-still' : '') + '" aria-labelledby="eh-home-title">' +
      '<div class="eh-backdrop" aria-hidden="true"></div><div class="eh-floor-line" aria-hidden="true"></div>' +
      '<div class="eh-home-art"><span class="eh-ghost-number" aria-hidden="true">' + esc(fighter.number || '01') + '</span>' + visual(fighter, 'home') +
      '<div class="eh-fighter-caption"><span class="eyebrow">FIGHTER / ' + esc(fighter.number || '01') + '</span><h2>' + esc(fighter.name) + '</h2><p>' + esc(fighter.tag || '街区拳手') + '</p></div></div>' +
      '<div class="eh-home-menu"><p class="eyebrow eh-kicker"><span class="eh-live-mark"></span>后巷公开赛 · 随时上场</p>' +
      '<h1 id="eh-home-title">今晚，<br>打出你的路。</h1>' +
      '<p class="eh-home-quote">' + esc(fighter.line || '下一场，轮到你。') + '</p>' +
      '<div class="eh-current-loadout"><div class="eh-loadout-heading"><span>选择拳手 · ' + esc(fighter.name) + '</span><button class="btn text" data-eh-route="setup">装配牌组 → <span class="eh-deck-count">' + cardCount + ' 张</span></button></div><div class="eh-fighter-picker" aria-label="选择拳手">' + Flow.data.fighters.map(function(f){return '<button type="button" data-home-fighter="'+esc(f.id)+'" aria-pressed="'+(f.id===fighter.id)+'"><img src="'+portrait(f.id,'thumbs')+'" alt=""><span>'+esc(f.name)+'</span></button>';}).join('') + '</div></div>' +
      '<div class="eh-main-actions"><a class="btn eh-online-button" href="https://play.heedvice.com/online.html" target="_top" data-online-match><span><small>ONLINE MATCH</small>在线双人对战</span><b aria-hidden="true">→</b></a>' +
      '<a class="btn primary eh-fight-button" href="room.html" data-local-room><span><small>LIVING ROOM</small>三设备客厅</span><b aria-hidden="true">→</b></a>' +
      '<button class="btn eh-deck-button" data-eh-mode="pvp"><span><small>TWO PLAYERS</small>电脑同屏双人</span><b aria-hidden="true">→</b></button>' +
      '<button class="btn eh-deck-button" data-eh-mode="ai"><span><small>SOLO MATCH</small>单人对战</span><b aria-hidden="true">→</b></button>' +
      '<button class="btn eh-deck-button" data-eh-route="challenge">街区征战·剧情模式</button></div>' +
      '<div class="eh-personal-actions"><button class="btn eh-profile" data-rename><strong></strong><small>修改昵称</small></button><button class="btn eh-record-button" data-record-book>天梯与战绩<small></small></button><button class="btn" data-eh-route="collection">收藏与商店</button><button class="btn" data-eh-route="practice">训练场</button></div>' +
      '<div class="eh-secondary-actions"><button class="btn text" data-eh-rules>帮助</button><span aria-hidden="true">/</span><button class="btn text" data-eh-settings>场景设置</button>' +
      (Flow.threeSetup?.replayIntro?'<span aria-hidden="true">/</span><button class="btn text" data-play-intro>播放开场</button>':'') + '</div>' +
      '</div>' +
      '<div class="eh-home-bottom"><span>义体过保之后，照样上场。</span><span class="eyebrow">NO WARRANTY. ALL FIGHT.</span></div></section>';
    const player=root.querySelector('[data-rename]');
    player.querySelector('strong').textContent=GuobaoProfile.playerName(0);
    player.onclick=()=>Flow.editPlayer(0,player.querySelector('strong'));
    if(Flow.threeSetup)window.parent.GuobaoAccount?.attach(window);
    try {
      const rank=GuobaoCampaign.soloRank(archive||GuobaoProfile.campaign());
      root.querySelector('[data-record-book] small').textContent='单人 '+rank.tier.name+' · '+rank.score;
    } catch(_) { /* 战绩册内显示损坏存档的恢复提示 */ }
    const actions = root.querySelector('.eh-main-actions');
    const completed=window.GuobaoProfile.masteredLessons().filter(id=>['wiring','counter','recycle'].includes(id));
    const nextLesson=['wiring','counter','recycle'].find(id=>!completed.includes(id));
    if(nextLesson){
      const first=document.createElement('button');first.type='button';first.className='btn first-lesson';
      first.innerHTML='<span><small>新手任务 · '+completed.length+'/3</small>'+(completed.length?'继续新手任务':'先打一手')+'</span><b aria-hidden="true">→</b>';
      first.onclick=()=>Flow.startPractice(nextLesson);actions.before(first);
    }
    root.querySelectorAll('[data-home-fighter]').forEach(button=>{button.onclick=()=>{
      Flow.update({fighter:button.dataset.homeFighter});Flow.rememberSeat();FlowPages.home(root);
    };});
    if(Flow.threeSetup?.canContinue){
      const resume=document.createElement('button');resume.className='btn home-primary';
      resume.textContent='继续上局';resume.onclick=Flow.threeSetup.continueGame;
      actions.before(resume);
    }
    bindCommon(root);
    if(Flow.preloadSetupCards)Flow.preloadSetupCards();
  };
}());
