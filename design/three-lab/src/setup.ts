import { warmLineup } from './battle-loading';
import {readSolo} from './solo-save';
import {showLogs} from './match-log';
import { showBootCover } from './boot-cover';
import type { Side } from './types';

export const reviewHand=[true,true];
export type PlayMode = 'solo' | 'shared' | 'challenge';
export interface Encounter {npc:number; campaign:boolean;solo?:boolean;story?:import('./street').StoryRef}
export interface Lineup { fighter: string; cards: string[] }
interface Draft extends Lineup {
  deck: string;
  setupCustom: boolean;
  setupInitialized: boolean;
  setupDrafts: Record<string,string[]>;
  namedDecks: Array<{name:string;cards:string[]}|null>;
  activeDeck: number | null;
  soloOpponent: string;
}
interface Display { background:string; reducedMotion:boolean }
const key = (side: Side) => 'guobao_three_lineup_' + side;
function read(key:string) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
export function bindMotionSetting() {
  const input=document.querySelector<HTMLInputElement>('#motion')!;
  const key='guobao_three_display';
  input.checked=read(key)?.reducedMotion===true;
  input.addEventListener('change',()=>{
    try {
      localStorage.setItem(key,JSON.stringify({background:'alley',...read(key),reducedMotion:input.checked}));
    } catch { /* 本机存储不可用时，仍保留本局选择。 */ }
  });
}
function draft(side: Side): Draft {
  const base: Draft = {fighter:side ? 'baici' : 'linjin',cards:window.GuobaoCampaign.starter.slice(),
    deck:'starter',setupInitialized:true,setupCustom:false,setupDrafts:{},namedDecks:Array(6).fill(null),activeDeck:null,soloOpponent:'baici'};
  const saved = read(key(side));
  const knownCards = (ids:unknown): ids is string[] => Array.isArray(ids) && ids.length <= 15 &&
    ids.every(id => typeof id === 'string' && Object.hasOwn(window.GuobaoEngine.cards,id));
  if (!saved || !window.FlowData.fighters.some(f => f.id === saved.fighter) || !knownCards(saved.cards)) return base;
  const drafts: Record<string,string[]> = {};
  for (const [name,cards] of Object.entries(saved.setupDrafts || {})) {
    if (['starter','custom'].includes(name) && knownCards(cards)) drafts[name] = cards;
  }
  const namedDecks=base.namedDecks.map((_,i)=>{
    const slot=saved.namedDecks?.[i];
    return slot && typeof slot.name==='string' && knownCards(slot.cards) ? {name:slot.name.slice(0,24),cards:slot.cards} : null;
  });
  const activeDeck=Number.isInteger(saved.activeDeck) && namedDecks[saved.activeDeck] ? saved.activeDeck : null;
  const soloOpponent=window.FlowData.fighters.some(f=>f.id===saved.soloOpponent)?saved.soloOpponent:base.soloOpponent;
  return {...base, fighter:saved.fighter, cards:saved.cards, setupCustom:saved.setupCustom === true, setupDrafts:drafts,namedDecks,activeDeck,soloOpponent};
}
export function lineup(side: Side): Lineup {
  const saved = draft(side);
  return {fighter:saved.fighter,cards:window.GuobaoEngine.validateDeck(saved.cards).valid ? saved.cards : window.GuobaoCampaign.starter.slice()};
}
async function createRoom() {
  const response = await fetch('/api/rooms', {method:'POST', headers:{'Content-Type':'application/json'}, body:'{}'});
  const room = await response.json();
  if (!response.ok) throw Error(room.error || '创建客厅失败');
  sessionStorage.setItem('guobao_three_host_' + room.roomId, JSON.stringify(room));
  location.assign('three-lab/index.html?room=' + encodeURIComponent(room.roomId) + '&role=host');
}
export function setup(onStart:(mode:PlayMode, teams:Lineup[], encounter?:Encounter) => void, roomPlayer?:(team:Lineup,ranked:boolean) => void, playerSeat:Side = 0, openAfter=Promise.resolve(), online=false, roomNumber='', onRoom?:(url:URL)=>void) {
  const dialog = document.querySelector<HTMLDialogElement>('#setup')!;
  const frame = document.createElement('iframe');
  frame.title = roomPlayer ? (playerSeat ? '右席' : '左席') + '赛前装配' : '后巷首页与赛前装配';
  const savedPage = history.state?.threeSetup;
  const params = new URLSearchParams(location.search), edit=params.get('edit');
  const menu=savedPage?.route || params.get('menu');
  const route = roomPlayer || edit ? 'setup' : ['setup','challenge','collection','practice'].includes(menu) ? menu : 'home';
  const mode = roomPlayer ? 'room' : (edit || savedPage?.mode) === 'shared' ? 'pvp' : 'ai';
  const display:Display = read('guobao_three_display') || {background:'alley',reducedMotion:false};
  const entry = {
    showLogs,
    replayIntro:roomPlayer?undefined:()=>showBootCover('play',()=>{},()=>{}),
    warmLineup(cards:string[],fighter:string,reduced:boolean){
      warmLineup(cards.slice(),fighter,reduced);
    },
    enterRoom:onRoom && document.documentElement.hasAttribute('data-hosted') ? (url:URL)=>{
      if(url.origin!==location.origin || url.pathname!=='/three-lab/index.html' || !url.searchParams.has('room'))return;
      dialog.close();
      frame.remove();
      onRoom(url);
    } : undefined,
    ready(){opening.remove();performance.mark('guobao-menu-ready');},
    storyHero:route==='challenge'?params.get('hero'):null,
    mode, playerSeat, online, roomNumber, ranked:false, reviewHand, rewardCard:params.get('card'), canContinue:!!readSolo(), continueGame:()=>location.assign('three-lab/index.html?continue=1'), side:mode === 'pvp' && savedPage?.side === 1 ? 1 : 0,
    load:draft, display, createRoom, resume:route==='setup' && !roomPlayer ? savedPage?.encounter : null,
    remember(route:string, mode:string, side:number, encounter?:Encounter) {
      if (!roomPlayer) history.replaceState({...history.state,threeSetup:{route,mode:mode === 'pvp' ? 'shared' : 'solo',side,encounter}},'');
    },
    save(side:Side, team:Draft, settings:Display) {
      try {
        localStorage.setItem(key(side),JSON.stringify(team));
        if (display.background !== settings.background || display.reducedMotion !== settings.reducedMotion) {
          localStorage.setItem('guobao_three_display',JSON.stringify(settings));
          Object.assign(display,settings);
          (window as Window & {GuobaoGlitch?:{refresh():void}}).GuobaoGlitch?.refresh();
        }
        return true;
      } catch { return false; }
    },
    leave() { location.assign('three-lab/index.html?menu=home'); },
    practice(id:string,slot?:string,fighter?:string) {
      const item=window.GuobaoEngine.training.find(x=>x.id===id);
      if(!item)return;
      const query=new URLSearchParams({scenario:id});
      if(item.kind==='map'&&slot)query.set('slot',slot);
      if(fighter)query.set('fighter',fighter);
      location.assign('three-lab/index.html?'+query);
    },
    finish(mode:string, lineups:Lineup[], settings:Display, encounter?:Encounter) {
      const teams = lineups.map(team => ({fighter:team.fighter,cards:[...team.cards]}));
      document.querySelector<HTMLInputElement>('#motion')!.checked = settings.reducedMotion;
      document.querySelector<HTMLSelectElement>('#background')!.value = settings.background === 'abstract' ? 'industrial' : 'alley';
      if (roomPlayer) roomPlayer(teams[0],entry.ranked); else onStart(encounter&&!encounter.solo ? 'challenge' : mode === 'pvp' ? 'shared' : 'solo',teams,encounter);
      dialog.close(); frame.remove();
      if (!roomPlayer) history.replaceState({...history.state,threeSetup:null},'');
    }
  };
  Object.assign(frame,{threeSetup:entry});
  const menuPage = dialog.dataset.menuPage || 'index.html';
  frame.src = menuPage + '?ui=three#' + route;
  const opening=document.createElement('div');
  opening.className='loading-curtain';
  opening.innerHTML='<div class="loading-readout"><progress aria-label="页面载入进度"></progress></div>';
  frame.addEventListener('load',()=>{
    delete document.documentElement.dataset.introReduced;
    opening.remove();
    if(route==='home' && params.get('ladder')==='1')frame.contentDocument?.querySelector<HTMLButtonElement>('[data-record-book]')?.click();
  },{once:true});
  dialog.replaceChildren(frame,opening);
  dialog.oncancel = event => event.preventDefault();
  // 首页可在开场播放时载入，键盘与触摸焦点在开场结束后再交给它。
  void openAfter.then(()=>dialog.showModal());
}
