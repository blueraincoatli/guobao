'use strict';
// 局域网客厅：服务端持有完整对局，每个连接只收到其允许查看的视图。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const ROOT = __dirname;
const MAX_MESSAGE = 65536;
const FIGHTERS = ['linjin', 'baici', 'youzhun', 'lishan'];
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf', '.txt':'text/plain; charset=utf-8', '.md':'text/plain; charset=utf-8', '.ico':'image/x-icon', '.mp4':'video/mp4', '.mp3':'audio/mpeg', '.glb':'model/gltf-binary', '.bin':'application/octet-stream' };
function token(bytes = 24) { return crypto.randomBytes(bytes).toString('base64url'); }
function publicPlayers(room) { return room.players.map((p, seat) => p ? { seat, name:p.name, fighter:p.fighter, connected:!!p.conn, configured:p.configured } : { seat, name:'玩家' + (seat + 1), fighter:FIGHTERS[seat], connected:false, configured:false }); }
function localAddresses() {
  try { return Object.values(os.networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map(a => a.address); }
  catch (_) { return []; }
}

function createServer(options = {}) {
  const configuredOrigin=options.publicOrigin||process.env.PUBLIC_ORIGIN||'';
  const publicOrigin=configuredOrigin?new URL(configuredOrigin).origin:'';
  if(publicOrigin&&!/^https?:\/\//.test(publicOrigin))throw Error('PUBLIC_ORIGIN必须是HTTP或HTTPS地址');
  const engine = options.engine || require('./game/engine.js');
  const rooms = new Map(), clients = new Set();
  const animationMs = options.animationMs == null ? 1300 : options.animationMs;
  let server;
  function newRoom(savedId) {
    let id = savedId;
    if (!id) do { id = crypto.randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(id));
    if (rooms.has(id)) throw Error('赛事房间编号重复');
    const room = {id,hostToken:token(),joinCode:String(crypto.randomInt(100000,1000000)),players:[null,null],hosts:new Set(),match:null,revision:0,updated:Date.now(),finishTimer:null,remaining:null};
    rooms.set(room.id,room);
    return room;
  }
  function newSeat(name, seat) {
    return {name,fighter:FIGHTERS[seat],cards:null,configured:false,resumeToken:token(),conn:null,seen:new Set()};
  }
  function packRoom(room) {
    return {id:room.id,viewerToken:room.viewerToken,revision:room.revision,
      players:room.players.map(({name,fighter,cards,configured,resumeToken,seen}) =>
        ({name,fighter,cards,configured,resumeToken,seen:[...seen]})),
      journal:room.journal && {...room.journal,actions:room.journal.actions.slice()},
      phase:room.match?.view(-1).phase};
  }
  function restoreRoom(room, saved) {
    room.revision=saved.revision;
    saved.players.forEach((player,i) => Object.assign(room.players[i],player,{seen:new Set(player.seen)}));
    room.journal=saved.journal;
    room.match=null;
    if (!saved.journal) return;
    const {config,actions} = saved.journal;
    const match = engine.create(config);
    for (const [seat,action] of actions) {
      if (match.view(-1).phase==='animating') match.finish();
      if (!match.restoreAction(seat,action).ok) throw Error('行动记录无法重放');
    }
    if (saved.phase!=='animating' && match.view(-1).phase==='animating') match.finish();
    if (match.view(-1).phase!==saved.phase) throw Error('对局阶段不匹配');
    room.match=match;
  }
  function saveRoom(room, before) {
    if (!before) return;
    try { events.checkpoint(room); }
    catch (err) {
      restoreRoom(room,before);
      throw Error('当前一手未能保存，请检查房主设备的存储空间后重试');
    }
  }
  const {tournaments,eventStore} = require('./tournament.cjs');
  const events = tournaments((names,eventId,saved) => {
    const room = newRoom(saved?.id);
    room.eventId = eventId;
    room.viewerToken = saved?.viewerToken || token();
    room.players = names.map(newSeat);
    if (saved) {
      try { restoreRoom(room,saved); }
      catch (err) { rooms.delete(room.id);throw err; }
    }
    return room;
  }, room => {
    stopFinish(room);
    rooms.delete(room.id);
    for (const client of [...room.hosts, ...room.players.map(p => p.conn)]) if (client) closeClient(client);
  });
  function paused(room) { return !!room.match && ((!room.viewerToken && !room.hosts.size) || room.players.some(p => !p || !p.conn)); }
  function startMatch(room) {
    stopFinish(room);room.remaining=null;
    const config={decks:room.players.map(p=>p.cards.slice()),fighters:room.players.map(p=>p.fighter),names:room.players.map(p=>p.name),seed:options.seed??crypto.randomBytes(4).readUInt32LE()};
    config.initiative=engine.nextInitiative(room.match?.view(-1),()=>crypto.randomInt(2));
    room.match=engine.create(config);
    if (room.eventId) room.journal={config:{...config,matchId:room.match.view(-1).id},actions:[]};
  }
  function startEventMatch(room) {
    if (room.viewerToken && !room.match && room.players.every(p => p.configured && p.conn)) startMatch(room);
  }
  function viewFor(room, seat) {
    let view;
    if (room.match) view = room.match.view(seat);
    else {
      const ps = publicPlayers(room);
      view = { id:room.id, revision:room.revision, phase:'lobby', turn:0, swapDone:[false,false], board:[], lanes:[[0,0],[0,0],[0,0]], handCounts:[0,0], deckCounts:[15,15], seat, fighters:ps.map(p => p.fighter), names:ps.map(p => p.name), result:null, notice:'' };
      if (seat >= 0) view.hand = [];
    }
    // Public 永远没有 hand；engine 的完整内部状态不通过网络发送。
    if (seat < 0) delete view.hand;
    view.paused = paused(room);
    if (room.viewerToken) view.tournament = true;
    view.hostConnected = !!room.hosts.size;
    view.players = publicPlayers(room);
    view.canStart = (!room.match || room.match.view(-1).phase==='ended') && room.players.every(p => p && p.conn && p.configured);
    return view;
  }
  function write(client, object) {
    if (!client || client.closed) return;
    const payload = Buffer.from(JSON.stringify(object));
    let header;
    if (payload.length < 126) { header = Buffer.from([0x81, payload.length]); }
    else if (payload.length <= 65535) { header = Buffer.alloc(4); header[0]=0x81;header[1]=126;header.writeUInt16BE(payload.length,2); }
    else { header=Buffer.alloc(10);header[0]=0x81;header[1]=127;header.writeBigUInt64BE(BigInt(payload.length),2); }
    client.socket.write(Buffer.concat([header,payload]));
  }
  function error(client, message, actionId) { write(client, { type:'error', message, ...(actionId ? { actionId } : {}) }); }
  function broadcast(room, motion) {
    for (const client of room.hosts) write(client,{type:'state',view:viewFor(room,-1),players:publicPlayers(room),...(motion?{motion}:{} )});
    room.players.forEach((p, seat) => { if(p && p.conn) write(p.conn,{type:'state',view:viewFor(room,seat),players:publicPlayers(room),...(motion?{motion}:{} )}); });
  }
  function stopFinish(room) {
    if(room.finishTimer) { room.remaining=Math.max(0,room.finishDue-Date.now());clearTimeout(room.finishTimer);room.finishTimer=null; }
  }
  function resumeFinish(room) {
    if(!room.match || paused(room) || room.match.view(-1).phase!=='animating' || room.finishTimer) return;
    const current=room.match,delay=room.remaining == null ? animationMs : Math.max(50,room.remaining);
    room.finishDue=Date.now()+delay;
    room.finishTimer=setTimeout(() => {
      room.finishTimer=null;room.remaining=null;
      if(room.match!==current || paused(room))return;
      const before=room.eventId && packRoom(room);
      current.finish();
      try { saveRoom(room,before); } catch { room.remaining=2000;resumeFinish(room);return; }
      broadcast(room);
    },delay);
  }
  function detach(client) {
    if(client.closed)return;client.closed=true;clients.delete(client);clearTimeout(client.joinTimer);
    const room=client.room;if(!room)return;
    room.hosts.delete(client);
    if(client.seat>=0 && room.players[client.seat] && room.players[client.seat].conn===client)room.players[client.seat].conn=null;
    if(paused(room))stopFinish(room);
    room.updated=Date.now();broadcast(room);resumeFinish(room);
  }
  function closeClient(client, code=1000) {
    if(client.closed)return;
    const payload=Buffer.alloc(2);payload.writeUInt16BE(code);
    try{client.socket.write(Buffer.concat([Buffer.from([0x88,2]),payload]));}catch(_){}
    detach(client);client.socket.end();
  }
  function join(client,m) {
    if(client.room)return error(client,'已经进入房间');
    const room=rooms.get(String(m.roomId||''));if(!room)return error(client,'房间不存在，请重新加入');
    if(m.role==='viewer' && room.viewerToken && m.token===room.viewerToken) {
      client.role='viewer';client.seat=-1;room.hosts.add(client);
    } else if(m.role==='host') {
      if(typeof m.token!=='string'||m.token!==room.hostToken)return error(client,'投影链接已失效');
      client.role='host';client.seat=-1;room.hosts.add(client);
    } else if(m.role==='player') {
      let seat=-1;
      if(typeof m.resumeToken==='string')seat=room.players.findIndex(p=>p && p.resumeToken===m.resumeToken);
      if(seat<0) {
        if(room.viewerToken)return error(client,'请从赛事房间进入本场');
        if(String(m.joinCode||'')!==room.joinCode)return error(client,'加入码不正确');
        if(room.match)return error(client,'对局已开始，请用原手机恢复');
        seat=room.players.findIndex(p=>!p);
        if(seat<0)return error(client,'两位玩家已到齐，请用原手机恢复');
        room.players[seat]=newSeat('玩家'+(seat+1),seat);
      }
      const player=room.players[seat],old=player.conn;
      player.conn=client;client.role='player';client.seat=seat;
      if(old && old!==client)closeClient(old);
    } else return error(client,'请选择投影端或玩家');
    client.room=room;clearTimeout(client.joinTimer);room.updated=Date.now();
    write(client,{type:'joined',roomId:room.id,role:client.role,seat:client.seat,...(client.seat>=0?{resumeToken:room.players[client.seat].resumeToken}:{}),view:viewFor(room,client.seat),players:publicPlayers(room)});
    if (room.eventId && !room.match && room.players.every(p=>p.configured && p.conn)) {
      const before=packRoom(room);startEventMatch(room);saveRoom(room,before);
    }
    broadcast(room);resumeFinish(room);
  }
  function receive(client,m) {
    if(!m || typeof m!=='object' || Array.isArray(m))return error(client,'消息格式不正确');
    if(m.type==='join')return join(client,m);
    const room=client.room;if(!room)return error(client,'请先加入房间');room.updated=Date.now();
    if(m.type==='configure') {
      if(client.seat<0)return error(client,'请在玩家手机上配置');
      if(room.match && (room.eventId || room.match.view(-1).phase!=='ended'))return error(client,'对局已经开始');
      if(!FIGHTERS.includes(m.fighter))return error(client,'请选择一位拳手');
      const report=engine.validateDeck(m.cards);
      if(!report || !report.valid)return error(client,(report && report.errors && report.errors.join('；'))||'牌组需要合法的15张牌');
      const before=room.eventId && packRoom(room);
      const p=room.players[client.seat];p.cards=m.cards.slice();p.fighter=m.fighter;p.configured=true;
      if(!room.viewerToken && typeof m.name==='string' && m.name.trim())p.name=m.name.trim().slice(0,24);
      room.revision++;
      startEventMatch(room);saveRoom(room,before);
      write(client,{type:'configured',seat:client.seat,player:publicPlayers(room)[client.seat]});broadcast(room);return;
    }
    if(m.type==='start') {
      if(client.role!=='host')return error(client,'由投影端开始对局');
      if(room.match && room.match.view(-1).phase!=='ended')return error(client,'对局正在进行');
      if(!room.players.every(p=>p && p.conn && p.configured))return error(client,'等待两位玩家各自完成组牌');
      try{startMatch(room);}
      catch(e){return error(client,'无法开赛：'+e.message);}
      broadcast(room);return;
    }
    if(m.type==='action') {
      if(client.seat<0)return error(client,'投影只显示公共棋盘',m.actionId);
      if(!room.match)return error(client,'等待投影端开始',m.actionId);
      if(paused(room))return error(client,'有人暂时断开，重连后继续',m.actionId);
      if(typeof m.actionId!=='string'||m.actionId.length<1||m.actionId.length>100)return error(client,'操作编号不正确');
      const p=room.players[client.seat];if(p.seen.has(m.actionId))return error(client,'此操作已经处理',m.actionId);
      if(m.matchId && m.matchId!==room.match.view(-1).id)return error(client,'这是上一局的操作，请刷新牌局',m.actionId);
      if(!Number.isInteger(m.revision)||m.revision!==room.match.view(-1).revision)return error(client,'牌局已变化，请按当前画面重新操作',m.actionId);
      if(!m.action || !['swap','ready','place','pass','regroup','ability','reconnect'].includes(m.action.type))return error(client,'不支持的操作',m.actionId);
      const before=room.eventId && packRoom(room);
      let result;
      try{result=room.match.act(client.seat,m.action,m.revision);}catch(e){return error(client,'本次操作无法执行',m.actionId);}
      if(!result || !result.ok)return error(client,result && result.error || '本次操作无法执行',m.actionId);
      p.seen.add(m.actionId);if(p.seen.size>256)p.seen.delete(p.seen.values().next().value);
      if (room.journal) {
        const {type,hi,ti,wire,indices}=m.action;
        const action={type};
        if (type==='swap'||type==='regroup') action.indices=indices;
        if (type==='place') Object.assign(action,{hi,ti,wire,rulesVersion:room.match.view(-1).rulesVersion});
        if (type==='ability') action.rulesVersion=room.match.view(-1).rulesVersion;
        if (['ability','reconnect'].includes(type)) action.ti=ti;
        room.journal.actions.push([client.seat,action]);
        try {saveRoom(room,before);} catch (err) {return error(client,err.message,m.actionId);}
      }
      write(client,{type:'ack',actionId:m.actionId,revision:room.match.view(-1).revision});
      broadcast(room,result.motion);if(room.match.view(-1).phase==='animating'){room.remaining=animationMs;resumeFinish(room);}return;
    }
    if(m.type==='sync'){write(client,{type:'state',view:viewFor(room,client.seat),players:publicPlayers(room)});return;}
    error(client,'不支持的消息');
  }
  function parseFrames(client,data) {
    if(client.closed)return;client.buffer=Buffer.concat([client.buffer,data]);
    if(client.buffer.length>MAX_MESSAGE*3)return closeClient(client,1009);
    while(client.buffer.length>=2 && !client.closed) {
      const b=client.buffer,fin=!!(b[0]&128),op=b[0]&15,masked=!!(b[1]&128);let length=b[1]&127,offset=2;
      if((b[0]&112)||!masked)return closeClient(client,1002);
      if(length===126){if(b.length<4)return;length=b.readUInt16BE(2);offset=4;}
      else if(length===127){if(b.length<10)return;const n=b.readBigUInt64BE(2);if(n>BigInt(MAX_MESSAGE))return closeClient(client,1009);length=Number(n);offset=10;}
      if(length>MAX_MESSAGE||(op>=8&&(!fin||length>125)))return closeClient(client,1009);
      if(b.length<offset+4+length)return;
      const mask=b.subarray(offset,offset+4),payload=Buffer.from(b.subarray(offset+4,offset+4+length));
      for(let i=0;i<length;i++)payload[i]^=mask[i%4];client.buffer=b.subarray(offset+4+length);
      if(op===8){closeClient(client);return;}
      if(op===9){client.socket.write(Buffer.concat([Buffer.from([0x8a,payload.length]),payload]));continue;}
      if(op===10){client.alive=true;continue;}
      if(op===2)return closeClient(client,1003);
      if(op===1){if(client.fragments)return closeClient(client,1002);client.fragments=fin?null:[payload];}
      else if(op===0){if(!client.fragments)return closeClient(client,1002);client.fragments.push(payload);if(Buffer.concat(client.fragments).length>MAX_MESSAGE)return closeClient(client,1009);}
      else return closeClient(client,1002);
      if(!fin)continue;
      const complete=op===0?Buffer.concat(client.fragments):payload;client.fragments=null;
      // 手机运行时不带完整 ICU；回编码校验同样能拒绝无效 UTF-8。
      const decoded=complete.toString('utf8');
      if(!Buffer.from(decoded,'utf8').equals(complete)){error(client,'消息格式不正确');continue;}
      let message;try{message=JSON.parse(decoded);}catch(_){error(client,'消息格式不正确');continue;}
      try{receive(client,message);}catch(_){error(client,'本次请求无法执行');}
    }
  }
  function json(res,status,body) { res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body)); }
  function requestOrigin(req){return publicOrigin||'http://'+req.headers.host;}
  function sameOrigin(req) { return !req.headers.origin || req.headers.origin===requestOrigin(req); }
  server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/healthz'&&(req.method==='GET'||req.method==='HEAD'))return json(res,200,{ok:true,version:engine.version,cards:Object.keys(engine.cards).length});
    if(url.pathname==='/api/network'&&req.method==='GET'){
      const port=server.address().port,addresses=options.addresses?options.addresses():localAddresses();
      return json(res,200,{port,addresses,urls:addresses.map(ip=>'http://'+ip+':'+port+'/room.html'),localUrl:'http://127.0.0.1:'+port+'/room.html',publicUrl:publicOrigin?publicOrigin+'/room.html':null});
    }
    const eventRoute = /^\/api\/events\/(create|join|state|start|withdraw)$/.exec(url.pathname);
    if (eventRoute && req.method === 'POST') {
      if (!sameOrigin(req) || !(req.headers['content-type'] || '').startsWith('application/json')) return json(res,403,{error:'请从赛事页面操作'});
      if (options.phoneHost && eventRoute[1] === 'create' && !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return json(res,403,{error:'请在房主手机上创建赛事'});
      let body = '';
      req.on('data', chunk => {body += chunk; if (body.length > 4096) req.destroy();});
      req.on('end', () => {
        try {json(res,200,events.dispatch(eventRoute[1],JSON.parse(body)));}
        catch(e) {json(res,400,{error:e.message});}
      });
      req.setEncoding('utf8');
      return;
    }
    if(url.pathname==='/api/rooms'&&req.method==='POST'){
      if(!sameOrigin(req))return json(res,403,{error:'请从本机客厅页面创建房间'});
      if(rooms.size>=100)return json(res,503,{error:'房间过多，请重新启动客厅'});
      let raw='',tooLarge=false;
      req.on('data',chunk=>{raw+=chunk;if(raw.length>MAX_MESSAGE){tooLarge=true;req.destroy();}});
      req.on('end',()=>{
        if(tooLarge)return;let config;try{config=raw?JSON.parse(raw):{};}catch(_){return json(res,400,{error:'配置格式不正确'});}
        const room=newRoom(),id=room.id;
        const host=String(req.headers.host||'127.0.0.1:'+server.address().port);const joinUrl=(publicOrigin||'http://'+host)+'/index.html?room='+encodeURIComponent(id)+'&role=player&code='+room.joinCode+'#setup';
        json(res,201,{roomId:id,hostToken:room.hostToken,joinCode:room.joinCode,joinUrl});
      });return;
    }
    if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'不支持的请求'});
    let pathname;try{pathname=decodeURIComponent(url.pathname);}catch(_){return json(res,400,{error:'地址不正确'});}
    if(pathname==='/'||pathname==='')pathname='/room.html';
    if(pathname.includes('\0')||pathname.split(/[\\/]/).some(p=>p.startsWith('.')))return json(res,404,{error:'未找到页面'});
    const target=path.resolve(ROOT,'.'+pathname),relative=path.relative(ROOT,target),ext=path.extname(target).toLowerCase();
    const gameData=pathname==='/three-lab/assets/hand.bin'||/^\/three-lab\/assets\/fighters-v2\/skin\/[a-z]+\.bin$/.test(pathname);
    if(relative.startsWith('..')||path.isAbsolute(relative)||!MIME[ext]||(ext==='.bin'&&!gameData))return json(res,404,{error:'未找到页面'});
    fs.stat(target,(e,stat)=>{
      if(e||!stat.isFile())return json(res,404,{error:'未找到页面'});
      const headers={'Content-Type':MIME[ext],'Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'};
      let start=0,end=stat.size-1,code=200;
      if(ext==='.mp4'){
        headers['Accept-Ranges']='bytes';
        const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
        if(range&&(range[1]||range[2])){
          start=range[1]?Number(range[1]):Math.max(0,stat.size-Number(range[2]));
          if(range[1]&&range[2])end=Math.min(end,Number(range[2]));
          if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+stat.size});res.end();return;}
          code=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;headers['Content-Length']=end-start+1;
        }
      }
      res.writeHead(code,headers);
      if(req.method==='HEAD'||!stat.size){res.end();return;}
      const stream=fs.createReadStream(target,{start,end});
      res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy()).pipe(res);
    });
  });
  server.on('upgrade',(req,socket,head)=>{
    let url;try{url=new URL(req.url,'http://localhost');}catch(_){socket.destroy();return;}
    const key=req.headers['sec-websocket-key'];
    if(url.pathname!=='/ws'||req.headers.upgrade?.toLowerCase()!=='websocket'||req.headers['sec-websocket-version']!=='13'||!key||Buffer.from(key,'base64').length!==16||req.headers.origin!==requestOrigin(req)){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
    const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
    const client={socket,buffer:Buffer.alloc(0),fragments:null,room:null,seat:-1,role:null,closed:false,alive:true};clients.add(client);
    client.joinTimer=setTimeout(()=>{if(!client.room)closeClient(client,1008);},15000);
    socket.on('data',chunk=>parseFrames(client,chunk));socket.on('close',()=>detach(client));socket.on('error',()=>detach(client));
    if(head.length)parseFrames(client,head);
  });
  const heartbeat=setInterval(()=>{
    events.sweep(Date.now());
    clients.forEach(c=>{if(!c.alive){c.socket.destroy();detach(c);return;}c.alive=false;try{c.socket.write(Buffer.from([0x89,0]));}catch(_){detach(c);}});
    for(const [id,room]of rooms)if(!room.eventId&&!room.hosts.size&&room.players.every(p=>!p||!p.conn)&&Date.now()-room.updated>12*60*60*1000){stopFinish(room);rooms.delete(id);}
  },20000);heartbeat.unref();
  function listen(port=options.port==null?Number(process.env.PORT)||8787:options.port,host=options.host||process.env.HOST||'0.0.0.0') {
    return new Promise((resolve,reject)=>{
      server.once('error',reject);
      server.listen(port,host,()=>{
        server.removeListener('error',reject);
        try {
          const directory=path.resolve(options.eventDirectory || process.env.GUOBAO_EVENT_DIR || path.join(os.homedir(),'.guobao','events-'+server.address().port));
          const rel=path.relative(ROOT,directory);
          if (!rel || (!path.isAbsolute(rel) && rel!=='..' && !rel.startsWith('..'+path.sep))) throw Error('赛事存档目录须位于网页目录之外');
          events.attach(eventStore(directory,packRoom));
          events.sweep(Date.now());
          resolve(server.address());
        } catch (err) {server.close(()=>reject(err));}
      });
    });
  }
  function close(){clearInterval(heartbeat);rooms.forEach(stopFinish);clients.forEach(c=>{detach(c);c.socket.destroy();});return new Promise(resolve=>server.close(resolve));}
  return {server,listen,close,rooms};
}
module.exports={createServer};
if(require.main===module){
  const app=createServer();app.listen().then(address=>{
    console.log('\n义体过保客厅已启动。保持此窗口开启。');
    console.log('电脑打开：http://127.0.0.1:'+address.port+'/room.html');
    localAddresses().forEach(ip=>console.log('手机同一Wi-Fi打开：http://'+ip+':'+address.port+'/room.html'));
    console.log('按 Ctrl+C 关闭客厅。\n');
  }).catch(e=>{console.error('无法启动客厅：'+e.message);process.exitCode=1;});
  ['SIGINT','SIGTERM'].forEach(signal=>process.on(signal,()=>app.close().then(()=>process.exit(0))));
}
