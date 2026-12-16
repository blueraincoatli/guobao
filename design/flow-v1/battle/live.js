/* 真实对局控制器。渲染器只接收一个座位视图；三端由服务端裁决。 */
(function(){
  'use strict';
  var params=new URLSearchParams(location.search);if(params.get('demo')==='1')return;
  var api=window.BattlePreview,engine=window.GuobaoEngine,game=document.getElementById('game');
  var match=null,client=null,config=null,current=null,localSeat=0,concealed=true,pending=false,swap=[],epoch=0,timer=0,finishedId='',motionKey='',statusText='';
  var isRoom=!!params.get('room'),viewer=params.get('role')==='viewer',role=viewer||params.get('role')==='host'?'host':'player',embedded=window.parent!==window&&params.get('embedded')==='1';
  document.body.classList.add('is-live');
  document.body.classList.toggle('is-embedded',embedded);
  if(!embedded){
    var fullButton=document.getElementById('direct-fullscreen');
    GuobaoDisplay.bindButton(fullButton);
  }
  // 刷新或扫码直达牌局时，第一下点牌也是一次有效的全屏手势。
  document.addEventListener('click',function(event){
    if(event.isTrusted&&!event.target.closest('a,#direct-fullscreen'))GuobaoDisplay.enterPhone();
  },{capture:true,once:true});
  if(isRoom)document.body.classList.add(role==='host'?'is-projector':'is-controller');
  var footer=document.querySelector('.page-footer'),cover=document.createElement('div'),result=document.createElement('section');
  cover.className='live-cover';cover.hidden=true;document.querySelector('.hand-dock').appendChild(cover);
  result.className='live-result';result.hidden=true;game.appendChild(result);
  var skillRail=document.createElement('section');skillRail.className='fighter-skills';skillRail.hidden=true;skillRail.setAttribute('aria-label','角色技能');
  skillRail.innerHTML='<div class="fighter-skills-owner"></div><div class="fighter-skills-buttons"></div>';document.querySelector('.arena').appendChild(skillRail);
  var skillButtons=skillRail.querySelector('.fighter-skills-buttons');
  var abilityButton=document.createElement('button');abilityButton.type='button';abilityButton.id='ability-toggle';abilityButton.className='fighter-skill ability-button';skillButtons.appendChild(abilityButton);
  abilityButton.onclick=function(){api.toggleAbility();};
  var reconnectButton=document.createElement('button');reconnectButton.type='button';reconnectButton.id='reconnect-toggle';reconnectButton.className='fighter-skill reconnect-button';skillButtons.appendChild(reconnectButton);
  reconnectButton.onclick=function(){api.toggleReconnect();};
  var skillIcons={
    linjin:'<path d="M16 3c2 7-4 8-1 13 2-1 4-4 4-6 6 6 7 10 4 14-4 6-14 5-16-1-2-5 2-9 5-12-1 5 0 7 2 8-2-6 5-8 2-16Z"/>',
    baici:'<path d="M11 4h10v7h7v10h-7v7H11v-7H4V11h7Z"/><path d="M16 9v14M9 16h14"/>',
    youzhun:'<path d="m5 24 8-8-6-6 19-5-5 19-5-6-8 8Z"/><path d="m4 15 4-4M17 28l4-4"/>',
    lishan:'<path d="M5 5h8v8H5ZM19 19h8v8h-8ZM19 5h8v8h-8ZM5 19h8v8H5Z"/><path d="m12 22 8-12M10 16h12"/>',
    reconnect:'<path d="M10 3v7M22 3v7M7 10h18v8l-5 5v5h-8v-5l-5-5Z"/><path d="M12 15h8M16 11v8M3 22h4M25 22h4"/>'
  };
  function skillContent(button,icon,kind,name,count,state){
    button.innerHTML='<span class="fighter-skill-top"><svg viewBox="0 0 32 32" aria-hidden="true">'+icon+'</svg><span class="fighter-skill-kind">'+kind+'</span><span class="fighter-skill-count">'+count+'</span></span><strong class="fighter-skill-name">'+esc(name)+'</strong><span class="fighter-skill-state">'+esc(state)+'</span>';
    button.setAttribute('aria-label',kind+' · '+name+' · '+count+' · '+state);
  }
  function skillState(used,available,selected){
    if(used)return '本局已用尽';
    if(current.paused)return '等待重连';
    if(current.phase==='ended')return '对局结束';
    if(current.phase==='swap'||current.phase==='lobby')return '出阵后可用';
    if(current.phase==='animating'||pending)return '行动结算中';
    if(concealed)return '查看手牌后可用';
    if(!control())return '等待己方回合';
    return selected?'选目标 · 再点取消':available?'点击选择目标':'';
  }
  function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function control(){return !!current&&!pending&&!concealed&&!current.paused&&(current.seat===0||current.seat===1)&&((current.phase==='swap'&&!current.swapDone[current.seat])||(current.phase==='playing'&&current.turn===current.seat));}
  function showHand(){return !!current&&!concealed&&current.seat>=0&&current.phase!=='animating'&&!current.paused;}
  function notify(message){statusText=message||'';paintControls();}
  function clearWork(){if(window.CharacterFeedback)window.CharacterFeedback.clear();epoch++;clearTimeout(timer);timer=0;clearAI();pending=false;swap=[];document.querySelectorAll('.live-ability-active').forEach(function(node){node.classList.remove('live-ability-active');});if(window.BattleEffects)window.BattleEffects.clear();}
  function isLocalAI(){return !isRoom&&config&&config.mode==='ai';}
  var controller={control:control,showHand:showHand,controls:paintControls,reconnect:function(ti){return perform({type:'reconnect',ti:ti});},ability:function(ti){return perform({type:'ability',ti:ti});},commit:function(hi,ti,wire){return perform({type:'place',hi:hi,ti:ti,wire:wire||''});},reset:restart,toggleSwap:function(hi){
    if(!control()||current.phase!=='swap'||hi<0||hi>=current.hand.length)return;
    var i=swap.indexOf(hi);if(i>=0)swap.splice(i,1);else swap.push(hi);paintControls();
  }};
  function paintControls(){
    if(!current){footer.innerHTML='<span class="live-turn" role="status">'+esc(statusText||'正在连接')+'</span>';return;}
    var p=current.seat,phase=current.phase,names=current.names||['玩家一','玩家二'],text=statusText||current.notice||'',picking=api.getState().abilityPicking,reconnecting=api.getState().reconnectPicking;
    if(current.trainingMap&&!text&&phase==='playing'&&control())text=current.trainingMap.title+' · 你的回合';
    if(current.lesson&&!text)text=current.lesson.title+' · '+current.lesson.prompt;
    if(picking)text=engine.abilities[current.fighters[p]].text+' 点目标预演，再点确认。';
    if(reconnecting)text='应急接入：占一回合，恢复'+engine.reconnectLevel+'级接口，保护至你下次行动结束。点空格预演，再点确认。';
    if(!text&&phase==='playing'&&control()&&engine.reconnectOptions(current,p).length)text='已无部署落点，可使用应急接入。';
    if(!text){
      if(current.paused)text='连接已断开，等待重连';
      else if(phase==='lobby'&&current.online&&current.players[p]&&current.players[p].configured)text='装配就绪，等待对手';
      else if(phase==='lobby')text=role==='host'?'等待两位玩家准备':'请先完成装配';
      else if(phase==='animating')text='结算中';
      else if(phase==='ended')text='对局结束';
      else if(phase==='swap')text=concealed?'交接设备':p>=0&&!current.swapDone[p]?'选择要置换的牌，或直接出阵':'等待对方出阵';
      else text=names[current.turn]+'行动';
    }
    var buttons='';
    if(phase==='swap'&&control())buttons='<button type="button" data-live-action="swap" '+(!swap.length?'disabled':'')+'>置换'+(swap.length||'')+'张</button><button type="button" data-live-action="ready">确认出阵</button>';
    if(phase==='playing'&&control()&&!current.lesson)buttons=(picking||reconnecting?'<button type="button" data-live-action="cancel-ability">取消'+(reconnecting?'接入':'绝技')+'</button>':'')+'<button type="button" data-live-action="pass">轮空</button>';
    if(phase==='lobby'&&role==='host'&&!viewer&&current.canStart)buttons='<button type="button" data-live-action="start">开始对局</button>';
    footer.innerHTML='<span class="live-turn" role="status">'+esc(text)+'</span><span class="live-counts">'+(p>=0?'牌库 '+current.deckCounts[p]+' · 手牌 '+current.handCounts[p]:'')+'</span><div class="live-actions">'+buttons+'</div>';
    footer.querySelectorAll('[data-live-action]').forEach(function(button){button.onclick=function(){var action=button.dataset.liveAction;if(action==='cancel-ability'){api.clearSelection();return;}if(action==='start'){client.send({type:'start'});return;}if(action==='pass')return openPass();perform(action==='swap'?{type:'swap',indices:swap.slice()}:{type:action});};});
    var skillSeat=p>=0?p:current.turn,fighter=(current.fighters||[])[skillSeat],ability=engine.abilities[fighter],spent=(current.abilitySpent||[])[skillSeat];
    skillRail.hidden=!!current.lesson||!ability||role==='host'&&isRoom;skillRail.dataset.side=String(skillSeat);skillRail.querySelector('.fighter-skills-owner').textContent=names[skillSeat]+' / 技能';skillRail.setAttribute('aria-label',names[skillSeat]+'的角色技能');
    var abilityAvailable=control()&&engine.abilityOptions(current,p).length>0;
    abilityButton.disabled=!abilityAvailable;abilityButton.dataset.spent=String(!!spent);abilityButton.setAttribute('aria-pressed',String(!!picking));
    skillContent(abilityButton,skillIcons[fighter]||skillIcons.linjin,'绝技',ability?ability.name:'绝技',(spent?0:1)+'/1',skillState(spent,abilityAvailable,picking)||'暂无合法目标');
    abilityButton.title=ability?ability.text+' 每局一次，占用一回合，不抽牌。':'';
    var reconnectSeat=p>=0?p:current.turn,reconnects=engine.reconnectLimit-(current.reconnectSpent||[0,0])[reconnectSeat];
    var reconnectAvailable=control()&&engine.reconnectOptions(current,p).length>0;
    reconnectButton.disabled=!reconnectAvailable;reconnectButton.dataset.spent=String(reconnects<=0);reconnectButton.setAttribute('aria-pressed',String(!!reconnecting));
    skillContent(reconnectButton,skillIcons.reconnect,'接入','应急接入',reconnects+'/'+engine.reconnectLimit,skillState(reconnects<=0,reconnectAvailable,reconnecting)||'无落点时可用');
    reconnectButton.title='没有合法部署或换装落点，且仍有己方在场牌与配件/禁装手牌时可用；空接口等级不足也可用。占一回合，不抽牌，可在中立或敌方未受保护的空格建立己方'+engine.reconnectLevel+'级接口，保护至你下次行动结束。';
    document.querySelectorAll('#hand .hand-card').forEach(function(card,i){card.classList.toggle('is-swap-mark',swap.indexOf(i)>=0);card.disabled=!control()&&phase==='swap';});
    document.getElementById('side-toggle').disabled=true;
    document.getElementById('reset').hidden=isRoom;
    document.getElementById('reset').textContent='重开';
    cover.hidden=!(concealed&&!isRoom&&!isLocalAI()&&phase!=='ended');
    if(!cover.hidden){cover.innerHTML='<button type="button" class="live-reveal">'+esc(names[localSeat])+' · 查看手牌</button>';cover.querySelector('button').onclick=function(){concealed=false;statusText='';pushLocal();};}
    document.querySelector('.hand-dock').classList.toggle('live-hidden-hand',!showHand());
  }
  function display(view,motion){
    if(!view||!view.board)return;
    if(isRoom&&view.phase!=='lobby'&&view.rulesVersion!==engine.version){view=Object.assign({},view,{paused:true,hand:[],notice:'客厅服务版本已过期，请关闭启动窗口后重新启动，再建新房。'});motion=null;}
    if(view.board.length!==15)view=Object.assign({},view,{board:Array.from({length:15},function(_,i){var c=i%5;return {r:Math.floor(i/5),c:c,owner:c===0?0:c===4?1:-1,pawns:c===0||c===4?1:0,card:null};})});
    var changed=!current||current.id!==view.id||current.revision!==view.revision;
    if(changed){pending=false;swap=[];statusText='';if(window.BattleInspection)window.BattleInspection.close();}
    current=view;
    if(isRoom&&embedded)window.parent.postMessage({type:'guobao-room-phase',phase:view.phase},'*');
    if(isRoom)concealed=false;
    api.setLiveView(view,controller);paintControls();if(window.CharacterFeedback)window.CharacterFeedback.sync(view,motion);
    var key=view.id+':'+view.revision;
    if(motion&&motionKey!==key){motionKey=key;window.GuobaoSound.motion(motion);if(window.BattleEffects)window.BattleEffects.playMotion(motion);var landed=document.querySelector('[data-ti="'+motion.placement.ti+'"]'),landEpoch=epoch;landed.classList.add('live-landed');landed.dataset.landToken=key;setTimeout(function(){if(epoch===landEpoch&&landed.dataset.landToken===key){landed.classList.remove('live-landed');delete landed.dataset.landToken;}},450);}
    if(motion&&motion.placement.ability){var actor=motion.placement.p,figure=document.getElementById(actor===0?'fighter-left':'fighter-right'),abilityEpoch=epoch;figure.classList.add('live-ability-active');footer.querySelector('.live-turn').textContent=(view.names||[])[actor]+' · '+engine.abilities[motion.placement.ability].name;setTimeout(function(){if(epoch===abilityEpoch)figure.classList.remove('live-ability-active');},1250);}
    if(view.phase==='ended'&&view.lesson)showLessonResult(view);
    else if(view.phase==='ended'){if(window.CharacterFeedback)window.CharacterFeedback.finish(view,function(){showResult(view);});else showResult(view);}
    else result.hidden=true;
  }
  function pushLocal(motion){
    if(!match)return;
    var pub=match.view(-1),seat=isLocalAI()?0:pub.phase==='swap'?(!pub.swapDone[0]?0:1):pub.turn;
    if(seat!==localSeat&&!isLocalAI())concealed=true;
    localSeat=seat;
    var view=match.view(concealed?-1:seat);view.seat=seat;
    display(view,motion);
    queueLocal();
  }
  function openPass(){
    var snapshot=current;
    window.openRegroup(snapshot,function(action){
      if(current && current.id===snapshot.id && current.revision===snapshot.revision)perform(action);
    });
  }
  function perform(action){
    if(!control())return false;
    statusText='';
    if(isRoom){pending=true;paintControls();client.send({type:'action',action:action,revision:current.revision,matchId:current.id,actionId:'a-'+Date.now()+'-'+Math.random().toString(36).slice(2)});return true;}
    var response=match.act(localSeat,action,current.revision);
    if(!response.ok){notify(response.error);return false;}
    swap=[];pushLocal(response.motion);return true;
  }
  var center=document.querySelector('.battle-center'),callout=document.createElement('div');
  callout.className='ai-call';callout.setAttribute('role','status');callout.hidden=true;center.appendChild(callout);
  function clearAI(){
    callout.hidden=true;callout.replaceChildren();
    center.classList.remove('ai-showing');
    center.querySelectorAll('.ai-target').forEach(function(tile){tile.classList.remove('ai-target');});
    center.querySelectorAll('[data-ai-mark]').forEach(function(tile){delete tile.dataset.aiMark;});
    center.querySelector('.ai-card')?.remove();
  }
  function showAI(action,commit){
    var reduced=config.reducedMotion||params.get('motion')==='reduce'||matchMedia('(prefers-reduced-motion:reduce)').matches;
    var ti=action.ti,target=center.querySelector('[data-ti="'+ti+'"]'),fighter=current.fighters[1];
    var title=action.type==='regroup'?'战术重组':'轮空',detail='',icon='',floating;
    if(target){
      target.classList.add('ai-target');
      detail=['上','中','下'][Math.floor(ti/5)]+'路第'+(ti%5+1)+'列';
    }
    if(action.type==='place'){
      // 只亮出本次选中的牌。朝向、飞线和读数复用玩家预演的卡面。
      var card=engine.flylineCard(api.cards[action.cid||match.view(1).hand[action.hi]],action.wire);
      title=({unit:'部署',replace:'换装',spell:'注入',summon:'禁装'})[card.type]+' · '+card.name;
      if(action.wire)detail+=action.wire==='up'?' · 斜上飞线':' · 斜下飞线';
      var frame=center.querySelector('.board-frame'),box=frame.getBoundingClientRect(),slot=target.getBoundingClientRect();
      var width=Math.min(176,box.width*.27,box.height*.48);
      floating=document.createElement('div');
      floating.className='placement-ghost ai-card';floating.dataset.side='1';floating.setAttribute('aria-hidden','true');
      floating.innerHTML=api.cardFace(card,true);
      floating.style.width=width+'px';
      floating.style.setProperty('--hold-x',(ti%5<=2?75:40)+'%');
      if(!reduced){
        floating.classList.add('in-flight');
        floating.style.setProperty('--aim-x',100*(slot.left+slot.width/2-box.left)/box.width+'%');
        floating.style.setProperty('--aim-y',100*(slot.top+slot.height/2-box.top)/box.height+'%');
        floating.style.setProperty('--fit',String(.93*Math.min(slot.width,slot.height*5/7)/width));
      }
      frame.appendChild(floating);
    }else if(action.type==='ability'){
      title='绝技 · '+engine.abilities[fighter].name;
      var outcome=engine.previewAbility(current,1,ti),after=outcome.board[ti],delta=outcome.changed[ti];
      var effect=after.card?(delta>0?'+':'')+delta:current.board[ti].card?'击破':after.pawns?after.pawns+'级':'拆除';
      target.dataset.aiMark=effect;
      detail+=' · '+(after.card?'威力 ':after.owner===1?'接为':'')+effect;
      icon=skillIcons[fighter];
    }else if(action.type==='reconnect'){
      target.dataset.aiMark='护';
      title='应急接入';detail+=' · 建立'+engine.reconnectLevel+'级受保护接口';icon=skillIcons.reconnect;
    }
    callout.innerHTML='<span>对手</span>'+(icon?'<svg viewBox="0 0 32 32" aria-hidden="true">'+icon+'</svg>':'')+'<strong>'+esc(title)+'</strong>'+esc(detail);
    callout.hidden=false;center.classList.add('ai-showing');
    // 首帧有时要等卡图解码，等牌实际落到格内再改动盘面。
    var flight=floating?.getAnimations?.()[0];
    if(flight)flight.onfinish=flight.oncancel=function(){if(floating.isConnected)commit();};
    else timer=setTimeout(commit,reduced?950:floating?1650:1450);
  }
  function queueLocal(){
    clearTimeout(timer);timer=0;if(!match)return;
    var v=match.view(-1),token=epoch,id=v.id;
    if(v.phase!=='animating'&&!callout.hidden)clearAI();
    if(v.phase==='animating')timer=setTimeout(function(){if(token!==epoch||!match||match.view(-1).id!==id)return;match.finish();pushLocal();},1300);
    else if(isLocalAI()&&v.phase==='playing'&&v.turn===1)timer=setTimeout(function(){
      if(token!==epoch||!match||match.view(-1).id!==id)return;
      var move=match.chooseAction?null:match.choose(1),action=match.chooseAction?match.chooseAction(1):(move?{type:'place',hi:move.hi,ti:move.ti}:{type:'pass'});
      showAI(action,function(){
        if(token!==epoch||!match||match.view(-1).id!==id)return;
        center.querySelector('.ai-card')?.remove();
        var response=match.act(1,action,v.revision);
        if(response.ok)pushLocal(response.motion);else{clearAI();notify(response.error);}
      });
    },600);
  }
  function start(options){
    clearWork();finishedId='';motionKey='';config=options||{};
    try{
      match=engine.create(config);if(embedded)window.parent.postMessage({type:'guobao-live-start',matchId:match.view(-1).id},'*');localSeat=0;concealed=config.mode!=='ai';
      if(isLocalAI()&&!config.practice)match.act(1,{type:'ready'});
      api.setBackground(config.background||'alley');
      document.body.classList.toggle('live-reduced',!!config.reducedMotion);
      pushLocal();
    }catch(error){notify(error.message);}
  }
  function restart(){
    if(isRoom){if(role==='host')client.send({type:'start'});return;}
    if(match&&!confirm('重新开始本局？当前进度将清空。'))return;
    start(config);
  }
  function showLessonResult(view){
    var reward=view.lesson.success?window.GuobaoProfile.finishTraining(view.lesson.id):'';
    var l=view.lesson;
    var title=l.success?'练习完成':view.result&&view.result.winner===-1?'平局':'再试一次';
    var totals=view.result?'<strong>'+view.result.total.join(' : ')+'</strong><div class="live-result-lanes">'+view.lanes.map(function(row,i){return '<p>'+'上中下'[i]+'路　'+row.join(' : ')+'</p>';}).join('')+'</div>':'';
    var note=l.kind==='map'?'地图挑战不计入战绩和段位。':l.explain||l.prompt;
    result.hidden=false;
    result.innerHTML='<div class="live-result-box"><h2>'+esc(l.title+' · '+title)+'</h2>'+totals+(reward?'<p class="training-earned">'+esc(reward)+'</p>':'')+'<p>'+esc(note)+'</p><button type="button" data-lesson-retry>重新挑战</button><a href="../index.html#practice" target="_parent">返回训练场</a></div>';
    result.querySelector('[data-lesson-retry]').onclick=function(){start(config);};
  }
  function showResult(view){
    if(!view.result)return;
    var score=view.result,names=view.names||['玩家一','玩家二'];
    if(!isRoom&&embedded&&finishedId!==view.id){finishedId=view.id;window.parent.postMessage({type:'guobao-live-result',result:score,matchId:view.id,fighters:view.fighters,names:names},'*');return;}
    var title=score.winner<0?'平局':names[score.winner]+'获胜';
    var next;
    if(view.online)next='<a href="/online.html" target="_top">返回双人房间</a>';
    else if(view.tournament)next='<p>比分将计入赛程</p>';
    else next=(!isRoom||role==='host'?'<button type="button" class="live-again">再来一局</button>':'<p>等待房主开始下一局</p>')+'<a href="../index.html">返回首页</a>';
    result.innerHTML='<div class="live-result-box"><h2>'+esc(title)+'</h2><strong>'+score.total[0]+' : '+score.total[1]+'</strong><div class="live-result-lanes">'+score.lanes.map(function(l,i){return '<p>第'+(i+1)+'路　'+l[0]+' : '+l[1]+'</p>';}).join('')+'</div>'+next+'</div>';
    result.hidden=false;
    var again=result.querySelector('.live-again');if(again)again.onclick=function(){if(isRoom)client.send({type:'start'});else start(config);};
  }
  function connectRoom(){
    if(!window.GuobaoRoom){notify('连接组件未就绪，请刷新');return;}
    concealed=false;client=window.GuobaoRoom.connect({roomId:params.get('room'),role:viewer?'viewer':role,token:params.get('token'),joinCode:params.get('code')});
    function state(message){display(message.view,message.motion);}
    client.onjoined(function(message){statusText='';pending=false;state(message);});client.onstate(state);
    client.onerror(function(error){pending=false;notify(error.message||String(error));});
    if(client.onstatus)client.onstatus(function(info){if(info.status==='reconnecting'){pending=false;if(current){current=Object.assign({},current,{paused:true});api.setLiveView(current,controller);}notify('连接已断开，正在重连');}});
  }
  window.addEventListener('message',function(event){if(event.source!==window.parent||isRoom||!embedded)return;var data=event.data;if(data&&data.type==='guobao-live-config'&&!match)start(data.config);});
  window.addEventListener('pagehide',function(){clearWork();if(client)client.close();});
  document.addEventListener('keydown',function(event){if(!current||!control()||document.querySelector('dialog[open]'))return;if(event.key==='p'||event.key==='P'){event.preventDefault();openPass();}});
  window.GuobaoLive={start:start,act:perform,reveal:function(){concealed=false;pushLocal();},getView:function(){return current?JSON.parse(JSON.stringify(current)):null;},getMode:function(){return isRoom?'room':config&&config.mode||'pvp';}};
  paintControls();
  if(isRoom)connectRoom();
  else if(embedded)window.parent.postMessage({type:'guobao-live-ready'},'*');
  else start({mode:params.get('mode')==='ai'?'ai':'pvp',decks:[engine.decks[0].cards,engine.decks[1].cards],fighters:['linjin','baici'],names:['林烬','白瓷'],background:params.get('background')||'alley'});
})();
