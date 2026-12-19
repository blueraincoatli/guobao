(function () {
  'use strict';
  window.FlowPages = {};
  var data=window.FlowData,params=new URLSearchParams(location.search),route='enter',pendingRoom=null,pendingRoomClient=null,roomGeneration=0;
  var threeSetup=params.get('ui')==='three' && window.frameElement && window.frameElement.threeSetup;
  if(threeSetup){
    var starter={id:'starter',name:'入门牌组',title:'入门牌组',cards:GuobaoCampaign.starter.slice()};
    data=Object.assign({},data,{decks:[starter]});
  }
  function clone(value){return JSON.parse(JSON.stringify(value));}
  function lineup(index){if(threeSetup)return threeSetup.load(index);return {fighter:index?'baici':'linjin',deck:data.decks[index%data.decks.length].id,cards:data.decks[index%data.decks.length].cards.slice(),setupCustom:false,setupDrafts:{},setupInitialized:true};}
  var room=params.get('room')&&params.get('role')==='player'?{roomId:params.get('room'),role:'player',joinCode:params.get('code')||''}:null;
  var state={fighter:'linjin',deck:data.decks[0].id,cards:data.decks[0].cards.slice(),background:'alley',reducedMotion:false,mode:room?'room':'pvp',setupSeat:0,lineups:[lineup(0),lineup(1)],room:room,result:null};
  if(threeSetup){
    state.mode=threeSetup.mode;state.setupSeat=threeSetup.side;
    Object.assign(state,state.lineups[state.setupSeat],threeSetup.display);
    var resume=threeSetup.resume;
    if(resume && (window.GuobaoChallenges[resume.npc]||GuobaoStreet.resolve(resume))){
      state.story=GuobaoStreet.resolve(resume)?resume.story:null;
      state.threeChallenge=true;state.challengeIndex=resume.npc;state.campaign=resume.campaign;
      if(resume.team)Object.assign(state,resume.team);
    }
  }
  var editKeys=['fighter','deck','cards','setupCustom','setupDrafts','setupInitialized','namedDecks','activeDeck','soloOpponent'];
  var resultKey='guobao_last_result_v1';
  var shopReturnKey='guobao_setup_shop_return_v1';
  function saveResult(){try{if(state.result)sessionStorage.setItem(resultKey,JSON.stringify({version:1,rulesVersion:GuobaoEngine.version,result:state.result,config:state.liveConfig}));else sessionStorage.removeItem(resultKey);}catch(_){}}
  function find(list,id){return list.filter(function(x){return x.id===id;})[0];}
  function validProfile(p){
    function ids(a){return Array.isArray(a)&&a.length<=15&&a.every(function(id){return !!find(data.cards,id);});}
    function slots(l){return (!l.namedDecks||Array.isArray(l.namedDecks)&&l.namedDecks.length===6&&l.namedDecks.every(function(s){return s===null||s&&typeof s.name==='string'&&s.name.length<=24&&ids(s.cards);}))&&(l.activeDeck==null||Number.isInteger(l.activeDeck)&&l.activeDeck>=0&&l.activeDeck<6)&&(l.soloOpponent===undefined||!!find(data.fighters,l.soloOpponent));}
    return !!p&&p.version===1&&Array.isArray(p.lineups)&&p.lineups.length===2&&p.lineups.every(function(l){return l&&!!find(data.fighters,l.fighter)&&!!find(window.FlowData.decks,l.deck)&&ids(l.cards)&&slots(l)&&(!l.setupDrafts||Object.keys(l.setupDrafts).every(function(k){return ['custom','territory','enhance','rebuild'].indexOf(k)>=0&&ids(l.setupDrafts[k]);}));});
  }
  function activeLineup(){var active={};editKeys.forEach(function(key){if(state[key]!==undefined)active[key]=clone(state[key]);});return active;}
  function profileSnapshot(){var lineups=clone(state.lineups);if(!state.campaign)lineups[state.mode==='room'?0:state.setupSeat]=activeLineup();return {version:1,lineups:lineups,background:state.background,reducedMotion:!!state.reducedMotion};}
  function persist(){
    if(state.campaign){
      state.lineups[0].fighter=state.fighter;
      state.lineups[0].soloOpponent=state.soloOpponent||'baici';
      if(threeSetup){state.saveFailed=!threeSetup.save(0,state.lineups[0],{background:state.background,reducedMotion:!!state.reducedMotion});return;}
    }
    if(threeSetup){state.saveFailed=!threeSetup.save(state.setupSeat,activeLineup(),{background:state.background,reducedMotion:!!state.reducedMotion});return;}
    if(window.GuobaoProfile)window.GuobaoProfile.save(profileSnapshot());}
  function restoreProfile(p){if(!validProfile(p))return false;state.lineups=clone(p.lineups);state.background=p.background==='abstract'?'abstract':'alley';state.reducedMotion=!!p.reducedMotion;Object.assign(state,clone(state.lineups[0]));return true;}
  if(!threeSetup&&window.GuobaoProfile){restoreProfile(window.GuobaoProfile.load());try{window.GuobaoProfile.campaign();}catch(e){state.campaignError=e.message;}}
  function rememberPage(){
    if(threeSetup){threeSetup.remember(route,state.mode,state.setupSeat,route==='setup' && state.threeChallenge ?
      {npc:state.challengeIndex,campaign:state.campaign,story:state.story,team:state.campaign?activeLineup():null} : null);return;}
    if(room||(route!=='setup'&&route!=='battle')||location.hash!=='#'+route)return;
    var page={route:route,mode:state.mode,setupSeat:state.setupSeat,challengeIndex:state.challengeIndex||0,challengeMatch:!!state.challengeMatch,
      practice:state.practice||null,practiceSlot:state.practiceSlot,practiceFighter:state.practiceFighter,campaignLineup:state.campaign?activeLineup():null};
    history.replaceState({matchPage:page},'');
  }
  function restorePage(){
    var page=history.state&&history.state.matchPage;
    if(threeSetup||room||!page||location.hash!=='#'+page.route)return;
    state.mode=page.mode;
    state.setupSeat=page.setupSeat;
    state.challengeIndex=page.challengeIndex;
    state.challengeMatch=!!page.challengeMatch;
    state.practice=page.practice;state.practiceSlot=page.practiceSlot;state.practiceFighter=page.practiceFighter;
    state.campaign=!!page.campaignLineup;
    Object.assign(state,clone(page.campaignLineup||state.lineups[state.setupSeat]));
  }
  function update(patch){Object.keys(patch).forEach(function(key){state[key]=Array.isArray(patch[key])?patch[key].slice():patch[key];});document.body.classList.toggle('reduce-motion',!!state.reducedMotion);document.body.dataset.background=state.background;persist();rememberPage();}
  function enterProgression(){
    state.campaign=true;var c;
    try{c=window.GuobaoProfile.campaign();}catch(error){state.campaignError=error.message;return;}
    state.setupSeat=0;state.setupCustom=true;state.setupInitialized=true;state.setupDrafts={};
    state.cards=c.slots[c.slot].cards.slice();state.activeDeck=null;
  }
  function shopReturn(){
    try{var saved=JSON.parse(sessionStorage.getItem(shopReturnKey)||'null');return saved&&saved.version===1&&saved.state&&saved.editor&&typeof saved.editor.query==='string'&&['ai','pvp','room'].includes(saved.state.mode)&&!!find(data.fighters,saved.state.fighter)&&(!saved.state.campaign||Number.isInteger(saved.slot)&&saved.slot>=0&&saved.slot<6)&&Array.isArray(saved.state.cards)&&saved.state.cards.length<=15&&saved.state.cards.every(function(id){return !!find(data.cards,id);})?saved:null;}catch(_){return null;}
  }
  function clearShopReturn(){try{sessionStorage.removeItem(shopReturnKey);}catch(_){} }
  function restoreShopReturn(){
    var saved=shopReturn();if(!saved)return false;
    if(saved.state.campaign)window.GuobaoProfile.updateCampaign(function(c){c.slot=saved.slot;});
    Object.assign(state,clone(saved.state));state.setupEditorRestore=saved.editor;delete state.shopCard;
    clearShopReturn();persist();return true;
  }
  function openShop(card,editor){
    var saved={version:1,state:{},slot:state.campaign?window.GuobaoProfile.campaign().slot:null,card:card||null,editor:editor};
    editKeys.concat(['mode','setupSeat','campaign','threeChallenge','challengeMatch','challengeIndex','story','lineups']).forEach(function(key){if(state[key]!==undefined)saved.state[key]=clone(state[key]);});
    try{sessionStorage.setItem(shopReturnKey,JSON.stringify(saved));}
    catch(_){showDialog('暂时无法打开商店','<p>浏览器无法保留组牌草稿，请先导出备份。当前配置仍留在装配页。</p>');return;}
    state.shopCard=card||null;go('collection');
  }
  function rememberSeat(){if(state.campaign)return;state.lineups[state.setupSeat]=activeLineup();persist();}
  function selectSeat(index){if(state.mode==='room')return;rememberSeat();state.setupSeat=index===1?1:0;update(clone(state.lineups[state.setupSeat]));go('setup');}
  function validateCards(ids){
    if(window.GuobaoEngine)return window.GuobaoEngine.validateDeck(ids);
    var errors=[],counts={},summons=0;
    if(!Array.isArray(ids)||ids.length!==15)return {valid:false,errors:['需要15张牌']};
    ids.forEach(function(id){var c=find(data.cards,id);if(!c){errors.push('无法识别的卡牌');return;}counts[id]=(counts[id]||0)+1;if(counts[id]>(c.rar==='epic'||c.type==='summon'?1:2))errors.push(c.name+'超过同名上限');if(c.type==='summon')summons++;});
    if(summons>1)errors.push('禁装合计最多1张');return {valid:!errors.length,errors:errors};
  }
  function buildConfig(){
    if(state.practice)return {mode:'ai',practice:state.practice,decks:[GuobaoProfile.trainingDeck(state.practiceSlot).cards,GuobaoEngine.decks[1].cards],fighters:[state.practiceFighter||'linjin','baici'],names:[GuobaoProfile.playerName(0),'电脑'],background:state.background,reducedMotion:!!state.reducedMotion};
    rememberSeat();var opponent=state.threeChallenge||state.challengeMatch?(selectedOpponent()||window.GuobaoChallenges[0]):window.GuobaoChallenges.find(function(n){return n.fighter===(state.soloOpponent||'baici');})||window.GuobaoChallenges[1],players=state.mode==='ai'?[state.campaign?{fighter:state.fighter,cards:state.cards}:state.lineups[0],{fighter:opponent.fighter,cards:opponent.deck}]:state.lineups;
    return {campaign:!!state.campaign,challenge:!!state.challengeMatch,npc:state.story?state.challengeIndex:window.GuobaoChallenges.indexOf(opponent),mode:state.mode==='ai'?'ai':'pvp',decks:players.map(function(p){return p.cards.slice();}),fighters:players.map(function(p){return p.fighter;}),names:players.map(function(p,i){return (state.mode==='ai'&&i===1?'电脑':GuobaoProfile.playerName(i))+' · '+(find(data.fighters,p.fighter)||data.fighters[i]).name;}),background:state.background,reducedMotion:!!state.reducedMotion};
  }
  function startMode(mode){state.story=null;if(room){location.href='index.html?mode='+encodeURIComponent(mode==='ai'?'ai':'pvp')+'#setup';return;}rememberSeat();clearShopReturn();state.challengeMatch=false;state.threeChallenge=false;state.campaign=false;state.practice=null;state.challengeIndex=0;state.mode=mode==='ai'?'ai':'pvp';state.setupSeat=0;state.result=null;state.liveConfig=null;Object.assign(state,clone(state.lineups[0]));if(state.mode==='ai')enterProgression();persist();go('setup');}
  function selectedOpponent(){
    const stage=state.story&&GuobaoStreet.bout(state.story.hero,state.story.index);
    return stage?{fighter:stage.opponent.id,deck:stage.deck}:window.GuobaoChallenges[state.challengeIndex];
  }
  function startStory(hero,index){
    const stage=GuobaoStreet.bout(hero,index);
    if(!threeSetup||!stage||index>GuobaoStreet.progress(GuobaoProfile.campaign(),hero))return;
    startChallenge(stage.npc,false,null,{hero,index});
  }
  function startChallenge(index,borrowed,compareCard,story){state.story=story||null;state.compareOwned=compareCard||null;rememberSeat();clearShopReturn();state.challengeMatch=true;state.threeChallenge=!!threeSetup;state.mode='ai';state.practice=null;state.campaign=!borrowed;state.challengeIndex=index;state.setupSeat=0;state.result=null;state.liveConfig=null;Object.assign(state,clone(state.lineups[0]));if(state.campaign)enterProgression();if(story)update({fighter:story.hero});go('setup');}
  function startPractice(id,slot){if(threeSetup){threeSetup.practice(id,slot,state.fighter);return;}state.practiceSlot=slot;state.practiceFighter=state.fighter;rememberSeat();Object.assign(state,clone(state.lineups[0]));state.setupSeat=0;state.campaign=false;state.practice=id;state.mode='ai';state.result=null;go('battle');}
  function loadRoomClient(){return new Promise(function(resolve,reject){if(window.GuobaoRoom){resolve();return;}var script=document.createElement('script');script.src='game/room-client.js';script.onload=resolve;script.onerror=function(){reject(Error('连接组件未能载入，请刷新重试'));};document.head.appendChild(script);});}
  function configureRoom(){
    if(pendingRoom)return pendingRoom;
    var generation=++roomGeneration;
    var current={fighter:state.fighter,cards:state.cards.slice(),name:GuobaoProfile.playerName(0)};
    pendingRoom=loadRoomClient().then(function(){return new Promise(function(resolve,reject){
      if(generation!==roomGeneration)throw Error('连接已取消');
      var client=window.GuobaoRoom.connect(state.room),sent=false,done=false;pendingRoomClient=client;
      function fail(error){if(done)return;done=true;client.close();reject(Error(error&&error.message||error||'连接中断，请重试'));}
      function complete(){if(done)return;done=true;client.close();resolve();}
      if(client.onconfigured)client.onconfigured(complete);
      client.onerror(fail);
      client.onjoined(function(message){if(sent)return;sent=true;if(message.view&&['swap','playing','animating'].indexOf(message.view.phase)>=0){complete();return;}client.send({type:'configure',fighter:current.fighter,cards:current.cards,name:current.name});});
      if(!client.onconfigured)client.onstate(function(event){var seat=event.view&&event.view.seat;if(sent&&event.players&&event.players[seat]&&event.players[seat].configured)complete();});
    });}).then(function(){if(generation!==roomGeneration)return;pendingRoom=null;pendingRoomClient=null;go('battle');},function(error){if(generation!==roomGeneration)return;pendingRoom=null;pendingRoomClient=null;throw error;});
    return pendingRoom;
  }
  function confirmSetup(){
    var report=validateCards(state.cards);if(!report.valid)return Promise.reject(Error(report.errors.join('；')));
    rememberSeat();
    if(threeSetup && state.mode==='room'){threeSetup.finish('room',state.lineups,state);return Promise.resolve();}
    if(state.mode==='room'){GuobaoDisplay.enterPhone();return configureRoom();}
    if(state.mode==='pvp'&&state.setupSeat===0){selectSeat(1);return Promise.resolve('next');}
    if(state.campaign){var have=window.GuobaoCampaign.owned(window.GuobaoProfile.campaign());if(state.cards.some(function(id){return have.indexOf(id)<0;}))return Promise.reject(Error('收藏征战只能使用已解锁的卡牌'));try{window.GuobaoProfile.updateCampaign(function(c){c.slots[c.slot].cards=state.cards.slice();});}catch(e){return Promise.reject(e);}}
    var first=validateCards(state.campaign?state.cards:state.lineups[0].cards),second=state.mode==='ai'?{valid:true}:validateCards(state.lineups[1].cards);
    if(!first.valid||!second.valid){selectSeat(first.valid?1:0);return Promise.reject(Error('请先完成双方的15张牌组'));}
    if(threeSetup){
      if(state.threeChallenge){
        var npc=selectedOpponent();
        if(state.story){
          const round=GuobaoStreet.bout(state.story.hero,state.story.index);
          if(!round||round.npc!==state.challengeIndex||!state.campaign||state.fighter!==round.hero||round.index>GuobaoStreet.progress(GuobaoProfile.campaign(),round.hero)){
            return Promise.reject(Error('剧情进度已变化，请返回街区重新选场。'));
          }
        }
        threeSetup.finish('ai',[activeLineup(),{fighter:npc.fighter,cards:npc.deck}],state,{npc:state.challengeIndex,campaign:state.campaign,story:state.story});
      }else if(state.mode==='ai'){
        var opponent=window.GuobaoChallenges.find(function(n){return n.fighter===(state.soloOpponent||'baici');})||window.GuobaoChallenges[1];
        threeSetup.finish('ai',[state.campaign?activeLineup():state.lineups[0],{fighter:opponent.fighter,cards:opponent.deck.slice()}],state,{npc:window.GuobaoChallenges.indexOf(opponent),campaign:!!state.campaign,solo:true});
      }else threeSetup.finish(state.mode,state.lineups,state);
      return Promise.resolve();
    }
    state.liveConfig=buildConfig();state.result=null;go('battle');return Promise.resolve('battle');
  }
  function go(next){
    if(threeSetup && next==='home' && state.mode==='room'){threeSetup.leave(next);return;}
    if(next==='battle')GuobaoDisplay.enterPhone();if(['enter','home','setup','battle','result','challenge','collection','practice'].indexOf(next)<0)return;if(location.hash==='#'+next)render();else location.hash=next;}
  function roomPlaying(){return !!room&&['swap','playing','animating'].indexOf(state.roomPhase)>=0;}
  function updateRoomControls(){
    var active=roomPlaying(),link=document.querySelector('[data-step="setup"]'),back=document.getElementById('battle-back');
    if(link){if(active)link.setAttribute('aria-disabled','true');else link.removeAttribute('aria-disabled');}
    if(back&&room){back.hidden=state.roomPhase!=='lobby'&&state.roomPhase!=='ended';back.disabled=back.hidden;}
  }
  function showDialog(title,html){document.getElementById('dialog-title').textContent=title;var body=document.getElementById('dialog-body');body.onclick=null;body.innerHTML=html;var dialog=document.getElementById('flow-dialog');dialog.classList.remove('setup-inspector-dialog');dialog.showModal();return dialog;}
  function acceptResult(value,fighters,names){
    if(!value||!Array.isArray(value.lanes)||value.lanes.length!==3||!Array.isArray(value.total)||value.total.length!==2)return null;
    var lanes=value.lanes,total=[0,0];
    if(!lanes.every(function(l){return Array.isArray(l)&&l.length===2&&l.every(function(n){return Number.isFinite(n)&&n>=0;});}))return null;
    lanes.forEach(function(l){if(l[0]>l[1])total[0]+=l[0];else if(l[1]>l[0])total[1]+=l[1];});
    var winner=total[0]>total[1]?0:total[1]>total[0]?1:-1;
    if(total[0]!==value.total[0]||total[1]!==value.total[1]||winner!==value.winner)return null;
    var hasFighters=Array.isArray(fighters)&&fighters.length===2,hasNames=Array.isArray(names)&&names.length===2,config=state.liveConfig;
    if(!hasFighters||!hasNames)config=config||buildConfig();
    return {lanes:clone(lanes),total:total,winner:winner,fighters:hasFighters?fighters.slice():config.fighters.slice(),names:hasNames?names.slice():config.names.slice()};
  }
  try{
    var saved=!threeSetup && JSON.parse(sessionStorage.getItem(resultKey)),stored=saved&&saved.result;
    if(saved&&saved.version===1&&saved.rulesVersion===GuobaoEngine.version&&stored&&Array.isArray(stored.fighters)&&Array.isArray(stored.names)){
      state.result=acceptResult(stored,stored.fighters,stored.names);
      if(state.result&&stored.reward&&Number.isFinite(stored.reward.dust)&&Array.isArray(stored.reward.cards)&&stored.reward.cards.every(function(id){return !!find(data.cards,id);}))state.result.reward=stored.reward;
      if(state.result&&typeof stored.rewardError==='string')state.result.rewardError=stored.rewardError;
      var lastConfig=saved.config;
      if(state.result&&!room&&location.hash==='#result'&&lastConfig&&['ai','pvp'].indexOf(lastConfig.mode)>=0&&Array.isArray(lastConfig.decks)&&lastConfig.decks.length===2&&lastConfig.decks.every(function(ids){return validateCards(ids).valid;})&&Array.isArray(lastConfig.fighters)&&lastConfig.fighters.length===2&&lastConfig.fighters.every(function(id){return !!find(data.fighters,id);})){
        state.liveConfig=lastConfig;state.mode=lastConfig.mode;state.campaign=!!lastConfig.campaign;
        state.challengeMatch=lastConfig.challenge===undefined?!!lastConfig.campaign:!!lastConfig.challenge;
        if(!state.challengeMatch)state.soloOpponent=lastConfig.fighters[1];
        state.challengeIndex=Number.isInteger(lastConfig.npc)&&lastConfig.npc>=0&&lastConfig.npc<window.GuobaoChallenges.length?lastConfig.npc:0;
        if(state.campaign){state.fighter=lastConfig.fighters[0];state.cards=lastConfig.decks[0].slice();state.setupCustom=true;}
      }
    }
  }catch(_){}
  window.Flow={threeSetup:threeSetup,state:state,data:data,go:go,update:update,fighter:function(){return find(data.fighters,state.fighter)||data.fighters[0];},deck:function(){return state.setupCustom?{id:'custom',name:'自选牌组',title:'自选牌组',cards:state.cards.slice()}:find(data.decks,state.deck)||data.decks[0];},showDialog:showDialog,getRoute:function(){return route;},startMode:startMode,startChallenge:startChallenge,startStory:startStory,startPractice:startPractice,selectSetupSeat:selectSeat,rememberSeat:rememberSeat,confirmSetup:confirmSetup,buildConfig:buildConfig,validateCards:validateCards};
  window.Flow.openShop=openShop;
  window.Flow.hasSetupReturn=function(){return !!shopReturn();};
  window.Flow.shopCard=function(){return state.shopCard||(shopReturn()||{}).card||null;};
  window.Flow.returnToSetup=function(){if(restoreShopReturn())go('setup');else startMode('ai');};
  window.Flow.exportSave=function(){persist();var blob=new Blob([window.GuobaoProfile.backup()],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='义体过保-本机备份-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);};
  window.Flow.importSave=async function(file){if(!file||file.size>2*1024*1024)throw Error('请选择小于2MB的义体过保备份文件');var p=window.GuobaoProfile.restore(await file.text(),validProfile,message=>confirm(message+' 使用导入的成长档案？本机账本原文将归档。'));if(threeSetup){window.parent.location.reload();return;}state.setupSeat=0;if(p)restoreProfile(p);render();};
  if(!room&&params.get('mode')==='ai')state.mode='ai';
  restorePage();
  function render(){
    var previous=route,next=location.hash.slice(1)||(room?'setup':'enter');route=['enter','home','setup','battle','result','challenge','collection','practice'].indexOf(next)>=0?next:'enter';
    if(route==='home' && state.mode!=='room'){
      rememberSeat();state.mode='ai';state.setupSeat=0;state.story=null;state.threeChallenge=false;state.challengeMatch=false;state.campaign=false;Object.assign(state,clone(state.lineups[0]));
    }
    if(threeSetup && !(state.mode==='room'?['home','setup']:['home','setup','challenge','collection','practice']).includes(route)){
      history.replaceState(null,'',state.mode==='room'?'#setup':'#home');render();return;
    }
    if(threeSetup && state.mode==='room' && route==='home'){threeSetup.leave('home');return;}
    if(route==='battle'&&previous==='battle'&&document.querySelector('.battle-route iframe')){updateRoomControls();return;}
    if(route==='setup'&&state.practice){state.practice=null;Object.assign(state,clone(state.lineups[0]));}
    if(route==='setup'&&roomPlaying()){
      history.replaceState(null,'','#battle');route='battle';
      if(document.querySelector('.battle-route iframe')){updateRoomControls();return;}
    }
    if(previous==='battle'&&route!=='battle')GuobaoDisplay.leaveBattle();
    if(pendingRoom&&route!=='setup'&&route!=='battle'){roomGeneration++;if(pendingRoomClient)pendingRoomClient.close();pendingRoomClient=null;pendingRoom=null;}
    var screen=document.getElementById('screen');document.body.dataset.route=route;
    if(route==='setup'&&!roomPlaying()){
      if(shopReturn())restoreShopReturn();
      if(state.mode==='ai'&&!state.practice&&!state.campaign&&!state.threeChallenge&&!state.challengeMatch){
        try{enterProgression();}catch(error){state.campaign=true;state.campaignError=error.message;}
      }
    }
    document.querySelectorAll('[data-step]').forEach(function(a){if(a.dataset.step===route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    if(document.getElementById('flow-dialog').open)document.getElementById('flow-dialog').close();
    screen.onclick=null;screen.oninput=null;screen.onchange=null;screen.onkeydown=null;
    var campaignFailure='';if(route==='challenge'||route==='collection'||route==='setup'&&state.campaign){try{window.GuobaoProfile.campaign();}catch(e){campaignFailure=e.message;}}
    if(campaignFailure){
      screen.innerHTML='<section class="campaign-page"><h1 class="page-title">成长档案需要恢复</h1><p data-recovery-message role="alert"></p><div class="campaign-tools"><button class="btn primary" data-recovery-export>导出原始备份</button><label class="btn">导入有效备份<input type="file" accept=".json,application/json" data-recovery-import hidden></label><button class="btn" data-recovery-free>全卡自由试玩</button></div></section>';
      var message=screen.querySelector('[data-recovery-message]');message.textContent=campaignFailure;
      screen.querySelector('[data-recovery-export]').onclick=window.Flow.exportSave;
      screen.querySelector('[data-recovery-free]').onclick=function(){startChallenge(0,true);};
      screen.querySelector('[data-recovery-import]').onchange=function(e){var file=e.target.files[0];if(file)window.Flow.importSave(file).catch(function(error){message.textContent=error.message;});};
    }else if(route==='battle'){
      var src='battle/index.html?embedded=1&background='+encodeURIComponent(state.background)+'&motion='+(state.reducedMotion?'reduce':'auto');
      if(room)src+='&room='+encodeURIComponent(room.roomId)+'&role=player&code='+encodeURIComponent(room.joinCode);
      else{
        var config=buildConfig(),invalid=config.decks.findIndex(function(ids){return !validateCards(ids).valid;});
        if(invalid>=0){state.setupSeat=invalid;update(clone(state.lineups[invalid]));history.replaceState(null,'','#setup');render();return;}
        state.liveConfig=config;state.activeMatchId='';state.result=null;if(!state.practice)saveResult();
      }
      screen.innerHTML='<section class="battle-route" aria-label="真实牌局"><iframe allowfullscreen title="义体过保 · 对局" src="'+src+'"></iframe><div class="battle-bridge"><button class="btn back-setup" type="button" id="battle-back">返回配置</button><button class="btn text" type="button" id="battle-fullscreen">全屏棋盘</button></div></section>';
      document.getElementById('battle-back').textContent=state.practice?'返回练习':'返回配置';document.getElementById('battle-back').onclick=function(){go(state.practice?'practice':'setup');};
      GuobaoDisplay.bindButton(document.getElementById('battle-fullscreen'));
      updateRoomControls();
    }else if(window.FlowPages[route])window.FlowPages[route](screen);else screen.innerHTML='<div class="screen-inner"><h1 class="page-title">义体过保</h1><p>页面正在载入。</p></div>';
    document.title='义体过保 · '+({enter:'地下拳赛',home:'后巷',setup:'出赛配置',battle:'牌局',result:'终局结算',challenge:'街区征战·剧情模式',collection:'收藏与兑换',practice:'训练场'}[route]);
    rememberPage();
    window.scrollTo(0,0);screen.focus({preventScroll:true});
  }
  window.addEventListener('hashchange',function(){restorePage();render();});
  window.addEventListener('message',function(event){
    var frame=document.querySelector('.battle-route iframe');if(!frame||event.source!==frame.contentWindow||!event.data)return;
    if(event.data.type==='guobao-battle-size'){var height=Number(event.data.height);if(height>=300&&height<5000){frame.style.height=height+'px';frame.dataset.ready='true';}}
    if(event.data.type==='guobao-live-ready'&&!room)frame.contentWindow.postMessage({type:'guobao-live-config',config:state.liveConfig||buildConfig()},'*');
    if(event.data.type==='guobao-room-phase'&&room&&['lobby','swap','playing','animating','ended'].indexOf(event.data.phase)>=0){state.roomPhase=event.data.phase;updateRoomControls();}
    if(event.data.type==='guobao-live-start'&&!room)state.activeMatchId=event.data.matchId;
    if(event.data.type==='guobao-live-result'){
      if(!room&&(!state.activeMatchId||event.data.matchId!==state.activeMatchId))return;
      var result=acceptResult(event.data.result,event.data.fighters,event.data.names);
      if(result){
        var config=state.liveConfig;
        if(!room&&config&&config.mode==='ai'&&!config.practice){
          try{
            var entry=GuobaoProfile.updateCampaign(function(c){
              var tx=GuobaoCampaign.recordSolo(c,event.data.matchId,config.npc,result,config.campaign);
              if(config.campaign)result.rankText=GuobaoCampaign.rankText(GuobaoCampaign.soloRank(c,event.data.matchId));
              return tx;
            });
            if(config.campaign)result.reward=entry;
          }catch(e){result.rewardError='本局战绩保存失败。'+e.message;}
        }
        update({result:result});saveResult();go('result');
      }
    }
  });
  document.addEventListener('click',function(event){if(roomPlaying()&&event.target.closest('a[data-step="setup"]')){event.preventDefault();if(route!=='battle')go('battle');}});
  document.addEventListener('DOMContentLoaded',function(){if(threeSetup){
    document.body.classList.add('three-setup-flow');
    document.body.classList.toggle('reduce-motion',!!state.reducedMotion);
    document.body.dataset.background=state.background;
    document.querySelector('.flow-header .wordmark').href=state.mode==='room'?'#setup':'#home';
  }document.getElementById('dialog-close').onclick=function(){document.getElementById('flow-dialog').close();};document.getElementById('flow-dialog').addEventListener('click',function(e){if(e.target===this){var r=this.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.close();}});render();threeSetup?.ready?.();});
})();
