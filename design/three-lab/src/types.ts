export type Side = 0 | 1;
export interface BoardCard { cid: string; owner: Side; power: number; instance?: string; wire?: string; }
export interface Tile { r: number; c: number; owner: number; pawns: number; card: BoardCard | null; }
export interface Card { id: string; name: string; power: number; rank: number; type: string; Y: number[][]; R: number[][]; eff?: { type: string; amt?: number }; }
export interface View { id: string; revision: number; phase: string; turn: Side; board: Tile[]; hand?: string[]; fighters: string[]; names: string[]; lanes: number[][]; presentationSeed: number; result?: { winner: number; total: number[] }; lesson?: { id: string; title: string; prompt: string; completed: boolean; success: boolean }; }
export interface Preview { board: Tile[]; lanes: number[][]; placement: number | null; expanded: number[]; affected: number[]; changed: Record<string, number>; removed: number[]; }
export interface Motion { before: View; after: View; placement: { p: Side; ti: number; cid?: string }; preview: Preview; }
export interface Action { type: string; hi?: number; ti?: number; wire?: string; }
export interface Match { view(side: number): View; act(side: number, action: Action, revision?: number): { ok: boolean; error?: string; motion?: Motion }; finish(): unknown; chooseAction(side: number): Action; }
export interface Engine { cards: Record<string, Card>; create(config?: unknown): Match; legal(view: View, side: number, cid: string, ti: number): boolean; previewView(view: View, side: number, cid: string, ti: number, wire?: string): Preview | null; abilityOptions(view: View, side: number): number[]; previewAbility(view: View, side: number, ti: number): Preview | null; windupOptions(view: View, side: number): Array<{ ti: number }>; }
declare global { interface Window { GuobaoEngine: Engine; CardCopy: { text(card: Card): string }; CardUI: { socketMarkup(x: number, y: number, scale: number, idle?: boolean): string }; FlowData: { cards: Array<Card & { art?: string }> }; ThreeLab: Record<string, unknown>; } }
