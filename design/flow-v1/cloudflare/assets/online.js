'use strict';

const createButton = document.getElementById('create');
const join = document.getElementById('join');
const number = document.getElementById('number');
const notice = document.getElementById('notice');

function busy(value) {
  createButton.disabled = join.querySelector('button').disabled = number.disabled = value;
}
async function enter(code) {
  if (createButton.disabled) return;
  busy(true);
  notice.textContent = code ? '正在加入房间…' : '正在创建房间…';
  try {
    const response = await fetch(code ? '/api/rooms/join?number=' + code : '/api/rooms', {
      method:'POST', signal:AbortSignal.timeout(12000)
    });
    const room = await response.json();
    if (!response.ok) throw Error(room.error || '房间服务暂不可用，请重试。');
    const url = new URL('/three-lab/index.html', location.origin);
    url.search = new URLSearchParams({room:room.roomId,role:'player',code:room.joinCode});
    const entry = window.frameElement?.threeSetup;
    if (entry?.enterRoom) entry.enterRoom(url);
    else location.assign(url);
  } catch (error) {
    busy(false);
    notice.textContent = error instanceof TypeError || error.name === 'TimeoutError' ?
      '连接超时，请检查网络后重试。' : error.message;
    if (code) number.select();
  }
}

createButton.onclick = () => enter('');
number.oninput = () => {
  number.value = number.value.normalize('NFKC').replace(/[\s-]/g,'');
  notice.textContent = '';
};
join.onsubmit = event => {
  event.preventDefault();
  if (!/^[1-9]\d{5}$/.test(number.value)) {
    notice.textContent = '请输入六位房间号。';
    number.focus();
    return;
  }
  enter(number.value);
};
window.onpageshow = () => { busy(false); notice.textContent = ''; };
busy(false);
