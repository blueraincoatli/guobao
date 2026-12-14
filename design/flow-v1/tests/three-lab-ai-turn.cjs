'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const cache = path.resolve(__dirname, '../../../.cache');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || path.join(cache, 'mobile-qa/node_modules/playwright'));
const { createLabServer } = require('../../three-lab/tools/serve-lab.cjs');
const E = require('../game/engine');
const challenges = require('../game/challenges');

// 取真实对局的行动前、结算中、结算后三份视图。浏览器重放前缀，最后一步仍由实际 AI 决定。
const config = {
  seed: 42, matchId: 'gb-ai-turn', fighters: ['lishan', 'youzhun'],
  decks: [challenges[0].deck, challenges[2].deck],
};
function fixtures() {
  const match = E.create(config), samples = {};
  const history = [[0, {type:'ready'}], [1, {type:'ready'}]];
  for (const [seat, action] of history) assert(match.act(seat, action).ok);
  while (match.view(-1).phase === 'playing' && history.length < 60) {
    const before = match.view(0), seat = before.turn, action = match.chooseAction(seat);
    const result = match.act(seat, action);
    assert(result.ok);
    const applied = match.view(0);
    if (result.motion) match.finish();
    const sample = action.cid && ['spell','replace'].includes(E.cards[action.cid].type) ? E.cards[action.cid].type : action.type;
    if (seat === 1 && !samples[sample]) {
      samples[sample] = {history: history.slice(), action, before, applied, after: match.view(0)};
    }
    history.push([seat, action]);
    if (samples.place && samples.spell && samples.replace && samples.ability && samples.windup && samples.reconnect) return samples;
  }
  assert.fail('砾山对游隼的局面未覆盖全部待测行动');
}

async function verify(browser, origin, samples, phone) {
  const page = await browser.newPage({
    viewport: phone ? {width:320, height:760} : {width:1440, height:960},
    reducedMotion: phone ? 'reduce' : 'no-preference', isMobile: phone, hasTouch: phone,
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const banner = page.locator('#ai-action'), target = page.locator('#ai-target');
  const view = () => page.evaluate(() => ThreeLab.getView());
  const incoming = () => page.evaluate(() => ThreeLab.cardDeviceAudit().incoming);
  const shot = label => page.screenshot({path: path.join(cache, 'ai-turn-' + (phone ? 'phone-' : '') + label + '.png')});
  async function start(sample) {
    await page.evaluate(({config, history}) => {
      const engine = GuobaoEngine, create = engine.create, match = create(config);
      for (const [seat, action] of history) {
        const result = match.act(seat, action);
        if (!result.ok) throw Error(result.error);
        if (result.motion) match.finish();
      }
      try {
        engine.create = () => match;
        ThreeLab.start('ai');
      } finally { engine.create = create; }
    }, {config, history: sample.history});
    assert.deepEqual(await view(), sample.before);
    assert(await banner.isHidden());
  }
  // 逐步推进页面时钟，避免软件 WebGL 渲染或截图耗时导致跳过短暂阶段。
  async function advance(stage) {
    const seen = [];
    for (let step = 0; step < 60; step++) {
      const current = await banner.evaluate(el => el.hidden ? 'hidden' : el.dataset.stage);
      if (seen.at(-1) !== current) seen.push(current);
      if (current === stage) return seen;
      await page.clock.fastForward(100);
    }
    assert.fail('未进入 ' + stage + '，实际经过 ' + seen.join(' → '));
  }
  try {
    await page.clock.install();
    await page.goto(origin + '/three-lab/index.html?scenario=ai');
    await page.waitForFunction(() => window.ThreeLab?.ready);
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 10000));
    const kinds = phone ? ['place', 'reconnect'] : ['place', 'spell', 'replace', 'ability', 'windup', 'reconnect'];
    for (const kind of kinds) {
      const sample = samples[kind], {action, before, applied, after} = sample;
      const moves = action.type === 'place' && !phone;
      await start(sample);
      const stages = await advance('hover');
      assert.equal(stages.includes('reveal'), moves);
      await page.clock.fastForward(phone ? 100 : 300);
      assert.equal(await banner.getAttribute('data-stage'), 'hover');
      assert.equal(await banner.getAttribute('data-kind'), action.type);
      assert(await banner.isVisible() && await target.isVisible());
      assert.equal(await target.getAttribute('data-ti'), String(action.ti));
      const point = await page.evaluate(ti => ThreeLab.tileScreen(ti), action.ti);
      const rect = await target.boundingBox();
      assert(rect.x <= point.x && rect.x + rect.width >= point.x && rect.y <= point.y && rect.y + rect.height >= point.y,
        '目标框应包围实际棋格中心');
      assert(await banner.evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
      }), '电脑行动提示应在首屏内');
      const text = await banner.innerText();
      if (action.cid) assert(text.includes(E.cards[action.cid].name));
      if (kind === 'spell') assert.match(text, /施放[\s\S]*威力 -2/);
      if (kind === 'replace') assert(text.includes(E.cards[before.board[action.ti].card.cid].name));
      if (kind === 'ability') {
        assert(text.includes(E.abilities[before.fighters[1]].name));
        assert.match(text, /接口|[二2]\s*级|接通/);
      }
      if (kind === 'windup') {
        assert.match(text, /起势/);
        assert(text.includes(E.cards[before.board[action.target].card.cid].name));
        const lock = page.locator('#ai-lock');
        assert(await lock.isVisible());
        assert.equal(await lock.getAttribute('data-ti'), String(action.target));
      }
      if (kind === 'reconnect') {
        assert.match(text, /应急接入/);
        assert.match(text, /护|[二2]\s*级/);
      }
      assert.deepEqual(await view(), before, '亮牌时不能提前改盘、消耗技能或抽牌');
      assert(await page.evaluate(() => !('hand' in ThreeLab.getPublicView()) && !ThreeLab.getPreview() &&
        !ThreeLab.select(0) && !ThreeLab.commit() &&
        [...document.querySelectorAll('#hand button, #ability, #windup, #pass, #reconnect, #confirm')].every(b => b.disabled)));
      await shot(kind);
      if (action.type === 'place') {
        const card = await incoming();
        assert.equal(card.cardId, action.cid);
        assert.equal(card.power, E.cards[action.cid].power);
        assert.equal(card.owner, 1);
        if (moves) await advance('move');
        await page.clock.fastForward(100);
        await page.clock.fastForward(100);
        const next = await incoming();
        assert.equal(next.cardId, card.cardId);
        if (moves) {
          assert(Math.hypot(...next.position.map((v, i) => v - card.position[i])) > .05, '悬空牌应真实移向目标');
          await shot('move');
        } else assert.deepEqual(next.position, card.position, '减少动态时静态展示电脑手牌');
        assert.deepEqual(await view(), before);
      } else assert.equal(await incoming(), null);
      if (applied.phase === 'animating') {
        const phases = await advance('resolve');
        if (!moves) assert(!phases.includes('move'));
        assert.deepEqual(await view(), applied);
        assert.equal(await incoming(), null);
      }
      await advance('hidden');
      assert.deepEqual(await view(), after, '结算和下一回合必须与原引擎完全一致');
      if (after.turn === 0) {
        assert(await page.locator('#pass').isEnabled());
        assert((await page.locator('#selected-name').textContent()).includes(await banner.locator('strong').textContent()));
        assert.equal(await page.locator('#selected-stats').textContent(), await banner.locator('b').textContent());
      }
      console.log((phone ? '窄屏减少动态' : '桌面') + ' · ' + kind + ' 通过');
    }
    if (!phone) {
      await page.setViewportSize({width:844,height:390});
      await start(samples.place);
      await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
      await advance('hover');
      assert((await banner.boundingBox()).y>=0,'横屏从手牌区返回后应看到电脑出招');
      assert(await page.evaluate(()=>ThreeLab.tileCorners(14).every(p=>p.y<=innerHeight)));
      assert(await incoming());
      await page.evaluate(()=>{document.getElementById('lab-settings').open=true;});
      await page.clock.runFor(2200);
      assert.deepEqual(await view(), samples.place.before, '场景设置遮挡时应暂停');
      await page.evaluate(()=>{document.getElementById('lab-settings').open=false;});
      await advance('move');
      await page.evaluate(() => ThreeLab.start('recycle'));
      const fresh = await view();
      assert(await banner.isHidden() && await target.isHidden());
      assert.equal(await incoming(), null);
      await page.clock.fastForward(5000);
      assert.deepEqual(await view(), fresh, '重开后旧电脑行动不能影响新局');
      assert(await banner.isHidden());
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

(async () => {
  const samples = fixtures(), app = createLabServer({port:0});
  const origin = 'http://127.0.0.1:' + (await app.listen()).port;
  try {
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      args: ['--enable-unsafe-swiftshader'],
    });
    try {
      await verify(browser, origin, samples, false);
      await verify(browser, origin, samples, true);
    } finally { await browser.close(); }
  } finally { await app.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
