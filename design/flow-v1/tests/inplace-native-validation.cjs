// 可复跑的真实鼠标、键盘与触控取消检查。Playwright仅用于开发验收。
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function run(browser) {
  const results = [];
  function check(ok, name, detail) {
    results.push({ ok: !!ok, name, detail });
    if (!ok) throw Error(name + ': ' + JSON.stringify(detail));
  }
  const url = pathToFileURL(path.resolve(__dirname, '../battle/index.html')).href;
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desktop.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(url);
  await page.locator('[data-hand-index="0"]').click();
  await page.waitForTimeout(380);
  await page.evaluate(() => scrollTo(0, 0));
  async function dragToSix() {
    const grip = await page.locator('.placement-ghost > .card-face').boundingBox();
    const end = await page.locator('[data-ti="6"]').boundingBox();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 15 });
  }
  async function inputState(p) {
    return p.evaluate(() => ({
      selected: BattlePreview.getState().selected, tile: BattlePreview.getState().pickedTile,
      hand: BattlePreview.getState().hand.length,
      dragging: document.querySelector('.game').classList.contains('is-card-dragging'),
      captures: (window.qaPointers || []).filter(id => document.querySelector('#board-plane').hasPointerCapture(id))
    }));
  }
  await page.evaluate(() => {
    window.qaPointers = [];
    document.addEventListener('pointerdown', e => window.qaPointers.push(e.pointerId), true);
  });
  await dragToSix();
  await page.mouse.up();
  await page.waitForTimeout(320);
  let s = await inputState(page);
  check(s.tile === 6 && s.hand === 5 && !s.dragging && !s.captures.length, '鼠标拖到6释放仅预览，capture已释放', s);
  await page.locator('.placement-ghost > .card-face').click();
  check(await page.evaluate(() => BattlePreview.getState().board[6].card?.cid === 'c03' && BattlePreview.getState().hand.length === 4), '再点小牌才确认并消耗1手牌');
  await page.evaluate(() => { BattlePreview.reset(); BattlePreview.selectCard(0); });
  await page.waitForTimeout(380);
  await dragToSix();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  s = await inputState(page);
  check(s.selected === null && s.hand === 5 && !s.dragging && !s.captures.length, '拖动中Esc清除选择和capture', s);
  await page.evaluate(() => { BattlePreview.selectCard(0); document.querySelector('[data-ti="6"]').focus(); });
  await page.keyboard.press('Enter');
  s = await inputState(page);
  check(s.tile === 6 && s.hand === 5 && await page.evaluate(() => document.activeElement.dataset.ti === '6'), '取消拖动后立即Enter仅预览，格子焦点保留', s);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  check(await page.evaluate(() => BattlePreview.getState().board[6].card?.cid === 'c03' && BattlePreview.getState().hand.length === 4), '第二次Enter提交，随后Esc不撤回');
  await page.evaluate(() => BattlePreview.reset());
  for (const side of [1, 0, 1, 0]) {
    await page.evaluate(side => { BattlePreview.setSide(side); BattlePreview.selectCard(0); }, side);
    await page.waitForTimeout(40);
    check(await page.locator('#hand .card-hardware').count() === 5 && await page.locator('.placement-ghost .card-hardware').count() === 1, '切边后稳定手牌与悬浮牌保留硬件外框 ' + side);
  }
  const mobile = await browser.newContext({ viewport: { width: 320, height: 780 }, isMobile: true, hasTouch: true });
  const phone = await mobile.newPage();
  phone.on('pageerror', e => errors.push(String(e)));
  await phone.goto(url);
  await phone.evaluate(() => {
    window.qaPointers = [];
    document.addEventListener('pointerdown', e => window.qaPointers.push(e.pointerId), true);
  });
  // 每一张都从可见的原手牌切换，不能依赖API绕过被大牌挡住的区域。
  for (const index of [0, 1, 2, 3, 4, 0]) {
    await phone.locator('[data-hand-index="' + index + '"]').tap();
    await phone.waitForTimeout(380);
    check(await phone.evaluate(i => BattlePreview.getState().selected === i, index), '真实触控可切换手牌 ' + index);
  }
  await phone.evaluate(() => scrollTo(0, 0));
  const client = await mobile.newCDPSession(phone);
  const grip = await phone.locator('.placement-ghost > .card-face').boundingBox();
  const end = await phone.locator('[data-ti="6"]').boundingBox();
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: end.x + end.width / 2, y: end.y + end.height / 2 }] });
  s = await inputState(phone);
  check(s.tile === 6 && s.dragging && s.captures.length === 1 && s.hand === 5, '真实触控移动时仅预览且capture仍在', s);
  await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  s = await inputState(phone);
  check(s.selected === 0 && s.tile === 0 && !s.dragging && !s.captures.length && s.hand === 5, '触控取消恢复起始预览并释放capture', s);
  check(!errors.length, '浏览器无脚本错误', errors);
  await desktop.close();
  await mobile.close();
  const report = { date: '2026-12-05', passed: true, results, errors };
  await fs.writeFile(path.join(__dirname, 'inplace-native-input.json'), JSON.stringify(report, null, 2));
  return report;
}
module.exports = run;
if (require.main === module) {
  (async () => {
    const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
    const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {}) });
    try { const report = await run(browser); console.log(JSON.stringify({ passed: report.passed, checks: report.results.length })); }
    finally { await browser.close(); }
  })().catch(e => { console.error(e); process.exitCode = 1; });
}
