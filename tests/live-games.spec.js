const {test,expect}=require('@playwright/test');
const {createServer}=require('../spot-ai-server');
let server,base;
test.beforeAll(async()=>{
  server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
});
test.afterAll(async()=>{await new Promise(resolve=>server.close(resolve));});
async function open(page){
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  await page.goto(base);
  await page.locator('main > details').filter({has:page.locator('#retro-games')}).locator(':scope > summary').click();
}
test('game audio can be muted and fullscreen controls remain available',async({page})=>{
  await page.addInitScript(()=>{
    const proto=(window.AudioContext||window.webkitAudioContext).prototype;
    const create=proto.createOscillator;
    window.testOscillators=0;
    proto.createOscillator=function(){window.testOscillators++;return create.call(this);};
  });
  await open(page);
  await page.locator('#retro-games > summary').click();
  await page.locator('#game-pacman > summary').click();
  await expect.poll(()=>page.evaluate(()=>window.testOscillators)).toBeGreaterThan(0);
  const music=page.locator('#game-audio-controls [data-game-audio="music"]');
  await music.click();await expect(music).toHaveAttribute('aria-pressed','false');
  await page.locator('#game-pacman .game-view-tools button').click();
  const fullMusic=page.locator('.game-screen [data-game-audio="music"]');
  await expect(fullMusic).toHaveAttribute('aria-pressed','false');
  await fullMusic.click();await expect(fullMusic).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Exit fullscreen'}).click();
  await expect(page.locator('.game-screen')).toHaveCount(0);
});
test('Pac-Man detects swaps and corner crossings',async({page})=>{
  await open(page);
  const result=await page.evaluate(()=>{
    const p=(x,y)=>({x,y}),c=PacmanRules.collides;
    return [
      c(p(0,0),p(1,0),p(1,0),p(0,0)),
      c(p(0,0),p(1,0),p(1,0),p(1,1)),
      c(p(0,0),p(1,0),p(2,0),p(3,0)),
      c(p(0,0),p(0,0),p(1,0),p(1,0))
    ];
  });
  expect(result).toEqual([true,true,false,false]);
});
test('AI edited rounds are playable and reveal the original',async({page})=>{
  await open(page);
  await page.route('**/api/spot-status',route=>route.fulfill({json:{ready:true}}));
  const regions=Array.from({length:6},(_,i)=>({
    x:.12+(i%3)*.28,y:.15+Math.floor(i/3)*.4,width:.16,height:.18,description:'Edited item '+i
  }));
  await page.route('**/api/spot-edit',async route=>{
    const {image}=route.request().postDataJSON();
    const edited=await page.evaluate(async({image,regions})=>{
      const im=new Image();im.src=image;await im.decode();
      const c=document.createElement('canvas');c.width=c.height=1024;
      const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
      ctx.fillStyle='#c92145';
      regions.forEach(r=>ctx.fillRect(r.x*1024+12,r.y*1024+12,r.width*1024-24,r.height*1024-24));
      return c.toDataURL('image/png');
    },{image,regions});
    await route.fulfill({json:{image:edited,regions}});
  });
  page.on('dialog',dialog=>dialog.accept());
  await page.locator('#arcade-games > summary').click();
  await page.locator('#game-spot > summary').click();
  const png=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=640;
    const ctx=c.getContext('2d');ctx.fillStyle='#9bbec5';ctx.fillRect(0,0,640,640);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#spot-file').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await expect(page.locator('#spot-msg')).toContainText('Photo ready');
  await page.locator('#spot-new').click();
  await expect(page.locator('#spot-msg')).toContainText('Find every difference');
  await expect(page.locator('#spot-total')).toHaveText('6');
  const board=page.locator('#spot-a'),box=await board.boundingBox();
  for(const r of regions){
    // The source occupies 960 pixels of the 1024-pixel square.
    const x=(r.x+r.width/2-.03125)/.9375,y=(r.y+r.height/2-.03125)/.9375;
    await board.click({position:{x:x*box.width,y:y*box.height}});
  }
  await expect(page.locator('#spot-score')).toHaveText('6');
  await expect(page.locator('#spot-reward')).toBeVisible();
  await page.locator('#game-spot .spot-editor > summary').click();
  await page.locator('#vault-build').click();
  await expect(page.locator('#vault-status')).toContainText('12 saved, 0 unverified edits skipped',{timeout:55000});
  await expect(page.locator('#vault-grid .vault-card')).toHaveCount(12);
});
