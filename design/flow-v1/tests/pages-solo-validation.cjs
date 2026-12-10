'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const http=require('node:http'), crypto=require('node:crypto');
const workspace=path.resolve(__dirname,'../../..');
const {chromium,webkit,devices}=require(process.env.PLAYWRIGHT_MODULE||path.join(workspace,'.cache/mobile-qa/node_modules/playwright'));
const {check3DEntry}=require('./pages-3d-entry.cjs');
const release=JSON.parse(fs.readFileSync(path.join(workspace,'dist/pages-solo-LATEST.json')));
const root=release.directory, manifest=JSON.parse(fs.readFileSync(path.join(root,'MANIFEST.json')));
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf','.json':'application/json'};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://local').pathname);
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) {res.writeHead(404);res.end('Not found');return;}
  res.setHeader('Content-Type',mime[path.extname(file)]||'text/plain; charset=utf-8');res.end(fs.readFileSync(file));
});
// 同时检查内外两层视口，防止 iframe 或手牌容器重新引入滚动。
async function checkPhoneBattle(page, frame) {
  assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1));
  const result=await frame.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const visible=r=>r.width>0 && r.height>0 && r.left>=-1 && r.top>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;
    const hand=document.getElementById('hand');
    const cards=Array.from(hand.children,n=>n.getBoundingClientRect());
    return {
      visible:[...cards,box('#board'),box('.page-footer')].every(visible),
      scrolling:hand.scrollWidth>hand.clientWidth+1 || document.documentElement.scrollHeight>innerHeight+1,
      count:cards.length,
      rows:new Set(cards.map(r=>Math.round(r.top))).size,
      portrait:innerHeight>innerWidth,
      hardware:Array.from(hand.children,button=>{
        const shell=button.querySelector('.device-enclosure');
        const ports=button.querySelector('.card-interfaces');
        const readout=button.querySelector('.card-readout');
        return getComputedStyle(shell).display!=='none' && getComputedStyle(shell).backgroundImage.includes('card-device-shell.svg') &&
          getComputedStyle(ports).display!=='none' && getComputedStyle(readout).position==='absolute' &&
          getComputedStyle(readout,'::after').content==='none';
      }).every(Boolean)
    };
  });
  assert(result.visible && !result.scrolling,JSON.stringify(result));
  assert(result.hardware,'手机手牌必须保留金属仓、实体接口和原位分值表窗');
  assert.equal(result.count,5);
  if(result.portrait)assert.equal(result.rows,2);
}
(async()=>{
  for(const file of manifest.files){assert.equal(sha(fs.readFileSync(path.join(root,file.path))),file.sha256,file.path);assert(file.bytes<25*1024*1024);}
  assert(manifest.files.every(f=>!/(server\.cjs|room\.html|\.env|node_modules)/.test(f.path)));
  for(const file of ['game/engine.js','game/profile.js','game/campaign.js','battle/live.js'])assert.equal(fs.readFileSync(path.join(root,file),'utf8'),fs.readFileSync(path.join(workspace,'design/flow-v1',file),'utf8').replace(/\r\n?/g,'\n'),file);
  assert.equal(sha(fs.readFileSync(release.archive)),release.sha256);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  for(const file of manifest.files.filter(f=>/\.(html|js|css|png|webp|woff2?|ttf)$/.test(f.path))){const response=await fetch(base+'/'+file.path);assert.equal(response.status,200,file.path);assert.equal(sha(Buffer.from(await response.arrayBuffer())),file.sha256,file.path);}
  const gpuBrowser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
  try{await check3DEntry(gpuBrowser,base);}finally{await gpuBrowser.close();}
  const browser=await webkit.launch({headless:true}), results=[];
  try{
    for(const [name,device] of [['iphone-portrait',devices['iPhone 13']],['iphone-landscape',devices['iPhone 13 landscape']],['ipad-portrait',devices['iPad (gen 7)']]]){
      const context=await browser.newContext({...device,acceptDownloads:true}), page=await context.newPage(), errors=[], badResponses=[], sockets=[];
      page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)badResponses.push(r.status()+' '+r.url());});page.on('websocket',ws=>sockets.push(ws.url()));
      page.setDefaultTimeout(20000);
      await page.goto(base+'/solo-2d.html#home');
      assert.equal(await page.locator('a[href="room.html"]').count(),0);
      assert.equal(await page.locator('[data-eh-mode="ai"]').count(),1);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.locator('[data-eh-mode="ai"]').tap();await page.locator('[data-action="start"]:visible').first().tap();
      await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow?.GuobaoLive?.getView()?.phase==='swap');
      let frame=page.frames().find(f=>f.url().includes('/battle/index.html'));
      if(name.startsWith('iphone'))await checkPhoneBattle(page,frame);
      await frame.locator('[data-live-action="ready"]').tap();
      await frame.waitForFunction(()=>GuobaoLive.getView().phase==='playing'&&GuobaoLive.getView().turn===0);
      const move=await frame.evaluate(()=>{const v=GuobaoLive.getView();for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++)if(GuobaoEngine.legal(v,0,v.hand[hi],ti))return {hi,ti};});
      assert(move);await frame.locator('[data-hand-index="'+move.hi+'"]').tap();
      if(name.startsWith('iphone'))await checkPhoneBattle(page,frame);
      if(await frame.evaluate(()=>BattlePreview.getState().pickedTile)!==move.ti)await frame.locator('[data-ti="'+move.ti+'"]').tap();
      await frame.locator('.placement-ghost > .card-face').tap();
      await frame.waitForFunction(()=>{const v=GuobaoLive.getView();return v.phase==='playing'&&v.turn===0&&v.board.some(t=>t.card?.owner===1);},null,{timeout:30000});
      await page.screenshot({path:path.join(workspace,'dist','pages-'+name+'-battle.png'),fullPage:true});
      await page.goto(base+'/solo-2d.html#home');await page.locator('[data-eh-route="practice"]').tap();await page.locator('[data-lesson="wiring"]').tap();
      await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow?.GuobaoLive?.getView()?.lesson);
      frame=page.frames().find(f=>f.url().includes('/battle/index.html'));
      const hi=await frame.evaluate(()=>GuobaoLive.getView().hand.indexOf('c01'));
      await frame.locator('[data-hand-index="'+hi+'"]').tap();
      if(await frame.evaluate(()=>BattlePreview.getState().pickedTile)!==6)await frame.locator('[data-ti="6"]').tap();
      await frame.locator('.placement-ghost > .card-face').tap();await frame.waitForFunction(()=>GuobaoLive.getView().lesson.completed);
      assert(await frame.evaluate(()=>GuobaoLive.getView().lesson.success));
      await page.goto(base+'/solo-2d.html#home');await page.locator('[data-eh-route="challenge"]').tap();await page.locator('[data-challenge="0"]').tap();
      await page.locator('[data-slot-name]').fill('孩子试玩');await page.locator('[data-slot-save]').tap();
      assert.equal(await page.locator('[data-slot-status]').innerText(),'已保存');await page.reload();
      assert.equal(await page.evaluate(()=>GuobaoProfile.campaign().slots[GuobaoProfile.campaign().slot].name),'孩子试玩');
      await page.goto(base+'/solo-2d.html#home');await page.locator('[data-eh-settings]').tap();
      const downloadPromise=page.waitForEvent('download');await page.locator('[data-save-export]').tap();
      const download=await downloadPromise, backup=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
      assert.equal(backup.format,'guobao-backup');assert(backup.campaign.slots.some(s=>s.name==='孩子试玩'));
      await page.goto(base+'/help.html');assert.equal(await page.locator('.help-card').count(),48);
      assert.deepEqual(errors,[]);assert.deepEqual(badResponses,[]);assert.deepEqual(sockets,[]);
      results.push({device:name,viewport:device.viewport,checks:['静态资源完整','无客厅入口','触控开局/落牌/AI回应','练习真实成功','收藏牌组刷新保存','存档导出','48卡帮助','无脚本错误/失败请求/WebSocket']});
      console.log(name+' passed');await context.close();
    }
    const report={passed:true,engine:'WebKit',physicalIOS:false,sha256:release.sha256,files:release.files,results};
    fs.writeFileSync(path.join(workspace,'dist/pages-solo-validation.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(report));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
