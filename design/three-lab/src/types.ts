export type Side = 0 | 1;
export interface BoardCard { cid: string; owner: Side; power: number; growth?: number; instance?: string; wire?: string; }
export interface Tile { r: number; c: number; owner: number; pawns: number; card: BoardCard | null; reconnectGuard?: Side; }
export interface Card { id: string; name: string; power: number; rank: number; type: string; Y: number[][]; R: number[][]; eff?: { type: string; amt?: number; limit?: number }; }
export interface WindupMark {ti:number;target:number;active:boolean;}
export interface View { ranked?:boolean; ladder?:{message?:string;ranks?:Array<{score:number;delta:number}>}; online?: boolean; seat?: number; paused?: boolean; swapDone?: boolean[]; canStart?: boolean; players?: {name:string;configured:boolean;connected:boolean;fighter:string}[]; id: string; revision: number; phase: string; turn: Side; board: Tile[]; hand?: string[]; fighters: string[]; names: string[]; lanes: number[][]; windup?:Array<WindupMark|null>;windupSpent?:boolean[];abilitySpent?:boolean[];reconnectSpent?:number[];presentationSeed: number; result?: { winner: number; total: number[] }; lesson?: { id: string; title: string; prompt: string; completed: boolean; success: boolean }; }
export interface Preview { board: Tile[]; lanes: number[][]; placement: number | null; expanded: number[]; affected: number[]; changed: Record<string, number>; removed: number[];windup?:Array<WindupMark|null>; }
export interface Motion { before: View; after: View; placement: { p: Side; ti: number; cid?: string }; preview: Preview; }
export interface Action { type: string; indices?:number[]; hi?: number; ti?: number; wire?: string; }
export interface Match { view(side: number): View; act(side: number, action: Action, revision?: number): { ok: boolean; error?: string; motion?: Motion }; finish(): unknown; chooseAction(side: number): Action; }
export interface Engine { validateDeck(cards: string[]): {valid:boolean; errors:string[]}; cards: Record<string, Card>; create(config?: unknown): Match; legal(view: View, side: number, cid: string, ti: number): boolean; previewView(view: View, side: number, cid: string, ti: number, wire?: string): Preview | null; abilities: Record<string,{name:string;text:string}>; reconnectLimit: number; reconnectLevel: number; reconnectOptions(view: View, side: Side): number[]; previewReconnect(view: View, side: Side, ti: number): Preview | null; abilityOptions(view: View, side: number): number[]; previewAbility(view: View, side: number, ti: number): Preview | null; windupOptions(view: View, side: number): Array<{ ti: number; target: number }>; }
declare global { interface Window { GuobaoSound: { readonly volume:number; play(name:'tick'|'up'):void; motion(action:Motion,scoreDelay?:number):void; reset():void }; GuobaoEngine: Engine; GuobaoChallenges:Array<{fighter:string;name:string;deck:string[]}>; GuobaoProfile:{playerName(side:number):string;completeLesson(id:string):boolean;updateCampaign<T>(fn:(archive:unknown)=>T):T}; GuobaoCampaign: {soloRank(archive:unknown,id:string):unknown;rankText(rank:unknown):string;starter:string[];recordSolo(archive:unknown,id:string,npc:number,result:NonNullable<View['result']>,campaign:boolean):{dust:number;cards:string[]}}; GuobaoRoom: {connect(options: {roomId:string;role:string;token?:string;code?:string}): RoomClient}; GuobaoPresentation: { reactions(m: Motion,cards: Record<string,Card>): string[];installed(v: View,cards: Record<string,Card>): Array<{lanes:number[];cores:number}>;finale(v:View): {variant:number;poses:string[]} }; CardCopy: { text(card: Card): string }; CardUI: { socketMarkup(x: number, y: number, scale: number, idle?: boolean): string }; FlowData: { cards: Array<Card & { art?: string }>; fighters: Array<{id:string;name:string;art:string}> }; ThreeLabReplays: Array<{id: string;title: string;motion: Motion}>; ThreeLab: Record<string, unknown>; } }

export interface RoomClient {
  status: string;
  send(message: Record<string, unknown>): boolean;
  close(): void;
  onstate(fn: (message: {view:View;motion?:Motion}) => void): unknown;
  onstatus(fn: (message:{status:string}) => void): unknown;
  onerror(fn: (message:{message:string}) => void): unknown;
}
