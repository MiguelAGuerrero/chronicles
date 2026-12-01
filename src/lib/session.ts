// @layer shell
import { db } from './db';
import { newId } from './id';
import { pastLines } from './pastLines';
import { deletions } from './deletion';
import { dropEmpty } from './emptyWalk';
import { clearNav, clearWayBack } from './nav/store';
import { journeyPlans } from './outing/plans';
import { notifier } from './notify';
import { endToWrite } from './quietEnd/core';
import { recorder } from './recorder';
import type { Walk } from './types';
import { notifyWalkChanged } from './walkEvents';

/**
 * The walk lifecycle, in one place so every screen goes through the same
 * guards: one open walk at a time, start and stop never re-entered, and an
 * open walk re-attached at launch rather than when a screen happens to mount.
 */

let starting: Promise<{ walk: Walk; warning?: string }> | null = null;
let stopping: Promise<void> | null = null;

/** Starts a walk, or returns the one already open. Throws RecorderError. */
export function startWalk(): Promise<{ walk: Walk; warning?: string }> {
  if (!starting) {
    starting = (async () => {
      const open = await db.getOpenWalk();
      if (open) return { walk: open };
      const id = newId();
      // Updates start before the row exists; the task drops the few fixes
      // that arrive in between rather than writing to a missing walk.
      const { warning } = await recorder.start(id);
      const walk: Walk = {
        id, started_at: Date.now(), ended_at: null, title: null, epilogue: null, open: true, area: null, snapped_build: null,
      };
      try {
        await db.createWalk(walk);
      } catch (e) {
        await recorder.stop().catch(() => {});
        throw e;
      }
      // Marks scanned from the home belong to the next walk (S11); a failure leaves them for the one after.
      // The keeper above the tabs picks it up (NV8).
      void notifyWalkChanged();
      return { walk, warning };
    })().finally(() => {
      starting = null;
    });
  }
  return starting;
}

/**
 * Closes the walk: the end time is written first, so a batch delivered late
 * or an app killed mid-stop can never extend it. Streets are derived later,
 * behind the replay's first beat.
 */
export function stopWalk(walkId: string, endAt?: number): Promise<void> {
  if (!stopping) {
    stopping = (async () => {
      const at = Date.now();
      // End it writes where the walk went quiet (QE5, decision 0272); a pause still open ends at the hold, and the time
      // past the end counts nowhere (`pausedMs` clips at the end).
      // A walk already closed (a Stop retried after the recorder failed) keeps its end (tend walk-screen 17).
      await db.updateWalk(walkId, { ended_at: endToWrite(await db.getWalk(walkId), endAt, at), open: false });
      await db.endPause(walkId, at);
      // The plan of a journey it carried goes first (OJ48), so a recorder that fails to stop leaves no town's name behind.
      await journeyPlans.clear().catch(() => {});
      await recorder.stop();
      void notifyWalkChanged();
      void notifier.pauseEnded(walkId);
      void notifier.walkEnded(walkId);
      // Navigation ends with the walk (N10).
      await clearNav().catch(() => {});
      // So does the spot chosen with Walk back here (DW7).
      await clearWayBack().catch(() => {});
      // Its line joins Where I've been (WB8, WB14); a failure leaves it for the layer to prepare.
      void pastLines.build(walkId).catch(() => {});
    })().finally(() => {
      stopping = null;
    });
  }
  return stopping;
}

/**
 * Ends the walk the way every stop does (EW1, EW7): closes it, then drops it if it holds nothing, so the replay is
 * skipped and Undo is offered. `leaves` says the caller changes screen right after: that one route change must not
 * store the drop (EW8). A walk that could not be read stays and plays its replay (EW10).
 */
export async function endWalk(walkId: string, o: { leaves: boolean; endAt?: number }): Promise<{ dropped: boolean }> {
  // The hold, before the walk's end is written: a pause closed by this Stop is not counted, one before it is, wherever
  // End it moved the end (EW5; forgotten-stop audit 6).
  const heldAt = Date.now();
  await stopWalk(walkId, o.endAt);
  const dropped = await dropEmpty(walkId, { heldAt });
  if (dropped && o.leaves) deletions.holdNextFlush();
  return { dropped };
}

/**
 * Pauses the walk: the pause is written first, then recording stops, so no
 * position is recorded while paused and the paused time does not count. A
 * phone reminds the walker later if the pause runs long (asking for
 * permission at the first pause, without holding the pause up).
 */
export async function pauseWalk(walkId: string): Promise<void> {
  // Asked first, still inside the tap: a browser refuses a prompt that comes too late (audit 5).
  notifier.ask('pause').catch(() => {});
  await db.startPause(walkId, Date.now());
  await recorder.stop();
  void notifyWalkChanged();
  notifier.pauseStarted(walkId).catch(() => {});
}

/**
 * Picks recording back up, then ends the pause. Location permission is asked
 * for again (a one-time grant can lapse during a long pause); if it is
 * refused, this throws and the walk stays paused.
 */
export async function resumeWalk(walkId: string): Promise<void> {
  await recorder.start(walkId);
  await db.endPause(walkId, Date.now());
  void notifyWalkChanged();
  void notifier.pauseEnded(walkId);
}

/**
 * Starts recording again for an open walk whose recorder stopped against the walker's
 * intent (location denied, then allowed in Settings). Location is asked for again, as
 * `resumeWalk` asks; the recorder's own status says whether it worked. Throws RecorderError.
 */
export async function restartRecording(walkId: string): Promise<void> {
  await recorder.start(walkId);
}

/** Whether a walk is paused right now. */
export async function isPaused(walkId: string): Promise<boolean> {
  return (await db.getPauses(walkId)).some((p) => p.ended_at == null);
}

/**
 * At launch or reload: re-attaches the recorder to an open walk, unless the
 * walk was left paused. Returns it, if any.
 */
export async function reconcileOpenWalk(): Promise<Walk | null> {
  const open = await db.getOpenWalk();
  if (!open) {
    if (recorder.isRecording()) await recorder.stop();
    return null;
  }
  const paused = await isPaused(open.id);
  // After a relaunch the recorder's own flag is false even if the OS kept
  // updates running through the pause; stop checks with the OS itself.
  if (paused) await recorder.stop();
  if (!paused && !recorder.isRecording()) await recorder.resume(open.id);
  return open;
}
