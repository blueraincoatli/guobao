'use strict';
// 只用共用引擎做末手预演。题面为人工摆局，不写入游戏或玩家档案。
const E = require('../flow-v1/game/engine.js');
const assert = require('node:assert/strict');
function puzzle(name, target, level, pieces, choices) {
  const v = E.create({seed:1}).view(0);
  v.phase = 'playing';
  for (const t of v.board) Object.assign(t,{owner:-1,pawns:0,card:null});
  Object.assign(v.board[target],{owner:0,pawns:level});
  for (const [ti,owner,cid] of pieces) {
    const {rank,power,eff} = E.cards[cid];
    Object.assign(v.board[ti],{owner,pawns:rank,card:{cid,owner,power,instance:'piece-'+ti,bonus:eff?.type==='lane'?eff.amt:0}});
  }
  v.hand = Object.keys(choices);
  for (const [id,expected] of Object.entries(choices)) {
    const preview = E.previewView(v,0,id,target);
    assert(preview);
    const score = [0,1].map(p => preview.lanes.reduce((n,l) => n+(l[p]>l[1-p]?l[p]:0),0));
    assert.deepEqual(score,expected);
    console.log(name,E.cards[id].name,preview.lanes,score);
  }
}
puzzle('一路压线',1,2,[[0,0,'c07'],[4,1,'c08'],[9,1,'c08'],[14,1,'c07']],{c08:[9,9],c10:[10,9]});
puzzle('放弃上路',6,2,[[2,0,'c08'],[4,1,'c16'],[9,1,'c16']],{c08:[0,12],c27:[7,6]});
puzzle('让出中路',6,3,[[2,0,'c26'],[4,1,'c01'],[7,1,'c04'],[9,1,'c08'],[10,0,'c07'],[12,1,'c07']],{c22:[3,8],c28:[7,6]});
