const assert=require('node:assert/strict');
const {createLabServer}=require('../../three-lab/tools/serve-lab.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../../../.cache/mobile-qa/node_modules/playwright');
(async()=>{
  const app=createLabServer({port:0}),address=await app.listen();
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>console.error(e.message));
    await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=counter');
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    for(const width of [390,1280]){
      await page.setViewportSize({width,height:844});
      await page.evaluate(()=>{ThreeLab.select(1);ThreeLab.pick(6)});
      const ghost=page.locator('.wire-ghost');
      await ghost.waitFor();
      const before=await page.evaluate(()=>ThreeLab.getView().revision);
      const client=await page.context().newCDPSession(page);
      for(const [ti,wire] of [[2,'up'],[12,'down'],[6,'']]){
        const box=await ghost.boundingBox(),end=await page.evaluate(i=>ThreeLab.tileScreen(i),ti);
        const x=box.x+box.width/2,y=box.y+box.height/2;
        if(width===390){
          await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
          await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[end]});
          await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        }else{
          await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:8});await page.mouse.up();
        }
        await page.waitForFunction(w=>(ThreeLab.getPreview()?.board[6].card.wire||'')===w,wire,{timeout:2500});
        assert.equal(await page.evaluate(()=>ThreeLab.getView().revision),before);
      }
      await page.locator('.wire-port').first().click();
      if(width===390)await page.click('#cancel');
      else{
        await page.click('#confirm');
        await page.waitForFunction(()=>ThreeLab.getView().board[6].card?.wire==='up');
        assert.equal(await page.evaluate(()=>ThreeLab.getView().board[2].owner),0);
      }
      assert(await ghost.isHidden());
    }
    console.log('wire drag ok');
  }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exit(1)});
