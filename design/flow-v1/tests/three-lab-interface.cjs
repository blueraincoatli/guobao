'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createLabServer:createServer}=require('../../three-lab/tools/serve-lab.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),a=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],checks=[];page.on('pageerror',e=>errors.push(String(e)));
 const settled=()=>page.waitForFunction(()=>{const a=ThreeLab.interfaceAudit();return a.progress.every((p,i)=>Math.abs(p-(a.levels[Math.floor(i/3)]>i%3?1:0))<.015);});
 const seen=new Set();
 const checkSockets=async()=>{
  const board=await page.evaluate(()=>ThreeLab.getPublicView().board);
  const sockets=await page.evaluate(()=>ThreeLab.interfaceAudit().sockets);
  const lighting=await page.evaluate(()=>ThreeLab.feedbackAudit().bayLighting);
  assert.deepEqual(lighting.colors,board.map(t=>t.card||t.owner<0?0:t.owner===0?0xffa353:0x57cdec));
  assert.equal(lighting.visibleLamps,board.filter(t=>!t.card&&t.owner>=0).length);
  for(const [ti,tile] of board.entries()){
   assert.equal(sockets[ti].length,tile.card?0:tile.pawns,'第'+ti+'格的实体插座数量');
   if(!tile.card)seen.add(tile.pawns);
   for(let i=0;i<sockets[ti].length;i++)for(let j=0;j<i;j++){
    const [a,b]=sockets[ti][i],[c,d]=sockets[ti][j];assert(Math.hypot(a-c,b-d)>.58,'相邻插座应各自有完整孔位');
   }
  }
 };
 try{
  await page.goto('http://127.0.0.1:'+a.port+'/three-lab/index.html?scenario=counter');await page.waitForFunction(()=>window.ThreeLab?.ready);
  const original=await page.evaluate(()=>JSON.stringify(ThreeLab.getView().board)),initial=await page.evaluate(()=>ThreeLab.interfaceAudit().levels);
  const candidate=await page.evaluate(()=>{const v=ThreeLab.getView(),choices=[];for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++){const p=GuobaoEngine.previewView(v,0,v.hand[hi],ti);if(p&&p.board.some((t,i)=>t.pawns!==v.board[i].pawns))choices.push({hi,ti,levels:p.board.map(t=>t.pawns),max:Math.max(...p.board.map(t=>t.pawns))});}return choices.sort((a,b)=>b.max-a.max)[0];});assert(candidate);
  await page.evaluate(({hi,ti})=>{ThreeLab.select(hi);ThreeLab.pick(ti);},candidate);assert.deepEqual(await page.evaluate(()=>ThreeLab.getPreview().board.map(t=>t.pawns)),candidate.levels);assert.deepEqual(await page.evaluate(()=>ThreeLab.interfaceAudit().levels),initial);assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getView().board)),original);
  assert((await page.evaluate(()=>ThreeLab.feedbackAudit().previewTiles)).length>0);await settled();await checkSockets();checks.push('预演在目标格给出局部提示，实体接口保持当前等级');
  await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-level-preview.png')});await page.evaluate(()=>ThreeLab.cancel());assert.deepEqual(await page.evaluate(()=>ThreeLab.interfaceAudit().levels),initial);await settled();await checkSockets();checks.push('取消预演收回机械机构并恢复空仓阵营光');
  await page.locator('.lab-settings summary').click();await page.locator('#motion').check();await page.locator('.lab-settings summary').click();await page.evaluate(({hi,ti})=>{ThreeLab.select(hi);ThreeLab.pick(ti);},candidate);
  const reduced=await page.evaluate(()=>ThreeLab.interfaceAudit());assert(reduced.progress.every((p,i)=>p===(reduced.levels[Math.floor(i/3)]>i%3?1:0)));await page.evaluate(()=>ThreeLab.cancel());assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getView().board)),original);checks.push('减少动态直接呈现各等级最终形态');
  const replay=await page.evaluate(()=>ThreeLabReplays.find(r=>r.motion.after.board.some(t=>t.pawns===3))?.id);assert(replay,'真实公开回放应覆盖3级接口');await page.evaluate(id=>ThreeLab.start('replay:'+id),replay);await page.waitForTimeout(450);await settled();assert((await page.evaluate(()=>ThreeLab.interfaceAudit().levels)).includes(3));await checkSockets();await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-multi-sockets.png')});assert.deepEqual([...seen].sort(),[0,1,2,3]);checks.push('空仓按真实等级显示0至3个分离的实体插座，占用格收起插座');
  await page.evaluate(()=>ThreeLab.start('wiring'));const reset=await page.evaluate(()=>ThreeLab.interfaceAudit());assert.deepEqual(reset.levels,await page.evaluate(()=>ThreeLab.getView().board.map(t=>t.pawns)));assert(reset.progress.every((p,i)=>p===(reset.levels[Math.floor(i/3)]>i%3?1:0)));checks.push('重开按新公开状态重建机构');
  await page.goto('http://127.0.0.1:'+a.port+'/three-lab/index.html?scenario=replay:flyline&bay=1');
  await page.waitForFunction(()=>window.ThreeLab?.ready&&document.body.classList.contains('inspecting')&&ThreeLab.interfaceAudit().sockets[1].length===3);
  await page.locator('.lab-settings summary').click();await page.locator('[aria-controls="settings-advanced"]').click();await page.locator('#inspect').click();
  assert.equal(await page.evaluate(()=>document.body.classList.contains('inspecting')),false);
  checks.push('直达斜向飞线回放第一排第二格的三接口近景，可返回全盘');
  assert.deepEqual(errors,[]);const report={passed:true,checks,previewMaximum:candidate.max,threeLevelReplay:replay,errors};fs.writeFileSync(path.join(__dirname,'three-lab-interface-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
