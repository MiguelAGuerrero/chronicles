import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blockRows, cellSize, columnsFor, dayLine, dayLineBudget, dayRows, galleryBlocks, galleryDays, galleryTiles, lengthLabel, lineWidth, rowAt, tileLabel, type Tile } from '../../gallery/layout';
import { at, mo, NOW, walk } from './fixtures';

// Media gallery (specs/media-gallery): the grid's tiles, days, blocks and rows, worked out from the moments.

const keys = (ts: Tile[]) => ts.map((t) => t.key);

test('MG3: one tile per photo, video and memo piece, newest first, no notes, no open walk', () => {
  const ms = [
    mo('a', [['photo', at(2026, 11, 10, 9)], ['photo', at(2026, 11, 10, 9, 1)], ['photo', at(2026, 11, 10, 9, 2)]]),
    mo('n', [['text', at(2026, 11, 10, 10)]]),
    mo('v', [['voice', at(2026, 11, 10, 11)], ['text', at(2026, 11, 10, 11, 1)]]),
    mo('o', [['photo', at(2026, 11, 11, 8)]], 'open'),
    mo('g', [['video', at(2026, 11, 9, 8)]], 'gone'),
    mo('w', [['video', at(2026, 11, 9, 9)]], 'w1'),
  ];
  const walks = [walk('open', at(2026, 11, 11, 7), { open: true, ended_at: null }), walk('w1', at(2026, 11, 9, 8))];
  const tiles = galleryTiles(ms, walks, 'all', 'newest');
  assert.deepEqual(keys(tiles), ['v', 'a.2', 'a.1', 'a', 'w'], 'three tiles for a moment of three photos; no note, no open or unknown walk');
  assert.equal(tiles[1].face.piece_id, 'a.2', 'a tile faces its own piece');
  // Ties by id.
  const tie = galleryTiles([mo('b', [['photo', 5]]), mo('a', [['photo', 5]])], [], 'all', 'newest');
  assert.deepEqual(keys(tie), ['b', 'a']);
});

test('MG4: a memo or video tile carries its length as m:ss, and nothing else in words', () => {
  const [v, p] = galleryTiles([mo('v', [['voice', 2, '42000']]), mo('p', [['photo', 1]])], [], 'all', 'newest');
  assert.equal(v.lengthMs, 42000);
  assert.equal(p.lengthMs, null);
  assert.equal(lengthLabel(42000), '0:42');
  assert.equal(lengthLabel(725_000), '12:05');
  assert.equal(lengthLabel(3_729_000), '1:02:09');
  const bad = galleryTiles([mo('x', [['voice', 1, 'not a length']])], [], 'all', 'newest');
  assert.equal(bad[0].lengthMs, null, 'an unreadable length shows none');
});

test('MG5: three across on a phone, more as it widens, a tile about the same size', () => {
  assert.equal(columnsFor(390, 0), 3);
  assert.equal(columnsFor(320, 0), 3);
  assert.equal(columnsFor(430, 0), 3);
  assert.ok(columnsFor(640, 0) >= 5, 'a tablet column shows more across');
  const phone = cellSize(390, columnsFor(390, 0));
  const wide = cellSize(1024, columnsFor(1024, 0));
  assert.ok(Math.abs(wide - phone) / phone < 0.2, `about the same size (${phone} vs ${wide})`);
  assert.equal(cellSize(390, 3), (390 - 2) / 3, 'hairline gaps of 1 pt');
});

test('MG6: a header per day, with the year off this year, and the place line from what is under it', () => {
  const walks = new Map([
    ['am', walk('am', at(2026, 11, 10, 8), { area: 'Alfama' })],
    ['pm', walk('pm', at(2026, 11, 10, 19), { area: 'Baixa' })],
    ['mum', walk('mum', at(2026, 11, 8, 15), { title: "Mum's last afternoon", area: 'Graça' })],
    ['x', walk('x', at(2026, 11, 7, 9))],
  ]);
  const ms = [
    mo('a', [['photo', at(2026, 11, 10, 9)]], 'am'),
    mo('b', [['photo', at(2026, 11, 10, 20)]], 'pm'),
    mo('c', [['photo', at(2026, 11, 8, 16)]], 'mum'),
    mo('d', [['photo', at(2026, 11, 7, 10)]], 'x'),
    mo('e', [['photo', at(2026, 11, 6, 10)]]),
    mo('f', [['photo', at(2025, 3, 4, 10)]]),
  ];
  const days = galleryDays(galleryTiles(ms, [...walks.values()], 'all', 'newest'), walks, { e: 'Hope Street' }, NOW);
  assert.equal(days[0].title, 'Yesterday');
  assert.equal(days[0].line, 'An evening walk in Baixa and a morning walk in Alfama', 'in the order its tiles appear, newest first');
  assert.equal(days[1].line, "Mum's last afternoon", "a walk's own title, as typed");
  assert.equal(days[2].line, 'A morning walk', 'no area: never a guessed place');
  assert.equal(days[3].line, 'Not on a walk, on Hope Street');
  assert.equal(days[4].line, 'Not on a walk', 'no street known');
  assert.match(days[4].title, /2025$/, 'the year when it is not this year');
  assert.doesNotMatch(days[2].title, /2026/);
  // More than three walks: the two first named, the rest in words; loose moments too.
  const many = new Map([0, 1, 2, 3].map((i) => [`w${i}`, walk(`w${i}`, at(2026, 11, 4, 6 + i * 4), { area: `A${'BCDE'[i]}` })]));
  const tiles = galleryTiles([0, 1, 2, 3].map((i) => mo(`m${i}`, [['photo', at(2026, 11, 4, 7 + i * 4)]], `w${i}`)).concat([mo('l', [['photo', at(2026, 11, 4, 23)]])]), [...many.values()], 'all', 'newest');
  assert.equal(galleryDays(tiles, many, { l: 'Elm Street' }, NOW)[0].line, 'An evening walk in AE, an afternoon walk in AD and two other walks, and outside a walk on Elm Street');
  // Under a filter the line names only what is shown.
  const only = galleryDays(galleryTiles([mo('p', [['photo', at(2026, 11, 3, 9)]], 'am'), mo('q', [['voice', at(2026, 11, 3, 20)]], 'pm')], [walk('am', at(2026, 11, 3, 8), { area: 'Alfama' }), walk('pm', at(2026, 11, 3, 19), { area: 'Baixa' })], 'voice', 'newest'), new Map([['am', walk('am', at(2026, 11, 3, 8), { area: 'Alfama' })], ['pm', walk('pm', at(2026, 11, 3, 19), { area: 'Baixa' })]]), {}, NOW);
  assert.equal(only[0].line, 'An evening walk in Baixa');
});

test('MG7: nothing counts: no digit leaves the headers, block lines or tile labels but dates, times and lengths', () => {
  const walks = [walk('w', at(2026, 11, 10, 8), { area: 'Alfama' })];
  const byId = new Map(walks.map((w) => [w.id, w]));
  const ms = Array.from({ length: 40 }, (_, i) => mo(`m${i}`, [['photo', at(2026, 11, 10, 9, i)]], i % 2 ? 'w' : null));
  const tiles = galleryTiles(ms, walks, 'all', 'newest');
  const days = galleryDays(tiles, byId, {}, NOW);
  const blocks = [...galleryBlocks(tiles, byId, {}, 'month', NOW), ...galleryBlocks(tiles, byId, {}, 'year', NOW)];
  for (const d of days) assert.doesNotMatch(d.line, /\d/, d.line);
  for (const b of blocks) {
    assert.doesNotMatch(b.line ?? '', /\d/, b.line ?? '');
    assert.doesNotMatch(b.coverPlace, /\d/);
  }
  for (const t of tiles) assert.doesNotMatch(tileLabel(t, 'TIME', byId, {}), /\d/);
  assert.doesNotMatch(blocks.find((b) => b.key === '2026-11')!.title, /\d/, 'a month this year is its name alone');
});

test('MG9: a kind shows only its tiles and the days that have them', () => {
  const ms = [mo('p', [['photo', at(2026, 11, 10)]]), mo('v', [['video', at(2026, 11, 9)]]), mo('s', [['photo', at(2026, 11, 8)], ['voice', at(2026, 11, 8, 13)]])];
  assert.deepEqual(keys(galleryTiles(ms, [], 'video', 'newest')), ['v']);
  assert.deepEqual(keys(galleryTiles(ms, [], 'voice', 'newest')), ['s.1']);
  assert.deepEqual(keys(galleryTiles(ms, [], 'photo', 'newest')), ['p', 's']);
  const days = galleryDays(galleryTiles(ms, [], 'video', 'newest'), new Map(), {}, NOW);
  assert.deepEqual(days.map((d) => d.key), ['2026-11-09']);
});

test("MG12: every row's offset is known; 5,000 pieces in one pass", () => {
  const ms = Array.from({ length: 5000 }, (_, i) => mo(`m${i}`, [['photo', at(2026, 1, 1) + i * 3_600_000]]));
  const began = performance.now();
  const days = galleryDays(galleryTiles(ms, [], 'all', 'newest'), new Map(), {}, NOW);
  const { rows } = dayRows(days, 390, 0);
  const took = performance.now() - began;
  assert.ok(took < 2000, `worked out in ${Math.round(took)} ms`);
  for (let i = 1; i < rows.length; i++) assert.equal(rows[i].offset, rows[i - 1].offset + rows[i - 1].height);
  for (const i of [0, 7, 1234, rows.length - 1]) assert.equal(rowAt(rows, rows[i].offset + 1), i);
  const blocks = blockRows(galleryBlocks(galleryTiles(ms, [], 'all', 'newest'), new Map(), {}, 'month', NOW), 390);
  for (let i = 1; i < blocks.length; i++) assert.equal(blocks[i].offset, blocks[i - 1].offset + blocks[i - 1].height);
});

test("MG15: a tile is spoken by its own walk or street, never the day's line", () => {
  const walks = new Map([['am', walk('am', at(2026, 11, 10, 8), { area: 'Alfama' })], ['pm', walk('pm', at(2026, 11, 10, 19), { title: 'Fado night' })]]);
  const tiles = galleryTiles([mo('a', [['photo', at(2026, 11, 10, 9)]], 'am'), mo('b', [['voice', at(2026, 11, 10, 20)]], 'pm'), mo('c', [['video', at(2026, 11, 10, 22)]]), mo('d', [['photo', at(2026, 11, 10, 23)]])], [...walks.values()], 'all', 'newest');
  const said = (k: string) => tileLabel(tiles.find((t) => t.key === k)!, '9:41 AM', walks, { c: 'Hope Street', d: null });
  assert.equal(said('a'), 'Photo, 9:41 AM, a morning walk in Alfama');
  assert.equal(said('b'), 'Voice memo, 9:41 AM, Fado night');
  assert.equal(said('c'), 'Video, 9:41 AM, on Hope Street');
  assert.equal(said('d'), 'Photo, 9:41 AM, not on a walk');
});

test('MG18: Oldest First reverses days, blocks and tiles', () => {
  const ms = [mo('a', [['photo', at(2026, 10, 1)]]), mo('b', [['photo', at(2026, 11, 1)], ['photo', at(2026, 11, 1, 13)]]), mo('c', [['photo', at(2026, 11, 2)]])];
  const old = galleryTiles(ms, [], 'all', 'oldest');
  assert.deepEqual(keys(old), ['a', 'b', 'b.1', 'c']);
  assert.deepEqual(keys(galleryTiles(ms, [], 'all', 'newest')), ['c', 'b.1', 'b', 'a']);
  assert.deepEqual(galleryDays(old, new Map(), {}, NOW).map((d) => d.key), ['2026-10-01', '2026-11-01', '2026-11-02']);
  assert.deepEqual(galleryBlocks(old, new Map(), {}, 'month', NOW).map((b) => b.key), ['2026-10', '2026-11']);
});

test('MG19: months and years with their cover and place in words', () => {
  const walks = new Map([
    ['w1', walk('w1', at(2026, 11, 2, 8), { area: 'Alfama' })],
    ['w2', walk('w2', at(2026, 11, 3, 8), { area: 'Alfama' })],
    ['w3', walk('w3', at(2026, 11, 4, 8), { title: 'Fado night' })],
    ['w4', walk('w4', at(2026, 11, 5, 8))],
    ['w5', walk('w5', at(2026, 11, 6, 8), { area: 'Graça' })],
    ['w6', walk('w6', at(2026, 11, 7, 8), { area: 'Baixa' })],
  ]);
  const ms = [
    mo('memo', [['voice', at(2026, 11, 8, 9)]]),
    mo('p6', [['photo', at(2026, 11, 7, 9)]], 'w6'),
    mo('p5', [['photo', at(2026, 11, 6, 9)]], 'w5'),
    mo('p4', [['photo', at(2026, 11, 5, 9)]], 'w4'),
    mo('p3', [['photo', at(2026, 11, 4, 9)]], 'w3'),
    mo('p2', [['photo', at(2026, 11, 3, 9)]], 'w2'),
    mo('p1', [['photo', at(2026, 11, 2, 9)]], 'w1'),
    mo('old', [['video', at(2025, 6, 2, 9)]]),
  ];
  const tiles = galleryTiles(ms, [...walks.values()], 'all', 'newest');
  const [nov, june] = galleryBlocks(tiles, walks, { memo: 'Hope Street' }, 'month', NOW);
  assert.equal(nov.title, 'November');
  assert.equal(june.title, 'June 2025');
  assert.equal(nov.cover.key, 'p6', "the month's first photo in the Sort's order, never a memo's glyph over a photo");
  assert.equal(nov.line, 'Baixa, Hope Street, a morning walk and other places', "the cover's place first, then in order, never repeated, the untitled walk with no area in its turn (tend gallery T87) and one of the three names (tend gallery T88), the rest in words");
  assert.equal(nov.coverPlace, 'a morning walk in Baixa');
  assert.equal(nov.firstDay, '2026-11-08');
  assert.equal(june.cover.key, 'old', 'with no photo, its first piece');
  assert.equal(june.line, 'Not on a walk');
  const oldestFirst = galleryBlocks(galleryTiles(ms, [...walks.values()], 'all', 'oldest'), walks, {}, 'month', NOW);
  assert.equal(oldestFirst[1].cover.key, 'p1', "under Oldest First the cover follows the Sort");
  const filtered = galleryBlocks(galleryTiles(ms, [...walks.values()], 'voice', 'newest'), walks, { memo: 'Hope Street' }, 'month', NOW);
  assert.equal(filtered[0].cover.key, 'memo', 'the cover is of the shown kinds');
  const years = galleryBlocks(tiles, walks, {}, 'year', NOW);
  assert.deepEqual(years.map((y) => [y.title, y.firstMonth]), [['2026', '2026-11'], ['2025', '2025-06']]);
  // Three names exactly: no "another place"; four: the fourth in words.
  const three = galleryBlocks(galleryTiles(ms.slice(1, 4), [...walks.values()], 'all', 'newest'), walks, {}, 'month', NOW);
  assert.equal(three[0].line, 'Baixa, Graça and a morning walk', 'the untitled walk with no area is said too (tend gallery T87)');
});

test('MG19: a month with moments outside a walk and no street says so', () => {
  const walks = new Map([['w', walk('w', at(2026, 11, 2, 8), { area: 'Alfama' })]]);
  const tiles = galleryTiles([mo('a', [['photo', at(2026, 11, 2, 9)]], 'w'), mo('l', [['photo', at(2026, 11, 3, 9)]])], [...walks.values()], 'all', 'newest');
  assert.equal(galleryBlocks(tiles, walks, {}, 'month', NOW)[0].line, 'Alfama, and outside a walk');
  assert.equal(galleryBlocks(tiles, walks, { l: 'Hope Street' }, 'month', NOW)[0].line, 'Hope Street and Alfama', 'a street read names it instead');
});

test('tend gallery T74: a month or a year with nothing named has the cover\'s place for its line, never blank', () => {
  // Untitled walks with no area read: only their time of day to name (MG6's "A morning walk").
  const walks = new Map([
    ['wa', walk('wa', at(2026, 11, 2, 8))],
    ['wb', walk('wb', at(2026, 11, 3, 19))],
  ]);
  const onWalks = galleryTiles([mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa'), mo('b', [['photo', at(2026, 11, 3, 20)]], 'wb')], [...walks.values()], 'all', 'newest');
  const [m] = galleryBlocks(onWalks, walks, {}, 'month', NOW);
  assert.equal(m.cover.key, 'b');
  assert.equal(m.line, 'An evening walk and another walk', "the cover's own walk, by MG6's rule, then the other untitled walk in words (tend gallery T87)");
  assert.equal(m.coverPlace, 'an evening walk', 'what a screen reader says is the same place');
  assert.equal(galleryBlocks(onWalks, walks, {}, 'year', NOW)[0].line, 'An evening walk and another walk', 'a year, the same');
  assert.equal(galleryBlocks(onWalks.slice().reverse(), walks, {}, 'month', NOW)[0].line, 'A morning walk and another walk', "under Oldest First the cover follows the Sort, and so does the line");
  // Some pieces outside a walk with no street read: said, as they are beside a named place.
  const withLoose = galleryTiles([mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa'), mo('l', [['photo', at(2026, 11, 1, 9)]])], [walks.get('wa') as never], 'all', 'newest');
  assert.equal(galleryBlocks(withLoose, walks, {}, 'month', NOW)[0].line, 'A morning walk, and outside a walk');
  // The cover itself outside a walk with no street: the walk is still named, then the clause.
  const looseCover = galleryTiles([mo('l', [['photo', at(2026, 11, 4, 9)]]), mo('a', [['video', at(2026, 11, 2, 15)]], 'wa')], [walks.get('wa') as never], 'all', 'newest');
  assert.equal(looseCover[0].key, 'l');
  assert.equal(galleryBlocks(looseCover, walks, {}, 'month', NOW)[0].line, 'A morning walk, and outside a walk');
  // A street read for the loose piece names it, and the walk (untitled, no area) stays beside it (tend gallery T87:
  // this pinned the owner's earlier answer, the walk left out; the owner's answer to T87 changed it).
  assert.equal(galleryBlocks(looseCover, walks, { l: 'Hope Street' }, 'month', NOW)[0].line, 'Hope Street and a morning walk');
  // Never blank, and no digit (MG7), whichever the cover.
  for (const unit of ['month', 'year'] as const) for (const ts of [onWalks, withLoose, looseCover]) for (const b of galleryBlocks(ts, walks, {}, unit, NOW)) {
    assert.ok(b.line.trim().length > 0, `${unit} ${b.title}`);
    assert.doesNotMatch(b.line, /\d/);
  }
});

test('tend gallery audit 4: with nothing named the cover\'s own walk is the one named, not the first tile\'s (T74)', () => {
  const walks = new Map([
    ['wm', walk('wm', at(2026, 11, 2, 8))],
    ['we', walk('we', at(2026, 11, 3, 19))],
  ]);
  // Newest first: a video of the evening walk is the first tile, the photo of the morning walk is the cover.
  const tiles = galleryTiles([mo('v', [['video', at(2026, 11, 3, 20)]], 'we'), mo('p', [['photo', at(2026, 11, 2, 9)]], 'wm')], [...walks.values()], 'all', 'newest');
  assert.equal(tiles[0].key, 'v');
  const [m] = galleryBlocks(tiles, walks, {}, 'month', NOW);
  assert.equal(m.cover.key, 'p', 'the cover is the first photo, not the first tile');
  assert.equal(m.line, 'A morning walk and another walk', "the cover's own walk first, then the other");
  assert.equal(m.coverPlace, 'a morning walk', 'the spoken place is the same walk');
});

test('tend gallery T74: a walk\'s own title stands beside areas and streets in a month\'s line, as typed', () => {
  const walks = new Map([
    ['wa', walk('wa', at(2026, 11, 2, 8), { area: 'Alfama' })],
    ['wr', walk('wr', at(2026, 11, 3, 19), { title: 'An evening along the river' })],
  ]);
  const tiles = galleryTiles([mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa'), mo('r', [['photo', at(2026, 11, 3, 20)]], 'wr'), mo('s', [['photo', at(2026, 11, 1, 9)]])], [...walks.values()], 'all', 'newest');
  assert.equal(galleryBlocks(tiles, walks, { s: 'Hope Street' }, 'month', NOW)[0].line, 'An evening along the river, Alfama and Hope Street', 'no set-apart treatment: the title is the walker\'s own word for the walk');
});

test('tend gallery T87: an untitled walk with no area keeps its place beside a street, and more of them are said in words', () => {
  const walks = new Map([
    ['wa', walk('wa', at(2026, 11, 2, 8))],
    ['wb', walk('wb', at(2026, 11, 3, 19))],
    ['wc', walk('wc', at(2026, 11, 4, 14))],
    ['wl', walk('wl', at(2026, 11, 5, 9), { area: 'Alfama' })],
  ]);
  const w = (...ids: string[]) => ids.map((i) => walks.get(i) as never);
  const line = (ts: ReturnType<typeof galleryTiles>, streets: Record<string, string | null> = {}, unit: 'month' | 'year' = 'month') => galleryBlocks(ts, walks, streets, unit, NOW)[0].line;
  // The cover is the untitled walk's photo, a video outside a walk has a street: the walk first, the street beside it.
  const walkCover = galleryTiles([mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa'), mo('l', [['video', at(2026, 11, 3, 9)]])], w('wa'), 'all', 'newest');
  assert.equal(walkCover[0].key, 'l');
  assert.equal(line(walkCover, { l: 'Hope Street' }), 'A morning walk and Hope Street', "the cover's own walk, then the street");
  assert.equal(line(walkCover, { l: 'Hope Street' }, 'year'), 'A morning walk and Hope Street', 'a year, the same');
  // The cover is the street's own piece (a photo outside a walk): the street first, the walk beside it.
  const streetCover = galleryTiles([mo('a', [['video', at(2026, 11, 2, 9)]], 'wa'), mo('l', [['photo', at(2026, 11, 3, 9)]])], w('wa'), 'all', 'newest');
  assert.equal(streetCover[0].key, 'l');
  assert.equal(line(streetCover, { l: 'Hope Street' }), 'Hope Street and a morning walk');
  // The line only gains words as a street is read: what it said unread it still says read, and the walk never leaves it.
  assert.equal(line(streetCover), 'A morning walk, and outside a walk');
  assert.match(line(streetCover, { l: 'Hope Street' }), /a morning walk/i);
  // A second untitled walk with no area is "another walk", a third and fourth "two other walks"; the street between.
  const two = galleryTiles([mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa'), mo('b', [['video', at(2026, 11, 3, 20)]], 'wb'), mo('l', [['video', at(2026, 11, 1, 9)]])], w('wa', 'wb'), 'all', 'newest');
  assert.equal(line(two, { l: 'Hope Street' }), 'A morning walk, Hope Street and another walk', "the first untitled walk by its words, the street in its turn, the rest in words last, as a day's line says them (tend gallery T88)");
  const three = galleryTiles([mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa'), mo('b', [['video', at(2026, 11, 3, 20)]], 'wb'), mo('c', [['video', at(2026, 11, 4, 15)]], 'wc')], w('wa', 'wb', 'wc'), 'all', 'newest');
  assert.equal(line(three), 'A morning walk and two other walks');
  assert.equal(line(three, {}, 'year'), 'A morning walk and two other walks', 'a year, the same');
  // Beside a place that is named (an area), the walk is there too; with pieces outside a walk the clause ends the line.
  const withArea = galleryTiles([mo('l', [['photo', at(2026, 11, 5, 10)]], 'wl'), mo('a', [['video', at(2026, 11, 2, 9)]], 'wa'), mo('n', [['video', at(2026, 11, 1, 9)]])], w('wl', 'wa'), 'all', 'newest');
  assert.equal(line(withArea), 'Alfama and a morning walk, and outside a walk');
  assert.equal(line(withArea, { n: 'Hope Street' }), 'Alfama, a morning walk and Hope Street', 'the walk and the street each in their turn');
  // One untitled walk and nothing else: unchanged. Only pieces outside a walk: unchanged.
  const one = galleryTiles([mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa')], w('wa'), 'all', 'newest');
  assert.equal(line(one), 'A morning walk');
  assert.equal(line(galleryTiles([mo('n', [['photo', at(2026, 11, 2, 9)]])], [], 'all', 'newest')), 'Not on a walk');
  // Never blank, never a digit (MG7), for any mix of streets read or not.
  for (const ts of [walkCover, streetCover, two, three, withArea, one]) for (const st of [{}, { l: 'Hope Street', n: 'Hope Street' }] as Record<string, string | null>[]) {
    const l = line(ts, st);
    assert.ok(l.trim().length > 0);
    assert.doesNotMatch(l, /\d/);
  }
  // Past three names the rest are "other places", and the untitled walk is still said, in its turn.
  const many = new Map(['A', 'B', 'C', 'D'].map((a, i) => [a, walk(a, at(2026, 11, 2 + i, 8), { area: a })]));
  many.set('u', walk('u', at(2026, 11, 8, 8)));
  const manyTiles = galleryTiles([...['A', 'B', 'C', 'D', 'u'].map((a, i) => mo(a, [['photo', at(2026, 11, 2 + i, 9)]], a))], [...many.values()], 'all', 'newest');
  assert.equal(galleryBlocks(manyTiles, many, {}, 'month', NOW)[0].line, 'A morning walk, D, C and other places', 'the cover is the untitled walk: first, then two places in order (it is one of the three names, tend gallery T88), the rest in words');
});

test('tend gallery audit 5: an untitled walk first seen after four places stands before "another place" and "other places" (T87)', () => {
  const areas = ['A', 'B', 'C', 'D'];
  const walks = new Map(areas.map((a, i) => [a, walk(a, at(2026, 11, 10 + i, 8), { area: a })]));
  walks.set('u', walk('u', at(2026, 11, 2, 8)));
  const ms = [...areas.map((a, i) => mo(a, [['photo', at(2026, 11, 10 + i, 9)]], a)), mo('u', [['photo', at(2026, 11, 2, 9)]], 'u')];
  const line = (ids: string[]) => galleryBlocks(galleryTiles(ms.filter((m) => ids.includes(m.id)), [...walks.values()], 'all', 'newest'), walks, {}, 'month', NOW)[0].line;
  assert.equal(line(['A', 'B', 'C', 'D', 'u']), 'D, C, a morning walk and other places', 'four places, the untitled walk after them: the walk stands before "other places", never after it, and is one of the three names (tend gallery T88)');
  walks.set('E', walk('E', at(2026, 11, 14, 8), { area: 'E' }));
  ms.push(mo('E', [['photo', at(2026, 11, 14, 9)]], 'E'));
  assert.equal(line(['A', 'B', 'C', 'D', 'E', 'u']), 'E, D, a morning walk and other places', 'five places: the same, before "other places"');
});

test('tend gallery T88: a month says the rest of its untitled walks last, and the first untitled walk is one of its three names', () => {
  const walks = new Map([
    ['wa', walk('wa', at(2026, 11, 2, 8))],
    ['wb', walk('wb', at(2026, 11, 3, 20))],
    ['wc', walk('wc', at(2026, 11, 1, 7))],
    ['wl', walk('wl', at(2026, 11, 1, 9), { area: 'Mill Lane' })],
  ]);
  const w = (...ids: string[]) => ids.map((i) => walks.get(i) as never);
  const line = (ts: ReturnType<typeof galleryTiles>, streets: Record<string, string | null> = {}, unit: 'month' | 'year' = 'month') => galleryBlocks(ts, walks, streets, unit, NOW)[0].line;
  // Two untitled walks and an area: the place is named before "another walk", which ends the line (as a day's line does).
  const twoAndArea = galleryTiles([mo('b', [['photo', at(2026, 11, 3, 21)]], 'wb'), mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa'), mo('l', [['photo', at(2026, 11, 1, 10)]], 'wl')], w('wa', 'wb', 'wl'), 'all', 'newest');
  assert.equal(line(twoAndArea), 'An evening walk, Mill Lane and another walk', 'the rest of the walks in words, last');
  assert.equal(line(twoAndArea, {}, 'year'), 'An evening walk, Mill Lane and another walk', 'a year, the same');
  // Three untitled walks: "two other walks", last; with a piece outside a walk, the clause still ends the line.
  const threeAndArea = galleryTiles([mo('b', [['photo', at(2026, 11, 3, 21)]], 'wb'), mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa'), mo('l', [['photo', at(2026, 11, 1, 10)]], 'wl'), mo('c', [['photo', at(2026, 11, 1, 8)]], 'wc'), mo('n', [['photo', at(2026, 11, 1, 6)]])], w('wa', 'wb', 'wc', 'wl'), 'all', 'newest');
  assert.equal(line(threeAndArea), 'An evening walk, Mill Lane and two other walks, and outside a walk');
  // Untitled walks and nothing else named: unchanged.
  const onlyWalks = galleryTiles([mo('b', [['photo', at(2026, 11, 3, 21)]], 'wb'), mo('a', [['photo', at(2026, 11, 2, 9)]], 'wa')], w('wa', 'wb'), 'all', 'newest');
  assert.equal(line(onlyWalks), 'An evening walk and another walk');
  // The first untitled walk counts among the three names: two places beside it, the rest "another place" or "other
  // places", and the walk never leaves the line, wherever it was first seen.
  const areas = ['A', 'B', 'C', 'D'];
  const many = new Map(areas.map((a, i) => [a, walk(a, at(2026, 11, 10 + i, 8), { area: a })]));
  many.set('u', walk('u', at(2026, 11, 2, 8)));
  many.set('v', walk('v', at(2026, 11, 3, 8)));
  const ms = [...areas.map((a, i) => mo(a, [['photo', at(2026, 11, 10 + i, 9)]], a)), mo('u', [['photo', at(2026, 11, 2, 9)]], 'u'), mo('v', [['photo', at(2026, 11, 3, 9)]], 'v')];
  const manyLine = (ids: string[]) => galleryBlocks(galleryTiles(ms.filter((m) => ids.includes(m.id)), [...many.values()], 'all', 'newest'), many, {}, 'month', NOW)[0].line;
  assert.equal(manyLine(['C', 'D', 'u']), 'D, C and a morning walk', 'three names in all: nothing in words');
  assert.equal(manyLine(['B', 'C', 'D', 'u']), 'D, C, a morning walk and another place', 'a place first seen after the walk gives way first');
  assert.equal(manyLine(['A', 'B', 'C', 'D', 'u']), 'D, C, a morning walk and other places');
  assert.equal(manyLine(['A', 'B', 'C', 'D', 'u', 'v']), 'D, C, a morning walk, another walk and other places', 'the walks before the places in words');
  // Never more than three names: every line, split at its list, holds at most three parts that are not the rest in words.
  for (const ids of [['C', 'D', 'u'], ['B', 'C', 'D', 'u'], ['A', 'B', 'C', 'D', 'u'], ['A', 'B', 'C', 'D', 'u', 'v'], ['A', 'B', 'C', 'D']]) {
    const parts = manyLine(ids).replace(/, and outside a walk$/, '').split(/, | and /);
    assert.ok(parts.filter((p) => !/^(another|other|\w+ other) (walk|walks|place|places)$/.test(p)).length <= 3, `${ids.join('')}: ${manyLine(ids)}`);
  }
});

test('MG19: exactly one more place than three is "another place"', () => {
  const walks = new Map(['A', 'B', 'C', 'D'].map((a, i) => [a, walk(a, at(2026, 11, 2 + i, 8), { area: a })]));
  const tiles = galleryTiles(['A', 'B', 'C', 'D'].map((a, i) => mo(a, [['photo', at(2026, 11, 2 + i, 9)]], a)), [...walks.values()], 'all', 'newest');
  assert.equal(galleryBlocks(tiles, walks, {}, 'month', NOW)[0].line, 'D, C, B and another place');
});

test('fix gallery-header: a day header holds its title and two lines of place, at any text size', async () => {
  const { HEADER_TYPE, headerHeight, BLOCK_TYPE, blockTextHeight } = await import('../../gallery/layout');
  const need = (s: number) => HEADER_TYPE.padTop + HEADER_TYPE.padBottom + (HEADER_TYPE.titleLine + HEADER_TYPE.lines * HEADER_TYPE.lineLine) * s;
  for (const s of [1, 1.3, 2]) assert.ok(headerHeight(s) >= need(s), `${s}: ${headerHeight(s)} holds ${need(s)}`);
  assert.ok(HEADER_TYPE.titleLine >= HEADER_TYPE.titleSize * 1.2 && HEADER_TYPE.lineLine >= HEADER_TYPE.lineSize * 1.2, 'line heights hold their glyphs');
  for (const s of [1, 2]) assert.ok(blockTextHeight(s) >= BLOCK_TYPE.padTop + BLOCK_TYPE.padBottom + (BLOCK_TYPE.titleLine + BLOCK_TYPE.lineLine) * s);
  const days = galleryDays(galleryTiles([mo('a', [['photo', at(2026, 11, 10, 9)]])], [], 'all', 'newest'), new Map(), {}, NOW);
  assert.equal(dayRows(days, 390, 0, 1.5).rows[0].height, headerHeight(1.5), "the row is the header's own height");
  assert.equal(blockRows(galleryBlocks(galleryTiles([mo('a', [['photo', at(2026, 11, 10, 9)]])], [], 'all', 'newest'), new Map(), {}, 'month', NOW), 390, 2)[0].height, blockTextHeight(2) + 260 + 12);
});

test('fix gallery-header audit 2: a text-size change keeps the day at the top', async () => {
  const { anchorAfter } = await import('../../gallery/view');
  const days = galleryDays(galleryTiles(Array.from({ length: 90 }, (_, i) => mo(`m${i}`, [['photo', at(2026, 9, 1 + Math.floor(i / 3), 9, i)]])), [], 'all', 'newest'), new Map(), {}, NOW);
  const small = dayRows(days, 390, 0, 1).rows;
  const large = dayRows(days, 390, 0, 1.353).rows;
  const day = small.filter((r) => r.kind === 'header')[20];
  const to = anchorAfter(small, day.offset + 30, large);
  assert.equal(to, large.find((r) => r.kind === 'header' && r.day.key === (day.kind === 'header' ? day.day.key : ''))!.offset);
  assert.notEqual(to, day.offset, 'the offset moves with the taller rows above');
});

test('fix gallery-header audit 5: BLOCK_TYPE line heights hold their glyphs', async () => {
  const { BLOCK_TYPE } = await import('../../gallery/layout');
  assert.ok(BLOCK_TYPE.titleLine >= BLOCK_TYPE.titleSize * 1.2 && BLOCK_TYPE.lineLine >= BLOCK_TYPE.lineSize * 1.2);
});

test('fix gallery-header audit 8: a text-size change in Months keeps the block at the top', async () => {
  const { anchorAfter } = await import('../../gallery/view');
  const blocks = galleryBlocks(galleryTiles(Array.from({ length: 12 }, (_, i) => mo(`m${i}`, [['photo', at(2026, 1 + i, 3)]])), [], 'all', 'newest'), new Map(), {}, 'month', NOW);
  const before = blockRows(blocks, 390, 1);
  const after = blockRows(blocks, 390, 1.353);
  assert.equal(anchorAfter(before, before[4].offset + 10, after), after[4].offset);
  assert.notEqual(after[4].offset, before[4].offset);
});

test('fix gallery-header audit 9: a fontScale change asks for the anchored offset', async () => {
  const { rescaleScroll } = await import('../../gallery/view');
  const days = galleryDays(galleryTiles(Array.from({ length: 60 }, (_, i) => mo(`m${i}`, [['photo', at(2026, 9, 1 + Math.floor(i / 3), 9, i)]])), [], 'all', 'newest'), new Map(), {}, NOW);
  const small = dayRows(days, 390, 0, 1).rows;
  const large = dayRows(days, 390, 0, 2).rows;
  const top = small.filter((r) => r.kind === 'header')[10];
  assert.equal(rescaleScroll(null, 0, small, 1), null, 'first mount: nothing to keep');
  assert.equal(rescaleScroll({ rows: small, scale: 1 }, top.offset, large, 1), null, 'same scale: the size and sort changes do their own');
  const to = rescaleScroll({ rows: small, scale: 1 }, top.offset, large, 2);
  assert.equal(to, large.find((r) => r.kind === 'header' && top.kind === 'header' && r.day.key === top.day.key)!.offset);
});

// tend gallery T73: a day's line at a narrow width keeps ", and outside a walk"; a walk's title gives way, never the clause.
const RIVER = 'An evening along the river past the North Hall Street market and the old docks';
const CLAUSE = ', and outside a walk';
const lineOf = (titles: string[], loose: boolean, streets: Record<string, string> = {}, budget?: number): string => {
  const ws = titles.map((title, i) => walk(`w${i}`, at(2026, 11, 9, 8 + i * 4), { title }));
  const byId = new Map(ws.map((w) => [w.id, w]));
  const ms = [...ws.map((w, i) => mo(`m${i}`, [['photo', at(2026, 11, 9, 9 + i * 4)]], w.id)), ...(loose ? [mo('l1', [['video', at(2026, 11, 9, 23)]]), mo('l2', [['video', at(2026, 11, 9, 23, 5)]])] : [])];
  return dayLine(galleryTiles(ms, ws, 'all', 'oldest'), byId, streets, budget);
};

test('tend gallery T73: a long walk title is shortened to a whole-word prefix, so ", and outside a walk" is kept at 320', () => {
  const budget = dayLineBudget(320, 1);
  const line = lineOf([RIVER], true, {}, budget);
  assert.equal(line, `An evening along the river past the North Hall Street…${CLAUSE}`);
  assert.ok(line.length <= budget, `${line.length} characters in ${budget}: ${line}`);
  assert.equal(lineOf([RIVER], true), `${RIVER}${CLAUSE}`, 'no budget: the title whole');
  assert.equal(lineOf([RIVER], true, {}, dayLineBudget(2000, 1)), `${RIVER}${CLAUSE}`, 'room enough: the title whole');
  assert.ok(dayLineBudget(320, 2) < budget && budget < dayLineBudget(390, 1), 'larger text and a narrower screen hold fewer characters');
});

test('tend gallery T73: a title that ends the line is never cut, however long', () => {
  assert.equal(lineOf([RIVER], false, {}, dayLineBudget(320, 1)), RIVER);
  assert.equal(lineOf([RIVER], false, { l1: 'Hope Street' }, 20), RIVER, 'streets belong to moments outside a walk: none here');
  assert.equal(lineOf(['A first walk of the day', RIVER], false, {}, 100), `A first walk… and ${RIVER}`, 'the last title of the line is whole; the one with words after it gives way');
});

test('tend gallery T73: a short title is never cut because the streets after it make the line long', () => {
  const streets = { l1: 'Rua Augusta', l2: 'Rua da Prata Nova de Cima' };
  assert.equal(lineOf(['Evening by the river'], true, streets, dayLineBudget(320, 1)), `Evening by the river${CLAUSE} on Rua Augusta and Rua da Prata Nova de Cima`, 'the streets\' list is not measured: the walks part and the clause fit');
  assert.equal(lineOf([RIVER], true, { l1: 'Rua Augusta' }, dayLineBudget(320, 1)), `An evening along the river past the North Hall Street…${CLAUSE} on Rua Augusta`, 'the streets still follow the clause, and do not make the title shorter');
});

test('tend gallery T73: a cut title is a whole-word prefix of at least twelve characters ending in an ellipsis', () => {
  assert.equal(lineOf(['A walk to the castle'], true, {}, 36), `A walk to the…${CLAUSE}`, '"A walk…" was too short: twelve characters at least, then the ellipsis');
  assert.equal(lineOf(['Saint-Germain-des-Prés and around'], true, {}, 45), `Saint-Germain-des-Prés…${CLAUSE}`, 'never in the middle of a word');
  assert.equal(lineOf(['Supercalifragilisticexpialidocious'], true, {}, 30), `Supercalifragilisticexpialidocious${CLAUSE}`, 'one long word: nothing to cut at');
  assert.equal(lineOf(['Twelve chars, ok and a few more words'], true, {}, 44), `Twelve chars, ok and…${CLAUSE}`, 'never a comma before the ellipsis');
  for (const n of [48, 60, 70]) {
    const cut = lineOf([RIVER], true, {}, n).split('…')[0];
    assert.ok(cut.length >= 12 && RIVER.startsWith(cut) && RIVER[cut.length] === ' ', `${n}: ${cut}`);
  }
});

test('tend gallery T73: a title with another walk after it gives way; an untitled walk is never shortened', () => {
  assert.equal(lineOf([RIVER, 'Evening by the river'], false, {}, 60), 'An evening along the river past… and Evening by the river');
  assert.equal(lineOf([RIVER, 'Evening by the river'], false, {}, 106), `${RIVER} and Evening by the river`, 'it fits: whole');
  const am = new Map([['am', walk('am', at(2026, 11, 9, 8), { area: 'Alfama' })]]);
  const short = galleryTiles([mo('a', [['photo', at(2026, 11, 9, 9)]], 'am'), mo('l', [['photo', at(2026, 11, 9, 20)]])], [...am.values()], 'all', 'newest');
  assert.equal(dayLine(short, am, {}, 10), `A morning walk in Alfama${CLAUSE}`);
  assert.doesNotMatch(lineOf([RIVER], true, {}, 40), /\d/);
});

test('tend gallery T73: a day keeps its whole line for a screen reader, and the view passes the budget in both of its day builds', async () => {
  const ws = [walk('w', at(2026, 11, 9, 19), { title: RIVER })];
  const byId = new Map(ws.map((w) => [w.id, w]));
  const tiles = galleryTiles([mo('r', [['photo', at(2026, 11, 9, 19, 30)]], 'w'), mo('v', [['video', at(2026, 11, 9, 15)]])], ws, 'all', 'newest');
  const day = galleryDays(tiles, byId, {}, NOW, dayLineBudget(320, 1))[0];
  assert.notEqual(day.line, day.lineFull);
  assert.equal(day.lineFull, `${RIVER}${CLAUSE}`);
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../../components/gallery/MediaScreen.tsx', import.meta.url), 'utf8');
  const builds = src.match(/galleryDays\([^)]*\)/g) ?? [];
  assert.equal(builds.length, 2);
  for (const b of builds) assert.match(b, /dayLineBudget\(/, b);
  assert.match(src, /accessibilityLabel=\{item\.day\.lineFull\}/);
});

test('tend gallery audit 2: a title is shortened only when the cut makes the clause fit, else it stays whole (regression of T73)', () => {
  // At 320 px with large text the line holds about 26 characters: no cut of a 79-character title can bring the clause
  // in, so the title stays whole, as the base showed it, never cut for nothing.
  for (const scale of [2, 3]) {
    const budget = dayLineBudget(320, scale);
    assert.equal(lineOf([RIVER], true, {}, budget), `${RIVER}${CLAUSE}`, `fontScale ${scale}: budget ${budget}`);
  }
  assert.equal(lineOf(['A walk to the castle'], true, {}, 30), `A walk to the castle${CLAUSE}`, 'the shortest cut, "A walk to the…", still leaves 34 characters in 30');
  assert.equal(lineOf([RIVER, 'A first walk of the day'], true, {}, 50), `${RIVER} and A first walk of the day${CLAUSE}`, 'two titles cut to their least cannot fit either: neither is cut');
  assert.equal(lineOf([RIVER], true, {}, 64), `An evening along the river past the North…${CLAUSE}`, 'a cut that fits is made');
});

test('tend gallery audit 3: a title in capitals is weighed wider than lower case, so its clause is kept at 320 where lower case of the same length is not cut', () => {
  const caps = 'THE NORTH HALL STREET MARKET AND THE OLD DOCKS WALK';
  const lower = 'the north hall street market and the old docks walk';
  const budget = dayLineBudget(320, 1);
  assert.equal(caps.length, lower.length);
  assert.ok(lineWidth(caps) > lineWidth(lower) + 10 && lineWidth('Wwm') > lineWidth('abc') && lineWidth('2026') > lineWidth('abcd') && lineWidth('Привет') > lineWidth('abcdef') && lineWidth('北ホール') === 8, 'capitals, m and w, digits, Cyrillic and wide scripts are wider than plain lower case');
  assert.equal(lineOf([lower], true, {}, budget), `${lower}${CLAUSE}`, 'lower case of this length fits two lines at 320: whole');
  const cut = lineOf([caps], true, {}, budget);
  assert.match(cut, /^THE NORTH HALL STREET MARKET AND THE OLD…, and outside a walk$/, cut);
  assert.ok(lineWidth(cut) <= budget, `${lineWidth(cut)} in ${budget}: ${cut}`);
  // The title and the 390 case stay whole, the owner's shape holds: the title that ends the line is never cut.
  assert.equal(lineOf([RIVER], true, {}, dayLineBudget(390, 1)), `${RIVER}${CLAUSE}`);
  assert.equal(lineOf([caps], false, {}, budget), caps, 'a title that ends the line is never cut, in capitals either');
});
