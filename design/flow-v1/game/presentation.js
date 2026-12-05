/* 只解释公开board/motion。不得接收手牌、牌库或调用规则随机流。 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GuobaoPresentation=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  function core(card,cards){var e=card&&cards[card.cid]&&cards[card.cid].eff;return !!e&&(e.type==='grow'||e.type==='deathGrow');}
  function installed(view,cards){
    var sides=[{lanes:[0,0,0],cores:0},{lanes:[0,0,0],cores:0}];
    view.board.forEach(function(t){var c=t.card;if(c&&(c.owner===0||c.owner===1)){sides[c.owner].lanes[t.r]++;if(core(c,cards))sides[c.owner].cores++;}});return sides;
  }
  function reactions(motion,cards){
    var result=['',''],priority={'':0,strike:1,install:2,buff:3,hit:4,remove:5,'core-break':6};
    function mark(p,event){if(priority[event]>priority[result[p]])result[p]=event;}
    if(!motion||!motion.before||!motion.after||!motion.placement)return result;
    mark(motion.placement.p,'strike');
    motion.before.board.forEach(function(t,i){var before=t.card,after=motion.after.board[i].card;
      var same=before&&after&&(before.instance&&after.instance?before.instance===after.instance:before.cid===after.cid&&before.owner===after.owner);
      if(before&&!same)mark(before.owner,core(before,cards)?'core-break':'remove');
      if(after&&!same)mark(after.owner,'install');
      if(same&&after.power<before.power)mark(before.owner,'hit');
      if(same&&after.power>before.power)mark(after.owner,'buff');
    });return result;
  }
  function finale(view){var winner=view.result?view.result.winner:-1;return {variant:((view.presentationSeed||0)>>>0)%3,winner:winner,poses:winner<0?['draw','draw']:winner===0?['win','lose']:['lose','win']};}
  return {installed:installed,reactions:reactions,finale:finale};
});
