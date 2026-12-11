'use strict';

const createButton = document.getElementById('create');
const inviteField = document.getElementById('invite-url');
const shareButton = document.getElementById('share');
const notice = document.getElementById('notice');

function displayInvitation(value) {
  const url = new URL(value, location.origin);
  if (url.origin !== location.origin || url.pathname !== '/three-lab/index.html' ||
      url.searchParams.get('role') !== 'player' || !url.searchParams.get('room') ||
      !url.searchParams.get('code')) {
    throw new Error('邀请地址无效，请重新创建房间。');
  }
  inviteField.value = url.href;
  document.getElementById('enter').href = url.href;
  document.getElementById('create-panel').hidden = true;
  document.getElementById('invite-panel').hidden = false;
  shareButton.hidden = typeof navigator.share !== 'function';
  notice.textContent = '';
}

function selectInvitation() {
  inviteField.focus();
  inviteField.select();
}

createButton.onclick = async () => {
  if (createButton.disabled) return;
  createButton.disabled = true;
  notice.textContent = '正在创建房间…';
  try {
    const response = await fetch('/api/rooms', { method: 'POST' });
    if (!response.ok) throw new Error('创建房间失败，请稍后重试。');
    const room = await response.json();
    displayInvitation(room.joinUrl);
    history.replaceState({ invitation: inviteField.value }, '');
    document.getElementById('invite-title').focus();
  } catch (error) {
    notice.textContent = error instanceof TypeError ? '暂时连不上房间服务，请检查网络后重试。' : error.message;
  } finally {
    createButton.disabled = false;
  }
};

inviteField.onclick = selectInvitation;
document.getElementById('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(inviteField.value);
    notice.textContent = '邀请链接已复制。';
  } catch {
    selectInvitation();
    notice.textContent = '已选中链接，请用设备的复制功能。';
  }
};

shareButton.onclick = async () => {
  try {
    await navigator.share({ title: '义体过保 · 双人对战', url: inviteField.value });
  } catch (error) {
    if (error.name !== 'AbortError') {
      selectInvitation();
      notice.textContent = '分享未完成，可以复制链接发送。';
    }
  }
};

if (history.state?.invitation) {
  try { displayInvitation(history.state.invitation); }
  catch { history.replaceState(null, ''); }
}
createButton.disabled = false;
