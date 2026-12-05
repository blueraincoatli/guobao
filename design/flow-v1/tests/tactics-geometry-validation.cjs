/* 只读正式引擎；候选卡仅在内存中，不修改正式数据和存档。 */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const base=path.resolve(__dirname,'..'),formal=path.resolve(base,'../../星冠对决-v4.html');
const html=fs.readFileSync(formal,'utf8'),sourceHash=crypto.createHash('sha256').update(html).digest('hex');
let writes=0;const engine=vm.createContext({console,Math,setTimeout,clearTimeout,Promise,localStorage:{getItem:()=>null,setItem:()=>{writes++;}},document:{getElementById:()=>({})}});
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/renderHome\(\);\s*$/,''),engine);
const view={window:{}};vm.runInNewContext(fs.readFileSync(path.join(base,'data.js'),'utf8'),view);vm.runInNewContext(fs.readFileSync(path.join(base,'tactics-analysis.js'),'utf8'),view);
const cards=view.window.FlowData.cards,proposals=view.window.TacticsAudit.proposals;
const clone=x=>JSON.parse(JSON.stringify(x));
const results={date:'2026-12-05',passed:false,sourceHash,geometryCases:0,checks:[],limits:'几何探针与定点真实结算，不含完整对局或平衡证明'};
function check(ok,name){assert(ok,name);results.checks.push(name);}
function projected(offsets,index,side){const r=Math.floor(index/5),c=index%5;return offsets.map(o=>[r+o[0],c+o[1]*(side===0?1:-1)]).filter(([r,c])=>r>=0&&r<3&&c>=0&&c<5).map(([r,c])=>r*5+c).sort((a,b)=>a-b);}
function board(){return {board:Array.from({length:15},(_,i)=>({r:Math.floor(i/5),c:i%5,owner:-1,pawns:0,card:null})),names:['左','右'],windup:[null,null],log:[]};}
function geometry(card){for(const side of [0,1])for(let index=0;index<15;index++){
  let s=board();s.board[index].owner=side;s.board[index].pawns=3;
  // 目标格均放敌牌，证明占牌本身不会阻挡Y。
  s.board.forEach((t,i)=>{if(i!==index)t.card={cid:'c01',owner:1-side,power:10,bonus:0};});
  let probe={id:'c01',type:'unit',rank:1,power:2,Y:clone(card.Y),R:[]};
  engine.resolvePlacement(s,side,probe,index);
  let actual=s.board.map((t,i)=>t.owner===side&&i!==index?i:-1).filter(i=>i>=0);
  assert.equal(JSON.stringify(actual),JSON.stringify(projected(card.Y,index,side)),card.id+' Y @'+index+' side'+side);results.geometryCases++;
  s=board();s.board.forEach((t,i)=>{if(i!==index)t.card={cid:'c01',owner:1-side,power:10,bonus:0};});
  engine.resolveSkill(s,side,{id:'c01',R:clone(card.R),eff:{type:'debuff',amt:1}},{power:0},s.board[index],side===0?1:-1);
  actual=s.board.map((t,i)=>t.card&&t.card.power===9?i:-1).filter(i=>i>=0);
  assert.equal(JSON.stringify(actual),JSON.stringify(projected(card.R,index,side)),card.id+' R @'+index+' side'+side);results.geometryCases++;
}}
for(const c of cards){const c2=engine.CMAP[c.id];for(const key of ['rank','power','rar','Y','R','eff'])assert.equal(JSON.stringify(c[key]),JSON.stringify(c2[key]),c.id+' '+key);geometry(c);}
check(cards.length===41,'41卡所有规则字段与正式卡表一致');
check(results.geometryCases===2460,'41卡×15锚点×2朝向×Y/R共2460次真实函数几何检查');
for(const p of proposals)geometry(p);
check(results.geometryCases===2820,'6候选增加360次几何检查，中间格不被当作射线路径');
let s=board();s.board[6].owner=0;s.board[6].pawns=1;s.board[7]={...s.board[7],owner:1,pawns:2,card:{cid:'c04',owner:1,power:3,bonus:0}};
engine.resolvePlacement(s,0,{...clone(engine.CMAP.c04),Y:[[0,2]]},6);
check(s.board[8].owner===0&&s.board[7].owner===1&&s.board[7].card.power===3,'横向飞线越过敌占格，只改变两格外接口');
s=board();s.board[6].owner=0;s.board[6].pawns=1;s.board[7]={...s.board[7],owner:1,pawns:3,card:{cid:'c04',owner:1,power:3,bonus:0}};
engine.resolvePlacement(s,0,engine.CMAP.c01,6);
check(s.board[7].owner===0&&s.board[7].pawns===3&&s.board[7].card.owner===1,'抢敌牌脚下接口保留等级和敌牌归属');
check(!engine.canPlaceAt(0,engine.CMAP.c01,s.board[7]),'抢到有敌牌接口不等于新增空部署口');
let cross=proposals.find(p=>p.id==='c05');let gains=[];
for(let row=0;row<3;row++){s=board();const origin=row*5+1;s.board[origin].owner=0;s.board[origin].pawns=3;const target=(row+2)*5+2;if(target<15)s.board[target].card={cid:'c01',owner:0,power:2,bonus:0};engine.resolvePlacement(s,0,{...clone(engine.CMAP.c05),Y:clone(cross.Y),R:clone(cross.R)},origin);gains.push(target<15?s.board[target].card.power-2:0);}
check(JSON.stringify(gains)==='[2,0,0]','跨两行供能候选：上路可强化下路，中/下路完全裁掉作用区');
let branch=proposals.find(p=>p.id==='c18');check(JSON.stringify([0,1,2].map(row=>projected(branch.Y,row*5+1,0).length))==='[2,1,2]','边路跨接候选上/中/下有效布线为2/1/2');
s=board();s.board[6].owner=1;s.board[6].pawns=1;s.board[6].card={cid:'c04',owner:0,power:7,bonus:0};engine.resolvePlacement(s,0,engine.CMAP.r03,6);
check(s.board[6].card.power===10&&s.board[6].owner===1,'现行换装继承威力但不夺回脚下接口');
check(writes===0,'不写正式存档');
check(crypto.createHash('sha256').update(fs.readFileSync(formal,'utf8')).digest('hex')===sourceHash,'正式游戏文件未修改');
results.passed=true;fs.writeFileSync(path.join(base,'tests','tactics-engine-validation.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
