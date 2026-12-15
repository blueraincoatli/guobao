import profile from '../game/profile.js';
import { playerId } from './ladder.mjs';

const { validCloud } = profile();
const uuid = () => crypto.randomUUID().replaceAll('-', '');
const day = 86400000;
const ttl = 90 * day;
const json = (value, status = 200) => Response.json(value, {status, headers:{'Cache-Control':'private, no-store'}});
const fail = (error, status = 400) => json({error}, status);
async function hash(text) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(data), n=>n.toString(16).padStart(2,'0')).join('');
}
function cookieName(req) { return req.url.startsWith('https:') ? '__Host-gb_session' : 'gb_session'; }
function cookie(req, name, value, seconds) {
  return name+'='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+seconds+(req.url.startsWith('https:')?'; Secure':'');
}
function withSession(req, response, token) {
  response.headers.append('Set-Cookie',cookie(req,cookieName(req),token,token?ttl/1000:0));
  // 原游客凭据无法再访问已绑定的天梯身份。
  response.headers.append('Set-Cookie',cookie(req,'gb_player',uuid(),31536000));
  return response;
}
async function sendCode(env, email, code) {
  if (!env.RESEND_API_KEY) throw Error('mail unavailable');
  const response = await fetch('https://api.resend.com/emails', {
    method:'POST', headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({from:'义体过保 <'+env.ACCOUNT_FROM+'>',to:[email],subject:'义体过保 · 登录验证码',
      text:'你的登录验证码是 '+code+'，10 分钟内有效。请勿将验证码告诉他人。如果没有请求登录，请忽略此邮件。'})
  });
  if (!response.ok || !(await response.json()).id) throw Error('delivery failed');
}
function codeNumber() {
  const n = new Uint32Array(1);
  do { crypto.getRandomValues(n); } while(n[0]>=4294000000);
  return String(n[0]%1000000).padStart(6,'0');
}

export class Accounts {
  constructor(ctx,env) {
    this.env=env;
    this.storage=ctx.storage;
    this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, email TEXT UNIQUE, rank_id TEXT UNIQUE, rev INTEGER, data TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, account TEXT, expires INTEGER)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS expiry ON sessions(expires)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS codes (email TEXT PRIMARY KEY, challenge TEXT, digest TEXT, sent INTEGER, attempts INTEGER)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS sent_at ON codes(sent)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS quota (day INTEGER PRIMARY KEY, count INTEGER)');
  }
  row(sql,...args) { return this.sql.exec(sql,...args).toArray()[0]; }
  async issue(email) {
    if (!/^[a-z0-9_+.-]{1,64}@[a-z0-9.-]+\.[a-z]{2,63}$/.test(email)||email.length>254) return fail('请填写有效邮箱');
    const code=codeNumber(), challenge=uuid(), digest=await hash(challenge+code);
    const now=Date.now(), today=Math.floor(now/day);
    this.sql.exec('DELETE FROM codes WHERE sent<=?',now-600000);
    this.sql.exec('DELETE FROM sessions WHERE expires<=?',now);
    this.sql.exec('DELETE FROM quota WHERE day<?',today-31);
    if(this.row('SELECT 1 FROM codes WHERE email=? AND sent>?',email,now-60000)) return fail('请等待 60 秒再获取验证码',429);
    if((this.row('SELECT count FROM quota WHERE day=?',today)?.count||0)>=95 ||
      (this.row('SELECT sum(count) AS n FROM quota WHERE day>=?',today-30).n||0)>=2900) return fail('今日发信额度已用完，请稍后再试',429);
    this.sql.exec('INSERT INTO quota VALUES(?,1) ON CONFLICT(day) DO UPDATE SET count=count+1',today);
    this.sql.exec('INSERT OR REPLACE INTO codes VALUES(?,?,?,?,0)',email,challenge,digest,now);
    try { await sendCode(this.env,email,code); }
    catch { this.sql.exec('DELETE FROM codes WHERE challenge=?',challenge);return fail('验证码未能发出，请稍后重试',503); }
    return json({challenge});
  }
  view(row) {
    if (!row) return {account:null};
    const [name,domain]=row.email.split('@');
    return {account:row.id,email:name[0]+'***@'+domain,rev:row.rev,data:JSON.parse(row.data)};
  }
  async fetch(req) {
    const path=new URL(req.url).pathname;
    const session=(req.headers.get('Cookie')||'').split(/;\s*/).find(c=>c.startsWith(cookieName(req)+'='))?.split('=')[1];
    const token=session?await hash(session):'';
    const guest=playerId(req);
    const body=req.method==='POST'?await req.json():{};
    const user=this.row('SELECT a.* FROM accounts a JOIN sessions s ON a.id=s.account WHERE s.token=? AND s.expires>?',token,Date.now());
    if(path==='/internal/rank') {
      const id=user?.rank_id || (guest&&!this.row('SELECT 1 FROM accounts WHERE rank_id=?',guest)?guest:null);
      return json({id});
    }
    if(path==='/api/account/me') {
      if(!user) return json({account:null,guest:guest?(await hash(guest)).slice(0,12):null});
      if(req.headers.get('If-None-Match')==='"'+user.id+'-'+user.rev+'"') return json({account:user.id,rev:user.rev,email:this.view(user).email});
      return json(this.view(user));
    }
    if(path==='/api/account/logout') {
      this.sql.exec('DELETE FROM sessions WHERE token=?',token);
      return withSession(req,json({ok:true}),'');
    }
    if(path==='/api/account/save') {
      if (!user || body.account!==user.id) return fail('请重新登录原账号',401);
      if (body.rev!==user.rev) return json(this.view(user),409);
      if (!validCloud(body.data)) return fail('存档校验未通过，已保留原有进度');
      this.sql.exec('UPDATE accounts SET data=?,rev=rev+1 WHERE id=?',JSON.stringify(body.data),user.id);
      return json({account:user.id,rev:user.rev+1});
    }
    if(user) return fail('请先退出当前账号',409);
    const email=String(body.email||'').trim().toLowerCase();
    if(path==='/api/account/code')return this.issue(email);
    if(path!=='/api/account/verify')return fail('未知操作',404);
    if(!validCloud(body.data))return fail('当前存档无法同步，请先恢复本机备份');
    const challenge=String(body.challenge||'');
    const secret=uuid()+uuid(), key=await hash(secret);
    const digest=await hash(challenge+String(body.code));
    return this.storage.transactionSync(()=>{
      const item=this.row('SELECT * FROM codes WHERE email=? AND challenge=?',email,challenge);
      if(!item||item.sent<=Date.now()-600000||item.attempts>=5) return fail('验证码已失效，请重新获取');
      if(item.digest!==digest){
        this.sql.exec('UPDATE codes SET attempts=attempts+1 WHERE email=?',email);
        return fail('验证码不正确');
      }
      this.sql.exec('DELETE FROM codes WHERE email=?',email);
      let row=this.row('SELECT * FROM accounts WHERE email=?',email);
      if(body.owner && row?.id!==body.owner)return fail('此设备有其他账号的进度，请先用原邮箱登录');
      if(!row) {
        const id=uuid();
        const rank=guest&&!this.row('SELECT 1 FROM accounts WHERE rank_id=?',guest)?guest:uuid();
        this.sql.exec('INSERT INTO accounts VALUES(?,?,?,1,?)',id,email,rank,JSON.stringify(body.data));
        row=this.row('SELECT * FROM accounts WHERE id=?',id);
      }
      this.sql.exec('INSERT INTO sessions VALUES(?,?,?)',key,row.id,Date.now()+ttl);
      return withSession(req,json(this.view(row)),secret);
    });
  }
}
