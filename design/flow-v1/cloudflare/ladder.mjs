// 只有房间服务能提交结算。公开接口只返回名次、昵称和比赛统计。
export function playerId(request) {
  return request.headers.get('Cookie')?.match(/(?:^|;\s*)gb_player=([a-f0-9]{32})(?:;|$)/)?.[1] || null;
}

export class Ladder {
  constructor(ctx) {
    this.storage = ctx.storage;
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, name TEXT, score INTEGER, games INTEGER, wins INTEGER)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS ranking ON players(score DESC,id)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS results (match TEXT PRIMARY KEY, pair TEXT, day INTEGER, receipt TEXT)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS daily ON results(pair,day)');
  }

  standings(id) {
    const top = this.sql.exec('SELECT name,score,games,wins,id=? AS mine FROM players ORDER BY score DESC,id LIMIT 50',id).toArray();
    const me = this.sql.exec('SELECT name,score,games,wins FROM players WHERE id=?',id).toArray()[0];
    if (me) me.place = 1 + this.sql.exec('SELECT count(*) AS n FROM players WHERE score>? OR (score=? AND id<?)',me.score,me.score,id).one().n;
    return {top,me:me || null};
  }

  settle({match,players,winner,at}) {
    const existing = this.sql.exec('SELECT receipt FROM results WHERE match=?',match).toArray()[0];
    if (existing) return JSON.parse(existing.receipt);
    const pair = players.map(p=>p.id).sort().join('/');
    const day = Math.floor((at+8*3600000)/86400000);
    const count = this.sql.exec('SELECT count(*) AS n FROM results WHERE pair=? AND day=?',pair,day).one().n;
    if (count>=3) return {message:'今日与该对手已有 3 场排位，本局不计分'};
    const scores = players.map(p=>this.sql.exec('SELECT score FROM players WHERE id=?',p.id).toArray()[0]?.score ?? 1000);
    const expected = 1/(1+10**((scores[1]-scores[0])/400));
    const actual = winner<0 ? 0.5 : winner===0 ? 1 : 0;
    const change = Math.round(32*(actual-expected));
    const ranks = players.map(({id,name},i)=>{
      const delta = i ? -change : change;
      const score = scores[i]+delta;
      this.sql.exec(`INSERT INTO players VALUES(?,?,?,1,?)
        ON CONFLICT(id) DO UPDATE SET name=excluded.name,score=excluded.score,games=games+1,wins=wins+excluded.wins`,
        id,name,score,Number(i===winner));
      return {score,delta};
    });
    const receipt = {ranks};
    this.sql.exec('INSERT INTO results VALUES(?,?,?,?)',match,pair,day,JSON.stringify(receipt));
    return receipt;
  }

  async fetch(request) {
    const headers = {'Cache-Control':'private, no-store'};
    if (request.method==='GET') return Response.json(this.standings(playerId(request)),{headers});
    const result = await request.json();
    return Response.json(this.storage.transactionSync(()=>this.settle(result)),{headers});
  }
}
