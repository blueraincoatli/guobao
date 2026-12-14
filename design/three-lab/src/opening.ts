import type { Action,View } from './types';

export function openingControls(view:View, send:(action:Action)=>void, previews?:Record<string,HTMLImageElement>){
  const controls=document.createElement('fieldset');
  controls.className='opening-cards';
  const title=document.createElement('legend');
  title.textContent='你的起手牌';
  controls.append(title);
  const hint=document.createElement('p');hint.textContent='点击卡牌标记替换，可多选；不选则保留全部起手。';controls.append(hint);
  const hand=document.createElement('div');hand.className='opening-hand';controls.append(hand);
  const selected=new Set<number>();
  (view.hand || []).forEach((id,index)=>{
    const card=window.GuobaoEngine.cards[id],choice=document.createElement('button');
    choice.type='button';choice.className='opening-card';choice.dataset.openingIndex=String(index);
    choice.setAttribute('aria-label',card.name+'，点击选择替换');choice.setAttribute('aria-pressed','false');
    const image=document.createElement('img');
    image.alt=card.name;
    const url='three-lab/assets/setup-cards/'+(view.online?'thumbs/':'')+encodeURIComponent(id)+'.webp';
    if(previews?.[id]){
      // Use the same decoded illustration as the 3D glass until the complete card is ready.
      image.src=previews[id].src;
      const detail=new Image();
      detail.fetchPriority='high';
      detail.src=url;
      void detail.decode().then(()=>{image.src=url;}).catch(()=>{});
    }else{
      image.fetchPriority='high';
      image.src=url;
    }
    const name=document.createElement('strong');name.textContent=card.name;
    const mark=document.createElement('span');mark.className='opening-mark';mark.textContent='保留';
    choice.append(image,name,mark);hand.append(choice);
    choice.onclick=()=>{
      if(selected.has(index))selected.delete(index);else selected.add(index);
      choice.setAttribute('aria-pressed',String(selected.has(index)));mark.textContent=selected.has(index)?'将被替换':'保留';
      swap.disabled=!selected.size;swap.textContent=selected.size?'开牌替换 · '+selected.size+' 张':'选择要替换的牌';
    };
  });
  const swap=document.createElement('button');
  swap.type='button';swap.className='opening-swap';swap.textContent='选择要替换的牌';swap.disabled=true;
  swap.onclick=()=>{controls.querySelectorAll('button').forEach(button=>button.disabled=true);send({type:'swap',indices:[...selected]});};
  controls.append(swap);return controls;
}
