import {fighterInfo} from './street';
import type { View } from './types';

export function renderScores(root: HTMLElement, view: View) {
  root.innerHTML = '<div class="score-names"><span></span><span></span></div>' +
    view.lanes.map((lane, row) => {
      const winner = lane[0] === lane[1] ? -1 : lane[0] > lane[1] ? 0 : 1;
      return '<div class="score-row" data-row="' + row + '"><span class="score-route">' +
        ['上路', '中路', '下路'][row] + '</span>' +
        lane.map((power, side) => '<div class="score-side' + (winner === side ? ' is-won' : '') +
          '"><b>' + power + '</b><small>计入 <em>+' + (winner === side ? power : 0) +
          '</em></small></div>').join('<span class="score-versus" aria-hidden="true">/</span>') +
        (winner < 0 ? '<span class="score-tie">平路，双方计入 0</span>' : '') + '</div>';
    }).join('') + '<div class="score-total"><span class="score-route">总分</span><b data-total="0">' +
    view.result!.total[0] + '</b><span aria-hidden="true">/</span><b data-total="1">' +
    view.result!.total[1] + '</b></div>';
  root.querySelectorAll<HTMLElement>('.score-names span').forEach((label, side) => {
    const fighter=fighterInfo(view.fighters[side])?.name;
    label.textContent = fighter ?? view.names[side];
    if(view.names[side] && view.names[side]!==fighter){
      const player=document.createElement('small');
      player.textContent=view.names[side];
      label.append(player);
    }
  });
}

export class ScoreCount {
  private next?: (completed: boolean) => void;

  constructor(private root: HTMLElement) {}

  async play(view: View): Promise<boolean> {
    this.cancel();
    renderScores(this.root, view);
    this.root.classList.add('is-counting');
    const rows = Array.from(this.root.querySelectorAll<HTMLElement>('.score-row'));
    const totals = Array.from(this.root.querySelectorAll<HTMLElement>('[data-total]'));
    rows.forEach(row => row.dataset.pending = 'true');
    totals.forEach(total => total.textContent = '0');
    const sum = [0, 0];
    if (!await this.step(450)) return false;
    for (const [index, row] of rows.entries()) {
      row.dataset.pending = 'false';
      row.dataset.active = 'true';
      if (!await this.step(650)) return false;
      const lane = view.lanes[index], previous = sum.slice();
      const winner = lane[0] === lane[1] ? -1 : lane[0] > lane[1] ? 0 : 1;
      if (winner >= 0) {
        sum[winner] += lane[winner];
        try { window.GuobaoSound.play('up'); } catch { /* 手机音频中断不能阻塞计分。 */ }
      }
      row.classList.add('is-banked');
      if (!await this.step(600, progress => {
        totals.forEach((total, side) => {
          total.textContent = String(Math.round(previous[side] + (sum[side] - previous[side]) * progress));
        });
      })) return false;
      delete row.dataset.active;
    }
    this.root.classList.add('is-totalled');
    return this.step(1350);
  }

  private step(duration: number, update?: (progress: number) => void): Promise<boolean> {
    return new Promise(resolve => {
      // 帧回调只补间数字。前台计时独立推进，省电模式丢帧也能切到下一幕。
      let remaining=duration, started=0, timer=0, frame=0;
      const stop=()=>{
        clearTimeout(timer);
        cancelAnimationFrame(frame);
      };
      const complete=(finished:boolean)=>{
        stop();
        document.removeEventListener('visibilitychange',visibility);
        this.next=undefined;
        if(finished)update?.(1);
        resolve(finished);
      };
      const tick=()=>{
        const left=Math.max(0,remaining-(performance.now()-started));
        update?.(1-(left/duration)**3);
        if(left>0)frame=requestAnimationFrame(tick);
      };
      const visibility=()=>{
        stop();
        if(document.hidden){
          remaining=Math.max(0,remaining-(performance.now()-started));
          return;
        }
        started=performance.now();
        timer=window.setTimeout(()=>complete(true),remaining);
        if(update)frame=requestAnimationFrame(tick);
      };
      this.next=complete;
      document.addEventListener('visibilitychange',visibility);
      if(!document.hidden)visibility();
    });
  }

  cancel() {
    this.next?.(false);
    this.next = undefined;
    this.root.classList.remove('is-totalled');
    this.root.classList.remove('is-counting');
  }
}
