import { useEventListener } from 'expo';
import { Picture } from '../Picture';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { overlayOf } from '../../lib/ceremony/live';
import { firstPicture, movedPast, SIZE_WAIT_MS, tagDrawn, timeUpdateSeconds, videoStand } from '../../lib/ceremony/media';
import type { CardOverlay } from '../../lib/ceremony/types';
import { editedSize, isEmptyEdit, type MediaEdit } from '../../lib/mediaEdit';
import type { Faced } from '../../lib/moment';
import { useMediaUri } from '../../lib/useMediaUri';
import { gridLabel, VIDEO_NOT_LOADED } from '../../lib/quietLines';
import { thumbShown } from '../../lib/thumbPlan';
import { useStill } from '../../lib/thumbs/useStill';
import { lengthLabel, memoLengthMs } from '../../lib/voiceTrim';
import { EditedPicture, fitRect, useNaturalSize } from '../edit/EditedPhoto';
import { seekTo, useVideoSize, VideoPicture } from '../edit/EditedVideo';
import { Icon, KIND_LABEL } from '../icons';
import { theme } from '../ui';
import { cardPose, cardSize, restCenter, timeOf, type StageCtx } from './layout';
import { Skeleton } from './Skeleton';
import { StackGrid } from './Grid';

import { useLive, useLiveStyle } from './useLive';
import { useMediaWait } from './useMediaWait';

/** The web's player tells a first picture by its own events (`loadeddata`, `canplay`); a phone's does not (video loading VL3). */
const WEB = Platform.OS === 'web';

/** How a video stands in its card, whole in the box (whole-pictures WF4, decision 0287): the player's `contentFit` and its still's `fit` read this one, so a still never jumps when the video takes over (VL2). */
const VIDEO_FIT = 'contain';

/** How long a video may take to start before it is treated as refused sound (as the viewer's player). */
const AUTOPLAY_CHECK_MS = 800;

/** Mutes or unmutes a player and plays it (the player is a mutable native object, not React state). */
function playWithSound(player: ReturnType<typeof useVideoPlayer>, sound: boolean) {
  player.muted = !sound;
  player.play();
}

/**
 * The stills that have loaded in a stand (whole-pictures audit 1), kept outside it: a stand made anew (an edited video's view swap puts it back,
 * the card's own player takes over from the one waiting for the file) must not start with the field, which beside a still drawn whole would show
 * in the bars at its pulse and not in the card's grey. A still that has loaded is in the image cache, so it stands at once.
 */
const STILLS_LOADED = new Set<string>();

/** What the stand shows for a video with no player yet (its file not found): the field, pulsing, and no words (VL4). */
const WAITING = videoStand({ shown: false, gaveUp: false });

/**
 * What stands where a video's first picture will be, until it is on screen (video loading VL1-VL7, RR23 amended by
 * decision 0286): the video's own still, held, or a quiet field when it has none; and plain words once the stage has
 * stopped waiting (decision 0289). One accessible name: "Loading", or the words. Never a player: the still is the one
 * the row has (`ask: false`), a video's file is never asked for a picture.
 */
function VideoStand({ capture, stand, reduceMotion }: { capture: Faced; stand: ReturnType<typeof videoStand>; reduceMotion: boolean }) {
  const row = useStill(capture, { ask: false });
  const ref = thumbShown(row, false);
  const uri = useMediaUri(ref ? { ...row, file_path: ref } : null);
  // What the still has done: the field stands under it until it has loaded, and a still that fails (a file gone) gives the field back.
  const [seen, setSeen] = useState<{ uri: string; ok: boolean } | null>(null);
  const loaded = !!uri && ((seen?.uri === uri && seen.ok) || STILLS_LOADED.has(uri));
  const failed = !!uri && seen?.uri === uri && !seen.ok;
  return (
    <View
      testID="video-stand"
      accessible
      accessibilityLabel={stand.words ? VIDEO_NOT_LOADED : 'Loading'}
      accessibilityState={{ busy: !stand.words }}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    >
      {!loaded && <Skeleton testID="media-skeleton" style={StyleSheet.absoluteFill} still={reduceMotion || !stand.pulse} field silent />}
      {uri && !failed ? (
        <Picture
          uri={uri}
          style={styles.fill}
          fit={VIDEO_FIT}
          testID="video-still"
          accessibilityIgnoresInvertColors
          pointerEvents="none"
          onLoad={() => {
            STILLS_LOADED.add(uri);
            setSeen({ uri, ok: true });
          }}
          onError={() => setSeen({ uri, ok: false })}
        />
      ) : null}
      {stand.words ? (
        <View style={loaded ? styles.wordsBand : styles.wordsBox}>
          <Text style={styles.words}>{VIDEO_NOT_LOADED}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** An edited photo whole in its card (ME4, whole-pictures WF2): the same picture as the viewer, at the viewer's own fit inside the card's box. */
function CardPhoto({ uri, edit, width, height, onLoad }: { uri: string; edit: MediaEdit; width: number; height: number; onLoad: () => void }) {
  const size = useNaturalSize(uri);
  const r = size && width ? fitRect({ width, height }, editedSize(size.w, size.h, edit)) : null;
  if (!size || !r) return null;
  return (
    <View style={[styles.fill, { overflow: 'hidden' }]} pointerEvents="none">
      <View style={{ position: 'absolute', left: r.x, top: r.y, width: r.width, height: r.height }}>
        <EditedPicture uri={uri} W={size.w} H={size.h} edit={edit} width={r.width} height={r.height} onLoad={onLoad} />
      </View>
    </View>
  );
}

/**
 * A video in its card: plays while the card says so, pauses when held; muted with "Tap for sound" where sound is
 * refused (RR12). Edited, it is turned, cropped and trimmed as in the viewer (ME4, ME15). `capture` is the video: the
 * card's own, or one of a moment's videos in its `turn` (replay ceremony RC37), which plays only while the card's
 * frame says that turn is up. Its player is made here, when it is drawn: one video, one player, never one a piece.
 */
function CardVideo({ o, capture, turn, ctx, uri, height, width }: { o: CardOverlay; capture: Faced; turn?: number; ctx: StageCtx; uri: string; height: number; width: number }) {
  const edit = capture.edit && !isEmptyEdit(capture.edit) ? capture.edit : null;
  const trim = edit?.trim ?? null;
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    // Told as time moves only where that is read: a trimmed video ends by it (ME15), a phone's first picture can be told by it
    // (VL3). The web's player starts a timer for it and never clears it on release (audit 1).
    p.timeUpdateEventInterval = timeUpdateSeconds(!!trim, WEB);
  });
  useEffect(
    () => () => {
      if (WEB) player.timeUpdateEventInterval = 0;
    },
    [player],
  );
  const size = useVideoSize(player, edit ? uri : null);
  const startS = (trim?.start_ms ?? 0) / 1000;
  const placed = edit && size && width ? fitRect({ width, height }, editedSize(size.w, size.h, edit)) : null;
  // An edited video is shown through another view once its size is known (ME4): the view in front names which picture counts (VL9).
  const view = placed ? 'picture' : 'plain';
  // The view whose first picture is on screen (null: none yet). A view swapped in is a new tag, blank until its own load, so the
  // placeholder comes back until its picture; the web's player may already be ready (a video it has loaded before).
  const [framed, setFramed] = useState<string | null>(() => (WEB && player.status === 'readyToPlay' ? 'plain' : null));
  const [gaveUp, setGaveUp] = useState(false);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(() => player.status === 'readyToPlay');
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const playing = useRef(false);
  const tried = useRef(false);
  const edited = !!edit;
  const stand = videoStand({ shown: framed === view, gaveUp });
  const [unsized, setUnsized] = useState(false);
  useEffect(() => {
    if (!edited) return;
    const t = setTimeout(() => setUnsized(true), SIZE_WAIT_MS);
    return () => clearTimeout(t);
  }, [edited]);
  useEventListener(player, 'playingChange', ({ isPlaying }) => {
    playing.current = isPlaying;
    if (isPlaying) setStarted(true);
  });
  useEventListener(player, 'playToEnd', () => {
    setEnded(true);
    setFramed((f) => firstPicture(f, 'ended', view, WEB));
  });
  // A trimmed video plays only its kept part: it ends at the trim's end (ME15). Time moving past where its kept part
  // starts is a picture drawn (VL3); a read of that start before any metadata is not movement.
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (movedPast(currentTime, startS)) setFramed((f) => firstPicture(f, 'moved', view, WEB));
    if (trim && currentTime >= trim.end_ms / 1000 - 0.02 && !ended) {
      player.pause();
      setEnded(true);
    }
  });
  const stopped = ctx.held || ctx.paused;
  // The kept part's length, as the plan reads it: the card's `progress` is a fraction of it (fix trimmed-length 2, 4).
  const lenMs = Math.max(1000, memoLengthMs(capture));
  // Whether its slot says it plays, and whether the slot is over: read from the frame on stage, so the card renders
  // when one changes and not as the slot's time passes (replay ceremony RC7).
  const { live } = ctx;
  const key = o.key;
  // Its own turn's frame: a video on its own is the card's every frame; one in its turn, only while that turn is up.
  const mine = (f: Parameters<typeof overlayOf>[0]) => {
    const now = overlayOf(f, 'card', key);
    return now && (turn == null || now.turn === turn) ? now : null;
  };
  const inSlot = useLive(live, (f) => mine(f)?.playing ?? false);
  const over = useLive(live, (f) => (mine(f)?.progress ?? 0) >= 1);
  // The stage waits while the video is behind its slot or not done at its end (audit 20); it plays on meanwhile.
  const waited = useMediaWait(turn == null ? o.key : `${o.key}:${capture.piece_id}`, ctx, {
    inSlot, slotOver: over && !ended, started, ended, positionMs: () => (player.currentTime - startS) * 1000,
    planMs: () => (mine(live.frame())?.progress ?? 0) * lenMs, lenMs, stopped, onGaveUp: setGaveUp,
  });
  // A player told to play before it has loaded ignores it on web: it starts once ready (audit 8).
  useEventListener(player, 'statusChange', ({ status }) => {
    if (status !== 'readyToPlay') return;
    // A trimmed video starts at its start.
    if (trim && player.currentTime < startS) seekTo(player, startS);
    setReady(true);
    setFramed((f) => firstPicture(f, 'ready', view, WEB));
  });
  // A video that has started plays on past its slot until it ends: never a pause at the slot's edge (audit 34).
  const want = (inSlot || waited || (started && over)) && !ended && !stopped;
  // The web player plays only the <video> it has mounted, and iOS loads a video only once play() is
  // called, so it is never ready before then (fix ios-video 1). On the web, play is asked once the shown
  // view is mounted (this effect runs after its children's) and again when an edited video's view swaps in.
  // An edited video is shown through another view once its size is known (ME4): it is not asked to play before then,
  // or the swap takes the tag it was playing in away mid-start (a logged AbortError, and a muted retry). A video in
  // its turn comes up a third of a second before it plays, sooner than a size is read (replay ceremony RC37). One
  // whose size never comes plays as it is, after a short wait.
  const canPlay = (ready || Platform.OS === 'web') && (!edit || !!size || unsized);
  useEffect(() => {
    if (!want || !canPlay) {
      player.pause();
      return;
    }
    if (startS > 0 && player.currentTime < startS) seekTo(player, startS);
    player.play();
    if (Platform.OS !== 'web' || tried.current) return;
    // Spent only once it has looked: a view swapped in before then asks again, and is checked again.
    const check = setTimeout(() => {
      tried.current = true;
      if (playing.current) return;
      playWithSound(player, false);
      setMuted(true);
    }, AUTOPLAY_CHECK_MS);
    return () => clearTimeout(check);
  }, [want, canPlay, player, view, startS]);
  // The web's own listener may miss a tag's load (it needs `loadstart` after it is attached), and a swapped-in tag is new and blank:
  // the card hears its tags load itself, and looks once at the tag already standing. A tag that has gone counts for nothing (audit 2).
  const wrap = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    const el = WEB ? (wrap.current as unknown as HTMLElement | null) : null;
    if (!el) return;
    const tell = () => setFramed((f) => firstPicture(f, 'firstFrame', view, WEB));
    const hear = (e: Event) => {
      if (e.target instanceof HTMLVideoElement && tagDrawn(e.target)) tell();
    };
    el.addEventListener('loadeddata', hear, true);
    const look = requestAnimationFrame(() => {
      const tags = el.querySelectorAll('video');
      const tag = tags[tags.length - 1];
      if (tag && tagDrawn(tag)) tell();
    });
    return () => {
      el.removeEventListener('loadeddata', hear, true);
      cancelAnimationFrame(look);
    };
  }, [view]);
  return (
    <View ref={wrap} style={{ height, width: '100%' }} pointerEvents="box-none">
      <View style={[styles.fill, { overflow: 'hidden' }]} pointerEvents="none">
        {edit && size && placed ? (
          <View style={{ position: 'absolute', left: placed.x, top: placed.y, width: placed.width, height: placed.height }}>
            <VideoPicture player={player} W={size.w} H={size.h} edit={edit} width={placed.width} height={placed.height} onFirstFrame={() => setFramed((f) => firstPicture(f, 'firstFrame', 'picture', WEB))} />
          </View>
        ) : (
          <VideoView
            player={player}
            style={styles.fill}
            contentFit={VIDEO_FIT}
            nativeControls={false}
            playsInline
            accessibilityLabel="Video"
            onFirstFrameRender={() => setFramed((f) => firstPicture(f, 'firstFrame', 'plain', WEB))}
          />
        )}
      </View>
      {/* Until its first picture is on screen, the video's own still (or a quiet field) stands where it will be, and plain words once the stage gives up (RR23 amended, VL1). */}
      {stand.placeholder && <VideoStand capture={capture} stand={stand} reduceMotion={ctx.reduceMotion} />}
      {muted && (
        <Pressable
          testID="video-sound"
          accessibilityRole="button"
          // Spoken as it reads (WCAG 2.5.3), what it does as the hint (tend replay 6).
          accessibilityLabel="Tap for sound"
          accessibilityHint="Turns the video's sound on"
          onPress={() => {
            playWithSound(player, true);
            setMuted(false);
          }}
          style={styles.sound}
        >
          <Icon name="volume-mute" size={16} color={theme.surface} />
          <Text style={styles.soundText}>Tap for sound</Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * One of a moment's videos, in its turn (replay ceremony RC37): laid over what the card showed before, coming in as
 * the frame says, its file found and its player made only now that its turn has come.
 */
function TurnVideo({ o, piece, turn, ctx, height, width }: { o: CardOverlay; piece: Faced; turn: number; ctx: StageCtx; height: number; width: number }) {
  const uri = useMediaUri(piece);
  const key = o.key;
  const come = useLiveStyle(ctx.live, (f) => {
    const now = overlayOf(f, 'card', key);
    return now ? { opacity: now.turn === turn ? now.turnIn ?? 1 : 1 } : null;
  });
  return (
    <View ref={come} testID="card-turn" style={styles.turn} pointerEvents="box-none">
      {uri ? <CardVideo key={uri} o={o} capture={piece} turn={turn} ctx={ctx} uri={uri} height={height} width={width} /> : <VideoStand capture={piece} stand={WAITING} reduceMotion={ctx.reduceMotion} />}
    </View>
  );
}

/** A moment's videos in its card: the one whose turn it is, and none while its pictures are up. It renders when the turn changes. */
function Turns({ o, ctx, height, width }: { o: CardOverlay; ctx: StageCtx; height: number; width: number }) {
  const key = o.key;
  const turn = useLive(ctx.live, (f) => overlayOf(f, 'card', key)?.turn ?? 0);
  const piece = turn > 0 ? o.videos?.[turn - 1] : null;
  return piece ? <TurnVideo key={piece.piece_id} o={o} piece={piece} turn={turn} ctx={ctx} height={height} width={width} /> : null;
}

/**
 * A photo or video grows from its pin, holds, and shrinks back onto its place, where its picture then stands; with
 * reduce motion it fades in place (RR11, RR12, RR18; replay ceremony RC28). Where it stands, its size and its fade
 * are written on it frame by frame (`cardPose`, replay ceremony RC7): `o` is the card as it arrived, read here only
 * for what never moves (its capture, its pieces, its videos).
 */
function MomentCard({ o, ctx }: { o: CardOverlay; ctx: StageCtx }) {
  const uri = useMediaUri(o.capture);
  // A photo's picture, once it has loaded: a skeleton stands in until then (RR23).
  const [loaded, setLoaded] = useState(false);
  // A stack's grid sits in a square of the card's width (MS17); a moment with videos keeps one picture's room for
  // all it shows in turn (RC37). The size is the room's to say (`lib/ceremony/room`): the camera settles the pin
  // under this card from the same numbers (replay ceremony RC14).
  const grid = !!o.pieces?.length;
  const turns = !!o.videos?.length;
  const { w, h, imgH } = cardSize(ctx, turns ? 0 : o.pieces?.length ?? 0);
  const rest = restCenter(ctx, h);
  const key = o.key;
  // A photo held in its card grows from a little under whole to exactly whole over its time up (RC36, whole-pictures WF1b): its picture's own scale, never above 1.
  const drift = useLiveStyle(ctx.live, (f) => {
    const now = overlayOf(f, 'card', key);
    return now ? { scale: 1 + (now.drift ?? 0) } : null;
  });
  // It grows from its pin, where the frame says the pin is (audit 10).
  const pose = useLiveStyle(ctx.live, (f) => {
    const now = overlayOf(f, 'card', key);
    return now ? cardPose(now, ctx, f.camera, w, h) : null;
  });
  // What the card says under its picture is what it shows: a moment's video in its turn is named as itself (RC37).
  const turn = useLive(ctx.live, (f) => overlayOf(f, 'card', key)?.turn ?? 0);
  const showing = (turn > 0 ? o.videos?.[turn - 1] : null) ?? o.capture;
  // A grid is named in the plural, a word and never a count (replay-ceremony ui 4).
  const named = showing.caption || (grid && turn === 0 ? gridLabel(o.pieces?.length ?? 0) : KIND_LABEL[showing.kind]);
  // A video's card says its kept length as a memo's bubble does (tend captures audit 19, decision 0264): "Video · 0:20".
  const label = showing.kind === 'video' ? lengthLabel(named, showing) : named;
  return (
    <View
      ref={pose}
      testID="replay-card"
      accessible
      accessibilityLabel={`${label}, ${timeOf(o.capture.t)}`}
      // Taps go through to the stage (hold), except on the card's own buttons ("Tap for sound", audit 3).
      pointerEvents="box-none"
      // Where it rests, until its first frame is written on it, before it is seen.
      style={[styles.card, { left: rest[0] - w / 2, top: rest[1] - h / 2, width: w }]}
    >
      <View style={[styles.media, { height: imgH }]} pointerEvents="box-none">
        {grid ? (
          <StackGrid o={o} ctx={ctx} width={w - 14} height={turns ? imgH : undefined} />
        ) : turns ? null : uri && o.capture.kind === 'video' ? (
          <CardVideo o={o} capture={o.capture} ctx={ctx} uri={uri} height={imgH} width={w - 14} />
        ) : uri ? (
          <View ref={drift} testID="card-photo" style={styles.fill} pointerEvents="none">
            {o.capture.edit && !isEmptyEdit(o.capture.edit) ? (
              <CardPhoto uri={uri} edit={o.capture.edit} width={w - 14} height={imgH} onLoad={() => setLoaded(true)} />
            ) : (
              <Picture uri={uri} style={styles.fill} fit="contain" accessibilityIgnoresInvertColors pointerEvents="none" onLoad={() => setLoaded(true)} />
            )}
          </View>
        ) : null}
        {/* A moment's videos, each in its turn over what the card showed before (RC37). */}
        {turns ? <Turns o={o} ctx={ctx} height={imgH} width={w - 14} /> : null}
        {!grid && !turns && !uri && o.capture.kind === 'video' && <VideoStand capture={o.capture} stand={WAITING} reduceMotion={ctx.reduceMotion} />}
        {!grid && !turns && o.capture.kind !== 'video' && (!uri || !loaded) && <Skeleton testID="media-skeleton" style={StyleSheet.absoluteFill} still={ctx.reduceMotion} field />}
      </View>
      <View style={styles.cap} pointerEvents="none">
        <Text style={styles.capText} numberOfLines={1}>{label}</Text>
        <Text style={styles.capTime}>{timeOf(o.capture.t)}</Text>
      </View>
    </View>
  );
}

export function Cards({ items, ctx }: { items: CardOverlay[]; ctx: StageCtx }) {
  return (
    <>
      {items.map((o) => (
        <MomentCard key={o.key} o={o} ctx={ctx} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute', backgroundColor: theme.surface, paddingTop: 7, paddingHorizontal: 7, borderRadius: 6,
    shadowColor: theme.ink, shadowOpacity: 0.22, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8,
  },
  media: { width: '100%', borderRadius: 2, overflow: 'hidden', backgroundColor: theme.line },
  fill: { width: '100%', height: '100%' },
  turn: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: theme.line },
  // The words stand in the middle of the card's picture: on the field in the ink (4.5:1 on its lightest tone), and on a still in a light band so they read over any picture (VL6).
  wordsBox: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  wordsBand: { position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 36, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, backgroundColor: theme.glass },
  words: { fontSize: 14, color: theme.ink, textAlign: 'center' },
  cap: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 8, paddingHorizontal: 2 },
  capText: { flex: 1, fontSize: 13, color: theme.ink },
  capTime: { fontSize: 13, color: theme.muted, fontVariant: ['tabular-nums'] },
  // The viewer's pill (CaptureView's `sound`): 48 px, on a solid ground over any picture (tend replay 6).
  sound: {
    position: 'absolute', right: 6, top: 6, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: theme.ink, borderRadius: 24, paddingHorizontal: 16,
  },
  soundText: { color: theme.surface, fontSize: 14, fontWeight: '600' },
});
