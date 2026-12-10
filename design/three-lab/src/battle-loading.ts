const panel=document.getElementById('battle-loading')!;
const bar=panel.querySelector('progress')!;
const label=panel.querySelector('span')!;
const count=panel.querySelector('small')!;

export function loadStage(title:string, value:number, detail='') {
  label.textContent=title;
  count.textContent=detail;
  bar.value=value;
}
export function finishLoading(){panel.hidden=true;document.getElementById('lab')!.inert=false;}

// Give the browser a paint between synchronous WebGL constructors.
export function nextPaint(){
  return new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
}

export function prepareBattleAssets(art:Record<string,string>){
  const images=new Map<string,HTMLImageElement>();
  const urls=[...new Set(Object.values(art))];
  let fontsReady=false;
  let pending:Promise<Record<string,HTMLImageElement>>|undefined;
  function progress(){
    const done=images.size+Number(fontsReady), total=urls.length+1;
    loadStage('准备卡面与字体',done/total,done+' / '+total);
  }
  return () => {
    if(!pending){
      progress();
      const tasks=urls.filter(url=>!images.has(url)).map(async url=>{
        const img=new Image();
        img.crossOrigin='anonymous';
        img.src=url;
        try{await img.decode();}catch{throw Error('卡面载入失败，请重试：'+url);}
        images.set(url,img);progress();
      });
      if(!fontsReady)tasks.push(Promise.all([document.fonts.load('18px Guobao'),document.fonts.load('20px Doto')]).then(()=>{
        fontsReady=true;progress();
      }));
      pending=Promise.allSettled(tasks).then(results=>{
        const failed=results.find(r=>r.status==='rejected');
        if(failed?.status==='rejected'){pending=undefined;throw failed.reason;}
        return Object.fromEntries(Object.entries(art).map(([id,url])=>[id,images.get(url)!]));
      });
    }
    return pending;
  };
}
