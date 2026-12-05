/* 本机档案独立于旧版存档；备份同时带上旧收藏原文。 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else {var storage;try{storage=root.localStorage;}catch(_){}root.GuobaoProfile=factory(storage);}})(typeof globalThis!=='undefined'?globalThis:this,function(storage){
  'use strict';
  var KEY='guobao_profile_v1',LEGACY='starlane_save_v1',CAMPAIGN='guobao_campaign_v1',error='';
  var C=typeof module==='object'&&module.exports?require('./campaign.js'):globalThis.GuobaoCampaign;
  function campaign(){var c=parse(read(CAMPAIGN));if(c){if(!C.valid(c))throw Error('成长档案无法识别，请先导出备份');return c;}var raw=read(LEGACY);c=C.migrate(parse(raw));try{if(!read('guobao_before_campaign_v1'))storage.setItem('guobao_before_campaign_v1',JSON.stringify({profileRaw:read(KEY),legacyRaw:raw}));storage.setItem(CAMPAIGN,JSON.stringify(c));}catch(e){error='成长档案保存失败，请先导出备份';}return c;}
  function updateCampaign(fn){var c=campaign(),result=fn(c);try{storage.setItem(CAMPAIGN,JSON.stringify(c));}catch(e){throw Error('本机保存失败，本次操作未完成');}return result;}
  function read(key){try{return storage.getItem(key);}catch(e){error='浏览器禁止保存，请导出备份。';return null;}}
  function parse(raw){try{return raw?JSON.parse(raw):null;}catch(e){return null;}}
  function load(){var p=parse(read(KEY));return p&&p.version===1&&p.lineups&&Array.isArray(p.lineups)?p:null;}
  function save(value){
    try{storage.setItem(KEY,JSON.stringify(Object.assign({},value,{version:1,savedAt:new Date().toISOString()})));error='';return true;}
    catch(e){error='本机保存失败，请导出备份。';return false;}
  }
  function backup(){return JSON.stringify({format:'guobao-backup',version:1,exportedAt:new Date().toISOString(),profile:load(),legacyRaw:read(LEGACY),campaign:parse(read(CAMPAIGN)),migrationRaw:read('guobao_before_campaign_v1')},null,2);}
  function restore(raw,validate){
    var data=parse(raw);
    if(!data||data.format!=='guobao-backup'||data.version!==1||!data.profile||data.profile.version!==1)throw Error('不是有效的义体过保备份');
    if(validate&&!validate(data.profile))throw Error('备份中的配置或卡牌无法识别');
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
    var previous=read(KEY),previousCampaign=read(CAMPAIGN);
    var mergedCampaign=data.campaign?C.merge(previousCampaign?parse(previousCampaign):campaign(),data.campaign):(incoming!=null?C.merge(previousCampaign?parse(previousCampaign):campaign(),C.migrate(parse(incoming))):null);
    try{if(incoming!=null)storage.setItem(LEGACY,incoming);storage.setItem(KEY,JSON.stringify(data.profile));if(mergedCampaign)storage.setItem(CAMPAIGN,JSON.stringify(mergedCampaign));}
    catch(e){try{if(previousCampaign==null)storage.removeItem(CAMPAIGN);else storage.setItem(CAMPAIGN,previousCampaign);if(oldRaw==null)storage.removeItem(LEGACY);else storage.setItem(LEGACY,oldRaw);if(previous==null)storage.removeItem(KEY);else storage.setItem(KEY,previous);}catch(_){}throw Error('浏览器无法保存导入档案，请保留备份文件');}
    error='';return data.profile;
  }
  return {load:load,save:save,campaign:campaign,updateCampaign:updateCampaign,backup:backup,restore:restore,error:function(){return error;}};
});
