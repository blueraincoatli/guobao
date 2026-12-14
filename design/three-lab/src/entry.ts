import { setup, type PlayMode, type Lineup, type Encounter } from './setup';
import { readSolo } from './solo-save';
import { RoomSession } from './room';
import { finishLoading, warmOpening } from './battle-loading';
import { showBootCover } from './boot-cover';

export interface Launch {
  room?: RoomSession;
  mode?: PlayMode;
  teams: Lineup[];
  encounter?: Encounter;
  resume: ReturnType<typeof readSolo>;
}

async function launch() {
  const params = new URLSearchParams(location.search);
  const state: Launch = {teams:[],resume:null};
  if (!params.has('room') && params.has('continue') && (state.resume=readSolo())) {
    const {mode,teams,encounter}=state.resume;
    Object.assign(state,{mode,teams,encounter});
  }
  if (!state.mode && !params.has('room') && !params.has('scenario') && !params.has('bay')) {
    const replay=params.get('intro')==='1';
    // 新窗口可能继承来源标签页的 sessionStorage。只按本次导航判断是否播放。
    const navigation = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
    const playIntro = replay || (navigation !== 'reload' && navigation !== 'back_forward' &&
      !['edit','menu','ladder','continue'].some(key=>params.has(key)) && !history.state?.threeSetup?.route);
    let started=false, scheduled=false, entered=false;
    const load=()=>{
      if(started)return;
      started=true;
      void import('./main').catch(()=>{});
    };
    const schedule=()=>{
      if(scheduled)return;
      scheduled=true;
      load();
      const warm=()=>{
        if(entered || document.hidden)return;
        void import('./main').then(game=>{
          if(!entered) return game.preloadGraphics();
        }).catch(()=>{}); // A failed speculative load can still use the normal battle fallback.
      };
      if(window.requestIdleCallback) window.requestIdleCallback(warm,{timeout:1200});
      else window.setTimeout(warm,150);
    };
    const intro=playIntro ? showBootCover(replay,load,schedule) : Promise.resolve();
    warmOpening();
    void intro.then(schedule);
    await new Promise<void>(resolve=>setup((mode,teams,encounter)=>{
      Object.assign(state,{mode,teams,encounter});
      resolve();
    },undefined,0,intro,false,'',url=>{
      history.pushState(null,'',url);
      window.addEventListener('popstate',()=>location.reload(),{once:true});
      resolve();
    }));
    entered=true;
  }
  const current=new URLSearchParams(location.search);
  if (current.has('room')) {
    const room = state.room = new RoomSession(current);
    window.addEventListener('pagehide',()=>room.client.close(),{once:true});
    window.ThreeLab = {getView:()=>room.view,getPublicView:()=>room.publicView,ready:false};
  }
  const game = await import('./main');
  await game.init(state);
}

launch().catch(error=>{
  for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) dialog.close();
  finishLoading();
  const reload=document.getElementById('reload-game')!;
  reload.hidden=false;
  reload.onclick=()=>location.reload();
  document.getElementById('fallback-message')!.textContent=error.message || '此设备暂不能创建 WebGL2 画面。';
  document.getElementById('fallback')!.hidden=false;
});
