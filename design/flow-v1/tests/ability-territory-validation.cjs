'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../game/engine.js'),report={passed:false,checks:[],probes:0};
function check(name,fn){fn();report.checks.push(name);}
function publicView(){const v=E.create({fighters:['linjin','linjin'],seed:4}).view(0);v.phase='playing';return v;}
check('双方焚线在所有位置击破均留下中立零级空格，包含脚下阵地已经易主',()=>{
  for(const actor of [0,1])for(const owner of [-1,0,1])for(const pawns of owner===-1?[0]:[1,2,3])for(let ti=0;ti<15;ti++){
    const v=publicView(),tile=v.board[ti];Object.assign(tile,{owner,pawns,card:{cid:'c01',owner:1-actor,power:2,instance:'victim'}});
    const before=JSON.stringify(v),next=E.previewAbility(v,actor,ti);
    assert(next);assert.equal(next.board[ti].card,null);assert.equal(next.board[ti].owner,-1);assert.equal(next.board[ti].pawns,0);
    assert.deepEqual(next.expanded,[]);assert.deepEqual(next.removedInterfaces,owner===-1?[]:[ti]);assert.equal(JSON.stringify(v),before);
    assert.equal(next.board.filter(t=>t.card).length,0);report.probes++;
  }
});
check('实际对局双方都用焚线：双方击破后都留下中立零级格',()=>{
  for(const topRow of [false,true]){
    const m=E.create({fighters:['linjin','linjin'],decks:[E.decks[0].cards,E.decks[0].cards],seed:4});
    assert(m.act(0,{type:'ready'}).ok);assert(m.act(1,{type:'ready'}).ok);
    for(const [cid,original] of [['c01',5],['c01',9],['c06',6],['c01',8]]){
      const v=m.view(m.view(-1).turn),hi=v.hand.indexOf(cid),ti=topRow?original-5:original;
      assert(hi>=0);assert(m.act(v.seat,{type:'place',hi,ti},v.revision).ok);assert(m.finish().ok);
    }
    const targets=topRow?[3,1]:[8,6];
    for(const actor of [0,1]){
      const ti=targets[actor],before=m.view(actor),owner=before.board[ti].owner,pawns=before.board[ti].pawns;
      assert.equal(before.turn,actor);assert.equal(owner,1-actor);
      const preview=E.previewAbility(before,actor,ti),action=m.act(actor,{type:'ability',ti},before.revision);
      assert(action.ok);assert.equal(m.view(-1).board[ti].card,null);assert.equal(m.view(-1).board[ti].owner,-1);
      assert.equal(m.view(-1).board[ti].pawns,0);assert.deepEqual(m.view(-1).board,preview.board);
      assert(m.finish().ok);assert.equal(m.view(-1).board[ti].owner,-1);
      report.probes++;
    }
  }
});
check('有牌格阻止布线；普通干扰消除后留下中立零级格，不补做夺地',()=>{
  for(const actor of [0,1]){
    const v=publicView(),anchor=7,near=actor?6:8,far=actor?5:9;
    Object.assign(v.board[anchor],{owner:actor,pawns:1});
    for(const ti of [near,far])Object.assign(v.board[ti],{owner:1-actor,pawns:2,card:{cid:'c01',owner:1-actor,power:1,instance:'victim-'+ti}});
    const next=E.previewView(v,actor,'c06',anchor);
    assert.equal(next.board[near].card,null);assert.equal(next.board[near].owner,-1);assert.equal(next.board[near].pawns,0);
    assert.equal(next.board[far].card.power,1);assert.equal(next.board[far].owner,1-actor);assert.equal(next.board[far].pawns,2);
    assert.deepEqual(next.expanded,[]);report.probes+=2;
  }
});
check('焚线未击破和被屏蔽的目标也不会更改阵地',()=>{
  for(const actor of [0,1]){
    const v=publicView();Object.assign(v.board[7],{owner:1-actor,pawns:3,card:{cid:'c01',owner:1-actor,power:5,instance:'strong'}});
    const next=E.previewAbility(v,actor,7);assert.equal(next.board[7].card.power,2);assert.equal(next.board[7].owner,1-actor);assert.equal(next.board[7].pawns,3);
    v.board[7].card.cid='c26';assert.equal(E.previewAbility(v,actor,7),null);
  }
});
report.passed=true;fs.writeFileSync(path.join(__dirname,'ability-territory-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
