'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createLabServer}=require('../../three-lab/tools/serve-lab.cjs');
const workspace=path.resolve(__dirname,'../../..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(workspace,'.cache/mobile-qa/node_modules/playwright'));
(async()=>{
 const app=createLabServer({port:0}),address=await app.listen();
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],failures=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400&&r.url().includes('/cards-v3/'))failures.push(r.url());});
 const idle=()=>page.waitForFunction(()=>{const a=ThreeLab.energyAudit();return !a.board.pending&&!a.console.pending;},null,{timeout:30000});
 try{
  await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=ai');
  await page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.fighterAudit().every(f=>f.status==='ready'),null,{timeout:30000});await idle();
  const assets=await page.evaluate(async()=>{
   const manifest=await(await fetch('three-lab/assets/cards-v3/manifest.json')).json(),canvas=document.createElement('canvas');canvas.width=canvas.height=384;const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const cards=[];for(const card of manifest.cards){const image=new Image();image.src=card.path;await image.decode();ctx.clearRect(0,0,384,384);ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,384,384).data;let clear=0,opaque=0,bright=0;for(let i=0;i<data.length;i+=4){if(!data[i+3])clear++;if(data[i+3]>=224)opaque++;if(data[i+3]>=224&&Math.max(data[i],data[i+1],data[i+2])>240)bright++;}cards.push({id:card.id,size:[image.naturalWidth,image.naturalHeight],corners:[data[3],data[384*4-1],data[data.length-1],data[(383*384)*4+3]],clear,opaque,bright,src:image.src});}
   return {manifest,cards,ids:FlowData.cards.map(c=>c.id),handImages:[...document.querySelectorAll('.lab-hand-art img')].map(i=>i.getAttribute('src'))};
  });
  assert.equal(assets.cards.length,48);assert.deepEqual(assets.cards.map(c=>c.id).sort(),assets.ids.sort());assert.equal(new Set(assets.manifest.cards.map(c=>c.sha256)).size,48);
  for(const card of assets.cards){assert.deepEqual(card.size,[384,384]);assert.deepEqual(card.corners,[0,0,0,0]);assert(card.clear>384*384*.3);assert(card.opaque>384*384*.015);}
  assert(assets.handImages.every(src=>src.startsWith('three-lab/assets/cards-v3/')));assert.deepEqual(failures,[]);
  await page.locator('[data-hi="0"]').click();await idle();await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-card-art-desktop.png'),fullPage:true});
  await page.evaluate(()=>{ThreeLab.start('recycle');ThreeLab.select(0);});await idle();const held=await page.evaluate(()=>ThreeLab.consoleAudit().deviceModels.find(c=>c.cardId==='r01'));assert(await page.evaluate(()=>ThreeLab.pick(6)));await idle();const preview=await page.evaluate(()=>ThreeLab.cardDeviceAudit().cards.find(c=>c.ti===6));assert.equal(preview.cardId,'r01');assert.equal(held.cardId,preview.cardId);assert.notEqual(held.artHash,preview.artHash);
  await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-card-art-preview.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});await idle();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-card-art-phone.png'),fullPage:true});
  await page.setViewportSize({width:1568,height:1500});await page.evaluate(manifest=>{
   const style=document.createElement('style');style.textContent='.art-review{position:absolute;inset:0;z-index:99999;padding:20px;background:#142129;display:grid;grid-template-columns:repeat(7,1fr);gap:10px;height:max-content}.art-sample{background:#1c2b34;padding:8px;color:#dce8e8;font:15px sans-serif;text-align:center}.art-face{position:relative;width:190px;height:190px;margin:auto}.art-face img{width:100%;height:100%;object-fit:contain}.art-grid{position:absolute;inset:0;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(5,1fr)}.art-grid i{border:1px dashed #dae8df25}.art-grid .extend{background:#e8ad4030;outline:1px solid #ffce77}.art-grid .effect{background:#69d7e830;outline:1px solid #93edf0}.art-grid .both{background:#79c95b40;outline:1px solid #b8ff92}.art-grid .origin{border:3px solid #fff2cc;border-radius:5px}';document.head.append(style);
   const root=document.createElement('div');root.className='art-review';for(const asset of manifest.cards){const card=FlowData.cards.find(c=>c.id===asset.id),sample=document.createElement('div');sample.className='art-sample';sample.innerHTML='<div class="art-face"><img src="'+asset.path+'"><div class="art-grid">'+Array.from({length:25},(_,i)=>{const dr=Math.floor(i/5)-2,dc=i%5-2,y=card.Y.some(p=>p[0]===dr&&p[1]===dc),r=card.R.some(p=>p[0]===dr&&p[1]===dc);return '<i class="'+(i===12?'origin':y&&r?'both':y?'extend':r?'effect':'')+'"></i>';}).join('')+'</div></div><div>'+asset.id+' '+asset.name+'</div>';root.append(sample);}document.body.append(root);
  },assets.manifest);await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-card-art-ranges.png'),fullPage:true});
  assert.deepEqual(errors,[]);const report={passed:true,checks:['48张独立384px透明纹理成功载入，内容哈希无重复','所有卡图四角全透明、主体非空、透明留白足够','实验入口所有手牌使用新图','手牌与棋盘预演新图一致','390px无横向溢出，桌面/手机及全卡范围叠加截图'],bytes:assets.manifest.bytes,cards:assets.cards,errors,failures};fs.writeFileSync(path.join(__dirname,'three-lab-card-art-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,cards:assets.cards.length,bytes:assets.manifest.bytes,errors}));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
