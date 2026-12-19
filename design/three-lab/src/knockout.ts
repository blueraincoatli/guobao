import {fighterInfo, fightPortrait} from './street';
import {cinema, filmCue} from './fighter-sound';
import { FighterLight } from './fighter-light';
import { standin } from './fighter-duel';
import { ScoreCount } from './score-count';
import type { View } from './types';

// 横竖版按同一条 30 fps 时间线输出。在最后一镜起始后 3 帧叠加判词。
const revealFrames:Record<string,number[]> = {
  linjin:[60,62], baici:[57,59], youzhun:[55,53], lishan:[68,75]
};
const hitTime = 19 / 30;
const victoryHit:Record<string,number>={linjin:38,baici:35,youzhun:31,lishan:43,hongling:19,linghao:19};
const base='three-lab/assets/knockout/';
function highDefinition(video:HTMLVideoElement,portrait:boolean){
  const link=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
  if(link?.saveData||link?.effectiveType?.includes('2g'))return false;
  // 竖屏为 1080p，横屏使用 H.264 High Level 5。老设备直接走保留同一声轨的标准版。
  return portrait||!!video.canPlayType('video/mp4; codecs="avc1.640032, mp4a.40.2"');
}

export class Knockout {
  private dialog = document.querySelector<HTMLDialogElement>('#knockout')!;
  private frame = this.dialog.querySelector<HTMLElement>('.ko-frame')!;
  private videos = Array.from(this.frame.querySelectorAll('video'));
  private caption = this.dialog.querySelector<HTMLElement>('.ko-caption')!;
  private scoreStage = this.dialog.querySelector<HTMLElement>('.score-stage')!;
  private stage = this.dialog.querySelector<HTMLElement>('.ko-stage')!;
  private scoreCount = new ScoreCount(this.scoreStage.querySelector<HTMLElement>('.score-breakdown')!);
  private standin = this.frame.querySelector<HTMLElement>('.ko-standin')!;
  private canvas = document.createElement('canvas');
  private fallbackFrame = 0;
  private completed?: () => void;
  private watchdog = 0;
  private pulse?: Animation;
  private transition?: Animation;

  constructor(private light: FighterLight, private board: HTMLElement) {
    this.canvas.width=896;
    this.canvas.height=896;
    this.standin.append(this.canvas);
    this.dialog.querySelector('button')!.onclick = () => this.finish();
    this.dialog.oncancel = event => { event.preventDefault(); this.finish(); };
  }

  play(view: View, done: () => void, filmsOnly=false) {
    this.cancel();
    this.completed = done;
    const {fighters} = view, {winner} = view.result!;
    this.caption.hidden = true;
    this.scoreStage.hidden = false;
    this.stage.hidden = true;
    this.dialog.dataset.phase = 'scores';
    cinema('scores');
    this.dialog.showModal();
    const portrait = matchMedia('(orientation:portrait)').matches;
    this.stage.dataset.framing = portrait?'portrait':'landscape';
    // 计分期间只预取本局两位拳手的片段，任一段出错仍可播放另一段。
    if (winner >= 0) {
      this.videos.forEach((video, index) => {
        video.hidden = index !== 0;
        try { video.volume = window.GuobaoSound.volume / 100; } catch { /* 部分手机只允许系统控制音量。 */ }
        delete video.dataset.autoplayMuted;
        video.muted = !window.GuobaoSound.volume||document.hidden;
        const role = index === 0 ? 'defeat' : 'victory';
        const id = fighters[index === 0 ? 1-winner : winner];
        const clip=(portrait?'portrait/':'')+id+'-'+role+'.mp4?v=ring1';
        const high=highDefinition(video,portrait);
        video.dataset.fallback=high?base+clip:'';
        video.src=base+(high?'hd/':'')+clip;
        video.load();
      });
    }
    const showFilms=()=>{
      this.scoreStage.hidden=true;
      this.stage.hidden=false;
      this.dialog.dataset.phase='films';
      this.light.setViewport(this.frame);
      this.playClip(view,0);
    };
    if(filmsOnly && winner>=0){showFilms();return;}
    void this.scoreCount.play(view).catch(error=>{
      console.warn('计分演出中断，继续显示比赛结果',error);
      return true;
    }).then(completed => {
      if (!completed || this.completed !== done) return;
      if (winner < 0) { this.finish(); return; }
      const flash = this.dialog.querySelector<HTMLElement>('.ko-flash')!;
      this.transition = flash.animate([{opacity:0}, {opacity:.7}], {duration:160, fill:'forwards'});
      // 不依赖手机浏览器的动画完成事件切换场景。
      this.watchdog=window.setTimeout(()=>{
        if(this.completed!==done)return;
        this.transition?.cancel();
        this.transition = flash.animate([{opacity:.7}, {opacity:0}], {duration:350, fill:'forwards'});
        showFilms();
      },160);
    });
  }

  private playClip(view:View, index:0|1) {
    const done=this.completed, winner=view.result!.winner;
    const defeat=index===0, side=defeat ? 1-winner : winner;
    const fighter=fighterInfo(view.fighters[side])!;
    const video=this.videos[index];
    this.stage.dataset.role=defeat?'defeat':'victory';
    cinema(defeat?'defeat':'victory');
    this.caption.hidden=true;
    this.caption.querySelector('strong')!.textContent=defeat?'DEFEAT':'WINNER';
    const who=view.online ? (view.seat===side?'你':'对手') : (side===0?'左席':'右席');
    this.caption.querySelector('span')!.textContent=who+' · '+fighter.name+(defeat?' 落败':' 胜出');
    this.videos.forEach(v=>v.hidden=v!==video);
    let settled=false;
    const active=()=>this.completed===done && !settled;
    const later=(ms:number, fn:()=>void)=>{
      clearTimeout(this.watchdog);
      this.watchdog=window.setTimeout(()=>{if(this.completed===done)fn();},ms);
    };
    const advance=()=>{
      this.resetStandin();
      this.standin.hidden=true;
      if(defeat){this.playClip(view,1);return;}
      cinema('outro');
      this.transition=this.dialog.animate([{opacity:1},{opacity:0}],{duration:400,fill:'forwards'});
      later(400,()=>this.finish());
    };
    const end=(failed:boolean)=>{
      if(!active())return;
      settled=true;
      this.caption.hidden=false;
      if(failed){
        // 手机禁播、断网或解码失败时复用棋盘动作，避免黑屏或跳过另一方。
        video.pause();
        video.hidden=true;
        this.standin.hidden=false;
        this.standin.querySelector('img')!.src=fightPortrait(fighter.art);
        this.playStandin(fighter.id, defeat);
      }
      later(failed?1800:defeat?350:1100,advance);
    };
    video.onended=()=>end(false);
    video.onplaying=()=>{if(active())later(6200,()=>end(true));};
    const reveal = (revealFrames[fighter.id]?.[index] ?? 60) / 30;
    const impact=defeat?hitTime:(victoryHit[fighter.id]??19)/30;
    let struck=false;
    const cue = (time:number) => {
      if (!active()) return;
      if(!struck && time+.001>=impact){struck=true;filmCue('impact')}
      if(this.caption.hidden && time+.001 >= reveal){this.caption.hidden=false;filmCue('reveal')}
      if (defeat && time+.001 >= hitTime && !this.pulse) {
        this.pulse=this.frame.animate([{opacity:1},{opacity:1}],{duration:360});
        this.light.play({sprite:this.frame,animation:this.pulse,source:view.fighters[winner],kind:'hit',
          facing:1,frameMs:60,first:0,points:[[50,40,.44],[50,40,.55],[50,40,.33],[50,40,.18],[50,40,.09],[50,40,0]]});
      }
    };
    // timeupdate 在部分手机上每秒只有四次，优先使用实际呈现帧的时间。
    video.ontimeupdate=()=>cue(video.currentTime);
    if (typeof video.requestVideoFrameCallback==='function') {
      const onFrame=(_:number, frame:VideoFrameCallbackMetadata)=>{
        if (!active()) return;
        cue(frame.mediaTime);
        if (frame.mediaTime<reveal) video.requestVideoFrameCallback(onFrame);
      };
      video.requestVideoFrameCallback(onFrame);
    }
    let attempt=0;
    const fail=()=>{
      if(!active())return;
      const fallback=video.dataset.fallback;
      if(!fallback||video.currentTime>0){end(true);return;}
      video.dataset.fallback='';
      video.src=fallback;
      video.load();
      start();
    };
    const start=()=>{
      const version=++attempt;
      later(4000,fail);
      void video.play().catch(error=>{
        if(!active()||version!==attempt)return;
        if(error.name!=='NotAllowedError'){fail();return;}
        video.muted=true;
        video.dataset.autoplayMuted='';
        void video.play().catch(()=>{if(version===attempt)fail()});
      });
    };
    video.onerror=fail;
    if(video.error)fail();else start();
  }

  private resetStandin(){
    cancelAnimationFrame(this.fallbackFrame);
    delete this.standin.dataset.move;
    this.canvas.hidden=true;
  }

  private playStandin(id:string,defeat:boolean){
    this.resetStandin();
    const g=this.canvas.getContext('2d');
    if (!g || !standin(g,id,defeat,0)) return;
    this.standin.dataset.move=defeat?'hit':'taunt';
    this.canvas.hidden=false;
    const start=performance.now();
    const show=(now:number)=>{
      const elapsed=Math.max(0, (now-start)/1500);
      standin(g,id,defeat,elapsed);
      if (elapsed<1) this.fallbackFrame=requestAnimationFrame(show);
    };
    this.fallbackFrame=requestAnimationFrame(show);
  }

  finish() {
    const done = this.completed;
    this.cancel();
    done?.();
  }

  cancel() {
    if (!this.completed) return;
    this.completed = undefined;
    cinema(null);
    this.scoreCount.cancel();
    this.resetStandin();
    this.standin.hidden=true;
    clearTimeout(this.watchdog);
    this.pulse?.cancel();
    this.pulse = undefined;
    this.transition?.cancel();
    this.transition = undefined;
    this.stage.getAnimations().forEach(animation => animation.cancel());
    this.dialog.querySelector('.ko-flash')!.getAnimations().forEach(animation => animation.cancel());
    for (const video of this.videos) {
      video.onerror = video.onplaying = video.ontimeupdate = video.onended = null;
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    this.light.setViewport(this.board);
    this.dialog.close();
  }
}
