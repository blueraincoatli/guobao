import type {Action,Match,Side} from './types';
import type {Encounter,Lineup} from './setup';

const key='guobao_three_active_v1';
interface Saved {
  version:1; id:string; seed:number; mode:'solo'|'challenge'; teams:Lineup[]; encounter?:Encounter;
  actions:Array<[Side,Action]>;
}
export function readSolo():Saved|null{
  try{
    const s=JSON.parse(localStorage.getItem(key)||'null');
    if(s?.version!==1 || !['solo','challenge'].includes(s.mode) || !Number.isInteger(s.seed) ||
      !/^gb-[a-z0-9-]+$/.test(s.id) || s.teams?.length!==2 || !s.teams.every((t:Lineup)=>window.GuobaoEngine.validateDeck(t.cards).valid) ||
      !Array.isArray(s.actions) || (s.mode==='challenge' && !window.GuobaoChallenges[s.encounter?.npc]))return null;
    return s;
  }catch{return null;}
}
export function forgetSolo(id:string){
  try{if(readSolo()?.id===id)localStorage.removeItem(key);}catch{/* Storage may be disabled. */}
}
export function soloMatch(mode:Saved['mode'],teams:Lineup[],encounter?:Encounter,saved?:Saved){
  const seed=saved?.seed??crypto.getRandomValues(new Uint32Array(1))[0];
  const match=window.GuobaoEngine.create({seed,matchId:saved?.id,names:[window.GuobaoProfile.playerName(0),'电脑'],fighters:teams.map(t=>t.fighter),decks:teams.map(t=>t.cards)});
  const journal:Saved=saved??{version:1,id:match.view(-1).id,seed,teams,mode,encounter,actions:[]};
  for(const [seat,action] of journal.actions){
    const result=match.act(seat,action);
    if(!result.ok)throw Error('无法恢复上局的行动记录');
    if(result.motion)match.finish();
  }
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(journal));}catch{
    const status=document.querySelector('#save-status');if(status)status.textContent='本机无法保存本局进度';
  }};
  const tracked:Match={...match,act(seat,action,revision){
    const result=match.act(seat,action,revision);
    if(result.ok){journal.actions.push([seat as Side,action]);persist();}
    return result;
  }};
  persist();
  return tracked;
}
