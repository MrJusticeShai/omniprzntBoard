const {test,expect}=require('@playwright/test');
const {createServer}=require('../board-server');
const {enterBoard}=require('./helpers/enter-board');
let server,base;
test.beforeAll(async()=>{
  server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
});
test.afterAll(async()=>{await new Promise(resolve=>server.close(resolve));});
test('stories open, remember completion and retain the old reading shelf',async({page})=>{
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.addInitScript(()=>{
    if(!localStorage.getItem('f_books'))localStorage.setItem('f_books',JSON.stringify([{title:'Our old book',notes:'Keep this'}]));
  });
  await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
  await enterBoard(page);
  const section=page.locator('#goodnight-stories');
  await section.locator(':scope > summary').click();
  await expect(section.locator('.gn-card')).toHaveCount(5);
  await section.getByRole('button',{name:/The Lamp Between the Windows/}).click();
  await expect(section.getByRole('heading',{name:'The Lamp Between the Windows'})).toBeVisible();
  await section.getByRole('button',{name:'Finished reading ♥'}).click();
  await expect(section.getByRole('button',{name:'Read ✓'})).toBeVisible();
  await section.getByRole('button',{name:'Next story →'}).click();
  await expect(section.getByRole('heading',{name:'The Map with Two Norths'})).toBeVisible();
  await page.reload({waitUntil:'domcontentloaded'});
  await section.locator(':scope > summary').click();
  await expect(section.getByRole('button',{name:/The Lamp Between the Windows.*Read/})).toBeVisible();
  await section.getByText('Our previous reading shelf').click();
  await expect(section.locator('#book-stage')).toContainText('Our old book');
});
