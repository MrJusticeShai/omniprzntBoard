const {enterBoard} = require('./helpers/enter-board');
const { test } = require('@playwright/test');
const APP = 'file://' + __dirname + '/../index.html';
test('poll errors', async ({ page }) => {
  const logs = [];
  page.on('console', msg => logs.push(msg.type()+': '+msg.text()));
  page.on('pageerror', e => logs.push('PAGEERROR: '+e.message));
  await page.route('**firestore**', r => r.abort());
  await page.route('**firebase**', r => r.abort());
  await page.goto(APP, { waitUntil: 'domcontentloaded' });
  await enterBoard(page);
  await page.waitForTimeout(2000);
  console.log('All logs:', JSON.stringify(logs.slice(0,20), null, 2));
});
