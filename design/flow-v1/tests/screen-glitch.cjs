'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');

async function nextGlitch(page) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const wait = await page.evaluate(() => Math.max(0, window.glitchDue - performance.now()));
    assert(Number.isFinite(wait), '应安排下一次随机干扰');
    await page.clock.runFor(wait + 80);
    if (await page.locator('.screen-glitch').evaluate(node => !node.hidden)) return;
  }
  throw Error('随机干扰未按排定时间出现');
}

async function check(browser, origin) {
  const context = await browser.newContext({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/game/screen-glitch.js', async route => {
    const response = await route.fetch();
    const source = await response.text();
    const trackSchedule = () => {
      const schedule = window.setTimeout.bind(window);
      window.glitchDelays = [];
      window.setTimeout = (callback, delay, ...args) => {
        if (typeof callback === 'function' && callback.name === 'tick') {
          window.glitchDue = performance.now() + delay;
          window.glitchDelays.push(delay);
        }
        return schedule(callback, delay, ...args);
      };
    };
    await route.fulfill({response,body:'(' + trackSchedule.toString() + ')();\n' + source});
  });
  await context.addInitScript(() => {
    Math.random = () => .5;
    sessionStorage.setItem('guobao_three_boot_seen', '1');
  });
  try {
    await page.clock.install();
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
    await page.goto(origin + '/help.html');
    await page.waitForFunction(() => window.GuobaoGlitch &&
      document.querySelector('link[href$="screen-glitch.css"]').sheet);
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'glitch-input';
      input.style.cssText = 'position:fixed;top:300px;left:30px;width:200px';
      document.body.append(input);
      input.focus();
    });
    const before = await page.locator('#glitch-input').boundingBox();
    await page.evaluate(() => {
      let seed = 43;
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    });
    await nextGlitch(page);
    assert(await page.locator('.screen-glitch').evaluate(node => node.matches(':popover-open')));
    assert.equal(await page.locator('.screen-glitch').getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('.screen-glitch').evaluate(node => getComputedStyle(node).pointerEvents), 'none');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'glitch-input');
    assert.deepEqual(await page.locator('#glitch-input').boundingBox(), before);
    assert.match(await page.evaluate(() => getComputedStyle(document.documentElement).filter), /guobao-signal-field-filter/);
    const field = await page.locator('.screen-glitch-field').boundingBox();
    assert(field.width >= 390 && field.height >= 844, '全屏失真应覆盖视野');
    assert.equal(await page.locator('.screen-glitch-band').count(), 48);
    const tears = await page.locator('.screen-glitch-band').evaluateAll(nodes =>
      nodes.map(node => ({top:node.style.top,height:node.style.height,width:node.style.left + node.style.right})));
    for (const key of ['top','height','width']) {
      assert(new Set(tears.map(tear => tear[key])).size >= 3, '撕裂的位置和尺寸应有差异');
    }
    assert(!(await page.locator('.screen-glitch').evaluate(node =>
      getComputedStyle(node, '::before').backgroundImage)).includes('repeating-linear-gradient'));
    await page.evaluate(() => {Math.random = () => .5;});
    await page.locator('#glitch-input').fill('保持输入');
    assert.equal(await page.locator('#glitch-input').inputValue(), '保持输入');
    const firstPhase = await page.locator('.screen-glitch').getAttribute('data-phase');
    await page.clock.runFor(90);
    assert.notEqual(await page.locator('.screen-glitch').getAttribute('data-phase'), firstPhase);
    await page.clock.runFor(300);
    assert(await page.locator('.screen-glitch').isHidden());
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).filter), 'none');

    await page.evaluate(() => {
      document.body.classList.add('reduce-motion');
      GuobaoGlitch.refresh();
    });
    await page.clock.runFor(30000);
    assert(await page.locator('.screen-glitch').isHidden());
    await page.evaluate(() => {
      document.body.classList.remove('reduce-motion');
      GuobaoGlitch.refresh();
    });
    await nextGlitch(page);
    assert(await page.locator('.screen-glitch').evaluate(node => node.matches(':popover-open')));
    await page.emulateMedia({reducedMotion:'reduce'});
    assert(await page.locator('.screen-glitch').isHidden());

    await page.emulateMedia({reducedMotion:'no-preference'});
    for (const [kind, random] of [['split',.1],['tear',.3],['blocks',.6],['smear',.9]]) {
      await page.goto(origin + '/help.html');
      await page.waitForFunction(() => window.GuobaoGlitch &&
        document.querySelector('link[href$="screen-glitch.css"]').sheet);
      await page.evaluate(random => {
        Math.random = () => random;
        document.body.classList.add('reduce-motion');
        GuobaoGlitch.refresh();
        document.body.classList.remove('reduce-motion');
        GuobaoGlitch.refresh();
      }, random);
      await nextGlitch(page);
      assert.equal(await page.locator('.screen-glitch').getAttribute('data-kind'), kind);
      const duration = await page.locator('.screen-glitch').evaluate(node =>
        parseFloat(node.style.getPropertyValue('--signal-duration')));
      assert(duration >= 160 && duration <= 260, '每种损坏都应保持原来的短时长');
      assert(await page.locator('.screen-glitch').evaluate(node => node.matches(':popover-open')));
      if (kind === 'blocks') {
        const canvas = page.locator('.screen-glitch-corruption');
        assert(await canvas.isVisible());
        const texture = await canvas.evaluate(node => {
          const pixels = node.getContext('2d').getImageData(0, 0, node.width, node.height).data;
          let gray = 0, color = 0, empty = 0, stripes = 0;
          const colors = new Set();
          for (let i = 0; i < pixels.length; i += 4) {
            const [r,g,b,a] = pixels.subarray(i, i + 4);
            if (!a) {empty++;continue;}
            colors.add(r + ',' + g + ',' + b);
            if (r === g && g === b) gray++;
            if (Math.max(r,g,b) - Math.min(r,g,b) > 120) color++;
            if (i % (node.width * 4) && r === g && g === b &&
                Math.abs(r - pixels[i - 4]) > 150) stripes++;
          }
          return {gray,color,empty,stripes,colors:colors.size,total:pixels.length / 4,
            width:node.width,height:node.height};
        });
        assert(texture.width <= 960 && texture.height <= 600, '纹理分辨率应有上限');
        const damaged = texture.total - texture.empty;
        assert(damaged / texture.total >= .24 && damaged / texture.total <= .35,
          '花屏只应损坏约三分之一，至少三分之二保持透明');
        assert(texture.gray > damaged * .15, '花屏应包含灰色损坏宏块');
        assert(texture.color > damaged * .05, '花屏应包含饱和彩色数据块');
        assert(texture.stripes > damaged * .01, '花屏应包含密集黑白条纹');
        assert(texture.colors > 100, '纹理应包含抖色和损坏细节');
        const firstFrame = await canvas.evaluate(node => node.toDataURL());
        await page.clock.runFor(70);
        assert.notEqual(await canvas.evaluate(node => node.toDataURL()), firstFrame,
          '短暂花屏内部应有数据跳变');
        assert.equal(await page.locator('#guobao-signal-field-filter feColorMatrix[type="saturate"]').getAttribute('values'), '1');
      } else assert(await page.locator('.screen-glitch-corruption').isHidden());
      await page.clock.runFor(300);
      assert(await page.locator('.screen-glitch').isHidden());
      assert(await page.locator('.screen-glitch-corruption').isHidden());
      await page.evaluate(() => {
        document.body.classList.add('reduce-motion');
        GuobaoGlitch.refresh();
        document.body.classList.remove('reduce-motion');
        GuobaoGlitch.refresh();
      });
      await nextGlitch(page);
      assert.notEqual(await page.locator('.screen-glitch').getAttribute('data-kind'), kind);
    }
    const timing = await page.evaluate(() => {
      let seed = 91;
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      const start = window.glitchDelays.length;
      for (let i = 0; i < 2048; i++) {
        document.body.classList.add('reduce-motion');
        GuobaoGlitch.refresh();
        document.body.classList.remove('reduce-motion');
        GuobaoGlitch.refresh();
      }
      const samples = window.glitchDelays.slice(start);
      Math.random = () => .5;
      return {count:samples.length,min:Math.min(...samples),max:Math.max(...samples),
        mean:samples.reduce((sum, value) => sum + value, 0) / samples.length,
        unique:new Set(samples).size};
    });
    assert.equal(timing.count, 2048);
    assert(timing.min >= 4000 && timing.min < 5000);
    assert(timing.max > 50000 && timing.max <= 65000, '应偶尔留出较长的安静期');
    assert(timing.mean > 14000 && timing.mean < 18000, '整体频率应接近原来的平均15秒');
    assert(timing.unique > 2000, '首次触发也应重新随机采样');
    console.log('随机间隔采样', timing);
    await page.clock.resume();
    await page.goto(origin + '/three-lab/index.html');
    const menu = page.frameLocator('#setup iframe');
    await menu.locator('[data-eh-mode="ai"]').waitFor();
    assert.equal(await page.locator('.screen-glitch').count(), 1);
    assert.equal(await menu.locator('.screen-glitch').count(), 0);
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
    await page.evaluate(() => {
      document.body.classList.add('reduce-motion');
      GuobaoGlitch.refresh();
      document.body.classList.remove('reduce-motion');
      GuobaoGlitch.refresh();
    });
    await nextGlitch(page);
    assert(await page.locator('.screen-glitch').evaluate(node => node.matches(':popover-open')));
    await menu.locator('[data-eh-mode="ai"]').click();
    await menu.locator('[data-action="start"]:visible').first().waitFor();
    assert(await page.locator('#setup').evaluate(node => node.open));
    await page.clock.resume();
    await menu.locator('[data-action="start"]:visible').first().click();
    await page.waitForFunction(() => window.ThreeLab?.ready &&
      ['swap','playing'].includes(ThreeLab.getView()?.phase), null, {timeout:60000});
    if (await page.locator('#local-opening').evaluate(node => node.open)) {
      await page.getByRole('button', {name:'确认出阵',exact:true}).click();
    }
    await page.waitForFunction(() => ThreeLab.getView()?.phase === 'playing');
    const beforeGlitch = await page.evaluate(() => ThreeLab.getView());
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
    await page.evaluate(() => {
      document.body.classList.add('reduce-motion');
      GuobaoGlitch.refresh();
      document.body.classList.remove('reduce-motion');
      GuobaoGlitch.refresh();
    });
    await nextGlitch(page);
    assert(await page.locator('.screen-glitch').evaluate(node => node.matches(':popover-open')));
    assert.deepEqual(await page.evaluate(() => ThreeLab.getView()), beforeGlitch);
    assert(await page.locator('#viewport canvas').count() > 0);
    assert.deepEqual(errors, []);
    console.log('通过：全页和 3D 对局干扰、弹窗覆盖、内嵌不重复、输入布局及牌局状态稳定、结束清理、减少动态关闭。');
  } catch (error) {
    console.error(await page.evaluate(() => ({
      path:location.pathname,phase:window.ThreeLab?.getView()?.phase,
      ready:window.ThreeLab?.ready,
      fallback:document.querySelector('#fallback-message')?.textContent,
      dialogs:[...document.querySelectorAll('dialog[open]')].map(node => node.id)
    })).catch(() => ({})));
    console.error('页面异常', errors);
    throw error;
  } finally { await context.close(); }
}

module.exports = {check};
if (require.main === module) (async () => {
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE ||
    path.join(root, '.cache/mobile-qa/node_modules/playwright'));
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args:['--enable-unsafe-swiftshader']
  });
  try { await check(browser, new URL(process.argv[2] || 'http://127.0.0.1:18975').origin); }
  finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode = 1;});
