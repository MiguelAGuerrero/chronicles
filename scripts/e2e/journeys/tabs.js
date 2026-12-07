// The tabs audit (Navigation & tabs): each accepted finding's regression check, `tabs audit N`, in a
// fresh browser. E2E_ONLY=tabs runs it alone.

async function run(h) {
  const { url, navUrl, BASE, page, start, at, dLat, dLon, check, glyph, iconOf, metaOf, drawerTo, openInto, closeInto, tabTo, shownCount, tabBarShown, freshPage, openWalk, toStop } = h;
    const { c, pg } = await freshPage('tabs-audit');
    await c.addInitScript(() => {
      window.__perf = {};
      // Location watches begun, so Navigate is seen to start none of its own while a walk is open (U2).
      const g = navigator.geolocation;
      const watch = g.watchPosition.bind(g);
      window.__watchCalls = 0;
      g.watchPosition = (...a) => { window.__watchCalls++; return watch(...a); };
    });
    const rows = (pg2, kind) => pg2.evaluate((k) => new Promise((resolve) => {
      const req = indexedDB.open('chronicles');
      req.onsuccess = () => {
        const g = req.result.transaction('moment', 'readonly').objectStore('moment').getAll();
        g.onsuccess = () => resolve(g.result.map((m) => ({ ...m.pieces[0], id: m.id, walk_id: m.walk_id, t: m.t, lat: m.lat, lon: m.lon, segment_id: m.segment_id })).filter((x) => !k || x.kind === k));
      };
    }), kind);
    const vh = 844;
    let w = null;
    // E2E_SOFT=1: a step that throws (an element missing on code from before a fix) is reported, and the next runs.
    const step = async (name, fn) => {
      try {
        await fn();
      } catch (e) {
        if (!process.env.E2E_SOFT) throw e;
        console.log(`not ok - ${name}: ${String(e.message).split('\n')[0]}`);
      }
    };
    await pg.goto(navUrl);
    await pg.waitForSelector('[data-testid=start]');
    await pg.waitForTimeout(1500);

    await step('tabs audit U9 and the banner', async () => {
      // tabs audit U9: the web's note can be dismissed, and stays dismissed after a reload.
      const noteText = 'text=On the web, a walk is traced while this page is open and on screen.';
      const noteShown = (await pg.locator(noteText).count()) === 1;
      const closeBox = noteShown ? await pg.locator('[data-testid=banner-dismiss]').boundingBox() : null;
      // tabs audit U4: the banner's ✕ is 44 pt itself (react-native-web has no hit slop).
      check(closeBox && closeBox.width >= 44 && closeBox.height >= 44, `tabs audit U4: the banner's ✕ is at least 44 pt (${closeBox && `${closeBox.width}×${closeBox.height}`})`);
      await pg.click('[data-testid=banner-dismiss]');
      await pg.waitForTimeout(400);
      await pg.reload();
      await pg.waitForSelector('[data-testid=start]');
      await pg.waitForTimeout(1500);
      check(noteShown && (await pg.locator(noteText).count()) === 0, 'tabs audit U9: Navigate’s web note can be dismissed, and stays dismissed after a reload');

    });
    await step('tabs audit U1, U4, U12 in the ready bar', async () => {
      // tabs audit U1, NR9: Start and the capture stack sit low on the screen and can be tapped.
      const r = await (async () => {
        const vh = pg.viewportSize().height;
        const out = [];
        for (const id of ['moment-photo', 'moment-voice', 'moment-note', 'start']) {
          const b = await pg.locator(`[data-testid=${id}]`).boundingBox();
          const hit = b && await pg.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-testid]')?.getAttribute('data-testid'), { x: b.x + b.width / 2, y: b.y + b.height / 2 });
          out.push(b && hit === id && b.y > vh * 0.6 ? 'ok' : `${id}:${b && Math.round(b.y)}:${hit}`);
        }
        return out;
      })();
      check(r.every((x) => x === 'ok'), `tabs audit U1: Start and the camera, mic and pencil sit low on the screen and can be tapped (${r.join(', ')})`);
      // NR7: the bar pulls up to every setting in one scroll, and Escape lowers it as it was.
      const restBox = await pg.locator('[data-testid=ready-bar]').boundingBox();
      await drawerTo(pg, 'half');
      check((await pg.locator('[data-testid=start-settings]').count()) === 1
        && (await pg.locator('[data-testid=mode-quiet], [data-testid=mode-explore]').count()) === 0
        && (await pg.locator('[data-testid=notify-settings]').count()) === 1 && (await pg.locator('[data-testid=kind-churches]').count()) === 0,
        'NR7: the bar pulled up: no mode (decision 0234), the destination, reminders and alerts (no kinds in the drawer)');
      await drawerTo(pg, 'peek');
      check((await pg.locator('[data-testid=start-settings]').count()) === 0 && Math.round((await pg.locator('[data-testid=ready-bar]').boundingBox()).height) === Math.round(restBox.height),
        'NR7: Escape lowers the bar, as it was');
      await drawerTo(pg, 'half');
      // The settings scroll above the bar's Start: the last setting can be brought into view above it.
      {
        await pg.locator('[data-testid=notify-test]').scrollIntoViewIfNeeded();
        await pg.waitForTimeout(300);
        const btn = await pg.locator('[data-testid=notify-test]').boundingBox();
        const foot = await pg.locator('[data-testid=start]').boundingBox();
        check(btn && btn.y + btn.height <= foot.y, `NR7: the settings scroll above Start, never under it (${btn && Math.round(btn.y + btn.height)} ≤ ${Math.round(foot.y)})`);
      }
      // tabs audit U12: no second "Notifications" heading under "Reminders and alerts".
      const heads = await pg.locator('[data-testid=start-settings] [role=heading]').allInnerTexts();
      check(heads.includes('Reminders and alerts') && !heads.includes('Notifications'), `tabs audit U12: Reminders and alerts, with no Notifications heading under it (${heads.join(', ')})`);
      // tabs audit U4: a whole switch row flips its switch, tapped on its words.
      {
        const isOn = () => pg.locator('[data-testid=notify-pause] input').isChecked();
        const before = await isOn();
        await pg.locator('[data-testid=notify-pause]').getByText('Pause reminder', { exact: true }).click();
        await pg.waitForTimeout(300);
        const after = await isOn();
        await pg.locator('[data-testid=notify-pause]').getByText('Pause reminder', { exact: true }).click();
        await pg.waitForTimeout(300);
        check(before === true && after === false && (await isOn()) === true && (await metaOf(pg, 'notify_off')) !== null,
          `tabs audit U4: tapping a switch row's words flips its switch (${before} → ${after})`);
      }
      // tabs audit U4: the range's − and + are 44 pt.
      await pg.locator('[data-testid=range-minus]').scrollIntoViewIfNeeded();
      await pg.waitForTimeout(400);
      {
        const m = await pg.locator('[data-testid=range-minus]').boundingBox();
        const p = await pg.locator('[data-testid=range-plus]').boundingBox();
        check(m.width >= 44 && m.height >= 44 && p.width >= 44 && p.height >= 44, `tabs audit U4: the range's − and + are at least 44 pt (${m.width}×${m.height}, ${p.width}×${p.height})`);
        // On What I'm into's page since decision 0192: its row, then the kind's row there, then Back.
        await openInto(pg, 'ready');
        const kindRow = pg.locator('[data-testid=into-page] [data-testid=kind-public_art]');
        const was = await kindRow.locator('input').isChecked();
        await kindRow.getByText('Public art', { exact: true }).click();
        await pg.waitForTimeout(300);
        const now = await kindRow.locator('input').isChecked();
        await kindRow.getByText('Public art', { exact: true }).click();
        await pg.waitForTimeout(300);
        await closeInto(pg);
        check(was !== now, 'tabs audit U4: a kind’s row flips its switch, tapped on its name');
      }
      await drawerTo(pg, 'peek');
      check(!(await metaOf(pg, 'start_mode')), 'NV22 (decision 0234): no mode is saved');

    });
    // Chronicle with no walks (tabs audit U7, amended by T10, decision 0148): with nothing open, the empty line and
    // Navigate alone; with a walk open, a line about this walk and no button (the recording bar's › is the way back).
    // From now until the path holds `stopAt`, every empty line and Navigate the peek draws (tend tabs audit 1, 2).
    const watchPeek = (stopAt) => pg.evaluate((stop) => {
      const seen = { lines: [], nav: 0 };
      window.__peekSeen = seen;
      const look = () => {
        if (stop && location.pathname.includes(stop)) return;
        const e = document.querySelector('[data-testid=sheet-empty]');
        if (e && !seen.lines.includes(e.textContent)) seen.lines.push(e.textContent);
        if (document.querySelector('[data-testid=sheet-navigate]')) seen.nav += 1;
      };
      const mo = new MutationObserver(look);
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
      window.__peekStop = () => mo.disconnect();
      look();
    }, stopAt ?? null);
    const peekSeen = () => pg.evaluate(() => {
      window.__peekStop?.();
      return window.__peekSeen;
    });
    // tend tabs T38: every frame's sheet height, whether the empty line is drawn, and the gap from the sheet's top down
    // to the scale bar's bottom (the bar's inset rides on the height the sheet reports), until `sheetSeen()`.
    const watchSheet = () => pg.evaluate(() => {
      const seen = [];
      let on = true;
      const look = () => {
        if (!on) return;
        const s = [...document.querySelectorAll('[data-testid=home-sheet]')].find((e) => !e.closest('[aria-hidden=true]'))?.getBoundingClientRect();
        if (s && s.height) {
          const bar = document.querySelector('[data-testid=scale-bar]')?.getBoundingClientRect();
          seen.push({ h: Math.round(s.height), empty: !!document.querySelector('[data-testid=sheet-empty]'), gap: bar && bar.height ? Math.round(s.top - bar.bottom) : null });
        }
        requestAnimationFrame(look);
      };
      window.__sheetStop = () => { on = false; return seen; };
      requestAnimationFrame(look);
    });
    const sheetSeen = () => pg.evaluate(() => window.__sheetStop?.() ?? []);
    // tend tabs T38: the peek never springs as the map mounts: it takes only the heights it rests at, each frame that
    // draws the empty line is its own height, and the scale bar keeps one gap above the sheet from the first frame.
    const steadyMount = (seen, when, rest) => {
      const heights = [...new Set(seen.map((f) => f.h))];
      const gaps = seen.map((f) => f.gap).filter((g) => g != null);
      const between = seen.filter((f) => !rest.some((r) => Math.abs(f.h - r) <= 1));
      check(seen.length > 0 && !between.length && seen.filter((f) => f.empty).every((f) => Math.abs(f.h - rest[rest.length - 1]) <= 1)
        && Math.abs(seen[seen.length - 1].h - rest[rest.length - 1]) <= 1,
        `tend tabs T38: ${when}, the peek takes ${rest.join(' then ')} px and never a height between as the map mounts (${heights.join(', ')}; ${seen.length} frames)`);
      check(gaps.length > 0 && Math.max(...gaps) - Math.min(...gaps) <= 1,
        `tend tabs T38: ${when}, the scale bar sits one gap above the sheet in every frame (${[...new Set(gaps)].join(', ')})`);
      if (rest.length > 1) {
        // tend tabs audit 39 (the T38 review's ux 1): the plain peek is a placeholder for the first read, a moment at most.
        const plain = seen.findIndex((f) => Math.abs(f.h - rest[rest.length - 1]) <= 1);
        check(plain >= 0 && plain <= 6, `tend tabs audit 39: ${when}, the plain peek gives way to ${rest[rest.length - 1]} within 6 frames of the map's mount (${rest[0]} x ${plain}, then ${rest[rest.length - 1]})`);
      }
    };
    // tend tabs audit 4: the empty line's top under the grabber, the same in both states.
    let lineTopNothingOpen = null;
    const emptyPeek = async (when, open) => {
      const sheet = await pg.locator('[data-testid=home-sheet]').boundingBox();
      {
        // tend tabs audit 3: with Navigate the peek is the stacked height; with no button, the plain peek's (SHEET_PEEK, 76).
        const want = open ? 76 : 76 + 48;
        check(sheet && Math.abs(sheet.height - want) <= 1, `tend tabs audit 3: ${when}, the empty peek is ${want} px tall, ${open ? 'with no gap for a button' : 'its line above Navigate'} (${sheet && Math.round(sheet.height)})`);
        const top = await pg.locator('[data-testid=sheet-empty]').boundingBox().then((b) => b && sheet && b.y - sheet.y).catch(() => null);
        if (!open) lineTopNothingOpen = top;
        else check(top != null && lineTopNothingOpen != null && Math.abs(top - lineTopNothingOpen) <= 1,
          `tend tabs audit 4: ${when}, the line sits under the grabber as it does with nothing open (${top && Math.round(top)} vs ${lineTopNothingOpen && Math.round(lineTopNothingOpen)} px)`);
      }
      const nav = await pg.locator('[data-testid=sheet-navigate]').boundingBox().catch(() => null);
      const line = (await pg.locator('[data-testid=sheet-empty]').innerText().catch(() => '')).trim();
      if (!open) {
        check(line === 'Walk somewhere and it is marked here' && nav && sheet && nav.y >= sheet.y && nav.y + nav.height <= sheet.y + sheet.height + 1 && (await shownCount(pg, '[data-testid=sheet-navigate]')) === 1,
          `tabs audit U7: ${when}, Chronicle's peek says how walks get here and offers Navigate (${JSON.stringify(line)}, ${nav && Math.round(nav.y)})`);
      } else {
        check(line === 'This walk is marked here when it ends' && (await shownCount(pg, '[data-testid=sheet-navigate]')) === 0 && (await shownCount(pg, '[data-testid=recording-return]')) === 1,
          `tend tabs T10: ${when}, the peek says this walk is marked when it ends, offers no button, and the recording bar's › is there (${JSON.stringify(line)})`);
      }
      check((await shownCount(pg, '[data-testid=sheet-days]')) === 0, `tend tabs T10: ${when}, the peek offers no Days (the section bar holds it)`);
      await h.shot(pg, `tabs-2-chronicle-peek-${when.replace(/\W+/g, '-')}`);
      // tend tabs 7: the peek's line is shown whole, never cut short by the button beside it, at 390 and at 320 px.
      try {
        for (const width of [390, 320]) {
          await pg.setViewportSize({ width, height: 844 });
          await pg.waitForTimeout(600);
          const got = await pg.evaluate(() => {
            const e = document.querySelector('[data-testid=sheet-empty]');
            const s = document.querySelector('[data-testid=home-sheet]')?.getBoundingClientRect();
            const r = e?.getBoundingClientRect();
            const pills = [...document.querySelectorAll('[data-testid=sheet-navigate], [data-testid=sheet-days]')].map((p) => p.getBoundingClientRect());
            return e && s && { cut: e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1, inside: r.y >= s.y && r.bottom <= s.bottom + 1, pillsIn: pills.every((p) => p.y >= s.y && p.bottom <= s.bottom + 1), pills: pills.length };
          });
          check(got && !got.cut && got.inside && got.pillsIn, `tend tabs 7, tend tabs T10: ${when}, at ${width} px the peek's line is whole and inside the sheet, its button too (${JSON.stringify(got)})`);
          if (width === 320) await h.shot(pg, `tabs-2-chronicle-peek-${when.replace(/\W+/g, '-')}-320`);
        }
      } finally {
        await pg.setViewportSize({ width: 390, height: 844 });
        await pg.waitForTimeout(600);
      }
      if (await pg.locator('[data-testid=sheet-navigate]').count()) await pg.click('[data-testid=sheet-navigate]');
      else if (open) await pg.click('[data-testid=recording-return]');
      else await tabTo(pg, 'navigate');
      await pg.waitForTimeout(1000);
      // Navigate is the walk screen (NR1, NR2): ready with no walk open, the walk with one.
      check(new URL(pg.url()).pathname === `${BASE}/walk` && (await pg.locator('[data-testid=ready-bar], [data-testid=walk-actions]').count()) === 1,
        `tabs audit U7, tend tabs T10: ${when}, the peek's Navigate, or the recording bar's › with a walk open, opens the walk screen (${new URL(pg.url()).pathname})`);
    };
    await step('tabs audit Chronicle read before the walk', async () => {
      // Chronicle is opened once before any walk: its last read says no walk is open (tabs audit 2).
      await pg.click('[data-testid=ready-close]');
      await pg.waitForTimeout(600);
      await watchSheet();
      await tabTo(pg, 'chronicle');
      await h.mapUp(pg);
      await pg.waitForSelector('[data-testid=home-sheet]');
      await pg.waitForTimeout(800);
      // tend tabs T38 (criterion 1): nothing walked and nothing open, the plain peek until the first read, then 124, set.
      steadyMount(await sheetSeen(), 'with nothing walked and nothing open', [76, 124]);
      await emptyPeek('with nothing walked', false);

    });
    await step('tabs audit 3: a memo, then Walk here', async () => {
      // tabs audit 3: a memo recording on Navigate is saved when another tab comes to the front, and
      // Walk here started meanwhile waits for it: never a walk under a recording memo.
      await pg.click('[data-testid=moment-voice]');
      await pg.waitForSelector('[data-testid=moment-voice-save]', { timeout: 10000 });
      await pg.waitForTimeout(1600);
      // Leaving mid-memo is the chevron now (NR10), back to Chronicle beneath; then Explore.
      await pg.click('[data-testid=ready-close]');
      await pg.waitForTimeout(600);
      await tabTo(pg, 'explore');
      await pg.waitForSelector('[data-testid=atlas-carousel]');
      await pg.waitForTimeout(1500);
      // Explore is the atlas now (AT1): the grid of areas near you, under a small map.
      check((await pg.locator('[data-testid=atlas-carousel]').count()) === 1, 'Explore opens on the row of areas near you (AT1)');
      {
        const box = await pg.locator('canvas.maplibregl-canvas').boundingBox();
        await pg.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 - 40);
        await pg.mouse.down();
        await pg.waitForTimeout(700);
        await pg.mouse.up();
      }
      {
        // tabs audit U6: What's here? is the filled button; Walk here the secondary one.
        await pg.waitForSelector('[data-testid=look-here]');
        const bg = (sel) => pg.locator(sel).evaluate((e) => getComputedStyle(e).backgroundColor);
        const look = await bg('[data-testid=look-here]');
        const walkHere = await bg('[data-testid=walk-here]');
        check(look === 'rgb(194, 65, 12)' && walkHere !== look, `tabs audit U6: on Explore's card, What's here? is primary and Walk here secondary (${look}, ${walkHere})`);
      }
      await pg.click('[data-testid=walk-here]');
      await pg.waitForURL(/\/walk/, { timeout: 15000 });
      await pg.waitForSelector('[data-testid=walk-actions]');
      w = await openWalk(pg);
      const memos = await rows(pg, 'voice');
      check(memos.length === 1 && memos[0].walk_id == null && memos[0].file_path && w,
        `tabs audit 3: leaving Navigate mid-memo saves the memo, and Walk here starts the walk only after (${memos.length} memo)`);

    });
    const north = async (y0, y1) => {
      for (let y = y0; y <= y1 + 1e-9; y += 0.05) {
        const p = at(-0.5, y);
        await c.setGeolocation({ longitude: p[0], latitude: p[1], accuracy: 6 });
        await pg.waitForTimeout(1000);
      }
    };
    await north(-0.5, -0.3);

    await step('tabs audit 1: a double tap on the bar', async () => {
      // tabs audit 1: a double tap on the recording bar opens one walk screen, not two.
      await pg.click('[data-testid=walk-minimize]');
      await pg.waitForSelector('[data-testid=recording-return]', { timeout: 10000 });
      await pg.waitForTimeout(600);
      // Two quick taps, as a thumb gives them: the second lands before the walk screen has taken the bar away.
      {
        const b = await pg.locator('[data-testid=recording-return]').boundingBox();
        const touch = await c.newCDPSession(pg);
        const pt = [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }];
        for (let k = 0; k < 2; k++) {
          await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
          await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        }
      }
      await pg.waitForSelector('[data-testid=walk-actions]');
      await pg.waitForTimeout(1500);
      const canvases = await pg.locator('canvas.maplibregl-canvas').count();
      await pg.click('[data-testid=walk-minimize]');
      await pg.waitForSelector('[data-testid=recording-bar]', { timeout: 10000 });
      await pg.waitForTimeout(800);
      check(canvases === 1 && !/\/walk/.test(new URL(pg.url()).pathname) && (await tabBarShown(pg)),
        `tabs audit 1: a double tap on the recording bar opens one walk screen, and one Minimize goes back to the tabs (${canvases} maps)`);
      // tend tabs 2: the recording bar and the tab bar are pictured, and at 320 px the bar's row (its way back, the
      // camera, Stop) stays on one line with its word from a tap on Stop, the page never scrolling sideways.
      await h.shot(pg, 'tabs-2-recording-bar');
      // tend tabs audit 14: the 390 px viewport comes back however the 320 px checks end (E2E_SOFT runs on).
      try {
        await pg.setViewportSize({ width: 320, height: 700 });
        await pg.waitForTimeout(600);
        await pg.click('[data-testid=bar-stop]');
        await pg.waitForSelector('[data-testid=recording-said]', { timeout: 5000 });
        await h.shot(pg, 'tabs-2-recording-bar-320');
        const row = await pg.evaluate(() => {
          const mid = (id) => {
            const r = document.querySelector(`[data-testid=recording-bar] [data-testid=${id}]`)?.getBoundingClientRect();
            return r ? Math.round(r.y + r.height / 2) : null;
          };
          return { mids: ['recording-return', 'bar-photo', 'bar-stop'].map(mid), wide: document.documentElement.scrollWidth };
        });
        check(row.mids.every((y) => y != null && Math.abs(y - row.mids[0]) <= 2) && row.wide <= 320,
          `tend tabs 2: at 320 px the recording bar's way back, camera and Stop share one line, and nothing scrolls sideways (${JSON.stringify(row)})`);
        // tend tabs 8: a tap on the bar's Stop says to hold in one line at 320 px, as the walk screen's Stop is labelled.
        {
          const word = await pg.evaluate(() => {
            const e = document.querySelector('[data-testid=recording-said]');
            const r = e?.getBoundingClientRect();
            return e && { text: e.textContent, h: Math.round(r.height), lh: parseFloat(getComputedStyle(e).fontSize) * 1.5 };
          });
          check(word && word.text === 'Hold to stop' && word.h <= word.lh, `tend tabs 8: at 320 px a tap on the bar's Stop says "Hold to stop" on one line (${JSON.stringify(word)})`);
        }
      } finally {
        await pg.setViewportSize({ width: 390, height: 844 });
        await pg.waitForTimeout(600);
      }
      // tend tabs 3: the bar's camera is named as Memories' band names its camera with a walk open: the same job, the same name.
      {
        const name = await pg.locator('[data-testid=bar-photo]').getAttribute('aria-label');
        check(name === 'Add to your walk: take a photo or video', `tend tabs 3: the bar's camera is spoken as the band's camera with a walk open ("${name}")`);
      }
      // tend tabs 1: keyboard focus on the bar shows a ring that stands out from the bar's dark ground, 3:1 or more.
      // tend tabs audit 13: and on the bar's white buttons, and on a light ground (a tab): white on ink, ink on ink, ink on white.
      {
        const rgb = (s) => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
        const alpha = (s) => { const m = /rgba\([^)]*,\s*([\d.]+)\)/.exec(s); return m ? Number(m[1]) : 1; };
        const lum = (c) => {
          const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const ratio = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
        // The ring is seen when its outer edge (the outline) stands 3:1 from the ground around it, or its inner band
        // (the shadow) stands 3:1 from both the ground and the control's own fill.
        const ringOn = async (target) => {
          let id = null;
          for (let k = 0; k < 60 && id !== target; k++) {
            await pg.keyboard.press('Tab');
            id = await pg.evaluate(() => document.activeElement?.getAttribute('data-testid'));
          }
          const r = await pg.evaluate(() => {
            const e = document.activeElement;
            const cs = getComputedStyle(e);
            const fill = (el) => { const c = getComputedStyle(el).backgroundColor; return /rgba\([^)]*,\s*0\)/.test(c) || c === 'transparent' ? null : c; };
            let p = e.parentElement;
            while (p && !fill(p)) p = p.parentElement;
            const ground = p ? fill(p) : 'rgb(255, 255, 255)';
            return { outline: cs.outlineStyle !== 'none' ? cs.outlineColor : null, shadow: (cs.boxShadow.match(/rgba?\([^)]*\)/) || [null])[0], own: fill(e) || ground, ground };
          });
          const outer = r.outline && alpha(r.outline) > 0 ? ratio(r.outline, r.ground) : 0;
          const inner = r.shadow && alpha(r.shadow) > 0 ? Math.min(ratio(r.shadow, r.ground), ratio(r.shadow, r.own)) : 0;
          return { id, seen: Math.max(outer, inner), r };
        };
        const way = await ringOn('recording-return');
        await h.shot(pg, 'tabs-1-bar-focus');
        check(way.id === 'recording-return' && way.seen >= 3, `tend tabs 1: keyboard focus on the bar's way back shows a ring at 3:1 or more against the bar (${way.seen.toFixed(1)}:1, ${JSON.stringify(way.r)})`);
        for (const target of ['bar-photo', 'bar-stop', 'tab-chronicle']) {
          const f = await ringOn(target);
          await h.shot(pg, `tabs-audit-13-focus-${target}`);
          check(f.id === target && f.seen >= 3, `tend tabs audit 13: keyboard focus on ${target} shows a ring at 3:1 or more against what is around it (${f.seen.toFixed(1)}:1, ${JSON.stringify(f.r)})`);
        }
        await pg.evaluate(() => document.activeElement?.blur());
      }

    });
    await step('tabs audit 2: a reminder tapped minimized', async () => {
      // tabs audit 2: a reminder tapped while the walk is minimized opens on the walk, though Chronicle,
      // read before the walk began, is still mounted under the tabs.
      const memAt = at(-0.5, -0.2);
      await pg.evaluate(({ lon, lat }) => new Promise((resolve, reject) => {
        const req = indexedDB.open('chronicles');
        req.onsuccess = () => {
          const tx = req.result.transaction(['moment'], 'readwrite');
          tx.objectStore('moment').put(((c) => ({ id: c.id, walk_id: c.walk_id ?? null, t: c.t, lat: c.lat ?? null, lon: c.lon ?? null, segment_id: c.segment_id ?? null, piece_ids: [c.id], pieces: [Object.fromEntries(Object.entries({ ...c, moment_id: c.id }).filter(([k]) => !['walk_id', 'lat', 'lon', 'segment_id'].includes(k)))] }))({ id: 'audit-old-note', walk_id: 'old-walk', t: Date.now() - 86_400_000, kind: 'text', file_path: null, body: 'Under the arch', segment_id: null, lat, lon }));
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }), { lon: memAt[0], lat: memAt[1] });
      const tap = { type: 'notice-response', id: 'recall-audit', data: { captureIds: ['audit-old-note'] }, action: null };
      await pg.evaluate((m) => navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: m })), tap);
      const onWalk = await pg.waitForURL(/\/walk/, { timeout: 10000 }).then(() => true, () => false);
      const viewers = onWalk ? await pg.waitForSelector('[data-testid=viewer-close]', { timeout: 10000 }).then(() => pg.locator('[data-testid=viewer-close]').count(), () => 0) : 0;
      check(onWalk && viewers === 1, `tabs audit 2: a reminder tapped with the walk minimized opens on the walk, once (${pg.url()}, ${viewers} viewer)`);
      // The walk's viewer offers Open in Maps for a capture with a place (NH6).
      if (viewers) {
        await pg.click('[data-testid=viewer-more]');
        check((await pg.locator('[data-testid=viewer-handoff]').count()) === 1, 'the walk’s viewer has Open in Maps in its More menu (NH6)');
        // WM6 (moment-place-on-map): the walk screen's viewer keeps Open in Maps and gains no Chronicle-map item.
        check.todo((await pg.locator('[data-testid=viewer-show-map]').count()) === 0, 'WM6: the walk’s viewer has no Show on the map beside Open in Maps (NH6)');
        // The menu's backdrop covers the screen: a tap beside the menu closes it.
        await pg.mouse.click(20, 420);
        await pg.waitForSelector('[data-testid=viewer-menu]', { state: 'detached', timeout: 5000 });
      }
      await pg.click('[data-testid=viewer-close]');
      await pg.waitForTimeout(400);

    });
    await step('NR2: Navigate opens the open walk', async () => {
      // NR2 (it retires U2's live view): with a walk minimized, Navigate opens that walk, recording.
      await pg.click('[data-testid=walk-minimize]');
      await pg.waitForSelector('[data-testid=recording-bar]', { timeout: 10000 });
      const watches0 = await pg.evaluate(() => window.__watchCalls);
      await tabTo(pg, 'navigate');
      await pg.waitForSelector('[data-testid=walk-actions]', { timeout: 10000 });
      await pg.waitForTimeout(1200);
      check((await pg.evaluate(() => window.__watchCalls)) === watches0 && new URL(pg.url()).pathname === `${BASE}/walk` && (await pg.locator('[data-testid=ready-bar]').count()) === 0
        && (await pg.locator('canvas.maplibregl-canvas').count()) === 1,
        'NR2: with a walk open, Navigate opens it on one map, and reads no fix of its own (the recorder already watches)');
      await pg.click('[data-testid=walk-minimize]');
      await pg.waitForSelector('[data-testid=recording-bar]', { timeout: 10000 });
      await pg.waitForTimeout(800);
    });
    await step('tabs audit U7: Chronicle while minimized', async () => {
      await tabTo(pg, 'chronicle');
      await h.mapUp(pg);
      await pg.waitForSelector('[data-testid=home-sheet]');
      await pg.waitForTimeout(1000);
      // tend tabs T38 (criterion 2): the map mounted again with a walk open and none finished: 76 from its first frame.
      if (await pg.locator('[data-testid=section-memories]').count()) {
        // A press on the selected Memories pill opens Contents (contents-pill): press it only when another section is up.
        if (await pg.locator('[data-testid=section-memories][aria-selected=false]').count()) await pg.click('[data-testid=section-memories]');
        await pg.waitForSelector('[data-testid=home-sheet]', { state: 'detached', timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(800);
        await watchSheet();
        await pg.click('[data-testid=section-map]');
        await pg.waitForSelector('[data-testid=sheet-empty]', { timeout: 15000 });
        await pg.waitForTimeout(1000);
        steadyMount(await sheetSeen(), 'with a walk minimized and none finished', [76]);
      } else check(false, 'tend tabs T38: the section bar has Memories');
      await emptyPeek('with a walk minimized and none finished', true);
    });
    await step('NR2: following the walk', async () => {
      // The recording bar's › opened the walk (U7, T10 above): it goes on there, the trace growing to the walker. A route preview left open from
      // an earlier step shows only its routes (fix preview-clutter), so it is closed first: this step is about the trace.
      if (await pg.locator('[data-testid=route-cancel]').count()) {
        await pg.click('[data-testid=route-cancel]');
        await pg.waitForTimeout(500);
      }
      await north(-0.25, 0.25);
      await pg.waitForTimeout(2200);
      const last = at(-0.5, 0.25);
      const end = ((await pg.locator('[data-trace-end]').last().getAttribute('data-trace-end')) || '0,0').split(',').map(Number);
      const off = Math.hypot((end[0] - last[0]) / dLon, (end[1] - last[1]) / dLat) * 100;
      check(off < 20 && (await pg.locator('[data-testid=walk-actions]').count()) === 1 && (await pg.locator('canvas.maplibregl-canvas').count()) === 1,
        `NR2: Navigate's walk shows its growing trace to the walker, on one live map (${off.toFixed(0)} m off)`);
    });
    await step('tabs audit U10: the bar when paused', async () => {
      // tabs audit U10: paused, the bar shows a pause glyph; its way back doesn't read as "expand".
      await pg.click('[data-testid=pause-walk]');
      await pg.waitForSelector('[data-testid=resume-walk]', { timeout: 10000 });
      await pg.click('[data-testid=walk-minimize]');
      await pg.waitForSelector('[data-testid=recording-bar]', { timeout: 10000 });
      await pg.waitForTimeout(600);
      const pausedGlyph = await pg.locator('[data-testid=recording-bar] [data-testid=recording-paused]').innerText().catch(() => '');
      const go = await pg.locator('[data-testid=recording-bar] [data-testid=recording-go]').innerText().catch(() => '');
      const all = await pg.locator('[data-testid=recording-return]').innerText();
      await h.shot(pg, 'tabs-2-recording-paused');
      check(pausedGlyph === glyph('pause'), `tabs audit U10: paused, the recording bar shows a pause glyph, not only a grey dot (${iconOf(pausedGlyph)})`);
      check(go && go !== glyph('chevron-up') && !all.includes(glyph('chevron-up')) && (await pg.locator('[data-testid=recording-return]').count()) === 1,
        `tabs audit U10: the bar's way back to the walk isn't an expand chevron (${iconOf(go)})`);
      await pg.click('[data-testid=recording-return]');
      await pg.waitForSelector('[data-testid=resume-walk]', { timeout: 10000 });
      await pg.click('[data-testid=resume-walk]');
      await pg.waitForSelector('[data-testid=pause-walk]', { timeout: 10000 });
      await pg.waitForTimeout(600);
    });
    const holdStop = async () => {
      await toStop(pg);
      const b = await pg.locator('[data-testid=stop]').boundingBox();
      await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await pg.mouse.down();
      await pg.waitForTimeout(1100);
      await pg.mouse.up();
      await pg.waitForURL(/replay/, { timeout: 30000 });
      await pg.waitForSelector('[data-testid=skip]', { timeout: 30000 });
      await pg.click('[data-testid=skip]');
      await pg.waitForSelector('[data-testid=to-name]', { timeout: 30000 });
      await pg.waitForTimeout(800);
    };
    const walkRow = (id) => pg.evaluate((wid) => new Promise((resolve) => {
      const req = indexedDB.open('chronicles');
      req.onsuccess = () => {
        const g = req.result.transaction('walk', 'readonly').objectStore('walk').get(wid);
        g.onsuccess = () => resolve(g.result ?? null);
      };
    }), id);
    await step('tabs audit U13, U14, audit 6: the first replay', async () => {
      await north(0.3, 0.5);
      // tend tabs audit 2: stopped from the bar on Chronicle's Map, the peek never says "Walk somewhere" or offers
      // Navigate before the replay comes: the walk that just ended is still this walk until Chronicle reads it.
      await pg.click('[data-testid=walk-minimize]');
      await pg.waitForSelector('[data-testid=recording-bar]', { timeout: 10000 });
      await tabTo(pg, 'chronicle');
      await h.mapUp(pg);
      await pg.waitForSelector('[data-testid=sheet-empty]', { timeout: 10000 });
      await pg.waitForTimeout(800);
      await watchPeek('/replay/');
      const sb = await pg.locator('[data-testid=bar-stop]').boundingBox();
      await pg.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
      await pg.mouse.down();
      await pg.waitForTimeout(1100);
      await pg.mouse.up();
      await pg.waitForURL(/replay/, { timeout: 30000 });
      const stopSeen = await peekSeen();
      check(stopSeen && stopSeen.nav === 0 && stopSeen.lines.every((l) => l === 'This walk is marked here when it ends'),
        `tend tabs audit 2: holding the bar's Stop on Chronicle's Map never shows the empty peek's Navigate or "Walk somewhere" before the replay (${JSON.stringify(stopSeen)})`);
      await pg.waitForSelector('[data-testid=skip]', { timeout: 30000 });
      await pg.click('[data-testid=skip]');
      await pg.waitForSelector('[data-testid=to-name]', { timeout: 30000 });
      await pg.waitForTimeout(800);
      // tabs audit U13: no big orange count on the card; new streets are a clause in its line.
      const loud = await pg.evaluate(() => [...document.querySelectorAll('div, span')]
        .filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
        .filter((e) => {
          const r = e.getBoundingClientRect();
          const hit = r.width && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return hit && (hit === e || e.contains(hit));
        })
        .filter((e) => { const cs = getComputedStyle(e); return parseFloat(cs.fontSize) >= 28 || cs.color === 'rgb(194, 65, 12)'; })
        .map((e) => e.textContent.trim()));
      const cardText = (await pg.locator('body').innerText()).replace(/\s+/g, ' ');
      check(loud.length === 0 && !/\b\d+ new streets?\b/.test(cardText), `tabs audit U13: the card has no large accent number (${JSON.stringify(loud)})`);
      // tabs audit U14: a quiet Not now beside naming.
      const notNow = await pg.locator('[data-testid=not-now]').count();
      const notNowBg = notNow ? await pg.locator('[data-testid=not-now]').evaluate((e) => getComputedStyle(e).backgroundColor) : '';
      check(notNow === 1 && (await pg.locator('[data-testid=not-now]').innerText()) === 'Not now' && notNowBg !== 'rgb(194, 65, 12)' && (await pg.locator('[data-testid=to-name]').count()) === 1,
        `tabs audit U14: the first replay's card has a quiet Not now, and Name it stays (${notNow}, ${notNowBg})`);
      // tabs audit audit 6: Back from the first replay goes to Chronicle, like Keep it (NV27).
      await pg.goBack();
      await pg.waitForURL((u) => u.pathname === `${BASE}/`, { timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      const path = new URL(pg.url()).pathname;
      check(path === `${BASE}/` && (await pg.locator('[data-testid=to-name]').count()) === 0 && (await pg.locator('[data-testid=tab-chronicle][aria-selected=true]').count()) === 1,
        `tabs audit audit 6: Back from the first replay goes to Chronicle, not the tab the walk began on (${path})`);
      const row = await walkRow(w.id);
      check(row && !row.open && row.title == null, 'tabs audit audit 6: the walk is kept, unnamed');
      if (path !== `${BASE}/`) {
        await pg.goto(url);
        await h.mapUp(pg);
        await pg.waitForSelector('[data-testid=home-sheet]');
      }
    });
    await step('tabs audit U8, U13, U15: Chronicle after a walk', async () => {
      // tend tabs audit 1: with a walk kept, opening the Map never draws the empty peek or its Navigate, even before its first read.
      if (await pg.locator('[data-testid=section-memories]').count()) {
        // A press on the selected Memories pill opens Contents (contents-pill): press it only when another section is up.
        if (await pg.locator('[data-testid=section-memories][aria-selected=false]').count()) await pg.click('[data-testid=section-memories]');
        await pg.waitForSelector('[data-testid=home-sheet]', { state: 'detached', timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(800);
        await watchPeek(null);
        await watchSheet();
        await pg.click('[data-testid=section-map]');
        await pg.waitForSelector('[data-testid=sheet-walks]', { timeout: 15000 });
        await pg.waitForTimeout(1500);
        // tend tabs T38 (criterion 3): with a walk finished, the plain peek's 76 from the first frame, as before.
        steadyMount(await sheetSeen(), 'with a walk finished', [76]);
        const mountSeen = await peekSeen();
        check(mountSeen && mountSeen.nav === 0 && mountSeen.lines.length === 0,
          `tend tabs audit 1: opening Chronicle's Map with a walk kept never shows the empty peek or its Navigate (${JSON.stringify(mountSeen)})`);
      } else check(false, 'tend tabs audit 1: the section bar has Memories');
      await h.mapUp(pg);
      await pg.waitForSelector('[data-testid=home-sheet]');
      await pg.waitForTimeout(2500);
      // tabs audit U15: a fit to one short walk stops around z15, not at street-sign zoom.
      const zoom = await pg.evaluate(() => Number(document.querySelector('[data-zoom]')?.getAttribute('data-zoom') ?? NaN));
      check(zoom > 10 && zoom <= 15.05, `tabs audit U15: Chronicle's fit to a single walk caps its zoom at z15 (z${zoom})`);
      // tabs audit U13: the peek has no "N walks · M places".
      const peekText = await pg.locator('[data-testid=sheet-drag]').innerText();
      check(!/\b\d+ (walk|walks|place|places)\b/.test(peekText), `tabs audit U13: Chronicle's peek carries no counts (${JSON.stringify(peekText)})`);
      // tabs audit U8: a Walks | Days switch in the header at every height.
      const both = async (size) => {
        const head = await pg.locator('[data-testid=sheet-drag]').boundingBox();
        const out = [];
        for (const id of ['sheet-walks', 'sheet-days']) {
          const b = await pg.locator(`[data-testid=${id}]`).boundingBox().catch(() => null);
          out.push(b && b.y >= head.y && b.y + b.height <= head.y + head.height + 1 ? 'ok' : `${id}:${b && Math.round(b.y)}`);
        }
        check(out.every((x) => x === 'ok'), `tabs audit U8: at ${size}, the sheet's header has the Walks | Days switch (${out.join(', ')})`);
      };
      await both('peek');
      await drawerTo(pg, 'half', 'sheet-drag');
      await both('half');
      const rowsText = (await pg.locator('[data-testid=walk-row]').allInnerTexts()).join(' | ');
      check(rowsText && !/new streets?/.test(rowsText), `tabs audit U13: the walks list doesn't count new streets (${rowsText.replace(/\s+/g, ' ')})`);
      await drawerTo(pg, 'full', 'sheet-drag');
      await both('full');
      if (await pg.locator('[data-testid=sheet-days]').count()) {
        await h.mapUp(pg);
        await pg.click('[data-testid=sheet-days]');
        await pg.waitForTimeout(500);
        check((await pg.locator('[data-testid=day-row]').count()) >= 1 && (await pg.locator('[data-testid=sheet-walks]').count()) === 1,
          'tabs audit U8: the switch flips the open sheet between walks and days');
      }
      // tend tabs T38 (criterion 3): a later change of state still springs: Escape lowers the open sheet through the
      // heights between, never set at once.
      {
        const from = Math.round((await pg.locator('[data-testid=home-sheet]').boundingBox())?.height ?? 0);
        await watchSheet();
        await pg.keyboard.press('Escape');
        await pg.waitForTimeout(1000);
        const seen = await sheetSeen();
        const mid = seen.filter((f) => f.h > 78 && f.h < from - 2).length;
        check(from > 200 && mid >= 3 && Math.abs(seen[seen.length - 1].h - 76) <= 1,
          `tend tabs T38: lowered by Escape after the first read, the sheet springs from ${from} to 76 px through the heights between (${mid} frames between)`);
      }
      await drawerTo(pg, 'peek');
    });
    await step('tabs audit U14: Not now', async () => {
      // tabs audit U14: Not now keeps the walk unnamed and goes to Chronicle.
      await tabTo(pg, 'navigate');
      await pg.waitForSelector('[data-testid=start]');
      await pg.waitForTimeout(800);
      await pg.click('[data-testid=start]');
      await pg.waitForURL(/\/walk/, { timeout: 15000 });
      await pg.waitForSelector('[data-testid=walk-actions]');
      const second = await openWalk(pg);
      await north(0.5, 0.8);
      await holdStop();
      await pg.click('[data-testid=not-now]');
      await pg.waitForURL((u) => u.pathname === `${BASE}/`, { timeout: 5000 }).catch(() => {});
      await pg.waitForTimeout(1000);
      const row = second && await walkRow(second.id);
      check(new URL(pg.url()).pathname === `${BASE}/` && (await pg.locator('[data-testid=section-memories][aria-selected=true]').count()) === 1 && row && row.title == null && !row.open,
        `tabs audit U14, RM3: Not now goes to Chronicle's Memories and leaves the walk unnamed (${pg.url()}, ${row && row.title})`);
    });
    await step('fix home-indicator 2: the page covers the whole screen, so iOS reports the home-indicator inset', async () => {
      // Without viewport-fit=cover every env() inset is 0 and the bottom bars sat in the home-indicator strip (Nov 12).
      // Chromium's env() is 0 either way, so the inset itself is checked on the owner's phone.
      const content = await pg.evaluate(() => document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '');
      check(/viewport-fit=cover/.test(content) && /width=device-width/.test(content), `fix home-indicator 2: the viewport is cover (${content})`);
    });
    await step('fix memories-weird-state: a pinch-zoom leaves the tab bar alone', async () => {
      // iOS Safari reports the visual viewport as window.innerWidth/innerHeight, halved under a 2x pinch (a photo in
      // the viewer). A resize measured then made the bottom and right insets half the screen: the tab bar grew to
      // half its height, its three tabs squeezed into one point, and Memories' list into nothing, until a reload.
      const bar = () => pg.evaluate(() => {
        const wrap = document.querySelector('[data-testid=tab-bar-wrap]')?.getBoundingClientRect();
        const tabs = ['chronicle', 'explore', 'navigate'].map((t) => document.querySelector(`[data-testid=tab-${t}]`)?.getBoundingClientRect().width ?? 0);
        return { h: Math.round(wrap?.height ?? 0), tabs: tabs.map(Math.round) };
      });
      const before = await bar();
      await pg.evaluate(() => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        // Kept, so the zoom's end puts the real viewport back (audit 2: a bare delete left them undefined).
        window.__realViewport = { w: Object.getOwnPropertyDescriptor(window, 'innerWidth'), h: Object.getOwnPropertyDescriptor(window, 'innerHeight') };
        Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => Math.round(w / 2) });
        Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => Math.round(h / 2) });
        window.dispatchEvent(new Event('resize'));
        window.visualViewport?.dispatchEvent(new Event('resize'));
      });
      await pg.waitForTimeout(600);
      const zoomed = await bar();
      // The zoom ends as iOS ends it: the viewport is whole again, and only the visual viewport says so.
      await pg.evaluate(() => {
        Object.defineProperty(window, 'innerWidth', window.__realViewport.w);
        Object.defineProperty(window, 'innerHeight', window.__realViewport.h);
        window.visualViewport?.dispatchEvent(new Event('resize'));
      });
      await pg.waitForTimeout(300);
      const after = await bar();
      const whole = await pg.evaluate(() => window.innerWidth > 300 && window.innerHeight > 500);
      check(whole && before.h > 0 && before.h < 120 && [zoomed, after].every((s) => s.h === before.h && s.tabs.every((t) => t >= 100)),
        `fix memories-weird-state: a pinch-zoom's resize leaves the tab bar's height and its three tabs' widths as they were (${JSON.stringify({ whole, before, zoomed, after })})`);
      // The same insets set Navigate's ready bar at rest (BAR_H + the bottom inset): the owner found it stuck
      // half open after tapping the stacked icons (Nov 11). Measured after the zoom, where the old insets stayed.
      await tabTo(pg, 'navigate');
      await pg.waitForSelector('[data-testid=ready-bar]');
      await pg.waitForTimeout(800);
      const ready = await pg.evaluate(() => Math.round(document.querySelector('[data-testid=ready-bar]')?.getBoundingClientRect().height ?? 0));
      check(ready > 0 && ready < 200,
        `fix memories-weird-state: after a pinch-zoom's resize, Navigate's ready bar rests at its own height, never half the screen (${ready} px)`);
    });
    await c.close();
}

module.exports = {
  name: 'tabs',
  covers: [
    'src/app/(tabs)/**',
    'src/app/_layout.tsx',
    'src/app/walk.tsx',
    'src/app/replay/**',
    'src/components/{RecordingBar,OpenWalk,HomeSheet,MomentBar,StartSettings,SafeInsets,SafeInsets.web}.tsx',
    'src/components/webStyles.web.ts',
    'src/lib/{walkNav,walkGate,memoGate,recordingBar,startPlan,useStartWalk,launchRoute,safeInsets}.ts',
  ],
  run,
};
