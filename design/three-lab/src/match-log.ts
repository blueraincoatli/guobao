import type {Action, Motion, Side, Tile, View} from './types';
import type {Saved} from './solo-save';

const key='guobao_three_logs_v1';
const limit=10;
const engine=window.GuobaoEngine;
const fighter=(id:string)=>window.FlowData.fighters.find(f=>f.id===id)?.name || id;
const card=(cid:string)=>engine.cards[cid]?.name || cid;
const pos=(i:number)=>'上中下'[Math.floor(i/5)]+(i%5+1);
const sideName=(p:number)=>p===0?'左':p===1?'右':'中立';
const port=(t:Tile)=>sideName(t.owner)+t.pawns+'级'+(t.reconnectGuard===undefined?'':'护');

export type ArtStatus='ready'|'pending'|'failed';
export interface ArtSample {start:ArtStatus; end?:ArtStatus}
interface Step {
  index:number; seat:Side; title:string; events:string[]; cid?:string; skipped:Side[];
  board:Tile[]; lanes:number[][]; reconnectSpent:number[]; abilitySpent:boolean[];
  expanded:number[]; powerChanges:NonNullable<Motion['preview']['powerChanges']>;
}
interface Report {
  version:1; rulesVersion?:string; id:string; at:number; mode:Saved['mode']; seed:number;
  teams:Saved['teams']; actions:Saved['actions']; art:Saved['art']; steps:Step[]; result:View['result'];
}

// Use only committed actions. The settled view includes automatic passes after the animation.
export function describeStep(index:number, before:View, after:View, seat:Side, action:Action, motion?:Motion):Step {
  const events:string[]=[], skipped:Side[]=[];
  const cid=motion?.placement.cid, ti=action.ti, mark=before.windup?.[seat];
  const who=(p:number)=>fighter(before.fighters[p]);
  const reconnectSpent=after.reconnectSpent!, abilitySpent=after.abilitySpent!;
  let label='主动轮空';
  if(cid){
    const kind=engine.cards[cid].type;
    label=(kind==='spell'?'施放':kind==='replace'?'换装':'部署')+card(cid);
    if(action.wire)label+=action.wire==='up'?' · 斜上飞线':' · 斜下飞线';
  }else if(action.type==='ability')label='绝技 · '+engine.abilities[before.fighters[seat]].name;
  else if(action.type==='reconnect')label='应急接入 · 已用 '+reconnectSpent[seat]+'/'+engine.reconnectLimit;
  else if(action.type==='windup'){
    const target=after.windup?.[seat]?.target;
    label=target===undefined?'起势':'起势 · 锁定'+pos(target);
  }
  const title=who(seat)+' · '+(ti===undefined?'':pos(ti)+' ')+label;
  if(mark){
    const hit=mark.active && mark.ti===ti && cid && ['unit','summon'].includes(engine.cards[cid].type);
    events.push(hit?'起势击破 '+pos(mark.target):'起势失效');
  }
  const expanded=motion?.preview.expanded || [];
  if(cid && expanded.length)events.push('布线 '+expanded.map(pos).join('、'));
  const powerChanges=motion?.preview.powerChanges || [];
  const causes:Record<string,string>={deathGrow:'回收成长',grow:'被动成长',buff:'强化',damage:'减损',ability:'绝技'};
  for(const change of powerChanges){
    events.push(pos(change.ti)+' '+(causes[change.kind]||change.kind)+' '+(change.amount>0?'+':'')+change.amount);
  }
  after.board.forEach((t,i)=>{
    const old=before.board[i], prev=old.card, next=t.card;
    if(prev && prev.instance!==next?.instance)
      events.push(pos(i)+' 移除 '+who(prev.owner)+'的'+card(prev.cid)+'（原威力 '+prev.power+'）');
    if(port(old)!==port(t))events.push(pos(i)+' 接口 '+port(old)+' → '+port(t));
  });
  if(after.phase==='playing' && after.turn===seat){
    skipped.push(seat===0?1:0);
    events.push(who(skipped[0])+'无可用行动，自动轮空');
  }else if(after.phase==='ended'){
    if(action.type!=='pass'){
      skipped.push(seat===0?1:0,seat);
      events.push('双方均无可用行动，自动轮空后结算');
    }else if(after.turn!==seat){
      skipped.push(after.turn);
      events.push(who(after.turn)+'无可用行动，自动轮空后结算');
    }else events.push('双方连续轮空，结算');
  }
  return {index,seat,title,events,cid,skipped,board:after.board,lanes:after.lanes,reconnectSpent,abilitySpent,expanded,powerChanges};
}

function historyLogs():Report[]{
  try{
    const list=JSON.parse(localStorage.getItem(key)||'[]');
    return Array.isArray(list)?list.filter(r=>r?.version===1 && r.teams?.length===2 && r.steps?.length && r.result?.total):[];
  }catch{return [];}
}

let latest:Report|undefined;
let saved=false;
export function archiveLog(journal:Saved,steps:Step[],view:View){
  const {id,mode,seed,teams,actions,art}=journal;
  latest={version:1,rulesVersion:view.rulesVersion,id,at:Date.now(),mode,seed,teams,actions,art,steps,result:view.result};
  saved=false;
  const list=[latest,...historyLogs().filter(r=>r.id!==id)].slice(0,limit);
  while(list.length){
    try{localStorage.setItem(key,JSON.stringify(list));saved=true;break;}
    catch{list.pop();}
  }
}

export function showLogs(){
  const logs=historyLogs();
  if(latest){
    const index=logs.findIndex(r=>r.id===latest!.id);
    if(index>=0)logs.splice(index,1);
    logs.unshift(latest);
  }
  const dialog=document.querySelector<HTMLDialogElement>('#match-log')!;
  const select=dialog.querySelector('select')!;
  const summary=dialog.querySelector('p')!;
  const list=dialog.querySelector('ol')!;
  const download=dialog.querySelector<HTMLButtonElement>('[data-export]')!;
  select.replaceChildren(...logs.map((r,i)=>new Option(
    new Date(r.at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'  '+
    r.teams.map(t=>fighter(t.fighter)).join(' / ')+'  '+r.result!.total.join(' ∶ '),String(i))));
  select.hidden=download.disabled=!logs.length;
  function render(){
    list.replaceChildren();
    const r=logs[select.selectedIndex];
    if(!r){summary.textContent='完成单人对战或街区征战后，这里会保留最近 10 局。';return;}
    const end=r.steps.at(-1)!;
    const longest=[0,0];
    let run=0;
    r.steps.forEach((step,i)=>{
      run=r.steps[i-1]?.seat===step.seat?run+1:1;
      longest[step.seat]=Math.max(longest[step.seat],run);
    });
    summary.textContent=r===latest && !saved?'本机保存失败，请现在导出。':'';
    r.teams.forEach((t,p)=>{
      const line=document.createElement('span');
      line.dataset.side=String(p);
      line.textContent=fighter(t.fighter)+'　应急接入 '+end.reconnectSpent[p]+'/'+engine.reconnectLimit+
        '　绝技 '+Number(end.abilitySpent[p])+'/1　最长连续行动 '+longest[p]+' 次';
      summary.append(line);
    });
    for(let i=r.steps.length-1;i>=0;i--){
      const s=r.steps[i],li=document.createElement('li'),details=document.createElement('details');
      const heading=document.createElement('summary');
      heading.textContent=String(i+1).padStart(2,'0')+'　'+s.title;
      details.dataset.side=String(s.seat);
      const lines=[...s.events],sample=r.art?.[s.index];
      if(sample && sample.start!=='ready'){
        lines.push('卡图'+(sample.end==='failed'?'加载失败':sample.end==='ready'?'在动画期间载入':'尚未载入'));
      }
      const note=document.createElement('div');
      note.textContent=lines.join(' · ');
      const board=document.createElement('div');board.className='log-board';
      s.board.forEach((tile,j)=>{
        const cell=document.createElement('span'),c=tile.card;
        cell.dataset.side=String(c?.owner??tile.owner);
        cell.textContent=pos(j)+'　'+(c?String(c.power):'')+'\n'+(c?card(c.cid):port(tile));
        board.append(cell);
      });
      details.open=i===r.steps.length-1;
      details.append(heading,board);li.append(details);details.after(note);list.append(li);
    }
    list.scrollTop=0;
  }
  select.onchange=render;
  download.onclick=()=>{
    const r=logs[select.selectedIndex];
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}));
    a.download='过保对局-'+r.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  render();dialog.showModal();
}
