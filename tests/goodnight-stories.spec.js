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
  const reader=page.getByRole('dialog',{name:'Mira and the Garden of Midnight'});
  await expect(reader).toBeVisible();
  await expect(reader.locator('.gn-page svg')).toBeVisible();
  const fullscreen=reader.getByRole('button',{name:'Full screen',exact:true});
  await expect(fullscreen).toBeVisible();
  await fullscreen.click();
  await expect(reader.getByRole('button',{name:'Exit full screen'})).toBeVisible();
  expect(await page.evaluate(()=>document.fullscreenElement?.classList.contains('gn-reader-inner'))).toBe(true);
  await reader.getByRole('button',{name:'Exit full screen'}).click();
  await expect(fullscreen).toBeVisible();
  await reader.getByRole('button',{name:'Turn page →'}).click();
  await expect(reader.getByText(/Page 2 of/)).toBeVisible();
  await reader.getByRole('button',{name:'← Previous'}).click();
  while(await reader.getByRole('button',{name:'Turn page →'}).isVisible()){
    await reader.getByRole('button',{name:'Turn page →'}).click();
  }
  await reader.getByRole('button',{name:'Finish tale ♥'}).click();
  await expect(reader.getByRole('button',{name:'Read ✓'})).toBeVisible();
  await reader.getByRole('button',{name:'← Story shelf'}).click();
  await expect(reader).toBeHidden();
  await page.reload({waitUntil:'domcontentloaded'});
  await section.locator(':scope > summary').click();
  await expect(section.getByRole('button',{name:/Mira and the Garden of Midnight.*Read/})).toBeVisible();
  await section.getByText('Our previous reading shelf').click();
  await expect(section.locator('#book-stage')).toContainText('Our old book');
});
