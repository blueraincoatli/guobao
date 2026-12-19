'use strict';
// 独立浏览器档案，固定洗牌种子。五关的每一步都经由实际 3D 棋盘提交。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.resolve(__dirname,'../../../.cache/mobile-qa/node_modules/playwright'));
const S=require('../game/street-story'),E=require('../game/engine'),C=require('../game/campaign');
function play(hero,index,want=0){
  const b=S.bout(hero,index);
  for(let seed=1;seed<=100;seed++){
    const m=E.create({seed,street:true,fighters:[hero,b.opponent.id],decks:[C.starter,b.deck]});
    m.act(0,{type:'ready'});m.act(1,{type:'ready'});
    const steps=[];
    for(let n=0;n<60&&m.view(-1).phase!=='ended';n++){
      const v=m.view(0),side=v.turn;
      const move=side===0&&m.choose(0,{depth:1});
      const action=side?S.choose(m,index):move?{...move,type:'place'}:{type:'pass'};
      if(!side)steps.push({revision:v.revision,action});
      const result=m.act(side,action);assert(result.ok,result.error);
      if(result.motion)m.finish();
    }
    const end=m.view(0).result;
    if(end?.winner===want)return {seed,steps,end};
  }
  throw Error('这个范围没有找到测试种子 '+hero+' '+index);
}
async function verify(browser,origin,hero,out) {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true,isMobile:true});
  const ui=page.frameLocator('#setup iframe'),errors=[];
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+new URL(r.url()).pathname)});
  const entry=origin+'/three-lab/index.html';
  const capture=async name=>{if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,hero+'-'+name+'.jpg'),quality:88})}};
  const progress=()=>page.evaluate(hero=>GuobaoStreet.progress(GuobaoProfile.campaign(),hero),hero);
  const start=async (index,want=0)=>{
    const round=S.bout(hero,index),{seed,steps,end}=play(hero,index,want);
    await ui.locator('[data-story-hero="'+hero+'"][aria-pressed=true]').waitFor();
    assert.equal(await progress(),index);
    assert.equal(await ui.locator('[data-story-stage]:disabled').count(),4-index);
    await capture('round'+index);
    await ui.locator('[data-story-start]').click();
    await ui.locator('.setup-page').waitFor();
    if(!index){await page.reload();await ui.locator('.setup-page').waitFor()}
    assert((await ui.locator('.setup-header h1').innerText()).includes(round.opponent.name));
    assert.equal(await ui.locator('[data-action=fighter]:enabled').count(),0);
    assert.equal(await ui.locator('#setup-opponent').count(),0);
    await page.evaluate(seed=>{const create=GuobaoEngine.create;GuobaoEngine.create=c=>create({...c,seed})},seed);
    await ui.locator('[data-action=start]:visible').first().click();
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    await page.getByRole('button',{name:'确认出阵',exact:true}).click();
    await page.waitForFunction(()=>ThreeLab.getView()?.phase==='playing');
    if(index===3){
      // 测试首局在引擎入口固定了洗牌种子，续战使用同一测试种子，行动和比分不作修改。
      const before=await page.evaluate(seed=>{
        const k='guobao_three_active_v1',journal=JSON.parse(localStorage.getItem(k));
        journal.seed=seed;localStorage.setItem(k,JSON.stringify(journal));
        return ThreeLab.getView().hand;
      },seed);
      await page.goto(entry+'?continue=1');
      await page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.getView().phase==='playing');
      assert.deepEqual(await page.evaluate(()=>ThreeLab.getView().hand),before);
    }
    const game=await page.evaluate(()=>[ThreeLab.getView().fighters,document.querySelector('#scenario').value,document.querySelector('#viewport canvas')?.width]);
    assert.deepEqual(game[0],[hero,round.opponent.id]);assert.equal(game[1],'challenge');assert(game[2]>0);
    await capture('board'+index);
    for(const {revision,action} of steps){
      await page.waitForFunction(n=>ThreeLab.getView().revision===n&&ThreeLab.getView().phase==='playing'&&ThreeLab.getView().turn===0,revision,{timeout:18000});
      if(action.type==='pass'){
        await page.locator('#pass').click();await page.locator('.regroup-confirm').click();
      }else assert(await page.evaluate(a=>{ThreeLab.select(a.hi);return ThreeLab.pick(a.ti)&&ThreeLab.commit()},action));
    }
    await page.locator('#ending:visible').waitFor();
    assert.deepEqual(await page.evaluate(()=>ThreeLab.getView().result.total),end.total);
    assert.equal(await progress(),index+Number(want===0));
    assert(await page.locator('#ending-story').isVisible());
    await capture('end'+index+'-'+want);
    console.log('checked',hero,index+1,round.opponent.name,seed,end.total,await page.locator('#ending-story').innerText());
    if(index===4&&want===0)assert((await page.locator('#ending-story').innerText()).includes(S.story(hero).ending));
    await page.locator('#ending-edit').click();
    await ui.locator('[data-story-start]').waitFor();
  };
  try{
    await page.goto(entry+'?menu=home');
    await ui.locator('[data-home-fighter="'+hero+'"]').click();
    await ui.locator('[data-eh-route=challenge]').click();await ui.locator('.street').waitFor();
    if(process.env.CHECK_LOSS)await start(0,1);
    for(let i=0;i<5;i++)await start(i);
    assert((await ui.locator('.street-caption').innerText()).includes(S.story(hero).ending));
    await ui.locator('[data-story-ending]').click();
    assert((await ui.locator('.street-caption').innerText()).includes(S.story(hero).intro[0]));
    await ui.locator('[data-story-hero="'+(hero==='baici'?'linjin':'baici')+'"]').click();
    assert.equal(await ui.locator('[data-story-stage]:disabled').count(),4);
    await ui.locator('[data-campaign-home]').click();
    await ui.locator('[data-record-book]').click();
    assert((await ui.locator('#flow-dialog').innerText()).includes('零号'));
    assert.deepEqual(errors,[]);
  }catch(e){console.log('errors',errors);await capture('failed');throw e}
  finally{await page.close()}
}
if(require.main===module)(async()=>{
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{await verify(b,process.argv[2]||'http://127.0.0.1:8798',process.argv[3]||'linjin',process.env.STREET_EVIDENCE);}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
module.exports={verify,play};
