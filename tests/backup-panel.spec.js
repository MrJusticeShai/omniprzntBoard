const {test, expect} = require('@playwright/test');
const {createServer} = require('../board-server');
let server, base;
test.beforeAll(async () => {
  server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});
test.afterAll(async () => { await new Promise(resolve => server.close(resolve)); });
test('local backup panel compares without posting board data', async ({page}) => {
  let syncs = 0;
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (url.endsWith('/api/backup/status')) return route.fulfill({json:{
      moments:9, photosBackedUp:54, photosExpected:54, snapshots:3, running:false, lastSync:'2027-01-01T12:00:00Z'
    }});
    if (url.endsWith('/api/backup/sync')) { syncs++; return route.fulfill({status:202,json:{running:true}}); }
    if (url.startsWith(base)) return route.continue();
    return route.abort();
  });
  await page.goto(base);
  await page.getByLabel('Your name').fill('Justice');
  await page.getByRole('button', {name:'Come in'}).click();
  await page.locator('main > details').filter({has:page.locator('#mom-stage')}).locator(':scope > summary').click();
  await page.getByRole('button', {name:/Compare & back up/}).click();
  expect(syncs).toBe(1);
});
