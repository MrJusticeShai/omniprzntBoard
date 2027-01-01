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
test('local home preview reads plans and opens the selected board section',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.addInitScript(()=>{
    if(!localStorage.getItem('ol2'))localStorage.setItem('ol2',JSON.stringify([['Coffee date','Date',0]]));
    if(!localStorage.getItem('ideas'))localStorage.setItem('ideas',JSON.stringify(['Walk','Picnic']));
  });
  await page.goto(base+'/home-preview.html');
  await expect(page.locator('#plan')).toHaveText('Coffee date');
  await expect(page.locator('#idea')).toHaveText('Walk');
  await page.getByRole('button',{name:'Another idea'}).click();
  await expect(page.locator('#idea')).toHaveText('Picnic');
  await page.getByRole('link',{name:'Browse games'}).click();
  await page.waitForURL('**/index.html?focus=games');
  await enterBoard(page);
  await expect(page.locator('#board-card-games')).toHaveJSProperty('open',true);
  await expect(page.locator('#board-card-games > summary')).toBeVisible();
});
