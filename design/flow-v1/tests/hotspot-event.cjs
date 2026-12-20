'use strict';
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const {fork} = require('node:child_process');
const {once} = require('node:events');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const { createServer } = require('../server.cjs');
const { schedule } = require('../tournament.cjs');
const engine = require('../game/engine.js');
const identity = () => randomBytes(24).toString('hex');

async function test(origin, restart, directory) {
  for (let size=2;size<=6;size++) {
    const games=schedule(Array.from({length:size},(_,i)=>String(i+1)));
    for(let i=1;i<=size;i++){
      const first=games.filter(g=>g.pair[0]===String(i)).length;
      assert(Math.abs(2*first-(size-1))<=1);
    }
    assert.equal(games.length,size*(size-1)/2);
    assert.equal(new Set(games.map(g=>g.pair.slice().sort().join(','))).size,games.length);
  }
  const mock=require('../tournament.cjs').tournaments(()=>({
    id:identity(),players:[{},{}],match:{view:()=>({phase:'playing'})}
  }),()=>{});
  const ownerKey=identity(),host=mock.dispatch('create',{key:ownerKey,name:'房主',playing:false});
  const request=(action,data={})=>mock.dispatch(action,{key:ownerKey,id:host.id,...data});
  for(let i=0;i<4;i++)request('join',{key:identity(),playing:true,name:'选手'+i});
  const active=request('start'),nonPlaying=active.members.find(m=>m.playing&&!active.games[0].pair.includes(m.id));
  const partial=request('withdraw',{member:nonPlaying.id});
  assert.equal(partial.match.room,active.match.room);
  assert.equal(partial.games.filter(g=>g.withdrawn).length,3);
  const withdrawn=request('withdraw',{member:active.games[0].pair[0]});
  assert(withdrawn.index>0);assert.equal(withdrawn.games[0].result.winner,1);
  assert.equal(withdrawn.games.find(g=>g.withdrawn?.length===2).result.winner,-1);
  const keys=Array.from({length:7},identity);
  let id;
  async function post(action,key,extra={}) {
    const r=await fetch(origin+'/api/events/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,key,...extra})});
    const data=await r.json();
    if(!r.ok)throw Error(data.error);
    return data;
  }
  const owner=await post('create',keys[0],{name:'裁判',playing:false});
  id=owner.id;
  for(let i=1;i<=6;i++)await post('join',keys[i],{playing:true,name:'选手'+i});
  await assert.rejects(post('join',identity(),{name:'第七人',playing:true}),/六位/);
  await assert.rejects(post('start',keys[1]),/房主/);
  if(restart) {
    const lobby=await post('state',keys[0]);
    await restart();
    assert.deepEqual(await post('state',keys[0]),lobby);
  }
  assert.equal((await post('start',keys[0])).games.length,15);
  async function connect(match) {
    const socket=new WebSocket(origin.replace(/^http/,'ws')+'/ws',{headers:{Origin:origin}});
    const peer={socket,view:null,errors:[]};
    socket.onopen=()=>socket.send(JSON.stringify(match.viewer?
      {type:'join',role:'viewer',roomId:match.room,token:match.viewer}:
      {type:'join',role:'player',roomId:match.room,resumeToken:match.resume}));
    socket.onmessage=e=>{
      const m=JSON.parse(e.data);
      if(m.view)peer.view=m.view;
      if(m.type==='error')peer.errors.push(m);
    };
    await until(()=>peer.view);
    return peer;
  }
  async function until(predicate) {
    for(let n=0;n<500;n++) {if(predicate())return;await delay(10);}
    throw Error('等待牌局更新超时');
  }
  const send=(p,m)=>p.socket.send(JSON.stringify(m));
  async function act(p,action) {
    const revision=p.view.revision;
    send(p,{type:'action',action,revision,matchId:p.view.id,actionId:randomUUID()});
    await until(()=>p.view.revision>revision);
  }
  for(let i=0;i<15;i++) {
    const states=await Promise.all(keys.map(key=>post('state',key)));
    assert(states.every(s=>s.index===i));
    const seats=states.filter(s=>s.match.resume).map(s=>s.match).sort((a,b)=>a.seat-b.seat);
    assert.equal(seats.length,2);
    let viewer=await connect(states[0].match);
    const players=await Promise.all(seats.map(connect));
    players.forEach((p,seat)=>send(p,{type:'configure',fighter:'linjin',cards:engine.decks[seat].cards}));
    await until(()=>players.every(p=>p.view.phase==='swap')&&viewer.view.phase==='swap');
    assert.equal(viewer.view.hand,undefined);
    assert(players.every(p=>p.view.hand.length===5));
    if(i===0) {
      send(viewer,{type:'start'});
      await until(()=>viewer.errors.length);
      players[0].socket.close();
      await until(()=>players[1].view.paused);
      players[0]=await connect(seats[0]);
      await until(()=>!players[1].view.paused);
    }
    await act(players[0],{type:'ready'});
    await until(()=>players[1].view.swapDone[0]);
    await act(players[1],{type:'ready'});
    await until(()=>players.every(p=>p.view.phase==='playing'));
    const first=players[0].view.turn;
    for(const p of players)assert.deepEqual(p.view.initiative,{first,rotated:false});
    // 第一场走真实落牌与收尾动画，其余场用合法轮空检查整个赛程。
    if(i===0) {
      const p=players[first];let move;
      p.view.hand.some((card,hi)=>Array.from({length:15},(_,ti)=>ti).some(ti=>{
        if(!engine.legal(p.view,first,card,ti))return false;
        move={type:'place',hi,ti};return true;
      }));
      assert(move);
      if (directory) {
        const blocked=path.join(directory,id+'.json.tmp');
        fs.mkdirSync(blocked);
        try {
          const revision=p.view.revision;
          send(p,{type:'action',action:move,revision,actionId:'failed-write'});
          await until(()=>p.errors.some(e=>e.actionId==='failed-write'));
          assert.equal(p.view.revision,revision);
        } finally { fs.rmdirSync(blocked); }
      }
      await act(p,move);
      await until(()=>players.every(p=>p.view.phase==='playing'&&p.view.turn===1-first));
      if(restart) {
        const previous=players.map(p=>p.view);
        await restart();
        const resumed=await Promise.all(keys.map(key=>post('state',key)));
        assert.deepEqual(resumed.map(s=>s.match),states.map(s=>s.match && (s.match.resume ? {...s.match,configured:true} : s.match)));
        const observers=await connect(resumed[0].match);
        assert.equal(observers.view.hand,undefined);
        for(const seat of [0,1]){
          players[seat]=await connect(seats[seat]);
          for(const key of ['id','revision','board','lanes','turn','hand','deckCounts','swapDone','initiative'])
            assert.deepEqual(players[seat].view[key],previous[seat][key]);
        }
        await until(()=>players.every(p=>!p.view.paused));
        viewer=observers;
      }
    }
    const turn=players[0].view.turn;
    await act(players[turn],{type:'pass'});
    await until(()=>players[1-turn].view.turn===1-turn);
    await act(players[1-turn],{type:'pass'});
    await until(()=>viewer.view.phase==='ended');
    if(i===0 && restart) await restart();
    assert.equal(viewer.view.hand,undefined);
    viewer.socket.close(); players.forEach(p=>p.socket.close());
  }
  const end=await post('state',keys[0]);
  assert.equal(end.index,15);assert.equal(end.match,null);
  assert(end.games.every(g=>g.result&&g.result.total.length===2));
  if(restart){await restart();assert.deepEqual(await post('state',keys[0]),end);}
  console.log('通过：2–6 人排赛、六人 15 场、房主观战、私牌、重连、真实落牌、自动记分与换场');
  if(restart) console.log('通过：大厅、中盘、单场结算与赛事结束后强制终止进程并恢复，存储失败重试');
}
async function main(){
  if(process.env.HOTSPOT_ORIGIN)return test(process.env.HOTSPOT_ORIGIN);
  if(process.argv[2]==='--host-child'){
    const app=createServer({port:Number(process.argv[3]),host:'127.0.0.1',eventDirectory:process.argv[4],animationMs:20,seed:376});
    process.send((await app.listen()).port);return;
  }
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'guobao-event-test-'));
  let child,port=0;
  async function stop(){if(child && child.exitCode===null && !child.signalCode){const exited=once(child,'exit');child.kill('SIGKILL');await exited;}}
  async function restart(){
    await stop();
    child=fork(__filename,['--host-child',String(port),directory],{stdio:['ignore','ignore','inherit','ipc']});
    [port]=await once(child,'message');
  }
  try {await restart();await test('http://127.0.0.1:'+port,restart,directory);}
  finally {await stop();fs.rmSync(directory,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
