'use strict';
const assert=require('node:assert/strict'),factory=require('../game/profile.js'),C=require('../game/campaign.js');
const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)},P=factory(storage);
P.save({version:1,lineups:[]});P.campaign();P.updateCampaign(c=>C.claim(c,'recovery-win',0,0));const good=P.backup(),expected=JSON.stringify(P.campaign());
for(const raw of ['{broken','null','false','0','','{"version":99}']){
 values.set('guobao_campaign_v1',raw);assert.throws(()=>P.campaign(),/原文已保留/);assert.equal(values.get('guobao_campaign_v1'),raw);
 P.save({version:1,lineups:[]});assert(P.error().includes('成长档案'));const exported=JSON.parse(P.backup());assert.equal(exported.campaignRaw,raw);assert.equal(exported.campaign,null);assert.throws(()=>P.restore(JSON.stringify(exported)),/损坏原文/);assert.equal(values.get('guobao_campaign_v1'),raw);
 P.restore(good);assert.equal(JSON.stringify(P.campaign()),expected);const history=JSON.parse(values.get('guobao_campaign_recovery_v1'));assert.equal(history.at(-1).raw,raw);assert.equal(P.error(),'');
}
const old=values.get('guobao_profile_v1');values.set('guobao_campaign_v1','{quota-case');const locked=factory({...storage,setItem(k,v){if(k==='guobao_campaign_recovery_v1')throw Error('quota');storage.setItem(k,v);}});assert.throws(()=>locked.restore(good));assert.equal(values.get('guobao_campaign_v1'),'{quota-case');assert.equal(values.get('guobao_profile_v1'),old);
console.log(JSON.stringify({passed:true,checks:['六类损坏原文不覆盖','成长错误不被配置保存清除','导出保留损坏原文','拒绝将损坏导出当有效档案','有效备份恢复并归档原文','归档失败拒绝覆盖']}));

values.clear();P.restore(good);
P.updateCampaign(c=>C.purchase(c,Object.values(require('../game/engine.js').cards),'c30'));const branchA=P.backup();
values.clear();P.restore(good);P.updateCampaign(c=>C.purchase(c,Object.values(require('../game/engine.js').cards),'c31'));
const branchB=JSON.stringify(P.campaign());
assert.throws(()=>P.restore(branchA),/消费冲突/);assert.equal(JSON.stringify(P.campaign()),branchB);
P.restore(branchA,null,()=>true);P.restore(branchA);
assert.equal(C.balance(P.campaign()),0);assert(C.owned(P.campaign()).includes('c30'));assert(!C.owned(P.campaign()).includes('c31'));
assert.equal(JSON.parse(values.get('guobao_campaign_recovery_v1')).at(-1).raw,branchB);
values.clear();const draft={fighter:'baici',cards:C.starter,setupDrafts:{}};
values.set('guobao_three_lineup_1',JSON.stringify(draft));P.campaign();
const portable=P.backup();values.clear();P.restore(portable);
assert.deepEqual(JSON.parse(values.get('guobao_three_lineup_1')),draft);
console.log('分支消费、重复恢复与纯 3D 备份验证通过');

values.clear();assert(P.completeLesson('wiring'));assert(!P.completeLesson('unknown'));
const practiceOnly=P.backup();values.clear();P.completeLesson('counter');P.restore(practiceOnly);P.restore(practiceOnly);
assert.deepEqual(P.masteredLessons(),['wiring','counter']);
