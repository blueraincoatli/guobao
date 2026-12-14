'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createLabServer:createServer}=require('../../three-lab/tools/serve-lab.cjs');
// 凸多边形分离轴：确认仪表外框与真实投影棋格没有任何面积交叠。
function overlaps(a,b){
 for(const polygon of [a,b])for(let i=0;i<polygon.length;i++){
  const p=polygon[i],q=polygon[(i+1)%polygon.length],axis={x:q.y-p.y,y:p.x-q.x},project=points=>points.map(v=>v.x*axis.x+v.y*axis.y),pa=project(a),pb=project(b);
  if(Math.max(...pa)<=Math.min(...pb)||Math.max(...pb)<=Math.min(...pa))return false;
 }return true;
}
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),a=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage(),errors=[],results=[];page.on('dialog',d=>d.accept());page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.setViewportSize({width:1440,height:960});await page.goto('http://127.0.0.1:'+a.port+'/three-lab/index.html?scenario=recycle');await page.waitForFunction(()=>window.ThreeLab?.ready);const original=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));
  for(const [width,height]of [[1920,1080],[1440,900],[1024,768],[768,1024],[390,844],[320,780]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(70);
   const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,viewport:document.querySelector('#viewport').getBoundingClientRect().toJSON(),headerBottom:document.querySelector('.lab-top').getBoundingClientRect().bottom,dock:document.querySelector('.lab-dock').getBoundingClientRect().toJSON(),points:Array.from({length:15},(_,i)=>ThreeLab.tileScreen(i)),corners:Array.from({length:15},(_,i)=>ThreeLab.tileCorners(i)),scores:[...document.querySelectorAll('.lane-value')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};})}));
   if(width<=760 && height>width)assert(await page.locator('.lane-number').evaluateAll(nodes=>nodes.length===6 && nodes.every(node=>parseFloat(getComputedStyle(node).fontSize)>=24)),'手机竖屏六个分数都应至少为 24px');
   assert(!layout.overflow);assert(layout.points.every(p=>p.x>0&&p.x<width&&p.y>50&&p.y<height-150));assert(layout.scores.every(r=>r.x>=0&&r.x+r.w<=width));for(let i=0;i<3;i++)assert(Math.abs(layout.scores[i*2].y-layout.scores[i*2+1].y)<.1);
   assert(layout.corners.flat().every(p=>p.x>0&&p.x<width&&p.y>layout.headerBottom&&p.y<layout.dock.top),'全部15格的四角应完整可见，且不被标题与底部操作区覆盖');
   for(const score of layout.scores){const r=score,polygon=[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}];assert(layout.corners.every(cell=>!overlaps(cell,polygon)),'计分仪表不能覆盖棋格 '+JSON.stringify({width,height,score,cells:layout.corners.flatMap((cell,i)=>overlaps(cell,polygon)?[i]:[])}));}
   assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),original);results.push({width,height,frontRowSpan:layout.points[14].x-layout.points[10].x,ok:true});
   if(width===1920)await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-wide.png'),fullPage:true});
  }
  await page.setViewportSize({width:1440,height:960});
  await page.waitForFunction(()=>{const canvas=document.querySelector('#viewport canvas:not(.fighter-light-field)');return canvas.width===Math.floor(canvas.clientWidth*ThreeLab.diagnostics().pixelRatio);});
  const currentSpan=await page.evaluate(()=>ThreeLab.tileScreen(14).x-ThreeLab.tileScreen(10).x);const referenceSpan=738.9315719908739*.9;
  // 镜头以 1.015 倍距离步进避让外壳，给不同视口滚动条留一个步进的余量。
  assert(Math.abs(currentSpan-referenceSpan)<=referenceSpan*.015,'桌面默认取景超出一个相机步进，实测 '+currentSpan);
  const geometry=await page.evaluate(()=>ThreeLab.geometryAudit());assert(geometry.chassis.shellDepth<=.15);assert.equal(await page.evaluate(()=>ThreeLab.surfaceAudit().markings.frontPanels),0);assert.equal(geometry.depth,1.56);
  await page.locator('[data-hi="0"]').click();await page.evaluate(()=>ThreeLab.pick(6));
  const preview=await page.evaluate(()=>({lanes:ThreeLab.getPreview().lanes,base:ThreeLab.getView().lanes,scores:[...document.querySelectorAll('.lane-value')].map(e=>({row:+e.dataset.row,side:+e.dataset.side,value:+e.dataset.value,base:+e.dataset.base,text:e.querySelector('.lane-number').textContent,projected:e.classList.contains('projected')}))}));
  for(const score of preview.scores){assert.equal(score.value,preview.lanes[score.row][score.side]);assert.equal(score.base,preview.base[score.row][score.side]);assert.equal(score.text,String(score.base));assert.equal(score.projected,score.value!==score.base);}
  await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-layout-preview.png'),fullPage:true});
  await page.locator('#cancel').click();assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),original);
  await page.evaluate(()=>{ThreeLab.start('ai');ThreeLab.select(0);});
  for(const [width,height]of [[1920,1080],[1440,900],[1024,768],[768,1024],[390,844],[320,780]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(70);
   const dock=await page.evaluate(()=>{const rect=id=>document.getElementById(id).getBoundingClientRect().toJSON(),cards=[...document.querySelectorAll('.lab-hand-card')].map(e=>e.getBoundingClientRect().toJSON());return {cards,hand:rect('hand'),description:rect('card-effect'),controls:document.querySelector('.lab-controls').getBoundingClientRect().toJSON(),effect:document.getElementById('card-effect').textContent,expected:CardCopy.text(GuobaoEngine.cards[ThreeLab.getView().hand[0]]),cardRatio:cards[0].width/cards[0].height};});
   assert.equal(dock.cards.length,5);assert(Math.abs(dock.cardRatio-5/7)<.001);assert.equal(dock.effect,dock.expected);assert(dock.description.bottom<=dock.controls.top,'右侧牌效不能与操作按钮交叠');assert(dock.description.x>=0&&dock.description.right<=width,'功能区不能横向出屏');
   if(width>height)assert(dock.cards.every(r=>r.left>=dock.hand.left&&r.right<=dock.hand.right),'桌面五牌应完整排列在左侧托盘 '+JSON.stringify({width,tray:dock.hand,cards:dock.cards.map(c=>[c.left,c.right])}));
  }
  await page.setViewportSize({width:1440,height:960});await page.locator('#quick-settings').click();assert(await page.locator('.lab-settings').evaluate(e=>e.open));await page.locator('#quick-settings[aria-expanded="true"]').waitFor();await page.locator('.lab-settings summary').click();
  await page.setViewportSize({width:1440,height:960});await page.locator('.lab-settings summary').click();await page.locator('[aria-controls="settings-advanced"]').click();await page.locator('#background').selectOption('industrial');await page.locator('#quality').selectOption('high');await page.locator('#particles').uncheck();await page.locator('[aria-controls="settings-practice"]').click();await page.locator('#scenario').selectOption('replay:corebreak');await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>ThreeLab.diagnostics().activeParticles),0);await page.locator('.lab-settings summary').click();
  assert.deepEqual(errors,[]);const report={passed:true,results,checks:['六尺寸15格四角完整可见、仪表与棋格无交叠、数字逐路对齐','厚前立面移除，0.12薄梁与1.56深舱分别核对','DOM计分与真实预演/当前数值一致，取消恢复','五张手牌5:7完整左排、右侧真实牌效与操作区无交叠','设置快捷入口与展开状态一致','取景/画质切换不改规则状态','粒子可独立关闭'],errors};fs.writeFileSync(path.join(__dirname,'three-lab-layout-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
