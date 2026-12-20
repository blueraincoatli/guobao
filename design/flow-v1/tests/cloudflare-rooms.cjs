'use strict';

const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const engine = require('../game/engine.js');

// 两副牌没有共有卡，且每副牌至少十二张一级卡，首次落牌不依赖洗牌结果。
const decks = [
  ['c01','c02','c03','c04','c05','c06','c01','c02','c03','c04','c05','c06','c07','c08','c10'],
  ['c09','c13','c14','c25','c31','c34','c09','c13','c14','c25','c31','c34','c11','c15','c19']
];

async function waitFor(label, predicate) {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (predicate()) return;
    await delay(25);
  }
  throw Error(label + '超时');
}

function send(peer, message) {
  peer.socket.send(JSON.stringify(message));
}

function verifyHand(view, seat) {
  assert.equal(view.seat, seat);
  assert.equal(view.hand.length, view.handCounts[seat]);
  assert(view.hand.every(id => decks[seat].includes(id)), '本席收到不属于自己牌组的牌');
  for (const key of ['hands', 'decks', 'journal']) assert(!Object.hasOwn(view, key), '视图泄露了后台牌局数据');
  for (const player of view.players || []) {
    for (const key of ['hand', 'cards', 'resumeToken']) assert(!Object.hasOwn(player, key), '公开席位含私密数据');
  }
}

async function test(base) {
  const origin = new URL(base).origin;
  assert(/^https?:\/\//.test(origin), '参数须为 HTTP(S) 站点地址');
  assert(decks.every(deck => engine.validateDeck(deck).valid), '测试牌组无效');
  const response = await fetch(new URL('/api/rooms', origin), {
    method: 'POST', headers: {Origin: origin, 'Content-Type':'application/json'}, body: '{}',
    signal: AbortSignal.timeout(20000)
  });
  assert(response.ok, '建房失败，HTTP ' + response.status);
  const {roomId, joinCode, joinUrl} = await response.json();
  assert(roomId && joinCode && joinUrl, '缺少房间邀请信息');
  const number = roomId.split('-')[0];
  assert.match(number,/^[1-9]\d{5}$/);
  const lookup = code => fetch(new URL('/api/rooms/join?number='+code,origin),{
    method:'POST', headers:{Origin:origin}
  });
  assert.equal((await lookup('123')).status,400);
  const found = await lookup(number);
  assert.equal(found.status,200);
  assert.deepEqual(await found.json(),{roomId,joinCode,joinUrl});
  const invite = new URL(joinUrl, origin);
  assert(invite.origin === origin && invite.searchParams.get('room') === roomId &&
    invite.searchParams.get('code') === String(joinCode), '邀请链接与本房间不匹配');
  const wsUrl = new URL('/ws', origin);
  wsUrl.protocol = origin.startsWith('https:') ? 'wss:' : 'ws:';
  wsUrl.searchParams.set('room', roomId);
  const peers = [];

  async function join(credentials, expectedRejection = false) {
    const socket = new WebSocket(wsUrl, {headers:{Origin:origin}});
    const peer = {socket, joined:null, view:null, error:null, closed:false};
    peers.push(peer);
    socket.onopen = () => send(peer, {type:'join', role:'player', roomId, ...credentials});
    socket.onmessage = event => {
      const message = JSON.parse(event.data);
      if (message.type === 'joined') peer.joined = message;
      if (message.view) peer.view = message.view;
      if (message.type === 'error') peer.error = Error('服务端拒绝操作：' + message.message);
    };
    socket.onerror = () => { peer.error = Error('WebSocket 连接失败'); };
    socket.onclose = () => { peer.closed = true; };
    await waitFor('加入房间', () => peer.joined || peer.error || peer.closed);
    if (expectedRejection) {
      assert(!peer.joined && !peer.view, '第三位获得了席位或视图');
      assert(peer.error?.message.startsWith('服务端拒绝操作') || (peer.closed && !peer.error), '第三位连接未收到房间拒绝');
      return peer;
    }
    if (peer.error) throw peer.error;
    assert(peer.joined?.resumeToken && peer.view, '加入房间未获席位');
    return peer;
  }

  async function views(players, label, predicate) {
    await waitFor(label, () => players.every(peer => {
      if (peer.error) throw peer.error;
      if (peer.closed) throw Error(label + '期间连接关闭');
      return predicate(peer.view);
    }));
  }
  function act(peer, action) {
    send(peer, {type:'action', action, actionId:randomUUID(), matchId:peer.view.id, revision:peer.view.revision});
  }

  try {
    const players = [await join({joinCode}), await join({joinCode})];
    assert.equal((await lookup(number)).status,409);
    players.sort((a,b) => a.joined.seat - b.joined.seat);
    assert.deepEqual(players.map(p => p.joined.seat), [0,1]);
    assert(players[0].joined.resumeToken !== players[1].joined.resumeToken, '玩家席位凭据重复');
    players.forEach((peer,seat) => send(peer, {type:'configure', fighter:['linjin','baici'][seat], cards:decks[seat]}));
    await views(players, '自动开局', view => view.phase === 'swap');
    players.forEach((p,seat) => { assert.equal(p.view.hand.length, 5); verifyHand(p.view, seat); });
    const draw=players[0].view.initiative;
    assert([0,1].includes(draw.first));
    assert.deepEqual(draw,{first:draw.first,rotated:false});
    assert.deepEqual(players[1].view.initiative,draw);

    act(players[0], {type:'ready'});
    act(players[1], {type:'ready'});
    await views(players, '进入回合', view => view.phase === 'playing');
    const seat = players[0].view.turn, other = 1 - seat;
    assert.equal(seat,draw.first);
    const {view} = players[seat];
    let move;
    for (const [hi,id] of view.hand.entries()) {
      const ti = view.board.findIndex((_,index) => engine.legal(view, seat, id, index));
      if (ti !== -1) { move = {type:'place', hi, ti}; break; }
    }
    assert(move, '缺少可部署的牌');
    act(players[seat], move);
    await views(players, '落牌结算', v => v.phase === 'playing' && v.turn === other && v.board[move.ti].card);
    assert.deepEqual(players[0].view.board, players[1].view.board);

    const before = players[seat].view, resumeToken = players[seat].joined.resumeToken;
    players[seat].socket.close();
    await views([players[other]], '掉线暂停', v => v.paused);
    // 对手掉线期间，持有邀请链接的第三人仍不能冒坐。
    const outsider = await join({joinCode}, true);
    if (!outsider.closed) outsider.socket.close();
    players[seat] = await join({resumeToken});
    await views(players, '恢复对局', v => !v.paused && v.phase === 'playing');
    assert.equal(players[seat].joined.seat, seat);
    for (const key of ['id','revision','board','turn','hand','deckCounts','initiative']) assert.deepEqual(players[seat].view[key], before[key], key);
    players.forEach((p,s) => verifyHand(p.view,s));

    act(players[other], {type:'pass'});
    await views(players, '第一次轮空', v => v.turn === seat && v.phase === 'playing');
    act(players[seat], {type:'pass'});
    await views(players, '整局结算', v => v.phase === 'ended');
    assert.equal(players[0].view.result.total.length, 2);
    assert.deepEqual(players[0].view.result, players[1].view.result);
    const first=players[0].view.id;
    const vote=(p,ready)=>send(players[p],{type:'rematch',matchId:first,ready});
    vote(0,true);vote(0,true);
    await views(players,'单方重复邀请',v=>v.phase==='ended' && v.rematch[0] && !v.rematch[1]);
    players[0].socket.close();
    await views([players[1]],'等待再战时离线',v=>v.paused);
    players[0]=await join({resumeToken:players[0].joined.resumeToken});
    await views(players,'恢复再战邀请',v=>!v.paused && v.rematch[0]);
    vote(0,false);
    await views(players,'取消邀请',v=>v.rematch.every(x=>!x));
    vote(1,true);vote(0,true);
    await views(players,'同房再战',v=>v.phase==='swap' && v.id!==first);
    const second=players[0].view.id;
    for(const [i,p] of players.entries()){
      verifyHand(p.view,i);
      assert.deepEqual(p.view.initiative,{first:other,rotated:true});
      assert.equal(p.view.id,second);assert.equal(p.view.revision,0);
      assert(!p.view.result && !p.view.ladder && p.view.board.every(cell=>!cell.card));
    }
    vote(1,true);
    await waitFor('旧邀请被拒绝',()=>players[1].error);
    players[1].error=null;
    send(players[1],{type:'action',actionId:randomUUID(),revision:0,matchId:first,action:{type:'ready'}});
    await waitFor('旧操作被拒绝',()=>players[1].error);
    players[1].error=null;
    assert(!players[1].view.swapDone[1]);
    for(const p of players)act(p,{type:'ready'});
    await views(players,'第二局确认',v=>v.phase==='playing' && v.id===second);
    for(const p of players)assert.equal(p.view.turn,other);
    console.log('双人联机通过，含重连、取消、同时再战、私牌隔离和跨局旧消息处理。');
  } finally {
    for (const {socket} of peers) {
      if (socket.readyState < WebSocket.CLOSING) socket.close();
    }
  }
}

if (!process.argv[2]) {
  console.error('用法：node design/flow-v1/tests/cloudflare-rooms.cjs <站点的 HTTP(S) 地址>');
  process.exitCode = 1;
} else {
  test(process.argv[2]).catch(error => {console.error(error.message); process.exitCode = 1;});
}
