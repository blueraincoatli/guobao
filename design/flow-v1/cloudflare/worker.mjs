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
    if (url.pathname === '/api/rooms' || url.pathname === '/api/rooms/join' || url.pathname === '/ws') {
      if (request.headers.get('Origin') !== url.origin) return error('请从本游戏页面进入房间。', 403);
      if (url.pathname !== '/ws') {
        if (request.method !== 'POST') return error('请通过创建房间按钮开局。', 405);
        const ip = request.headers.get('CF-Connecting-IP') || 'local';
        if (!(await env.ROOM_LIMIT.limit({key:ip})).success) return error('操作太频繁，请稍后再试。', 429);
        const lookup = url.pathname.endsWith('/join');
        const number = url.searchParams.get('number');
        if (lookup && !/^[1-9]\d{5}$/.test(number || '')) return error('请输入六位房间号。',400);
        url.search = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const code = lookup ? number : String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
          const stub = env.ROOMS.getByName('number:' + code);
          if (!lookup) url.searchParams.set('room', code + '-' + crypto.randomUUID().replaceAll('-', ''));
          const response = await stub.fetch(new Request(url, { method: 'POST' }));
          if (!lookup && response.status === 409) continue;
          if (!response.ok) return response;
          const room = await response.json();
          const invite = new URL('/three-lab/index.html', request.headers.get('Origin'));
          invite.search = new URLSearchParams({room:room.roomId, role:'player', code:room.joinCode});
          return Response.json({...room, joinUrl:invite.href}, {status:response.status,headers:{'Cache-Control':'no-store'}});
        }
        return error('暂时无法分配房间号，请重试。',503);
      }
      const room = url.searchParams.get('room') || '';
      const match = /^(?:([1-9]\d{5})-)?[a-f0-9]{32}$/.exec(room);
      if (!match) return error('房间链接不完整。', 400);
      if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return error('需要游戏页面发起的 WebSocket 连接。', 426);
      }
      return env.ROOMS.getByName(match[1] ? 'number:' + match[1] : room).fetch(request);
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
      // Mark a visit to the public address just once. The client consumes the
      // marker before opening the menu, so refreshes keep their normal behavior.
      if (!['room','continue','scenario','bay','edit','menu','ladder','intro'].some(key=>url.searchParams.has(key))) {
        url.searchParams.set('intro','auto');
      }
      url.pathname = '/three-lab/index.html';
      return new Response(null,{status:302,headers:{Location:url.href,'Cache-Control':'no-store'}});
    }
    return env.ASSETS.fetch(request);
  }
};
