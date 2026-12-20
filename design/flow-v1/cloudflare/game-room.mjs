import { playerId } from './ladder.mjs';
import campaign from '../game/campaign.js';
import engine from '../game/engine.js';

const fighters = ['linjin', 'baici', 'youzhun', 'lishan'];
const roomLifetime = 48 * 60 * 60 * 1000;
const animationTime = 1300;
const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store' }
});

function send(socket, message) {
  if (socket?.readyState === 1) socket.send(JSON.stringify(message));
}

function reject(socket, message, actionId) {
  send(socket, { type: 'error', message, actionId });
}

// 只记录引擎真正使用的字段。动作日志也是故障恢复时的重放输入。
function gameAction(input) {
  if (!input || typeof input !== 'object') return null;
  const { type, hi, ti, indices, wire } = input;
  switch (type) {
    case 'ready':
    case 'pass': return { type };
    case 'regroup': return Array.isArray(indices) && indices.length <= 3 ? {type,indices} : null;
    case 'swap': return Array.isArray(indices) && indices.length <= 5 ? { type, indices } : null;
    case 'place': return [undefined, '', 'up', 'down'].includes(wire) ? { type, hi, ti, wire } : null;
    case 'ability':
    case 'reconnect': return { type, ti };
    default: return null;
  }
}

export class GameRoom {
  constructor(ctx,env) {
    this.env = env;
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    this.sockets = [null, null];
    for (const socket of ctx.getWebSockets()) {
      const seat = socket.deserializeAttachment()?.seat;
      if ((seat === 0 || seat === 1) && socket.readyState === 1) this.sockets[seat] = socket;
    }
    this.room = null;
    this.match = null;
    if (this.sql.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='room'").toArray().length) {
      this.restore();
    }
  }

  restore() {
    const stored = this.sql.exec('SELECT data FROM room WHERE id=1').toArray()[0];
    this.room = stored ? JSON.parse(stored.data) : null;
    this.match = null;
    if (!this.room?.config) return;
    this.match = engine.create(this.room.config);
    for (const row of this.sql.exec('SELECT seat, data FROM actions ORDER BY rowid')) {
      if (this.match.view(-1).phase === 'animating') this.match.finish();
      const result = this.match.restoreAction(row.seat, JSON.parse(row.data));
      if (!result.ok) throw Error('房间行动记录无法恢复');
    }
    if (this.match.view(-1).phase === 'animating' && !this.room.finishAt) this.match.finish();
  }

  save() {
    this.room.updated = Date.now();
    this.sql.exec('INSERT OR REPLACE INTO room(id,data) VALUES(1,?)', JSON.stringify(this.room));
  }

  async fetch(request) {
    const url = new URL(request.url);
    const roomId = url.searchParams.get('room');
    if (request.method === 'POST' && url.pathname === '/api/rooms') {
      if (!/^[1-9]\d{5}-[a-f0-9]{32}$/.test(roomId || '')) return json({ error: '房间编号无效' }, 400);
      if (this.room) return json({ error: '房间已存在' }, 409);
      const joinCode = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
      this.ctx.storage.transactionSync(() => {
        this.sql.exec('CREATE TABLE IF NOT EXISTS room (id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
        this.sql.exec('CREATE TABLE IF NOT EXISTS actions (seat INTEGER NOT NULL, action_id TEXT NOT NULL, data TEXT NOT NULL, revision INTEGER NOT NULL, UNIQUE(seat,action_id))');
        this.room = { id: roomId, joinCode, inviteUntil:Date.now()+30*60*1000, players: [null, null], revision: 0, config: null, finishAt: null };
        this.save();
      });
      await this.ctx.storage.setAlarm(this.room.updated + roomLifetime);
      return json({ roomId, joinCode }, 201);
    }
    if (request.method === 'POST' && url.pathname === '/api/rooms/join') {
      if (!this.room || Date.now() >= this.room.inviteUntil) return json({error:'房间号不存在或已过期，请核对数字或重新建房。'},404);
      if (!this.room.players.includes(null)) return json({error:'房间已满。断线后请刷新原来的对局页面。'},409);
      return json({roomId:this.room.id,joinCode:this.room.joinCode});
    }
    if (!this.room || roomId !== this.room.id || Date.now() >= this.room.updated + roomLifetime) {
      return json({ error: '房间不存在或已结束，请重新建房' }, 404);
    }
    if (request.method !== 'GET' || url.pathname !== '/ws') return json({ error: '未找到页面' }, 404);
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: '需要 WebSocket 连接' }, 426);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({playerId:playerId(request)});
    return new Response(null, { status: 101, webSocket: client });
  }

  players() {
    return this.room.players.map((p, seat) => ({
      seat, name: p?.name ?? ('玩家' + (seat + 1)), fighter: p?.fighter ?? fighters[seat],
      configured: !!p?.cards, connected: this.sockets[seat]?.readyState === 1
    }));
  }

  view(seat, players) {
    const view = this.match ? this.match.view(seat) : {
      id: this.room.id, revision: this.room.revision, phase: 'lobby', turn: 0, seat, hand: [],
      swapDone: [false, false], board: [], lanes: [[0, 0], [0, 0], [0, 0]],
      handCounts: [0, 0], deckCounts: [15, 15], names: players.map(p => p.name),
      fighters: players.map(p => p.fighter),
      result: null, notice: players[seat].configured ? '装配已就绪，等待另一位玩家。' : ''
    };
    return { ...view, rematch: view.phase === 'ended' ? (this.room.rematch ?? [false,false]) : undefined,
      online: true, ranked:!!this.room.ranked, ladder:this.room.ladder, paused: !!this.match && players.some(p => !p.connected), players };
  }

  broadcast(motion) {
    const players = this.players();
    this.sockets.forEach((socket, seat) => {
      if (socket) send(socket, { type: 'state', view: this.view(seat, players), players, motion });
    });
  }

  startIfReady(joiningSeat) {
    if (this.match || !this.players().every(p => p.configured && (p.connected || p.seat === joiningSeat))) return;
    const [a,b] = this.room.players;
    this.room.ranked = !!(a.rankId && b.rankId && a.rankId!==b.rankId);
    this.room.config = {
      matchId: 'gb-' + crypto.randomUUID(), seed: crypto.randomUUID(),
      initiative: engine.nextInitiative(this.room.config),
      decks: this.room.players.map(p => p.cards), fighters: this.room.players.map(p => p.fighter),
      names: this.room.players.map(p => p.name)
    };
    this.match = engine.create(this.room.config);
  }

  join(socket, message) {
    if (message.role !== 'player' || message.roomId !== this.room.id) return reject(socket, '房间链接无效');
    let seat = -1;
    if (typeof message.resumeToken === 'string') {
      seat = this.room.players.findIndex(p => p?.token === message.resumeToken);
      if (seat < 0) return reject(socket, '席位凭证已失效，请从邀请链接重新加入');
    } else {
      if (message.joinCode !== this.room.joinCode) return reject(socket, '邀请码不正确');
      seat = this.room.players.indexOf(null);
      if (seat < 0) return reject(socket, '房间的两个席位都已有人');
      this.room.players[seat] = {
        token: crypto.randomUUID(), name: '玩家' + (seat + 1), fighter: fighters[seat], cards: null
      };
    }
    // 写入成功后才接管旧连接，刷新或短暂存储故障都不会抢走仍在使用的席位。
    this.startIfReady(seat);
    this.save();
    const previous = this.sockets[seat];
    socket.serializeAttachment({ seat, playerId:socket.deserializeAttachment()?.playerId });
    this.sockets[seat] = socket;
    if (previous && previous !== socket) {
      previous.serializeAttachment(null);
      previous.close(1000, '席位已重新连接');
    }
    const players = this.players();
    send(socket, {
      type: 'joined', roomId: this.room.id, seat, role: 'player', resumeToken: this.room.players[seat].token,
      view: this.view(seat, players), players
    });
    this.broadcast();
  }

  configure(socket, seat, message) {
    if (this.match) return reject(socket, '对局已经开始');
    if (!fighters.includes(message.fighter)) return reject(socket, '请选择一位拳手');
    const cards = message.cards;
    if (!Array.isArray(cards) || cards.length !== 15 ||
        !cards.every(id => typeof id === 'string' && Object.hasOwn(engine.cards, id))) {
      return reject(socket, '请选择 15 张有效卡牌');
    }
    const report = engine.validateDeck(cards);
    if (!report.valid) return reject(socket, report.errors.join('；'));
    const player = this.room.players[seat];
    player.fighter = message.fighter;
    player.cards = cards;
    if (campaign.validName(message.name)) player.name = message.name;
    player.rankId = message.ranked===true && campaign.validName(message.name) ? socket.deserializeAttachment()?.playerId : null;
    this.room.revision++;
    this.startIfReady();
    this.save();
    send(socket, { type: 'configured', seat, player: this.players()[seat] });
    this.broadcast();
  }

  rematch(socket, seat, {matchId, ready}) {
    if (!this.match || matchId !== this.room.config.matchId || this.match.view(-1).phase !== 'ended')
      return reject(socket, '只能在当前对局结束后再战');
    if (typeof ready !== 'boolean') return reject(socket, '再战选择无效');
    if (this.room.rankAt) return reject(socket, '请等待本局天梯结算');
    if (ready && !this.players().every(p => p.connected)) return reject(socket, '等待对手重连');
    this.ctx.storage.transactionSync(() => {
      const votes = this.room.rematch ??= [false, false];
      votes[seat] = ready;
      if (votes.every(Boolean)) {
        // 同一房间只恢复当前局，换局时配置和行动记录必须同时切换。
        this.sql.exec('DELETE FROM actions');
        this.room.rematch = null;
        this.room.ladder = null;
        this.room.finishAt = null;
        this.match = null;
        this.startIfReady();
      }
      this.save();
    });
    this.broadcast();
  }

  async act(socket, seat, message) {
    const { actionId, revision, matchId } = message;
    if (typeof actionId !== 'string' || !actionId.length || actionId.length > 100) return reject(socket, '操作编号无效');
    if (!this.match) return reject(socket, '等待双方装配就绪', actionId);
    if (matchId !== this.room.config.matchId) return reject(socket, '这手操作属于上一局', actionId);
    const old = this.sql.exec('SELECT revision FROM actions WHERE seat=? AND action_id=?', seat, actionId).toArray()[0];
    if (old) {
      send(socket, { type: 'ack', actionId, revision: old.revision });
      const players = this.players();
      return send(socket, { type: 'state', view: this.view(seat, players), players });
    }
    if (!this.players().every(p => p.connected)) return reject(socket, '等待另一位玩家重新连接', actionId);
    if (!Number.isInteger(revision)) return reject(socket, '操作缺少有效的牌局版本', actionId);
    const action = gameAction(message.action);
    if (!action) return reject(socket, '不支持的操作', actionId);
    const current = this.match.view(-1);
    // Both players may confirm their independent opening hands at the same time.
    const opening = current.phase === 'swap' && action.type === 'ready';
    const acceptedRevision = opening && revision >= 0 && revision <= current.revision ? current.revision : revision;
    const result = this.match.act(seat, action, acceptedRevision);
    if (!result.ok) return reject(socket, result.error, actionId);
    this.room.finishAt = result.motion ? Date.now() + animationTime : null;
    this.prepareRanking();
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('INSERT INTO actions(seat,action_id,data,revision) VALUES(?,?,?,?)', seat, actionId, JSON.stringify(['place','ability'].includes(action.type) ? {...action,rulesVersion:current.rulesVersion} : action), result.revision);
      this.save();
    });
    // 先排入可靠闹钟，再把已持久化的一手发送给客户端。休眠后仍会推进动画。
    if (this.room.finishAt || this.room.rankAt) await this.ctx.storage.setAlarm(this.room.finishAt ?? Date.now());
    send(socket, { type: 'ack', actionId, revision: result.revision });
    this.broadcast(result.motion);
  }

  async webSocketMessage(socket, raw) {
    if (typeof raw !== 'string' || raw.length > 8192) return socket.close(1009, '消息过长或格式不支持');
    let message;
    try { message = JSON.parse(raw); } catch { return reject(socket, '消息格式无效'); }
    if (!message || typeof message !== 'object' || Array.isArray(message)) return reject(socket, '消息格式无效');
    if (!this.room) return socket.close(1000, '房间已结束');
    const seat = this.sockets.indexOf(socket);
    try {
      if (seat < 0) {
        if (socket.readyState !== 1) return;
        if (message.type !== 'join') return reject(socket, '请先加入房间');
        return this.join(socket, message);
      }
      switch (message.type) {
        case 'sync': {
          const players = this.players();
          return send(socket, { type: 'state', view: this.view(seat, players), players });
        }
        case 'rematch': return this.rematch(socket, seat, message);
        case 'configure': return this.configure(socket, seat, message);
        case 'action': return await this.act(socket, seat, message);
        default: return reject(socket, '不支持的消息');
      }
    } catch {
      // 丢弃尚未提交的内存变化。客户端可使用同一个操作编号重试。
      this.restore();
      reject(socket, '房间暂时无法同步，请重试', message.actionId);
    }
  }

  webSocketClose(socket, code) {
    const seat = this.sockets.indexOf(socket);
    if (seat >= 0) {
      this.sockets[seat] = null;
      if (this.room) this.broadcast();
    }
    if (socket.readyState < 3) socket.close(1000);
  }

  webSocketError(socket) {
    this.webSocketClose(socket, 1000);
  }

  prepareRanking() {
    if (this.room.ranked && !this.room.ladder && this.match.view(-1).phase==='ended') {
      this.room.rankAt ??= Date.now();
    }
  }

  async submitRanking() {
    const {config,players,rankAt} = this.room;
    const response = await this.env.LADDER.getByName('global').fetch('https://ladder/settle',{
      method:'POST',
      body:JSON.stringify({match:config.matchId,at:rankAt,winner:this.match.view(-1).result.winner,
        players:players.map(p=>({id:p.rankId,name:p.name}))})
    });
    if (!response.ok) throw Error('天梯暂时不可用');
    this.room.ladder = await response.json();
    this.room.rankAt = null;
    this.save();
    this.broadcast();
  }

  async alarm() {
    if (!this.room) return;
    if (Date.now() >= this.room.updated + roomLifetime) {
      for (const socket of this.ctx.getWebSockets()) socket.close(1000, '房间已到期');
      this.room = null;
      this.match = null;
      await this.ctx.storage.deleteAll();
      return;
    }
    if (this.room.finishAt && Date.now() >= this.room.finishAt) {
      this.match.finish();
      this.room.finishAt = null;
      this.prepareRanking();
      this.save();
      this.broadcast();
    }
    if (this.room.rankAt) {
      // 先约定重试时间。即使房间在返回途中休眠，天梯也会按对局 ID 去重。
      await this.ctx.storage.setAlarm(Date.now()+30000);
      await this.submitRanking();
    }
    await this.ctx.storage.setAlarm(this.room.finishAt ?? this.room.updated + roomLifetime);
  }
}
