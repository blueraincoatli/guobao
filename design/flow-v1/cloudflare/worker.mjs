import { playerId } from './ladder.mjs';
export { Ladder } from './ladder.mjs';
export { GameRoom } from './game-room.mjs';

function error(message, status) {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ladder') {
      if (request.method !== 'GET') return error('仅支持查询天梯。',405);
      return env.LADDER.getByName('global').fetch(request);
    }
    if (url.pathname === '/three-lab/index.html' && request.method==='GET' && !playerId(request)) {
      const asset = await env.ASSETS.fetch(request);
      const page = new Response(asset.body,asset);
      const id = crypto.randomUUID().replaceAll('-','');
      const secure = url.protocol==='https:' ? '; Secure' : '';
      page.headers.append('Set-Cookie','gb_player='+id+'; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax'+secure);
      page.headers.set('Cache-Control','private, no-store');
      return page;
    }
    if (url.pathname === '/healthz') {
      return Response.json({ ok: true, service: 'guobao-rooms' });
    }
    if (url.pathname === '/api/rooms' || url.pathname === '/ws') {
      if (request.headers.get('Origin') !== url.origin) return error('请从本游戏页面进入房间。', 403);
      if (url.pathname === '/api/rooms') {
        if (request.method !== 'POST') return error('请通过创建房间按钮开局。', 405);
        const room = crypto.randomUUID().replaceAll('-', '');
        url.search = '';
        url.searchParams.set('room', room);
        return env.ROOMS.getByName(room).fetch(new Request(url, { method: 'POST' }));
      }
      const room = url.searchParams.get('room') || '';
      if (!/^[a-f0-9]{32}$/.test(room)) return error('房间链接不完整。', 400);
      if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return error('需要游戏页面发起的 WebSocket 连接。', 426);
      }
      return env.ROOMS.getByName(room).fetch(request);
    }
    if (url.pathname.startsWith('/api/')) return error('没有这个接口。', 404);
    if (!['GET', 'HEAD'].includes(request.method)) return error('不支持的请求。', 405);
    // Older invitations keep their room and seat while opening the 3D client.
    if ((url.pathname === '/index.html' && url.searchParams.get('ui') !== 'three') ||
        (url.pathname === '/battle/index.html' && url.searchParams.has('room'))) {
      url.pathname = '/three-lab/index.html';
      url.hash = '';
      return Response.redirect(url.href, 302);
    }
    if (url.pathname === '/room.html') {
      url.pathname = '/online.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    if (url.pathname === '/') {
      url.pathname = '/three-lab/index.html';
      return Response.redirect(url.href, 302);
    }
    return env.ASSETS.fetch(request);
  }
};
