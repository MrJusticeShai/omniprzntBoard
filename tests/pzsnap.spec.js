const { test } = require('@playwright/test');
// SKIPPED: manual debug spec — needs a local server on port 3456 to run.
test.skip('snap debug', async ({ page }) => {
  await page.route('**firestore**', r => r.abort());
  await page.route('**firebase**', r => r.abort());
  await page.goto('http://localhost:3456', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1');
  await page.evaluate(async () => {
    window.pzlStart('https://picsum.photos/seed/x/600/600','https://picsum.photos/seed/x/200/200');
    await new Promise(r => setTimeout(r, 1500));
  });
  const info = await page.evaluate(() => {
    var board = document.getElementById('pzl-board');
    var bw = board.clientWidth, bh = board.clientHeight;
    var ps = PZ.ps, tab = PZ.tab, cols = PZ.cols;
    var origX = Math.floor((bw - cols*ps)/2);
    var origY = Math.floor((bh - cols*ps)/2);
    var p = PZ.pieces[0];
    var el = document.getElementById('pzp'+p.id);
    // Manually put piece right at snap position and fire pointerup
    var snapX = origX + p.col*ps - tab;
    var snapY = origY + p.row*ps - tab;
    return { bw, bh, ps, tab, cols, origX, origY, snapX, snapY,
             elLeft: el ? parseInt(el.style.left) : -1,
             threshold: Math.floor(ps*0.42) };
  });
  console.log('Info:', JSON.stringify(info, null, 2));

  // Now manually move piece to snap position and trigger pointerup
  const snapped = await page.evaluate(async () => {
    var p = PZ.pieces[0];
    var board = document.getElementById('pzl-board');
    var bw = board.clientWidth, bh = board.clientHeight;
    var ps = PZ.ps, tab = PZ.tab, cols = PZ.cols;
    var origX = Math.floor((bw-cols*ps)/2);
    var origY = Math.floor((bh-cols*ps)/2);
    var snapX = origX + p.col*ps - tab;
    var snapY = origY + p.row*ps - tab;
    var el = document.getElementById('pzp'+p.id);
    // Place piece 5px away from snap
    el.style.left = (snapX+5)+'px';
    el.style.top  = (snapY+5)+'px';
    // Fire pointerdown then pointerup
    el.dispatchEvent(new PointerEvent('pointerdown', {clientX: snapX+5+tab, clientY: snapY+5+tab, bubbles:true}));
    await new Promise(r=>setTimeout(r,50));
    el.dispatchEvent(new PointerEvent('pointerup',   {clientX: snapX+5+tab, clientY: snapY+5+tab, bubbles:true}));
    await new Promise(r=>setTimeout(r,300));
    return { snapped: p.snapped, left: el.style.left, top: el.style.top };
  });
  console.log('Snap result:', JSON.stringify(snapped));
});
