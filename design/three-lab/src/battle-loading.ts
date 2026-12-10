const panel=document.getElementById('battle-loading')!;
const bar=panel.querySelector('progress')!;
const label=panel.querySelector('span')!;
const count=panel.querySelector('small')!;

export function loadStage(title:string, value:number, detail='') {
  label.textContent=title;
  count.textContent=detail;
  bar.value=value;
}
export function finishLoading(){
  panel.hidden=true;
  const lab=document.getElementById('lab')!;
  lab.hidden=false;
  lab.inert=false;
}

// Give the browser a paint between synchronous WebGL constructors.
export function nextPaint(){
  return new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
}

export async function prepareBattleAssets(art:Record<string,string>, refresh:()=>void) {
  const placeholder=new Image();
  placeholder.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#1e2727"/><path d="M18 42h30v22h32v22h30" fill="none" stroke="#947e55" stroke-width="4"/></svg>');
  await Promise.all([placeholder.decode(),document.fonts.load('18px Guobao').catch(()=>[]),document.fonts.load('20px Doto').catch(()=>[])]);
  performance.mark('guobao-battle-fonts');
  const images=Object.fromEntries(Object.keys(art).map(id=>[id,placeholder]));
  const pending=new Set<string>(), failed=new Set<string>();
  let frame=0, visible:string[]=[];
  const retry=document.querySelector<HTMLButtonElement>('#retry-art')!;
  function update(){
    retry.hidden=!visible.some(id=>failed.has(id));
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;refresh();});
  }
  function request(ids:string[]){
    visible=[...new Set(ids)];
    retry.hidden=!visible.some(id=>failed.has(id));
    for(const id of visible){
      if(!art[id] || images[id]!==placeholder || pending.has(id) || failed.has(id))continue;
      pending.add(id);
      const image=new Image();
      image.decoding='async';
      image.onload=async()=>{
        const loaded=performance.now();
        try{
          await image.decode();
          performance.measure('guobao-card-decode:'+id,{start:loaded,end:performance.now()});
          const fetches=performance.getEntriesByName(image.src,'resource') as PerformanceResourceTiming[];
          const timing=fetches[fetches.length-1];
          if(timing)performance.measure('guobao-card-fetch:'+id,{start:timing.fetchStart,end:timing.responseEnd});
          images[id]=image;
        }catch{failed.add(id);}
        finally{pending.delete(id);update();}
      };
      image.onerror=()=>{failed.add(id);pending.delete(id);update();};
      image.src=art[id];
    }
  }
  retry.onclick=()=>{visible.forEach(id=>failed.delete(id));request(visible);};
  return {images,request};
}
