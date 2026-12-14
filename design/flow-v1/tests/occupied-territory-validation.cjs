'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../game/engine.js');
const report={passed:false,checks:[],probes:0};
function check(name,fn){fn();report.checks.push(name);}
function view(p){const v=E.create({seed:4,fighters:['linjin','linjin']}).view(p);v.phase='playing';v.board.forEach(t=>{t.owner=p;t.pawns=3;t.card=null;});return v;}
function put(v,i,p,cid='c01',power=5){Object.assign(v.board[i],{owner:p,pawns:2,card:{cid,owner:p,power,instance:'fixture-'+i}});}
function range(ti,offsets,p){return offsets.map(([dr,dc])=>[Math.floor(ti/5)+dr,ti%5+dc*(p?-1:1)]).filter(([r,c])=>r>=0&&r<3&&c>=0&&c<5).map(([r,c])=>r*5+c);}
check('所有布线牌/双方/15锚点：敌我有牌格均不改归属或等级，实际布线预演不包含被挡格',()=>{
  for(const c of Object.values(E.cards).filter(c=>c.Y.length))for(const p of [0,1])for(let ti=0;ti<15;ti++)for(const side of [p,1-p]){
    const v=view(p),targets=range(ti,c.Y,p);for(const i of targets)put(v,i,side,'c26',9);
    if(c.type==='replace')put(v,ti,p);
    const before=JSON.stringify(v),next=E.previewView(v,p,c.id,ti);assert(next);
    for(const i of targets){assert.equal(next.board[i].owner,side,`${c.id} @${ti}/${p}/${i}`);assert.equal(next.board[i].pawns,2);assert(!next.expanded.includes(i));}
    assert.equal(JSON.stringify(v),before);report.probes++;
  }
});
check('空格仍可争夺与升级；普通干扰本次击破不补做夺地，之后一次布线才可夺取',()=>{
  for(const p of [0,1]){
    const v=view(p),target=p?6:8,source=target-5;put(v,target,1-p,'c01',1);
    const killed=E.previewView(v,p,'c06',7);assert.equal(killed.board[target].card,null);assert.equal(killed.board[target].owner,-1);assert.equal(killed.board[target].pawns,0);assert(!killed.expanded.includes(target));
    const later={...v,board:killed.board};later.board[source].owner=p;later.board[source].pawns=1;
    const claimed=E.previewView(later,p,'c09',source);assert.equal(claimed.board[target].owner,p);assert.equal(claimed.board[target].pawns,1);assert(claimed.expanded.includes(target));
    for(const [owner,pawns,expected] of [[-1,0,1],[p,1,2],[1-p,3,3]]){const empty=view(p);Object.assign(empty.board[target],{owner,pawns});const pre=E.previewView(empty,p,'c01',7);assert.equal(pre.board[target].owner,p);assert.equal(pre.board[target].pawns,expected);}
  }
});
check('已有己方牌指向敌牌格，敌牌被协议/焚线消除后，旧布线不会自动重新执行',()=>{
  for(const p of [0,1]){
    const v=view(p),target=p?6:8;put(v,7,p);put(v,target,1-p,'c01',2);
    const spell=E.previewView(v,p,'s02',7);assert.equal(spell.board[target].card,null);assert.equal(spell.board[target].owner,-1);assert.deepEqual(spell.expanded,[]);
    const ability=E.previewAbility(v,p,target);assert.equal(ability.board[target].card,null);assert.equal(ability.board[target].owner,-1);
  }
});
check('击破后双方都不能直接回填，己方误伤与主动拆解保留接口',()=>{
  for(const p of [0,1]){
    const v=view(p);put(v,2,p,'c01',1);put(v,12,1-p,'c01',1);
    const next=E.previewView(v,p,'u01',7);
    assert.equal(next.board[2].card,null);assert.equal(next.board[2].owner,p);assert.equal(next.board[2].pawns,2);
    assert.equal(next.board[12].card,null);assert.equal(next.board[12].owner,-1);assert.equal(next.board[12].pawns,0);
    for(const seat of [0,1])assert.equal(E.legal(next,seat,'c01',12),false);
    const target=p?1:3;put(v,target,p,'c01',3);
    const devoured=E.previewView(v,p,'c27',7);assert.equal(devoured.board[target].card,null);assert.equal(devoured.board[target].owner,p);assert.equal(devoured.board[target].pawns,2);
  }
});
check('四组镜像保留费用、威力、稀有度和技能，只翻转行坐标',()=>{
  for(const [upper,lower] of [['c02','c34'],['c07','c35'],['c26','c36'],['c12','c37']]){
    const a=E.cards[upper],b=E.cards[lower];
    for(const key of ['type','rank','power','rar','eff'])assert.deepEqual(a[key],b[key]);
    for(const key of ['Y','R'])assert.deepEqual(b[key],a[key].map(([dr,dc])=>[dr===0?0:-dr,dc]));
  }
});
check('X形只命中四个对角，跨路中继在两条边路有效，中路没有目标',()=>{
  for(const p of [0,1]){
    const v=view(p),diagonals=[1,3,11,13];
    const cross=E.previewView(v,p,'c38',7);assert.deepEqual(cross.expanded.sort((a,b)=>a-b),diagonals);
    put(v,1,p,'c01',2);put(v,3,1-p,'c01',2);
    const mixed=E.previewView(v,p,'c38',7);assert.equal(mixed.board[1].card.power,3);assert.equal(mixed.board[3].card.power,2);assert(!mixed.expanded.includes(1));
    for(const [source,targets] of [[2,[p?11:13]],[7,[]],[12,[p?1:3]]]){
      const jump=E.previewView(view(p),p,'c39',source);assert.deepEqual(jump.expanded,targets);assert.deepEqual(jump.affected,targets);
    }
  }
});
check('断供不能改变有牌格接口，仍可削减敌方空接口',()=>{
  for(const p of [0,1])for(const cid of ['c24','c30','s03']){
    const v=view(p);for(const i of range(7,E.cards[cid].R,p))put(v,i,1-p,'c01',5);
    const blocked=E.previewView(v,p,cid,7);for(const i of range(7,E.cards[cid].R,p)){assert.equal(blocked.board[i].owner,1-p);assert.equal(blocked.board[i].pawns,2);}
    const empty=view(p),i=range(7,E.cards.s03.R,p)[0];Object.assign(empty.board[i],{owner:1-p,pawns:1});const next=E.previewView(empty,p,'s03',7);assert.equal(next.board[i].owner,-1);assert.equal(next.board[i].pawns,0);
  }
});
check('旧标记不再击破或夺取有牌格，预演与AI一致',()=>{
  for(const p of [0,1]){
    const v=view(p),anchor=p?8:6,target=7;put(v,target,1-p,'c01',5);v.windup=[];v.windup[p]={ti:anchor,target,active:true};
    const pre=E.previewView(v,p,'c01',anchor),sim=E.simulateAction(v,p,{type:'place',cid:'c01',hi:0,ti:anchor});
    assert.equal(pre.board[target].card.power,5);assert.equal(pre.board[target].owner,1-p);assert(!pre.expanded.includes(target));assert.equal(sim.board[target].owner,1-p);
  }
});
report.passed=true;fs.writeFileSync(path.join(__dirname,'occupied-territory-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
