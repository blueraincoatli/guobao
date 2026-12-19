'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || path.resolve(__dirname, '../../../.cache/mobile-qa/node_modules/playwright'));
const {createLabServer} = require('../../three-lab/tools/serve-lab.cjs');

async function verifyEndings(browser, origin) {
  for (const sample of [
    {name:'desktop', width:1440, height:960},
    {name:'phone', width:320, height:760},
    {name:'offline', width:390, height:844, offline:true},
    {name:'draw', width:960, height:760, draw:true},
    {name:'skip', width:960, height:760, skip:true},
    {name:'reduced', width:960, height:760, reduced:true},
    {name:'cancel', width:960, height:760, cancel:true},
  ]) {
    const page = await browser.newPage({
      viewport:{width:sample.width, height:sample.height},
      reducedMotion:sample.reduced ? 'reduce' : 'no-preference',
      isMobile:sample.name === 'phone',
      hasTouch:sample.name === 'phone',
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    if(sample.offline)await page.route(/\/knockout\/(?:hd\/)?(?:portrait\/)?[^/]+-defeat\.mp4(?:\?.*)?$/,route=>route.abort());
    await page.goto(origin + '/three-lab/index.html?scenario=ai');
    await page.waitForFunction(() => window.ThreeLab?.ready);
    if(sample.name==='desktop'){
      await page.evaluate(()=>{
        const start=AudioBufferSourceNode.prototype.start;
        window.roomAudio={starts:0,active:0};
        AudioBufferSourceNode.prototype.start=function(){
          if(this.loop){
            window.roomAudio.starts++;
            window.roomAudio.active++;
            this.addEventListener('ended',()=>window.roomAudio.active--);
          }
          return start.apply(this,arguments);
        };
      });
      await page.keyboard.press('Shift');
      await page.waitForFunction(()=>roomAudio.active===2);
    }
    const result = await page.evaluate(({draw, baici}) => {
      if (baici) {
        document.getElementById('fighter-left').value = 'baici';
        document.getElementById('fighter-right').value = 'linjin';
      }
      // 通过真实引擎行动建立终局，再走试打的正常终局渲染入口。
      const create = GuobaoEngine.create;
      GuobaoEngine.create = (...args) => {
        const match = create(...args);
        match.act(0, {type:'ready'});
        match.act(1, {type:'ready'});
        if (!draw) {
          for (let move=0; move<7; move++) {
            const view = match.view(-1);
            const action = match.chooseAction(view.turn);
            if (!action) break;
            const applied = match.act(view.turn, action);
            if (!applied.ok) throw Error(applied.error);
            if (match.view(-1).phase === 'animating') match.finish();
          }
        }
        for (let pass=0; pass<2 && match.view(-1).phase !== 'ended'; pass++) {
          const applied = match.act(match.view(-1).turn, {type:'pass'});
          if (!applied.ok) throw Error(applied.error);
        }
        return match;
      };
      ThreeLab.start('ai');
      GuobaoEngine.create = create;
      return ThreeLab.getView();
    }, {draw:!!sample.draw, baici:sample.name === 'phone'});
    assert.equal(result.phase, 'ended');
    const expected = result.lanes.reduce((sum, lane) => {
      if (lane[0] > lane[1]) sum[0] += lane[0];
      if (lane[1] > lane[0]) sum[1] += lane[1];
      return sum;
    }, [0,0]);
    assert.deepEqual(result.result.total, expected);
    if (!sample.draw) assert.notEqual(result.result.winner, -1, '测试局面应分出胜负');

    if (!sample.reduced) {
      assert(await page.locator('#knockout').isVisible());
      assert(await page.locator('#ending').isHidden());
      assert.equal(await page.locator('#knockout').getAttribute('data-phase'), 'scores');
      const skip=await page.locator('#ending-skip').boundingBox();
      assert(skip && skip.x>=0 && skip.y>=0 && skip.x+skip.width<=sample.width && skip.height>=44);
      if (sample.cancel) {
        await page.evaluate(() => ThreeLab.start('ai'));
        await page.waitForTimeout(6500);
        assert(await page.locator('#knockout').isHidden());
        assert(await page.locator('#ending').isHidden());
        assert.equal(await page.locator('.ko-flash').evaluate(e => getComputedStyle(e).opacity), '0');
        assert.deepEqual(errors, []);
        console.log(sample.name + ' passed');
        await page.close();
        continue;
      }
      if (sample.skip) await page.locator('#ending-skip').click();
      else {
        for (let row=0; row<3; row++) {
          await page.locator('.score-stage [data-row="' + row + '"][data-active="true"]').waitFor({state:'visible'});
          if (row < 2) assert.equal(await page.locator('.score-stage [data-row="' + (row+1) + '"]').getAttribute('data-pending'), 'true');
        }
        await page.locator('.score-stage .is-totalled').waitFor({state:'visible'});
        assert.deepEqual(await page.locator('.score-stage [data-total]').allTextContents(), expected.map(String));
        const bounds = await page.locator('.score-stage').boundingBox();
        assert(bounds.x >= 0 && bounds.x+bounds.width <= sample.width+1);
        await page.screenshot({path:path.join(os.tmpdir(), 'guobao-count-' + sample.name + '.png')});
        if (!sample.draw) {
          const defeat=page.locator('.ko-stage[data-role="defeat"] .ko-caption');
          await defeat.waitFor({state:'visible', timeout:6500});
          assert.match(await defeat.innerText(), /DEFEAT[\s\S]*落败/);
          const loser=result.fighters[1-result.result.winner];
          if(sample.offline)await page.locator('.ko-standin[data-move="hit"]').waitFor({timeout:1600});
          else{
            const film=page.locator('#knockout video').first();
            assert(await film.isVisible());
            assert((await film.evaluate(v=>new URL(v.currentSrc).pathname)).endsWith(loser+'-defeat.mp4'));
            assert(await film.evaluate(v=>v.currentTime>=.6 && v.videoWidth>0));
          }
          await page.screenshot({path:path.join(os.tmpdir(),'guobao-defeat-'+sample.name+'.png')});
          await page.locator('.ko-stage[data-role="victory"] .ko-caption').waitFor({state:'visible', timeout:12000});
          assert.equal(await page.locator('#knockout').getAttribute('data-phase'), 'films');
          if (sample.name === 'phone') {
            assert.equal(result.fighters[result.result.winner], 'baici');
            const victory = page.locator('#knockout video').last();
            assert.match(await victory.evaluate(video => new URL(video.currentSrc).pathname), /baici-victory\.mp4$/);
            const duration = await victory.evaluate(video => video.duration);
            assert(Math.abs(duration - 92 / 30) < 1 / 60, '白瓷胜出应完整播放 92 帧');
            assert.deepEqual(await victory.evaluate(v=>[v.videoWidth,v.videoHeight]),[1080,1920]);
          }
          const word = page.locator('.ko-caption strong');
          assert.equal(await word.innerText(), 'WINNER');
          assert(await word.evaluate(e => parseFloat(getComputedStyle(e).letterSpacing) > 0));
          const bounds = await word.boundingBox();
          assert(bounds.x >= 0 && bounds.x+bounds.width <= sample.width+1);
          await page.screenshot({path:path.join(os.tmpdir(), 'guobao-verdict-' + sample.name + '.png')});
        }
      }
    }
    await page.locator('#ending').waitFor({state:'visible', timeout:12000});
    if(sample.name==='desktop'){
      await page.waitForFunction(()=>roomAudio.active===0);
      assert.equal(await page.evaluate(()=>roomAudio.starts),2,'场馆和伴奏应连续播放到终场，每层只启动一次');
    }
    assert.deepEqual(await page.locator('#ending-breakdown [data-total]').allTextContents(), expected.map(String));
    assert.equal(await page.locator('#ending-breakdown .score-row').count(), 3);
    assert(await page.locator('#knockout').isHidden());
    assert.equal(await page.locator('#ending-replay').isVisible(),!sample.draw);
    if(sample.reduced || sample.skip){
      await page.locator('#ending-replay').click();
      await page.locator('.ko-stage[data-role="defeat"] .ko-caption').waitFor({timeout:6000});
      await page.locator('#ending-skip').click();
      assert(await page.locator('#ending').isVisible());
      assert.equal(await page.evaluate(()=>ThreeLab.getView().id),result.id);
    }
    const home = page.getByRole('link', {name:'返回首页', exact:true});
    assert(await home.isVisible());
    if (sample.name === 'phone') {
      const bounds = await home.boundingBox();
      assert(bounds.height >= 44 && bounds.x >= 0 && bounds.x + bounds.width <= sample.width);
      await page.screenshot({path:path.join(os.tmpdir(), 'guobao-ending-phone.png')});
      await home.tap();
      await page.waitForURL('**/three-lab/index.html?menu=home');
      await page.frameLocator('#setup iframe').locator('[data-eh-mode="ai"]').waitFor();
    } else {
      await page.locator('#ending-again').click();
      assert(await page.locator('#ending').isHidden());
    }
    assert.deepEqual(errors, []);
    console.log(sample.name + ' passed ' + expected.join('/'));
    await page.close();
  }
}
module.exports = {verifyEndings};
if (require.main === module) (async () => {
  const app = createLabServer({port:0,host:'127.0.0.1'}), address = await app.listen();
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args:['--enable-unsafe-swiftshader'],
  });
  try { await verifyEndings(browser, 'http://127.0.0.1:' + address.port); }
  finally { await browser.close(); await app.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
