'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createLabServer:createServer}=require('../../three-lab/tools/serve-lab.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),a=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],checks=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
 try{
  await page.goto('http://127.0.0.1:'+a.port+'/three-lab/index.html?scenario=recycle');await page.waitForFunction(()=>window.ThreeLab?.ready);await page.locator('.lab-settings summary').click();
  await page.locator('[aria-controls="settings-practice"]').click();
  for(const id of ['flyline','ability','enhance','debuff','corebreak','protocol','replace']){
   await page.locator('#scenario').selectOption('replay:'+id);await page.waitForTimeout(450);assert((await page.locator('#status').innerText()).includes('公开动作回放'));assert.equal(await page.locator('[data-hi]').count(),0);assert(await page.locator('#confirm').isDisabled());assert(!/"(?:hand|hands|decks|debugState)"\s*:/.test(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()))));
   if(id==='corebreak'){await page.locator('.lab-settings summary').click();await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-corebreak.png'),fullPage:true});await page.locator('.lab-settings summary').click();}
  }checks.push('七类真实公开回放及私牌隔离');
  await page.locator('#motion').check();await page.locator('#scenario').selectOption('ai');await page.locator('.lab-settings summary').click();let actions=0,types={},forcedWindup=false,forcedFlyline=false;
  for(let n=0;n<85;n++){
   await page.waitForFunction(()=>{const v=ThreeLab.getView();return v.phase==='ended'||v.phase==='playing'&&v.turn===0;},null,{timeout:5000});
   if(await page.evaluate(()=>ThreeLab.getView().phase==='ended'))break;
   const action=await page.evaluate(flags=>{const v=ThreeLab.getView();if(!flags.windup){const opts=GuobaoEngine.windupOptions(v,0);if(opts.length)return{type:'windup',ti:opts[0].ti};}if(!flags.flyline){for(let hi=0;hi<v.hand.length;hi++){const id=v.hand[hi];if(!['c04','c08'].includes(id))continue;for(let ti=0;ti<15;ti++)if(GuobaoEngine.legal(v,0,id,ti)&&ti%5<4)return{type:'place',hi,ti,wire:ti<10?'down':'up'};}}return GuobaoEngine.analyzeAction(v,0,v.hand).action;},{windup:forcedWindup,flyline:forcedFlyline});if(action.type==='windup')forcedWindup=true;if(action.wire)forcedFlyline=true;types[action.type]=(types[action.type]||0)+1;
   if(action.type==='place'){await page.locator('[data-hi="'+action.hi+'"]').click();if(action.wire){await page.locator('#wire').selectOption(action.wire);}await page.evaluate(a=>ThreeLab.pick(a.ti),action);await page.locator('#confirm').click();}
   else if(['ability','windup','reconnect'].includes(action.type)){await page.locator('#'+action.type).click();await page.evaluate(a=>ThreeLab.pick(a.ti),action);await page.locator('#confirm').click();}
   else await page.locator('#pass').click();actions++;
  }
  assert.equal(await page.evaluate(()=>ThreeLab.getView().phase),'ended');assert(await page.locator('#ending').isVisible());assert.equal(await page.locator('.lane-value').count(),6);assert.equal(await page.evaluate(()=>localStorage.length),0);assert(forcedWindup,'应真实发动起势');assert(forcedFlyline,'应真实部署飞线');checks.push('完整AI实局与真实飞线/起势/绝技操作及结算');
  const result=await page.evaluate(()=>ThreeLab.getView().result);await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-result.png'),fullPage:true});
  assert(await page.locator('#knockout').isHidden());assert.equal(await page.locator('#ending-score').innerText(),result.total.join(' : '));await page.locator('#ending-again').click();assert(await page.locator('#ending').isHidden());checks.push('减少动态时直接显示比分，可重开');
  await page.setViewportSize({width:320,height:780});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));checks.push('320px无横向溢出');assert.deepEqual(errors,[]);
  const report={passed:true,checks,actions,types,result,errors};fs.writeFileSync(path.join(__dirname,'three-lab-game-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
