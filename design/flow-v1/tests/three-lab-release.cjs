'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto'),{buildLabRelease,crc32}=require('../../three-lab/tools/build-lab-release.cjs');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
(async()=>{
 const one=buildLabRelease(),two=buildLabRelease();assert.equal(one.sha256,two.sha256);const zip=fs.readFileSync(one.archive),entries=new Map();let pos=0;
 while(zip.readUInt32LE(pos)===0x04034b50){const method=zip.readUInt16LE(pos+8),crc=zip.readUInt32LE(pos+14),compressed=zip.readUInt32LE(pos+18),size=zip.readUInt32LE(pos+22),nameSize=zip.readUInt16LE(pos+26),extra=zip.readUInt16LE(pos+28),name=zip.subarray(pos+30,pos+30+nameSize).toString('utf8'),start=pos+30+nameSize+extra,data=zlib.inflateRawSync(zip.subarray(start,start+compressed));assert.equal(method,8);assert(name.startsWith('guobao-three-lab/')&&!name.includes('..'));assert.equal(data.length,size);assert.equal(crc32(data),crc);entries.set(name.slice('guobao-three-lab/'.length),data);pos=start+compressed;}
 assert.equal(entries.size,one.files);const manifest=JSON.parse(entries.get('MANIFEST.json'));for(const f of manifest.files){assert.equal(hash(entries.get(f.path)),f.sha256);assert.equal(hash(fs.readFileSync(path.join(one.directory,f.path))),f.sha256);assert(!/(?:^|\/)(?:tests|screenshots|node_modules|\.git|\.env)(?:\/|$)/.test(f.path));}assert.equal(manifest.format,'guobao-three-complete-v2');
 for(const name of ['service-court.png','service-bay.png','console-fascia.png']){const asset=entries.get('three-lab/assets/'+name);assert(asset&&asset.subarray(1,4).toString()==='PNG','独立包应包含新的场景与控制台PNG：'+name);}
 const unpacked=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'guobao-3d-release-'));
 for(const [name,data] of entries){const file=path.join(unpacked,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);}
 async function startSolo(page){
  const editor=page.frameLocator('#setup iframe');
  await editor.locator('[data-eh-mode="ai"]').click();
  await editor.locator('[data-action="start"]:visible').first().click();
 }
 const app=require(path.join(unpacked,'serve-lab.cjs')).createLabServer({port:0}),a=await app.listen(),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],urls=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',req=>urls.push(req.url()));await page.goto('http://127.0.0.1:'+a.port+'/three-lab/index.html');await startSolo(page);await page.waitForFunction(()=>window.ThreeLab?.ready);
  assert.equal(await page.evaluate(()=>localStorage.getItem('guobao_profile_v1')),null);await page.locator('.lab-settings summary').click();await page.locator('[aria-controls="settings-advanced"]').click();await page.locator('#background').selectOption('industrial');await page.locator('#quality').selectOption('high');await page.locator('.lab-settings summary').click();await page.evaluate(()=>Promise.all(['service-court.png','service-bay.png','console-fascia.png'].map(name=>{const image=new Image();image.src='three-lab/assets/'+name;return image.decode();})));await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-industrial.png'),fullPage:true});
  assert(urls.every(url=>url.startsWith('http://127.0.0.1:'+a.port+'/')||url.startsWith('data:image/svg+xml,')||url.startsWith('blob:http://127.0.0.1:'+a.port+'/')));assert.deepEqual(errors,[]);
  const blocked=await browser.newPage();await blocked.addInitScript(()=>{const native=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:native.call(this,type,...args);};});await blocked.goto('http://127.0.0.1:'+a.port+'/three-lab/index.html');await startSolo(blocked);await blocked.locator('#fallback').waitFor();assert(await blocked.locator('#restore-graphics').isHidden());await blocked.locator('#fallback a:visible').click();await blocked.waitForURL('**/index.html#home');
  for(const id of ['linjin','baici','youzhun','lishan'])for(const kind of ['victory','defeat']){
   const name='three-lab/assets/knockout/'+id+'-'+kind+'.mp4',raw=fs.readFileSync(path.resolve(__dirname,'..',name));
   assert.deepEqual(entries.get(name),raw);
   const film=await fetch('http://127.0.0.1:'+a.port+'/'+name,{headers:{Range:'bytes=12-43'}});
   assert.equal(film.status,206);assert.equal(film.headers.get('Content-Type'),'video/mp4');assert.deepEqual(Buffer.from(await film.arrayBuffer()),raw.subarray(12,44));
  }
  await page.close();await blocked.close();
  await require('./three-lab-ending.cjs').verifyEndings(browser,'http://127.0.0.1:'+a.port);
  await require('./three-lab-complete.cjs').playtest(browser,'http://127.0.0.1:'+a.port);
  await require('./three-lab-progression.cjs').verifyProgression(browser,'http://127.0.0.1:'+a.port);
  await require('./three-lab-loading.cjs').verifyLoading(browser,'http://127.0.0.1:'+a.port);
  const health=await(await fetch('http://127.0.0.1:'+a.port+'/healthz')).json();assert.equal(health.cards,Object.keys(require('../game/engine.js').cards).length);
  const report={passed:true,checks:['ZIP逐项CRC32与SHA256','同输入双次打包一致','无存档/截图/密钥/开发依赖','独立解压运行及八段 MP4 分段校验','打包后3D启动且无CDN','单人、同屏、三端客厅与终局六场景','征战首胜、收藏解锁、全卡试打与三项短练习','冷光/高画质真实页面','不支持WebGL2时可回正式入口'],files:one.files,bytes:one.bytes,errors};fs.writeFileSync(path.join(__dirname,'three-lab-release-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();await app.close();fs.rmSync(unpacked,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
