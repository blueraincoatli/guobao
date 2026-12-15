/* 本机档案独立于旧版存档；备份同时带上旧收藏原文。 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else {var storage;try{storage=root.localStorage;}catch(_){}root.GuobaoProfile=factory(storage);}})(typeof globalThis!=='undefined'?globalThis:this,function(storage){
  'use strict';
  var KEY='guobao_profile_v1',LEGACY='starlane_save_v1',CAMPAIGN='guobao_campaign_v1',RECOVERY='guobao_campaign_recovery_v1',error='',campaignError='';
  var C=typeof module==='object'&&module.exports?require('./campaign.js'):globalThis.GuobaoCampaign;
  function campaign(){
    var currentRaw=read(CAMPAIGN),c=parse(currentRaw);
    if(currentRaw!==null){
      if(!C.valid(c)){campaignError='成长档案无法识别，原文已保留。请导出备份，再导入有效备份恢复；全卡自由试玩仍可使用。';throw Error(campaignError);}
      campaignError='';return c;
    }
    var raw=read(LEGACY);c=C.migrate(parse(raw));
    try{if(!read('guobao_before_campaign_v1'))storage.setItem('guobao_before_campaign_v1',JSON.stringify({profileRaw:read(KEY),legacyRaw:raw}));storage.setItem(CAMPAIGN,JSON.stringify(c));}catch(e){error='成长档案保存失败，请先导出备份';}return c;
  }
  function changed(){if(typeof window!=='undefined')window.dispatchEvent(new Event('guobao-save'));}
  function updateCampaign(fn){var c=campaign(),result=fn(c);try{storage.setItem(CAMPAIGN,JSON.stringify(c));}catch(e){throw Error('本机保存失败，本次操作未完成');}changed();return result;}
  function playerName(side){
    try{
      var c=campaign();
      if(side)return c.partner||'玩家二';
      if(!c.nickname){
        var alias='新秀'+Math.floor(1000+Math.random()*9000);
        return updateCampaign(archive=>archive.nickname=archive.nickname||alias);
      }
      return c.nickname;
    }
    catch(_){return side?'玩家二':'玩家一';}
  }
  function rename(name,side){
    name=name.trim();
    if(!C.validName(name))throw Error('请输入 1–12 个字，可用文字、数字、空格、间隔号、短横线和下划线。');
    updateCampaign(c=>{c[side?'partner':'nickname']=name;});
  }
  function read(key){try{return storage.getItem(key);}catch(e){error='浏览器禁止保存，请导出备份。';return null;}}
  function parse(raw){try{return raw?JSON.parse(raw):null;}catch(e){return null;}}
  function load(){var p=parse(read(KEY));return p&&p.version===1&&p.lineups&&Array.isArray(p.lineups)?p:null;}
  function save(value){
    try{storage.setItem(KEY,JSON.stringify(Object.assign({},value,{version:1,savedAt:new Date().toISOString()})));error='';return true;}
    catch(e){error='本机保存失败，请导出备份。';return false;}
  }
  var threeKeys=['guobao_three_lineup_0','guobao_three_lineup_1','guobao_three_display'];
  var lessons=['wiring','counter','recycle','margin','salvage','surge','outpost','divide','reactor'];
  function gameEngine(){return globalThis.GuobaoEngine||require('./engine.js');}
  function trainingRewards(){
    var c=campaign(),before=c.transactions.length;
    var groups=C.trainingRewards(c,masteredLessons(),gameEngine().cards);
    if(c.transactions.length!==before){
      storage.setItem(CAMPAIGN,JSON.stringify(c));
      changed();
    }
    return groups;
  }
  function finishTraining(id){
    if(!lessons.includes(id))return '无法识别的训练项目';
    try{
      storage.setItem(lessonKey(id),'1');
      var item=gameEngine().training.find(function(x){return x.id===id;});
      var reward=item.kind==='basic'?null:trainingRewards()[item.kind];
      changed();
      if(!reward)return '';
      if(reward.fresh)return '首次全通奖已到账 · '+reward.label;
      return reward.received?'已领取 · '+reward.label:'通关 '+reward.count+'/3 · 全通奖励 '+reward.label;
    }catch(e){
      changed();
      return '未能保存全部进度，请检查存储空间并返回训练场重试。';
    }
  }
  // 地图只借用已保存且合法的收藏牌组，不写入草稿或切换当前槽位。
  function trainingDecks(){
    var options=[{id:'starter',name:'入门牌组',cards:C.starter.slice()}];
    try{
      var c=campaign(),owned=C.owned(c),engine=gameEngine();
      c.slots.forEach(function(slot,index){
        if(index===0&&slot.name==='牌组1'&&slot.cards.join()===C.starter.join())return;
        if(engine.validateDeck(slot.cards).valid&&slot.cards.every(function(id){return owned.includes(id);})){
          options.push({id:String(index),name:(index+1)+' · '+slot.name,cards:slot.cards.slice(),active:index===c.slot});
        }
      });
    }catch(e){/* 档案不可用时仍可用入门牌组挑战。 */}
    return options;
  }
  function trainingDeck(id){
    var options=trainingDecks();
    return options.find(function(d){return id==null?d.active:d.id===id;})||options[0];
  }
  function lessonKey(id){return 'guobao_practice_done_'+id;}
  function masteredLessons(){return lessons.filter(id=>read(lessonKey(id))==='1');}
  function completeLesson(id){
    if(!lessons.includes(id))return false;
    finishTraining(id);return masteredLessons().includes(id);
  }
  function backup(){
    var raw=read(CAMPAIGN),c=parse(raw),three={};
    threeKeys.forEach(function(k){var value=parse(read(k));if(value!==null)three[k]=value;});
    return JSON.stringify({format:'guobao-backup',version:2,exportedAt:new Date().toISOString(),profile:load(),three:three,mastered:masteredLessons(),legacyRaw:read(LEGACY),campaign:C.valid(c)?c:null,campaignRaw:raw!==null&&!C.valid(c)?raw:undefined,recoveryRaw:read(RECOVERY),migrationRaw:read('guobao_before_campaign_v1')},null,2);
  }
  function validThree(key,draft){
    if(!draft||typeof draft!=='object')return false;
    if(key===threeKeys[2])return ['abstract','alley'].includes(draft.background)&&typeof draft.reducedMotion==='boolean';
    var engine=typeof module==='object'&&module.exports?require('./engine.js'):globalThis.GuobaoEngine;
    var ids=function(cards){return Array.isArray(cards)&&cards.length<=15&&cards.every(id=>typeof id==='string'&&Object.hasOwn(engine.cards,id));};
    return ['linjin','baici','youzhun','lishan'].includes(draft.fighter)&&ids(draft.cards)&&
      (!draft.setupDrafts||Object.entries(draft.setupDrafts).every(([name,cards])=>['starter','custom'].includes(name)&&ids(cards)))&&
      (!draft.namedDecks||Array.isArray(draft.namedDecks)&&draft.namedDecks.length===6&&draft.namedDecks.every(slot=>slot===null||slot&&typeof slot.name==='string'&&slot.name.length<=24&&ids(slot.cards)))&&
      (draft.activeDeck==null||Number.isInteger(draft.activeDeck)&&draft.activeDeck>=0&&draft.activeDeck<6)&&
      (draft.soloOpponent===undefined||['linjin','baici','youzhun','lishan'].includes(draft.soloOpponent));
  }
  // 云端只传可移植的成长、牌组和练习记录。旧版原文和设备设置仍留在本机。
  function validCloud(value){
    try{
      return value?.version===1 && C.valid(value.campaign) &&
        Array.isArray(value.mastered) && value.mastered.every(id=>lessons.includes(id)) &&
        value.three && typeof value.three==='object' && !Array.isArray(value.three) &&
        Object.entries(value.three).every(([key,draft])=>threeKeys.slice(0,2).includes(key)&&validThree(key,draft));
    }catch(_){return false;}
  }
  function restore(raw,validate,chooseIncoming){
    var data=parse(raw);
    if(!data||data.format!=='guobao-backup'||![1,2].includes(data.version))throw Error('不是有效的义体过保备份');
    var three=data.version===2&&data.three||{}, keys=Object.keys(three);
    if(!keys.every(k=>threeKeys.includes(k)&&validThree(k,three[k])))throw Error('3D 出阵配置无效');
    if(data.profile && (data.profile.version!==1 || validate && !validate(data.profile)))throw Error('备份中的配置或卡牌无法识别');
    var mastered=data.mastered===undefined?[]:data.mastered;
    if(!Array.isArray(mastered)||!mastered.every(id=>lessons.includes(id)))throw Error('练习记录无法识别');
    if(!data.profile && !data.campaign && !keys.length && !mastered.length && data.campaignRaw==null)throw Error('备份中没有可恢复的档案');
    if(data.campaign && (!C.valid(data.campaign)||C.balance(data.campaign)<0))throw Error('成长备份无效');
    if(data.campaignRaw!=null&&!C.valid(data.campaign))throw Error('这份备份保留的是损坏原文，请选择包含完整成长档案的有效备份');
    var oldRaw=read(LEGACY),incoming=data.legacyRaw;
    if(incoming!=null){var old=parse(oldRaw),next=parse(incoming);if(!next||!Array.isArray(next.owned))throw Error('收藏备份无效');
      if(old&&Array.isArray(old.owned)){
        /* 收藏只合并，避免导入较早备份时丢失新得到的稀有卡。 */
        next=Object.assign({},old,next,{owned:Array.from(new Set(old.owned.concat(next.owned)))});
        next.dust=Math.max(Number(old.dust)||0,Number(next.dust)||0);
        ['wins','firstWin'].forEach(function(key){var merged=Object.assign({},old[key]);Object.keys(next[key]||{}).forEach(function(id){merged[id]=Math.max(Number(merged[id])||0,Number(next[key][id])||0);});next[key]=merged;});
      }
      incoming=JSON.stringify(next);
    }
    /* 单机写入也可能遇到配额；失败时尽力恢复旧值。 */
    var previous=read(KEY),previousCampaign=read(CAMPAIGN),localCampaign=parse(previousCampaign);
    var damaged=previousCampaign!==null&&!C.valid(localCampaign);
    var base=damaged?null:(localCampaign||C.migrate(parse(oldRaw)));
    var conflict=false, candidate=data.campaign || (incoming!=null?C.migrate(parse(incoming)):null);
    var mergedCampaign=candidate?C.merge(base,candidate,function(local,other){
      var detail='两份档案的消费发生冲突。本机 '+C.balance(local)+' 信用点、'+C.owned(local).length+' 种卡；备份 '+C.balance(other)+' 信用点、'+C.owned(other).length+' 种卡。';
      conflict=!!chooseIncoming && chooseIncoming(detail);
      return conflict;
    }):null;
    var rollback=new Map([KEY,LEGACY,CAMPAIGN,RECOVERY,...keys,...mastered.map(lessonKey)].map(k=>[k,read(k)]));
    /* 损坏原文先单独归档，写入失败则停止恢复；不默默清空或覆盖。 */
    try{
      if((damaged||conflict)&&mergedCampaign){var recovery=parse(read(RECOVERY));if(!Array.isArray(recovery))recovery=[];recovery.push({at:new Date().toISOString(),raw:previousCampaign});storage.setItem(RECOVERY,JSON.stringify(recovery));}
      mastered.forEach(id=>storage.setItem(lessonKey(id),'1'));
      if(incoming!=null)storage.setItem(LEGACY,incoming);if(data.profile)storage.setItem(KEY,JSON.stringify(data.profile));keys.forEach(k=>storage.setItem(k,JSON.stringify(three[k])));if(mergedCampaign)storage.setItem(CAMPAIGN,JSON.stringify(mergedCampaign));
    }
    catch(e){for(const [k,value] of rollback){try{if(value===null)storage.removeItem(k);else storage.setItem(k,value);}catch(_){}}throw Error('浏览器无法保存导入档案，请保留备份文件');}
    error='';if(mergedCampaign)campaignError='';return data.profile;
  }
  return {lessonIds:lessons.slice(),trainingRewards,finishTraining,trainingDecks,trainingDeck,validCloud,playerName,rename,masteredLessons:masteredLessons,completeLesson:completeLesson,load:load,save:save,campaign:campaign,updateCampaign:updateCampaign,backup:backup,restore:restore,error:function(){return campaignError||error;}};
});
