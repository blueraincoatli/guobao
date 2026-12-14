import type { BoardRenderer } from './renderer';
import type { Action, View } from './types';

const engine=window.GuobaoEngine;
const locationOf=(ti:number)=>'上中下'[Math.floor(ti/5)]+'路第'+(ti%5+1)+'列';
const smooth=(t:number)=>t*t*(3-2*t);
const revealMs=360, hoverMs=950, moveMs=560;

function describe(view:View, action:Action) {
  const {cid,ti,wire,target}=action;
  const location=ti===undefined?'':locationOf(ti);
  const nameAt=(i:number)=>engine.cards[view.board[i].card!.cid].name;
  if(ti!==undefined && cid){
    const card=engine.cards[cid], next=engine.previewView(view,1,cid,ti,wire);
    const verb=card.type==='spell'?'施放':card.type==='replace'?'换装':'部署';
    const parts:string[]=[];
    if(wire)parts.push(wire==='up'?'斜上飞线':'斜下飞线');
    if(next){
      const placed=next.board[ti].card;
      const changed=Object.keys(next.changed).map(Number).filter(i=>i!==next.placement && !next.removed.includes(i));
      const ports=next.expanded.filter(i=>view.board[i].owner!==next.board[i].owner || view.board[i].pawns!==next.board[i].pawns);
      if(card.type==='replace' && placed)parts.push('替换'+nameAt(ti)+'，新牌威力 '+placed.power);
      else if(next.removed.length)parts.push('移除'+next.removed.map(nameAt).join('、'));
      else if(changed.length){
        const first=changed[0], delta=next.changed[first];
        parts.push(nameAt(first)+' 威力 '+(delta>0?'+':'')+delta+(changed.length>1?' 等 '+changed.length+' 处变化':''));
      }else if(card.eff?.type==='draw'){
        const count=Math.min(view.deckCounts?.[1]??0,1+(card.eff.amt??0));
        parts.push(count?'共抽 '+count+' 张牌':'牌库已空');
      }else if(card.eff?.type==='suppress'){
        const count=next.affected.filter(i=>next.board[i].pawns<view.board[i].pawns).length;
        if(count)parts.push(count+' 个接口降级');
      }
      if(ports.length)parts.push(ports.length<=2 && !parts.length?'接通'+ports.map(locationOf).join('、'):'接通 '+ports.length+' 个接口');
      if(!parts.length)parts.push(next.placement!==null && placed?'部署威力 '+placed.power:'未命中目标');
    }
    return {verb,name:card.name,location,detail:parts.join(' · ')};
  }
  if(action.type==='ability' && ti!==undefined){
    const ability=engine.abilities[view.fighters[1]], next=engine.previewAbility(view,1,ti);
    const old=view.board[ti].card, cell=next?.board[ti];
    let detail=ability.text;
    if(cell){
      if(old)detail=nameAt(ti)+(cell.card?' 威力 '+old.power+' → '+cell.card.power:' 被击破，接口归零');
      else detail=cell.owner===1?'接通 '+cell.pawns+' 级接口':'拆除接口，恢复中立';
    }
    return {verb:'绝技',name:ability.name,location,detail};
  }
  if(action.type==='reconnect')return {verb:'使用',name:'应急接入',location,
    detail:'建立 '+engine.reconnectLevel+' 级接口，保护至电脑下次行动结束'};
  if(action.type==='windup' && target!==undefined)return {verb:'发动',name:'起势',location,
    detail:'锁定'+locationOf(target)+'的'+nameAt(target)+'，下手可击破'};
  return {verb:'选择',name:'轮空',location,detail:'本回合不出牌'};
}

/** Keep the engine on the old revision while the opponent shows the chosen move. */
export class AiTurn {
  private panel=document.getElementById('ai-action')!;
  private target=document.getElementById('ai-target')!;
  private lock=document.getElementById('ai-lock')!;
  private frame=0;
  private action?:Action;
  last?:ReturnType<typeof describe>;

  constructor(private board:BoardRenderer, private reduced:()=>boolean, private showBoard:()=>void){}

  play(view:View, action:Action, commit:()=>void) {
    const text=describe(view,action);
    const {panel,board}=this;
    const {cid,wire,ti}=action;
    this.action=action;
    panel.dataset.kind=action.type;
    panel.querySelector('span')!.textContent='电脑'+text.verb;
    panel.querySelector('strong')!.textContent=text.name;
    panel.querySelector('b')!.textContent=text.location;
    panel.querySelector('p')!.textContent=text.detail;
    let elapsed=0, previous=0, still=this.reduced();
    const tick=(now:number)=>{
      // A suspended tab, a long frame or an open card inspector must not swallow the reveal.
      if(document.hidden || document.querySelector('#card-inspector[open], #lab-settings[open], #fallback:not([hidden]), #battle-loading:not([hidden])')){
        previous=0;
        this.frame=requestAnimationFrame(tick);
        return;
      }
      if(!previous){
        this.showBoard();
        if(panel.hidden){
          panel.hidden=false;
          this.layout();
          window.GuobaoSound.play('tick');
        }
        // On short landscape screens the hand tray may have scrolled the board out of view.
        if(panel.getBoundingClientRect().top<0)panel.scrollIntoView({block:'nearest',behavior:'instant'});
      }else elapsed+=Math.max(0,Math.min(100,now-previous));
      previous=now;
      still ||= this.reduced();
      const flying=cid && !still;
      const hold=flying ? hoverMs : still ? 1050 : 1550;
      const travel=elapsed-hold-(flying?revealMs:0);
      if(travel >= (flying?moveMs:0)){
        panel.dataset.stage='resolve';
        board.clearIncoming();
        this.last=text;
        commit();
        return;
      }
      const stage=flying && elapsed<revealMs?'reveal':travel>0?'move':'hover';
      if(cid && ti!==undefined){
        const reveal=1-(1-Math.min(1,elapsed/revealMs))**3;
        board.showIncoming(cid,wire||'',ti,still?1:reveal,smooth(Math.max(0,travel)/moveMs));
      }
      if(panel.dataset.stage!==stage)panel.dataset.stage=stage;
      this.frame=requestAnimationFrame(tick);
    };
    tick(performance.now());
  }

  layout(){
    if(!this.action || this.panel.hidden)return;
    const bounds=this.panel.parentElement!.getBoundingClientRect();
    const mark=(path:HTMLElement, ti?:number)=>{
      if(ti===undefined){path.removeAttribute('d');delete path.dataset.ti;return;}
      const corners=this.board.tileCorners(ti);
      path.dataset.ti=String(ti);
      // Four short brackets follow the projected corners, including the foreshortened back row.
      path.setAttribute('d',corners.map(({x,y},i)=>{
        const arm=(j:number)=>[(corners[j].x-x)*.22,(corners[j].y-y)*.22];
        const [dx,dy]=arm((i+3)%4);
        return 'M'+(x-bounds.left+dx)+' '+(y-bounds.top+dy)+'l'+(-dx)+' '+(-dy)+' '+arm((i+1)%4).join(' ');
      }).join(' '));
    };
    mark(this.target,this.action.ti);
    mark(this.lock,this.action.target);
    const top=this.board.tileCorners(2)[0].y-bounds.top;
    this.panel.style.setProperty('--board-top',top+'px');
  }

  hide(){
    if(!this.action)return;
    cancelAnimationFrame(this.frame);
    this.board.clearIncoming();
    this.action=undefined;
    this.panel.hidden=true;
    delete this.panel.dataset.stage;
    for(const path of [this.target,this.lock]){
      path.removeAttribute('d');
      delete path.dataset.ti;
    }
  }
}
