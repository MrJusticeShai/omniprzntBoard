const {enterBoard} = require('./helpers/enter-board');
const { test } = require('@playwright/test');
const APP = 'file://' + __dirname + '/../index.html';

test('full debug', async ({ page }) => {
  const logs = [];
  page.on('console', msg => logs.push(msg.type()+': '+msg.text()));
  page.on('pageerror', e => logs.push('PAGEERROR: '+e.message+'\n'+e.stack));

  await page.route('**firestore**', r => r.abort());
  await page.route('**firebase**', r => r.abort());
  await page.goto(APP, { waitUntil: 'domcontentloaded' });
  await enterBoard(page);
  await page.waitForSelector('main h1');

  // Inject fake photos + mock helpers
  await page.evaluate(() => {
    window.gphotos = [{ publicId: 'sample', cap: 'Test' }];
    window.cThumb = () => 'https://picsum.photos/seed/x/200/200';
    window.cFull  = () => 'https://picsum.photos/seed/x/600/600';
  });

  // Call pzlStart directly
  const result = await page.evaluate(async () => {
    try {
      window.pzlStart('https://picsum.photos/seed/x/600/600','https://picsum.photos/seed/x/200/200');
      await new Promise(r=>setTimeout(r,3000));
      var board = document.getElementById('pzl-board');
      var ov    = document.getElementById('pzl-ov');
      var pieces= board ? board.querySelectorAll('.pzl-piece') : [];
      return {
        ovDisplay: ov ? ov.style.display : 'missing',
        pieceCount: pieces.length,
        boardHTML: board ? board.innerHTML.substring(0,300) : 'missing',
        PZstate: { cols:PZ.cols, ps:PZ.ps, tab:PZ.tab, piecesLen:PZ.pieces.length, imgElOk: !!PZ.imgEl }
      };
    } catch(e) {
      return { error: e.message, stack: e.stack };
    }
  });

  console.log('Result:', JSON.stringify(result, null, 2));
  console.log('Logs:', logs.filter(l=>l.includes('error')||l.includes('PAGEERROR')||l.includes('warn')));
});
