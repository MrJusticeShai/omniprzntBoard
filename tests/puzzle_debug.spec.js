const {enterBoard} = require('./helpers/enter-board');
const { test, expect } = require('@playwright/test');
const APP = 'file://' + __dirname + '/../index.html';

test('debug puzzle start', async ({ page }) => {
  const errors = [];
  page.on('console', msg => { if(msg.type()==='error'||msg.type()==='warn') errors.push(msg.type()+': '+msg.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: '+e.message));

  await page.route('**firestore.googleapis.com**', r => r.abort());
  await page.route('**firebase**', r => r.abort());
  await page.goto(APP, { waitUntil: 'domcontentloaded' });
  await enterBoard(page);
  await page.waitForSelector('main h1');

  await page.evaluate(() => {
    window.gphotos = [{ publicId: 'test/sample', cap: 'Test' }];
    window.cThumb = () => 'https://picsum.photos/seed/abc/200/200';
    window.cFull  = () => 'https://picsum.photos/seed/abc/400/400';
  });

  // Open puzzle section
  await page.evaluate(() => {
    document.querySelectorAll('details').forEach(d => {
      if(d.querySelector('summary').textContent.includes('Jigsaw')) d.open = true;
    });
  });
  await page.waitForTimeout(200);

  // Directly call pzlStart to bypass picker
  await page.evaluate(() => {
    window.pzlStart('https://picsum.photos/seed/abc/400/400', 'https://picsum.photos/seed/abc/200/200');
  });

  await page.waitForTimeout(3000);

  const pieceCount = await page.locator('#pzl-board .pzl-piece').count();
  console.log('Piece count:', pieceCount);

  const boardHTML = await page.evaluate(() => document.getElementById('pzl-board').innerHTML.substring(0, 500));
  console.log('Board HTML:', boardHTML);

  console.log('Errors:', errors);
  expect(errors.filter(e => e.includes('PAGEERROR')).length).toBe(0);
});
