/** 触屏平板也使用移动画质；不以横屏宽度代替设备类型。 */
export function mobileGraphics():boolean {
  return matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints>0 && Math.min(screen.width,screen.height)<=1024;
}
export function lowGraphics(quality:string,width:number):boolean {
  return quality==='low'||quality==='auto'&&(mobileGraphics()||width<760);
}
export function renderRate(quality:string,width:number):number {
  return mobileGraphics()||lowGraphics(quality,width)?30:60;
}
export function pixelRatio(quality:string,width:number):number {
  const nativeRatio=devicePixelRatio||1;
  if(quality==='low')return Math.min(nativeRatio,1);
  if(mobileGraphics()){
    const phone=Math.min(screen.width,screen.height)<=600;
    return Math.min(nativeRatio,phone||quality==='high'?2:1.5);
  }
  return Math.min(nativeRatio,lowGraphics(quality,width)?1:quality==='high'?2:1.5);
}

/** 无脏数据、无动画时不保留 RAF 或定时器；动画按目标帧率唤醒。 */
export class DemandFrames {
  private raf=0;
  private timer=0;
  private last=0;
  private until=0;
  private paused=false;
  private disposed=false;
  constructor(private draw:(now:number,dt:number)=>boolean|void,private fps:()=>number){}
  invalidate(duration=0){
    this.until=Math.max(this.until,performance.now()+duration);
    if(this.paused||this.disposed||this.raf||this.timer)return;
    const delay=Math.max(0,1000/this.fps()-(performance.now()-this.last));
    if(delay>1)this.timer=window.setTimeout(()=>{this.timer=0;this.request();},delay);
    else this.request();
  }
  private request(){if(!this.paused&&!this.disposed&&!this.raf)this.raf=requestAnimationFrame(this.tick);}
  private tick=(now:number)=>{
    this.raf=0;if(this.paused||this.disposed)return;
    const dt=this.last?Math.min(.04,(now-this.last)/1000):1/this.fps();this.last=now;
    const active=this.draw(now,dt);
    if(active||now<this.until)this.invalidate();
  };
  setPaused(value:boolean){
    this.paused=value;
    if(value){cancelAnimationFrame(this.raf);clearTimeout(this.timer);this.raf=this.timer=0;}
    else{this.last=0;this.invalidate();}
  }
  get pending(){return !!(this.raf||this.timer);}
  dispose(){this.disposed=true;this.setPaused(true);}
}
