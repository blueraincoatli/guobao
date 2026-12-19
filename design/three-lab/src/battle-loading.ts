import { CARD_ART } from './card-art';
import { fightPortrait } from './street';

const panel=document.getElementById('battle-loading')!;
const bar=panel.querySelector('progress')!;

export function loadStage(value:number) {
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

type Images = Record<string,HTMLImageElement>;

// The pack is independent of either deck. Blob URLs also keep texture cache keys short.
async function loadPreviews():Promise<Images> {
  const response = await fetch('three-lab/assets/hand.bin',{signal:AbortSignal.timeout(5000)});
  if(!response.ok) throw Error('卡图包暂不可用');
  const data = new DataView(await response.arrayBuffer());
  const images:Images={};
  for(let offset=0;offset<data.byteLength;){
    const id=String.fromCharCode(...new Uint8Array(data.buffer,offset,3));
    const size=data.getUint16(offset+3,true);
    offset+=5;
    const image=images[id]=new Image();
    image.src=URL.createObjectURL(new Blob([new Uint8Array(data.buffer,offset,size)],{type:'image/webp'}));
    offset+=size;
  }
  await Promise.all(Object.values(images).map(image=>image.decode()));
  performance.mark('guobao-hand-previews');
  return images;
}

export async function prepareBattleAssets(art:Record<string,string>, refresh:()=>void, previews?:Promise<Images>) {
  const placeholder=new Image();
  placeholder.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#1e2727"/><path d="M18 42h30v22h32v22h30" fill="none" stroke="#947e55" stroke-width="4"/></svg>');
  const fonts=Promise.all([document.fonts.load('18px Guobao'),document.fonts.load('20px Doto')])
    .then(()=>{performance.mark('guobao-battle-fonts');}).catch(()=>{});
  await placeholder.decode();
  if(!previews) await fonts;
  const images:Images=Object.fromEntries(Object.keys(art).map(id=>[id,placeholder]));
  // A slow preview pack must not hold back WebGL or overwrite decoded HD art.
  const full=new Set<string>();
  const pending=new Set<string>(), failed=new Set<string>();
  let frame=0, visible:string[]=[];
  const retry=document.querySelector<HTMLButtonElement>('#retry-art')!;
  function update(){
    retry.hidden=!visible.some(id=>failed.has(id));
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;refresh();});
  }
  void previews?.then(pack=>{
    for(const [id,image] of Object.entries(pack)){
      if(!full.has(id)) images[id]=image;
    }
    if(visible.length) update();
  });
  function request(ids:string[]){
    visible=[...new Set(ids)];
    retry.hidden=!visible.some(id=>failed.has(id));
    load(visible);
  }
  function load(ids:string[],background=false){
    for(const id of ids){
      if(!art[id] || full.has(id) || pending.has(id) || failed.has(id))continue;
      pending.add(id);
      const image=new Image();
      image.fetchPriority=background?'low':'high';
      image.decoding='async';
      image.onload=async()=>{
        const loaded=performance.now();
        try{
          await image.decode();
          performance.measure('guobao-card-decode:'+id,{start:loaded,end:performance.now()});
          const fetches=performance.getEntriesByName(image.src,'resource') as PerformanceResourceTiming[];
          const timing=fetches[fetches.length-1];
          if(timing)performance.measure('guobao-card-fetch:'+id,{start:timing.fetchStart,end:timing.responseEnd});
          full.add(id);
          images[id]=image;
        }catch{failed.add(id);}
        finally{pending.delete(id);if(visible.includes(id))update();}
      };
      image.onerror=()=>{failed.add(id);pending.delete(id);if(visible.includes(id))update();};
      image.src=art[id];
    }
  }
  retry.onclick=()=>{visible.forEach(id=>failed.delete(id));request(visible);};
  function status(id:string){
    return failed.has(id)?'failed':images[id]===placeholder?'pending':'ready';
  }
  return {images,request,status,setRefresh(fn:()=>void){refresh=fn;},warm:(ids:string[])=>load(ids,true)};
}

// A single document owns the image objects across cover, setup and either play mode.
let shared:ReturnType<typeof createAssets> | undefined;
function createAssets(){
  const previews=loadPreviews().catch(():Images=>({}));
  const assets=prepareBattleAssets(CARD_ART,()=>{},previews);
  return {previews,assets};
}
export function gameAssets(){
  return shared??=createAssets();
}

const warmed=new Set<string>();
function prefetchImage(url:string){
  if(warmed.has(url))return;
  warmed.add(url);
  const image=new Image();
  image.fetchPriority='low';
  image.decoding='async';
  image.src=url;
  image.onerror=()=>warmed.delete(url);
}
export function warmOpening(){
  gameAssets();
  for(const fighter of window.FlowData.fighters) prefetchImage(fighter.art);
}
let changeTimer=0;
export function warmLineup(cards:string[], fighter:string, reduced:boolean){
  clearTimeout(changeTimer);
  // Avoid downloading several lineups when a player quickly browses presets.
  changeTimer=window.setTimeout(()=>{
    void gameAssets().assets.then(assets=>assets.warm(cards));
    if(!reduced && !matchMedia('(prefers-reduced-motion:reduce)').matches &&
      !(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData &&
      window.FlowData.fighters.some(f=>f.id===fighter)){
      prefetchImage(fightPortrait(window.FlowData.fighters.find(f=>f.id===fighter)!.art));
    }
  },180);
}
