'use strict';
const assert=require('node:assert/strict'),E=require('../game/engine.js'),P=require('../game/presentation.js');
const a=E.create({seed:47}),b=E.create({seed:47});assert.equal(a.view(-1).presentationSeed,b.view(-1).presentationSeed);assert.deepEqual(a.view(0).hand,b.view(0).hand);
const view=a.view(-1);view.board[0].owner=1;view.board[0].card={cid:'c33',owner:0,power:3,instance:'a'};
for(const k of ['hand','hands','decks'])Object.defineProperty(view,k,{get(){throw Error('读到私有区');}});
assert.equal(P.installed(view,E.cards)[0].cores,1);assert.equal(P.installed(view,E.cards)[0].lanes[0],1);assert.equal(P.installed(view,E.cards)[1].lanes[0],0);
const after=JSON.parse(JSON.stringify({board:view.board}));after.board[0].card=null;
assert.equal(P.reactions({before:view,after,placement:{p:1,ti:0}},E.cards)[0],'core-break');
for(const winner of [-1,0,1]){const v={result:{winner},presentationSeed:23};const expected=P.finale(v);assert.deepEqual(expected,P.finale(JSON.parse(JSON.stringify(v))));assert.equal(expected.variant,2);assert.equal(expected.poses.length,2);}
const m=E.create({practice:'recycle',seed:47}),v=m.view(0),r=m.act(0,{type:'place',hi:0,ti:6});assert(r.ok);assert.equal(P.reactions(r.motion,E.cards)[0],'remove');assert.equal(P.installed(r.motion.after,E.cards)[0].cores,1);
console.log(JSON.stringify({passed:true,checks:['表现随机与抽牌分离','表现种子公开且可复现','卡牌owner独立于地盘owner','安装状态不读私牌','核心破坏公开事件','三种结算姿态与公开种子一致','真实献祭安装/拆除']}));
