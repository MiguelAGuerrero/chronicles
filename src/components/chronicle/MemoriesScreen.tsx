import { reactions } from '../../lib/reactions';
import { useReactions } from '../../lib/reactions/useReactions';
import { infoOf, type ReactionId } from '../../lib/reactions/core';
import type { LensGroup } from '../../lib/reactions/lens';
import { faced, facedAt, momentOf } from '../../lib/moment';
import { join } from '../../lib/join';
import { joinable, previousFor, type Refs } from '../../lib/join/rules';
import { quickActions, type SlotId } from '../../lib/journal/actions';
import { AddToThread } from '../threads/AddToThread';
import { ReactionsScreen } from '../reactions/ReactionsScreen';
import { LensScreen } from '../reactions/LensScreen';
import { reminders } from '../../lib/reminders';
import { landing, laterTarget, reminderMoments, walkAllowsLater } from '../../lib/reminders/lens';
import { KEEP_FAILED, WHEN_I_GET_THERE, goNote } from '../../lib/reminders/lines';
import { RemindersScreen } from '../reminders/RemindersScreen';
import type { Faced } from '../../lib/moment';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { JOURNAL_PAGE, journalMoments, journalPage, offersWayOut } from '../../lib/journal/page';
import type { MomentState } from '../../lib/useCaptures';
import { captureEdits } from '../../lib/captureEdits';
import { dayKey } from '../../lib/days';
import { FORGOT_TOAST, HIDDEN_TOAST, NOT_A_THREAD, fewerLike, fewerWord, withSaveNote } from '../../lib/resurface/copy';
import { hiddenItems } from '../../lib/resurface/hidden';
import { resurface } from '../../lib/resurface';
import { useResurface } from '../../lib/resurface/useResurface';
import type { PrefsChange } from '../../lib/resurface/prefs';
import type { MomentView, Thread } from '../../lib/resurface/types';
import { onRecallOpen, recallWaiting, takeRecallOpen } from '../../lib/discovery/recallCheck';
import { memoriesContents } from '../../lib/resurface/contentsStore';
import { chronicleSection } from '../../lib/resurface/sectionStore';
import { useOpenWalkInfo } from '../OpenWalk';
import { UndoToast } from '../UndoToast';
import { columnPills, holdCount } from '../../lib/space/sight';
import { useStore } from '../../lib/useStore';

import { showWalk } from '../../lib/walkNav';
import { CaptureViewer } from '../CaptureView';
import { Icon } from '../icons';
import { Button, theme } from '../ui';
import { Entry, type NoFix } from '../journal/Entry';
import { FOOT_GAP, JournalPage, type JournalPageHandle } from '../journal/JournalPage';
import { WayOut } from '../journal/WayOut';
import { LINE_REST_H, OpenLine, type OpenLineHandle } from '../journal/OpenLine';
import { Slip } from '../journal/Slip';
import { HiddenScreen } from './HiddenScreen';
import { MemoriesMenu } from './MemoriesMenu';
import { MemoryMenu } from './MemoryMenu';
import { ThreadScreen } from './ThreadScreen';
import { ThreadsRail } from './ThreadsRail';
import { closedWalks, fromLine, threadPool, wordsOf } from '../../lib/resurface/views';
import { threads } from '../../lib/threads';
import { answeringLine, headingOf, threadLine as ownThreadLine } from '../../lib/threads/lines';
import { removalDissolves } from '../../lib/threads/rules';
import { answeredBy } from '../../lib/threads/timeline';
import { useThreads } from '../../lib/threads/useThreads';
import { MyThreads, type MyThreadRow } from '../threads/MyThreads';
import { OwnThreadScreen } from '../threads/OwnThreadScreen';
import { ThreadMomentMenu } from '../threads/ThreadMomentMenu';
import { perfCount } from '../../lib/perfCount';

const TOAST_MS = 4200;
const stepIndex = (s: { index: number }) => s.index;
const NO_IDS: string[] = [];
const selectLoaded = (s: { loaded: boolean }) => s.loaded;

/** A moment kept in this sitting, as the page draws it before (or without) a read of the store (JN9). */
const viewOf = (c: Faced): MomentView => ({ id: c.id, t: c.t, kind: c.kind, walkId: c.walk_id, words: wordsOf(c), place: null, hasMedia: c.kind === 'text' ? true : !!c.file_path, capture: c });

/**
 * Chronicle's Memories as a journal (chronicle journal JN1-JN24, decision 0155): every kept moment as an entry on
 * one sheet in book order, a resurfaced moment as a slip on today's page, and the open line at the foot, where
 * writing is the capture. Threads, Hidden and the resurfacing choices are behind the contents button.
 */
export function MemoriesScreen() {
  // Counted for the e2e, so a walk minimized over Memories is seen to leave the page alone (tend tabs 17).
  perfCount('render:memories');
  const { state, feed, now: readAt, hidden: deletedIds } = useResurface();
  // The page's own clock (audit 11): the read's `now` is set when Memories comes to the front, and a page left open
  // would date a new entry against it (no "No location" after its minute, yesterday's heading past midnight).
  // It ticks only while Memories is in front: hidden under the walk or another tab it rendered the whole page twice
  // a minute for no one, and the read's own `now` is renewed when Memories comes back (performance review, Nov 18).
  const [tick, setTick] = useState(0);
  const isFocused = useIsFocused();
  useEffect(() => {
    if (!isFocused) return;
    const t = setInterval(() => setTick(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [isFocused]);
  const now = Math.max(readAt, tick);
  const index = useStore(resurface.store, stepIndex);
  const [limit, setLimit] = useState(JOURNAL_PAGE);
  // The contents' Threads (JN21): the Chronicle's threads and the owner's, off the page.
  const [threadsOpen, setThreadsOpen] = useState(false);
  // The slip's More also holds Relive it and Another (JN20).
  const [menuFromSlip, setMenuFromSlip] = useState(false);
  // The piece the open line is writing: drawn there, not on the page.
  const [writing, setWriting] = useState<string | null>(null);
  // The composer is open (JN47): the entry being written shows no Type sign of its own behind it.
  const [composing, setComposing] = useState(false);
  // Why a moment kept in this sitting has no place, when the line was told (JN5), and those moments themselves,
  // so they are drawn while the page is loading or could not be read (JN9).
  const [reasons, setReasons] = useState<Record<string, NoFix>>({});
  const [session, setSession] = useState<MomentView[]>([]);
  // The quick-action row (decision 0197): what Respond and Edit ask the viewer for, the entry Add to a thread is for, and what points at the last kept entry.
  const [intent, setIntent] = useState<'respond' | 'edit' | 'more' | undefined>(undefined);
  const [threading, setThreading] = useState<Faced | null>(null);
  const [pointed, setPointed] = useState<{ id: string; refs: Refs } | null>(null);
  const joins = useStore(join.store, (j) => j.pending);
  const pageRef = useRef<JournalPageHandle>(null);
  const [threadTerm, setThreadTerm] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  // More was opened from the sign on an entry's row: the eight at once (NY27).
  const [typeOnly, setTypeOnly] = useState(false);
  // The owner's threads (OT9-OT14): the one open, a moment's menu inside it, and the delete's confirm.
  const [ownId, setOwnId] = useState<string | null>(null);
  const [ownMenuFor, setOwnMenuFor] = useState<string | null>(null);
  // A kept Chronicle thread's own name, offered in the name field and never stored (audit 13); and one Keep at a time (audit 12).
  const [suggested, setSuggested] = useState<string | null>(null);
  const keeping = useRef(false);
  const { data: mine } = useThreads();
  // Another screen's "in a thread" asks for a thread to open (OT11): taken when this screen is shown, and while it is.
  useEffect(
    () =>
      threads.store.subscribe(() => {
        const id = threads.takeOpen();
        if (id) setOwnId(id);
      }),
    [],
  );
  // A reply linked after the viewer closed (a memo saved on its way out) is a moment Memories has not read yet (audit 8).
  useEffect(() => {
    let members = threads.store.get().data.members.length;
    return threads.store.subscribe(() => {
      const next = threads.store.get().data.members.length;
      if (next === members) return;
      members = next;
      void resurface.refresh();
    });
  }, []);
  const [viewing, setViewing] = useState<Faced[] | null>(null);
  // The moment's place on Chronicle's Map, from an opened moment's More or a thread's "…" (WM2, WM5): the one call the dateline makes.
  const showOnMap = (c: Faced) => {
    if (c.lat != null && c.lon != null) chronicleSection.showMoment([c.lon, c.lat]);
  };
  // A note's page is headed by the line Lately reads for it (note pages NP2; note-pages audit 2).
  const headsOf = (list: { id: string }[] | null): Map<string, string> | undefined => {
    if (!list) return undefined;
    const m = new Map<string, string>();
    for (const c of list) {
      const e = state.context[c.id];
      if (e?.state === 'done') m.set(c.id, e.line);
    }
    return m;
  };
  // The contents sheet's state lives in a store so the section bar's Memories pill can open it (contents-pill CPB2).
  const menuOpen = useStore(memoriesContents.store, (c) => c.open);
  const setMenuOpen = (on: boolean) => (on ? memoriesContents.open() : memoriesContents.close());
  const [hiddenOpen, setHiddenOpen] = useState(false);
  // Reactions in the contents (RX22-RX26): the list, a lens, and the lens's own viewer. Each is read fresh when shown.
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [groups, setGroups] = useState<LensGroup[] | null>(null);
  const [lens, setLens] = useState<ReactionId | null>(null);
  const [lensViews, setLensViews] = useState<MomentView[] | null>(null);
  const [lensAt, setLensAt] = useState<string | null>(null);
  // A moment waiting in the Undo window is left out of both (reactions audit 5).
  const readGroups = useCallback(() => {
    void reactions.groups(deletedIds).then(setGroups, () => setGroups([]));
  }, [deletedIds]);
  // A lens opened from a moment (RL2, RL3) is the whole lens; Back returns to where it was opened from, the Reactions
  // list only when it was opened there.
  const [lensFromList, setLensFromList] = useState(false);
  // Reminders in the contents (RA1-RA27): the list opened from it, the rows as they were read (by id, RA22), the row open
  // in the viewer and the order and set the viewer steps through (RA11), the row Back lands on (RA11), and whether a
  // destination is already saved, which When I get there would replace (RA25).
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [remindIds, setRemindIds] = useState<string[] | null>(null);
  const [remindFailed, setRemindFailed] = useState(false);
  const [remindAt, setRemindAt] = useState<string | null>(null);
  const [remindSnap, setRemindSnap] = useState<string[] | null>(null);
  const [landOn, setLandOn] = useState<string | null>(null);
  const [savedDest, setSavedDest] = useState(false);
  const remindPrev = useRef<string[] | null>(null);
  const remindShown = useRef<string | null>(null);
  const remindScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollRemind = useCallback((y: number) => remindScroll.current?.scrollTo({ y, animated: false }), []);
  // One line for the viewer's info line when the place could not be kept (reminders audit 1).
  const [remindNote, setRemindNote] = useState<string | null>(null);
  const readLens = useCallback((id: ReactionId) => {
    void reactions.lens(id, deletedIds).then((ms) => setLensViews(ms.map((m) => viewOf(faced(m)))), () => setLensViews([]));
  }, [deletedIds]);
  const openLens = (id: ReactionId, fromList = false) => {
    setLensFromList(fromList);
    setReactionsOpen(true);
    setLens(id);
    setLensViews(null);
    readLens(id);
  };
  // A reminder tapped with no walk open lands on Chronicle and opens its capture at once (NV13), as the map's
  // screen does; with a walk open, the walk screen opens it and this declines. Until the keeper knows, it declines.
  const [recalled, setRecalled] = useState<Faced[] | null>(null);
  const openInfo = useOpenWalkInfo();
  const openRef = useRef(openInfo);
  useEffect(() => {
    openRef.current = openInfo;
  });
  useEffect(
    () =>
      onRecallOpen((found) => {
        if (!openRef.current.known || openRef.current.walk) return false;
        setRecalled(found);
        router.navigate('/');
        return true;
      }),
    [],
  );
  // One waiting from a cold start: with a walk open it opens on the walk (audit 2), else here.
  useFocusEffect(
    useCallback(() => {
      let live = true;
      void Promise.resolve().then(() => {
        const asked = threads.takeOpen();
        if (live && asked) setOwnId(asked);
      });
      (async () => {
        const open = await resurface.openWalk();
        if (!live) return;
        if (open && (await recallWaiting().catch(() => false))) {
          showWalk();
          return;
        }
        const found = open ? [] : await takeRecallOpen().catch(() => [] as Faced[]);
        if (live && found.length) setRecalled(found);
      })().catch(() => {});
      return () => {
        live = false;
      };
    }, []),
  );
  const [toast, setToast] = useState<{ msg: string; change: PrefsChange } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const byId = useMemo(() => new Map(feed.moments.map((m) => [m.id, m])), [feed.moments]);
  // The owner's threads also show a moment of a walk still open (a reply made mid-walk); the feed never does (RM17).
  const inThreadById = useMemo(() => threadPool(state.moments, state.inOpenWalk, deletedIds), [state.moments, state.inOpenWalk, deletedIds]);
  const threadWalks = useMemo(() => closedWalks(state.walks), [state.walks]);
  // The reminders list (RA3, RA22): read when it is put in front of the walker (from the contents, on Try again, on Back
  // from the viewer) and never while it is in front, so a reminder that changes meanwhile changes nothing until then. What
  // is kept is the ids; each row is the moment's current view, so a delete's Undo window still takes it out at once (RA3).
  const viewsRef = useRef(inThreadById);
  const deletedRef = useRef(deletedIds);
  useEffect(() => {
    viewsRef.current = inThreadById;
    deletedRef.current = deletedIds;
  });
  const readReminders = useCallback((viewed?: string | null) => {
    reminders.read().then(
      (rs) => {
        // A newer read overtook this one: it writes nothing (RA10).
        if (!rs) return;
        const rows = reminderMoments(rs, [...viewsRef.current.values()], deletedRef.current, Date.now()).map((m) => m.id);
        const before = remindPrev.current;
        remindPrev.current = rows;
        setRemindFailed(false);
        setRemindIds(rows);
        if (viewed && before) setLandOn(landing(before, rows, viewed));
      },
      () => setRemindFailed(true),
    );
  }, []);
  const remindRows = useMemo(
    () => (remindIds ? remindIds.map((id) => inThreadById.get(id)).filter((m): m is MomentView => !!m) : null),
    [remindIds, inThreadById],
  );
  // The viewer steps through the order and the set the list had when its row was opened (RA11).
  const remindViews = useMemo(
    () => (remindSnap ? remindSnap.map((id) => inThreadById.get(id)).filter((m): m is MomentView => !!m) : null),
    [remindSnap, inThreadById],
  );
  const remindContext = remindIds ?? NO_IDS;
  useEffect(() => {
    if (remindContext.length) void resurface.contextFor(remindContext, deletedIds);
  }, [remindContext, deletedIds, state.version]);
  // When I get there is offered with no walk open (RA12, RA14); the viewer itself skips a moment with no fix. What it keeps, and
  // what the place is called, is one pure decision (`laterTarget`, reminders audit 2). The viewer stays up until the write
  // answers, and says so when it fails (reminders audit 1).
  const goLaterOk = walkAllowsLater({ walkOpen: !!openInfo.walk, walkKnown: openInfo.known });
  const goLater = (c: Faced) => {
    const target = laterTarget({
      walkOpen: !!openInfo.walk,
      walkKnown: openInfo.known,
      at: c.lat != null && c.lon != null ? [c.lon, c.lat] : null,
      context: state.context[c.id],
    });
    if (!target) return;
    setRemindNote(null);
    // The place is kept as Navigate's destination and nothing starts: only Start begins a walk (0121, DW3).
    void reminders.keepPlace({ at: target.at, label: target.label, kind: 'capture' }).then((ok) => {
      if (!ok) {
        setRemindNote(KEEP_FAILED);
        return;
      }
      setRemindAt(null);
      setRemindSnap(null);
      showWalk();
    });
  };
  // The reminders list is put away when Memories loses focus (another tab, Navigate after When I get there): coming back
  // shows the journal, never a stale list (RA22, RA26, reminders audit 5).
  useFocusEffect(
    useCallback(
      () => () => {
        setRemindersOpen(false);
        setRemindAt(null);
        setRemindSnap(null);
        setRemindNote(null);
      },
      [],
    ),
  );
  const pick = feed.order.length ? feed.order[index % feed.order.length] : null;
  const heroId = pick?.moment.id ?? null;
  // The top card showed this moment: kept, so the next open starts elsewhere (RM8).
  useEffect(() => {
    if (heroId) {
      void resurface.shown(heroId);
      void resurface.contextFor([heroId], deletedIds);
    }
  }, [heroId, deletedIds, state.version]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // The owner's threads, over the moments Memories knows (OT12): the latest moment first, no rank or count shown.
  const myRows = useMemo(() => {
    const rows = mine.threads.flatMap((t) => {
      const ms = mine.members.filter((m) => m.thread_id === t.id).map((m) => inThreadById.get(m.moment_id)).filter((m): m is MomentView => !!m);
      if (ms.length < 2) return [];
      const oldest = ms.reduce((o, m) => (m.t < o.t ? m : o));
      const latest = ms.reduce((o, m) => Math.max(o, m.t), 0);
      const h = headingOf({ name: t.name, place: oldest.place, t: oldest.t, words: oldest.words }, now);
      return [{ latest, row: { id: t.id, title: h.title, sub: h.sub, line: ownThreadLine(ms.length, oldest.t, now) } satisfies MyThreadRow }];
    });
    return rows.sort((a, b) => b.latest - a.latest).map((r) => r.row);
  }, [mine, inThreadById, now]);
  const own = ownId ? mine.threads.find((t) => t.id === ownId) ?? null : null;
  const ownMoments = own ? mine.members.filter((m) => m.thread_id === own.id).map((m) => inThreadById.get(m.moment_id)).filter((m): m is MomentView => !!m) : [];
  const ownMenuMoment = ownMenuFor ? inThreadById.get(ownMenuFor) ?? null : null;
  const thread = threadTerm ? feed.threads.find((t) => t.term === threadTerm) ?? null : null;
  // An open thread's moments are on screen: read their context too (MC6).
  const threadIds = thread ? thread.momentIds : NO_IDS;
  useEffect(() => {
    if (threadIds.length) void resurface.contextFor(threadIds, deletedIds);
  }, [threadIds, deletedIds, state.version]);
  // A lens's moments are on screen too: each arrives with its context line (RX24, MC6).
  const lensIds = useMemo(() => (lensViews ? lensViews.map((v) => v.id) : NO_IDS), [lensViews]);
  useEffect(() => {
    if (lensIds.length) void resurface.contextFor(lensIds, deletedIds);
  }, [lensIds, deletedIds, state.version]);
  const hidden = useMemo(() => hiddenItems(state.prefs, feed.moments), [state.prefs, feed.moments]);
  // A delete began: the lines of the walks it touches are read again, so none names the capture that is going (audit 9).
  useEffect(() => {
    if (!deletedIds.size) return;
    const walks = new Set(state.moments.filter((m) => deletedIds.has(m.id) && m.walkId).map((m) => m.walkId as string));
    resurface.dropContextOfWalks([...walks]);
  }, [deletedIds, state.moments]);
  // The page (JN1, JN2, JN8): the feed's moments and an open walk's, in book order; before a read, or when it
  // failed, what was kept in this sitting.
  const ready = state.status === 'ready';
  const moments = useMemo(
    () => join.mergedViews(ready ? journalMoments(feed.moments, state.inOpenWalk, deletedIds) : journalMoments(session, [], deletedIds), deletedIds),
    // `joins` is read so a stack shows at once, before the Undo window passes (SW9).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, feed.moments, state.inOpenWalk, deletedIds, session, joins],
  );
  const page = useMemo(() => journalPage(moments, now, limit, { slip: ready && !!pick }), [moments, now, limit, ready, pick]);
  // The context of the entries drawn, read once each (MC6); a failed read is asked again when the moments are.
  const drawn = useMemo(() => page.rows.flatMap((r) => (r.k === 'entry' ? [r.key] : [])).join(' '), [page.rows]);
  useEffect(() => {
    if (ready && drawn) void resurface.contextFor(drawn.split(' '), deletedIds);
  }, [ready, drawn, deletedIds, state.version]);

  const say = (msg: string, change: PrefsChange) => {
    if (timer.current) clearTimeout(timer.current);
    // A choice that could not be kept shows for now, and the toast says so (audit 10).
    setToast({ msg: withSaveNote(msg, change.saved), change });
    timer.current = setTimeout(() => setToast(null), TOAST_MS);
  };
  // The slip's moment was brought back by the app: its viewer's reactions stay plain words (RL4, steward 2).
  const [viewingSlip, setViewingSlip] = useState(false);
  const open = (m: MomentView, fromSlip = false, ask?: 'respond' | 'edit' | 'more') => {
    setIntent(ask);
    setViewingSlip(fromSlip);
    setViewing([m.capture]);
  };
  const relive = (m: MomentView) => router.push(m.walkId ? `/replay/${m.walkId}?ceremony=0` : `/day/${dayKey(m.t)}`);
  // The capture band (HC6-HC11): in front only while nothing is open over Memories, so opening a moment, a
  // menu, Relive or a replay mid-memo saves the memo first, and nothing plays over a recording.
  const bandFocused = isFocused && !viewing && !recalled && !lensAt && !remindAt && !menuFor && !ownMenuFor && !menuOpen;
  // A viewer opened mid-memo waits until the memo has stopped, so nothing plays over a recording (audit 8).
  const [memoOn, setMemoOn] = useState(false);
  // A moment kept from the band heads Lately at once, and gains its place when its fix comes (HC9).
  const onMoment = useCallback((c: Faced, state: MomentState) => {
    setSession((prev) => [...prev.filter((m) => m.id !== c.id), viewOf(c)]);
    if (state === 'kept' || state === 'placed') void resurface.refresh();
    else setReasons((prev) => ({ ...prev, [c.id]: state }));
  }, []);
  const onChanged = useCallback(() => {
    setTick(Date.now());
    void resurface.refresh();
  }, []);
  // What the line wrote or removed, in this sitting's own copy, so the page is whole before a read and when one fails (audit 6).
  const onWritten = useCallback((e: { momentId: string; pieceId: string }, body: string, format?: 'md') => {
    setSession((prev) => prev.map((m) => {
      if (m.id !== e.momentId) return m;
      // A page's write is Markdown, and the copy says so, or the sheet would draw its marks raw (fix journal-note-pages audit 6).
      const was = format ? { body, body_format: format } : { body };
      const pieces = m.capture.pieces.map((p) => (p.id === e.pieceId ? { ...p, ...was } : p));
      const capture = { ...m.capture, pieces, ...(m.capture.piece_id === e.pieceId ? was : null) };
      return { ...m, capture, words: wordsOf(capture) };
    }));
  }, []);
  const onDropped = useCallback((e: { momentId: string; pieceId: string }, gone: 'moment' | 'piece') => {
    setSession((prev) => (gone === 'moment'
      ? prev.filter((m) => m.id !== e.momentId)
      : prev.map((m) => (m.id === e.momentId ? { ...m, capture: { ...m.capture, pieces: m.capture.pieces.filter((p) => p.id !== e.pieceId) } } : m))));
  }, []);
  // A tap in the line brings today's foot into view (JN9, JN11).
  const toFoot = useCallback(() => pageRef.current?.toFoot(), []);
  // Something was kept from the line: from a thread, the threads or Hidden that means back to the page, which opens
  // at its foot, so what was kept is seen (audit 15). Not on the tap itself: the field must keep its focus.
  const onSeen = useCallback(() => {
    setThreadTerm(null);
    setOwnId(null);
    setThreadsOpen(false);
    setHiddenOpen(false);
    setReactionsOpen(false);
    setRemindersOpen(false);
    setLens(null);
    pageRef.current?.toFoot();
  }, []);
  // Every list scrolls its last entry clear above the open line (JN9), and messages sit above it (JN18).
  // The line grows by its status row while it is written in; the sheet's foot follows what it measures (ui 1).
  const [lineH, setLineH] = useState(LINE_REST_H);
  const clear = { paddingBottom: lineH + 24 };
  // Memories' own toast (Undo) goes in the band's column, above its pills, so the two never cover each other (audit 2).
  // It counts among the column's dark pills while Memories is in front (tend tabs audit 33).
  const toastUp = !!toast;
  useEffect(() => (bandFocused && toastUp ? holdCount(columnPills) : undefined), [bandFocused, toastUp]);
  const undoToast = toast ? (
    <View style={styles.toast} accessibilityLiveRegion="polite" testID="memories-toast">
          <Text style={styles.toastText}>{toast.msg}</Text>
          {toast.change ? (
            <Pressable
              testID="memories-undo"
              accessibilityRole="button"
              accessibilityLabel="Undo"
              style={styles.undoHit}
              onPress={() => {
                const change = toast.change;
                setToast(null);
                void resurface.undo(change);
              }}
            >
              <Text style={styles.undo}>Undo</Text>
            </Pressable>
          ) : null}
        </View>
  ) : null;
  const menuMoment = menuFor ? inThreadById.get(menuFor) ?? null : null;
  // A reminders row's menu is Open and Show on the map, nothing more (RA18b, reminders ui 3): no Reaction, Show less or Not this one.
  const remindMenu = remindersOpen && !!menuFor;
  // The moment's reactions: what Reaction in More shows and sets (RX10).
  const menuSet = useReactions(menuMoment?.id);
  const reactionsLoaded = useStore(reactions.store, selectLoaded);
  const walkOf = (m: MomentView) => (m.walkId ? state.walks[m.walkId] : undefined);
  // A reply says what it answers wherever it is listed (audit 1).
  const answerLine = (m: MomentView) => {
    const to = answeredBy(m.id, mine.links);
    const parent = to ? inThreadById.get(to) : undefined;
    return parent ? answeringLine({ place: parent.place, t: parent.t, walkLine: fromLine(walkOf(parent)) }, now) : null;
  };
  // What the row offers (decision 0197): Stack with previous only on the last entry kept in this sitting, while nothing
  // points at it and a moment from the same day, walk and place precedes it (SW5-SW8).
  const lastKept = useMemo(() => session.reduce<MomentView | null>((a, v) => (!a || v.t > a.t ? v : a), null), [session]);
  const lastKeptId = lastKept?.id ?? null;
  const writingEntry = writing ? moments.find((v) => v.capture.pieces.some((p) => p.id === writing))?.id ?? null : null;
  const pickedId = pick?.moment.id ?? null;
  const hiddenIds = hidden.moments;
  useEffect(() => {
    if (!lastKeptId) return;
    let alive = true;
    const mention = moments.some((v) => v.id !== lastKeptId && v.capture.pieces.some((p) => p.kind === 'text' && !!p.body && p.body.includes(lastKeptId)));
    void join.refs(lastKeptId, { hidden: hiddenIds.some((h) => h.id === lastKeptId), pick: pickedId === lastKeptId, mention }).then((refs) => {
      if (alive) setPointed({ id: lastKeptId, refs });
    }, () => {});
    return () => { alive = false; };
    // A reaction or a thread added since it was offered changes what points at it (audit 1): the menu and the sheet closing re-read it.
  }, [lastKeptId, moments, hiddenIds, pickedId, menuFor, threading]);
  const previousOf = (m: MomentView) => previousFor(moments.map((v) => momentOf(v.capture)), momentOf(m.capture));
  const actionsFor = (m: MomentView) => {
    const prev = m.id === lastKeptId && pointed?.id === m.id ? previousOf(m) : null;
    const ok = !!prev && joinable(momentOf(m.capture), { refs: pointed?.refs ?? {}, lastKept: lastKeptId, writing: writingEntry });
    return quickActions({ pieces: m.capture.pieces.length }, { joinable: ok });
  };
  const act = (m: MomentView, id: SlotId) => {
    if (id === 'react') { setMenuFromSlip(false); setTypeOnly(true); setMenuFor(m.id); }
    else if (id === 'respond') open(m, false, 'respond');
    else if (id === 'edit') open(m, false, 'edit');
    else if (id === 'thread') setThreading(m.capture);
    else {
      const prev = previousOf(m);
      if (prev) void join.join(momentOf(m.capture), prev).catch(() => {});
    }
  };
  const entry = (m: MomentView) => {
    const c = m.capture;
    return (
      <Entry
        moment={m}
        walk={m.walkId ? threadWalks[m.walkId] : undefined}
        context={state.context[m.id]}
        now={now}
        reason={reasons[m.id] ?? null}
        answering={answerLine(m)}
        writing={composing ? null : writing}
        onOpen={() => open(m)}
        onMap={c.lat != null && c.lon != null ? () => chronicleSection.showMoment([c.lon as number, c.lat as number]) : undefined}
        onWalk={(id) => router.push(`/replay/${id}?ceremony=0`)}
        onSign={() => lineRef.current?.react({ moment: c.id })}
        signOpen={typeOpen}
        onOpenRef={open}
        onLens={(id) => openLens(id)}
        actions={actionsFor(m)}
        onAction={(id) => act(m, id)}
        onOpenPiece={(pieceId) => open({ ...m, capture: facedAt(m.capture, pieceId) })}
        onTakeOut={(pieceId) => open({ ...m, capture: facedAt(m.capture, pieceId) }, false, 'more')}
      />
    );
  };
  const failedNotice = state.status === 'failed' ? (
    <View style={styles.quiet} testID="memories-failed">
      <Text style={styles.quietText}>Couldn’t read your moments.</Text>
      <Button label="Try again" variant="secondary" onPress={() => { setHiddenOpen(false); void resurface.load(); }} />
    </View>
  ) : null;
  // A journal with nothing kept offers one way out, to Explore, where the failed read would speak (FJ4, decision 0312).
  const wayOut = offersWayOut({ status: state.status, kept: moments.length, walkKnown: openInfo.known, walkOpen: !!openInfo.walk })
    ? <WayOut onOpen={() => router.navigate('/explore')} />
    : null;

  let body;
  if (own && ready) {
    body = (
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, clear]}>
        <OwnThreadScreen
          thread={own}
          moments={ownMoments}
          links={mine.links}
          walks={threadWalks}
          now={now}
          onBack={() => setOwnId(null)}
          onOpen={open}
          onWalk={(id) => router.push(`/replay/${id}?ceremony=0`)}
          onMore={(m) => setOwnMenuFor(m.id)}
          onRename={(name) => void threads.rename(own.id, name).catch(() => {})}
          onDelete={() => {
            // At once, with Undo (UC4): a thread can be brought back until the pill is closed.
            setOwnId(null);
            threads.deleteThread(own.id);
          }}
          momentById={(id) => inThreadById.get(id)}
          suggestion={suggested}
        />
      </ScrollView>
    );
  } else if (thread) {
    body = (
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, clear]}>
        <ThreadScreen
          thread={thread}
          moments={thread.momentIds.map((id) => byId.get(id)).filter((m): m is MomentView => !!m)}
          walks={state.walks}
          now={now}
          onBack={() => setThreadTerm(null)}
          onOpen={open}
          onWalk={(id) => router.push(`/replay/${id}?ceremony=0`)}
          onMore={(m) => { setMenuFromSlip(false); setTypeOnly(false); setMenuFor(m.id); }}
          onKeep={() => {
            // A tap copies the Chronicle's thread into one of the owner's; the Chronicle's own is untouched (OT19).
            // No name is kept for the owner: the Chronicle's is only offered in the name field (audit 13). One tap, one thread (audit 12).
            if (keeping.current) return;
            keeping.current = true;
            void threads.startThread(thread.momentIds).then((id) => {
              if (id) {
                setSuggested(thread.name);
                setThreadTerm(null);
                setOwnId(id);
              }
            }).catch(() => {}).finally(() => {
              keeping.current = false;
            });
          }}
          onRename={(name) => void resurface.rename(thread.term, name)}
          onRemove={() => {
            setThreadTerm(null);
            void resurface.removeThread(thread.term).then((change) => say(NOT_A_THREAD, change));
          }}
        />
      </ScrollView>
    );
  } else if (threadsOpen && ready) {
    body = (
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, clear]}>
        <View style={styles.threads} testID="threads-screen">
          <Pressable testID="threads-back" accessibilityRole="button" accessibilityLabel="Back to the journal" onPress={() => setThreadsOpen(false)} style={styles.back}>
            <Icon name="chevron-back" size={20} color={theme.ink} />
            <Text style={styles.backText}>Journal</Text>
          </Pressable>
          {feed.threads.length > 0 ? (
            <ThreadsRail threads={feed.threads} moments={byId} now={now} onOpen={(t: Thread) => setThreadTerm(t.term)} />
          ) : (
            <Text style={styles.hint} testID="threads-hint">Threads appear once you keep coming back to something.</Text>
          )}
          <MyThreads rows={myRows} onOpen={(id) => setOwnId(id)} />
        </View>
      </ScrollView>
    );
  } else {
    // The journal's page: drawn below, where the open line hands it the field to write in (JN28).
    body = null;
  }

  if (reactionsOpen && lens) {
    body = (
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, clear]}>
        <LensScreen
          reaction={infoOf(lens)}
          moments={lensViews}
          // Only a finished walk's replay is offered, as on the thread screens (reactions audit 10).
          walks={closedWalks(state.walks)}
          context={state.context}
          now={now}
          backTo={lensFromList ? 'reactions' : 'journal'}
          onBack={() => {
            setLens(null);
            setLensViews(null);
            if (lensFromList) readGroups();
            else setReactionsOpen(false);
          }}
          onOpen={(m) => setLensAt(m.id)}
          onWalk={(id) => router.push(`/replay/${id}?ceremony=0`)}
          onMore={(m) => { setMenuFromSlip(false); setTypeOnly(false); setMenuFor(m.id); }}
        />
      </ScrollView>
    );
  } else if (reactionsOpen) {
    body = (
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, clear]}>
        <ReactionsScreen groups={groups} onBack={() => setReactionsOpen(false)} onOpen={(id) => openLens(id, true)} />
      </ScrollView>
    );
  }

  if (hiddenOpen && state.status === 'ready') {
    body = (
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, clear]}>
        <HiddenScreen
          items={hidden}
          moments={byId}
          names={state.prefs.renames}
          now={now}
          onBack={() => setHiddenOpen(false)}
          onOpen={open}
          onMoment={(id) => void resurface.restoreMoment(id)}
          onThread={(term) => void resurface.restoreThread(term)}
          onWord={(term) => void resurface.restoreWord(term)}
        />
      </ScrollView>
    );
  }

  // The reminders list (RA2): opened from the contents, read when shown; Back is the journal. It starts at its top every
  // time (RA26: a fresh scroller each time it is opened), and Back from the viewer lands on the row beside one that left.
  if (remindersOpen && ready) {
    body = (
      <ScrollView key="reminders" ref={remindScroll} style={styles.scroll} contentContainerStyle={[styles.pad, clear]}>
        <RemindersScreen
          rows={remindRows}
          failed={remindFailed}
          walks={threadWalks}
          context={state.context}
          now={now}
          landOn={landOn}
          scrollTo={scrollRemind}
          onBack={() => setRemindersOpen(false)}
          onRetry={() => {
            setRemindFailed(false);
            setRemindIds(null);
            remindPrev.current = null;
            readReminders();
          }}
          onOpen={(m) => {
            // The viewer steps through the list as it is now, and never changes under the walker (RA11).
            setRemindSnap(remindIds ?? [m.id]);
            remindShown.current = m.id;
            setSavedDest(false);
            setRemindNote(null);
            setRemindAt(m.id);
          }}
          onWalk={(id) => router.push(`/replay/${id}?ceremony=0`)}
          onMore={(m) => { setMenuFromSlip(false); setTypeOnly(false); setMenuFor(m.id); }}
        />
      </ScrollView>
    );
  }

  // Reactions, reminders and a lens are sub-screens too: Contents leaves while they are up (reactions audit 4).
  const subScreen = ready && (reactionsOpen || remindersOpen || !!thread || !!own || threadsOpen || hiddenOpen);
  // Contents is on offer while the page is read and no sub-screen is up (CPB3); the pill reads it, and taking it back closes the sheet.
  useEffect(() => {
    memoriesContents.offer(ready && !subScreen);
    return () => memoriesContents.offer(false);
  }, [ready, subScreen]);
  const lineRef = useRef<OpenLineHandle>(null);
  const [typeOpen, setTypeOpen] = useState(false);
  const journal = (line: { field: ReactNode; writing: boolean; entryOpen: boolean }) => (
    <JournalPage
      ref={pageRef}
      rows={page.rows}
      more={page.more}
      now={now}
      onMore={() => setLimit((l) => l + JOURNAL_PAGE)}
      footPad={lineH + FOOT_GAP}
      notice={failedNotice ?? wayOut}
      // The reactions are read with the moments: marks that arrive after the sheet opens would move its entries (fix entry-jitter).
      loaded={state.status !== 'loading' && reactionsLoaded}
      entry={entry}
      field={line.field}
      onWrite={() => lineRef.current?.write()}
      writing={line.writing}
      focused={isFocused}
      slip={pick ? (
        <Slip
          pick={pick}
          context={state.context[pick.moment.id]}
          now={now}
          onOpen={() => open(pick.moment, true)}
          onMore={() => { setMenuFromSlip(true); setTypeOnly(false); setMenuFor(pick.moment.id); }}
        />
      ) : null}
    />
  );

  return (
    <View style={styles.screen} testID="memories">
      {/* First after the options button, so a screen reader reaches the band before the feed (HC8); drawn at the foot.
          Inside a thread or Hidden, after the screen, so its Back and heading come first (audit 9). */}
      {/* The open line owns the bar at the foot and the field; the page takes the field as its last line (JN28), and a
          screen with no page (a thread, the threads, Hidden) leaves it in the bar. */}
      <OpenLine ref={lineRef} inBar={body != null} onTypeOpen={setTypeOpen} onComposing={setComposing} focused={bandFocused} onChanged={onChanged} onMoment={onMoment} onWriting={setWriting} onWritten={onWritten} onDropped={onDropped} onRecording={setMemoOn} onFoot={toFoot} onSeen={onSeen} onHeight={setLineH} above={<>{undoToast}<UndoToast style={styles.undoInColumn} column={bandFocused} /></>}>
        {(line) => (line ? journal(line) : body)}
      </OpenLine>
      <MemoriesMenu
        open={menuOpen}
        off={state.prefs.off}
        onClose={() => setMenuOpen(false)}
        onThreads={() => {
          setMenuOpen(false);
          setReactionsOpen(false);
          setRemindersOpen(false);
          setThreadsOpen(true);
        }}
        onReactions={() => {
          setMenuOpen(false);
          setRemindersOpen(false);
          setLens(null);
          setGroups(null);
          setReactionsOpen(true);
          readGroups();
        }}
        // Reminders (RA1, RA22): read now, as the list is put in front of the walker, and not again while it is there.
        onReminders={() => {
          setMenuOpen(false);
          setReactionsOpen(false);
          setThreadsOpen(false);
          setHiddenOpen(false);
          setRemindFailed(false);
          setRemindIds(null);
          setLandOn(null);
          remindPrev.current = null;
          setRemindersOpen(true);
          readReminders();
        }}
        onHidden={() => {
          setMenuOpen(false);
          setReactionsOpen(false);
          setRemindersOpen(false);
          setHiddenOpen(true);
        }}
        // The sheet stays up as the switch flips, its thumb and note moving in place as in Layers (tend memories T54).
        onToggle={() => {
          void resurface.setOff(!state.prefs.off);
        }}
        onForget={() => {
          setMenuOpen(false);
          void resurface.forget().then((change) => say(FORGOT_TOAST, change));
        }}
      />
      <MemoryMenu
        open={!!menuMoment}
        onlyType={typeOnly}
        // The slip stays quiet: its More offers no Reaction (reactions audit 17).
        reaction={menuMoment && !menuFromSlip ? (remindMenu ? undefined : { set: menuSet, moment: menuMoment.id, onPick: (id) => void reactions.choose(menuMoment.id, id).catch(() => {}) }) : undefined}
        onClose={() => setMenuFor(null)}
        onLess={remindMenu ? undefined : () => {
          const id = menuFor;
          setMenuFor(null);
          if (id) {
            void resurface.less(id).then((change) => {
              const set = change.after.less.filter((t) => !change.before.less.includes(t));
              say(fewerLike(fewerWord(set, change.after.shown)), change);
            });
          }
        }}
        onHide={remindMenu ? undefined : () => {
          const id = menuFor;
          setMenuFor(null);
          if (id) void resurface.hide(id).then((change) => say(HIDDEN_TOAST, change));
        }}
        onOpen={() => {
          const m = menuMoment;
          setMenuFor(null);
          if (m) open(m, menuFromSlip);
        }}
        onMap={menuMoment && menuMoment.capture.lat != null && menuMoment.capture.lon != null ? () => {
          const c = menuMoment.capture;
          setMenuFor(null);
          chronicleSection.showMoment([c.lon as number, c.lat as number]);
        } : undefined}
        onRelive={menuFromSlip && menuMoment ? () => {
          const m = menuMoment;
          setMenuFor(null);
          relive(m);
        } : undefined}
        onAnother={menuFromSlip ? () => {
          setMenuFor(null);
          resurface.another();
        } : undefined}
      />
      <ThreadMomentMenu
        open={!!ownMenuMoment}
        onClose={() => setOwnMenuFor(null)}
        onOpen={() => {
          const m = ownMenuMoment;
          setOwnMenuFor(null);
          if (m) open(m);
        }}
        onMap={ownMenuMoment && ownMenuMoment.capture.lat != null && ownMenuMoment.capture.lon != null ? () => {
          const m = ownMenuMoment;
          setOwnMenuFor(null);
          showOnMap(m.capture);
        } : undefined}
        onRemove={() => {
          const m = ownMenuMoment;
          setOwnMenuFor(null);
          if (!m || !own) return;
          // At once, with Undo (UC6); a thread it ends leaves the screen until Undo or Close.
          if (removalDissolves(mine.members, own.id)) setOwnId(null);
          threads.removeFromThread(own.id, m.id);
        }}
      />
      {threading ? (
        <AddToThread
          moment={threading}
          onClose={() => setThreading(null)}
          onDone={(text, ok) => {
            setThreading(null);
            if (ok) threads.load().catch(() => {});
            setToast({ msg: ok ? 'Added to a thread' : text, change: null as never });
            timer.current = setTimeout(() => setToast(null), TOAST_MS);
          }}
        />
      ) : null}
      <CaptureViewer
        key={`memory:${viewing?.[0]?.id ?? 'none'}`}
        intent={intent}
        // A stack's tile opens the viewer on its own piece (decision 0197, SW12, SW21).
        startAt={viewing?.[0] ? { id: viewing[0].id, piece: viewing[0].piece_id } : null}
        captures={!memoOn && viewing ? viewing.map((v) => (v.piece_id ? v : inThreadById.get(v.id)?.capture ?? v)) : null}
        // From an entry, a thread or Hidden a reaction opens its lens (RL3); from the slip it is plain words (RL4).
        onLens={viewingSlip ? undefined : (id) => openLens(id)}
        onClose={() => {
          setViewing(null);
          // A reply made from the viewer is a new moment: Memories and the threads read again.
          void resurface.refresh();
          threads.load().catch(() => {});
        }}
        thread={own ? { id: own.id, name: own.name } : null}
        heads={headsOf(viewing)}
        remind
        onSaveEdit={async (c, patch) => {
          await captureEdits.save(c, patch);
          resurface.patch(c.id, patch, c.piece_id);
        }}
        onSaveNote={(c, body) => resurface.saveNote(c, body)}
        onShowOnMap={showOnMap}
      />
      {/* A lens's moment (RX25): the viewer steps through the lens in its order, with no position; Back is the lens. */}
      <CaptureViewer
        key={`lens:${lens ?? ''}:${lensAt ?? 'none'}`}
        captures={!memoOn && lensAt && lensViews ? lensViews.map((v) => v.capture) : null}
        startAt={lensAt ? { id: lensAt } : null}
        position={false}
        // The lens it was opened from only closes the viewer; another opens in its place (RL3).
        onLens={(id) => { if (id !== lens) openLens(id, lensFromList); }}
        onClose={() => {
          setLensAt(null);
          // What changed in the viewer (a reaction cleared, a moment deleted) shows when the lens is next shown (RX26);
          // a reply made there reaches the journal as the journal's own viewer's does (reactions audit 9).
          if (lens) readLens(lens);
          void resurface.refresh();
          threads.load().catch(() => {});
        }}
        heads={headsOf(lensViews?.map((v) => v.capture) ?? null)}
        remind
        onSaveEdit={async (c, patch) => {
          await captureEdits.save(c, patch);
          resurface.patch(c.id, patch, c.piece_id);
        }}
        onSaveNote={(c, body) => resurface.saveNote(c, body)}
        onShowOnMap={showOnMap}
      />
      {/* A reminder's moment (RA11, RA12, RA24): the viewer steps through the list as it was when the row was opened, with no
          position; Back reads the list again. When I get there is offered here alone, for a moment with a fix and no walk open. */}
      <CaptureViewer
        key={`reminders:${remindAt ?? 'none'}`}
        captures={!memoOn && remindAt && remindViews ? remindViews.map((v) => v.capture) : null}
        startAt={remindAt ? { id: remindAt } : null}
        position={false}
        onShown={(id) => { remindShown.current = id; setRemindNote(null); }}
        onGoHere={goLaterOk ? goLater : undefined}
        goLabel={WHEN_I_GET_THERE}
        goNote={goNote(savedDest)}
        // Read when the menu opens, and a read that fails says nothing (RA25, reminders audit 8).
        onMenu={() => void reminders.savedDestination().then(setSavedDest, () => setSavedDest(false))}
        status={remindNote}
        onClose={() => {
          const viewed = remindShown.current;
          setRemindAt(null);
          setRemindSnap(null);
          // What changed in the viewer (a reminder stopped, a moment deleted) shows when the list is next put in front (RA11, RA22).
          readReminders(viewed);
          void resurface.refresh();
          threads.load().catch(() => {});
        }}
        heads={headsOf(remindViews?.map((v) => v.capture) ?? null)}
        remind
        onSaveEdit={async (c, patch) => {
          await captureEdits.save(c, patch);
          resurface.patch(c.id, patch, c.piece_id);
        }}
        onSaveNote={(c, body) => resurface.saveNote(c, body)}
      />
      <CaptureViewer
        key={recalled?.[0]?.id ?? 'none'}
        captures={memoOn ? null : recalled}
        heads={headsOf(recalled)}
        onClose={() => setRecalled(null)}
        autoPlay
        remind
        onSaveNote={(c, body) => resurface.saveNote(c, body)}
      />
      {/* Above the open line, whatever its height: a delete's Undo waits, and must never cover the line or sit under it (fix journal-note-pages audit 1). */}
    </View>
  );
}

const styles = StyleSheet.create({
  // A delete's Undo sits in the line's column of messages, so the sheet makes room for it and it never covers the
  // line's row (JN40).
  undoInColumn: { position: 'relative', left: 0, right: 0, width: '100%' },
  screen: { flex: 1, backgroundColor: theme.bg },
  scroll: { flex: 1 },
  pad: { paddingHorizontal: 16, paddingBottom: 24, width: '100%', maxWidth: 640, alignSelf: 'center' },
  threads: { gap: 22 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start', paddingRight: 12 },
  backText: { color: theme.ink, fontSize: 16, fontWeight: '600' },
  hint: { color: theme.muted, fontSize: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: theme.line, borderRadius: 14, padding: 12 },
  quiet: { paddingVertical: 8, gap: 14, alignItems: 'flex-start' },
  quietText: { color: theme.ink, fontSize: 16, lineHeight: 23 },
  toast: { width: '100%', maxWidth: 480, backgroundColor: theme.ink, borderRadius: 14, paddingHorizontal: 16, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  toastText: { color: theme.bg, fontSize: 14, flex: 1 },
  undo: { color: '#ffb48a', fontSize: 14, fontWeight: '700', paddingHorizontal: 8 },
  undoHit: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
