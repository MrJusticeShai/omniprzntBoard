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
  await expect(section.locator('.gn-card')).toHaveCount(6);
  await section.getByRole('button',{name:/Mira and the Garden of Midnight/}).click();
  await expect(section.getByRole('heading',{name:'Mira and the Garden of Midnight'})).toBeVisible();
  await expect(section.locator('.gn-page svg')).toBeVisible();
  await section.getByRole('button',{name:'Turn page →'}).click();
  await expect(section.getByText(/Page 2 of/)).toBeVisible();
  await section.getByRole('button',{name:'← Previous'}).click();
  while(await section.getByRole('button',{name:'Turn page →'}).isVisible()){
    await section.getByRole('button',{name:'Turn page →'}).click();
  }
  await section.getByRole('button',{name:'Finish tale ♥'}).click();
  await expect(section.getByRole('button',{name:'Read ✓'})).toBeVisible();
  await section.getByRole('button',{name:'← Story shelf'}).click();
  await page.reload({waitUntil:'domcontentloaded'});
  await section.locator(':scope > summary').click();
  await expect(section.getByRole('button',{name:/Mira and the Garden of Midnight.*Read/})).toBeVisible();
  await section.getByText('Our previous reading shelf').click();
  await expect(section.locator('#book-stage')).toContainText('Our old book');
});
