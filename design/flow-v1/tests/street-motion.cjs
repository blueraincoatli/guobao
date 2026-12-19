'use strict';
// 独立匿名浏览器。仅在本上下文的档案里补齐前置关卡，不联网建房。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {machines}=require('../game/street-story');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.resolve(__dirname,'../../../.cache/mobile-qa/node_modules/playwright'));
const out=process.env.STREET_EVIDENCE;
const origin=process.argv[2]||'http://127.0.0.1:8798';
async function probe(browser,width,height,index){
 const id=index===3?'hongling':'linghao';
 const ctx=await browser.newContext({viewport:{width,height},isMobile:width<650,hasTouch:width<650});
 const p=await ctx.newPage(),ui=p.frameLocator('#setup iframe'),errors=[];
 const version=machines.find(m=>m.id===id).mediaVersion;
 const requested=new Set();
 p.on('request',req=>{
   const url=new URL(req.url());
   if(url.pathname.includes('/'+id+'.')||url.pathname.includes('/'+id+'-'))requested.add(url.pathname+url.search);
 });
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.on('response',r=>{if(r.status()>=400&&!r.url().includes('favicon.ico'))errors.push(r.status()+' '+new URL(r.url()).pathname)});
 const capture=async file=>{if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,id+'-'+width+'-'+file+'.jpg'),quality:89})}};
 const base=origin+'/three-lab/index.html';
 p.setDefaultTimeout(40000);
 try{
  await p.goto(base+'?menu=home',{waitUntil:'domcontentloaded'});
  await ui.locator('[data-home-fighter=lishan]').click();
  await p.evaluate(index=>{
    GuobaoProfile.updateCampaign(c=>{
      for(let i=0;i<index;i++){
        const s=GuobaoStreet.bout('lishan',i);
        GuobaoCampaign.recordSolo(c,'fixture-'+i,s.npc,{total:[3,1],winner:0},true,s);
      }
    });
  },index);
  await ui.locator('[data-eh-route=challenge]').click();
  await ui.locator('[data-story-stage="'+index+'"][aria-current=step]').waitFor();
  await ui.locator('.street').evaluate(el=>Promise.all([...el.querySelectorAll('img')].map(i=>i.decode())));
  await capture('arrival');
  await ui.locator('[data-story-start]').click();
  await ui.locator('.setup-page').waitFor();
  await capture('setup');
  await ui.locator('[data-action="start"]:visible').first().click();
  await p.waitForFunction(()=>window.ThreeLab?.ready);
  await p.getByRole('button',{name:'确认出阵',exact:true}).click();
  const ready=async()=>p.waitForFunction(()=>window.ThreeLab?.getView()?.phase==='playing'&&document.querySelectorAll('.lab-fighter[data-move=idle]').length===2);
  await ready();
  const before=await p.evaluate(()=>({hand:ThreeLab.getView().hand,id:ThreeLab.getView().id,revision:ThreeLab.getView().revision,fighters:ThreeLab.getView().fighters}));
  assert.deepEqual(before.fighters,['lishan',id]);
  await p.goto(base+'?continue=1',{waitUntil:'domcontentloaded'});await ready();
  const resumed=await p.evaluate(()=>({hand:ThreeLab.getView().hand,id:ThreeLab.getView().id,revision:ThreeLab.getView().revision,fighters:ThreeLab.getView().fighters}));
  assert.deepEqual(before,resumed);
  const pose=async()=>p.locator('#impact-stage').evaluate(c=>{
    const g=c.getContext('2d'),{width:w,height:h}=c,d=g.getImageData(0,0,w,h).data;let right=0,center=0,left=0,f=0;
    for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
      const i=4*(x+w*y);if(d[i+3]<110)continue;
      if(x>.65*w){right++;f=(31*f+d[i+1])>>>0}else if(x<.35*w)left++;else center++;
    }
    return {left,center,right,f};
  });
  const first=await pose();await p.waitForTimeout(390);const second=await pose();
  assert(first.left&&first.right&&first.f!==second.f);
  if(width>height)assert.equal(first.center+second.center,0);
  await capture('board');
  const settings=async()=>{
    const toggle=p.locator('#quick-settings');
    if(await toggle.isVisible())await toggle.click();else await p.locator('#lab-settings summary').click();
    if(!await p.locator('#settings-practice').isVisible())await p.locator('[aria-controls=settings-practice]').click();
  };
  await settings();await p.selectOption('#sample-move','1');await p.selectOption('#impact-mode','triple');await p.locator('#preview-move').click();
  await p.locator('.lab-right[data-move=attack]').waitFor({state:'attached'});
  await p.waitForTimeout(410);await capture('combo');await ready();
  for(const winner of [0,1]){
    await settings();await p.locator('#impact-end-'+winner).click();
    const role=winner?'victory':'defeat';
    const key='/three-lab/assets/knockout/hd/'+(width<height?'portrait/':'')+id+'-'+role+'.mp4';
    await p.waitForFunction(key=>[...document.querySelectorAll('#knockout video')].some(v=>!v.hidden&&v.currentSrc.includes(key)&&v.currentTime>1.85),key,{timeout:20000});
    await p.locator('.ko-stage[data-role='+role+'] .ko-caption').waitFor({timeout:5000});
    assert(await p.locator('.ko-standin').isHidden());
    await capture(role);
    await p.locator('#ending-skip').click();
    assert.equal(await p.evaluate(()=>ThreeLab.getView().revision),before.revision);
  }
  assert.equal(await p.evaluate(()=>GuobaoStreet.progress(GuobaoProfile.campaign(),'lishan')),index);
  if(version)assert(requested.has('/assets/street/'+id+'.webp?v='+version));
  const dir='/three-lab/assets/fighters-v2/';
  for(const file of ['skin/'+id+'.bin','motion2x/'+id+'.webp','motion2x/'+id+'.json'])
    assert(requested.has(dir+file+'?v=1'),'未加载高清素材 '+file);
  for(const role of ['defeat','victory'])
    assert(requested.has('/three-lab/assets/knockout/hd/'+(width<height?'portrait/':'')+id+'-'+role+'.mp4?v=ring1'));
  assert.deepEqual(errors,[]);console.log(id,width,'真实续局、待机、三连、胜负两片通过',first);
 }catch(e){await capture('failure');console.log(errors);throw e}
 finally{await ctx.close()}
}
(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{for(const [w,h,i] of [[390,844,3],[1440,900,4],[390,844,4],[1440,900,3]])await probe(b,w,h,i)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
