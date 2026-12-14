import { FighterLight } from './fighter-light';
import { FighterMoves } from './fighter-moves';
import { ScoreCount } from './score-count';
import type { View } from './types';

// 受击段约 0.68 秒命中。胜者亮相的最后一拍叠加判词。
export class Knockout {
  private dialog = document.querySelector<HTMLDialogElement>('#knockout')!;
  private frame = this.dialog.querySelector<HTMLElement>('.ko-frame')!;
  private videos = Array.from(this.frame.querySelectorAll('video'));
  private caption = this.dialog.querySelector<HTMLElement>('.ko-caption')!;
  private scoreStage = this.dialog.querySelector<HTMLElement>('.score-stage')!;
  private stage = this.dialog.querySelector<HTMLElement>('.ko-stage')!;
  private scoreCount = new ScoreCount(this.scoreStage.querySelector<HTMLElement>('.score-breakdown')!);
  private standin = this.frame.querySelector<HTMLElement>('.ko-standin')!;
  private moves: FighterMoves;
  private completed?: () => void;
  private watchdog = 0;
  private pulse?: Animation;
  private transition?: Animation;

  constructor(private light: FighterLight, private board: HTMLElement) {
    this.moves = new FighterMoves(this.standin,light);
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
    this.dialog.showModal();
    // 计分期间只预取本局两位拳手的片段，任一段出错仍可播放另一段。
    if (winner >= 0) {
      this.videos.forEach((video, index) => {
        video.hidden = index !== 0;
        try { video.volume = window.GuobaoSound.volume / 100; } catch { /* 部分手机只允许系统控制音量。 */ }
        video.muted = !window.GuobaoSound.volume;
        const role = index === 0 ? 'defeat' : 'victory';
        video.src = 'three-lab/assets/knockout/' + fighters[index === 0 ? 1-winner : winner] + '-' + role + '.mp4';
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
    const fighter=window.FlowData.fighters.find(f=>f.id===view.fighters[side])!;
    const video=this.videos[index];
    this.stage.dataset.role=defeat?'defeat':'victory';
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
      this.moves.reset();
      this.standin.hidden=true;
      if(defeat){this.playClip(view,1);return;}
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
        this.standin.querySelector('img')!.src=fighter.art;
        this.moves.sync(fighter.id,1,false);
        void this.moves.play(defeat?'hit':'taunt',view.fighters[winner]);
      }
      later(failed?1800:defeat?350:1100,advance);
    };
    video.onerror=()=>end(true);
    video.onended=()=>end(false);
    video.onplaying=()=>{if(active())later(5000,()=>end(true));};
    video.ontimeupdate=()=>{
      if(!active())return;
      if(defeat && video.currentTime>=.64 && !this.pulse){
        this.caption.hidden=false;
        this.pulse=this.frame.animate([{opacity:1},{opacity:1}],{duration:360});
        this.light.play({sprite:this.frame,animation:this.pulse,source:view.fighters[winner],kind:'hit',
          facing:1,frameMs:60,first:0,points:[[50,40,.44],[50,40,.55],[50,40,.33],[50,40,.18],[50,40,.09],[50,40,0]]});
      }
      if(!defeat && video.currentTime>=video.duration-Math.min(1.3,video.duration/2))this.caption.hidden=false;
    };
    if(video.error){end(true);return;}
    later(1300,()=>end(true));
    void video.play().catch(error=>{
      if(!active())return;
      if(error.name!=='NotAllowedError'){end(true);return;}
      video.muted=true;
      void video.play().catch(()=>end(true));
    });
  }

  finish() {
    const done = this.completed;
    this.cancel();
    done?.();
  }

  cancel() {
    if (!this.completed) return;
    this.completed = undefined;
    this.scoreCount.cancel();
    this.moves.reset();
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
