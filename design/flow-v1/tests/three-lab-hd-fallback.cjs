'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.resolve(__dirname,'../../../.cache/mobile-qa/node_modules/playwright'));
const base=process.argv[2]||'http://127.0.0.1:8790';
async function check(browser,scenario){
  const ctx=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1.5});
  const p=await ctx.newPage(),requests=[],errors=[];
  const saving=scenario==='save';
  p.setDefaultTimeout(22000);
  p.on('pageerror',error=>errors.push(error.message));
  p.on('request',req=>requests.push(new URL(req.url()).pathname));
  try{
    if(saving)await p.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}));
    else{
      // 分别模拟高清动作包、骨骼、音频库及落败影片不可用，保留另一席的高清素材。
      await p.route(/\/(skin\/linjin\.bin|motion2x\/baici\.json|audio\/ring\.mp3|knockout\/hd\/baici-defeat\.mp4)(\?.*)?$/,r=>r.abort());
    }
    await p.goto(base+'/three-lab/index.html?scenario=ai',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.ThreeLab?.ready&&document.querySelector('#lab.impact-on'));
    const state=await p.evaluate(()=>[window===top,document.querySelector('#scenario').value,!!document.querySelector('#viewport canvas'),...ThreeLab.getView().fighters]);
    assert.deepEqual(state,[true,'ai',true,'linjin','baici']);
    const settings=async()=>{
      const toggle=p.locator('#quick-settings');
      if(await toggle.isVisible())await toggle.click();else await p.locator('#lab-settings summary').click();
      if(!await p.locator('#settings-practice').isVisible())await p.locator('[aria-controls=settings-practice]').click();
    };
    await settings();
    await p.selectOption('#sample-move','0');
    await p.selectOption('#impact-mode','triple');
    await p.locator('#preview-move').click();
    await p.locator('.lab-left[data-move=attack]').waitFor({state:'attached'});
    await p.locator('.lab-left[data-move=idle]').waitFor({state:'attached'});
    if(!saving){
      assert(requests.some(x=>x.endsWith('fighters-v2/guard/linjin.webp')));
      assert(requests.some(x=>x.endsWith('fighters-v2/baici.webp')));
      assert(!requests.some(x=>x.endsWith('fighters-v2/guard/baici.webp')));
    }
    await settings();
    await p.locator('#impact-end-0').click();
    for(const [i,role] of ['defeat','victory'].entries()){
      await p.locator('.ko-stage[data-role="'+role+'"] .ko-caption').waitFor({state:'visible'});
      const video=p.locator('#knockout video').nth(i);
      assert(await video.isVisible(),role+' 未正常播放');
      const hd=i===1&&!saving;
      assert.deepEqual(await video.evaluate(v=>[v.videoWidth,v.videoHeight,!v.paused,!!v.error]),hd?[2240,1280,true,false]:[1120,640,true,false]);
    }
    if(saving)assert(!requests.some(x=>x.includes('/knockout/hd/')));
    await p.locator('#ending-skip').click();
    await p.waitForFunction(()=>[...document.querySelectorAll('#knockout video')].every(v=>v.paused&&!v.hasAttribute('src')));
    assert.deepEqual(errors,[]);
    console.log(scenario,'通过，影片加载记录',requests.filter(x=>x.endsWith('.mp4')));
  }catch(e){console.log(scenario,errors,requests.filter(x=>x.includes('knockout/')));throw e}
  finally{await ctx.close()}
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{for(const test of ['interrupted','save'])await check(b,test)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
