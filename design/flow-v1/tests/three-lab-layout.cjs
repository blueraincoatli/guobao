'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createServer}=require('../server.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),a=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage(),errors=[],results=[];page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.setViewportSize({width:1440,height:960});await page.goto('http://127.0.0.1:'+a.port+'/three-lab/index.html');await page.waitForFunction(()=>ThreeLab.ready);const original=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));
  for(const [width,height]of [[1920,1080],[1440,900],[1024,768],[768,1024],[390,844],[320,780]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(70);
   const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,points:Array.from({length:15},(_,i)=>ThreeLab.tileScreen(i)),scores:[...document.querySelectorAll('.lane-value')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};})}));
   assert(!layout.overflow);assert(layout.points.every(p=>p.x>0&&p.x<width&&p.y>50&&p.y<height-150));assert(layout.scores.every(r=>r.x>=0&&r.x+r.w<=width));for(let i=0;i<3;i++)assert(Math.abs(layout.scores[i*2].y-layout.scores[i*2+1].y)<.1);assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),original);results.push({width,height,ok:true});
   if(width===1920)await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-wide.png'),fullPage:true});
  }
  await page.setViewportSize({width:1440,height:960});await page.locator('.lab-settings summary').click();await page.locator('#background').selectOption('industrial');await page.locator('#quality').selectOption('high');await page.locator('#particles').uncheck();await page.locator('#scenario').selectOption('replay:corebreak');await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>ThreeLab.diagnostics().activeParticles),0);await page.locator('.lab-settings summary').click();
  assert.deepEqual(errors,[]);const report={passed:true,results,checks:['六尺寸15格可见与分数逐路对齐','取景/画质切换不改规则状态','粒子可独立关闭'],errors};fs.writeFileSync(path.join(__dirname,'three-lab-layout-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
