'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../../..');
const {chromium}=require(path.join(root,'.cache/mobile-qa/node_modules/playwright'));
const shots=path.join(root,'.cache/menu-feedback');
(async()=>{
  fs.mkdirSync(shots,{recursive:true});
  const app=require('../../three-lab/tools/serve-lab.cjs').createLabServer({port:0});
  const address=await app.listen();
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    page.on('pageerror',error=>errors.push(error.message));
    const url='http://127.0.0.1:'+address.port+'/three-lab/index.html?menu=home';
    await page.goto(url);
    const ui=page.frameLocator('#setup iframe');
    await ui.locator('[data-home-fighter]').first().waitFor();
    const fit=async(label)=>{
      const size=await ui.locator('body').evaluate(()=>({height:innerHeight,scroll:document.documentElement.scrollHeight,width:innerWidth,wide:document.documentElement.scrollWidth}));
      assert(size.scroll<=size.height+1,label+' 页面超高 '+JSON.stringify(size));assert(size.wide<=size.width+1,label+' 页面超宽');
    };
    assert.equal(await ui.locator('[data-eh-route=practice]').count(),0);
    assert.equal(await ui.locator('[data-home-fighter]').count(),4);
    assert.equal(await ui.locator('[data-eh-mode=ai].home-primary').count(),0);
    assert.equal(await ui.locator('[data-online-match]').getAttribute('href'),'https://play.heedvice.com/online.html');
    assert.equal(await ui.locator('[data-online-match]').getAttribute('target'),'_top');
    assert(await ui.locator('[data-local-room]').isVisible());
    await ui.locator('[data-home-fighter=lishan]').click();
    assert.equal(await ui.locator('[data-home-fighter=lishan]').getAttribute('aria-pressed'),'true');
    for(const [width,height] of [[1440,900],[1280,720],[1920,1080],[390,844],[320,640]]){
      await page.setViewportSize({width,height});await fit('首页 '+width+'x'+height);
      await page.screenshot({path:path.join(shots,'home-'+width+'.png')});
    }
    await page.evaluate(()=>['wiring','counter','recycle'].forEach(id=>GuobaoProfile.completeLesson(id)));
    await page.reload();await ui.locator('[data-home-fighter]').first().waitFor();
    assert.equal(await ui.locator('.first-lesson').count(),0,'新手任务完成后隐藏');
    await ui.locator('[data-record-book]').click();assert(await ui.locator('#flow-dialog').isVisible());
    await ui.locator('#dialog-close').click();
    await page.setViewportSize({width:1440,height:900});
    await ui.locator('[data-eh-mode=ai]').click();
    await ui.locator('#setup-opponent').waitFor();
    assert.equal(await ui.locator('#setup-opponent option').count(),4);
    for(const id of ['linjin','baici','youzhun','lishan']){
      await ui.locator('#setup-opponent').selectOption(id);
      assert.equal(await ui.locator('body').evaluate(()=>Flow.buildConfig().fighters[1]),id);
    }
    await ui.locator('#setup-opponent').selectOption('youzhun');
    assert.equal(await ui.locator('input[type=checkbox]').count(),0,'装配页不再提供换牌复选框');
    await ui.locator('[data-save-deck]').click();
    await ui.locator('[name=name]').fill('进攻测试');
    await ui.getByRole('button',{name:'保存并使用'}).click();
    await ui.locator('#setup-saved-deck').selectOption('1');
    assert.equal(await ui.locator('#setup-equipped .setup-card-row').count(),0);
    await ui.locator('#setup-pool [data-action=add]:enabled').first().click();
    await ui.locator('[data-save-deck]').click();
    await ui.locator('[name=name]').fill('组牌草稿');
    await ui.getByRole('button',{name:'保存并使用'}).click();
    await ui.locator('#setup-pool [data-action=add]:enabled').first().click();
    await ui.locator('#setup-saved-deck').selectOption('0');
    assert.equal(await ui.locator('.setup-equipped-heading h2').textContent(),'进攻测试');
    await page.reload();await ui.locator('.setup-page').waitFor();
    assert.equal(await ui.locator('#setup-opponent').inputValue(),'youzhun','电脑对手刷新后保留');
    await ui.locator('#setup-saved-deck').selectOption('1');
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_lineup_0')));
    assert.equal(saved.namedDecks[1].cards.length,2,'命名槽编辑自动保存');assert.equal(saved.namedDecks[0].cards.length,15);
    const backup=await page.evaluate(()=>GuobaoProfile.backup());
    await page.evaluate(raw=>GuobaoProfile.restore(raw),backup);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_lineup_0')).namedDecks[1].name),'组牌草稿');
    await ui.locator('#setup-saved-deck').selectOption('0');
    await ui.locator('[data-focus=pool-inspect-c01]').click();
    for(const [width,height] of [[1440,900],[1280,720],[1920,1080],[1024,768]]){
      await page.setViewportSize({width,height});await fit('装配 '+width+'x'+height);
      const bounds=await ui.locator('[data-action=start]:visible').first().boundingBox();assert(bounds.y+bounds.height<=height);
      assert(await ui.locator('.setup-inspector').isVisible());
      await page.screenshot({path:path.join(shots,'setup-'+width+'.png')});
    }
    await ui.locator('[data-action=start]:visible').first().click();
    await page.locator('#local-opening[open]').waitFor();
    assert.equal(await page.locator('.opening-card').count(),5);
    assert.equal(await page.locator('#local-opening input').count(),0);
    const before=await page.evaluate(()=>ThreeLab.getView().hand);
    await page.locator('[data-opening-index="0"]').click();await page.locator('[data-opening-index="2"]').click();
    assert.equal(await page.locator('.opening-card[aria-pressed=true]').count(),2);
    await page.screenshot({path:path.join(shots,'opening.png')});
    await page.locator('.opening-swap').click();
    await page.waitForFunction(()=>ThreeLab.getView().revision>=2);
    const after=await page.evaluate(()=>ThreeLab.getView().hand);
    assert.equal(after.length,5);for(const i of [1,3,4])assert.equal(after[i],before[i],'未选中的牌保持原位');
    await page.getByRole('button',{name:'确认出阵',exact:true}).click();
    await page.waitForFunction(()=>ThreeLab.getView().phase==='playing');
    assert.equal(await page.evaluate(()=>ThreeLab.getView().fighters[1]),'youzhun','实局使用所选电脑对手');
    const journal=await page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_active_v1')));
    assert.equal(journal.teams[1].fighter,'youzhun');
    assert.deepEqual(journal.teams[1].cards,await page.evaluate(()=>GuobaoChallenges.find(n=>n.fighter==='youzhun').deck));
    assert(await page.locator('#reconnect').isDisabled());
    assert.equal(await page.locator('#reconnect').evaluate(n=>getComputedStyle(n).filter),'grayscale(1)');
    await page.screenshot({path:path.join(shots,'battle.png')});
    await page.reload();await ui.getByRole('button',{name:'继续上局'}).click();
    await page.waitForFunction(()=>window.ThreeLab?.getView()?.phase==='playing');
    assert.equal(await page.evaluate(()=>ThreeLab.getView().fighters[1]),'youzhun','继续上局保留所选对手');
    assert.deepEqual(errors,[]);
    console.log('首页五种尺寸、选角、新手任务隐藏、战绩入口、六槽保存切换与备份、装配四种尺寸、起手多选换牌、禁用技能灰色：通过');
  }finally{await browser.close();await app.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
