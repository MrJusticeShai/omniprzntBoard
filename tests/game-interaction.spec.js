const {enterBoard} = require('./helpers/enter-board');
const {test,expect}=require('@playwright/test');
const {pathToFileURL}=require('url');
const path=require('path');

async function openBoard(page){
  await page.route(/^https?:\/\//,route=>route.abort());
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await enterBoard(page);
  await page.locator('main > details').filter({has:page.locator('#board-card-games')}).locator(':scope > summary').click();
  await page.locator('#board-card-games > summary').click();
}

test('board games switch to the selected game on a narrow screen',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openBoard(page);
  for(const id of ['game-ladders','game-truth-dare','game-would-rather','game-this-or-that','game-story-puzzles','game-jigsaw','game-truth-dare']){
    await page.locator('#'+id+' > summary').click();
    await expect(page.locator('#'+id)).toHaveJSProperty('open',true);
    await expect(page.locator('#board-card-games .game-section[open]')).toHaveCount(1);
  }
});

test('fullscreen keeps a restart and exit after a loss',async({page})=>{
  await page.addInitScript(()=>{
    Element.prototype.requestFullscreen=undefined;
    Element.prototype.webkitRequestFullscreen=undefined;
  });
  await page.route(/^https?:\/\//,route=>route.abort());
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await enterBoard(page);
  await page.locator('main > details').filter({has:page.locator('#retro-games')}).locator(':scope > summary').click();
  await page.locator('#retro-games > summary').click();
  await page.locator('#game-pacman > summary').click();
  await page.locator('#game-pacman .game-view-tools button').click();
  await page.evaluate(()=>window.arcadeEngine.endArcade('Game over'));
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button',{name:'Play again'}).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.locator('.game-screen')).toBeVisible();
  await page.getByRole('button',{name:'Exit fullscreen'}).click();
  await expect(page.locator('.game-screen')).toHaveCount(0);
});

test('photo cloning uses source pixels and creates playable regions',async({page})=>{
  await page.route(/^https?:\/\//,route=>route.abort());
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await enterBoard(page);
  const result=await page.evaluate(()=>{
    const c=PhotoArt.canvas(640,480),ctx=c.getContext('2d');
    const g=ctx.createLinearGradient(0,0,640,480);g.addColorStop(0,'#aabbcc');g.addColorStop(1,'#445566');
    ctx.fillStyle=g;ctx.fillRect(0,0,640,480);
    const recipe=PhotoArt.recipe({},5,c);
    const a=PhotoArt.render(c,{},recipe,'a'),b=PhotoArt.render(c,{},recipe,'b');
    return {count:recipe.changes.length,shared:recipe.shared.length,
      hits:recipe.changes.every(p=>PhotoArt.hit(p,{x:p.dest.x+p.dest.w/2,y:p.dest.y+p.dest.h/2})),
      width:a.width,height:b.height};
  });
  expect(result).toEqual({count:5,shared:1,hits:true,width:640,height:480});
});
