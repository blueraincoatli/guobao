import type { Side } from './types';
import { draw, layout, pattern, preload, stance, type Move, type Plan } from './fighter-duel';
import * as sound from './fighter-sound';

// 站姿的分段轮廓供原有的窄屏计分器布局使用。静态立绘与活动图集分别接地。
export const idleOutlines: Record<string,{left:number[];right:number[]}> = {"linjin":{"left":[0.276,0.266,0.254,0.236,0.203,0.204,0.214,0.217,0.188,0.193,0.187,0.121],"right":[0.275,0.19,0.18,0.18,0.167,0.229,0.229,0.195,0.226,0.226,0.208,0.082]},"baici":{"left":[0.204,0.145,0.163,0.171,0.168,0.129,0.1,0.132,0.145,0.145,0.145,0.1],"right":[0.21,0.184,0.16,0.158,0.116,0.137,0.134,0.168,0.158,0.137,0.093,0.09]},"youzhun":{"left":[0.258,0.258,0.203,0.192,0.159,0.137,0.184,0.203,0.226,0.201,0.147,0.045],"right":[0.261,0.198,0.232,0.254,0.252,0.207,0.185,0.21,0.215,0.215,0.2,0.136]},"lishan":{"left":[0.234,0.193,0.191,0.234,0.227,0.194,0.165,0.203,0.211,0.206,0.154,0.095],"right":[0.238,0.204,0.204,0.297,0.31,0.256,0.209,0.194,0.207,0.204,0.179,0.076]}};
export const staticFeet: Record<string,number[][]> = {"linjin":[[18.16,99.09],[78.91,99.15]],"baici":[[24.12,98.7],[71.88,98.37]],"youzhun":[[21.39,98.5],[76.07,98.57]],"lishan":[[21.68,98.96],[76.76,98.96]]};

idleOutlines.hongling={left:[.300,.222,.186,.170,.191,.146,.168,.206,.209,.186,.162,0],right:[.281,.271,.209,.191,.147,.107,.114,.144,.218,.318,.331,.314]};
idleOutlines.linghao={left:[.386,.369,.303,.308,.301,.353,.386,.391,.388,.347,.271,.210],right:[.384,.367,.301,.291,.245,.275,.348,.355,.370,.379,.353,.239]};
staticFeet.hongling=[[19,97.5],[78,98]];
staticFeet.linghao=[[18.4,97.7],[74,97.7]];

const field = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
const attacks:Move[] = ['first','double','second','third','triple'];

// 只关心公开的拳手和出招方，棋盘、计分器和手牌保持独立。
export class FighterMoves {
  private viewport = field('viewport');
  private lab = field('lab');
  private figures = Array.from(this.viewport.querySelectorAll<HTMLElement>('.lab-fighter'));
  private stage = document.createElement('canvas');
  private context = this.stage.getContext('2d');
  private view?: ReturnType<typeof layout>;
  private observer = new ResizeObserver(() => this.resize());
  private ids:string[] = [];
  private version = 0;
  private ticket = 0;
  private load?: Promise<void>;
  private ready = false;
  private reduced = false;
  private turns = [0,0];
  private clock = 0;
  private previous = 0;
  private pose = '';
  private request = 0;
  private plan:Plan|null = null;
  private done?: (ok:boolean)=>void;
  private side: Side = 0;
  private at = 0;
  private speed = 1;

  constructor() {
    this.stage.id = 'impact-stage';
    this.stage.hidden = true;
    this.stage.setAttribute('aria-hidden','true');
    this.viewport.after(this.stage);
    this.observer.observe(this.viewport);
    this.observer.observe(this.figures[0]);
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.visibility);
    document.addEventListener('pointerdown', sound.unlock, {passive:true});
    document.addEventListener('keydown', sound.unlock);
    window.addEventListener('guobao-volume', this.playSound);
  }
  sync(pair:string[], reduced:boolean) {
    document.querySelectorAll<HTMLButtonElement | HTMLSelectElement>('[data-impact-option]').forEach(b=>b.disabled=reduced);
    if (pair.join()===this.ids.join() && reduced===this.reduced) return;
    const version = ++this.version;
    this.reset(true);
    this.ids = pair.slice();
    this.ready = false;
    this.reduced = reduced;
    this.stage.hidden = true;
    this.lab.classList.remove('impact-on');
    this.setMoves();
    if (reduced || !this.context || pair.length!==2) return;
    this.load = preload(pair).then(()=>{
      if (this.version!==version) return;
      this.ready = true;
      this.stage.hidden = false;
      this.lab.classList.add('impact-on');
      this.resize();
      this.setMoves();
      this.schedule();
    }).catch(()=>{ /* 下载中断或资源缺失时保留本席与对席的静态图。 */ });
  }
  private resize = () => {
    if (!this.ready || !this.context) return;
    const box=this.viewport.getBoundingClientRect();
    const portrait=matchMedia('(orientation:portrait)').matches;
    const fighter=this.figures[0].getBoundingClientRect();
    const w=box.width;
    let h=box.height;
    if (portrait) h=fighter.bottom-box.top+2;
    else if (innerWidth>760) h=Math.min(h,innerHeight);
    if (w<1 || h<1) return;
    // 屏幕已经足以显示 448 像素原画时不再额外分配大画布。
    const scale=Math.min(2, devicePixelRatio||1, Math.max(1,1920/w));
    const rw=Math.round(w*scale),rh=Math.round(h*scale);
    if (rw!==this.stage.width || rh!==this.stage.height) {
      this.stage.width=rw;
      this.stage.height=rh;
    }
    Object.assign(this.stage.style,{
      top:this.viewport.offsetTop+'px',left:this.viewport.offsetLeft+'px',width:w+'px',height:h+'px'
    });
    this.context.setTransform(rw/w,0,0,rh/h,0,0);
    this.view=layout(w,h,portrait,portrait?fighter.top-box.top:Math.min(h*.24,113));
    // 两台机器最宽的是拳套和膝，不沿用人形的肩宽。只在剧情横屏按右侧仪表净宽收窄取景。
    const rival=this.ids[1];
    if(!portrait && (rival==='hongling'||rival==='linghao')){
      const gauges=Array.from(document.querySelectorAll<HTMLElement>('#scores [data-row][data-side="1"]'));
      const free=Math.min(...gauges.map(g=>box.right-g.getBoundingClientRect().right-6),w*.206);
      const room=Math.max(.13*w,free);
      this.view.size=Math.min(this.view.size,(room-w*.009)/(rival==='linghao'?.895:.653));
      this.view.base=Math.min(this.view.base,room*.5);
      this.view.edge=room/w;
    }
    this.paint();
  };
  private setMoves() {
    this.figures.forEach((figure,index)=>{
      if (!this.ready || this.reduced) {
        delete figure.dataset.move;
      } else if (!this.plan || this.plan.kind==='idle') {
        figure.dataset.move='idle';
      } else if (this.plan.kind==='taunt') {
        figure.dataset.move=this.plan.both || index===this.side?'taunt':'idle';
      } else {
        figure.dataset.move=index===this.side?'attack':'hit';
      }
    });
  }
  private paint() {
    if (!this.ready || !this.view || !this.context) return;
    const {w,h}=this.view;
    this.context.clearRect(0,0,w,h);
    const fx=field<HTMLInputElement>('particles').checked?
      Math.sqrt(+field<HTMLInputElement>('fx-strength').value/100):0;
    draw(this.context,this.view,this.ids,this.side,this.plan,this.at,{fx,clock:this.clock});
  }
  private schedule(){
    if (this.ready && !this.request && !document.hidden) this.request=requestAnimationFrame(this.tick);
  }
  private tick = (now:number) => {
    this.request=0;
    if (!this.ready || document.hidden) return;
    const dt=this.previous?Math.max(0,now-this.previous)*.06:0;
    this.previous=now;
    this.clock+=dt;
    if (this.plan) {
      this.at+=dt*this.speed;
      if (this.at>=this.plan.end) this.stop(true);
      this.paint();
    } else {
      const pose=this.ids.map((id,i)=>stance(id,this.clock+20*i).guard).join(',');
      if (pose!==this.pose) {
        this.pose=pose;
        this.paint();
      }
    }
    this.schedule();
  };
  private playSound = () => {
    if (this.plan) sound.play(this.plan,this.side,this.speed,this.at);
  };
  private visibility = () => {
    this.previous=0;
    if (document.hidden) {
      sound.stop();
      cancelAnimationFrame(this.request);
      this.request=0;
    } else {
      this.schedule();
      this.playSound();
    }
  };
  private stop(completed=false){
    this.done?.(completed);
    this.done=undefined;
    this.plan=null;
    this.pose='';
    this.setMoves();
    sound.stop();
  }
  reset(restart=false){
    this.ticket++;
    this.stop();
    if (restart) {
      this.turns=[0,0];
      this.clock=0;
      this.previous=0;
    }
    this.paint();
  }
  async play(side:Side, kind:Move, inMatch=false, both=false){
    if (this.reduced || this.ids.length!==2) return false;
    const ticket=++this.ticket;
    if (!this.ready) await this.load;
    if (!this.ready || ticket!==this.ticket) return false;
    this.stop();
    this.side=side;
    this.at=0;
    this.plan={...pattern(this.ids[side],kind),both};
    this.speed=inMatch?this.plan.seconds/1.30:1;
    this.setMoves();
    this.paint();
    this.playSound();
    this.previous=performance.now();
    this.schedule();
    return new Promise<boolean>(resolve=>{this.done=resolve});
  }
  attack(side:Side,damage:string){
    const kind=damage==='core-break'?'triple':damage==='remove'?'double':attacks[this.turns[side]++%attacks.length];
    return this.play(side,kind,true);
  }
  dispose(){
    this.reset();
    this.version++;
    this.ready=false;
    cancelAnimationFrame(this.request);
    this.observer.disconnect();
    window.removeEventListener('resize',this.resize);
    document.removeEventListener('visibilitychange',this.visibility);
    document.removeEventListener('pointerdown',sound.unlock);
    document.removeEventListener('keydown',sound.unlock);
    window.removeEventListener('guobao-volume',this.playSound);
  }
}
