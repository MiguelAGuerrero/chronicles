// @layer core
import { REPLAY_RHYTHM as R } from '../motionTokens';

/**
 * How long a card waits for an edited video's size before playing it as it is: once the size is known the video is
 * shown through another view, and a video already playing would be cut off by the change.
 */
export const SIZE_WAIT_MS = R.mediaSizeWait;

/**
 * Whether the stage should wait for a memo or video (replay-rhythm audits 20,
 * 23): the plan gives a medium a slot as long as its kept length, but the
 * player may start late (loading, sound refused then retried muted, a tap
 * from the viewer) or run longer than stored. While a started medium is
 * behind its slot, or not finished when the slot ends, the stage waits, up to
 * its own length (at least the camera's 30 s cap); one that never starts is
 * waited for briefly, then left to its play button.
 */
export function mediaWait(o: {
  /** The plan says it is playing now. */
  inSlot: boolean;
  /** Its slot is over (or the viewer started it by hand and it plays on). */
  slotOver: boolean;
  started: boolean;
  ended: boolean;
  /** How far the player is behind where the slot says it should be. */
  behindMs: number;
  /** How long the stage has already waited for it. */
  waitedMs: number;
  lenMs: number;
  /** How long its position has not moved while it should have (a file that won't play). */
  stalledMs?: number;
}): boolean {
  if (o.ended || (!o.inSlot && !o.slotOver)) return false;
  if (startGaveUp({ started: o.started, waitedMs: o.waitedMs, stalledMs: o.stalledMs ?? 0 })) return false;
  if (!o.started) return true;
  if (o.waitedMs >= Math.max(o.lenMs, R.mediaMaxWait)) return false;
  return o.slotOver || o.behindMs > R.mediaLag;
}

/**
 * Whether the stage has stopped waiting for a medium that has not shown itself (VL6): one that has stood where it is for
 * `mediaStartWait` (a file that won't play, or a web video whose `play` event came before any data), or that never started
 * in that long. The two rules `mediaWait` reads, as one function.
 */
export function startGaveUp(o: { started: boolean; waitedMs: number; stalledMs: number }): boolean {
  return o.stalledMs >= R.mediaStartWait || (!o.started && o.waitedMs >= R.mediaStartWait);
}

/** What the stage keeps about one medium while it might wait for it. */
export interface WaitBook {
  waited: number;
  stalled: number;
  lastPos: number;
  last: number;
}

/**
 * One check of a medium (audit 32): how long the stage has waited for it,
 * and how long it has stood still while it should be playing, which resets
 * the moment it moves again (paused by hand, then played again).
 */
export function trackWait(
  b: WaitBook,
  i: { t: number; pos: number; stopped: boolean; inSlot: boolean; slotOver: boolean; started: boolean; ended: boolean; planMs: number; lenMs: number },
): { book: WaitBook; wait: boolean; gaveUp: boolean } {
  const dt = Math.max(0, i.t - b.last);
  const moved = i.pos !== b.lastPos;
  const shouldMove = i.started && !i.stopped && !i.ended && (i.inSlot || i.slotOver);
  const stalled = moved ? 0 : shouldMove ? b.stalled + dt : b.stalled;
  const wait = mediaWait({ ...i, behindMs: Math.max(0, i.planMs - i.pos), waitedMs: b.waited, stalledMs: stalled });
  // The stage is on this medium and has stopped waiting for it: the card says so while no picture has shown (VL6).
  const gaveUp = !i.ended && (i.inSlot || i.slotOver) && startGaveUp({ started: i.started, waitedMs: b.waited, stalledMs: stalled });
  return { book: { waited: wait && !i.stopped ? b.waited + dt : b.waited, stalled, lastPos: i.pos, last: i.t }, wait, gaveUp };
}

/** The loading skeleton's glow: the two ends of its soft pulse, and the one tone with reduce motion (decision 0087). */
export const PULSE = { low: 0.55, high: 1, still: 0.75 } as const;

/**
 * The video card's field (video loading VL2, audit 5): a layer of the edge token at these opacities over the card's ground, so it
 * shows on the white frame a person sees it against (at least 40 levels off it at both ends and still), and its pulse spans about 14.
 * The skeleton's own `PULSE` is the memo's and the photo's old look and stays.
 */
export const FIELD_PULSE = { low: 0.2, high: 0.36, still: 0.28 } as const;

/** How often a card video's player reports its time, in seconds (0: never). Read only where it is used: a trimmed video ends by it (ME15), a phone's first picture can be told by it (VL3); the web's player never clears its timer, so no other card starts one (audit 1). */
export const timeUpdateSeconds = (trimmed: boolean, web: boolean): number => (trimmed || !web ? 0.1 : 0);

/** Whether a `<video>` tag has a picture drawn: still in the page, with data and a size. A tag that has gone, or a new one not loaded, has none (VL9, audit 2). */
export const tagDrawn = (t: { isConnected: boolean; readyState: number; videoWidth: number }): boolean => t.isConnected && t.readyState >= 2 && t.videoWidth > 0;

/** A `#rrggbb` as its three channels. */
export function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** A layer of colour `over` at opacity `alpha` standing on `under`, as it shows. */
export function blend(over: string, under: string, alpha: number): [number, number, number] {
  const a = hexRgb(over);
  const b = hexRgb(under);
  return [0, 1, 2].map((k) => Math.round(b[k] + (a[k] - b[k]) * alpha)) as [number, number, number];
}

/** How far apart two tones are on each channel, in levels of 255. */
export function channelGaps(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])];
}

/**
 * What a card has heard of one video (VL3). `firstFrame` is a view's `onFirstFrameRender`; `ready` is the player's
 * `readyToPlay`; `moved` its time moving; `ended` its end; `play` is the player saying it was asked to (on the web, before
 * any data) and `error` its failure.
 */
export type PictureEvent = 'firstFrame' | 'ready' | 'play' | 'moved' | 'ended' | 'error';

/**
 * Which view's first picture is on screen after `event` (VL3, VL9): `framed` is the name of the view whose picture was seen
 * (a card draws a plain view, and an edited video then a picture view, a new tag blank until its own load), `view` the one
 * the event is for or the one now drawn. The picture is on screen when `framed === view`, so a swap of views puts the
 * placeholder back with nothing to reset. `firstFrame` is a view's own and `ended` is real, so they show `view`. `ready` and
 * `moved` are the player's, not a view's: they show the first picture, and on the web they are all that can, since a late one
 * from the tag that has gone would show the new tag, still blank (the journey caught it: `canplay` heard a millisecond after
 * the swap); after a swap the web waits for the new view's own `firstFrame`. A phone's view attaches to a player already
 * drawing and may hear no first frame of its own (Android's is the player's, once), so there time moving shows it. `ready`
 * counts on the web only (there it is `canplay`, a frame drawable; on a phone it is before the first frame); `play` and
 * `error` never do.
 */
export function firstPicture(framed: string | null, event: PictureEvent, view: string, web: boolean): string | null {
  if (event === 'play' || event === 'error') return framed;
  if (event === 'firstFrame' || event === 'ended') return view;
  if (event === 'ready' && !web) return framed;
  return web ? framed ?? view : view;
}

/** Whether a player's time is past where its kept part starts: strictly, since a trimmed video reads its start before any data. */
export const movedPast = (timeS: number, startS: number): boolean => timeS > startS;

/**
 * What stands in a video's card (VL1, VL6): the placeholder until the first picture is on screen; the words when the stage has
 * stopped waiting and no picture has shown, which stop the pulse; nothing once it shows.
 */
export function videoStand(o: { shown: boolean; gaveUp: boolean }): { placeholder: boolean; words: boolean; pulse: boolean } {
  const words = !o.shown && o.gaveUp;
  return { placeholder: !o.shown, words, pulse: !o.shown && !words };
}
