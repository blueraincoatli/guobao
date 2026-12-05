'use strict';
const path=require('node:path');
const {createServer}=require('../server.cjs');
const Engine=require('../game/engine.js');
async function capture(){
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  const app=createServer({port:0,host:'127.0.0.1',animationMs:100,seed:531}),address=await app.listen(),origin='http://127.0.0.1:'+address.port;
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
  const output=name=>path.resolve(__dirname,'../screenshots/'+name+'.png');
  try{
    const hostContext=await browser.newContext({viewport:{width:1440,height:900}}),host=await hostContext.newPage();host.setDefaultTimeout(8000);
    await host.goto(origin+'/room.html');await host.locator('#room-create').click();await host.locator('#room-address').waitFor();
    const room=await host.evaluate(()=>JSON.parse(sessionStorage.getItem('guobao_host_room'))),players=[];
    for(let seat=0;seat<2;seat++){
      const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),phone=await context.newPage();
      await phone.goto(origin+'/room.html');
      await phone.evaluate(async config=>{
        await new Promise((resolve,reject)=>{const c=GuobaoRoom.connect(config.join);c.onerror(e=>reject(Error(e.message)));c.onconfigured(()=>{c.close();resolve();});c.onjoined(()=>c.send({type:'configure',fighter:config.fighter,cards:config.cards,name:config.name}));});
      },{join:{roomId:room.roomId,role:'player',joinCode:room.joinCode},fighter:seat?'baici':'linjin',cards:Engine.decks[seat].cards,name:seat?'白瓷':'林烬'});
      await phone.goto(origin+'/battle/index.html?room='+room.roomId+'&role=player&code='+room.joinCode);
      await phone.waitForFunction(()=>window.GuobaoLive&&GuobaoLive.getView()?.phase==='lobby');players.push(phone);
    }
    await host.waitForFunction(()=>!document.querySelector('#room-start').disabled);await host.screenshot({path:output('live-lobby'),fullPage:true});
    await host.locator('#room-start').click();await host.waitForURL('**/battle/index.html**');
    for(const phone of players){await phone.waitForFunction(()=>GuobaoLive.getView().phase==='swap');await phone.locator('[data-live-action="ready"]').click();}
    let steps=0;
    while(steps<70){
      await host.waitForFunction(()=>window.GuobaoLive&&['playing','ended'].includes(GuobaoLive.getView()?.phase));
      const v=await host.evaluate(()=>GuobaoLive.getView());if(v.phase==='ended')break;
      const phone=players[v.turn];await phone.waitForFunction(rev=>GuobaoLive.getView().phase==='playing'&&GuobaoLive.getView().revision===rev,v.revision);
      const action=await phone.evaluate(()=>{
        const v=GuobaoLive.getView();let best=null;
        v.hand.forEach((cid,hi)=>v.board.forEach((t,ti)=>{if(!GuobaoEngine.legal(v,v.seat,cid,ti))return;const q=GuobaoEngine.previewView(v,v.seat,cid,ti),score=q.lanes.reduce((a,l)=>a+l[v.seat]-l[1-v.seat],0)+q.board.filter(t=>t.owner===v.seat).length*.3;if(!best||score>best.score)best={hi,ti,score};}));
        return best?{type:'place',hi:best.hi,ti:best.ti}:{type:'pass'};
      });
      await phone.evaluate(a=>GuobaoLive.act(a),action);await host.waitForFunction(rev=>GuobaoLive.getView().revision>rev,v.revision);steps++;
      if(steps===7){
        await host.waitForFunction(()=>GuobaoLive.getView().phase==='playing');await host.waitForTimeout(150);
        await host.screenshot({path:output('live-projector'),fullPage:true});
        for(let i=0;i<2;i++){await players[i].waitForFunction(()=>GuobaoLive.getView().phase==='playing');await players[i].screenshot({path:output('live-phone-'+i),fullPage:true});}
      }
    }
    await host.screenshot({path:output('live-result-real'),fullPage:true});
    const home=await browser.newPage({viewport:{width:1440,height:900}});await home.goto(origin+'/index.html#home');await home.evaluate(()=>document.fonts.ready);await home.screenshot({path:output('live-home'),fullPage:true});
    console.log(JSON.stringify({captured:true,steps,result:await host.evaluate(()=>GuobaoLive.getView().result)}));
  }finally{await browser.close();await app.close();}
}
capture().catch(e=>{console.error(e);process.exitCode=1;});
