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
  await expect(page.locator('#ol-read-list button')).toHaveText('A note');
  await page.locator('#ol-read-list button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Hello')).toBeVisible();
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
test('capsules open in their own view and retired films stay removed', async ({page}) => {
  await openBoard(page);
  await page.evaluate(()=>{
    localStorage.setItem('f_open_later',JSON.stringify([{
      id:'togetherapart-other-film-20270101',title:'Removed film',unlockAt:'2020-01-01T00:00:00Z'
    },{
      id:'view-test',title:'A letter',kind:'Love letter',message:'Dear you',
      unlockAt:'2020-01-01T00:00:00Z'
    }]));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#open-later-section > summary').click();
  await expect(page.locator('#open-later-count')).toHaveText('1');
  await expect(page.getByText('Removed film')).toHaveCount(0);
  await page.getByRole('button',{name:'💌 Open capsule'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Dear you')).toBeVisible();
  await expect(page).toHaveURL(/#open-later\/view-test$/);
  await page.getByRole('button',{name:'← Back to board'}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
