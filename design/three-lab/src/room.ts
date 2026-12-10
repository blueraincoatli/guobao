import type { Action, Motion, RoomClient, View } from './types';
import { setup } from './setup';

const byId = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
export class RoomSession {
  view?: View;
  publicView?: View;
  client: RoomClient;
  private pending = false;
  private configuring = false;
  private panel = byId<HTMLDialogElement>('room-panel');
  private button = byId<HTMLButtonElement>('room-action');
  private info = byId('room-info');
  constructor(params:URLSearchParams, private render:(view:View, motion?:Motion) => void) {
    const roomId = params.get('room')!, role = params.get('role') || 'player';
    const host = role === 'host' ? JSON.parse(sessionStorage.getItem('guobao_three_host_' + roomId) || 'null') : null;
    if (host) this.invite(roomId, host.joinCode);
    this.panel.oncancel = event => event.preventDefault();
    this.show('正在连接客厅');
    this.client = window.GuobaoRoom.connect({roomId, role, token:host?.hostToken, code:params.get('code') || ''});
    this.client.onstate(({view, motion}) => {
      if (!this.view || view.id !== this.view.id || view.revision !== this.view.revision) this.pending = false;
      this.view = view;
      const {hand: _hand, ...board} = view;
      this.publicView = {...board, seat:-1};
      if (view.phase !== 'lobby') this.render(view, motion);
      this.update();
    });
    this.client.onstatus(({status}) => {
      if (status === 'reconnecting') { this.pending = false; this.show('连接中断，正在恢复本席'); }
    });
    this.client.onerror(({message}) => {
      this.pending = false;
      if (this.view && this.view.phase !== 'lobby') this.render(this.view);
      this.update();
      this.info.textContent = message;
      if (!this.panel.open) byId('status').textContent = message;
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
    byId<HTMLInputElement>('room-invite').value = url.href;
  }
  get player() { return this.view?.seat === 0 || this.view?.seat === 1; }
  get connected() { return this.client.status === 'connected' && !this.view?.paused && !this.pending; }
  send(action:Action) {
    const view = this.view;
    if (!view || !this.player || !this.connected) return false;
    this.pending = this.client.send({type:'action', action, revision:view.revision, matchId:view.id, actionId:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')});
    return this.pending;
  }
  restart() { if (!this.player && this.view?.canStart) this.client.send({type:'start'}); }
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
    byId('invite-field').hidden = v.phase !== 'lobby' || this.player;
    if (v.phase === 'lobby') {
      const players = v.players || [];
      const message = players.map((p,i) => (i ? '右席' : '左席') + (p.connected ? p.configured ? '已就绪' : '配置中' : '待加入')).join(' · ');
      if (!this.player) this.show(message, v.canStart ? '开始对局' : undefined, () => this.restart());
      else if (!players[v.seat!]?.configured && !this.configuring) {
        this.configuring = true;
        this.show(message);
        setup(() => {}, team => {
          this.configuring = false;
          this.client.send({type:'configure', fighter:team.fighter, cards:team.cards});
          this.show('正在提交出阵配置');
        }, v.seat as 0|1);
      } else if (!this.configuring) this.show(message + ' · 等待投影端开局');
    } else if (v.paused) this.show('有设备暂时离线，重连后继续对局');
    else if (v.phase === 'swap') {
      const ready = this.player && !v.swapDone?.[v.seat!] && !this.pending;
      this.show('双方确认出阵后开始行动', ready ? '确认出阵' : undefined, () => { this.send({type:'ready'}); this.update(); });
    } else this.panel.close();
  }
}

