// @ts-check
/**
 * omniprzntBoard — tests for the merged lists, top order, Playlist and Story Puzzles.
 */

const { test, expect } = require('@playwright/test');

const APP = 'file://' + __dirname + '/../index.html';

async function openApp(page) {
  await page.route('**firestore.googleapis.com**', r => r.abort());
  await page.route('**firebase**', r => r.abort());
  await page.route('**cloudinary.com**', r => r.abort());
  await page.route('**youtube.com**', r => r.abort());
  await page.route('**ytimg.com**', r => r.abort());
  await page.goto(APP, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('h1')).toContainText('Us');
}

async function openSection(page, sel) {
  const details = page.locator('details:has(' + sel + ')');
  const isOpen = await details.evaluate(el => el.hasAttribute('open'));
  if (!isOpen) await details.locator('summary').click();
  await page.waitForTimeout(200);
}

const RICH_MOMENTS = [
  { title: 'First call', body: 'We stayed on the phone until sunrise, talking about music and dreams and everything silly in between.' },
  { title: 'The picnic', body: 'She packed sandwiches and lemonade. We ate under the oak tree and laughed about the seagull that stole the bread.' },
  { title: 'Beach morning', body: 'Cold water, warm coffee, her blanket and my jacket. The ocean was silver and we promised to come back every sunrise.' },
];

async function seedMoments(page) {
  for (const m of RICH_MOMENTS) {
    await page.fill('#mom-title', m.title);
    await page.fill('#mom-body', m.body);
    await page.click('#btn-add-moment');
    await page.waitForTimeout(150);
  }
}

// ─────────────────────────────────────────────
// Section structure
// ─────────────────────────────────────────────
test('top sections are Done, Incoming, Date Spinner, Playlist in order', async ({ page }) => {
  await openApp(page);
  const summaries = await page.locator('main > details > summary').allTextContents();
  expect(summaries[0]).toContain('Done');
  expect(summaries[1]).toContain('Incoming');
  expect(summaries[2]).toContain('Date Spinner');
  expect(summaries[3]).toContain('Playlist');
});

test('Adventure Bucket List section is removed', async ({ page }) => {
  await openApp(page);
  expect(await page.locator('#v_Adventure').count()).toBe(0);
  const summaries = await page.locator('main > details > summary').allTextContents();
  expect(summaries.join('|')).not.toContain('Adventure Bucket List');
});

test('Incoming contains Adventure-type items after the merge', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#inc');
  await expect(page.locator('#inc')).toContainText('Go-karting');
  // chip shows type
  const row = page.locator('#inc .item').filter({ hasText: 'Go-karting' });
  await expect(row.locator('.chip')).toContainText('Adventure');
});

// ─────────────────────────────────────────────
// Playlist
// ─────────────────────────────────────────────
test('playlist renders the default song and can add + play a new one', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#pl-list');

  // Default song present
  await expect(page.locator('#pl-list')).toContainText('As Planned');

  // Spy on the music player
  await page.evaluate(() => {
    window.__spy = [];
    const orig = window.Music.setSong;
    window.Music.setSong = (url, label) => { window.__spy.push([url, label]); return orig(url, label); };
  });

  // Add a song (direct audio URL so YouTube is not used)
  await page.fill('#pl-label', 'Our Song');
  await page.fill('#pl-url', 'https://example.com/oursong.mp3');
  await page.click('#pl-add');
  await expect(page.locator('#pl-list')).toContainText('Our Song');
  await expect(page.locator('#pl-count')).toHaveText('2');

  // Tap ▶ — the player is invoked with the right song
  const row = page.locator('#pl-list .item').filter({ hasText: 'Our Song' });
  await row.locator('button[title="Play"]').click();
  const spy = await page.evaluate(() => window.__spy);
  expect(spy.length).toBe(1);
  expect(spy[0][0]).toBe('https://example.com/oursong.mp3');
  expect(spy[0][1]).toBe('Our Song');

  // Remove it again
  page.once('dialog', d => d.accept());
  await row.locator('button[title="Remove"]').click();
  await page.waitForTimeout(200);
  await expect(page.locator('#pl-list')).not.toContainText('Our Song');
  await expect(page.locator('#pl-count')).toHaveText('1');
});

// ─────────────────────────────────────────────
// Story Puzzles
// ─────────────────────────────────────────────
test('story puzzles show empty state without moments', async ({ page }) => {
  await openApp(page);
  await openSection(page, '.ps-tabs');
  await expect(page.locator('#sp-empty')).toBeVisible();
});

test('crossword builds from moments and validates a correct solve', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#mom-stage');
  await seedMoments(page);
  await openSection(page, '.ps-tabs');

  await expect(page.locator('#sp-empty')).toBeHidden();
  const cells = page.locator('#cw-grid-wrap .cw-cell:not(.empty)');
  expect(await cells.count()).toBeGreaterThan(8);

  // Fill in the correct letters using the page's own puzzle data
  await page.evaluate(() => {
    const d = window.cwData;
    document.querySelectorAll('#cw-grid-wrap input').forEach(inp => {
      inp.value = d.grid[+inp.dataset.r][+inp.dataset.c] || '';
    });
  });
  await page.click('text=✓ Check');
  await expect(page.locator('#cw-msg')).toContainText('All words correct');
});

test('crossword rejects an incorrect solve', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#mom-stage');
  await seedMoments(page);
  await openSection(page, '.ps-tabs');

  await page.evaluate(() => {
    document.querySelectorAll('#cw-grid-wrap input').forEach(inp => { inp.value = 'X'; });
  });
  await page.click('text=✓ Check');
  await expect(page.locator('#cw-msg')).toContainText('keep going');
});

test('word search finds a word when its first and last letters are tapped', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#mom-stage');
  await seedMoments(page);
  await openSection(page, '.ps-tabs');
  await page.click('#sp-tab-ws');

  await expect(page.locator('#ws-grid-wrap .ws-cell').first()).toBeVisible();

  const solved = await page.evaluate(() => {
    const d = window.wsData;
    const p = d.placed[0];
    const endR = p.row + p.dir[0] * (p.w.length - 1);
    const endC = p.col + p.dir[1] * (p.w.length - 1);
    return { r0: p.row, c0: p.col, r1: endR, c1: endC, w: p.w };
  });

  await page.click('#ws-grid-wrap .ws-cell[data-r="' + solved.r0 + '"][data-c="' + solved.c0 + '"]');
  await page.click('#ws-grid-wrap .ws-cell[data-r="' + solved.r1 + '"][data-c="' + solved.c1 + '"]');
  await expect(page.locator('#ws-words')).toContainText(solved.w);
  const chip = page.locator('#ws-words .ws-word', { hasText: solved.w });
  await expect(chip).toHaveClass(/found/);
});

test('missing word game accepts the right keyword', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#mom-stage');
  await seedMoments(page);
  await openSection(page, '.ps-tabs');
  await page.click('#sp-tab-mw');

  await expect(page.locator('#mw-sentence')).toContainText('_____');

  const word = await page.evaluate(() => window.mwRounds[0].word);
  await page.fill('#mw-ans', word);
  await page.click('#mw-check');
  await expect(page.locator('#mw-feedback')).toContainText('Correct');
  await expect(page.locator('#mw-score')).toHaveText('1');

  // Next round cycles
  await page.click('#mw-next-btn');
  await expect(page.locator('#mw-feedback')).toHaveText('');
});
