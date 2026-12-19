import type {Action,Match,View} from './types';
import type {Encounter} from './setup';

export type StoryRef={hero:string;index:number};
type Fighter={id:string;name:string;art:string};
type Machine=Fighter&{ability:{name:string;text:string};mediaVersion?:string};
type Bout=StoryRef&{npc:number;name:string;line:string;tip:string;opponent:{name:string;id:string}};
declare global {
  interface Window {
    GuobaoStreet:{
      count:number;machines:Machine[];
      story(id:string):{title:string;ending:string};
      resolve(encounter?:Encounter):Bout|null;
      bout(hero:string,index:number):Bout|null;
      choose(match:Match,index:number):Action|null;
      progress(c:unknown,hero:string):number;
    };
  }
}
export function streetBout(encounter:Encounter|undefined, fighters:string[]){
  const stage=window.GuobaoStreet.resolve(encounter);
  return stage&&stage.hero===fighters[0]&&stage.opponent.id===fighters[1]?stage:null;
}
export const machine=(id:string)=>window.GuobaoStreet.machines.find(m=>m.id===id);
export function fighterMedia(id:string,url:string,defaultVersion=''){
  const version=machine(id)?.mediaVersion||defaultVersion;
  return version?url+'?v='+version:url;
}
export const fighterInfo=(id:string):Fighter|undefined=>window.FlowData.fighters.find(f=>f.id===id)||machine(id);
// 网站的菜单使用紧凑图。开赛后只有本局两名拳手需要全尺寸立绘。
export const fightPortrait=(art:string)=>art.replace(/^compact\/(fighter-[\w-]+\.webp)(?:\?.*)?$/,'assets/$1');
export const abilityInfo=(id:string)=>window.GuobaoEngine.abilities[id]||machine(id)?.ability!;

export function streetResult(stage:Bout,view:View,progress:number){
  const panel=document.getElementById('ending-story')!;
  const edit=document.querySelector<HTMLAnchorElement>('#ending-edit')!;
  const again=document.getElementById('ending-again')!;
  const street=window.GuobaoStreet;
  const {index,hero}=stage;
  const story=street.story(hero);
  const won=view.result?.winner===0,final=won&&index===street.count-1;
  const next=street.bout(hero,index+1);
  const heading=panel.querySelector('strong')!,copy=panel.querySelector('p')!;
  heading.textContent=story.title+' · '+(final?'尾声':'第 '+(index+1)+' 战　'+stage.name);
  copy.textContent=final?story.ending:won&&next?'下一站 · '+next.name+'　对阵'+next.opponent.name:stage.tip;
  panel.hidden=false;
  edit.href='three-lab/index.html?menu=challenge&hero='+hero;
  edit.textContent=final?'查看结局':won&&progress===index+1?'前往下一战':'返回赛程';
  edit.classList.toggle('street-next',won);
  again.textContent=won?'重赛本场':'再战本场';
  if(won)again.before(edit);
}
