'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const E=require('../game/engine'), challenges=require('../game/challenges');
const {createLabServer}=require('../../three-lab/tools/serve-lab.cjs');
const cache=path.resolve(__dirname,'../../../.cache');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || path.join(cache,'mobile-qa/node_modules/playwright'));

function fixture(){
  const seed=42,teams=[{fighter:'lishan',cards:challenges[0].deck},{fighter:'youzhun',cards:challenges[2].deck}];
  const m=E.create({seed,fighters:teams.map(t=>t.fighter),decks:teams.map(t=>t.cards)});
  const actions=[[0,{type:'ready'}],[1,{type:'ready'}]];
  for(const [p,a] of actions)assert(m.act(p,a).ok);
  const boards=[];
  // 固定旧存档至游隼连动的第二手，保留旧锁定目标消失和干扰探针击破的局面。
  // 余下六手由当前电脑决定，日志应将跨存档的八手记为同一次连动。
  const history=[
    [1,5],[3,9],[0,6],['ability',8],[4,1],[2,3],[1,0],[0,7],[1,11],[2,2],
    [4,12],[2,8],[1,10],[2,9],['reconnect',4],['windup',2],[3,4],[3,2],
    ['reconnect',14],[2,2],['ability',1],[3,2],[0,14],[1,7],[4,13]
  ];
  while(m.view(-1).phase==='playing'){
    const p=m.view(-1).turn,step=history[boards.length];
    const a=step?(typeof step[0]==='number'?{type:'place',hi:step[0],ti:step[1]}:{type:step[0],ti:step[1]}):m.chooseAction(p);
    actions.push([p,!step&&a.type==='place'?{...a,rulesVersion:E.version}:a]);
    const outcome=step?m.restoreAction(p,a):m.act(p,a);
    assert(outcome.ok);
    if(outcome.motion)m.finish();
    boards.push(m.view(-1).board);
    assert(actions.length<60);
  }
  assert.equal(boards.length,history.length+6);
  const tail=actions.slice(-8);
  assert(tail.every(([p])=>p===1));
  assert.deepEqual(tail.filter(([,a])=>a.type==='reconnect').map(([,a])=>a.ti),[12,10]);
  return {saved:{seed,teams,mode:'solo',version:1,id:m.view(-1).id,actions:actions.slice(0,-6)},actions,boards,result:m.view(-1).result};
}

(async()=>{
  const {saved,actions,boards,result}=fixture();
  const app=createLabServer({host:'127.0.0.1',port:0});
  const origin='http://127.0.0.1:'+(await app.listen()).port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const entry=origin+'/three-lab/index.html';
    await page.goto(entry+'?menu=home');
    await page.evaluate(s=>localStorage.setItem('guobao_three_active_v1',JSON.stringify(s)),saved);
    await page.route('**/cards-v3/c17.webp',route=>route.abort());
    await page.goto(entry+'?continue=1');
    await page.locator('#ending-log').click({timeout:60000});
    const log=page.locator('#match-log');
    assert.equal(await log.locator('li').count(),boards.length);
    assert.match(await log.innerText(),/最长连续行动 8 次/);
    assert.match(await log.innerText(),/砾山无可用行动，自动轮空/);
    assert.match(await log.innerText(),/卡图加载失败/);
    assert.equal(await log.locator('details[open] .log-board span').count(),15);
    await page.screenshot({path:path.join(cache,'log-desktop.png')});
    const [download]=await Promise.all([page.waitForEvent('download'),log.locator('[data-export]').click()]);
    const json=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
    assert.equal(json.rulesVersion,E.version);
    assert.deepEqual(json.steps.map(s=>s.board),boards);
    assert.deepEqual(json.actions,actions);
    assert.deepEqual(json.result,result);
    const tail=json.steps.slice(-8);
    assert.deepEqual(tail.map(s=>s.reconnectSpent[1]),[0,0,0,0,1,1,2,2]);
    assert(tail.every(s=>s.skipped.includes(0)));
    assert.equal(tail.flatMap(s=>s.events.filter(e=>e.includes('移除 砾山'))).length,2);
    assert.equal(await page.evaluate(()=>localStorage.getItem('guobao_three_active_v1')),null);
    await page.setViewportSize({width:390,height:844});
    await page.goto(entry+'?menu=home&ladder=1');
    await page.frameLocator('#setup iframe').getByText('对局日志 · 最近 10 局').click();
    await log.locator('summary').nth(1).click();
    assert.equal(await log.locator('details[open]').count(),2);
    assert(await log.evaluate(el=>el.scrollWidth<=el.clientWidth));
    await page.screenshot({path:path.join(cache,'log-mobile.png')});
    await log.getByText('关闭').click();
    // Same action sequence with normal image loading. Keep the actual browser export for inspection.
    await page.unrouteAll({behavior:'wait'});
    await page.evaluate(s=>localStorage.setItem('guobao_three_active_v1',JSON.stringify({...s,id:'gb-test-normal'})),saved);
    await page.goto(entry+'?continue=1');
    await page.locator('#ending-log').click({timeout:60000});
    assert.equal(await log.locator('option').count(),2);
    const [normal]=await Promise.all([page.waitForEvent('download'),log.locator('[data-export]').click()]);
    const sample=path.join(cache,'youzhun-42.json');
    await normal.saveAs(sample);
    const report=JSON.parse(fs.readFileSync(sample,'utf8'));
    assert.equal(report.id,'gb-test-normal');
    assert.deepEqual(report.result,result);
    assert.equal(report.art[actions.length-3].end,'ready');
    await log.locator('select').selectOption('1');
    assert.match(await log.innerText(),/卡图加载失败/);
    assert.deepEqual(errors,[]);
    console.log('砾山对游隼 · 续局、8 次连动、两次接入、卡图失败、完整逐步盘面、比分、导出和手机战绩入口通过');
  }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
