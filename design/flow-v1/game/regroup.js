// 只在当前玩家的私牌视图中打开。
window.openRegroup = function (view, submit) {
  const limit = view.regroupLimit || 0;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label','轮空与战术重组');
  dialog.style.cssText = 'position:fixed;inset:0;margin:auto;width:min(440px,92vw);max-height:88dvh;overflow:auto;box-sizing:border-box;background:#111d25;color:#edf7f8;border:1px solid #668c94;border-radius:12px;padding:20px;font:15px/1.5 system-ui;text-align:left';
  const selected = new Set();
  const title = document.createElement('strong');
  title.style.fontSize='20px';
  title.textContent='轮空 · 战术重组';
  const hint = document.createElement('p');
  hint.textContent = limit ? '最多换 '+limit+' 张，换下的牌沉底。重组结束本回合，清零轮空计数。'
    : !view.hand.length ? '没有手牌可换。' : !view.deckCounts[view.turn] ? '牌库已空。' : '双方已连续重组，本回合不能再换牌。';
  dialog.append(title,hint);
  function button(text, handler) {
    const b=document.createElement('button');
    b.type='button';
    b.style.cssText='display:block;position:static;width:100%;height:auto;min-height:42px;margin:6px 0;padding:8px;border:1px solid #48636a;border-radius:5px;background:#20323c;color:#fff;font:inherit;cursor:pointer';
    b.textContent=text;
    b.onclick=handler;
    dialog.append(b);
    return b;
  }
  const rows = limit ? view.hand.map((id,i)=>{
    const card=window.GuobaoEngine.cards[id];
    const row=button(card.name,()=>{
      if(selected.has(i)) selected.delete(i);
      else if(selected.size<limit) selected.add(i);
      refresh();
    });
    row.title=window.CardCopy?.text(card)||card.name;
    return row;
  }) : [];
  const note=document.createElement('p');
  note.textContent='双方连续直接轮空将结算。';
  dialog.append(note);
  const ok=button('',()=>{
    dialog.close();
    dialog.remove();
    submit(selected.size ? {type:'regroup',indices:[...selected]} : {type:'pass'});
  });
  ok.style.background='#126e68';
  button('取消',()=>dialog.close());
  function refresh(){
    rows.forEach((row,i)=>{
      const active=selected.has(i);
      row.setAttribute('aria-pressed',String(active));
      row.disabled=!active && selected.size>=limit;
      row.style.opacity=row.disabled?'0.55':'1';
      row.style.background=active?'#875126':'#20323c';
      row.textContent=(active?'换下 · ':'')+window.GuobaoEngine.cards[view.hand[i]].name;
    });
    ok.textContent=selected.size?'确认换牌（'+selected.size+'/'+limit+'）':'直接轮空';
  }
  refresh();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
};
