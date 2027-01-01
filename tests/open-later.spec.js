const {test, expect} = require('@playwright/test');
const {createServer} = require('../board-server');
const {enterBoard} = require('./helpers/enter-board');
let server,base;
test.beforeAll(async()=>{
  server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
});
test.afterAll(async()=>{await new Promise(resolve=>server.close(resolve));});
async function openBoard(page) {
  await page.route('**/*', route => route.request().url().startsWith(base+'/') ? route.continue() : route.abort());
  await page.addInitScript(() => {
    if (!localStorage.getItem('f_open_later')) localStorage.setItem('f_open_later', JSON.stringify([
      {id:'test-note',title:'A note',kind:'Note',message:'Hello',createdAt:'2026-01-01T00:00:00Z',unlockAt:'2020-01-01T00:00:00Z'}
    ]));
    if (!localStorage.getItem('f_dnotes')) localStorage.setItem('f_dnotes', JSON.stringify(['A saved answer']));
  });
  await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
  await enterBoard(page);
}
test('read capsules leave the banner and remain in keepsakes after reload', async ({page}) => {
  await openBoard(page);
  await page.locator('#open-later-section > summary').click();
  await page.getByRole('button',{name:'💌 Open capsule'}).click();
  await expect(page.getByText('Hello', {exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Done reading ✓'}).click();
  await expect(page.locator('#open-later-teaser')).toBeHidden();
  await expect(page.locator('#open-later-count')).toHaveText('0');
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#open-later-teaser')).toBeHidden();
  await page.locator('#open-later-section > summary').click();
  await page.locator('#ol-read-archive > summary').click();
  await expect(page.locator('#ol-read-list summary')).toHaveText('A note');
});
test('empty discovery snapshot retains a saved note', async ({page}) => {
  await openBoard(page);
  const notes = await page.evaluate(() => {
    window.applySnapshot({f_dnotes:[]});
    return JSON.parse(localStorage.getItem('f_dnotes'));
  });
  expect(notes[0]).toBe('A saved answer');
  await page.locator('#get-to-know-me > summary').click();
  await expect(page.locator('#dnotes-cards')).toContainText('A saved answer');
});
test('an illustrated film plays, seeks and replays inside a capsule', async ({page}) => {
  await openBoard(page);
  await page.evaluate(()=>{
    localStorage.setItem('f_open_later',JSON.stringify([{
      id:'film-test',title:'A film',kind:'Animated film',unlockAt:'2020-01-01T00:00:00Z',
      film:{type:'moments-film',scenes:[{title:'First scene',caption:'One'},{title:'Second scene',caption:'Two'}]}
    }]));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#open-later-section > summary').click();
  await page.getByRole('button',{name:'💌 Open capsule'}).click();
  const film=page.locator('.story-film');
  await expect(film.locator('.film-title')).toHaveText('First scene');
  await film.getByRole('button',{name:'▶ Play film'}).click();
  await film.getByRole('button',{name:'Ⅱ Pause'}).click();
  await film.getByLabel('Film position').fill('10000');
  await expect(film.locator('.film-title')).toHaveText('Second scene');
  await film.getByRole('button',{name:'↺ Replay'}).click();
  await expect(film.locator('.film-title')).toHaveText('First scene');
});
