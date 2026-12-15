// 仅在公网 3D 主页面启动。菜单在同源 iframe 内，战斗结算则在主页面写入。
(function(){
  'use strict';
  const P=window.GuobaoProfile, C=window.GuobaoCampaign;
  const ownerKey='guobao_cloud_v1', campaignKey='guobao_campaign_v1';
  const teams=['guobao_three_lineup_0','guobao_three_lineup_1'];
  const lessons=P.lessonIds, lessonKey=id=>'guobao_practice_done_'+id;
  const personal=[campaignKey,...teams,...lessons.map(lessonKey),'guobao_three_active_v1',
    'guobao_three_logs_v1','guobao_profile_v1','starlane_save_v1','guobao_before_campaign_v1','guobao_campaign_recovery_v1'];
  let menu, button, current, pending, busy=false, message='', lastCheck=0, lastRaw='', dirty=false;
  function local(key){return JSON.parse(localStorage.getItem(key)||'null');}
  function snapshot(){
    const three={};
    for(const k of teams) if(localStorage.getItem(k)!==null) three[k]=local(k);
    const data={version:1,campaign:P.campaign(),three,mastered:P.masteredLessons()};
    if(!P.validCloud(data)||P.error())throw Error('本机存档异常，请在场景设置中导出备份后恢复。');
    return data;
  }
  function raw(){return [campaignKey,...teams,...lessons.map(lessonKey)].map(k=>localStorage.getItem(k)).join('|');}
  async function fingerprint(data){
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
    return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function isHome(){return menu?.frameElement?.isConnected && menu.Flow.getRoute()==='home';}
  function label(){
    if(!button)return;
    button.textContent=pending?'处理存档':message?'账号 · 待同步':current?.account?(dirty?'正在同步':'账号 · 已同步'):'登录 / 绑定邮箱';
    button.title=message||'账号与云存档';
  }
  function reload(){
    history.replaceState(null,'','/three-lab/index.html?menu=home');
    location.reload();
  }
  function replace(values){
    const before=Object.keys(values).map(k=>[k,localStorage.getItem(k)]);
    function put(key,value){if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}
    try{for(const [key,value] of Object.entries(values))put(key,value);}
    catch{
      for(const [key,value] of before)try{put(key,value);}catch{}
      throw Error('浏览器空间不足，请导出本机备份后重试。');
    }
  }
  function apply(data,meta){
    if(!P.validCloud(data))throw Error('云存档校验失败，已保留本机档案。');
    const patch={[campaignKey]:JSON.stringify(data.campaign),[ownerKey]:JSON.stringify(meta)};
    for(const k of teams)patch[k]=data.three[k]?JSON.stringify(data.three[k]):null;
    for(const id of lessons)patch[lessonKey(id)]=data.mastered.includes(id)?'1':null;
    replace(patch);
    sessionStorage.removeItem('guobao_setup_shop_return_v1');
    reload();
  }
  async function request(action,body,meta){
    const headers={};
    if(body)headers['Content-Type']='application/json';
    if(meta)headers['If-None-Match']='"'+meta.account+'-'+meta.rev+'"';
    let res, value;
    try{
      res=await fetch('/api/account/'+action,{method:body?'POST':'GET',headers,credentials:'same-origin',
        cache:'no-store',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
      value=await res.json();
    }catch{throw Error('连接失败，本机进度已保留，联网后重试。');}
    if(res.status===409&&value.data){pending=value;throw Error('另一台设备更新了存档，请选择如何处理。');}
    if(!res.ok)throw Error(value.error||'操作未完成，请稍后再试。');
    return value;
  }
  function pristine(data){
    const c=data.campaign;
    // 首次进入首页也会自动写入左席的入门牌组。
    const initial=Object.entries(data.three).every(([key,team])=>
      team.fighter===(key===teams[0]?'linjin':'baici')&&!team.setupCustom&&!team.namedDecks?.some(Boolean)&&
      !Object.keys(team.setupDrafts||{}).length&&team.activeDeck==null&&team.soloOpponent==='baici'&&
      JSON.stringify(team.cards)===JSON.stringify(C.starter));
    return /^新秀\d{4}$/.test(c.nickname)&&!c.partner&&initial&&!data.mastered.length&&
      JSON.stringify({...c,nickname:undefined})===JSON.stringify(C.migrate());
  }
  function metadata(value,digest){return {account:value.account,rev:value.rev,digest};}
  async function reconcile(value){
    const prior=local(ownerKey);
    current=value;
    lastCheck=Date.now();
    message='';
    if(!value.account){
      if(prior)message='登录已过期，请用原邮箱登录。未同步的进度仍保留在本机。';
      return;
    }
    if(prior&&prior.account!==value.account)throw Error('检测到账号已切换，请刷新页面。');
    if(!value.data)return;
    const stamp=raw(),data=snapshot(),digest=await fingerprint(data),remote=await fingerprint(value.data);
    if(digest===remote){
      localStorage.setItem(ownerKey,JSON.stringify(metadata(value,digest)));
      lastRaw=stamp;dirty=stamp!==raw();pending=null;
    }else if((!prior&&pristine(data))||(prior&&prior.digest===digest&&value.rev>prior.rev)){
      if(isHome()&&!menu.document.querySelector('dialog[open]')&&JSON.stringify(snapshot())===JSON.stringify(data)){
        apply(value.data,metadata(value,remote));
      }else pending=value;
    }else if(prior&&prior.rev===value.rev&&prior.digest===remote){
      dirty=true;
    }else pending=value;
  }
  async function upload(){
    const before=local(ownerKey);
    if(!current?.account||before?.account!==current.account||pending)return;
    const stamp=raw(), data=snapshot(), digest=await fingerprint(data);
    if(digest!==before.digest){
      const saved=await request('save',{account:before.account,rev:before.rev,data});
      if(local(ownerKey)?.account!==saved.account)return;
      localStorage.setItem(ownerKey,JSON.stringify(metadata(saved,digest)));
      current.rev=saved.rev;
    }
    lastRaw=stamp;dirty=stamp!==raw();message='';
  }
  async function background(force=false){
    if(busy||pending||(!force&&document.hidden))return;
    busy=true;
    try{
      if(force||!current||Date.now()-lastCheck>60000){
        if(!force&&Date.now()-lastCheck<15000)return;
        lastCheck=Date.now();
        await reconcile(await request('me',null,local(ownerKey)));
      }
      if(current?.account&&!pending&&raw()!==lastRaw){dirty=true;label();await upload();}
    }catch(e){message=e.message;lastCheck=Date.now();if(!pending)current=null;}
    finally{busy=false;label();}
  }
  function summary(data){
    const c=data.campaign;
    return [c.nickname,C.recordBook(c).played+' 局',C.owned(c).length+' 种卡',C.balance(c)+' 信用点'].join(' · ');
  }
  function show(){
    const signed=!!current?.account;
    const dialog=menu.Flow.showDialog('账号与云存档','<form class="account-form"><strong></strong><p data-detail></p>'+
      (pending?'<p data-remote></p><p>合并会保留双方战绩和收藏，昵称和牌组采用云端版本。建议先导出本机备份。</p>'+
        '<button type="button" class="btn primary" data-merge>合并进度</button><button type="button" class="btn" data-pull>读取云存档</button>':
      signed?'<p>昵称、单人战绩、信用点、收藏和牌组会自动同步。天梯随账号登录。</p>'+
        '<button type="button" class="btn primary" data-sync>立即同步</button>':
        '<p>首次验证会将本机进度和游客天梯绑定到邮箱。已有账号可登录恢复，游客天梯分数不叠加。邮箱用于登录，验证码由 Resend 发送。</p>'+
        '<label>邮箱<input name="email" type="email" maxlength="254" autocomplete="email" required placeholder="name@example.com"></label>'+
        '<button type="button" class="btn" data-code>获取验证码</button>'+
        '<label>验证码<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required placeholder="6 位数字"></label>'+
        '<button type="submit" class="btn primary">登录 / 绑定邮箱</button>')+
      '<p role="status"></p><div class="account-options"><button type="button" class="btn" data-export>导出本机备份</button>'+
      (signed?'<button type="button" class="btn" data-logout>退出登录</button>':'')+'</div></form>');
    const find=q=>dialog.querySelector(q), form=find('form'), status=find('[role=status]');
    find('strong').textContent=signed?current.email+' · '+(pending?'待处理':dirty?'同步中':'云存档'):'游客 '+(current?.guest||'');
    try{find('[data-detail]').textContent='本机 · '+summary(snapshot());}catch(e){message=e.message;}
    status.textContent=message;
    find('[data-export]').onclick=()=>menu.Flow.exportSave();
    async function run(fn){
      if(busy){status.textContent='正在检查云存档，请稍后重试。';return;}
      busy=true;status.textContent='正在处理…';
      try{await fn();}
      catch(e){status.textContent=e.message;if(pending&&!find('[data-merge]'))show();}
      finally{busy=false;label();}
    }
    if(pending){
      find('[data-remote]').textContent='云端 · '+summary(pending.data);
      const choose=async merge=>{
        const cloud=pending,localData=snapshot();
        if(!merge&&!confirm('读取云存档将替换本机昵称、收藏、战绩和牌组。已导出需要保留的进度吗？')){status.textContent='已取消';return;}
        const digest=await fingerprint(cloud.data);
        let chosen=cloud.data;
        if(merge){
          chosen={version:1,campaign:C.merge(localData.campaign,cloud.data.campaign),
            mastered:Array.from(new Set([...localData.mastered,...cloud.data.mastered])),
            three:{...localData.three,...cloud.data.three}};
        }
        apply(chosen,metadata(cloud,digest));
      };
      find('[data-merge]').onclick=()=>run(()=>choose(true));
      find('[data-pull]').onclick=()=>run(()=>choose(false));
    }else if(!signed){
      let challenge, email;
      const send=find('[data-code]');
      send.onclick=()=>run(async()=>{
        if(!form.elements.email.reportValidity()){status.textContent='请填写邮箱';return;}
        email=form.elements.email.value.trim().toLowerCase();
        challenge=(await request('code',{email})).challenge;
        status.textContent='验证码已发送，10 分钟内有效。';
        send.disabled=true;
        let left=60;
        const timer=setInterval(()=>{
          send.textContent='重新发送（'+(--left)+' 秒）';
          if(!left||!send.isConnected){clearInterval(timer);send.disabled=false;send.textContent='重新获取验证码';}
        },1000);
        form.elements.code.focus();
      });
      form.onsubmit=event=>{
        event.preventDefault();
        run(async()=>{
          if(!challenge||email!==form.elements.email.value.trim().toLowerCase())throw Error('请先获取此邮箱的验证码。');
          const data=snapshot();
          localStorage.setItem('guobao_storage_check','1');localStorage.removeItem('guobao_storage_check');
          const value=await request('verify',{email,challenge,code:form.elements.code.value,owner:local(ownerKey)?.account,data});
          dialog.close();await reconcile(value);
          if(pending)show();
          else if(!pristine(data)||JSON.stringify(value.data)===JSON.stringify(data))reload();
        });
      };
    }else find('[data-sync]').onclick=()=>run(async()=>{
      await reconcile(await request('me'));
      if(pending){show();return;}
      if(!current?.account){show();return;}
      await upload();status.textContent='同步完成';
    });
    if(signed)find('[data-logout]').onclick=()=>run(async()=>{
      if(pending)throw Error('请先处理存档差异，避免丢失本机进度。');
      if(!confirm('退出前会先同步进度。退出将清除本机账号数据、未完对局及本机对局日志。需要保留的日志请先导出。')){status.textContent='已取消';return;}
      await upload();
      if(dirty)throw Error('本机存档已变化，请重试。');
      await request('logout',{});
      replace(Object.fromEntries([...personal,ownerKey].map(k=>[k,null])));
      sessionStorage.removeItem('guobao_setup_shop_return_v1');
      sessionStorage.removeItem('guobao_last_result_v1');
      reload();
    });
  }
  let saveTimer;
  function changed(){
    if(!current?.account||pending)return;
    dirty=true;label();clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>background(),200);
  }
  window.addEventListener('guobao-save',changed);
  window.GuobaoAccount={attach(frame){
    menu=frame;
    menu.addEventListener('guobao-save',changed);
    button=frame.document.createElement('button');
    button.type='button';button.className='btn text';button.dataset.account='';
    button.onclick=show;
    frame.document.querySelector('.eh-secondary-actions').prepend(button);
    label();
    background(true);
  }};
  window.addEventListener('storage',e=>{
    if(e.key===ownerKey && JSON.parse(e.oldValue||'null')?.account!==JSON.parse(e.newValue||'null')?.account)reload();
  });
  window.addEventListener('online',()=>background(true));
  document.addEventListener('visibilitychange',()=>background(true));
  setInterval(()=>background(),2000);
  // 直接进入房间或继续旧局时，菜单可能不会创建。
  const early=document.querySelector('#setup iframe')?.contentWindow;
  if(early?.Flow?.getRoute()==='home')window.GuobaoAccount.attach(early);
}());
