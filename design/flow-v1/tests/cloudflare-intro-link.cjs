'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||path.join(root,'.cache/mobile-qa/node_modules/playwright'));
const origin=new URL(process.argv[2]||'http://127.0.0.1:18977').origin;

async function test(agent){
  const desktop=agent===chromium;
  const browser=await agent.launch(desktop?{executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']}:{});
  try{
    const context=await browser.newContext({viewport:desktop?{width:1280,height:800}:{width:390,height:844},isMobile:!desktop,hasTouch:!desktop,reducedMotion:'no-preference'});
    context.setDefaultTimeout(45000);
    const errors=[];
    context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    const from=await context.newPage();
    await from.route('https://chat.example.test/',r=>r.fulfill({contentType:'text/html',body:
      '<a target="_blank" rel="noopener noreferrer" href="'+origin+'/">home</a>'+
      '<a target="_blank" rel="noopener noreferrer" href="'+origin+'/?intro=play">play</a>'}));
    await from.goto('https://chat.example.test/');
    async function openLink(label){
      const opened=context.waitForEvent('page');
      await from.getByRole('link',{name:label,exact:true}).click();
      const page=await opened;
      await page.bringToFront();
      return page;
    }
    async function verifyMovie(page,label){
      await page.waitForFunction(()=>document.querySelector('.boot-cover video')?.currentTime>.38 || (!document.querySelector('.boot-cover') && document.querySelector('#setup')?.open),null,{polling:50});
      const status=await page.evaluate(()=>{
        const v=document.querySelector('.boot-cover video');
        return {width:v?.videoWidth,time:v?.currentTime,shown:!!v?.getBoundingClientRect().width,query:location.search};
      });
      assert(status.shown && status.width && status.time>.35,JSON.stringify(status));
      assert(!new URLSearchParams(status.query).has('intro'));
      console.log(agent.name(),label,status.width,status.time);
      await page.screenshot({path:path.join(root,'.cache','intro-link-'+agent.name()+'-'+label+'.png')});
      await page.getByRole('button',{name:'跳过开场'}).click();
    }
    const page=await openLink('home');
    await verifyMovie(page,'home');
    await page.reload({waitUntil:'domcontentloaded'});
    const replay=page.frameLocator('#setup iframe').getByRole('button',{name:'播放开场'});
    await replay.waitFor();
    assert.equal(await page.locator('.boot-cover').count(),0);
    await page.screenshot({path:path.join(root,'.cache','intro-link-'+agent.name()+'-lobby.png')});
    await replay.click();
    await verifyMovie(page,'menu');
    const menu=page.frameLocator('#setup iframe');
    await menu.locator('[data-eh-settings]').click();
    const preference=menu.locator('[name="eh-reduced-motion"]');
    await preference.check();
    assert.match(await menu.locator('#eh-motion-note').innerText(),/自动跳过开场动画并关闭屏幕闪烁效果/);
    await page.screenshot({path:path.join(root,'.cache','intro-link-'+agent.name()+'-settings.png')});
    const quiet=await openLink('home');
    await quiet.locator('#setup[open]').waitFor();
    assert(await quiet.evaluate(()=>performance.getEntriesByName('guobao-intro-reduced').length===1 &&
      !performance.getEntriesByType('resource').some(e=>e.name.includes('/compact/intro-'))));
    await quiet.close();
    await page.bringToFront();
    await preference.uncheck();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_display')).reducedMotion),false);
    await page.close();

    // 模拟打开链接时宿主恢复旧的首页状态并将导航报告为刷新。
    await context.addInitScript(site=>{
      if(top!==window || location.origin!==site)return;
      history.replaceState({threeSetup:{route:'home'}},'');
      Object.defineProperty(PerformanceNavigationTiming.prototype,'type',{configurable:true,get:()=> 'reload'});
    },origin);
    const restored=await openLink('home');
    await verifyMovie(restored,'restored');
    await restored.close();

    await context.addInitScript(site=>{
      if(top===window && location.origin===site && !matchMedia('(prefers-reduced-motion:reduce)').matches){
        localStorage.setItem('guobao_three_display',JSON.stringify({reducedMotion:true}));
      }
    },origin);
    const reduced=await openLink('home');
    await reduced.locator('#setup[open]').waitFor();
    assert.equal(await reduced.locator('.boot-cover').count(),0);
    await reduced.close();
    const manual=await openLink('play');
    await verifyMovie(manual,'play');
    assert(await manual.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_display')).reducedMotion));
    await manual.reload({waitUntil:'domcontentloaded'});
    await manual.locator('#setup[open]').waitFor();
    assert.equal(await manual.locator('.boot-cover').count(),0);
    await manual.emulateMedia({reducedMotion:'reduce'});
    await manual.addInitScript(site=>{
      if(top!==window || location.origin!==site)return;
      localStorage.removeItem('guobao_three_display');
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        if(this.closest('.boot-cover') && !this.closest('.boot-cover').querySelector('.boot-loading button')){
          return Promise.reject(new DOMException('User gesture required','NotAllowedError'));
        }
        return play.call(this);
      };
    },origin);
    await manual.goto(origin+'/');
    await manual.locator('#setup[open]').waitFor();
    assert(await manual.evaluate(()=>performance.getEntriesByName('guobao-intro-reduced').length===1));
    await manual.goto(origin+'/?intro=play',{waitUntil:'domcontentloaded'});
    await manual.getByRole('button',{name:'点击播放开场'}).click();
    await verifyMovie(manual,'gesture');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
(async()=>{await test(chromium);await test(webkit);})().catch(e=>{console.error(e);process.exitCode=1;});
