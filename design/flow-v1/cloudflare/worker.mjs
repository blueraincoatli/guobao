import { playerId } from './ladder.mjs';
export { Ladder } from './ladder.mjs';
export { GameRoom } from './game-room.mjs';
export { Accounts } from './accounts.mjs';

async function accountRequest(request, env, url) {
  const action = url.pathname.slice('/api/account/'.length);
  if (!['me','code','verify','save','logout'].includes(action)) return error('没有这个接口。',404);
  if (request.method !== (action==='me'?'GET':'POST')) return error('请求方式错误',405);
  if (request.method==='POST') {
    if (request.headers.get('Origin')!==url.origin || request.headers.get('Content-Type')?.split(';')[0]!=='application/json') return error('请从游戏页面操作',403);
    const limit=action==='code'?2048:1024*1024;
    const length=Number(request.headers.get('Content-Length'));
    if (!length || length>limit) return error('存档过大或请求为空，请导出本机备份',413);
    if (action==='code'||action==='verify') {
      const ip=request.headers.get('CF-Connecting-IP')||'local';
      if (!(await env.CODE_LIMIT.limit({key:action+':'+ip})).success) return error('操作太频繁，请稍后再试',429);
    }
    const payload=await request.clone().json().catch(()=>null);
    if(!payload || typeof payload!=='object'||Array.isArray(payload)) return error('请求格式错误',400);
  }
  return env.ACCOUNTS.getByName('global').fetch(request);
}

async function rankedRequest(request,env) {
  const headers = new Headers(request.headers);
  const internal = new URL('/internal/rank',request.url);
  const response=await env.ACCOUNTS.getByName('global').fetch(internal,{headers:{Cookie:headers.get('Cookie')||''}});
  const {id}=await response.json();
  headers.set('Cookie',id?'gb_player='+id:'');
  return new Request(request,{headers});
}

function error(message, status) {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/account/')) return accountRequest(request,env,url);
    if (url.pathname === '/api/ladder') {
      if (request.method !== 'GET') return error('仅支持查询天梯。',405);
      return env.LADDER.getByName('global').fetch(await rankedRequest(request,env));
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
      return env.ROOMS.getByName(match[1] ? 'number:' + match[1] : room).fetch(await rankedRequest(request,env));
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
