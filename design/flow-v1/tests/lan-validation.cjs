'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createServer}=require('../server.cjs');
const Engine=require('../game/engine.js');
const Presentation=require('../game/presentation.js');

async function run(){
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  const app=createServer({port:0,host:'127.0.0.1',animationMs:120,seed:376});
  const address=await app.listen(),origin='http://127.0.0.1:'+address.port;
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
  const results=[],pages=[],errors=[];
  function check(ok,name,detail){results.push({ok:!!ok,name,detail});assert.ok(ok,name+': '+JSON.stringify(detail));}
  async function view(page){return page.evaluate(()=>client.latest&&client.latest.view);}
  async function waitRevision(page,n){await page.waitForFunction(n=>client.latest&&client.latest.view.revision>=n,n);}
  async function send(page,object){await page.evaluate(m=>client.send(m),object);}
  async function action(page,a,id){const v=await view(page);await send(page,{type:'action',action:a,revision:v.revision,matchId:v.id,actionId:id});}
  try{
    for(let i=0;i<3;i++){
      const context=await browser.newContext({viewport:i?{width:390,height:844}:{width:1440,height:900},...(i?{isMobile:true,hasTouch:true}:{})});
      await context.addInitScript(()=>{window.wire=[];const Native=window.WebSocket;window.WebSocket=class extends Native{constructor(...args){super(...args);this.addEventListener('message',e=>{try{wire.push(JSON.parse(e.data));}catch(_){}});}};});
      const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));await page.goto(origin+'/room.html');pages.push(page);
    }
    const [host,left,right]=pages;
    const room=await host.evaluate(async()=>await(await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json());
    async function connect(page,opts){await page.evaluate(o=>{window.client=GuobaoRoom.connect(o);window.failures=[];client.onerror(m=>failures.push(m));},opts);await page.waitForFunction(()=>client.joined&&client.joined.type==='joined');return page.evaluate(()=>({seat:client.joined.seat,resume:client.joined.resumeToken}));}
    await connect(host,{roomId:room.roomId,role:'host',token:room.hostToken});
    const p0=await connect(left,{roomId:room.roomId,role:'player',joinCode:room.joinCode});
    const p1=await connect(right,{roomId:room.roomId,role:'player',joinCode:room.joinCode});
    check(p0.seat===0&&p1.seat===1,'两部独立手机上下文分配独立座位',{p0:p0.seat,p1:p1.seat});
    check(!Object.hasOwn(await view(host),'hand'),'投影加入时不含私密手牌');
    await send(left,{type:'configure',fighter:'linjin',cards:Engine.decks[0].cards,name:'爸爸'});
    await send(right,{type:'configure',fighter:'baici',cards:Engine.decks[1].cards,name:'儿子'});
    await host.waitForFunction(()=>client.latest.view.canStart);
    check((await view(host)).players.every(p=>p.configured),'两手机各自组牌后公共端显示就绪');
    await send(host,{type:'start'});await host.waitForFunction(()=>client.latest.view.phase==='swap');
    check((await view(left)).hand.length===5&&(await view(right)).hand.length===5,'各自手机获得5张起手牌');
    check(!Object.hasOwn(await view(host),'hand'),'真实开局公共投影仍无hand字段');
    check(Number.isInteger((await view(host)).presentationSeed),'公开表现种子存在');
    const seed=(await view(host)).presentationSeed;check((await view(left)).presentationSeed===seed&&(await view(right)).presentationSeed===seed,'三端使用同一权威表现种子');
    const p1Hand=(await view(right)).hand;
    check(JSON.stringify(p1Hand)===JSON.stringify(app.rooms.get(room.roomId).match.view(1).hand),'手机仅收到其绑定座位真实手牌');
    const ready0=(await view(left)).revision;await action(left,{type:'ready'},'ready-0');await waitRevision(right,ready0+1);
    await action(right,{type:'ready'},'ready-1');await host.waitForFunction(()=>client.latest.view.phase==='playing');
    const first=(await view(host)).initiative.first,actor=first?right:left,other=first?left:right;
    check((await view(host)).turn===first,'双方ready后由抽到先手的玩家开始');
    await send(left,{type:'configure',fighter:'youzhun',cards:Engine.decks[2].cards,name:'下一局配置'});
    await left.waitForFunction(()=>failures.some(e=>e.message==='对局已经开始'));
    check(JSON.stringify(app.rooms.get(room.roomId).players[0].cards)===JSON.stringify(Engine.decks[0].cards),'活动对局拒绝重配，不改变当前牌组');
    const before=(await view(host)).revision;
    await send(host,{type:'action',action:{type:'pass'},revision:before,actionId:'host-forged',seat:0});
    await host.waitForFunction(()=>failures.some(e=>e.actionId==='host-forged'));
    check((await view(host)).revision===before,'投影不能伪造玩家行动');
    await send(other,{type:'action',action:{type:'pass'},revision:before,actionId:'seat-forged',seat:first});
    await other.waitForFunction(()=>failures.some(e=>e.actionId==='seat-forged'));
    check((await view(host)).revision===before,'消息中的伪造seat无效，按连接身份校验');
    function firstMove(v){for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++)if(Engine.legal(v,v.seat,v.hand[hi],ti))return{hi,ti};return null;}
    let v=await view(actor),mv=firstMove(v),message={type:'action',action:{type:'place',hi:mv.hi,ti:mv.ti},revision:v.revision,matchId:v.id,actionId:'first-place'};
    await send(actor,message);await actor.waitForFunction(()=>client.latest.view.phase==='animating');
    await send(actor,message);await actor.waitForFunction(()=>failures.some(e=>e.actionId==='first-place'));
    check((await view(actor)).revision===v.revision+1,'重复actionId不重复落牌或抽牌');
    await other.evaluate(()=>client.close());await host.waitForFunction(()=>client.latest.view.paused);
    await new Promise(r=>setTimeout(r,200));
    check(app.rooms.get(room.roomId).match.view(-1).phase==='animating','一手机断开时暂停动画收尾与回合推进');
    const resumed=await connect(other,{roomId:room.roomId,role:'player',joinCode:room.joinCode});
    check(resumed.seat===1-first&&resumed.resume===[p0,p1][1-first].resume,'刷新式重连恢复同座位与令牌');
    await host.waitForFunction(()=>!client.latest.view.paused&&client.latest.view.phase==='playing');
    check((await view(host)).turn===1-first,'恢复连接后动画结束，正常轮到下一位');
    const staleRevision=(await view(host)).revision-1;
    await send(other,{type:'action',action:{type:'pass'},revision:staleRevision,actionId:'stale'});await other.waitForFunction(()=>failures.some(e=>e.actionId==='stale'));
    check((await view(host)).revision!==staleRevision,'过期revision被拒绝');
    let turns=1;
    while((await view(host)).phase!=='ended'&&turns<100){
      const publicView=await view(host);
      if(publicView.phase==='animating'){await host.waitForFunction(()=>client.latest.view.phase!=='animating');continue;}
      const seat=publicView.turn,player=seat===0?left:right,privateView=await view(player),move=firstMove(privateView);
      await action(player,move?{type:'place',hi:move.hi,ti:move.ti}:{type:'pass'},'move-'+turns);
      await waitRevision(host,publicView.revision+1);turns++;
      if((await view(host)).phase==='animating')await host.waitForFunction(()=>client.latest.view.phase!=='animating');
    }
    const ending=await view(host);
    check(ending.phase==='ended'&&turns<100,'三个真实连接完成整局真实结算',{turns,result:ending.result});
    check(JSON.stringify((await view(left)).result)===JSON.stringify(ending.result)&&JSON.stringify((await view(right)).result)===JSON.stringify(ending.result),'三端真实结果一致');
    for(const page of pages){const v=await view(page);check(JSON.stringify(Presentation.finale(v))===JSON.stringify(Presentation.finale(ending)),'三端胜负收尾姿态与变体一致');check(JSON.stringify(Presentation.installed(v,Engine.cards))===JSON.stringify(Presentation.installed(ending,Engine.cards)),'三端公开安装外观一致');}
    for(let i=0;i<pages.length;i++){
      const wire=await pages[i].evaluate(()=>wire);
      for(const m of wire){
        const text=JSON.stringify(m);
        check(!/"(?:hands|decks|debugState|hostToken|joinCode)"\s*:/.test(text),'网络帧不暴露完整手牌/牌库/主机凭证 '+i);
        if(m.view){check(i===0?!Object.hasOwn(m.view,'hand'):m.view.seat===i-1,'视图只允许当前身份 '+i);}
        if(m.motion)check(!/"hand"\s*:/.test(JSON.stringify(m.motion)),'公开动画不泄漏私牌 '+i);
      }
    }
    const previousId=ending.id;
    await send(left,{type:'configure',fighter:'youzhun',cards:Engine.decks[2].cards,name:'爸爸第二局'});
    await host.waitForFunction(()=>client.latest.players[0].fighter==='youzhun'&&client.latest.view.canStart);
    check(app.rooms.get(room.roomId).players[0].configured,'终局后允许为下一局重新配置');
    await send(host,{type:'start'});await host.waitForFunction(old=>client.latest.view.id!==old&&client.latest.view.phase==='swap',previousId);
    const state=app.rooms.get(room.roomId).match.debugState();
    check(JSON.stringify(state.hands[0].concat(state.decks[0]).sort())===JSON.stringify(Engine.decks[2].cards.slice().sort()),'重开读取重新配置的真实15张牌组');
    check((await view(host)).fighters[0]==='youzhun'&&(await view(host)).names[0]==='爸爸第二局','新局使用重新配置的角色与名字');
    await action(left,{type:'ready'},'v14-ready-0');await right.waitForFunction(()=>client.latest.view.swapDone[0]);await action(right,{type:'ready'},'v14-ready-1');await host.waitForFunction(()=>client.latest.view.phase==='playing');
    await left.waitForFunction(()=>client.latest.view.phase==='playing');
    check((await view(host)).turn===1-first,'再战从上局后手开始');
    if(first===0){
      await action(right,{type:'pass'},'rematch-pass');
      await left.waitForFunction(()=>client.latest.view.turn===0);
    }
    const skillView=await view(left),skillTarget=Engine.abilityOptions(skillView,0)[0],skillHand=skillView.hand.slice();assert(Number.isInteger(skillTarget));
    await action(left,{type:'ability',ti:skillTarget},'v14-ability');await host.waitForFunction(()=>client.latest.view.abilitySpent&&client.latest.view.abilitySpent[0]);await left.waitForFunction(()=>client.latest.view.abilitySpent&&client.latest.view.abilitySpent[0]);
    check((await view(host)).abilitySpent[0]&&(await view(host)).board[skillTarget].pawns>=2,'服务器真正结算游隼主动绝技');
    check(JSON.stringify((await view(left)).hand)===JSON.stringify(skillHand),'联网绝技不消耗或补抽手牌');
    const abilityFrame=await host.evaluate(()=>wire.findLast(m=>m.motion&&m.motion.placement.ability)?.motion);
    check(abilityFrame&&!/"(?:hand|hands|decks)"\s*:/.test(JSON.stringify(abilityFrame)),'联网绝技公共动画没有私牌');
    await host.waitForFunction(()=>client.latest.view.phase==='playing');check((await view(host)).turn===1,'联网绝技占用整回合');
    const forbidden=await host.evaluate(async()=>{let r=await fetch('/..%5c..%5cHANDOFF.md');return r.status;});
    check(forbidden===404,'静态服务不越出flow-v1目录');
    check(errors.length===0,'浏览器0脚本错误',errors);
    const report={date:'2026-12-05',passed:true,contexts:3,turns,results,errors};
    await fs.writeFile(path.join(__dirname,'lan-results.json'),JSON.stringify(report,null,2));return report;
  }finally{await browser.close();await app.close();}
}
module.exports=run;
if(require.main===module)run().then(r=>console.log(JSON.stringify({passed:r.passed,checks:r.results.length,turns:r.turns}))).catch(e=>{console.error(e);process.exitCode=1;});
