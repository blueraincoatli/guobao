type Point = {x:number;y:number};
type Target = {index:number;direction:string};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

export function createWireDrag(project:(index:number)=>Point, choose:(direction:string)=>void){
  const layer=document.createElement('div');
  layer.className='wire-drag';
  layer.hidden=true;
  layer.innerHTML='<svg width="100%" height="100%" aria-hidden="true"><path/></svg><button type="button" class="wire-ghost"></button>';
  document.body.append(layer);
  const path=layer.querySelector('path')!;
  const ghost=layer.querySelector('button')!;
  let options:Target[]=[], current='', pointer=-1;
  let drag:Point|null=null;
  function layout(){
    if(layer.hidden)return;
    const points=options.map(t=>project(t.index));
    const source=points[0], diagonal=points[1];
    const span=Math.abs(diagonal.x-source.x);
    const height=Math.abs(diagonal.y-source.y);
    const home={x:source.x+(diagonal.x-source.x)*.59,y:source.y+(diagonal.y-source.y)*.42};
    let index=options.findIndex(t=>t.direction===current);
    if(drag){
      const cursor=drag;
      index=points.findIndex(p=>distance(cursor,p)<Math.min(span,height)*.51);
    }
    const end=index>0?points[index]:drag?(index===0?source:drag):home;
    const bend=Math.min(55,distance(source,end)*.36);
    path.setAttribute('d','M'+source.x+' '+source.y+' Q'+((source.x+end.x)/2)+' '+((source.y+end.y)/2-bend)+' '+end.x+' '+end.y);
    ghost.style.left=end.x+'px';
    ghost.style.top=end.y+'px';
    ghost.style.width=Math.max(44,Math.min(82,span*.68))+'px';
    ghost.style.height=Math.max(48,Math.min(98,height*.68))+'px';
    ghost.dataset.snap=String(index>0);
    ghost.textContent=index>0?(options[index].direction==='up'?'斜上':'斜下')+' −1':drag&&index===0?'不飞线':'拖飞线';
    ghost.setAttribute('aria-label',ghost.textContent+'，按上下方向键选飞线，按空格恢复标准布线');
    layer.querySelectorAll<HTMLElement>('.wire-port').forEach((button,i)=>{
      button.style.left=points[i+1].x+'px';
      button.style.top=points[i+1].y+'px';
      button.hidden=index===i+1;
    });
    return index;
  }
  ghost.onpointerdown=e=>{
    if(pointer!==-1||e.button!==0)return;
    e.preventDefault();
    pointer=e.pointerId;
    ghost.setPointerCapture(pointer);
  };
  ghost.onpointermove=e=>{
    if(pointer!==e.pointerId)return;
    drag={x:e.clientX,y:e.clientY};
    layout();
  };
  ghost.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    const index=layout();
    pointer=-1;
    drag=null;
    if(index!==undefined&&index>=0)choose(options[index].direction);
    else layout();
  };
  ghost.onlostpointercapture=ghost.onpointercancel=()=>{pointer=-1;drag=null;layout();};
  ghost.onkeydown=e=>{
    const dir=e.key==='ArrowUp'?'up':e.key==='ArrowDown'?'down':e.key===' '?'':null;
    if(dir===null)return;
    e.preventDefault();e.stopPropagation();
    if(options.some(t=>t.direction===dir))choose(dir);
  };
  function show(targets:Target[],direction:string){
    pointer=-1;drag=null;
    options=targets;current=direction;
    layer.hidden=targets.length<2;
    layer.querySelectorAll('.wire-port').forEach(b=>b.remove());
    for(const t of targets.slice(1)){
      const b=document.createElement('button');
      b.className='wire-port';
      b.type='button';
      b.setAttribute('aria-label',t.direction==='up'?'斜上飞线':'斜下飞线');
      b.onclick=()=>choose(t.direction);
      layer.append(b);
    }
    layout();
  }
  return {show,layout};
}
