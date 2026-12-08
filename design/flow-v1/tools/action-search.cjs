/* 注入共用引擎；搜索只接受公开局面和显式传入的己方手牌。 */
function searchActions(state,p,hand){
  var actions=[];
  movesForState(state,p,hand).forEach(function(m){
    actions.push({type:'place',hi:m.hi,cid:m.cid,ti:m.ti});
    if(m.cid==='c04'||m.cid==='c08')['up','down'].forEach(function(w){
      var row=Math.floor(m.ti/5)+(w==='up'?-1:1),col=m.ti%5+(p===0?1:-1);
      if(row>=0&&row<3&&col>=0&&col<5)actions.push({type:'place',hi:m.hi,cid:m.cid,ti:m.ti,wire:w});
    });
  });
  abilityOptions(state,p).forEach(function(ti){actions.push({type:'ability',ti:ti});});
  reconnectOptions(state,p,hand).forEach(function(ti){actions.push({type:'reconnect',ti:ti});});
  optionsFor(state,p,hand,state.windupSpent).forEach(function(o){actions.push({type:'windup',ti:o.ti,target:o.target});});
  return actions;
}
function simulateAction(source,p,action){
  var state=clonePublicState(source);
  if(action.type==='place'){
    resolvePlacement(state,p,flylineCard(CMAP[action.cid],action.wire),action.ti);
    if(action.wire&&state.board[action.ti].card)state.board[action.ti].card.wire=action.wire;
  }else if(action.type==='ability'){
    applyAbility(state,p,action.ti);state.abilitySpent[p]=true;
  }else if(action.type==='reconnect'){
    applyReconnect(state,p,action.ti);
  }else if(action.type==='windup'){
    state.windup[p]={ti:action.ti,target:action.target,lockedCard:state.board[action.target].card};state.windupSpent[p]=true;
  }else{consumeWindup(state,p,null,-1);flushDestructionGrowth(state);}
  if(action.type!=='reconnect')releaseReconnect(state,p);
  state.lanes=laneScores(state.board);return state;
}
function actionValue(p,state,hand){
  var value=aiStateValue(p,state,hand);
  if(liveWindup(state,p)&&optionsFor(state,p,hand,[false,false]).some(function(o){return o.ti===state.windup[p].ti;}))value+=aiThreatValue(state,state.windup[p].target)*0.45;
  /* 未用绝技保留少量机会价值；没有合法目标时不强留。 */
  if(!state.abilitySpent[p])value+=0.8;
  if(!state.abilitySpent[1-p])value-=0.8;
  return value;
}
function analyzeAction(publicState,p,ownHand,opts){
  opts=opts||{};
  var state=clonePublicState(publicState),hand=ownHand.slice(),stats={roots:0,replies:0,simulations:0,depth:opts.depth===1?1:3,capped:false};
  var cap=6000;
  function simulate(s,side,a){stats.simulations++;return simulateAction(s,side,a);}
  function rest(h,a){return a.type==='place'?h.filter(function(_,i){return i!==a.hi;}):h.slice();}
  function rank(s,side,h){var ranked=[];searchActions(s,side,h).some(function(a){if(stats.simulations>=cap){stats.capped=true;return true;}var next=simulate(s,side,a),remaining=rest(h,a);ranked.push({action:a,state:next,hand:remaining,value:actionValue(side,next,remaining)});return false;});return ranked.sort(function(a,b){return b.value-a.value;});}
  var roots=rank(state,p,hand),best=null;
  /* 公开反制是可能性，不读取对方持牌或未知补抽。 */
  roots.slice(0,8).forEach(function(root){
    if(stats.simulations>=cap){stats.capped=true;return;}stats.roots++;
    var score=root.value,plan=null;
    if(opts.depth!==1){
      var replies=rank(root.state,1-p,CARDS.map(function(c){return c.id;}));
      var risks=replies.slice().sort(function(a,b){return actionValue(p,a.state,root.hand)-actionValue(p,b.state,root.hand);});
      var selected=[],seen={};
      replies.slice(0,2).concat(risks.slice(0,2)).forEach(function(r){var key=JSON.stringify(r.action);if(!seen[key]){seen[key]=true;selected.push(r);}});
      if(!selected.length)selected=[{action:{type:'pass'},state:simulate(root.state,1-p,{type:'pass'})}];
      var values=[];
      selected.forEach(function(reply){
        stats.replies++;var follow=rank(reply.state,p,root.hand)[0];
        var value=follow?follow.value:actionValue(p,simulate(reply.state,p,{type:'pass'}),root.hand);
        values.push(value);if(!plan||value<plan.value)plan={reply:reply.action,follow:follow&&follow.action,value:value};
      });
      score=root.value*0.35+values.reduce(function(a,b){return a+b;},0)/values.length*0.45+Math.min.apply(null,values)*0.2;
    }
    if(!best||score>best.score)best={action:root.action,score:score,immediate:root.value,plan:plan};
  });
  return Object.assign(best||{action:{type:'pass'},score:actionValue(p,state,hand)}, {stats:stats});
}
module.exports=[searchActions,simulateAction,actionValue,analyzeAction];
