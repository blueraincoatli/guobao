import { FighterLight, type LightPoint } from './fighter-light';

type Move = 'idle' | 'attack' | 'hit' | 'taunt';

// 拳架首帧在 1024 方形画布里的中心、鞋底及身高。四种动作共用同一坐标系。
const guards: Record<string, [number, number, number]> = {
  linjin: [405, 974, 890], baici: [680, 960, 880],
  youzhun: [406, 990, 932], lishan: [619, 966, 888],
};
// 待机图集全部37帧的可见边界。每段为身高的1/12，由鞋底向头部排列，数值为距站姿中心的比例。
export const idleOutlines:Record<string,{left:number[];right:number[]}> = {
  linjin:{
    left:[.272,.254,.254,.257,.244,.223,.198,.216,.239,.239,.175,.144],
    right:[.274,.220,.194,.194,.148,.145,.112,.153,.158,.171,.171,.048],
  },
  baici:{
    left:[.214,.203,.177,.167,.131,.112,.115,.177,.183,.149,.110,.107],
    right:[.214,.203,.146,.149,.141,.131,.128,.144,.167,.164,.089,.066],
  },
  youzhun:{
    left:[.261,.254,.237,.229,.205,.187,.158,.187,.219,.214,.185,.094],
    right:[.258,.197,.206,.216,.219,.211,.199,.216,.229,.226,.221,.172],
  },
  lishan:{
    left:[.228,.192,.197,.187,.177,.184,.164,.195,.200,.174,.135,.092],
    right:[.229,.180,.185,.172,.157,.162,.134,.193,.196,.180,.172,.064],
  },
};
const duration = { idle: 3050, attack: 1300, hit: 1300, taunt: 3050 };
// 7 列 6 行图集，原片每两帧取一帧，最后一格停留一个采样间隔。
const frames = Array.from({length: 37}, (_, i) => ({
  backgroundPosition: (i % 7) * 100 / 6 + '% ' + Math.floor(i / 7) * 20 + '%',
  offset: i / 37, easing: 'steps(1, end)',
}));
frames.push({...frames[36], offset: 1});

// 逐帧标记攻击图集上的拳峰（白瓷为靴尖）。坐标以单帧宽高的百分比表示。
type StrikeTrack = { first: number; points: LightPoint[] };
const strikes: Record<string, StrikeTrack> = {
  linjin: { first: 12, points: [
    [47, 25, .26], [49, 24, .58], [64, 20, .90], [71, 20, 1],
    [71, 20, 1], [71, 20, .98], [70, 21, .94], [70, 21, .87],
    [70, 21, .76], [70, 21, .63], [70, 21, .48], [70, 21, .32], [70, 21, .16],
  ] },
  baici: { first: 13, points: [
    [73, 67, .26], [48, 49, .56], [12, 25, .85], [9, 10, 1],
    [9, 11, 1], [9, 13, .98], [8, 13, .91], [8, 13, .82],
    [9, 30, .64], [35, 60, .43], [64, 77, .20],
  ] },
  youzhun: { first: 13, points: [
    [25, 29, .38], [60, 18, .78], [78, 17, .95], [77, 18, 1],
    [77, 18, 1], [77, 18, .98], [77, 18, .92], [77, 18, .82],
    [73, 18, .67], [62, 21, .45], [52, 24, .22],
  ] },
  lishan: { first: 12, points: [
    [51, 24, .36], [28, 21, .84], [28, 21, 1], [28, 21, .95],
    [28, 21, 1], [28, 21, .98], [30, 22, .93], [30, 22, .88],
    [30, 22, .77], [30, 22, .65], [32, 22, .49], [37, 22, .32], [49, 24, .15],
  ] },
};

const chest: Record<string,number> = {linjin:38, baici:64, youzhun:38, lishan:61};
const impactLight = [.12, .42, .84, 1, 1, .98, .94, .86, .77, .67, .55, .43, .31, .2, .1];

export class FighterMoves {
  private layer = document.createElement('div');
  private sprite = document.createElement('i');
  private fighter = '';
  private facing = 1;
  private reduced = false;
  private request = 0;
  private animation?: Animation;

  constructor(private figure: HTMLElement, private light: FighterLight) {
    this.layer.className = 'fighter-move-layer';
    this.layer.append(this.sprite);
    figure.append(this.layer);
  }

  sync(id: string, facing: number, reduced: boolean) {
    this.facing = facing;
    this.layer.style.transform = 'scaleX(' + facing + ')';
    if (this.fighter === id && this.reduced === reduced) return;
    this.clear();
    this.fighter = id;
    this.reduced = reduced;
    if (!guards[id] || reduced) return;
    const [center, floor, height] = guards[id];
    this.sprite.style.width = 'calc(min(150cqw, 100cqh) * ' + 1024 / height + ')';
    this.sprite.style.translate = (-center / 1024 * 100) + '% ' + ((1024 - floor) / 1024 * 100) + '%';
    this.play('idle');
  }

  async play(move: Move, attacker?: string): Promise<boolean> {
    if (!guards[this.fighter] || this.reduced) return false;
    const request = ++this.request;
    const image = new Image();
    const clip = move === 'taunt' ? 'win' : move;
    image.src = 'three-lab/assets/moves/' + this.fighter + '-' + clip + '.webp';
    try {
      await image.decode();
    } catch {
      if (this.request === request) {
        this.clear();
        if (move !== 'idle') this.play('idle');
      }
      return false;
    }
    if (this.request !== request) return false;
    this.animation?.cancel();
    this.sprite.style.backgroundImage = 'url("' + image.src + '")';
    this.figure.dataset.move = move;
    this.animation = this.sprite.animate(frames, {
      duration: duration[move], iterations: move === 'idle' ? Infinity : 1, fill: 'forwards',
    });
    if (move === 'attack' || move === 'hit') {
      const track: StrikeTrack = move === 'attack' ? strikes[this.fighter] : {
        first: 14, points: impactLight.map(power => [chest[this.fighter], 32, power]),
      };
      this.light.play({sprite:this.sprite, animation:this.animation, kind:move,
        source:attacker ?? this.fighter, facing:this.facing, frameMs:duration[move]/37, ...track});
    }
    if (document.hidden) this.animation.pause();
    if (move === 'idle') return true;
    try {
      await this.animation.finished;
    } catch {
      return false; // 换人、重开或被新动作打断。
    }
    if (this.request !== request) return false;
    this.play('idle');
    return true;
  }

  visibility() {
    if (!this.animation || this.animation.playState === 'finished') return;
    if (document.hidden) this.animation.pause(); else this.animation.play();
  }

  clear() {
    this.request++;
    this.animation?.cancel();
    this.animation = undefined;
    this.sprite.style.backgroundImage = '';
    delete this.figure.dataset.move;
  }

  reset() {
    this.clear();
    this.fighter = '';
  }
}
