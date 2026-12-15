// Node 22+，另起 Wrangler 本地服务。内存数据库和模拟邮箱不接触真实玩家。
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
import worker,{Accounts} from '../cloudflare/worker.mjs';
import C from '../game/campaign.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../../../.cache/mobile-qa/node_modules/playwright');
const origin='http://127.0.0.1:18979';
const db=new DatabaseSync(':memory:');
const storage={sql:{exec(sql,...args){
  const rows=db.prepare(sql).all(...args);
  return {toArray:()=>rows};
}},transactionSync(fn){return fn();}};
const service=new Accounts({storage},{RESEND_API_KEY:'fake',ACCOUNT_FROM:'test@example.test'});
const env={ACCOUNTS:{getByName:()=>service},CODE_LIMIT:{limit:()=>({success:true})}};
let received;
globalThis.fetch=async(url,options)=>{
  assert.equal(url,'https://api.resend.com/emails');
  received=JSON.parse(options.body).text.match(/\d{6}/)[0];
  return Response.json({id:'test'});
};
const guest='a'.repeat(32);
function api(action,body,cookie='gb_player='+guest,from=origin){
  const json=body?JSON.stringify(body):undefined;
  return worker.fetch(new Request(origin+'/api/account/'+action,{
    method:body?'POST':'GET',body:json,headers:{cookie,origin:from,'content-type':'application/json','content-length':String(Buffer.byteLength(json||''))}
  }),env);
}
const email='account@example.test';
const data={version:1,three:{},campaign:C.migrate(),mastered:[]};
assert.equal((await api('code',{email},'','https://other.example')).status,403);
assert.equal((await api('save',{data})).status,401);
const {challenge}=await (await api('code',{email})).json();
assert.equal((await api('code',{email})).status,429);
const login={email,challenge,code:received,data};
assert.equal((await api('verify',{...login,code:'error'})).status,400);
const response=await api('verify',login);
assert.equal(response.status,200);
assert.equal((await api('verify',login)).status,400);
const cookie=response.headers.getSetCookie()[0].split(';')[0];
const {account,rev}=await response.json();
const rank=async cookie=>(await (await service.fetch(new Request(origin+'/internal/rank',{headers:{cookie}}))).json()).id;
assert.equal(await rank(cookie),guest);
assert.equal(await rank('gb_player='+guest),null);
assert.equal((await api('save',{account,rev,data:{...data,three:{bad:{}}}},cookie)).status,400);
assert.equal((await api('save',{account,rev,data},cookie)).status,200);
assert.equal((await api('save',{account,rev,data},cookie)).status,409);
await api('logout',{},cookie);
assert.equal((await (await api('me',null,cookie)).json()).account,null);
const blocked='blocked@example.test';
const codeRequest=await (await api('code',{email:blocked})).json();
for(let i=0;i<5;i++)assert.equal((await api('verify',{email:blocked,...codeRequest,data,code:'wrong'})).status,400);
assert.equal((await api('verify',{email:blocked,...codeRequest,data,code:received})).status,400);
console.log('验证码、会话、天梯迁移、版本冲突、登出通过');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
const errors=[];
async function device(width){
  const context=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce'});
  const page=await context.newPage();
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.route('**/api/account/*',async route=>{
    const req=route.request(),headers=await req.allHeaders();
    if(req.postData())headers['content-length']=String(req.postDataBuffer().length);
    const res=await worker.fetch(new Request(req.url(),{method:req.method(),headers,body:req.postData()||undefined}),env);
    const cookies=res.headers.getSetCookie();
    if(cookies.length)await context.addCookies(cookies.map(raw=>{
      const [name,value]=raw.split(';')[0].split('=');
      return {name,value,url:origin,httpOnly:true};
    }));
    await route.fulfill({status:res.status,body:await res.text(),contentType:'application/json'});
  });
  await page.goto(origin+'/three-lab/index.html?menu=home');
  const ui=page.frameLocator('#setup iframe');
  await ui.locator('[data-account]').waitFor();
  await page.waitForLoadState('domcontentloaded');
  return {page,ui};
}
async function loginUI({page,ui}){
  await ui.locator('[data-account]').click();
  await ui.locator('input[name=email]').fill('ray@example.test');
  await ui.locator('[data-code]').click();
  await ui.locator('[data-code]:disabled').waitFor();
  await ui.locator('input[name=code]').fill(received);
  const loaded=page.waitForEvent('domcontentloaded');
  await ui.locator('.account-form button[type=submit]').click();
  await loaded;
  await ui.locator('[data-rename] strong').filter({hasText:'Ray'}).waitFor();
}
let a,b;
try{
  a=await device(1280);
  await a.ui.locator('[data-rename]').click();
  await a.ui.locator('#nickname').fill('Ray');
  await a.ui.locator('.player-edit button').click();
  await a.page.evaluate(()=>GuobaoProfile.updateCampaign(c=>{
    const C=GuobaoCampaign;
    C.recordSolo(c,'one',1,{winner:0,total:[9,2]},true);
    const all=Object.values(GuobaoEngine.cards);
    C.purchase(c,all,all.find(card=>C.price(card)===80&&!C.owned(c).includes(card.id)).id);
    c.slots[2].name='Ray Deck';
  }));
  await loginUI(a);
  b=await device(375);
  await loginUI(b);
  assert.deepEqual(await b.page.evaluate(()=>{
    const c=GuobaoProfile.campaign();
    return [c.nickname,GuobaoCampaign.soloRank(c).score,c.slots[2].name,GuobaoCampaign.balance(c),GuobaoCampaign.owned(c).length];
  }),['Ray',25,'Ray Deck',20,13]);
  await b.page.evaluate(()=>GuobaoProfile.rename('Ray2',0));
  await b.page.waitForFunction(()=>JSON.parse(localStorage.guobao_cloud_v1).rev===2);
  await a.page.reload();
  await a.ui.locator('[data-rename] strong').filter({hasText:'Ray2'}).waitFor();
  await a.page.evaluate(()=>GuobaoProfile.updateCampaign(c=>GuobaoCampaign.recordSolo(c,'second',0,{winner:0,total:[12,4]},true)));
  await a.page.waitForFunction(()=>JSON.parse(localStorage.guobao_cloud_v1).rev===3);
  await b.page.evaluate(()=>GuobaoProfile.updateCampaign(c=>GuobaoCampaign.recordSolo(c,'third',1,{winner:0,total:[14,2]},true)));
  await b.ui.locator('[data-account]').filter({hasText:'处理存档'}).waitFor();
  await b.ui.locator('[data-account]').click();
  await b.ui.locator('[data-merge]').click();
  await b.page.waitForFunction(()=>JSON.parse(localStorage.guobao_cloud_v1).rev===4);
  assert.equal(await b.page.evaluate(()=>GuobaoCampaign.soloRank(GuobaoProfile.campaign()).score),75);
  await b.ui.locator('[data-account]').filter({hasText:'已同步'}).waitFor();
  await b.ui.locator('[data-account]').click();
  assert(await b.ui.locator('.account-form').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await b.ui.locator('[data-logout]').click();
  await b.ui.locator('[data-rename] strong').filter({hasText:'新秀'}).waitFor();
  assert.equal(await b.page.evaluate(()=>localStorage.getItem('guobao_cloud_v1')),null);
  assert.deepEqual(errors,[]);
  console.log('桌面绑定、手机登录、收藏与战绩、自动同步、手机退出通过');
} catch(e) {
  for(const device of [a,b])if(device)console.error(await device.ui.locator('body').innerText({timeout:1000}).catch(()=>''),errors);
  throw e;
} finally {await browser.close();}
