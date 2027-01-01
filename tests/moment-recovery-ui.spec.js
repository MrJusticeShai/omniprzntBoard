const {test, expect} = require('@playwright/test');
const path = require('node:path');
test('import preserves existing moments and the order of recovered entries', async ({page}) => {
  await page.route('**/*', route => route.request().url().startsWith('file:') ? route.continue() : route.abort());
  await page.goto('file://' + path.resolve('index.html'), {waitUntil:'domcontentloaded'});
  await page.getByLabel('Your name').fill('Justice');
  await page.getByRole('button', {name:'Come in'}).click();
  await page.locator('details:has(#mom-stage) > summary').click();
  await page.getByText('Moment backups and recovery').click();
  await page.locator('#mom-recovery-file').setInputFiles({
    name:'moments.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify([
      {title:'First',date:'2026-01-01',body:'One'},
      {title:'Second',date:'2026-01-02',body:'Two'}
    ]))
  });
  await expect(page.locator('#mom-recovery-status')).toContainText('2 moments');
  const titles = await page.evaluate(() => JSON.parse(localStorage.getItem('f_moments')).map(m => m.title));
  expect(titles).toEqual(['First','Second']);
  await page.locator('#mom-recovery-file').setInputFiles({
    name:'more.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify([
      {title:'First',date:'2026-01-01',body:'One'},
      {title:'Third',date:'2026-01-03',body:'Three'}
    ]))
  });
  await expect(page.locator('#mom-recovery-status')).toContainText('3 moments');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('f_moments')).map(m => m.title)))
    .toEqual(['First','Second','Third']);
});
