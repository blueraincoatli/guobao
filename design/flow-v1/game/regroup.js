// 只使用当前玩家的手牌快照。两张同名牌按手牌位置分别选择和提交。
window.openRegroup = function (view, submit) {
  const hand = view.hand || [];
  const limit = Math.min(view.regroupLimit || 0, hand.length);
  const selected = new Set();
  const dialog = document.createElement('dialog');
  dialog.className = 'regroup-dialog';
  dialog.setAttribute('aria-label', '轮空与战术重组');

  function append(parent, tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    if (tag === 'button') node.type = 'button';
    parent.append(node);
    return node;
  }

  const heading = append(dialog, 'div', 'regroup-heading');
  append(heading, 'h2', 'regroup-title', '轮空 · 战术重组');
  const count = append(heading, 'span', 'regroup-count');
  count.setAttribute('aria-live', 'polite');
  count.hidden = !limit;
  const hint = limit ? '点选要换下的手牌，再点一次可保留。'
    : !hand.length ? '没有手牌可换。'
    : !view.deckCounts[view.turn] ? '牌库已空。'
    : '双方已连续重组，本回合不能再换牌。';
  append(dialog, 'p', 'regroup-hint', hint);

  const tray = append(dialog, 'div', 'regroup-hand');
  tray.hidden = !limit;
  const rows = limit ? hand.map((id, index) => {
    const card = window.GuobaoEngine.cards[id];
    const row = append(tray, 'button', 'regroup-card');
    row.dataset.handIndex = String(index);
    row.title = window.CardCopy?.text(card) || card.name;
    row.setAttribute('aria-label', '第 ' + (index + 1) + ' 张，' + card.name);
    row.setAttribute('aria-description', row.title);
    const image = append(row, 'img', 'regroup-face');
    image.alt = card.name;
    image.draggable = false;
    // 与开局换牌共用整卡图，保留接口、范围、牌名和威力。
    const face = 'three-lab/assets/setup-cards/' + (view.online ? 'thumbs/' : '') + encodeURIComponent(id) + '.webp';
    const demoArt = document.querySelector('#hand .hand-card[data-hand-index="' + index + '"] .card-art img');
    image.onerror = () => {
      image.hidden = true;
      const fallback = document.createElement('span');
      fallback.className = 'regroup-fallback';
      const stats = card.type === 'spell' ? '协议' : '接口 ' + card.rank + ' · 威力 ' + card.power;
      fallback.textContent = card.name + '\n' + stats;
      image.after(fallback);
    };
    if (demoArt) {
      // 独立演示包没有 3D 图集，复用它自己已加载的手牌插图与牌名。
      image.src = demoArt.src;
      append(row, 'span', 'regroup-name', card.name);
    } else {
      image.src = face;
    }
    const mark = append(row, 'span', 'regroup-mark');
    row.onclick = () => {
      if (selected.has(index)) selected.delete(index);
      else if (selected.size < limit) selected.add(index);
      refresh();
    };
    return { row, mark };
  }) : [];

  const note = append(dialog, 'p', 'regroup-note');
  const actions = append(dialog, 'div', 'regroup-actions');
  const cancel = append(actions, 'button', 'regroup-cancel', '取消');
  const ok = append(actions, 'button', 'regroup-confirm');
  cancel.onclick = () => dialog.close();
  ok.onclick = () => {
    if (!dialog.open) return;
    dialog.close();
    dialog.remove();
    submit(selected.size ? { type: 'regroup', indices: [...selected] } : { type: 'pass' });
  };

  function refresh() {
    rows.forEach(({ row, mark }, index) => {
      const active = selected.has(index);
      row.setAttribute('aria-pressed', String(active));
      row.disabled = !active && selected.size >= limit;
      mark.textContent = active ? '换下' : '保留';
    });
    count.textContent = '已选 ' + selected.size + ' / ' + limit;
    note.textContent = selected.size ? '换下的牌沉底，重组结束本回合并清零轮空计数。'
      : '双方连续直接轮空将结算。';
    ok.textContent = selected.size ? '确认换牌（' + selected.size + '/' + limit + '）' : '直接轮空';
  }
  refresh();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
};
