import { FighterLight } from './fighter-light';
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
  private completed?: () => void;
  private watchdog = 0;
  private pulse?: Animation;
  private transition?: Animation;

  constructor(private light: FighterLight, private board: HTMLElement) {
    this.dialog.querySelector('button')!.onclick = () => this.finish();
    this.dialog.oncancel = event => { event.preventDefault(); this.finish(); };
  }

  play(view: View, done: () => void) {
    this.cancel();
    this.completed = done;
    const {fighters} = view, {winner} = view.result!;
    const winnerName = window.FlowData.fighters.find(f => f.id === fighters[winner])?.name ?? view.names[winner];
    this.caption.querySelector('span')!.textContent = winnerName ?? '';
    this.caption.hidden = true;
    this.scoreStage.hidden = false;
    this.stage.hidden = true;
    this.dialog.dataset.phase = 'scores';
    const [defeat, victory] = this.videos;
    this.dialog.showModal();
    let mediaFailed = false;
    const mediaError = () => {
      mediaFailed = true;
      if (this.dialog.dataset.phase === 'films') this.finish();
    };
    if (winner >= 0) {
      this.videos.forEach((video, index) => {
        video.hidden = index !== 0;
        video.volume = window.GuobaoSound.volume / 100;
        video.muted = !window.GuobaoSound.volume;
        video.onerror = mediaError;
        const role = index === 0 ? 'defeat' : 'victory';
        video.src = 'three-lab/assets/knockout/' + fighters[index === 0 ? 1-winner : winner] + '-' + role + '.mp4';
        video.load();
      });
    }
    const play = async (video: HTMLVideoElement) => {
      clearTimeout(this.watchdog);
      this.watchdog = window.setTimeout(() => this.finish(), 7500);
      try {
        await video.play();
      } catch (error) {
        if (this.completed !== done) return;
        if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') { this.finish(); return; }
        video.muted = true;
        try { await video.play(); } catch { if (this.completed === done) this.finish(); }
      }
    };
    defeat.onended = () => { void play(victory); };
    victory.onplaying = () => { victory.hidden = false; defeat.hidden = true; };
    defeat.ontimeupdate = () => {
      if (defeat.currentTime >= .64 && !this.pulse) {
        this.pulse = this.frame.animate([{opacity:1},{opacity:1}], {duration:360});
        this.light.play({sprite:this.frame, animation:this.pulse, source:fighters[winner], kind:'hit',
          facing:1, frameMs:60, first:0, points:[[50,40,.44],[50,40,.55],[50,40,.33],[50,40,.18],[50,40,.09],[50,40,0]]});
      }
    };
    victory.ontimeupdate = () => {
      const captionTime = victory.duration - Math.min(1.3, victory.duration / 2);
      if (victory.currentTime >= captionTime) this.caption.hidden = false;
    };
    victory.onended = () => {
      this.caption.hidden = false;
      clearTimeout(this.watchdog);
      this.watchdog = window.setTimeout(() => {
        this.transition = this.dialog.animate([{opacity:1}, {opacity:0}], {duration:400, fill:'forwards'});
        this.transition.onfinish = () => this.finish();
      }, 1100);
    };
    void this.scoreCount.play(view).then(async completed => {
      if (!completed || this.completed !== done) return;
      if (winner < 0 || mediaFailed) { this.finish(); return; }
      const flash = this.dialog.querySelector<HTMLElement>('.ko-flash')!;
      this.transition = flash.animate([{opacity:0}, {opacity:.7}], {duration:160, fill:'forwards'});
      try { await this.transition.finished; } catch { return; }
      if (this.completed !== done) return;
      this.transition.cancel();
      this.scoreStage.hidden = true;
      this.stage.hidden = false;
      this.dialog.dataset.phase = 'films';
      this.light.setViewport(this.frame);
      this.transition = flash.animate([{opacity:.7}, {opacity:0}], {duration:550, fill:'forwards'});
      this.stage.animate([{opacity:0}, {opacity:1}], {duration:650, fill:'both'});
      void play(defeat);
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
