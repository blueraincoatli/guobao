import type { WebGLRenderer } from 'three';
import type { bootTerminal } from './boot-terminal';
import type { BootLook } from './boot-look';

async function bootImage(name:string,signal:AbortSignal) {
  const compact=document.documentElement.hasAttribute('data-hosted') && matchMedia('(pointer:coarse)').matches;
  const path=compact && (name==='machining.webp' || name==='foundry-radiance.webp')
    ? 'compact/'+name : 'three-lab/assets/boot/'+name;
  const response=await fetch(path,{signal});
  if(!response.ok) throw Error('无法读取开场材质');
  return createImageBitmap(await response.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none',
    imageOrientation:name.endsWith('.jpg')?'flipY':'none'});
}

export async function showBootCover(replay:boolean, onPlaying:()=>void, onHalfway:()=>void) {
  delete document.documentElement.dataset.introPending;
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
  dialog.innerHTML='<canvas aria-hidden="true"></canvas><div class="boot-loading" role="status">义体过保</div><button type="button" autofocus>跳过开场</button>';
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener('keydown',()=>dialog.classList.add('keyboard'),{once:true});
  const canvas=dialog.querySelector('canvas')!;
  const loading=dialog.querySelector<HTMLElement>('.boot-loading')!;
  let renderer:WebGLRenderer | undefined;
  let terminal:ReturnType<typeof bootTerminal> | undefined;
  let look:BootLook | undefined;
  const request=new AbortController();
  let timeout=0;
  let textures:Promise<(ImageBitmap|null)[]> | undefined;
  const host=window as Window & {guobaoIntroClip?:HTMLVideoElement};
  const video=host.guobaoIntroClip || document.createElement('video');
  delete host.guobaoIntroClip;
  let seen=false;
  const useClip=!replay && document.documentElement.hasAttribute('data-hosted') &&
    !!video.canPlayType('video/mp4; codecs="avc1.42E01E"');
  let halfway=false;
  function playing(){
    if(loading.hidden)return;
    loading.hidden=true;
    performance.mark('guobao-intro-playing');
    onPlaying();
  }
  function checkTime(time:number){
    if(!halfway && time>=3.5){
      halfway=true;
      onHalfway();
    }
  }
  let closed=false;
  let frame=0;
  try {
    await new Promise<void>((resolve,reject)=>{
      const finish=()=>resolve();
      const skip=()=>{seen=true;finish();};
      dialog.querySelector('button')!.onclick=skip;
      dialog.oncancel=e=>{e.preventDefault();skip();};
      canvas.addEventListener('webglcontextlost',finish,{once:true});
      motion.addEventListener('change',finish,{once:true});
      dialog.addEventListener('close',()=>motion.removeEventListener('change',finish),{once:true});
      // On hosted phones, starting a third GPU context competes with the board.
      // Stream the same seven-second camera cut, baked from bootTerminal at 30 Hz.
      if(useClip){
        const orientation=matchMedia('(orientation:portrait)').matches?'portrait':'landscape';
        video.muted=true;
        video.playsInline=true;
        video.disablePictureInPicture=true;
        video.setAttribute('aria-hidden','true');
        // A waiting event is normal on a cold load. Never shorten the first-frame
        // deadline just because the browser started buffering.
        const arm=(ms:number)=>{
          clearTimeout(timeout);
          timeout=window.setTimeout(finish,ms);
        };
        video.onplaying=()=>{clearTimeout(timeout);playing();};
        video.onwaiting=()=>{if(loading.hidden)arm(3500);};
        video.ontimeupdate=()=>checkTime(video.currentTime);
        video.onended=()=>{seen=true;finish();};
        video.onerror=finish;
        canvas.replaceWith(video);
        if(!video.src)video.src='compact/intro-'+orientation+'.mp4';
        arm(5500);
        void video.play().catch(error=>{
          if(closed)return;
          if(error.name!=='NotAllowedError'){finish();return;}
          const play=document.createElement('button');
          play.type='button';
          play.textContent='点击播放开场';
          play.onclick=()=>{play.disabled=true;arm(5500);void video.play().catch(finish);};
          loading.replaceChildren(play);
        });
        return;
      }
      timeout=window.setTimeout(finish,3500);
      textures=Promise.all(['foundry-radiance.webp','enclosure.webp','machining.webp','service-bay.jpg']
        .map(name=>bootImage(name,request.signal).catch(()=>null)));
      Promise.all([import('./boot-terminal'),textures]).then(([{WebGLRenderer,bootTerminal,loadBootLook},images])=>{
        if(closed)return;
        performance.mark('guobao-intro-assets');
        const loaded=loadBootLook(images);
        clearTimeout(timeout);
        look=loaded;
        frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
          try{
            renderer=new WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'low-power'});
            terminal=bootTerminal(renderer,loaded);
            performance.mark('guobao-intro-scene');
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
          if(!primed)playing();
          checkTime(time);
          primed=true;
          if(time>=7){seen=true;finish();}
          else frame=requestAnimationFrame(draw);
        } catch { finish(); }
      }
    });
  } catch { /* The home screen can still open when the intro GPU context is unavailable. */ }
  finally {
    closed=true;clearTimeout(timeout);request.abort();
    cancelAnimationFrame(frame);
    if(useClip){
      video.onplaying=video.onwaiting=video.ontimeupdate=video.onended=video.onerror=null;
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    terminal?.dispose();
    if(look)look.dispose();
    else void textures?.then(images=>images.forEach(image=>image?.close()));
    renderer?.dispose();
    renderer?.forceContextLoss();
    dialog.close();dialog.remove();
    performance.mark('guobao-intro-closed');
    try {if(seen)sessionStorage.setItem(seenKey,'1');} catch { /* Storage may be disabled. */ }
  }
}
