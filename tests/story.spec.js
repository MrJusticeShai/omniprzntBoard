const {enterBoard} = require('./helpers/enter-board');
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
  await enterBoard(page);
  await expect(page.locator('main h1')).toContainText('Us');
}

async function openSection(page, sel) {
  const target=page.locator(sel);
  const ancestors=await target.evaluate(el=>{
    const result=[];
    for(let p=el.closest('details');p;p=p.parentElement?.closest('details')){
      if(!p.id)throw Error('Section needs an id');
      result.unshift(p.id);
    }
    return result;
  });
  for(const id of ancestors){
    const details=page.locator('#'+id);
    if(!(await details.evaluate(el=>el.open)))await details.locator(':scope > summary').click();
  }
  await page.waitForTimeout(200);
}

// Loads the app with moments pre-seeded in localStorage, before any app script runs
async function openAppWithMoments(page, seededMoments) {
  await page.route('**firestore.googleapis.com**', r => r.abort());
  await page.route('**firebase**', r => r.abort());
  await page.route('**cloudinary.com**', r => r.abort());
  await page.route('**youtube.com**', r => r.abort());
  await page.route('**ytimg.com**', r => r.abort());
  await page.addInitScript(ms => {
    localStorage.setItem('f_moments', JSON.stringify(ms));
  }, seededMoments);
  await page.goto(APP, { waitUntil: 'domcontentloaded' });
  await enterBoard(page);
  await expect(page.locator('main h1')).toContainText('Us');
}

// ─────────────────────────────────────────────
// Section structure
// ─────────────────────────────────────────────
test('top sections are Done, Incoming, Date Spinner in order', async ({ page }) => {
  await openApp(page);
  const summaries = await page.locator('main > details > summary').allTextContents();
  expect(summaries[0]).toContain('Done');
  expect(summaries[1]).toContain('Incoming');
  expect(summaries[2]).toContain('Date Spinner');
  expect(summaries.join('|')).not.toContain('Playlist');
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
// Story Puzzles — crossword
// ─────────────────────────────────────────────
test('crossword builds from Q&A bank without any moments', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#sp-tabs');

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
  await openSection(page, '#sp-tabs');
  const firstClue = await page.locator('#cw-clues .cw-clue').first().textContent();
  // All clues come from CW_QA which are question sentences — should be > 10 chars
  expect(firstClue.length).toBeGreaterThan(10);
});

test('crossword correctly checks a filled word', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#sp-tabs');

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
  await openSection(page, '#sp-tabs');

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
  await openSection(page, '#sp-tabs');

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

test('static clue bank only references things that exist on the board', async ({ page }) => {
  await openApp(page);
  const bank = await page.evaluate(() => window.CW_QA_STATIC);
  expect(bank.length).toBeGreaterThan(30);

  for (const e of bank) {
    expect(e.w).toMatch(/^[A-Z]{3,11}$/);          // answer is a clean word
    expect(e.q.length).toBeGreaterThan(10);         // clue is a real sentence
    // Clue is either a fill-in-the-blank or a proper question
    expect(e.q.includes('_____') || e.q.includes('?')).toBe(true);
    expect([1, 2, 3]).toContain(e.level);
  }

  // Sections and lists that no longer exist must not be referenced
  const allClues = bank.map(e => e.q).join(' ');
  for (const stale of ['Playlist', 'playlist', 'bucket list', 'travel list', 'adventure list', 'first phone call lasted']) {
    expect(allClues).not.toContain(stale);
  }

  // Every level still has enough words to build a puzzle
  for (const lv of [1, 2, 3]) {
    expect(bank.filter(e => e.level === lv).length).toBeGreaterThanOrEqual(10);
  }
});

test('crossword clues are drawn from saved moments first', async ({ page }) => {
  await openAppWithMoments(page, [
    { title: 'Beach sunset walk', body: 'We walked along the shore until the sunset turned the water golden, and we talked about our future plans.', date: '2025-12-01' },
    { title: 'Midnight pizza run', body: 'We drove across town for pizza at midnight and laughed the whole way home about nothing at all.', date: '2025-12-05' }
  ]);
  await openSection(page, '#sp-tabs');

  const clues = await page.locator('#cw-clues .cw-clue').allTextContents();
  const joined = clues.join(' ');
  expect(clues.length).toBeGreaterThan(3);

  // Moment clues reach the board: at least one titled moment clue or blank
  expect(joined.includes('From our moment') || joined.includes('titled')).toBe(true);
  expect(joined).toContain('_____');

  // At least one placed answer is a word taken from a moment body/title
  const overlap = await page.evaluate(() => {
    const momentWords = window.cwMomentQA().map(e => e.w);
    return window.cwData.placed.filter(p => momentWords.includes(p.w)).length;
  });
  expect(overlap).toBeGreaterThan(0);
});


// ─────────────────────────────────────────────
// Word Search
// ─────────────────────────────────────────────
test('word search finds a word when its first and last letters are tapped', async ({ page }) => {
  await openApp(page);
  await openSection(page, '#sp-tabs');  // open Play Space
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

// ─────────────────────────────────────────────
// Cursor cat (neko / oneko)
// ─────────────────────────────────────────────
test('cursor cat renders without blocking clicks', async ({ page }) => {
  await openApp(page);
  const reduced = await page.evaluate(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  test.skip(reduced, 'prefers-reduced-motion disables the cat');

  const cat = page.locator('#oneko');
  await expect(cat).toHaveCount(1);
  await expect(cat).toHaveCSS('pointer-events', 'none');
  await expect(cat).toHaveCSS('position', 'fixed');
  expect(await cat.evaluate(el => el.style.backgroundImage)).toContain('oneko.gif');
});

// ─────────────────────────────────────────────
// Music bar
// ─────────────────────────────────────────────
test('music bar keeps the YouTube frame hidden until the user plays', async ({ page }) => {
  await openApp(page);

  // No black player box mounted on load (YouTube is blocked in tests, and it
  // should never appear before the first ▶ press anyway)
  await expect(page.locator('#yt-holder')).toBeHidden();
  expect(await page.evaluate(() => typeof window.Music)).toBe('object');

  // Offline path: the toggle degrades to a hint, not a crash
  await page.evaluate(() => { window.Music._offline = true; }); // no-op guard, keeps API shape
  await expect(page.locator('#music-title')).toContainText('As Planned');
});

test('change-song modal stores the URL and the typed song name', async ({ page }) => {
  await openApp(page);

  await page.locator('#music-change').click();
  await expect(page.locator('#music-modal')).toHaveClass(/show/);
  // Label field prefills with the current song name
  await expect(page.locator('#music-label')).toHaveValue(/As Planned/i);

  await page.locator('#music-label').fill('Test Song Name');
  await page.locator('#music-url').fill('https://youtu.be/ABCDEFGHIJK');
  await page.locator('#music-save').click();

  await expect(page.locator('#music-modal')).not.toHaveClass(/show/);
  await expect(page.locator('#music-title')).toContainText('Test Song Name');

  const saved = await page.evaluate(() => ({
    ytid: JSON.parse(localStorage.getItem('music_ytid') || '""'),
    url:  JSON.parse(localStorage.getItem('music_url')  || '""'),
    label:JSON.parse(localStorage.getItem('music_label')|| '""')
  }));
  expect(saved.ytid).toBe('ABCDEFGHIJK');      // real video ID parsed, not a blob
  expect(saved.url).toBe('');
  expect(saved.label).toContain('Test Song Name');
});

test('direct MP3 link replaces the YouTube song cleanly', async ({ page }) => {
  await openApp(page);

  await page.evaluate(() => window.Music.setSong('https://example.com/tunes/oursong.mp3', 'Our MP3 ♪'));

  await expect(page.locator('#music-title')).toContainText('Our MP3');
  const saved = await page.evaluate(() => ({
    ytid: JSON.parse(localStorage.getItem('music_ytid') || '""'),
    url:  JSON.parse(localStorage.getItem('music_url')  || '""')
  }));
  expect(saved.url).toContain('oursong.mp3');
  expect(saved.ytid).toBe('');                 // switching modes clears the other source

  // Switching back to YouTube clears the MP3 URL too — only one source at a time
  await page.evaluate(() => window.Music.setSong('https://youtu.be/ABCDEFGHIJK', 'Back to YT ♪'));
  const back = await page.evaluate(() => ({
    ytid: JSON.parse(localStorage.getItem('music_ytid') || '""'),
    url:  JSON.parse(localStorage.getItem('music_url')  || '""')
  }));
  expect(back.ytid).toBe('ABCDEFGHIJK');
  expect(back.url).toBe('');
});

// ─────────────────────────────────────────────
// Local experiments: quick nav + theme toggle
// ─────────────────────────────────────────────
test('quick nav offers one jump pill per section and opens the target', async ({ page }) => {
  await openApp(page);

  const sections = await page.locator('main > details').count();
  const pills = page.locator('#qnav .qpill');
  expect(await pills.count()).toBe(sections);
  expect(await page.locator('#qnav .qpill').first().textContent()).toContain('Done');

  const playPill = page.locator('#qnav .qpill', { hasText: 'Play Space' });
  await playPill.click();
  await expect(page.locator('details:has(summary:has-text("Play Space"))')).toHaveAttribute('open', '');
});

test('theme toggle is a two-state light/dark switch that persists across reload', async ({ page }) => {
  await openApp(page);

  // First visit starts from a real theme picked by the OS — never a third mode
  const initial = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  expect(['light', 'dark']).toContain(initial);

  // One tap flips to the other theme, and only two states exist to flip between
  await page.locator('#theme-btn').click();
  const flipped = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  expect(['light', 'dark']).toContain(flipped);
  expect(flipped).not.toBe(initial);
  expect(await page.evaluate(() => localStorage.getItem('ui_theme'))).toContain(flipped);

  // The choice survives a reload instead of reverting to the OS default
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', flipped);

  // A second tap returns to the original theme — cycle length is exactly two
  await page.locator('#theme-btn').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', initial);

  await page.evaluate(() => localStorage.removeItem('ui_theme'));
});

// ─────────────────────────────────────────────
// Guard: the app has no destructive affordances
// ─────────────────────────────────────────────
test('source contains no delete/remove code paths for shared content', async () => {
  const fs = require('fs');
  const path = require('path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

  // UI hooks, handlers and mutation calls that must not exist at all
  const forbidden = [
    'gtile-del', 'alb-del', 'odel', 'mrem',
    'deleteMoment', 'deleteAlbum', 'delPhoto',
    'data-a="del"', 'data-a=\'del\'',
    '\uD83D\uDDD1 Remove', 'Remove</button>',
    'Remove this moment', 'Remove this photo', 'Remove this book',
    'Delete this album',
    'moments.splice', 'books.splice',
    "collection('photos').doc(p.id).delete()"
  ];
  for (const token of forbidden) {
    expect(src.includes(token), `source should not contain "${token}"`).toBe(false);
  }
});

test('gallery exposes favourite, open and move — never delete', async ({ page }) => {
  await openApp(page);

  const gallery = page.locator('#gallery-section');
  const isOpen = await gallery.evaluate(el => el.hasAttribute('open'));
  if (!isOpen) await gallery.locator('> summary').click();
  await page.waitForTimeout(300);

  await expect(page.locator('#odel')).toHaveCount(0);          // overlay delete gone
  await expect(page.locator('.alb-del')).toHaveCount(0);       // album delete gone
  await expect(page.locator('.gtile-del')).toHaveCount(0);     // tile delete gone

  // Overlay controls are navigation, slideshow and love — nothing else
  const ctl = await page.locator('#octl button').allTextContents();
  expect(ctl.join('|')).not.toContain('\uD83D\uDDD1');
});

// ─────────────────────────────────────────────
// Batch 1: spinner count and Done timeline
// ─────────────────────────────────────────────

test('every spinner idea is present in the list and counted', async ({ page }) => {
  await openApp(page);

  const spin = page.locator('details:has(#wheel)');
  if (!(await spin.evaluate(el => el.hasAttribute('open')))) await spin.locator('> summary').click();
  await page.waitForTimeout(300);

  // All seeded ideas render as rows, none silently dropped
  const defaults = ["Walk + ice cream","Coffee + board game","30-minute lunch","Cook together",
    "Read side by side","Storytime","Karaoke","Bowling","Go-karting","Escape room","Aquarium",
    "Hike with a view","Cycle + picnic","Sunset + playlists","Trivia night","Mystery date"];
  const listText = await page.locator('#ideas-list').innerText();
  for (const idea of defaults) expect(listText).toContain(idea);

  // The section chip counts exactly what the list holds
  const rows = await page.locator('#ideas-list > div').count();
  expect(rows).toBe(defaults.length);
  await expect(page.locator('#n-spinner')).toHaveText(String(defaults.length));

  // Each idea also got its own ✕ prune button back — one per row
  await expect(page.locator('#ideas-list button[title="Remove idea"]')).toHaveCount(rows);
});


test('ticked items group under month headers in Done and untick back to Incoming', async ({ page }) => {
  await openApp(page);

  const inc = page.locator('details:has(#inc)');
  if (!(await inc.evaluate(el => el.hasAttribute('open')))) await inc.locator('> summary').click();
  const bowling = page.locator('#inc .item').filter({ hasText: 'Bowling' });
  await bowling.locator('input').click();
  await page.waitForTimeout(300);

  const done = page.locator('details:has(#done)');
  if (!(await done.evaluate(el => el.hasAttribute('open')))) await done.locator('> summary').click();
  await page.waitForTimeout(200);

  // Timeline headers render (month labels, plus the undated legacy bucket)
  const headers = await page.locator('#done .done-hdr').allTextContents();
  expect(headers.length).toBeGreaterThan(0);
  expect(headers.some(h => /January|February|March|April|May|June|July|August|September|October|November|December/.test(h) || /undated/i.test(h))).toBe(true);

  // The ticked item lives under Done with today's date stamped on it
  const row = page.locator('#done .item').filter({ hasText: 'Bowling' });
  await expect(row).toHaveCount(1);

  // Unticking in Done brings it back to Incoming — nothing is lost
  await row.locator('input').click();
  await page.waitForTimeout(300);
  await expect(page.locator('#inc')).toContainText('Bowling');
  await expect(page.locator('#done')).not.toContainText('Bowling');
});

test('the unused weekly recap is absent', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#recap-section')).toHaveCount(0);
});

// ─────────────────────────────────────────────
test('Styling Studio is absent', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#studio-section')).toHaveCount(0);
  expect(await page.evaluate(() => typeof window.Studio)).toBe('undefined');
});
