function lessonState(id){
  var lessons={
    wiring:{title:'布线争入口',prompt:'选一张牌部署到中路接口，让前方第3格接通。',hand:['c01','c09']},
    counter:{title:'低威力拆起势',prompt:'保住上路8威力主力：用双向接口斜上布线，抢走敌人起势的入口。',hand:['c14','c04']},
    recycle:{title:'献祭养核心',prompt:'把前推驱动换装为热插拔，让余烬回收核成长。',hand:['r01','c04']}
  },lesson=lessons[id];if(!lesson)return null;
  var board=makeBoard();board.forEach(function(t){t.owner=-1;t.pawns=0;});
  board[6].owner=0;board[6].pawns=1;
  var windup=[null,null];
  function put(ti,cid,owner,power){board[ti].owner=owner;board[ti].pawns=2;board[ti].card={cid:cid,owner:owner,power:power,instance:'lesson-'+id+'-'+ti};}
  if(id==='counter'){put(1,'c04',0,8);board[2].owner=1;board[2].pawns=1;windup[1]={ti:2,target:1,lockedCard:board[1].card};}
  if(id==='recycle'){put(5,'c33',0,2);put(6,'c01',0,2);board[0].owner=0;board[0].pawns=1;}
  return {board:board,windup:windup,hand:lesson.hand.slice(),title:lesson.title,prompt:lesson.prompt,id:id};
}
function lessonOutcome(state,id){
  if(id==='wiring')return state.board[7].owner===0;
  if(id==='counter')return state.board[2].owner===0&&state.board[1].card&&state.board[1].card.power===8&&!liveWindup(state,1);
  return !!state.board[5].card&&state.board[5].card.cid==='c33'&&state.board[5].card.power===3&&state.board[6].card&&state.board[6].card.cid==='r01';
}
module.exports=[lessonState,lessonOutcome];
