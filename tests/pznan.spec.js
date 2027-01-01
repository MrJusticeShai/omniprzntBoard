const {enterBoard} = require('./helpers/enter-board');
const { test } = require('@playwright/test');
const APP = 'file://' + __dirname + '/../index.html';
test('nan debug', async ({ page }) => {
  await page.route('**firestore**', r => r.abort());
  await page.route('**firebase**', r => r.abort());
  await page.goto(APP, { waitUntil: 'domcontentloaded' });
  await enterBoard(page);
  const result = await page.evaluate(() => {
    PZ.cols = 3; PZ.ps = 114; PZ.tab = 25;
    PZ.dirs = pzBuildDirs(3, 3, 3*73+'https://picsum.photos/seed/x/600/600'.length);
    var results = [];
    for(var r=0;r<3;r++) for(var c=0;c<3;c++){
      var e = pzEdges(c,r);
      var path = pzPath(c,r);
      var hasNaN = path.includes('NaN');
      if(hasNaN) results.push({c,r,e,path:path.substring(0,120)});
    }
    return results;
  });
  console.log('NaN pieces:', JSON.stringify(result, null, 2));
});
