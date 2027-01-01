const {enterBoard} = require('./helpers/enter-board');
const { test } = require('@playwright/test');
const APP = 'file://' + __dirname + '/../index.html';
test('path debug', async ({ page }) => {
  await page.route('**firestore**', r => r.abort());
  await page.route('**firebase**', r => r.abort());
  await page.goto(APP, { waitUntil: 'domcontentloaded' });
  await enterBoard(page);
  await page.evaluate(() => {
    window.cThumb = () => 'https://picsum.photos/200';
    window.cFull  = () => 'https://picsum.photos/400';
    window.gphotos = [{ publicId: 'x', cap: '' }];
  });
  const result = await page.evaluate(() => {
    // Manually set PZ state like pzlStart would
    PZ.cols = 3; PZ.ps = 100; PZ.tab = 20;
    PZ.dirs = pzBuildDirs(3, 3, 999);
    console.log('ps=',PZ.ps,'tab=',PZ.tab,'dirs=',JSON.stringify(PZ.dirs));
    var path0 = pzPath(0, 0);
    return { path0: path0, ps: PZ.ps, tab: PZ.tab };
  });
  console.log('Path result:', JSON.stringify(result));
});
