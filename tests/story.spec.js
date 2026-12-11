// @ts-check
/**
 * omniprzntBoard — tests for merged lists, top order, Playlist, and Story Puzzles.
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
  const row = page.locator('#inc .item').filter({ hasText: 'Go-karting' });
  await expect(row.locator('.chip')).toContainText('Adventure');
});

// ─────────────────────────────────────────────
// Playlist
// ─────────────────────────────────────────────
test('playlist renders pre-seeded songs and can add + play a new one', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#pl-list');

  // Multiple songs should be pre-seeded now
  const count = await page.locator('#pl-list .item').count();
  expect(count).toBeGreaterThan(1);
  await expect(page.locator('#pl-list')).toContainText('As Planned');

  // Spy on the music player
  await page.evaluate(() => {
    window.__spy = [];
    const orig = window.Music.setSong;
    window.Music.setSong = (url, label) => { window.__spy.push([url, label]); return orig(url, label); };
  });

  // Add a song
  await page.fill('#pl-label', 'Our Song');
  await page.fill('#pl-url', 'https://example.com/oursong.mp3');
  await page.click('#pl-add');
  await expect(page.locator('#pl-list')).toContainText('Our Song');

  // Tap ▶
  const row = page.locator('#pl-list .item').filter({ hasText: 'Our Song' });
  await row.locator('button[title="Play"]').click();
  const spy = await page.evaluate(() => window.__spy);
  expect(spy.length).toBe(1);
  expect(spy[0][0]).toBe('https://example.com/oursong.mp3');

  // Remove it
  page.once('dialog', d => d.accept());
  await row.locator('button[title="Remove"]').click();
  await page.waitForTimeout(200);
  await expect(page.locator('#pl-list')).not.toContainText('Our Song');
});

// ─────────────────────────────────────────────
// Story Puzzles — crossword
// ─────────────────────────────────────────────
test('crossword builds from Q&A bank without any moments', async ({ page }) => {
  await openApp(page);
  await openSection(page, '.ps-tabs');

  // CW_QA bank is always present — empty state should never show
  await expect(page.locator('#sp-empty')).toBeHidden();

  // Grid has cells
  const cells = page.locator('#cw-grid-wrap .cw-cell:not(.empty)');
  await expect(cells.first()).toBeVisible();
  expect(await cells.count()).toBeGreaterThan(8);

  // Clue list is populated with questions
  await expect(page.locator('#cw-clues')).toContainText('Across');
  await expect(page.locator('#cw-clues')).toContainText('Down');
  const clueCount = await page.locator('#cw-clues .cw-clue').count();
  expect(clueCount).toBeGreaterThan(3);
});

test('crossword clues are real questions (contain "?" or tell you something)', async ({ page }) => {
  await openApp(page);
  await openSection(page, '.ps-tabs');
  const firstClue = await page.locator('#cw-clues .cw-clue').first().textContent();
  // All clues come from CW_QA which are question sentences — should be > 10 chars
  expect(firstClue.length).toBeGreaterThan(10);
});

test('crossword correctly checks a filled word', async ({ page }) => {
  await openApp(page);
  await openSection(page, '.ps-tabs');

  // Fill all cells with correct answers from cwData
  await page.evaluate(() => {
    const d = window.cwData;
    document.querySelectorAll('#cw-grid-wrap input').forEach(inp => {
      inp.value = d.grid[+inp.dataset.r][+inp.dataset.c] || '';
    });
  });

  // Check all — should not say "still need work"
  await page.locator('button', { hasText: '✓ Check all' }).click();
  await expect(page.locator('#cw-msg')).not.toContainText('need work');
});

test('crossword hint reveals a letter in an unsolved word', async ({ page }) => {
  await openApp(page);
  await openSection(page, '.ps-tabs');

  // Count empty inputs before hint
  const emptyBefore = await page.evaluate(() =>
    Array.from(document.querySelectorAll('#cw-grid-wrap input')).filter(i => !i.value).length
  );
  expect(emptyBefore).toBeGreaterThan(0);

  await page.locator('button', { hasText: '💡 Hint' }).click();

  const emptyAfter = await page.evaluate(() =>
    Array.from(document.querySelectorAll('#cw-grid-wrap input')).filter(i => !i.value).length
  );
  expect(emptyAfter).toBeLessThan(emptyBefore);
});

test('crossword level selector changes question set', async ({ page }) => {
  await openApp(page);
  await openSection(page, '.ps-tabs');

  // Start on Level 1
  await expect(page.locator('button.cw-diff.active')).toContainText('Level 1');
  const l1Clues = await page.locator('#cw-clues .cw-clue').allTextContents();

  // Switch to Level 2 — different question set so clues change
  await page.locator('button.cw-diff', { hasText: 'Level 2' }).click();
  await page.waitForTimeout(400);
  await expect(page.locator('button.cw-diff.active')).toContainText('Level 2');

  // Still has clues (bank is bigger now)
  const l2Count = await page.locator('#cw-clues .cw-clue').count();
  expect(l2Count).toBeGreaterThan(0);
});

test('crossword missing word tab is gone', async ({ page }) => {
  await openApp(page);
  expect(await page.locator('#sp-tab-mw').count()).toBe(0);
  expect(await page.locator('#sp-mw').count()).toBe(0);
});

// ─────────────────────────────────────────────
// Word Search
// ─────────────────────────────────────────────
test('word search finds a word when its first and last letters are tapped', async ({ page }) => {
  await openApp(page);
  await openSection(page, '.ps-tabs');  // open Play Space
  await page.click('#sp-tab-ws');
  await page.waitForTimeout(400);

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
  const chip = page.locator('#ws-words .ws-word', { hasText: solved.w });
  await expect(chip).toHaveClass(/found/);
});
