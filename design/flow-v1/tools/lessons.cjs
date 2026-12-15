/* 训练场与正式对局共用部署、预演和胜路计分，只有初始局面和终局条件不同。 */
function trainingCatalog(){
  return [
    {id:'wiring',kind:'basic',title:'布线争入口',prompt:'让中路第 3 格成为己方接口。',hand:['c01','c09'],at:6,level:1},
    {id:'counter',kind:'basic',title:'斜线夺接口',prompt:'从中路布线，夺取上路第 3 格的敌方接口。',hand:['c14','c04'],at:6,level:1,pieces:[[1,0,'c04',8]],enemy:2},
    {id:'recycle',kind:'basic',title:'献祭养核心',prompt:'把前推驱动换装为热插拔，让余烬回收核的威力从 2 升到 4。',hand:['r01','c04'],at:0,level:1,pieces:[[5,0,'c33'],[6,0,'c01']]},
    {id:'margin',kind:'puzzle',title:'一路压线',prompt:'只剩上路能出牌。最后一手，赢下整局。',hand:['c08','c10'],at:1,level:2,
      pieces:[[0,0,'c07'],[4,1,'c08'],[9,1,'c08'],[14,1,'c07']],
      explain:'上路只需超过 5 点。胜路增压让上路先以 6 点取胜，再拿 4 点奖励。重拳伺服只能打平全局。'},
    {id:'salvage',kind:'puzzle',title:'放弃上路',prompt:'两路都落后。只出一张牌，逆转总分。',hand:['c27','c08'],at:6,level:2,
      pieces:[[2,0,'c08'],[4,1,'c16'],[9,1,'c16']],
      explain:'上路的 5 点本来无法计分。拆解回收臂把它转给中路，中路以 7 比 6 取胜。'},
    {id:'surge',kind:'puzzle',title:'让出中路',prompt:'中路落后 8 点。最后一手，守住两条边路。',hand:['c22','c28'],at:6,level:3,
      pieces:[[2,0,'c26'],[4,1,'c01'],[7,1,'c04'],[9,1,'c08'],[10,0,'c07'],[12,1,'c07']],
      explain:'爆闪线圈同时打到三路。上路屏蔽装甲无损，下路从平手变为 4 比 2。让对手拿中路的 6 分就够了。'},
    {id:'outpost',kind:'map',title:'交错哨站',prompt:'双方各有一个边路前哨。抢中路，或从前哨深入对方后场。',sockets:[[0,5,12],[14,9,2]],opponent:'抢线',fighter:'youzhun',deck:0},
    {id:'divide',kind:'map',title:'南北对峙',prompt:'从下路向上展开。中路空无一人，先抢接口再守边线。',sockets:[[10,11,12],[4,3,2]],opponent:'增幅',fighter:'baici',deck:1},
    {id:'reactor',kind:'map',title:'双核电站',prompt:'双方中路各有三级接口。提防屏蔽装甲配合过载。',sockets:[[0,6,10],[4,8,14]],boost:[6,8],opponent:'屏蔽与胜路',fighter:'lishan',
      deck:['c01','c03','c14','c09','c09','c04','c04','c31','c31','c10','c10','c26','c36','c28','u01']}
  ];
}
function trainingBoard(item){
  var board=makeBoard();
  board.forEach(function(t){t.owner=-1;t.pawns=0;});
  function socket(i,owner,level){board[i].owner=owner;board[i].pawns=level;}
  if(item.kind==='map'){
    item.sockets.forEach(function(points,owner){
      points.forEach(function(i){socket(i,owner,(item.boost||[]).includes(i)?3:1);});
    });
  }else{
    socket(item.at,0,item.level);
    if(item.enemy!==undefined)socket(item.enemy,1,1);
    (item.pieces||[]).forEach(function(piece){
      var i=piece[0],owner=piece[1],card=CMAP[piece[2]];
      socket(i,owner,card.rank);
      board[i].card={cid:card.id,owner:owner,power:piece[3]||card.power,instance:'lesson-'+item.id+'-'+i};
    });
  }
  return board;
}
function lessonOutcome(state,id){
  if(state.result)return state.result.winner===0;
  if(id==='wiring')return state.board[7].owner===0;
  if(id==='counter')return state.board[2].owner===0&&state.board[1].card&&state.board[1].card.power===8;
  return !!state.board[5].card&&state.board[5].card.cid==='c33'&&state.board[5].card.power===4&&state.board[6].card&&state.board[6].card.cid==='r01';
}
module.exports=[trainingCatalog,trainingBoard,lessonOutcome];
