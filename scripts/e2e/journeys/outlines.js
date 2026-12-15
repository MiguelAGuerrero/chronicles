// Town outlines (TO10): at the start, inside Pawtucket's outline, the Explore tab names Pawtucket, though
// Providence's point is the only town point near; without the outlines it says Providence, as before.
// E2E_ONLY=outlines runs it alone.

async function run(h) {
  const { url, exploreUrl, overtureAsked, check, shot, freshPage, divisions, at, tabTo, switchLayer, snapWorld, areaTile } = h;
    const titleOf = async (label) => {
      const { c, pg } = await freshPage(label);
      await pg.goto(exploreUrl);
      // Town borders are a layer, off until switched on (specs/map-layers ML2).
      await switchLayer(pg, 'borders');
      // Your town leads the row of towns near you, selected, its card saying you're here (fix explore-town-scope).
      const yours = '[data-testid=atlas-tile][data-level="town"][data-selected="1"]';
      await pg.waitForFunction((sel) => /You’re here/.test(document.querySelector(sel)?.textContent ?? ''), yours, { timeout: 45000 }).catch(() => {});
      const title = await pg.locator(yours).first().getAttribute('data-name').catch(() => '') ?? '';
      const subtitle = /You’re here/.test(await pg.locator(yours).first().innerText().catch(() => '')) ? 'Your town' : '';
      // TB1: what the map draws, once the z10 tile is in (the map writes it on its container).
      const drawn = async () => pg.locator('[data-borders]').first().getAttribute('data-borders').catch(() => null);
      await pg.waitForFunction(() => (document.querySelector('[data-borders]')?.getAttribute('data-borders') ?? '') !== '', null, { timeout: 15000 }).catch(() => {});
      const borders = await drawn();
      // TB11: the map frames the town once its border is known (data-zoom is written on camera moves).
      await pg.waitForTimeout(1500);
      const zoom = Number(await pg.locator('[data-zoom]').first().getAttribute('data-zoom').catch(() => 'NaN'));
      // What the map shows, west,south,east,north (fix explore-fit-area).
      const inView = async () => (await pg.locator('[data-bounds]').first().getAttribute('data-bounds').catch(() => '') ?? '').split(',').map(Number);
      const view = await inView();
      await shot(pg, `${label}-explore`);
      // TB2: the town's own page (a tap on its selected card opens it) draws its border tinted.
      let page = null;
      let card = '';
      let how = '';
      let pageView = [];
      let roundTrip = [];
      let reopened = [];
      if (title) {
        await pg.click(yours).catch(() => {});
        await pg.waitForSelector('[data-testid=atlas-town-head]', { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(800);
        page = await drawn();
        // The page's areas are listed after the border is known: the frame they once took is over by now.
        await pg.waitForTimeout(2500);
        pageView = await inView();
        await shot(pg, `${label}-town`);
        // fix explore-fit-area audit 1: another tab and back (the borders are unknown while it is blurred).
        await tabTo(pg, 'chronicle');
        await pg.waitForTimeout(1200);
        await tabTo(pg, 'explore');
        await pg.waitForTimeout(2500);
        roundTrip = await inView();
        // audit 3: back near you, then the same town's page again.
        await pg.click('[data-testid=atlas-back-pill]').catch(() => {});
        await pg.waitForTimeout(1500);
        await pg.click(yours).catch(() => {});
        await pg.waitForSelector('[data-testid=atlas-town-head]', { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        reopened = await inView();
        // TP1, TP8: the town's card, counted across its whole outline (Pawtucket is known only by one).
        await pg.click('[data-testid=atlas-town-head]').catch(() => {});
        await pg.waitForSelector('[data-testid=atlas-card]', { timeout: 10000 }).catch(() => {});
        await pg.waitForSelector('[data-testid=atlas-kind-food]', { timeout: 30000 }).catch(() => {});
        card = await pg.locator('[data-testid=atlas-card]').innerText().catch(() => '');
        if (await pg.locator('[data-testid=atlas-how]').count()) {
          await pg.click('[data-testid=atlas-how]');
          how = await pg.locator('[data-testid=atlas-how-panel]').innerText().catch(() => '');
        }
        await shot(pg, `${label}-town-card`);
      }
      await c.close();
      return { title, subtitle, borders, page, zoom, view, pageView, roundTrip, reopened, card, how };
    };
    divisions.serve = false;
    const before = await titleOf('outlines-off');
    check(before.title === 'Providence' && before.subtitle === 'Your town', `TO3: with no outline holding you, the town is the nearest point's, as before (${before.title}, ${before.subtitle})`);
    check(!before.borders, `TB1, TB7: no outline known, no border drawn, never a guess (${before.borders})`);
    divisions.serve = true;
    const after = await titleOf('outlines-on');
    divisions.serve = false;
    check(after.title === 'Pawtucket' && after.subtitle === 'Your town',
      `TO10: inside Pawtucket's outline the Explore tab names it, a town known only by its outline (TO4) (${after.title}, ${after.subtitle})`);
    check(after.borders === 'lined:Central Falls|tinted:Pawtucket',
      `TB1: Explore's map draws the town you're in tinted and its neighbor lined (${after.borders})`);
    check(after.page === 'lined:Central Falls|tinted:Pawtucket', `TB2: the town's page draws its border tinted (${after.page})`);
    // Pawtucket is 2 km across: framed whole, the map is zoomed out from the 800 m ring it opens on.
    check(after.zoom < before.zoom - 0.5, `TB11: Explore zooms out to frame the whole town (z${after.zoom.toFixed(2)}, the ring alone z${before.zoom.toFixed(2)})`);
    // TP1, TP8: a town known by its outline is counted across it: its card no longer says "around its center", and says so.
    check(/what’s here/i.test(after.card) && !/around its cent(er|re)/i.test(after.card) && /whole outline/.test(after.how),
      `TP8: a town counted across its outline says "What's here" with no "around its center", and how it counts (${after.card.replace(/\s+/g, ' ').slice(0, 120)} | ${after.how.replace(/\s+/g, ' ')})`);
    // fix explore-fit-area: the whole of Pawtucket's outline is in view, near you and on its own page, whose
    // areas, listed after the border, once framed only its point and a neighborhood.
    const holdsTown = ([w, s, e, n] = []) => {
      const [[tw, ts], [te, tn]] = [at(-10, -10), at(10, 10)];
      return w <= tw + 1e-4 && s <= ts + 1e-4 && e >= te - 1e-4 && n >= tn - 1e-4;
    };
    check(holdsTown(after.view), `fix explore-fit-area: Explore shows the whole of your town (${after.view.join(',')})`);
    check(holdsTown(after.pageView), `fix explore-fit-area: the town's page shows the whole town (${after.pageView.join(',')})`);
    check(holdsTown(after.roundTrip), `fix explore-fit-area audit 1: back from another tab, the town's page still shows the whole town (${after.roundTrip.join(',')})`);
    check(holdsTown(after.reopened), `fix explore-fit-area audit 3: the town's page opened again shows the whole town (${after.reopened.join(',')})`);
    // The whole town, not the world: a map left zoomed far out would hold it too.
    const span = (v) => (v[2] - v[0]) / ((at(10, 10)[0] - at(-10, -10)[0]) || 1);
    check(span(after.pageView) < 6, `fix explore-fit-area: the town's page is framed on the town, not far wider (${span(after.pageView).toFixed(1)}x its width)`);
    check(span(after.reopened) < span(after.pageView) * 1.2,
      `fix explore-fit-area audit 3: opened again, the page is framed on the town as the first time, not on its reach (${span(after.reopened).toFixed(1)}x, first ${span(after.pageView).toFixed(1)}x)`);
    // Neighborhood boundaries (HB9, HB10, HB14, HB15): a selected neighborhood's own ground is drawn as a line, in place of
    // the ring, and gone when another is selected; Point Street has a shape, Wickenden only its point (a nearest-point share).
    snapWorld.serve = true;
    divisions.serve = true;
    const ground = await (async () => {
      const { c, pg } = await freshPage('outlines-ground');
      await pg.goto(exploreUrl);
      const read = async () => ({
        ground: (await pg.locator('[data-ground]').first().getAttribute('data-ground').catch(() => null)) ?? '',
        ring: (await pg.locator('[data-ring]').first().getAttribute('data-ring').catch(() => null)) ?? '',
      });
      const select = async (name) => {
        await (await areaTile(pg, name)).click().catch(() => {});
        // The ground is drawn once the tiles are kept; the ring stands until then.
        await pg.waitForFunction(() => (document.querySelector('[data-ground]')?.getAttribute('data-ground') ?? '') !== '', null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(500);
        const got = { ...(await read()), card: await pg.locator(`[data-testid=atlas-tile][data-name="${name}"]`).first().innerText().catch(() => '') };
        // The tile's tap opened its card over the map: close it, so the picture is the map with the line.
        await pg.click('[data-testid=atlas-card-close]').catch(() => {});
        await pg.waitForTimeout(800);
        await shot(pg, `outlines-ground-${name.replace(/\s+/g, '-').toLowerCase()}`);
        return got;
      };
      const shaped = await select('Point Street');
      const shared = await select('Wickenden');
      await c.close();
      return { shaped, shared };
    })();
    snapWorld.serve = false;
    divisions.serve = false;
    const rings = (g) => Number(g.ground);
    check(rings(ground.shaped) > 0 && ground.shaped.ring === '', `HB9: a selected neighborhood with a shape draws its own ground as a line, not the ring (ground ${ground.shaped.ground}, ring ${ground.shaped.ring})`);
    check(rings(ground.shared) > 0 && ground.shared.ring === '', `HB9, HB15: one with only its point draws its share the same way (ground ${ground.shared.ground}, ring ${ground.shared.ring})`);
    check(!/\d+\s*(%|of\b)/.test(ground.shaped.card + ground.shared.card), `HB10: a neighborhood's tile carries no tally or share (${ground.shaped.card.replace(/\s+/g, ' ').slice(0, 80)})`);
    const asked = overtureAsked.filter((q) => /divisions\.pmtiles/.test(q.url));
    check(asked.length > 0 && asked.every((q) => q.range), `TO12: outlines are read from Overture's divisions by byte range (${asked.length} requests)`);
}

module.exports = {
  name: 'outlines',
  covers: [
    'src/lib/areas/**',
    'src/lib/atlas/**',
    'src/lib/finish.ts',
    'scripts/mvt-encode.mjs',
  ],
  run,
};
