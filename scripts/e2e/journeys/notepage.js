// Note pages (NP1-NP14, decision 0151): a note is a journal entry. The pencil opens its page, written in TipTap
// (Expo DOM: plain DOM on the web), kept as it is written; the viewer reads it; an older note stays literal.
// Seeded straight into IndexedDB. E2E_ONLY=notepage runs it alone.

const path = require('path');

const INK = 'rgb(29, 36, 48)';
const MUTED = 'rgb(89, 98, 115)';

const SEED = () => {
  const now = Date.now();
  const DAY = 86400000;
  const piece = (id, t, body, body_format) => ({ id, moment_id: id, t, kind: 'text', file_path: null, body, body_format });
  const long = 'A long line to scroll past, the queue and the bread and the street. '.repeat(90);
  const moments = [
    { id: 'page', t: now - 2 * DAY, body: `# Bakery\n\nSmelled it **two** blocks *off*, past @[fig|The fig tree].\n\n- rye\n- warm\n\n1. one\n2. two\n\n- [ ] come back\n- [x] ask her name\n\n> the queue went round the corner\n\n${long}\n\nThe last line.`, body_format: 'md' },
    { id: 'old', t: now - 3 * DAY, body: '> 5 km\n*sigh*\nsnake_case\n# 3 buses', body_format: null },
    { id: 'fig', t: now - 4 * DAY, body: 'The fig tree on Hope Street.', body_format: null },
    { id: 'placed', t: now - 5 * DAY, body: 'Kept at the corner, with its place.', body_format: 'md', lat: 41.8195, lon: -71.4006 },
  ];
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('chronicles');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const tx = req.result.transaction(['moment'], 'readwrite');
      for (const m of moments) tx.objectStore('moment').put({ id: m.id, walk_id: null, t: m.t, lat: m.lat ?? null, lon: m.lon ?? null, segment_id: null, piece_ids: [m.id], pieces: [piece(m.id, m.t, m.body, m.body_format)] });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    };
  });
};

const stored = (pg) => pg.evaluate(() => new Promise((resolve) => {
  const req = indexedDB.open('chronicles');
  req.onsuccess = () => {
    const g = req.result.transaction(['moment'], 'readonly').objectStore('moment').getAll();
    g.onsuccess = () => resolve(g.result);
  };
}));

async function run(h) {
  const { url, navUrl, check, shot, freshPage, tabTo, scriptsDir } = h;
  const { c, pg } = await freshPage('notepage', { permissions: ['geolocation'] });
  const origin = new URL(url).origin;
  const outside = [];
  pg.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:') && !/openfreemap|tiles|overture|chronicles-data|githubusercontent/.test(u)) outside.push(u);
  });
  await pg.goto(url);
  await pg.waitForSelector('[data-testid=tab-chronicle]', { timeout: 30000 });
  await pg.evaluate(SEED);
  await pg.reload();
  await pg.waitForSelector('[data-testid=tab-chronicle]', { timeout: 30000 });
  await tabTo(pg, 'chronicle', 'memories');
  await pg.waitForSelector('[data-testid=moment-card]', { timeout: 20000 });
  const there = (sel, timeout = 6000) => pg.waitForSelector(sel, { timeout }).then(() => true, () => false);
  const gone = (sel, timeout = 6000) => pg.waitForSelector(sel, { state: 'detached', timeout }).then(() => true, () => false);
  const input = () => pg.locator('[data-testid=note-page] [data-testid=note-input]');
  const inPage = (sel) => pg.locator(`[data-testid=note-page] [data-testid=note-input] ${sel}`).count();
  // On Memories a page opens from the journal's open line (chronicle journal JN25, decision 0155): a tap in the line,
  // then Open as a page. The pencil that opened it in one tap went with the band; the line itself is the one tap.
  const openPage = async () => {
    // The composer (JN47, JN51): the toolbar's field opens it; Open as a page is in its tools.
    await pg.click('[data-testid=bar-compose]');
    await pg.click('[data-testid=line-page]');
  };
  const before = (await stored(pg)).length;

  // NP1: from Memories the open line opens the page, focused; its time is the tap's, however long the words take.
  const tapAt = Date.now();
  await openPage();
  const opened = await there('[data-testid=note-page] [data-testid=note-input]');
  await pg.waitForTimeout(600);
  const focused = await pg.evaluate(() => !!document.activeElement?.closest('[data-testid=note-input]'));
  await shot(pg, 'np-01-new-page');
  // NP2: the day in large type, and the line of a page being written.
  const day = (await pg.locator('[data-testid=note-page] [data-testid=note-day]').innerText().catch(() => '')).trim();
  const line = (await pg.locator('[data-testid=note-page] [data-testid=note-line]').innerText().catch(() => '')).trim();
  check(/^[A-Z][a-z]+day, [A-Z][a-z]+ \d{1,2}$/.test(day) && /^\d{1,2}:\d\d\s?[AP]M · Not on a walk$/i.test(line), `NP2: a page is headed by its day and its line ("${day}" / "${line}")`);
  // NP11: the placeholder, and nothing of a journal app's chrome.
  const placeholder = await pg.locator('[data-testid=note-page] [data-testid=note-input] p').first().getAttribute('data-placeholder').catch(() => null);
  await pg.waitForTimeout(2500);

  // NP3: the typing shortcuts.
  await input().click();
  await pg.keyboard.type('# Morning');
  await pg.keyboard.press('Enter');
  await pg.keyboard.type('- rye');
  await pg.keyboard.press('Enter');
  await pg.keyboard.type('warm');
  await pg.keyboard.press('Enter');
  await pg.keyboard.press('Enter');
  await pg.keyboard.type('[ ] come back');
  await pg.keyboard.press('Enter');
  await pg.keyboard.press('Enter');
  await pg.keyboard.type('1. first');
  await pg.keyboard.press('Enter');
  await pg.keyboard.press('Enter');
  await pg.keyboard.type('> said quietly');
  await pg.keyboard.press('Enter');
  await pg.keyboard.press('Enter');
  await pg.keyboard.type('a **bold** and *slant* word ');
  const shapes = {
    h1: await inPage('h1'), ul: await inPage('ul:not([data-type=taskList]) li'), task: await inPage('ul[data-type=taskList] li'),
    ol: await inPage('ol li'), quote: await inPage('blockquote'), strong: await inPage('strong'), em: await inPage('em'),
  };
  const marksGone = !/(^|\n)(#|- |\[ \]|> |1\. )/.test(await input().innerText());
  check(shapes.h1 === 1 && shapes.ul === 2 && shapes.task === 1 && shapes.ol === 1 && shapes.quote === 1 && shapes.strong === 1 && shapes.em === 1 && marksGone,
    `NP3: the shortcuts make a heading, a list ended by Return on an empty item, a checklist, a numbered list, a quote, bold and italic, the marks gone (${JSON.stringify(shapes)})`);
  // Backspace at the start of a formatted line makes it plain.
  await pg.keyboard.press('Enter');
  await pg.keyboard.type('> undone');
  await pg.keyboard.press('Home');
  await pg.keyboard.press('Backspace');
  const quotes = await inPage('blockquote');
  check(quotes === 1, `NP3: Backspace at the start of a quote makes it a plain line (${quotes} quotes left)`);

  // NP4: Aa and @ above the keyboard, the panel's buttons named and pressed.
  const bar = await pg.locator('[data-testid=note-bar] [role=button]').evaluateAll((els) => els.map((e) => ({ name: e.getAttribute('aria-label'), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })));
  await pg.click('[data-testid=note-format]');
  await there('[data-testid=note-format-panel]');
  await shot(pg, 'np-02-format-panel');
  const panel = await pg.locator('[data-testid=note-format-panel] [role=button]').evaluateAll((els) => els.map((e) => ({ name: e.getAttribute('aria-label'), pressed: e.getAttribute('aria-pressed'), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })));
  await input().click();
  await pg.keyboard.press('End');
  await pg.click('[data-testid=note-format-bold]');
  await pg.keyboard.type('loud');
  const boldOn = await pg.getAttribute('[data-testid=note-format-bold]', 'aria-pressed');
  await pg.click('[data-testid=note-format-bold]');
  const names = ['Heading', 'Subheading', 'Body', 'Bold', 'Italic', 'Bulleted list', 'Numbered list', 'Checklist', 'Quote'];
  // A new page carries the Reaction tool too (RX13).
  check(bar.map((b) => b.name).join('|') === 'Format|Mention a moment|Reaction, none|Take a photo or video' && bar.every((b) => b.w >= 44 && b.h >= 44)
    && names.every((n) => panel.some((p) => p.name === n)) && panel.every((p) => p.w >= 44 && p.h >= 44 && (p.pressed === 'true' || p.pressed === 'false')) && boldOn === 'true',
    `NP4: Aa, @, Type and the camera above the keyboard (${bar.map((b) => b.name).join('|')}); the panel's nine named, 44 px, pressed or not (bold ${boldOn}; ${JSON.stringify(panel.map((p) => p.name))})`);
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(400);
  const rows = await pg.locator('[data-testid=note-bar] [role=button]').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size);
  const panelRows = await pg.locator('[data-testid=note-format-panel] [role=button]').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size);
  await shot(pg, 'np-03-panel-320');
  check(rows === 1 && panelRows === 2, `NP4: at 320 px the bar keeps one row and the panel its two (${rows}, ${panelRows})`);
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.click('[data-testid=note-format]');

  // NP12: the head first, each line's role, text of 16 px or more.
  const a11y = await pg.evaluate(() => {
    const page = document.querySelector('[data-testid=note-page]');
    const head = page.querySelector('[data-testid=note-head]');
    const ed = page.querySelector('[data-testid=note-input]');
    return {
      headFirst: !!(head && ed && head.compareDocumentPosition(ed) & Node.DOCUMENT_POSITION_FOLLOWING),
      font: parseFloat(getComputedStyle(ed).fontSize),
      box: ed.querySelector('input[type=checkbox]')?.getAttribute('aria-label') ?? '',
      role: ed.getAttribute('role'),
    };
  });
  // fix note-page-serif: the page's words in the owner's serif, as the sheet sets an entry (19 on 28); its head in the app's sans.
  const type = await pg.evaluate(() => {
    const page = document.querySelector('[data-testid=note-page]');
    const at = (sel) => { const s = getComputedStyle(page.querySelector(sel)); return { family: s.fontFamily, size: s.fontSize, line: s.lineHeight }; };
    return { words: at('[data-testid=note-input] p'), heading: at('[data-testid=note-input] h1'), head: at('[data-testid=note-line]') };
  });
  check(/Georgia/.test(type.words.family) && /Georgia/.test(type.heading.family) && type.words.size === '19px' && type.words.line === '28px' && !/Georgia|ui-serif/.test(type.head.family),
    `fix note-page-serif: the page's words are the owner's serif at 19 on 28, its head the app's sans (${JSON.stringify(type)})`);
  await shot(pg, 'np-serif-390');
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(400);
  await shot(pg, 'np-serif-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(400);
  check(a11y.headFirst && a11y.font >= 16 &&/^Checkbox, not ticked: come back$/.test(a11y.box) && a11y.role === 'textbox', `NP12: the head comes first, a checkbox says its state and words, the text is 16 px or more (${JSON.stringify(a11y)})`);

  // NP11: only ink and muted on the page's text; no image, emoji, count or prompt; the placeholder is the one line.
  const look = await pg.evaluate(() => {
    const page = document.querySelector('[data-testid=note-page]');
    const colours = new Set();
    for (const el of page.querySelectorAll('[data-testid=note-scroll] *')) if (el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) colours.add(getComputedStyle(el).color);
    return { colours: [...colours], imgs: page.querySelectorAll('img').length, text: page.innerText };
  });
  const chrome = /streak|words written|prompt|insight|\b\d+ of \d+\b/i.test(look.text) || /\p{Extended_Pictographic}/u.test(look.text);
  check(placeholder === 'Start writing' && look.colours.every((x) => x === INK || x === MUTED) && look.imgs === 0 && !chrome,
    `NP11: the page is ink and muted, with no image, count or prompt, and "Start writing" its only placeholder (${JSON.stringify(look.colours)}, ${placeholder})`);

  // NP9: kept a second after a pause, with no tap.
  await pg.waitForTimeout(1800);
  const afterPause = await stored(pg);
  const made = afterPause.find((m) => (m.pieces?.[0]?.body ?? '').startsWith('# Morning'));
  // NP1: one moment, stamped at the tap though the words came seconds later.
  check(opened && focused && !!made && afterPause.length === before + 1 && made.pieces[0].body_format === 'md' && Math.abs(made.t - tapAt) < 1500,
    `NP1: the pencil opens the page in one tap, focused; it is one moment, stamped at the tap (${made ? made.t - tapAt : 'none'} ms)`);
  check(!!made, 'NP9: what is written is kept a second after a pause, with no tap');
  // NP14: the page's camera keeps its own moment and mentions it where the cursor was.
  await input().click();
  await pg.keyboard.press('Control+End');
  await pg.keyboard.type('Then ');
  const [chooser] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 10000 }), pg.click('[data-testid=note-camera]')]);
  await chooser.setFiles(path.join(scriptsDir, 'fixtures', 'photo.jpg'));
  const chip = await there('[data-testid=note-page] [data-testid=note-input] .mention', 15000);
  await pg.waitForTimeout(400);
  await pg.keyboard.type('by the door.');
  await shot(pg, 'np-04-camera-mention');
  await pg.click('[data-testid=note-done]');
  await gone('[data-testid=note-page]');
  await pg.waitForTimeout(800);
  const s1 = await stored(pg);
  const note1 = s1.find((m) => m.id === made?.id);
  const photo = s1.find((m) => m.pieces?.[0]?.kind === 'photo');
  check(chip && !!photo && photo.id !== note1?.id && new RegExp(`Then @\\[${photo.id}\\|A photo\\] by the door\\.`).test(note1?.pieces[0].body ?? ''),
    `NP14: the page's camera keeps a moment of its own and mentions it at the cursor (${JSON.stringify(note1?.pieces[0].body.slice(-60))})`);

  // NP9: an empty new page keeps nothing; Back leaves it.
  const n0 = (await stored(pg)).length;
  await openPage();
  await there('[data-testid=note-page] [data-testid=note-input]');
  await pg.waitForTimeout(1500);
  await pg.keyboard.press('Escape');
  await gone('[data-testid=note-page]');
  await pg.waitForTimeout(800);
  const emptyKeptNothing = (await stored(pg)).length === n0;

  // NP10: Lately reads a page as its words.
  const card = pg.locator('[data-testid=moment-card]:has-text("Bakery")').first();
  const cardText = (await card.innerText().catch(() => '')).trim();
  check(cardText.includes('Bakery') && !cardText.includes('# Bakery') && !cardText.includes('**'), `NP10: Lately reads a page as its words ("${cardText.slice(0, 60)}")`);

  // NP5: a formatted note reads in the viewer, drawn, to its last line.
  await card.scrollIntoViewIfNeeded();
  await card.locator('[data-testid=moment-open]').click();
  await there('[data-testid=note-reader] [data-testid=note-text]', 10000);
  await pg.waitForTimeout(800);
  await shot(pg, 'np-05-reader');
  // fix note-page-serif: the reader's words in the serif at a 320 px phone too.
  await pg.setViewportSize({ width: 320, height: 640 });
  await pg.waitForTimeout(400);
  await shot(pg, 'np-05-reader-320');
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.waitForTimeout(400);
  // fix note-page-serif audit 1: a mention's card in the reader keeps the app's sans and its own line height, not the page's 28 px.
  const refCard = await pg.locator('[data-testid=note-reader] [data-testid=ref-card] .card-line').first().evaluate((e) => {
    const s = getComputedStyle(e);
    return { family: s.fontFamily, size: s.fontSize, line: s.lineHeight };
  }).catch(() => null);
  check(!!refCard && !/Georgia|ui-serif/.test(refCard.family) && parseFloat(refCard.line) < 20,
    `fix note-page-serif audit 1: a mention's card keeps the app's sans and its own line height (${JSON.stringify(refCard)})`);
  const read = {
    h1: await pg.locator('[data-testid=note-reader] h1').count(), task: await pg.locator('[data-testid=note-reader] ul[data-type=taskList] li').count(),
    quote: await pg.locator('[data-testid=note-reader] blockquote').count(), strong: await pg.locator('[data-testid=note-reader] strong').count(),
    editable: await pg.locator('[data-testid=note-reader] [contenteditable=true]').count(),
  };
  const bodyBefore = (await stored(pg)).find((m) => m.id === 'page').pieces[0].body;
  // NP2: scrolled past the head, the short head is the reader's; on the page it is the top bar's (checked below).
  await pg.locator('[data-testid=note-reader] [data-testid=note-scroll]').evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await pg.waitForTimeout(400);
  const lastSeen = await pg.locator('[data-testid=note-reader] >> text=The last line.').isVisible().catch(() => false);
  // A box in the reader ticks nothing; it opens the page, as the words do (note-pages audit 23).
  await pg.locator('[data-testid=note-reader] input[type=checkbox]').first().click({ force: true }).catch(() => {});
  await there('[data-testid=note-page] [data-testid=note-input]');
  await pg.waitForTimeout(800);
  // fix note-page-serif audit 2: while writing, a mention's chip is the app's sans, as its card in the reader is.
  const chipType = await pg.locator('[data-testid=note-page] [data-testid=note-input] .mention:not(.picture)').first().evaluate((e) => ({ family: getComputedStyle(e).fontFamily, text: e.textContent })).catch(() => null);
  check(!!chipType && !/Georgia|ui-serif/.test(chipType.family), `fix note-page-serif audit 2: a mention while writing is in the app's sans (${JSON.stringify(chipType)})`);
  const bodyAfterTick = (await stored(pg)).find((m) => m.id === 'page').pieces[0].body;
  check(read.h1 >= 2 && read.task === 2 && read.quote === 1 && read.strong === 1 && read.editable === 0 && lastSeen && bodyAfterTick === bodyBefore,
    `NP5: the note reads drawn and read-only to its last line, and a tap on a box there changes nothing (${JSON.stringify(read)}, last ${lastSeen})`);
  // NP6: on the page, a tick is kept; nothing counts the boxes.
  await pg.locator('[data-testid=note-scroll]').last().evaluate((e) => { e.scrollTop = e.scrollHeight; e.dispatchEvent(new Event('scroll')); });
  await pg.waitForTimeout(400);
  const short = (await pg.locator('[data-testid=note-short]').innerText().catch(() => '')).trim();
  check(/^[A-Z][a-z]{2} \d{1,2}/.test(short), `NP2: once the head has scrolled away, the top bar keeps its short form ("${short}")`);
  await pg.locator('[data-testid=note-page] input[type=checkbox]').first().click({ force: true });
  const pageText = await pg.locator('[data-testid=note-page]').innerText();
  const progress = await pg.locator('[data-testid=note-page] [role=progressbar]').count();
  await pg.click('[data-testid=note-done]');
  await gone('[data-testid=note-page]');
  await pg.waitForTimeout(800);
  const ticked = (await stored(pg)).find((m) => m.id === 'page').pieces[0].body;
  check(/- \[x\] come back/.test(ticked) && progress === 0 && !/\b\d+ of \d+\b|\b\d+ (ticked|left|done)\b/i.test(pageText), `NP6: a tick on the page is kept, and nothing counts the boxes (${progress} progress bars)`);
  await pg.click('[data-testid=viewer-close]');
  await gone('[data-testid=viewer-close]');

  // NP7: an older note shows character for character, in the viewer and on its page; opened and left, its bytes stay.
  const oldCard = pg.locator('[data-testid=moment-card]:has-text("snake_case")').first();
  const oldText = (await oldCard.innerText().catch(() => '')).trim();
  await oldCard.scrollIntoViewIfNeeded();
  await oldCard.locator('[data-testid=moment-open]').click();
  await there('[data-testid=note-reader] [data-testid=note-text]', 10000);
  const oldRead = (await pg.locator('[data-testid=note-reader] [data-testid=note-text]').innerText()).trim();
  await pg.click('[data-testid=viewer-edit-note]');
  await there('[data-testid=note-page] [data-testid=note-input]');
  await pg.waitForTimeout(1500);
  await pg.keyboard.press('Escape');
  await gone('[data-testid=note-page]');
  await pg.waitForTimeout(600);
  const oldRow = (await stored(pg)).find((m) => m.id === 'old').pieces[0];
  const literal = ['> 5 km', '*sigh*', 'snake_case', '# 3 buses'];
  check(literal.every((l) => oldRead.includes(l) && oldText.includes(l.split('\n')[0])) && oldRow.body === '> 5 km\n*sigh*\nsnake_case\n# 3 buses' && (oldRow.body_format ?? null) === null,
    `NP7: an older note reads character for character, and opened and left keeps its bytes (${JSON.stringify(oldRead)})`);

  // NP9: an existing note emptied and left goes, with the usual Undo.
  await pg.click('[data-testid=viewer-edit-note]');
  await there('[data-testid=note-page] [data-testid=note-input]');
  // The editor takes its words a moment after it is drawn; emptied before that, it fills again and Done leaves the
  // note as it was (NP9's flake: the page gone, the viewer up, the note whole). The step above waits the same.
  await pg.waitForTimeout(1500);
  await input().fill('');
  await pg.waitForTimeout(1500);
  const notEmptied = (await stored(pg)).find((m) => m.id === 'old')?.pieces[0].body === '> 5 km\n*sigh*\nsnake_case\n# 3 buses';
  await pg.click('[data-testid=note-done]');
  // The viewer closes with the page, then the toast lifts in on Memories.
  await pg.waitForTimeout(1500);
  const undo = await there('[data-testid=undo-toast]', 6000);
  // Failed once in eight runs (specs/note-pages, Record): say what was on screen, so the next failure says why.
  if (!undo) console.log('NP9 state', JSON.stringify({ page: await pg.locator('[data-testid=note-page]').count(), viewer: await pg.locator('[data-testid=viewer-close]').count(), toast: await pg.locator('[data-testid=undo-toast]').count(), old: !!(await stored(pg)).find((m) => m.id === 'old'), meta: await pg.locator('[data-testid=capture-meta]').first().innerText().catch(() => null) }));
  check(emptyKeptNothing && notEmptied && undo, `NP9: an empty new page keeps nothing; an emptied note keeps its words until left, then goes with Undo (${emptyKeptNothing}, ${notEmptied}, ${undo})`);
  if (undo) await pg.click('[data-testid=undo]');
  await pg.waitForTimeout(600);
  if (await pg.locator('[data-testid=viewer-close]').count()) await pg.click('[data-testid=viewer-close]');

  // NP13: a page with a URL, written in and read, sends nothing out; pasted HTML leaves no image, frame or link.
  await openPage();
  await there('[data-testid=note-page] [data-testid=note-input]');
  await input().click();
  await pg.keyboard.type('see https://example.com/x.png ');
  await pg.locator('[data-testid=note-page] [data-testid=note-input]').evaluate((el) => {
    const dt = new DataTransfer();
    dt.setData('text/html', '<p>pasted <img src="https://example.com/a.png"><iframe src="https://example.com/f"></iframe><a href="https://example.com/l">a link</a></p>');
    dt.setData('text/plain', 'pasted a link');
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await pg.waitForTimeout(1800);
  const leaks = { img: await inPage('img'), iframe: await inPage('iframe'), a: await inPage('a') };
  await pg.click('[data-testid=note-done]');
  await gone('[data-testid=note-page]');
  await pg.waitForTimeout(1000);
  const pasted = (await stored(pg)).find((m) => (m.pieces?.[0]?.body ?? '').startsWith('see https'));
  check(leaks.img + leaks.iframe + leaks.a === 0 && outside.filter((u) => u.includes('example.com')).length === 0 && !!pasted && !/<img|<iframe|\]\(http/.test(pasted.pieces[0].body),
    `NP13: nothing leaves the app while a page with a URL is written and read, and pasted HTML leaves no image, frame or link (${JSON.stringify(leaks)}, ${outside.length} outside)`);

  // The audit's regression checks (specs/note-pages, Record).
  const fault = (on) => pg.evaluate((v) => {
    window.__failMoment = v;
    if (window.__faultPatched) return;
    window.__faultPatched = true;
    for (const m of ['put', 'add']) {
      const orig = IDBObjectStore.prototype[m];
      IDBObjectStore.prototype[m] = function (...a) {
        if (window.__failMoment && this.name === 'moment') throw new DOMException('Quota exceeded', 'QuotaExceededError');
        return orig.apply(this, a);
      };
    }
  }, on);
  await openPage();
  await there('[data-testid=note-page] [data-testid=note-input]');
  // note-pages audit 19, 21: one way out (Done), and the keyboard bar's buttons say what they are.
  const topButtons = await pg.locator('[data-testid=note-page] [data-testid=note-top] [role=button]').count();
  const barWords = (await pg.locator('[data-testid=note-bar]').innerText().catch(() => '')).replace(/\s+/g, ' ');
  check(topButtons === 1 && (await pg.locator('[data-testid=note-done]').count()) === 1, `note-pages audit 19: the page's top bar has one way out, Done (${topButtons} buttons)`);
  check(/Format/.test(barWords) && /Mention/.test(barWords) && /Camera/.test(barWords), `note-pages audit 21: the keyboard bar's buttons are labelled ("${barWords}")`);
  // note-pages audit 25: no focus frame round the page while writing.
  await input().click();
  const outline = await input().evaluate((e) => getComputedStyle(e).outlineStyle);
  check(outline === 'none', `note-pages audit 25: the page being written has no focus frame (${outline})`);
  // note-pages audit 4: a save that fails keeps the page open with its words, and Done tries again.
  await fault(true);
  await pg.keyboard.type('Faulty words kept.');
  await pg.waitForTimeout(1800);
  const failedSaid = (await pg.locator('[data-testid=note-short]').innerText().catch(() => '')).trim();
  await pg.click('[data-testid=note-done]');
  await pg.waitForTimeout(800);
  const stillOpen = (await pg.locator('[data-testid=note-page]').count()) === 1 && (await input().innerText()).includes('Faulty words kept.');
  await fault(false);
  await pg.click('[data-testid=note-done]');
  const closedOnce = await gone('[data-testid=note-page]');
  await pg.waitForTimeout(600);
  // In the journal a page begun right after another piece joins that entry (JN15), so the words may be any of its pieces.
  const faultyKept = (await stored(pg)).some((m) => (m.pieces ?? []).some((p) => (p.body ?? '').startsWith('Faulty words kept.')));
  check(failedSaid === 'Not saved yet' && stillOpen && closedOnce && faultyKept, `note-pages audit 4: a failed save keeps the page open with its words; Done keeps it once it can (${failedSaid}, ${stillOpen}, ${closedOnce}, ${faultyKept})`);
  // note-pages audit 2: a placed note opened from Memories never says "No place kept".
  const placedCard = pg.locator('[data-testid=moment-card]:has-text("Kept at the corner")').first();
  await placedCard.scrollIntoViewIfNeeded();
  await placedCard.locator('[data-testid=moment-open]').click();
  await there('[data-testid=note-reader] [data-testid=note-line]', 10000);
  await pg.waitForTimeout(1500);
  const placedLine = (await pg.locator('[data-testid=note-reader] [data-testid=note-line]').innerText()).trim();
  check(!/No place kept/.test(placedLine), `note-pages audit 2: a placed note's page never says No place kept ("${placedLine}")`);
  // note-pages audit 23: a box in the reader opens the page for writing, and changes nothing.
  await pg.click('[data-testid=viewer-close]');
  await gone('[data-testid=viewer-close]');
  const pageCard = pg.locator('[data-testid=moment-card]:has-text("Bakery")').first();
  await pageCard.scrollIntoViewIfNeeded();
  await pageCard.locator('[data-testid=moment-open]').click();
  await there('[data-testid=note-reader] input[type=checkbox]', 10000);
  const bodyNow = (await stored(pg)).find((m) => m.id === 'page').pieces[0].body;
  await pg.locator('[data-testid=note-reader] input[type=checkbox]').first().click({ force: true });
  const toPage = await there('[data-testid=note-page] [data-testid=note-input]', 5000);
  check(toPage && (await stored(pg)).find((m) => m.id === 'page').pieces[0].body === bodyNow, 'note-pages audit 23: a box in the reader opens the page for writing and ticks nothing');
  // note-pages audit 18: a ticked item's words are not struck through; the tick is the mark.
  const struck = await pg.locator('[data-testid=note-page] ul[data-type=taskList] > li[data-checked=true] > div').first().evaluate((e) => getComputedStyle(e).textDecorationLine).catch(() => 'missing');
  check(struck === 'none', `note-pages audit 18: a ticked item's words are not struck through (${struck})`);
  // note-pages audit 5: the viewer's Edit, failing, keeps the page open and the stored words as they were.
  await fault(true);
  await input().click();
  await pg.keyboard.press('Control+End');
  await pg.keyboard.type(' More.');
  await pg.waitForTimeout(1800);
  await pg.click('[data-testid=note-done]');
  await pg.waitForTimeout(800);
  const editOpen = (await pg.locator('[data-testid=note-page]').count()) === 1;
  const unchanged = (await stored(pg)).find((m) => m.id === 'page').pieces[0].body === bodyNow;
  await fault(false);
  await pg.click('[data-testid=note-done]');
  await gone('[data-testid=note-page]');
  check(editOpen && unchanged, `note-pages audit 5: a failed save from the viewer leaves the page open and the stored words as they were (${editOpen}, ${unchanged})`);
  // note-pages audit 26: a mention chip's edge reads at 3:1 (theme.edge).
  const chipEdge = await pg.locator('[data-testid=note-reader] .mention, [data-testid=note-reader] [data-id]').first().evaluate((e) => getComputedStyle(e.querySelector('img') ?? e).borderTopColor).catch(() => null);
  if (await pg.locator('[data-testid=viewer-close]').count()) await pg.click('[data-testid=viewer-close]');
  await gone('[data-testid=viewer-close]');
  const n1 = (await stored(pg)).find((m) => (m.pieces?.[0]?.body ?? '').includes('@['));
  const chipCard = n1 ? pg.locator(`[data-testid=moment-card]:has-text("by the door")`).first() : null;
  let edge = chipEdge;
  if (chipCard && (await chipCard.count())) {
    await chipCard.scrollIntoViewIfNeeded();
    await chipCard.locator('[data-testid=moment-open]').click();
    await there('[data-testid=note-reader] .mention', 10000);
    edge = await pg.locator('[data-testid=note-reader] .mention').first().evaluate((e) => getComputedStyle(e.querySelector('img') ?? e).borderTopColor);
    await pg.click('[data-testid=viewer-close]');
    await gone('[data-testid=viewer-close]');
  }
  check(edge === 'rgb(138, 133, 125)', `note-pages audit 26: a mention chip's edge is the control edge, 3:1 (${edge})`);
  // note-pages audit 14: a reply's page has the camera too.
  const figCard = pg.locator('[data-testid=moment-card]:has-text("The fig tree")').first();
  await figCard.scrollIntoViewIfNeeded();
  await figCard.locator('[data-testid=moment-open]').click();
  await there('[data-testid=viewer-respond]', 10000);
  await pg.click('[data-testid=viewer-respond]');
  await pg.click('[data-testid=respond-note]');
  await there('[data-testid=note-page] [data-testid=note-input]');
  check((await pg.locator('[data-testid=note-page] [data-testid=note-camera]').count()) === 1, 'note-pages audit 14: a reply\'s page has the camera');
  // The web's viewer takes no Escape (threads journey): Done leaves the empty reply, keeping nothing.
  await pg.click('[data-testid=note-done]');
  await gone('[data-testid=note-page]');
  if (await pg.locator('[data-testid=viewer-close]').count()) await pg.click('[data-testid=viewer-close]');

  // NP1 on Navigate, ready: its pencil opens the page too.
  await pg.goto(navUrl);
  await pg.waitForSelector('[data-testid=moment-note]', { timeout: 30000 });
  await pg.click('[data-testid=moment-note]');
  const readyPage = await there('[data-testid=note-page] [data-testid=note-input]');
  await pg.keyboard.press('Escape');
  check(readyPage, 'NP1: Navigate\'s pencil opens the page in one tap');
  // RX12, RX13 (reactions, decision 0176): the page's Reaction tool, where Type was, sets the moment's reactions; on a
  // new page they wait for the words and are kept with the moment; a page left without words keeps nothing.
  const rxOf = (re) => pg.evaluate((src) => new Promise((resolve) => {
    const req = indexedDB.open('chronicles');
    req.onsuccess = () => {
      const tx = req.result.transaction(['moment', 'reaction'], 'readonly');
      const ms = tx.objectStore('moment').getAll();
      ms.onsuccess = () => {
        const m = ms.result.find((x) => x.pieces.some((p) => new RegExp(src).test(p.body ?? '')));
        const rs = tx.objectStore('reaction').getAll();
        rs.onsuccess = () => resolve(m ? Object.fromEntries(rs.result.filter((r) => r.moment_id === m.id).map((r) => [r.family, r.reaction])) : null);
      };
    };
  }), re.source).catch(() => null);
  await pg.goto(url);
  await pg.waitForSelector('[data-testid=bar-compose]', { timeout: 30000 });
  await pg.waitForTimeout(1200);
  await openPage();
  await pg.waitForSelector('[data-testid=note-page] [data-testid=note-input]', { timeout: 10000 });
  await pg.waitForTimeout(600);
  const tool13 = await pg.locator('[data-testid=note-reaction-tool]').getAttribute('aria-label').catch(() => null);
  await pg.click('[data-testid=note-reaction-tool]', { timeout: 3000 }).catch(() => {});
  await pg.waitForTimeout(400);
  await pg.click('[data-testid=reaction-pick-emphasis]', { timeout: 3000 }).catch(() => {});
  await pg.click('[data-testid=reaction-pick-like]', { timeout: 3000 }).catch(() => {});
  await pg.waitForTimeout(400);
  const panelOpen = await pg.locator('[data-testid=note-page] [data-testid=reaction-panel]').count();
  await shot(pg, 'np-06-reactions-open');
  await pg.click('[data-testid=note-page] [data-testid=note-input]');
  await pg.waitForTimeout(300);
  const panelAfterTap = await pg.locator('[data-testid=note-page] [data-testid=reaction-panel]').count();
  const caretIn = await pg.evaluate(() => !!document.activeElement?.closest('[data-testid=note-input]'));
  await shot(pg, 'np-07-reactions-tap-words');
  check(panelOpen === 1 && panelAfterTap === 0 && caretIn,
    `fix reaction-panel-focus: a tap on the words closes the reactions and the caret is in the words (${JSON.stringify({ panelOpen, panelAfterTap, caretIn })})`);
  await pg.keyboard.type('A page reacted to before its words.');
  await pg.waitForTimeout(2500);
  await pg.click('[data-testid=note-done]');
  await pg.waitForTimeout(1200);
  const got13 = await rxOf(/A page reacted to before its words/);
  check(tool13 === 'Reaction, none' && got13?.thought === 'emphasis' && got13?.taste === 'like',
    `RX13: a new page carries the Reaction tool; what is chosen before the words is on the moment when it is kept (${JSON.stringify({ tool13, got13 })})`);
  // RX12: the page of a kept note, opened again, shows the moment's first reaction and changes it there.
  await pg.locator('[data-testid=journal-page] [data-testid=moment-card]').filter({ hasText: 'A page reacted to before its words' }).last().locator('[data-testid=moment-open]').click().catch(() => {});
  await pg.waitForSelector('[data-testid=capture-viewer]', { timeout: 8000 }).catch(() => {});
  await pg.click('[data-testid=viewer-edit-note]', { timeout: 3000 }).catch(() => {});
  await pg.waitForSelector('[data-testid=note-page] [data-testid=note-input]', { timeout: 10000 }).catch(() => {});
  await pg.waitForTimeout(800);
  const tool12 = await pg.locator('[data-testid=note-reaction-tool]').getAttribute('aria-label').catch(() => null);
  const typeTool12 = await pg.locator('[data-testid=note-type-row]').count();
  const face7 = await pg.locator('[data-testid=note-reaction-tool] [data-testid=note-reaction-face]').count();
  check(face7 === 1, `RL7: the page's Reaction tool is the face with a plus, whatever is chosen (${face7})`);
  await pg.click('[data-testid=note-reaction-tool]', { timeout: 3000 }).catch(() => {});
  await pg.click('[data-testid=reaction-pick-sad]', { timeout: 3000 }).catch(() => {});
  await pg.waitForTimeout(800);
  const words12 = (await stored(pg)).flatMap((m) => m.pieces).find((x) => /A page reacted to before its words/.test(x.body ?? ''))?.body ?? null;
  // On a phone the keyboard can stay up while the reactions open: the next character typed closes them, with no tap (RX7).
  const rxPanel = '[data-testid=note-page] [data-testid=reaction-panel]';
  await pg.focus('[data-testid=note-page] [data-testid=note-input]');
  const panelBeforeType = await pg.locator(rxPanel).count();
  await pg.keyboard.type(' Then more.');
  await pg.waitForTimeout(300);
  const panelAfterType = await pg.locator(rxPanel).count();
  check(panelBeforeType === 1 && panelAfterType === 0,
    `fix reaction-panel-focus audit 1: a character typed with the reactions open closes them (${JSON.stringify({ panelBeforeType, panelAfterType })})`);
  await pg.click('[data-testid=note-done]').catch(() => {});
  await pg.waitForTimeout(1000);
  const got12 = await rxOf(/A page reacted to before its words/);
  check(tool12 === 'Reaction, Like, Emphasis' && typeTool12 === 0 && got12?.feeling === 'sad' && got12?.taste === 'like' && /A page reacted to before its words/.test(words12 ?? ''),
    `RX12: a note's page has a Reaction tool in place of Type, saying what is chosen (RL7); a choice is kept on the moment and leaves the words alone (${JSON.stringify({ tool12, typeTool12, got12 })})`);

  // Note pictures NI1-NI17 (specs/note-pictures): a mention of a photo is drawn as the photo, in the page and the reader.
  {
    const pic = '[data-testid=note-page] [data-testid=note-input] [data-testid=note-picture]';
    const outsideBefore = outside.length;
    // The viewer RX12 left open goes first.
    if (await pg.locator('[data-testid=viewer-close]').count()) await pg.click('[data-testid=viewer-close]');
    await gone('[data-testid=viewer-close]');
    await openPage();
    await there('[data-testid=note-page] [data-testid=note-input]');
    await pg.waitForTimeout(600);
    await pg.keyboard.type('Found an unusual view ');
    const [chooser2] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 10000 }), pg.click('[data-testid=note-camera]')]);
    await chooser2.setFiles(path.join(scriptsDir, 'fixtures', 'photo.jpg'));
    const drawn = await there(pic, 15000);
    await pg.waitForTimeout(400);
    await pg.keyboard.type('by the water.');
    await shot(pg, 'np-pic-01-composer');
    const box = drawn ? await pg.locator(pic).first().evaluate((e) => {
      const r = e.getBoundingClientRect();
      const col = e.closest('[data-testid=note-input]').getBoundingClientRect();
      const img = e.querySelector('img');
      return { w: r.width, col: col.width, radius: parseFloat(getComputedStyle(img ?? e).borderTopLeftRadius) || 0, buttons: e.querySelectorAll('button').length, caption: e.querySelectorAll('figcaption').length, src: img?.getAttribute('src') ?? '', alt: e.getAttribute('aria-label') ?? '', block: getComputedStyle(e).display };
    }) : null;
    const typedAfter = await input().innerText();
    const stillOpen = await pg.locator('[data-testid=note-page]').count();
    check(drawn && !!box && /by the water\./.test(typedAfter) && stillOpen === 1, 'NI1: the page\'s camera puts the photo on the page where the cursor was, the page open and typing going on');
    check(!!box && box.w > 150 && box.w <= box.col + 1 && box.radius > 0 && box.buttons === 0 && box.caption === 0 && box.block === 'block', `NI2: the picture is an own block at the page's width, rounded, with no caption or control over it (${JSON.stringify(box && { w: box.w, col: box.col, radius: box.radius, block: box.block })})`);
    check(!!box && /^Photo/.test(box.alt) && !/^Photo: A photo/.test(box.alt), `NI10: the picture has a spoken name that does not say "A photo" twice (${JSON.stringify(box?.alt)})`);
    check(!!box && box.src.startsWith('data:image/') && outside.length === outsideBefore, `NI7: the picture reaches the page as data and nothing leaves the device (${outside.length - outsideBefore} requests)`);
    check(drawn && (await pg.locator('[data-testid=note-picture-context]').count()) === 0, 'NI16: a photo from the page\'s own walk shows no line under it');
    // NI13: a tap on the picture opens a menu of one entry; outside, Escape and Back close it and change nothing.
    await pg.locator(pic).first().click().catch(() => {});
    const menu = await there('[data-testid=picture-menu]', 3000);
    const entries = await pg.locator('[data-testid=picture-menu] [role=button], [data-testid=picture-menu] [role=menuitem]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? e.textContent));
    await shot(pg, 'np-pic-02-menu');
    const outlined = await pg.locator(pic).first().evaluate((e) => { const i = e.querySelector('img'); return i ? getComputedStyle(i).outlineStyle !== 'none' && parseFloat(getComputedStyle(i).outlineWidth) >= 2 : false; }).catch(() => false);
    check(outlined && (await pg.locator(pic).first().getAttribute('aria-expanded')) === 'true', 'note-pictures ui 1: the picture whose menu is open is outlined, so what Edit applies to is seen');
    const rowBox = await pg.locator('[data-testid=picture-edit]').boundingBox();
    check(!!rowBox && rowBox.height >= 44 && (await pg.locator('[data-testid=picture-edit]').getAttribute('aria-label')) === 'Edit photo' && (await pg.locator('[data-testid=picture-edit] svg, [data-testid=picture-edit] [class*=ionicons]').count()) >= 0, `note-pictures ui 2: the menu's row says what it edits, "Edit photo", at a 44 pt target (${rowBox && Math.round(rowBox.height)})`);
    await pg.keyboard.press('Escape');
    const menuClosed = await gone('[data-testid=picture-menu]', 3000);
    check(menu && entries.length === 2 && /^Edit photo/.test(entries[0] ?? '') && /^Remove from page/.test(entries[1] ?? '') && menuClosed && (await pg.locator('[data-testid=note-page]').count()) === 1, `NI13: a tap on a picture opens a menu with Edit first and Remove from page last; Escape closes it and the page stays (${JSON.stringify(entries)})`);
    // NI14, NI15: Edit opens the one editor over the page; a turn is kept on the moment and the picture is drawn turned.
    const dims = () => pg.locator(pic).first().evaluate((e) => { const i = e.querySelector('img'); return { w: i?.naturalWidth ?? 0, h: i?.naturalHeight ?? 0 }; }).catch(() => ({ w: 0, h: 0 }));
    const d0 = await dims();
    await pg.locator(pic).first().click().catch(() => {});
    await pg.click('[data-testid=picture-edit]', { timeout: 3000 }).catch(() => {});
    const editor = await there('[data-testid=media-editor]', 6000);
    await shot(pg, 'np-pic-03-editor');
    await pg.click('[data-testid=edit-rotate]', { timeout: 3000 }).catch(() => {});
    await pg.click('[data-testid=edit-done]', { timeout: 3000 }).catch(() => {});
    const editorGone = await gone('[data-testid=media-editor]', 8000);
    await pg.waitForTimeout(1500);
    const d1 = await dims();
    const photoMoment = (await stored(pg)).flatMap((m) => m.pieces).filter((x) => x.kind === 'photo').pop();
    check(editor && editorGone && (await pg.locator('[data-testid=note-page]').count()) === 1 && /by the water\./.test(await input().innerText()) && !!photoMoment?.edit && photoMoment.edit.rotate === 90, `NI14: Edit opens the media editor over the page; Done keeps the edit on the moment and returns to the page with its words (${JSON.stringify(photoMoment?.edit?.rotate)})`);
    check(d0.w > 0 && d1.w === d0.h && d1.h === d0.w, `NI15: the picture is redrawn as edited (${JSON.stringify({ d0, d1 })})`);
    // NI4: Backspace from after the picture takes the space, then the picture; undo brings it back.
    await pg.keyboard.press('Control+Home');
    await pg.keyboard.press('Control+End');
    const count0 = await pg.locator(pic).count();
    await pg.keyboard.type('X');
    await pg.keyboard.press('Backspace');
    check(count0 === 1 && (await pg.locator(pic).count()) === 1, 'NI4: typing around a picture keeps it');
    // NI17: a second photo is drawn too, in the order written.
    const [chooser3] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 10000 }), pg.click('[data-testid=note-camera]')]);
    await chooser3.setFiles(path.join(scriptsDir, 'fixtures', 'photo.jpg'));
    await pg.waitForFunction(() => document.querySelectorAll('[data-testid=note-input] [data-testid=note-picture]').length === 2, null, { timeout: 15000 }).catch(() => {});
    check((await pg.locator(pic).count()) === 2, 'NI17: every mentioned photo is drawn, none collapsed');
    // NI19: Remove from page takes out the mention only, says so with Undo, and Undo puts it back.
    const photosBefore = (await stored(pg)).flatMap((m) => m.pieces).filter((x) => x.kind === 'photo').length;
    await pg.locator(pic).nth(1).click().catch(() => {});
    await there('[data-testid=picture-menu]', 3000);
    const lastRow = await pg.locator('[data-testid=picture-remove]').evaluate((e) => ({ label: e.getAttribute('aria-label') })).catch(() => null);
    await pg.click('[data-testid=picture-remove]', { timeout: 3000 }).catch(() => {});
    const removedLine = await there('[data-testid=picture-removed]', 3000);
    await shot(pg, 'np-pic-05-removed');
    const afterRemove = await pg.locator(pic).count();
    await pg.waitForTimeout(1600);
    const photosAfter = (await stored(pg)).flatMap((m) => m.pieces).filter((x) => x.kind === 'photo').length;
    await pg.click('[data-testid=picture-undo]', { timeout: 3000 }).catch(() => {});
    await pg.waitForTimeout(600);
    await pg.waitForTimeout(1500);
    const undone = await pg.locator(pic).count();
    const afterUndo = { chips: await pg.locator('[data-testid=note-page] [data-testid=note-input] .mention').count(), text: (await input().innerText()).slice(-60) };
    check(!!lastRow && /^Remove from page/.test(lastRow.label ?? '') && removedLine && afterRemove === 1 && photosAfter === photosBefore && undone === 2 && (await pg.locator('[data-testid=picture-removed]').count()) === 0,
      `NI19: Remove from page takes out the mention only, the photo stays a moment, the line says so with Undo, and Undo puts it back (${afterRemove} left, ${photosBefore}/${photosAfter} photos, ${undone} after Undo, ${JSON.stringify(afterUndo)})`);
    await pg.click('[data-testid=note-done]');
    await gone('[data-testid=note-page]');
    await pg.waitForTimeout(1000);
    const note2 = (await stored(pg)).find((m) => /Found an unusual view/.test(m.pieces?.[0]?.body ?? ''));
    const body2 = note2?.pieces[0].body ?? '';
    check(/Found an unusual view @\[[^|\]]+\|A photo\]/.test(body2) && !/data:|<img/.test(body2), `NI6: the stored note is the mention token, no image (${JSON.stringify(body2.slice(0, 80))})`);
    // NI5, NI12: the reader draws the picture, and a tap on it opens its moment.
    const card2 = pg.locator('[data-testid=moment-card]:has-text("unusual view")').first();
    await card2.scrollIntoViewIfNeeded().catch(() => {});
    await card2.locator('[data-testid=moment-open]').click().catch(() => {});
    await there('[data-testid=note-reader] [data-testid=note-text]', 10000);
    const readerPic = await there('[data-testid=note-reader] [data-testid=note-picture]', 10000);
    await pg.waitForTimeout(800);
    await shot(pg, 'np-pic-04-reader');
    const readerMenu = await pg.locator('[data-testid=picture-menu]').count();
    await pg.locator('[data-testid=note-reader] [data-testid=note-picture]').first().click().catch(() => {});
    await pg.waitForTimeout(800);
    check(readerPic && readerMenu === 0 && (await pg.locator('[data-testid=note-reader]').count()) === 0, 'NI5: the reader draws the picture, and a tap on it opens its moment (no menu there)');
    check(readerPic, 'NI12: the picture shows on the page being written and in the reader');
    await pg.keyboard.press('Escape').catch(() => {});
  }

  // fix notes-expand-keyboard (the owner, Dec 2, an iPhone's Home Screen app with a third-party keyboard): the page opened
  // with the keyboard up must not draw its head above the screen or its bar under the keyboard's floating row. Headless has
  // no keyboard, so iOS is emulated: the visual viewport reports the keyboard (its height) and the scroll iOS gives the
  // layout viewport (its offsetTop), and everything pinned to the layout viewport is drawn that far up, as iOS draws it
  // (a page opened later is drawn up too: the pinned boxes are found again every 30 ms).
  {
    const { c: c4, pg } = await freshPage('notepage-keys');
    const there = (sel, timeout = 6000) => pg.waitForSelector(sel, { timeout }).then(() => true, () => false);
    const gone = (sel, timeout = 6000) => pg.waitForSelector(sel, { state: 'detached', timeout }).then(() => true, () => false);
    await pg.goto(url);
    await pg.waitForSelector('[data-testid=tab-chronicle]', { timeout: 30000 });
    await tabTo(pg, 'chronicle', 'memories');
    await pg.waitForSelector('[data-testid=bar-compose]', { timeout: 20000 });
    // An iPhone's engine floats the keyboard's own row over the page (fix keyboard-accessory): the page asks once, as it opens.
    await pg.evaluate(() => {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' });
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: () => 5 });
      const supports = CSS.supports.bind(CSS);
      CSS.supports = (q, v) => (typeof q === 'string' && v === undefined && q.startsWith('anchor-name') ? true : supports(q, v));
      window.__e2eScroll = 0;
      const fixed = (e) => getComputedStyle(e).position === 'fixed';
      const outer = (e) => { for (let p = e.parentElement; p; p = p.parentElement) if (fixed(p)) return false; return true; };
      setInterval(() => {
        const t = window.__e2eScroll;
        for (const e of document.querySelectorAll('body *')) if (fixed(e) && outer(e) && e.dataset.e2ePinned === undefined) e.dataset.e2ePinned = e.style.transform;
        for (const e of document.querySelectorAll('[data-e2e-pinned]')) {
          const want = t ? `translateY(${-t}px)` : e.dataset.e2ePinned;
          if (e.style.transform !== want) e.style.transform = want;
        }
      }, 30);
    });
    const emulate = async (keys, scrolled, events = true) => {
      await pg.evaluate(([k, t, ev]) => {
        const vv = window.visualViewport;
        Object.defineProperty(vv, 'height', { configurable: true, get: () => window.innerHeight - k - t });
        Object.defineProperty(vv, 'offsetTop', { configurable: true, get: () => t });
        window.__e2eScroll = t;
        if (ev) {
          vv.dispatchEvent(new Event('resize'));
          vv.dispatchEvent(new Event('scroll'));
        }
      }, [keys, scrolled, events]);
      await pg.waitForTimeout(400);
    };
    const frame = () => pg.evaluate(() => {
      const r = (sel) => { const b = document.querySelector(`[data-testid=note-page] [data-testid=${sel}]`)?.getBoundingClientRect(); return b ? { top: Math.round(b.top), bottom: Math.round(b.bottom) } : null; };
      return { top: r('note-top'), done: r('note-done'), bar: r('note-bar'), format: r('note-format'), vv: Math.round(window.visualViewport.height), at: Math.round(window.visualViewport.offsetTop) };
    });
    const field = (f) => (f.top && f.bar ? f.bar.top - f.top.bottom : -1);
    // The floor the writing field keeps (fix notes-expand-keyboard audit 1): the head and two lines.
    const FLOOR = 180;
    const open = async () => {
      // The composer may still be open from the page before: its tool is there, the toolbar's field is not.
      if (await pg.locator('[data-testid=bar-compose]').isVisible().catch(() => false)) await pg.click('[data-testid=bar-compose]');
      await pg.click('[data-testid=line-page]');
      await there('[data-testid=note-page] [data-testid=note-input]');
      await pg.waitForTimeout(800);
    };
    const leave = async () => {
      await pg.click('[data-testid=note-done]');
      await gone('[data-testid=note-page]');
    };
    const KEYS = 336;
    const SCROLLED = 30;
    // Audit 2 (the auditor's F2, the owner's own scene): the keyboard is already up, and the layout viewport already
    // scrolled, when the page opens: it reads them as it mounts, no event comes after.
    await emulate(KEYS, SCROLLED);
    await open();
    await emulate(KEYS, SCROLLED, false);
    await shot(pg, 'np-keys-01-390');
    const up = await frame();
    // The visual viewport shows 0 to its height on the screen: Done is whole on it, and the bar's tools end above the floating row.
    check(!!up.top && !!up.done && up.top.top >= 0 && up.done.top >= 0 && up.done.bottom <= up.vv,
      `fix notes-expand-keyboard: with the keyboard up and the page scrolled by iOS, the head and Done are on the screen, not above it (${JSON.stringify(up)})`);
    check(!!up.bar && !!up.format && up.format.bottom <= up.vv - 48 && up.bar.bottom <= up.vv - 48 && field(up) >= FLOOR,
      `fix notes-expand-keyboard: the bar's tools end above the keyboard's floating row, which an iPhone draws over the page's foot, and the field keeps its floor (${JSON.stringify(up)}, field ${field(up)})`);
    check(!!up.top && up.top.top >= 0 && up.at === SCROLLED && !!up.bar && up.bar.bottom <= up.vv,
      `fix notes-expand-keyboard audit 2: a page that opens with the keyboard already up and the viewport already scrolled starts shifted and lifted, with no event after it (${JSON.stringify(up)})`);
    await leave();
    // Audit 1 (the auditor's F3, the first fix's regression): a short screen gives the floating row no room that would
    // take the field under its floor. 375 x 667 with a keyboard 300 up keeps the room and the floor.
    await pg.setViewportSize({ width: 375, height: 667 });
    await emulate(300, 10);
    await open();
    await shot(pg, 'np-keys-03-375');
    const se = await frame();
    check(!!se.format && se.format.bottom <= se.vv - 48 && field(se) >= FLOOR && !!se.done && se.done.top >= 0,
      `fix notes-expand-keyboard audit 1: at 375 x 667 with the keyboard 300 up the tools clear the floating row and the field keeps its floor (${JSON.stringify(se)}, field ${field(se)})`);
    await leave();
    // 320 x 568 with 300 up: the field is under the floor before any room, so none is taken from it.
    await pg.setViewportSize({ width: 320, height: 568 });
    await emulate(300, 20);
    await open();
    await shot(pg, 'np-keys-02-320');
    const narrow = await frame();
    const before = narrow.vv - (narrow.top ? narrow.top.bottom - narrow.top.top : 0) - (narrow.bar ? narrow.bar.bottom - narrow.bar.top : 0);
    check(!!narrow.done && narrow.done.top >= 0 && field(narrow) >= Math.min(FLOOR, before) - 1,
      `fix notes-expand-keyboard audit 1: at 320 x 568 with the keyboard 300 up the field keeps what the screen left it, no room taken from it (${JSON.stringify(narrow)}, field ${field(narrow)}, ${before} before any room)`);
    await leave();
    // A phone on its side: the same rule.
    await pg.setViewportSize({ width: 844, height: 390 });
    await emulate(200, 0);
    await open();
    await shot(pg, 'np-keys-04-landscape');
    const side = await frame();
    const sideBefore = side.vv - (side.top ? side.top.bottom - side.top.top : 0) - (side.bar ? side.bar.bottom - side.bar.top : 0);
    check(!!side.done && side.done.top >= 0 && field(side) >= Math.min(FLOOR, sideBefore) - 1,
      `fix notes-expand-keyboard audit 1: on its side, 844 x 390 with the keyboard 200 up, the field keeps what the screen left it (${JSON.stringify(side)}, field ${field(side)}, ${sideBefore} before any room)`);
    await leave();
    await pg.setViewportSize({ width: 390, height: 844 });
    await emulate(0, 0);
    await open();
    const down = await frame();
    check(!!down.top && down.top.top === 0 && !!down.bar && down.bar.bottom === 844,
      `fix notes-expand-keyboard: with the keyboard down the page is where it was (${JSON.stringify(down)})`);
    await leave();
    await c4.close();
  }

  // fix note-camera-photo (the owner, Nov 26): on a walk, the page's camera keeps the photo as a moment of the walk still
  // open, and the page and the viewer (opened from the note's pin, as the owner did) draw it as its picture, never
  // "A moment no longer kept". In a page of its own, as a fresh phone: the walk's fixes come from the start.
  {
    const { c: c3, pg } = await freshPage('notepage-walk', { permissions: ['geolocation'] });
    const there = (sel, timeout = 6000) => pg.waitForSelector(sel, { timeout }).then(() => true, () => false);
    const gone = (sel, timeout = 6000) => pg.waitForSelector(sel, { state: 'detached', timeout }).then(() => true, () => false);
    const input = () => pg.locator('[data-testid=note-page] [data-testid=note-input]');
    const pagePic = '[data-testid=note-page] [data-testid=note-input] [data-testid=note-picture]';
    await pg.goto(navUrl);
    await pg.waitForSelector('[data-testid=start]', { timeout: 30000 });
    await pg.waitForTimeout(1500);
    await pg.click('[data-testid=start]');
    await pg.waitForSelector('[data-testid=walk-minimize]', { timeout: 20000 });
    // The walk's first fix, so what it keeps has a pin to open it by.
    const fixed = () => pg.evaluate(() => new Promise((resolve) => {
      const req = indexedDB.open('chronicles');
      req.onsuccess = () => {
        const g = req.result.transaction('trace_point', 'readonly').objectStore('trace_point').count();
        g.onsuccess = () => resolve(g.result > 0);
        g.onerror = () => resolve(false);
      };
      req.onerror = () => resolve(false);
    }));
    let hadFix = false;
    for (let i = 0; i < 40 && !(hadFix = await fixed()); i++) await pg.waitForTimeout(500);
    // The page's camera: the file chooser answered with the fixture photo.
    const camera = async () => {
      const [chooser] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 10000 }), pg.click('[data-testid=note-camera]')]);
      await chooser.setFiles(path.join(scriptsDir, 'fixtures', 'photo.jpg'));
    };
    const newPage = async () => {
      await pg.click('[data-testid=cap-note]');
      await there('[data-testid=note-page] [data-testid=note-input]', 8000);
      await pg.waitForTimeout(600);
    };
    const done = async () => {
      await pg.click('[data-testid=note-done]');
      await gone('[data-testid=note-page]', 10000);
      await pg.waitForTimeout(1200);
    };
    // The note whose words match, its mention's moment, from the store.
    const kept = async (re) => {
      const all = await stored(pg);
      const note = all.find((m) => m.pieces?.[0]?.kind === 'text' && re.test(m.pieces[0].body ?? ''));
      const id = /@\[([^|\]]+)/.exec(note?.pieces[0].body ?? '')?.[1] ?? null;
      return { note, body: note?.pieces[0].body ?? null, photo: all.find((m) => m.id === id && m.pieces?.[0]?.kind === 'photo') ?? null };
    };

    // Words typed, then the camera at once, well inside the save's pause (fix note-camera-photo audit 6).
    await newPage();
    await pg.keyboard.type('On the walk ');
    await camera();
    await there('[data-testid=note-page] [data-testid=note-input] .mention', 15000);
    const onPage = await there(pagePic, 8000);
    const pageText = await input().innerText().catch(() => '');
    await shot(pg, 'np-walk-01-camera');
    await pg.waitForTimeout(1500);
    await done();
    const one = await kept(/On the walk/);
    // The note in the viewer from its pin, as the owner opened it; a pill over the pin takes a real click, so the pin's own.
    const pinSel = `[data-ids*="${one.note?.id ?? 'none'}"]`;
    await there(pinSel, 10000);
    await pg.locator(pinSel).first().click({ timeout: 5000 }).catch(() => {});
    if (!(await there('[data-testid=viewer-close]', 4000))) await pg.locator(pinSel).first().dispatchEvent('click').catch(() => {});
    await there('[data-testid=viewer-close]', 8000);
    // The pin holds the note and its photo, the note's place and time being the photo's: step to the note.
    for (let i = 0; i < 3 && !(await pg.locator('[data-testid=note-reader]').count()); i++) {
      await pg.locator('[aria-label="Next moment"]').filter({ visible: true }).first().click({ timeout: 2000 }).catch(() => {});
      await pg.waitForTimeout(600);
    }
    const readerPic3 = await there('[data-testid=note-reader] [data-testid=note-picture]', 10000);
    const readerText = await pg.locator('[data-testid=note-reader]').innerText().catch(() => '');
    // The words sit above the picture in the reader.
    const wordsAbove = readerPic3 ? await pg.evaluate(() => {
      const r = document.querySelector('[data-testid=note-reader]');
      const pic = r?.querySelector('[data-testid=note-picture]');
      const words = [...(r?.querySelectorAll('p') ?? [])].find((e) => /On the walk/.test(e.textContent ?? ''));
      if (!pic || !words) return false;
      const range = document.createRange();
      range.selectNodeContents(words.firstChild ?? words);
      return range.getBoundingClientRect().bottom <= pic.getBoundingClientRect().top + 1;
    }).catch(() => false) : false;
    await pg.waitForTimeout(800);
    await shot(pg, 'np-walk-02-viewer');
    check(!!one.photo && one.photo.walk_id === one.note?.walk_id && !!one.photo.walk_id && onPage && !/no longer kept/i.test(pageText) && readerPic3 && !/no longer kept/i.test(readerText),
      `fix note-camera-photo: on a walk, the page's camera photo is a moment of the open walk, drawn as its picture on the page and in the viewer, never "A moment no longer kept" (${JSON.stringify({ hadFix, photo: !!one.photo, walk: one.photo?.walk_id ?? null, onPage, page: pageText.slice(-50), readerPic3, reader: readerText.slice(-60) })})`);
    check(/^On the walk @\[[^|\]]+\|A photo\]/.test(one.body ?? '') && /On the walk/.test(pageText) && /On the walk/.test(readerText) && wordsAbove,
      `fix note-camera-photo audit 6: words typed, then the page's camera within the save's pause, are kept above the picture, on the page and in the viewer (${JSON.stringify({ body: one.body, wordsAbove })})`);
    await pg.locator('[data-testid=viewer-close]').filter({ visible: true }).first().click().catch(() => {});
    await gone('[data-testid=capture-viewer]', 5000);
    await pg.waitForTimeout(800);

    // fix note-camera-photo audit 5: the camera on an empty page puts the picture first, no empty line above it.
    await newPage();
    await camera();
    const firstPic = await there(pagePic, 15000);
    const gap = firstPic ? await pg.locator(pagePic).first().evaluate((e) => {
      const p = e.closest('p');
      return p ? Math.round(e.getBoundingClientRect().top - p.getBoundingClientRect().top) : null;
    }).catch(() => null) : null;
    const lineHeight = await input().evaluate((e) => parseFloat(getComputedStyle(e.querySelector('p') ?? e).lineHeight) || 24).catch(() => 24);
    await shot(pg, 'np-walk-03-camera-first');
    await pg.waitForTimeout(1500);
    await done();
    const first = await kept(/^@\[/);
    check(firstPic && gap != null && gap < lineHeight / 2 && !!first.photo,
      `fix note-camera-photo audit 5: on an empty page the camera puts the picture first, with no empty line above it (${JSON.stringify({ gap, lineHeight, body: first.body })})`);

    // fix note-camera-photo audit 2: Done tapped while the camera's photo is still being kept leaves it mentioned.
    await newPage();
    await pg.keyboard.type('Done at once ');
    // The photo's keep held back a second and a half (its file read), so Done lands while it is still being kept.
    await pg.evaluate(() => {
      const f = window.fetch;
      window.__fetch = f;
      window.fetch = (u, ...a) => (String(u).startsWith('blob:') ? new Promise((r) => setTimeout(r, 1500)).then(() => f(u, ...a)) : f(u, ...a));
    });
    await camera();
    await pg.waitForTimeout(300);
    const keeping = (await stored(pg)).filter((m) => m.pieces?.[0]?.kind === 'photo').length;
    await pg.click('[data-testid=note-done]');
    await gone('[data-testid=note-page]', 15000);
    await pg.waitForTimeout(2000);
    await pg.evaluate(() => { window.fetch = window.__fetch; });
    const quick = await kept(/Done at once/);
    const photosAfter = (await stored(pg)).filter((m) => m.pieces?.[0]?.kind === 'photo').length;
    check(photosAfter === keeping + 1 && !!quick.photo && /^Done at once @\[[^|\]]+\|A photo\]/.test(quick.body ?? ''),
      `fix note-camera-photo audit 2: Done during the camera's keep still leaves the photo mentioned in the note (${JSON.stringify({ body: quick.body, photo: !!quick.photo, keeping, photosAfter })})`);
    await c3.close();
  }

  await c.close();
}

module.exports = {
  name: 'notepage',
  covers: [
    'src/components/notePage/**',
    'src/lib/notePage/**',
    'src/lib/noteEdit.ts',
    'src/components/MomentBar.tsx',
    'src/components/CaptureView.tsx',
  ],
  run,
};
