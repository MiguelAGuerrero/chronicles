import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BLOCKED_LINE, blockedAction, exploreBanner, findYou, refusalLifted, type PermissionSeen } from '../../atlas/findYou';
import { OPEN_SETTINGS_LABEL } from '../../locate/pagePosition';

// tend explore 8 (decision 0172, O6 and O20): with no fix, Explore showed Locate at the map's edge and Find me in the
// empty card, the same crosshair twice; after a refusal Find me stayed under the notice, a button that could only be
// refused again until location was turned on. One way to find you: the edge Locate steps aside while the card offers
// Find me, and after a refusal Find me waits until the permission changes.

const seen = (state: PermissionSeen['state'], changes = 0): PermissionSeen => ({ state, changes });

test('tend explore 8: with no fix and no refusal the card offers Find me, and the edge Locate steps aside', () => {
  assert.deepEqual(findYou({ cardEmpty: true, refused: null, permission: seen('prompt') }), { findMe: true, edgeLocate: false, blocked: false });
  assert.deepEqual(findYou({ cardEmpty: true, refused: null, permission: seen('unknown') }), { findMe: true, edgeLocate: false, blocked: false });
});

test('tend explore 8: with areas in the row there is no Find me, and the edge Locate is the way back to you', () => {
  assert.deepEqual(findYou({ cardEmpty: false, refused: null, permission: seen('granted') }), { findMe: false, edgeLocate: true, blocked: false });
});

test('tend explore 8: after a refusal Find me waits while the permission is as it was refused', () => {
  const r = findYou({ cardEmpty: true, refused: 0, permission: seen('denied', 0) });
  assert.equal(r.findMe, false, 'no Find me under the refusal');
  // No permission API (some browsers): nothing ever says it changed, so Find me stays withheld; the edge Locate stays.
  assert.equal(findYou({ cardEmpty: true, refused: 0, permission: seen('unknown', 0) }).findMe, false);
});

test('tend explore 8: the refusal\'s own change to "denied" never brings Find me back', () => {
  // The browser may report prompt -> denied just after the refusal is heard: a change, but still denied.
  assert.equal(findYou({ cardEmpty: true, refused: 0, permission: seen('denied', 1) }).findMe, false);
});

test('tend explore 8: once the permission changes from how it was refused, Find me comes back and the edge Locate steps aside', () => {
  assert.deepEqual(findYou({ cardEmpty: true, refused: 0, permission: seen('granted', 1) }), { findMe: true, edgeLocate: false, blocked: false });
  // Reset to ask again (a browser's "Reset permission"): Find me is worth a tap again.
  assert.deepEqual(findYou({ cardEmpty: true, refused: 2, permission: seen('prompt', 3) }), { findMe: true, edgeLocate: false, blocked: false });
});

// tend explore audit 8 (auditor 1, ux 1): after a refusal the edge Locate came back, a control that could only be refused
// again while the browser or the phone holds "denied". While location is blocked neither way shows; the edge Locate stays
// where a tap may still ask (a prompt dismissed, no permissions API).
test('tend explore audit 8: refused and the permission reading "denied": no Find me and no edge Locate', () => {
  assert.deepEqual(findYou({ cardEmpty: true, refused: 0, permission: seen('denied', 0) }), { findMe: false, edgeLocate: false, blocked: true });
  assert.deepEqual(findYou({ cardEmpty: true, refused: 0, permission: seen('denied', 1) }), { findMe: false, edgeLocate: false, blocked: true });
});

test('tend explore audit 8: refused while a tap may still ask ("prompt", "unknown"), the edge Locate stays', () => {
  assert.deepEqual(findYou({ cardEmpty: true, refused: 0, permission: seen('prompt', 0) }), { findMe: false, edgeLocate: true, blocked: false });
  assert.deepEqual(findYou({ cardEmpty: true, refused: 0, permission: seen('unknown', 0) }), { findMe: false, edgeLocate: true, blocked: false });
});

test('tend explore audit 8: never blocked without a refusal, or with areas in the row', () => {
  assert.equal(findYou({ cardEmpty: true, refused: null, permission: seen('denied') }).blocked, false);
  assert.deepEqual(findYou({ cardEmpty: false, refused: 0, permission: seen('denied') }), { findMe: false, edgeLocate: true, blocked: false });
});

// tend explore audit 9 (ux 2; the owner, in person, Nov 14, during the review: "Say where to turn it on"): while location
// is blocked the empty card's line is the refusal's own sentence. A phone has no browser: its line names Settings, as the
// phone's own notice does.
test('tend explore audit 9: the blocked card says where to turn location on, in the owner\'s words on the web', () => {
  assert.equal(BLOCKED_LINE.web, 'Location is off. Turn it on in your browser’s or your phone’s settings to see the areas around you.');
  assert.equal(BLOCKED_LINE.native, 'Location is turned off for Chronicles. Turn it on in Settings to see the areas around you.');
});

// tend explore audit 10 (auditor 2, ux 3): allowed afterwards, Find me came back under the refusal's stale "Location is
// off" notice: only its ✕ or a fix cleared it. A permission that leaves "denied" (or changes from how it was refused to
// anything but "denied") ends the refusal, and its notice goes with it.
test('tend explore audit 10: a change to an answer that is not "denied" lifts the refusal', () => {
  assert.equal(refusalLifted({ state: 'denied', changes: 1 }, 'granted'), true);
  assert.equal(refusalLifted({ state: 'denied', changes: 1 }, 'prompt'), true, 'a reset to ask again');
  assert.equal(refusalLifted({ state: 'prompt', changes: 0 }, 'granted'), true);
});

test('tend explore audit 10: the refusal\'s own change to "denied", the same answer again, or the first reading lift nothing', () => {
  assert.equal(refusalLifted({ state: 'prompt', changes: 0 }, 'denied'), false);
  assert.equal(refusalLifted({ state: 'denied', changes: 2 }, 'denied'), false);
  assert.equal(refusalLifted(null, 'granted'), false);
});

// tend walk-screen audit 10 (the review's ux 3; the owner, in person, Nov 14, adding to 0172's O6/O20 answer: "Card
// only on Explore"): while Explore's empty card says location is blocked, a refusal's banner said it again over it. On
// Explore the card alone says it; a fault keeps its banner, and the walk and the other screens keep theirs.
test('tend walk-screen audit 10: Explore raises no refusal banner while its card says location is blocked', () => {
  const refusal = { message: 'Location is off for this site.', tone: 'info' as const };
  const fault = { message: 'Something broke', tone: 'error' as const };
  assert.equal(exploreBanner(refusal, true), null);
  assert.equal(exploreBanner(refusal, false), refusal);
  assert.equal(exploreBanner(fault, true), fault);
  const untoned: { message: string; tone?: 'info' | 'error' } = { message: 'No tone' };
  assert.equal(exploreBanner(untoned, true), untoned, 'no tone is a fault');
  assert.equal(exploreBanner(null, true), null);
  const src = readFileSync(join(__dirname, '../../../app/(tabs)/explore.tsx'), 'utf8');
  assert.match(src, /const error = exploreBanner\(walkStart\.error \?\? locError, finding\.blocked\);/, 'Explore draws its banner through it');
});

// tend explore T78 (the owner's yes in person, Dec 2, "Open Settings on the card (Recommended)"): on a phone the blocked
// card said "Turn it on in Settings" and had no way there: the quiet notice with Open Settings is hidden while the card
// says it (audit 10 of walk-screen), so the phone's way to turn location on was not on the screen (YH4). The phone's card
// carries Open Settings under its line, the app's own words (`OPEN_SETTINGS_LABEL`, as the walk planner's does); a web page
// cannot open a browser's settings, so its card stays words only. The edge Locate stays as `findYou` has it.
test('tend explore T78: the blocked card offers Open Settings on a phone and nothing on the web', () => {
  assert.equal(blockedAction('native'), 'settings');
  assert.equal(blockedAction('web'), null);
  assert.equal(OPEN_SETTINGS_LABEL, 'Open Settings', 'the words are the existing ones');
});

test('tend explore T78: Explore draws the button under the blocked card\'s line, opening the phone\'s Settings', () => {
  const src = readFileSync(join(__dirname, '../../../app/(tabs)/explore.tsx'), 'utf8');
  const card = src.slice(src.indexOf('<Text style={styles.emptyText}>{BLOCKED_LINE['));
  const blocked = card.slice(0, card.indexOf('</View>'));
  assert.match(blocked, /blockedAction\(Platform\.OS === 'web' \? 'web' : 'native'\) === 'settings' \? <Button testID="atlas-blocked-settings" label=\{OPEN_SETTINGS_LABEL\} variant="secondary" onPress=\{\(\) => void Linking\.openSettings\(\)\} \/> : null/);
});

test('tend explore T78: the edge Locate stays as it was: blocked hides it with an empty card only', () => {
  const denied = seen('denied', 1);
  assert.deepEqual(findYou({ cardEmpty: true, refused: 1, permission: denied }), { findMe: false, edgeLocate: false, blocked: true });
  assert.deepEqual(findYou({ cardEmpty: false, refused: 1, permission: denied }), { findMe: false, edgeLocate: true, blocked: false }, 'areas listed: the edge Locate is the way back to the words');
});

// tend explore audit 59 (ux-reviewer 1, medium, WCAG 4.1.3 Status Messages): after a refusal the blocked card replaced Find me
// and its words with no notice raised, so a screen reader heard nothing. The card is a polite live region on a phone (as the
// town note's is; the web's refusal is already said by its own polite region, so not twice), and iOS, which ignores live
// regions, is told the card's words once when the card turns blocked: the existing words, from an effect, not a state setter.
test('tend explore audit 59: the blocked card is a polite live region on a phone, and iOS is told its words once', () => {
  const src = readFileSync(join(__dirname, '../../../app/(tabs)/explore.tsx'), 'utf8');
  const card = src.slice(src.indexOf('<Text style={styles.emptyText}>{BLOCKED_LINE['));
  const open = src.slice(0, src.indexOf('<Text style={styles.emptyText}>{BLOCKED_LINE[')).split('\n').slice(-3).join('\n');
  assert.match(open, /<View style=\{styles\.empty\} testID="atlas-empty" accessibilityLiveRegion=\{Platform\.OS === 'web' \? undefined : 'polite'\}>/);
  assert.ok(card.length > 0);
  assert.match(src, /useEffect\(\(\) => \{\n\s+if \(finding\.blocked && Platform\.OS === 'ios'\) AccessibilityInfo\.announceForAccessibility\(BLOCKED_LINE\.native\);\n\s+\}, \[finding\.blocked\]\);/);
});
