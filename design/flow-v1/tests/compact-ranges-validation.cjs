'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../game/engine.js');
const report={passed:false,probes:0,checks:[]};
function check(name,fn){fn();report.checks.push(name);}
function v(p){const state=E.create({seed:4}).view(p);state.phase='playing';state.board.forEach(t=>{t.owner=p;t.pawns=3;});return state;}
function enemy(state,i,p){state.board[i].owner=1-p;state.board[i].card={cid:'c01',owner:1-p,power:2,instance:'enemy-'+i};}
check('侧步改为相邻正前与下斜前，不能再跨两列；双向15锚点裁边正确',()=>{
  for(const p of [0,1])for(let ti=0;ti<15;ti++){
    const state=v(p),pre=E.previewView(state,p,'c03',ti),r=Math.floor(ti/5),c=ti%5,dc=p?-1:1,expected=[];
    for(const dr of [0,1])if(r+dr<3&&c+dc>=0&&c+dc<5)expected.push((r+dr)*5+c+dc);
    assert.deepEqual(pre.expanded,expected);assert(pre.expanded.every(i=>Math.abs(i%5-c)===1));report.probes++;
  }
});
check('双向接口仅向前方斜上、斜下各一格布线；左右镜像与15个锚点裁边一致',()=>{
  assert.deepEqual(E.cards.c14.Y,[[-1,1],[1,1]]);
  for(const p of [0,1])for(let ti=0;ti<15;ti++){
    const state=v(p),before=JSON.stringify(state),pre=E.previewView(state,p,'c14',ti),r=Math.floor(ti/5),c=ti%5,dc=p?-1:1,expected=[];
    for(const dr of [-1,1])if(r+dr>=0&&r+dr<3&&c+dc>=0&&c+dc<5)expected.push((r+dr)*5+c+dc);
    assert.deepEqual(pre.expanded,expected);assert.equal(JSON.stringify(state),before);
    const actual=E.simulateAction(state,p,{type:'place',hi:0,ti,cid:'c14'});
    assert(actual);for(const i of expected){assert.equal(actual.board[i].owner,p);assert.equal(pre.board[i].owner,p);}
    report.probes++;
  }
});
check('干扰探针只命中正前一格，第二格不减分、不摧毁',()=>{
  for(const p of [0,1]){
    const state=v(p),near=p?6:8,far=p?5:9;enemy(state,near,p);enemy(state,far,p);
    const before=JSON.stringify(state),pre=E.previewView(state,p,'c06',7);
    assert.deepEqual(pre.affected,[near]);assert.equal(pre.board[near].card.power,1);assert.equal(pre.board[far].card.power,2);assert.equal(pre.changed[far],undefined);assert.equal(JSON.stringify(state),before);report.probes++;
  }
});
check('散扰线圈只命中双斜，不伤正前和两列远端；布线夺地与减威力分开',()=>{
  for(const p of [0,1]){
    const state=v(p),front=p?6:8,up=p?1:3,down=p?11:13,far=p?5:9;
    for(const i of [front,up,down,far])enemy(state,i,p);
    const pre=E.previewView(state,p,'c13',7);
    assert.deepEqual(pre.affected,[up,down]);assert.equal(pre.board[up].card.power,1);assert.equal(pre.board[down].card.power,1);
    assert.equal(pre.board[front].card.power,2);assert.equal(pre.board[front].owner,1-p);assert.equal(pre.board[far].card.power,2);
    assert.equal(pre.changed[front],undefined);assert.equal(pre.changed[far],undefined);report.probes++;
  }
});
check('两张干扰牌在所有边界的实际伤害不超出1格/2格，己方牌与屏蔽仍免疫',()=>{
  for(const p of [0,1])for(const cid of ['c06','c13'])for(let ti=0;ti<15;ti++)for(const mode of ['enemy','ally','shield']){
    const state=v(p);state.board.forEach((t,i)=>{if(i!==ti){enemy(state,i,p);if(mode==='ally')t.card.owner=p;if(mode==='shield')t.card.cid='c26';}});
    const pre=E.previewView(state,p,cid,ti),hits=Object.keys(pre.changed);
    assert(hits.length<=(cid==='c06'?1:2));if(mode!=='enemy')assert.equal(hits.length,0);report.probes++;
  }
});
check('干扰注入只打正前1格减2；上下身后不受影响，不布线且消除不夺阵地',()=>{
  for(const p of [0,1])for(let ti=0;ti<15;ti++){
    const state=v(p),r=Math.floor(ti/5),c=ti%5,front=c+(p?-1:1),target=front>=0&&front<5?r*5+front:-1;
    state.board.forEach((t,i)=>{enemy(state,i,p);});state.board[ti].owner=p;
    const before=JSON.stringify(state),pre=E.previewView(state,p,'s02',ti);
    assert.deepEqual(pre.affected,target<0?[]:[target]);assert.deepEqual(pre.expanded,[]);
    for(let i=0;i<15;i++){
      assert.equal(pre.board[i].owner,state.board[i].owner);assert.equal(pre.board[i].pawns,state.board[i].pawns);
      if(i===target)assert.equal(pre.board[i].card,null);else assert.equal(pre.board[i].card.power,2);
    }
    assert.equal(JSON.stringify(state),before);report.probes++;
  }
});
report.passed=true;fs.writeFileSync(path.join(__dirname,'compact-ranges-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
