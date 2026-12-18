'use strict';
const assert = require('node:assert/strict');
const {createLabServer} = require('../../three-lab/tools/serve-lab.cjs');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || '../../../.cache/mobile-qa/node_modules/playwright');

(async () => {
  const app = createLabServer({port:0,host:'127.0.0.1'});
  const {port} = await app.listen(0,'127.0.0.1');
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args:['--enable-unsafe-swiftshader']
  });
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.goto('http://127.0.0.1:'+port+'/three-lab/index.html?scenario=ai');
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    assert(await page.evaluate(()=>window.top===window && location.pathname==='/three-lab/index.html' &&
      document.querySelector('#scenario').value==='ai' && !!document.querySelector('#viewport canvas')?.width));
    const view=()=>page.evaluate(()=>ThreeLab.getView());
    const start=await view();
    assert.equal(start.hand[0],start.hand[2],'此局面的首张和第三张应是同一牌的两份');
    const dialog=page.getByRole('dialog',{name:'轮空与战术重组'});
    const cards=dialog.locator('.regroup-card');
    const open=async()=>{
      await page.locator('#pass').click();
      await dialog.waitFor();
      await dialog.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
      const faces=await cards.evaluateAll(nodes=>nodes.map(n=>[Number(n.dataset.handIndex),n.querySelector('img').getAttribute('src'),n.querySelector('img').alt]));
      assert.deepEqual(faces,await page.evaluate(()=>ThreeLab.getView().hand.map((id,i)=>[i,'three-lab/assets/setup-cards/'+id+'.webp',GuobaoEngine.cards[id].name])));
    };
    await open();
    await cards.nth(2).locator('img').click();
    assert.equal(await cards.nth(0).getAttribute('aria-pressed'),'false');
    assert.equal(await cards.nth(2).getAttribute('aria-pressed'),'true');
    assert.equal(await cards.nth(2).innerText(),'换下');
    await page.keyboard.press('Space');
    assert.equal(await cards.nth(2).getAttribute('aria-pressed'),'false');
    assert(await dialog.getByRole('button',{name:'直接轮空',exact:true}).isVisible());
    await cards.nth(1).click();
    await dialog.getByRole('button',{name:'取消',exact:true}).click();
    assert.equal((await view()).revision,start.revision);
    await open();
    assert.equal(await cards.locator('img:visible').count(),5);
    for(const i of [2,3,4])await cards.nth(i).click();
    assert(await cards.nth(0).isDisabled());
    await cards.nth(4).click();
    assert(await cards.nth(0).isEnabled());
    await cards.nth(4).click();
    for(const [width,height] of [[1440,900],[844,390],[568,320],[518,605],[390,844],[375,667],[320,568],[480,520],[600,480],[340,760]]){
      await page.setViewportSize({width,height});
      const framed=await dialog.evaluate(d=>{
        const controls=[...d.querySelectorAll('button')];
        return d.scrollWidth<=d.clientWidth+1 && d.scrollHeight<=d.clientHeight+1 &&
          controls.every(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}) &&
          [...d.querySelectorAll('img')].every(i=>i.naturalWidth>0&&i.clientWidth>=70);
      });
      assert(framed,'手牌或操作按钮超出视口 '+width+'×'+height);
    }
    await dialog.getByText('确认换牌（3/3）').click();
    const after=await view();
    assert(after.revision>start.revision);
    assert.deepEqual(after.hand.slice(0,2),start.hand.slice(0,2));
    assert.equal(after.hand.length,start.hand.length);
    assert.equal(await page.locator('.regroup-dialog').count(),0);
    assert(await page.evaluate(()=>ThreeLab.getPublicView().hand===undefined));
    // 同一控件的联机缩略图、牌库不足三张以及不能重组的状态。
    await page.evaluate(v=>{window.openRegroup({...v,online:true,regroupLimit:1},a=>window.checkRegroup=a)},start);
    await cards.nth(2).click();
    assert.equal(await cards.nth(2).locator('img').getAttribute('src'),'three-lab/assets/setup-cards/thumbs/'+start.hand[2]+'.webp');
    assert(await cards.nth(0).isDisabled());
    await dialog.getByText('确认换牌（1/1）').click();
    assert.deepEqual(await page.evaluate(()=>window.checkRegroup),{type:'regroup',indices:[2]});
    await page.evaluate(v=>{window.openRegroup({...v,regroupLimit:0,deckCounts:[0,0]},a=>window.checkRegroup=a)},start);
    assert.equal(await cards.count(),0);
    assert(await dialog.getByText('牌库已空。').isVisible());
    await dialog.getByRole('button',{name:'直接轮空',exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>window.checkRegroup),{type:'pass'});
    assert.deepEqual(errors,[]);
    console.log('3D regroup: hand order, duplicate slots, cancel, limits, 10 layouts, online thumbnails and pass OK');
  } finally {await browser.close();await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
