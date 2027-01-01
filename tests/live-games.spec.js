const {enterBoard} = require('./helpers/enter-board');
const {test,expect}=require('@playwright/test');
const {createServer}=require('../board-server');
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
  await enterBoard(page);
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
