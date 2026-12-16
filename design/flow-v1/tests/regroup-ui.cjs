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
    await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=ai');
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    const view=()=>page.evaluate(()=>ThreeLab.getView());
    const start=await view();
    const dialog=page.locator('dialog[aria-label="轮空与战术重组"]');
    await page.click('#pass');
    await dialog.getByText('取消').click();
    assert.equal((await view()).revision,start.revision);
    await page.click('#pass');
    const cards=dialog.locator('[aria-pressed]');
    for(let i=0;i<3;i++)await cards.nth(i).click();
    assert(await cards.nth(3).isDisabled());
    await dialog.getByText('确认换牌（3/3）').click();
    assert((await view()).revision>start.revision);
    console.log('mobile regroup ok');
  }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exit(1)});
