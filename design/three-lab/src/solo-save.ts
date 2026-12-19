import type {Action,Match,Side} from './types';
import {streetBout} from './street';
import type {Encounter,Lineup} from './setup';
import {archiveLog,describeStep,type ArtSample,type ArtStatus} from './match-log';

const key='guobao_three_active_v1';
export interface Saved {
  version:1; id:string; seed:number; mode:'solo'|'challenge'; teams:Lineup[]; encounter?:Encounter;
  actions:Array<[Side,Action & {rulesVersion?:string}]>;
  art?:Record<number,ArtSample>;
}
export function readSolo():Saved|null{
  try{
    const s=JSON.parse(localStorage.getItem(key)||'null');
    if(s?.version!==1 || !['solo','challenge'].includes(s.mode) || !Number.isInteger(s.seed) ||
      !/^gb-[a-z0-9-]+$/.test(s.id) || s.teams?.length!==2 || !s.teams.every((t:Lineup)=>window.GuobaoEngine.validateDeck(t.cards).valid) ||
      !Array.isArray(s.actions) || (s.encounter?.story
        ? s.mode!=='challenge'||!streetBout(s.encounter,s.teams.map((team:Lineup)=>team.fighter))
        : s.mode==='challenge' && !window.GuobaoChallenges[s.encounter?.npc]))return null;
    return s;
  }catch{return null;}
}
export function forgetSolo(id:string){
  try{if(readSolo()?.id===id)localStorage.removeItem(key);}catch{/* Storage may be disabled. */}
}
export function soloMatch(mode:Saved['mode'],teams:Lineup[],artStatus:(id:string)=>ArtStatus,encounter?:Encounter,saved?:Saved){
  const seed=saved?.seed??crypto.getRandomValues(new Uint32Array(1))[0];
  const fighters=teams.map(t=>t.fighter);
  const stage=mode==='challenge'?streetBout(encounter,fighters):null;
  const match=window.GuobaoEngine.create({seed,street:!!stage,matchId:saved?.id,names:[window.GuobaoProfile.playerName(0),stage?.name||'电脑'],fighters,decks:teams.map(t=>t.cards)});
  const journal:Saved=saved??{version:1,id:match.view(-1).id,seed,teams,mode,encounter,actions:[]};
  const steps:ReturnType<typeof describeStep>[]=[];
  const art=journal.art??={};
  let restoring=true;
  let pending:(()=>void)|undefined;
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(journal));}catch{
    const status=document.querySelector('#save-status');if(status)status.textContent='本机无法保存本局进度';
  }};
  function apply(index:number,seat:Side,action:Action,revision?:number){
    const before=match.view(-1);
    const result=restoring?match.restoreAction(seat,action):match.act(seat,action,revision);
    if(!result.ok)return result;
    if(!restoring)journal.actions.push([seat,['place','ability'].includes(action.type)?{...action,rulesVersion:before.rulesVersion}:action]);
    const cid=result.motion?.preview.placement!=null?result.motion.placement.cid:undefined;
    if(cid && !restoring)art[index]={start:artStatus(cid)};
    const settle=()=>{
      if(cid && !restoring)art[index].end=artStatus(cid);
      const after=match.view(-1);
      if(before.phase==='playing')steps.push(describeStep(index,before,after,seat,action,result.motion));
      if(after.phase==='ended')archiveLog(journal,steps,after);
    };
    if(result.motion)pending=settle;
    else settle();
    if(!restoring)persist();
    return result;
  }
  const tracked:Match={...match,
    act:(seat,action,revision)=>apply(journal.actions.length,seat as Side,action,revision),
    finish(){
      const result=match.finish();
      pending?.();pending=undefined;
      if(!restoring)persist();
      return result;
    }
  };
  journal.actions.forEach(([seat,action],index)=>{
    const result=apply(index,seat,action);
    if(!result.ok)throw Error('无法恢复上局的行动记录');
    if(result.motion)tracked.finish();
  });
  restoring=false;
  persist();
  return tracked;
}
