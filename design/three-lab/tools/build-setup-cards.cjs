'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const {createLabServer} = require('./serve-lab.cjs');

async function build() {
  const thumbnailsOnly=process.argv.includes('--thumbnails-only');
  const root = path.resolve(__dirname,'..');
  const {build:bundle} = await import('vite');
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
  const result = await bundle({root,configFile:false,logLevel:'error',build:{
    write:false,lib:{entry:path.join(__dirname,'setup-card-studio.ts'),name:'SetupCardStudio',formats:['iife']}
  }});
  const output = (Array.isArray(result) ? result[0] : result).output.find(entry=>entry.type==='chunk');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
  const app = createLabServer({host:'127.0.0.1',port:0});
  try {
    const address = await app.listen();
    const page = await browser.newPage();
    await page.route('**/card-studio.html',route=>route.fulfill({contentType:'text/html',body:
      '<meta charset="utf-8"><link rel="stylesheet" href="three-lab/style.css"><script src="data.js"></script><script src="game/engine.js"></script>'}));
    await page.goto('http://127.0.0.1:'+address.port+'/card-studio.html');
    await page.addScriptTag({content:output.code});
    const ids = await page.evaluate(async()=>{
      await document.fonts.load('14px Guobao');
      window.studio = SetupCardStudio.createStudio();
      return Object.keys(GuobaoEngine.cards);
    });
    const images = [], thumbnails=[];
    for (const id of ids) {
      if(!thumbnailsOnly){
        const data = await page.evaluate(id=>window.studio.render(id),id);
        if (!data.startsWith('data:image/webp;base64,')) throw Error('卡面渲染失败 '+id);
        images.push([id,Buffer.from(data.split(',')[1],'base64')]);
      }
      const thumb=await page.evaluate(id=>window.studio.render(id,true),id);
      if(!thumb.startsWith('data:image/webp;base64,'))throw Error('缩略卡面渲染失败 '+id);
      thumbnails.push([id,Buffer.from(thumb.split(',')[1],'base64')]);
    }
    await page.evaluate(()=>window.studio.dispose());
    const directory = path.resolve(root,'../flow-v1/three-lab/assets/setup-cards');
    await fs.mkdir(directory,{recursive:true});
    for (const [id,image] of images) await fs.writeFile(path.join(directory,id+'.webp'),image);
    await fs.mkdir(path.join(directory,'thumbs'),{recursive:true});
    for(const [id,image] of thumbnails)await fs.writeFile(path.join(directory,'thumbs',id+'.webp'),image);
    console.log('已从对局模型渲染 '+images.length+' 张完整卡面、'+thumbnails.length+' 张轻量缩略卡面');
  } finally {await browser.close();await app.close();}
}
build().catch(error=>{console.error(error);process.exitCode=1;});
