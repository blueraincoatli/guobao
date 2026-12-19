'use strict';
// 用独立的访客存档解锁全部关卡，验证切换角色、台词和屏幕方向时的首屏操作。
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.resolve(__dirname,'../../../.cache/mobile-qa/node_modules/playwright'));
const origin=process.argv[2]||'http://127.0.0.1:8798';
const sizes=[
  [320,640],[360,720],[375,667],[390,844],[414,896],[640,640],[768,688],[768,1024],
  [568,320],[640,360],[667,375],[683,384],[736,414],[800,390],[812,375],[844,390],
  [896,414],[932,430],[933,431],[1024,470],[1080,600],[1280,720],[1440,900]
];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const ui=p.frameLocator('#setup iframe'),errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    await p.goto(origin+'/three-lab/index.html?menu=challenge',{waitUntil:'domcontentloaded'});
    await ui.locator('.street').waitFor();
    const heroes=await ui.locator('[data-story-hero]').evaluateAll(all=>all.map(el=>el.dataset.storyHero));
    assert.equal(heroes.length,4);
    await p.evaluate(ids=>GuobaoProfile.updateCampaign(c=>{
      for(const id of ids)for(let i=0;i<GuobaoStreet.count;i++){
        const stage=GuobaoStreet.bout(id,i);
        GuobaoCampaign.recordSolo(c,'layout-'+id+'-'+i,stage.npc,{total:[3,1],winner:0},true,stage);
      }
    }),heroes);
    await p.reload({waitUntil:'domcontentloaded'});
    await ui.locator('[data-story-ending]').waitFor();
    await ui.locator('.street').evaluate(async()=>{await document.fonts.ready});
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      const clipped=await ui.locator('.street').evaluate(async(_,ids)=>{
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        const tap=selector=>document.querySelector(selector).click();
        const out=[];
        for(const id of ids){
          tap('[data-story-hero="'+id+'"]');
          tap('[data-story-ending]');
          const count=document.querySelectorAll('[data-story-stage]').length;
          for(let i=0;i<=count;i++){
            if(i===count)tap('[data-story-ending]');
            else tap('[data-story-stage="'+i+'"]');
            const button=document.querySelector('[data-story-start]').getBoundingClientRect();
            const cast=document.querySelector('.street-cast').getBoundingClientRect();
            if(document.documentElement.scrollWidth>innerWidth||Math.max(button.bottom,cast.bottom)>innerHeight||button.height<44){
              out.push({id,i,width:innerWidth,height:innerHeight,bottom:button.bottom});
            }
          }
        }
        return out;
      },heroes);
      assert.deepEqual(clipped,[]);
    }
    assert.deepEqual(errors,[]);
    console.log(sizes.length+' 种尺寸，四条路线的各场备战、重赛和尾声布局通过');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
