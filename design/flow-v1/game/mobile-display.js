(function () {
  'use strict';
  var phone = matchMedia('(pointer:coarse) and (max-width:600px), (pointer:coarse) and (orientation:landscape) and (max-height:540px)');
  var attempted = false;
  function active() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function supported() {
    return document.fullscreenEnabled || document.webkitFullscreenEnabled;
  }
  async function enter(target) {
    if (!supported() || active()) return;
    try {
      var request = target.requestFullscreen || target.webkitRequestFullscreen;
      await request.call(target);
    } catch (_) { /* 浏览器保留标题栏时也使用同一套紧凑布局。 */ }
  }
  function leave() {
    if (active()) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      Promise.resolve(exit.call(document)).catch(function () {});
    }
  }
  function enterPhone() {
    // 由外层文档进入全屏，保留返回、退出全屏和对局内弹窗。
    if (window.parent !== window) {
      try { if (parent.GuobaoDisplay) { parent.GuobaoDisplay.enterPhone(); return; } } catch (_) {}
    }
    if (!phone.matches || attempted || active() || (navigator.userActivation && !navigator.userActivation.isActive)) return;
    attempted = true;
    enter(document.documentElement);
  }
  function updateButton() {
    var button = document.getElementById('battle-fullscreen') || document.getElementById('direct-fullscreen');
    if (!button || !button.onclick) return;
    button.hidden = !supported() || (button.id === 'direct-fullscreen' && !phone.matches);
    button.textContent = active() ? '退出全屏' : '全屏棋盘';
  }
  function bindButton(button) {
    button.onclick = function () {
      attempted = true;
      if (active()) leave();
      else enter(!phone.matches && document.querySelector('.battle-route iframe') || document.documentElement);
    };
    updateButton();
  }
  document.addEventListener('fullscreenchange',updateButton);
  document.addEventListener('webkitfullscreenchange',updateButton);
  phone.addEventListener('change',updateButton);
  window.GuobaoDisplay = {enterPhone:enterPhone, bindButton:bindButton, leaveBattle:function () { attempted=false; leave(); }};
})();
