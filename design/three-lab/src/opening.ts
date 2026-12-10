import type { Action,View } from './types';

export function openingControls(view:View, send:(action:Action)=>void){
  const controls=document.createElement('fieldset');
  const title=document.createElement('legend');
  title.textContent='选择要置换的起手牌';
  controls.append(title);
  const choices=(view.hand || []).map((id,index)=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.value=String(index);
    label.append(input,window.GuobaoEngine.cards[id].name);controls.append(label);return input;
  });
  const swap=document.createElement('button');
  swap.textContent='置换所选';swap.disabled=true;
  controls.onchange=()=>{swap.disabled=!choices.some(input=>input.checked);};
  swap.onclick=()=>send({type:'swap',indices:choices.filter(input=>input.checked).map(input=>Number(input.value))});
  controls.append(swap);return controls;
}
