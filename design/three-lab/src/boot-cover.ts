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

export async function showBootCover(mode:'auto'|'play'|'webgl', onPlaying:()=>void, onHalfway:()=>void) {
  delete document.documentElement.dataset.introPending;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(mode==='auto'){
    let reduced=motion.matches;
    try {
      reduced ||= !!JSON.parse(localStorage.getItem('guobao_three_display') || '{}')?.reducedMotion;
    } catch { /* Storage is optional for the title sequence. */ }
    if(reduced){
      performance.mark('guobao-intro-reduced');
      return;
    }
  }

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
  let timeout=0, fallbackTimer=0, liteUrl='';
  let textures:Promise<(ImageBitmap|null)[]> | undefined;
  const host=window as Window & {guobaoIntroClip?:HTMLVideoElement};
  const video=host.guobaoIntroClip || document.createElement('video');
  delete host.guobaoIntroClip;
  const useClip=mode!=='webgl' && document.documentElement.hasAttribute('data-hosted') &&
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
      dialog.querySelector('button')!.onclick=finish;
      dialog.oncancel=e=>{e.preventDefault();finish();};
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
        video.preload='auto';
        canvas.replaceWith(video);
        if(!video.src)video.src='compact/intro-'+orientation+'.mp4';
        const arm=(ms:number)=>{
          clearTimeout(timeout);
          timeout=window.setTimeout(()=>{
            if(loading.hidden)finish();
            else offerRetry();
          },ms);
        };
        const firstFrame=()=>{
          // A paused video can present its poster frame even when autoplay
          // was denied. Keep the user gesture button visible in that case.
          if(closed || loading.hidden || video.paused)return;
          clearTimeout(fallbackTimer);
          clearTimeout(timeout);
          request.abort();
          playing();
        };
        // Some mobile browsers stall on a media range request. Race it with a
        // smaller copy fetched in one ordinary GET, without a second WebGL scene.
        let fetching=false;
        async function loadSmallClip(){
          if(closed || loading.hidden || fetching)return;
          fetching=true;
          try{
            const response=await fetch('compact/intro-lite-'+orientation+'.mp4',{signal:request.signal});
            if(!response.ok)return;
            const blob=await response.blob();
            if(closed || loading.hidden || video.currentTime>0 || video.src.includes('intro-lite-'))return;
            liteUrl=URL.createObjectURL(blob);
            video.src=liteUrl;
            playClip();
          } catch { /* The original request can still complete before the deadline. */ }
        }
        function playSmallDirect(){
          if(liteUrl)URL.revokeObjectURL(liteUrl);
          liteUrl='';
          video.src='compact/intro-lite-'+orientation+'.mp4';
          arm(5500);
          playClip();
        }
        function offerRetry(){
          if(closed || loading.hidden)return;
          clearTimeout(timeout);
          const retry=document.createElement('button');
          retry.type='button';
          retry.textContent='开场加载较慢，点击重试';
          retry.onclick=()=>{
            loading.textContent='义体过保';
            playSmallDirect();
          };
          loading.replaceChildren(retry);
        }
        function failed(){
          if(closed)return;
          if(loading.hidden)finish();
          // Some WebKit media backends can only decode MP4 over HTTP.
          else if(liteUrl)playSmallDirect();
          else if(video.src.includes('intro-lite-'))offerRetry();
          else void loadSmallClip();
        }
        function playClip(){
          const source=video.src;
          video.requestVideoFrameCallback?.(firstFrame);
          void video.play().catch(error=>{
            if(closed || source!==video.src)return;
            if(error.name!=='NotAllowedError'){failed();return;}
            clearTimeout(fallbackTimer);
            clearTimeout(timeout);
            const play=document.createElement('button');
            play.type='button';
            play.textContent='点击播放开场';
            play.onclick=()=>{
              play.disabled=true;
              arm(5500);
              fallbackTimer=window.setTimeout(loadSmallClip,2500);
              playClip();
            };
            loading.replaceChildren(play);
          });
        }
        video.onplaying=()=>{if(loading.hidden)clearTimeout(timeout);};
        video.onwaiting=()=>{if(loading.hidden)arm(3500);};
        video.ontimeupdate=()=>{
          if(video.currentTime>0 && video.videoWidth)firstFrame();
          checkTime(video.currentTime);
        };
        video.onended=finish;
        video.onerror=failed;
        const begin=()=>{
          if(document.hidden || closed)return;
          document.removeEventListener('visibilitychange',begin);
          arm(5500);
          fallbackTimer=window.setTimeout(loadSmallClip,700);
          playClip();
        };
        document.addEventListener('visibilitychange',begin,{signal:request.signal});
        begin();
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
          if(time>=7)finish();
          else frame=requestAnimationFrame(draw);
        } catch { finish(); }
      }
    });
  } catch { /* The home screen can still open when the intro GPU context is unavailable. */ }
  finally {
    closed=true;clearTimeout(timeout);clearTimeout(fallbackTimer);request.abort();
    cancelAnimationFrame(frame);
    if(useClip){
      video.onplaying=video.onwaiting=video.ontimeupdate=video.onended=video.onerror=null;
      video.pause();
      video.removeAttribute('src');
      video.load();
      if(liteUrl)URL.revokeObjectURL(liteUrl);
    }
    terminal?.dispose();
    if(look)look.dispose();
    else void textures?.then(images=>images.forEach(image=>image?.close()));
    renderer?.dispose();
    renderer?.forceContextLoss();
    dialog.close();dialog.remove();
    performance.mark('guobao-intro-closed');
  }
}
