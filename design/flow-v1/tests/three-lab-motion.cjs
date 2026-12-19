
'use strict';
// 可对本地服务或发布后的站点做只读冒烟测试。使用独立无痕上下文和本机练习模式。
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE||path.resolve(__dirname,'../../../.cache/mobile-qa/node_modules/playwright'));
const origin = process.argv[2] || 'http://127.0.0.1:8790';
const out = process.env.MOTION_EVIDENCE;
const ids = ['linjin','baici','youzhun','lishan'];
async function check(browser, width, height) {
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700});
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)});
  p.setDefaultTimeout(30000);
  const capture=async name=>{
    if (!out) return;
    fs.mkdirSync(out,{recursive:true});
    await p.screenshot({path:path.join(out,width+'-'+name+'.jpg'),quality:92});
  };
  try {
    const entry=origin+'/three-lab/index.html';
    await p.goto(entry+'?menu=home',{waitUntil:'domcontentloaded'});
    const frame=p.frameLocator('#setup iframe');
    for (const id of ids) {
      await frame.locator('[data-home-fighter="'+id+'"]').click();
      const hero=frame.locator('img[data-portrait="'+id+'"]');
      await hero.waitFor();
      const info=await hero.evaluate(async el=>{
        await el.decode();
        const r=el.getBoundingClientRect();
        return {url:new URL(el.currentSrc).pathname,w:r.width,h:r.height,overflow:document.documentElement.scrollWidth-innerWidth};
      });
      assert.equal(info.url,'/assets/portraits/'+(width<=760?'mobile/':'')+id+'.webp');
      assert(info.w>width*.5&&info.h>120&&info.overflow<=1);
      if (id==='linjin') await capture('home');
    }
    await p.goto(entry+'?scenario=ai',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.ThreeLab?.ready&&document.querySelector('#lab.impact-on'));
    const game=await p.evaluate(()=>({
      top:window===window.top,path:location.pathname,scenario:document.querySelector('#scenario').value,
      canvas:document.querySelector('#viewport canvas').width,hand:ThreeLab.getView().hand,
      names:ThreeLab.getPublicView().fighters,revision:ThreeLab.getView().revision
    }));
    assert(game.top&&game.path==='/three-lab/index.html'&&game.scenario==='ai'&&game.canvas>0);
    const stage=p.locator('#impact-stage');
    await p.waitForFunction(()=>document.querySelectorAll('.lab-fighter[data-move=idle]').length===2);
    const toPixels=()=>stage.evaluate(c=>{
      const g=c.getContext('2d'),{width:w,height:h}=c,data=g.getImageData(0,0,w,h).data;
      let left=0,right=0,center=0,hue=0;
      for(let y=0;y<h;y+=3) for(let x=0;x<w;x+=3) {
        const i=(y*w+x)*4;
        if (data[i+3]<110) continue;
        if (x<w*.35) left++; else if (x>w*.65) right++; else center++;
        hue=(hue*31+data[i]+data[i+1]+data[i+2])>>>0;
      }
      return {left,right,center,hue};
    });
    const a=await toPixels();await p.waitForTimeout(320);const b=await toPixels();
    assert(a.left&&a.right&&b.left&&b.right&&a.hue!==b.hue,'待机双人必须存在且动作有变化');
    if(width>height)assert.equal(a.center+b.center,0);
    await capture('board');
    await p.locator('#pass').click();
    const faces=await p.locator('.regroup-card img').evaluateAll(images=>Promise.all(images.map(async i=>{
      await i.decode();return new URL(i.src).pathname.split('/').at(-1);
    })));
    assert.deepEqual(faces,game.hand.map(id=>id+'.webp'));
    await p.locator('.regroup-card').nth(2).click();
    assert.equal(await p.locator('.regroup-card').nth(0).getAttribute('aria-pressed'),'false');
    await capture('regroup');
    await p.locator('.regroup-cancel').click();
    const showSettings=async()=>{
      const toggle=p.locator('#quick-settings');
      if(await toggle.isVisible()) await toggle.click(); else await p.locator('#lab-settings summary').click();
      if(!await p.locator('#settings-practice').isVisible())await p.locator('[aria-controls=settings-practice]').click();
    };
    await showSettings();
    await p.selectOption('#sample-move','1');await p.selectOption('#impact-mode','triple');
    await p.locator('#preview-move').click();
    await p.locator('.lab-right[data-move=attack]').waitFor({state:'attached'});
    assert.equal(await p.locator('.lab-left').getAttribute('data-move'),'hit');
    await p.waitForTimeout(510);
    await capture('strike');
    await p.locator('.lab-right[data-move=idle]').waitFor({state:'attached'});
    await showSettings();
    await p.locator('#impact-end-0').click();
    for(const [j,role] of ['defeat','victory'].entries()){
      await p.locator('.ko-stage[data-role="'+role+'"] .ko-caption').waitFor({state:'visible',timeout:14000});
      const video=await p.locator('#knockout video:not([hidden])').evaluate(v=>[new URL(v.currentSrc).pathname,v.videoWidth,v.videoHeight]);
      assert.deepEqual(video,['/three-lab/assets/knockout/hd/'+(width>height?'':'portrait/')+game.names[1-j]+'-'+role+'.mp4',...(width>height?[2240,1280]:[1080,1920])]);
      assert(await p.locator('.ko-standin').isHidden());
      await p.waitForTimeout(340);await capture(role);
    }
    await p.locator('#ending-skip').click();
    assert.equal(await p.evaluate(()=>ThreeLab.getView().revision),game.revision);
    assert.deepEqual(errors,[]);
    console.log(origin,width,height,'首页、3D 棋盘、待机、三连击、战术重组和两段终局通过');
  } finally {
    if(errors.length)console.log('browser errors',errors);
    await ctx.close();
  }
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 try {
   for(const size of [[1440,900],[390,844]])await check(browser,...size);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
