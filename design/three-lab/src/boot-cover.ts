import { WebGLRenderer } from 'three';
import { bootTerminal } from './boot-terminal';
import { loadBootLook, type BootLook } from './boot-look';

export async function showBootCover(replay:boolean) {
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const seenKey='guobao_three_boot_seen';
  if(motion.matches) return;
  try {
    if(JSON.parse(localStorage.getItem('guobao_three_display') || '{}')?.reducedMotion) return;
    if(!replay && sessionStorage.getItem(seenKey)) return;
  } catch { /* Storage is optional for the title sequence. */ }

  const dialog=document.createElement('dialog');
  dialog.className='boot-cover';
  dialog.setAttribute('aria-label','义体过保 · 开场');
  dialog.innerHTML='<canvas aria-hidden="true"></canvas><div class="boot-loading loading-readout"><span role="status">载入开场材质</span><progress aria-label="开场载入进度" max="5" value="0"></progress></div><button type="button" autofocus>跳过开场 <span aria-hidden="true">›</span></button>';
  document.body.append(dialog);
  dialog.showModal();
  const canvas=dialog.querySelector('canvas')!;
  const loading=dialog.querySelector<HTMLElement>('.boot-loading')!;
  const bar=loading.querySelector('progress')!;
  let renderer:WebGLRenderer | undefined;
  let terminal:ReturnType<typeof bootTerminal> | undefined;
  let look:BootLook | undefined;
  const request=new AbortController();
  const timeout=window.setTimeout(()=>request.abort(),3500);
  let closed=false;
  let frame=0;
  try {
    await new Promise<void>((resolve,reject)=>{
      const finish=()=>resolve();
      dialog.querySelector('button')!.onclick=finish;
      dialog.oncancel=e=>{e.preventDefault();finish();};
      canvas.addEventListener('webglcontextlost',finish,{once:true});
      motion.addEventListener('change',finish,{once:true});
      dialog.addEventListener('close',()=>motion.removeEventListener('change',finish),{once:true});
      // The intro renders to its own multisampled target; its final fullscreen pass needs no MSAA.
      loadBootLook(request.signal,()=>{bar.value++;}).then(loaded=>{
        if(closed){loaded.dispose();return;}
        look=loaded;
        loading.querySelector('span')!.textContent='准备开场画面';
        frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
          try{
            renderer=new WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'low-power'});
            terminal=bootTerminal(renderer,loaded);
            frame=requestAnimationFrame(draw);
          }catch(error){reject(error);}
        });});
      }).catch(reject);
      void document.fonts.load('60px Guobao','义体过保析断接校核码失格').catch(()=>{});
      let start:number|undefined,primed=false,previousWidth=0,previousHeight=0,lastSample=-1;
      function draw(now:number) {
        try {
          // Start the seven-second cut after the first GPU frame has been
          // submitted. Cold shader compilation must not consume the fly-by.
          if(primed)start??=now;
          const time=start===undefined?0:(now-start)/1000;
          const sample=Math.floor(time*30);
          if(primed && sample===lastSample){frame=requestAnimationFrame(draw);return;}
          lastSample=sample;
          const width=dialog.clientWidth,height=dialog.clientHeight;
          if(width!==previousWidth || height!==previousHeight) {
            // Keep the cinematic camera and timings at every aspect ratio, bounding only pixel work.
            const budget=matchMedia('(pointer:coarse)').matches?720*960:1280*720;
            renderer!.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(budget/(width*height))));
            renderer!.setSize(width,height,false);previousWidth=width;previousHeight=height;
          }
          terminal!.render(time,width,height);
          if(!primed){bar.value=5;loading.hidden=true;}
          primed=true;
          if(time>=7) finish();
          else frame=requestAnimationFrame(draw);
        } catch { finish(); }
      }
    });
  } catch { /* The home screen can still open when the intro GPU context is unavailable. */ }
  finally {
    closed=true;clearTimeout(timeout);request.abort();
    cancelAnimationFrame(frame);
    terminal?.dispose();
    look?.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
    dialog.close();dialog.remove();
    try {sessionStorage.setItem(seenKey,'1');} catch { /* Storage may be disabled. */ }
  }
}
