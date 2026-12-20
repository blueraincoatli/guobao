import type { Action, Motion, RoomClient, View } from './types';
import { openingControls, showInitiative } from './opening';
import { gameAssets } from './battle-loading';
import { setup } from './setup';

const byId = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
declare function qrcode(version:number, level:string):{addData(data:string):void;make():void;createSvgTag(options:object):string};
export class RoomSession {
  view?: View;
  publicView?: View;
  client: RoomClient;
  private pending = false;
  private configuring: 'editing' | 'submitting' | null = null;
  private panel = byId<HTMLDialogElement>('room-panel');
  private button = byId<HTMLButtonElement>('room-action');
  private info = byId('room-info');
  readonly assets=gameAssets().assets;
  private previews?: Record<string,HTMLImageElement>;
  private number = '';
  private render?: (view:View, motion?:Motion) => void;
  attach(render:NonNullable<RoomSession['render']>) {
    this.render=render;
    if(this.view && this.view.phase!=='lobby') render(this.view);
  }
  constructor(params:URLSearchParams) {
    const roomId = params.get('room')!, role = params.get('role') || 'player';
    const host = role === 'host' ? JSON.parse(sessionStorage.getItem('guobao_three_host_' + roomId) || 'null') : null;
    const hosted=document.documentElement.hasAttribute('data-hosted');
    if(hosted) {
      this.number=/^([1-9]\d{5})-[a-f0-9]{32}$/.exec(roomId)?.[1] || '';
      byId('room-heading').textContent=this.number?'房间号 '+this.number:'在线双人对战';
      void gameAssets().previews.then(images=>this.previews=images);
      const copy=byId<HTMLButtonElement>('copy-invite');
      copy.textContent='复制邀请链接';
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(location.href);this.info.textContent='已复制邀请链接';}
        catch{this.info.textContent='请把房间号告诉对手';}
      };
    }
    if (host) this.invite(roomId, host.joinCode);
    this.panel.oncancel = event => event.preventDefault();
    this.show(hosted?'正在入席…':'正在连接客厅');
    this.client = window.GuobaoRoom.connect({roomId, role, token:host?.hostToken, code:params.get('code') || ''});
    this.client.onstate(({view, motion}) => {
      if (!this.view || view.id !== this.view.id || view.revision !== this.view.revision) this.pending = false;
      this.view = view;
      // 对方先提交时，本席仍可能收到尚未就绪的大厅快照。等本席得到确认再结束提交。
      if (this.configuring && (view.phase !== 'lobby' || view.players?.[view.seat!]?.configured)) {
        this.configuring = null;
        const dialog=byId<HTMLDialogElement>('setup');
        if (dialog.open) { dialog.close(); dialog.replaceChildren(); }
      }
      const {hand: _hand, ...board} = view;
      this.publicView = {...board, seat:-1};
      if (view.phase !== 'lobby') {
        if(this.render) this.render(view,motion);
        else void this.assets.then(assets=>{
          if(!this.render && this.view===view) assets.request(view.hand || []);
        });
      }
      this.update();
    });
    this.client.onstatus(({status}) => {
      if (status === 'reconnecting') {
        this.pending = false;
        if(this.configuring==='submitting')this.configuring=null;
        if(this.view && this.view.phase==='playing')this.render?.(this.view);
        this.show('连接中断，正在恢复本席');
      }
    });
    this.client.onerror(({message}) => {
      this.pending = false;
      if(this.configuring==='submitting'){
        this.configuring=null;
        this.show(message,'重新装配',()=>this.update());
        return;
      }
      if (this.view && this.view.phase !== 'lobby') this.render?.(this.view);
      this.update();
      this.info.textContent = message;
      if (this.view?.online && this.view.phase==='ended') byId('rematch-status').textContent=message;
      else if (!this.panel.open) byId('status').textContent = message;
    });
  }
  private async invite(room:string, code:string) {
    const url = new URL(location.href);
    try {
      const network = await (await fetch('/api/network')).json();
      if (network.publicUrl) {
        const publicUrl = new URL(network.publicUrl);
        url.protocol = publicUrl.protocol;
        url.host = publicUrl.host;
      } else if (['localhost','127.0.0.1'].includes(url.hostname) && network.addresses?.length) url.hostname = network.addresses.find((ip:string) => ip.startsWith('192.168.')) || network.addresses[0];
    } catch { /* 仍显示当前地址。 */ }
    url.search = new URLSearchParams({room,role:'player',code}).toString(); url.hash = '';
    const input=byId<HTMLInputElement>('room-invite');
    input.value=url.href;
    const qr=qrcode(0,'M');qr.addData(url.href);qr.make();
    byId('invite-qr').innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true});
    byId('copy-invite').onclick=async()=>{
      try {await navigator.clipboard.writeText(url.href);this.info.textContent='邀请地址已复制';}
      catch {input.focus();input.select();this.info.textContent=document.execCommand('copy')?'邀请地址已复制':'已选中邀请地址，可长按复制';}
    };
  }
  get player() { return this.view?.seat === 0 || this.view?.seat === 1; }
  get connected() { return this.client.status === 'connected' && !this.view?.paused && !this.pending; }
  send(action:Action) {
    const view = this.view;
    if (!view || !this.player || !this.connected) return false;
    this.pending = this.client.send({type:'action', action, revision:view.revision, matchId:view.id, actionId:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')});
    return this.pending;
  }
  restart() {
    const v=this.view;
    if (!this.player && v?.canStart) this.client.send({type:'start'});
    if (this.player && v?.online && v.phase==='ended' && v.rematch) {
      this.client.send({type:'rematch',matchId:v.id,ready:!v.rematch[v.seat!]});
    }
  }
  updateRematch(v:View) {
    const button=byId<HTMLButtonElement>('ending-again'), note=byId('rematch-status');
    const votes=v.rematch;
    button.hidden=!votes;
    note.hidden=!votes;
    if(!votes)return;
    const waiting=votes[v.seat!], invited=votes[1-v.seat!], settling=v.ranked && !v.ladder;
    button.disabled=!!settling || (!!v.paused && !waiting);
    button.textContent=waiting?'取消等待':invited?'接受再战':'再来一局';
    note.textContent=v.paused?'对手已离线，等待重连':settling?'积分结算后可再战':
      waiting?'已邀请对手，等待回应':invited?'对手想再来一局':'再战轮换先手，沿用双方角色和牌组';
  }
  private show(message:string, label?:string, action?:()=>void) {
    this.info.textContent = message;
    this.button.hidden = !label;
    this.button.textContent = label || '';
    this.button.onclick = action || null;
    if (!this.panel.open) this.panel.showModal();
  }
  private update() {
    const v = this.view;
    if (!v) return;
    showInitiative(this.panel,v);
    this.panel.querySelector('fieldset')?.remove();
    byId('invite-field').hidden = v.phase !== 'lobby' || this.player;
    byId('copy-invite').hidden = v.phase !== 'lobby' || (this.player && !v.online);
    if (v.phase === 'lobby') {
      const players = v.players || [];
      const message = players.map((p,i) => (i ? '右席' : '左席') + (p.connected ? ' '+p.name+' ' : '') + (p.connected ? p.configured ? '已就绪' : '配置中' : '待加入')).join(' · ');
      if (!this.player) this.show(message, v.canStart ? '开始对局' : undefined, () => this.restart());
      else if (!players[v.seat!]?.configured && !this.configuring) {
        this.configuring = 'editing';
        this.show(message);
        setup(() => {}, (team,ranked) => {
          this.configuring = 'submitting';
          this.show('正在提交出阵配置');
          this.client.send({type:'configure', fighter:team.fighter, cards:team.cards, name:window.GuobaoProfile.playerName(0),ranked});
        }, v.seat as 0|1,Promise.resolve(),!!v.online,this.number);
      } else if (!this.configuring) this.show(message + (v.online ? ' · 双方装配就绪后自动开赛' : ' · 等待投影端开局'));
    } else if (v.paused && v.phase!=='ended') this.show('有设备暂时离线，重连后继续对局');
    else if (v.phase === 'swap') {
      const ready = this.player && !v.swapDone?.[v.seat!] && !this.pending;
      if(ready)this.button.before(openingControls(v,action=>{if(this.send(action))this.update();},this.previews));
      this.show((v.online?(v.ranked?'天梯排位':'友谊赛 · 不计排名')+' · ':'')+'双方确认出阵后开始行动', ready ? '确认出阵' : undefined, () => { this.send({type:'ready'}); this.update(); });
    } else this.panel.close();
  }
}

