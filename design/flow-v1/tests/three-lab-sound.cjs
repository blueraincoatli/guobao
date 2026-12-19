'use strict';
// 运行正式 3D 页面，观察实际 AudioBuffer 的排程与输出，不修改玩家存档或系统音量。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.resolve(__dirname,'../../../.cache/mobile-qa/node_modules/playwright'));
const cues=require('../../three-lab/src/fighter-cues.json');
const origin=process.argv[2]||'http://127.0.0.1:8790',out=process.env.SOUND_EVIDENCE;
async function verify(browser){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await ctx.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{const url=new URL(r.url());if(url.pathname.endsWith('.mp3'))requests.push(path.basename(url.pathname))});
  page.setDefaultTimeout(22000);
  const capture=async label=>{if(out)await page.screenshot({path:path.join(out,label+'.jpg')})};
  await page.addInitScript(cues=>{
    const proto=AudioBufferSourceNode.prototype,original=proto.start;
    const trace=window.soundTrace={events:[],loops:[],live:new Set()};
    proto.start=function(when=0,offset=0,duration){
      const entry=Object.entries(cues).find(([,c])=>Math.abs(c[0]-offset)<.001&&duration&&Math.abs(c[1]-duration)<.001);
      const id=this.loop?(this.buffer.duration>40?'music':'crowd'):entry?.[0];
      if(id){
        const event={id,when,offset,duration,loop:this.loop,rate:this.playbackRate.value};
        trace.events.push(event);
        trace.live.add(event);
        this.addEventListener('ended',()=>trace.live.delete(event));
      }
      return original.apply(this,arguments);
    };
  },cues);
  const ui=page.frameLocator('#setup iframe');
  const menu=origin+'/three-lab/index.html?menu=home';
  const setting=layer=>'[data-sound-layer="'+layer+'"]';
  const open=async()=>{
    if(await page.locator('#lab-settings[open]').count())return;
    const quick=page.locator('#quick-settings');
    if(await quick.isVisible())await quick.click();else await page.locator('#lab-settings summary').click();
  };
  async function practice(){
    await open();
    if(!await page.locator('#settings-practice').isVisible())await page.locator('[aria-controls=settings-practice]').click();
  }
  const loops=async target=>{
    await page.waitForFunction(target=>[...soundTrace.live].filter(e=>e.loop).map(e=>e.id).sort().join()===target,target,{timeout:10000});
  };
  try{
    await page.goto(menu,{waitUntil:'domcontentloaded'});
    await ui.locator('[data-eh-settings]').click();
    for(const name of ['music','crowd']){
      const input=ui.locator(setting(name));
      assert(await input.isChecked());
      await input.uncheck();
    }
    await capture('home-audio');
    assert.deepEqual(await page.evaluate(()=>GuobaoSound.enabled),{music:false,crowd:false});
    await page.goto(origin+'/three-lab/index.html?scenario=ai',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.ThreeLab?.ready&&document.querySelector('#lab.impact-on'));
    const state=await page.evaluate(()=>[window===top,document.querySelector('#scenario').value,!!document.querySelector('#viewport canvas'),ThreeLab.getView().fighters]);
    assert.deepEqual(state.slice(0,3),[true,'ai',true]);
    await open();
    await page.waitForFunction(()=>GuobaoSound.master?.context.state==='running');
    await page.waitForTimeout(500);
    assert.deepEqual(requests,['ring.mp3']);
    assert(!await page.locator(setting('crowd')).isChecked());
    await page.locator(setting('music')).check();await loops('music');
    await page.locator(setting('crowd')).check();await loops('crowd,music');
    await capture('battle-audio');
    await page.locator(setting('music')).uncheck();await loops('crowd');
    await page.locator(setting('music')).check();await loops('crowd,music');
    await practice();
    await page.selectOption('#sample-move','0');
    await page.selectOption('#impact-mode','triple');
    await page.evaluate(record=>{
      soundTrace.events=[];
      if(!record)return;
      const master=GuobaoSound.master,stream=master.context.createMediaStreamDestination();
      master.connect(stream);
      const chunks=[],rec=new MediaRecorder(stream.stream);
      rec.ondataavailable=e=>chunks.push(e.data);
      window.recording=rec;
      window.recorded=new Promise(resolve=>rec.onstop=()=>{
        master.disconnect(stream);
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(new Blob(chunks));
      });
      rec.start();
    },!!out);
    await page.locator('#preview-move').click();
    await page.locator('.lab-left[data-move=attack]').waitFor({state:'attached'});
    await page.locator('.lab-left[data-move=idle]').waitFor({state:'attached'});
    const sounds=await page.evaluate(()=>soundTrace.events);
    const hits=sounds.filter(e=>/^(jab|hook|crush|kick|drop)/.test(e.id));
    assert.equal(hits.length,3,JSON.stringify(sounds));
    assert.equal(sounds.filter(e=>e.id.startsWith(state[3][0])).length,1);
    assert.equal(sounds.filter(e=>e.id==='roar').length,1);
    assert(hits[2].when>hits[1].when&&hits[1].when>hits[0].when);
    console.log('真实三连击',state[3],sounds.map(e=>e.id).join(' '));
    if(out){
      await page.waitForTimeout(850);
      const bytes=await page.evaluate(()=>{recording.stop();return recorded});
      fs.writeFileSync(path.join(out,'combo.webm'),Buffer.from(bytes,'base64'));
    }
    await practice();
    await page.locator('#impact-end-0').click();
    await page.waitForFunction(()=>document.querySelector('#knockout video:not([hidden])')?.currentTime>1);
    await page.evaluate(()=>GuobaoSound.setVolume(0,true));await loops('');
    assert(await page.locator('#knockout video:not([hidden])').evaluate(v=>v.muted));
    await page.evaluate(()=>GuobaoSound.setVolume(50,true));await loops('crowd,music');
    await page.waitForFunction(()=>document.querySelector('.ko-stage[data-role="victory"] .ko-caption:not([hidden])'));
    assert(await page.evaluate(()=>soundTrace.events.some(e=>e.id==='cheer')));
    await page.locator('#ending-skip').click();
    await page.waitForFunction(()=>![...soundTrace.live].some(e=>!e.loop));
    await loops('crowd,music');
    await open();
    await page.locator(setting('crowd')).uncheck();await loops('music');
    await page.locator(setting('music')).uncheck();await loops('');
    assert.deepEqual(requests.sort(),['crowd.mp3','overload.mp3','ring.mp3']);
    assert.deepEqual(errors,[]);
    console.log('菜单与对局共用偏好，独立开关、静音恢复、跳过和按需加载通过');
  }catch(e){
    console.error(errors,requests,await page.evaluate(()=>[window.GuobaoSound?.master?.context.state,window.soundTrace?.events?.map(e=>e.id)]));
    await capture('sound-failed');throw e;
  }finally{await ctx.close()}
}
(async()=>{
 if(out)fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{await verify(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
