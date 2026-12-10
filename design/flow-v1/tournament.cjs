'use strict';

const crypto = require('node:crypto');
const secret = () => crypto.randomBytes(18).toString('hex');

// 一轮同时只开一张棋盘。轮转法让连续出场的次数尽量少，奇数人时轮空。
function schedule(ids) {
  const ring = ids.slice(), games = [];
  if (ring.length % 2) ring.push(null);
  for (let round = 1; round < ring.length; round++) {
    for (let i = 0; i < ring.length / 2; i++) {
      const pair = [ring[i], ring[ring.length - 1 - i]];
      if (pair.every(Boolean)) {
        // Orient pairs on an odd cycle. Removing the bye leaves an even field within one start per player.
        const size = ids.length % 2 ? ids.length : ids.length + 1;
        const distance = (ids.indexOf(pair[1]) - ids.indexOf(pair[0]) + size) % size;
        games.push({ pair: distance <= (size - 1) / 2 ? pair : pair.reverse(), round });
      }
    }
    ring.splice(1, 0, ring.pop());
  }
  return games;
}

function tournaments(openMatch, removeMatch) {
  const events = new Map();
  function advance(event) {
    if (event.index === null || event.index >= event.games.length) return;
    const game = event.games[event.index];
    if (event.room) {
      const board = event.room.match?.view(-1);
      if (board?.phase !== 'ended') return;
      game.result = { total: board.result.total, winner: board.result.winner };
      removeMatch(event.room);
      event.room = null;
      event.index++;
    }
    while (event.games[event.index]?.result) event.index++;
    if (event.index < event.games.length) {
      const ids = event.games[event.index].pair;
      event.room = openMatch(ids.map(id => event.members.find(member => member.id === id).name));
    }
  }
  function dispatch(action, data) {
    if (!data || typeof data !== 'object') throw Error('请求格式不正确');
    if (typeof data.key !== 'string' || !/^[a-f0-9]{48}$/.test(data.key)) throw Error('请重新打开赛事页面');
    let event = events.get(data.id);
    if (action === 'create') {
      event = [...events.values()].find(item => item.owner === data.key);
      if (!event) {
        if (events.size >= 100) throw Error('房间已满');
        event = { id: secret(), owner: data.key, members: [], games: [], index: null, room: null, updated: Date.now() };
        events.set(event.id, event);
      }
    }
    if (!event) throw Error('赛事已关闭，请向房主要新的二维码');
    let me = event.members.find(member => member.key === data.key);
    if (action === 'create' || action === 'join') {
      if (!me) {
        const name = String(data.name || '').trim().slice(0, 16);
        if (!name) throw Error('请输入称呼');
        const playing = data.playing === true;
        if (playing && event.index !== null) throw Error('赛事已开始，可以选择观战');
        if (playing && event.members.filter(member => member.playing).length >= 6) throw Error('六位选手已到齐，可以选择观战');
        if (event.members.length >= 32) throw Error('房间已满');
        if (event.members.some(member => member.name === name)) throw Error('称呼已有人使用，请换一个');
        me = { id: secret(), key: data.key, name, playing };
        event.members.push(me);
      }
    }
    if (!me) throw Error('请先加入赛事');
    if (action === 'start') {
      if (data.key !== event.owner) throw Error('请由房主开赛');
      if (event.index === null) {
        const fighters = event.members.filter(member => member.playing);
        if (fighters.length < 2) throw Error('至少需要两位选手');
        event.games = schedule(fighters.map(member => member.id));
        event.index = 0;
      }
    }
    if (action === 'withdraw') {
      if (data.key !== event.owner) throw Error('请由房主确认退赛');
      const member = event.members.find(item => item.id === data.member && item.playing);
      if (!member || event.index === null) throw Error('请选择本届赛事的选手');
      // Preserve a real result if the current game ended before the host submitted the withdrawal.
      advance(event);
      member.withdrawn = true;
      for (const game of event.games.slice(event.index)) {
        const seat = game.pair.indexOf(member.id);
        if (seat < 0 || (game.result && !game.withdrawn)) continue;
        game.withdrawn = game.pair.filter(id => event.members.find(m => m.id === id).withdrawn);
        game.result = {winner:game.withdrawn.length === 2 ? -1 : 1 - seat, total:[0,0]};
      }
      if (event.games[event.index]?.withdrawn && event.room) {
        removeMatch(event.room);
        event.room = null;
      }
    }
    advance(event);
    event.updated = Date.now();
    const game = event.games[event.index], room = event.room;
    let match = null;
    if (room && game) {
      const seat = game.pair.indexOf(me.id);
      match = seat < 0 ? { room: room.id, viewer: room.viewerToken } :
        { room: room.id, seat, resume: room.players[seat].resumeToken, configured: room.players[seat].configured };
    }
    return { id: event.id, owner: data.key === event.owner, index: event.index, match,
      members: event.members.map(({ id, name, playing, withdrawn }) => ({ id, name, playing, withdrawn:!!withdrawn })), games: event.games };
  }
  function sweep(now) {
    for (const [id, event] of events) if (now - event.updated > 12 * 3600000) {
      if (event.room) removeMatch(event.room);
      events.delete(id);
    }
  }
  return { dispatch, sweep };
}
module.exports = { tournaments, schedule };
