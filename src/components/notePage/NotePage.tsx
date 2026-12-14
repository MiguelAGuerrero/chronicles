import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ComponentRef } from 'react';
import { AppState, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NOTE_SAVE_PAUSE } from '../../lib/motionTokens';
import { NOTE_MAX } from '../../lib/noteEdit';
import { closable, startSave, stepSave, type SaveEffect, type SaveEvent } from '../../lib/notePage/autosave';
import type { NoteHead } from '../../lib/notePage/head';
import { noteAccessoryRoom } from '../../lib/journal/keyboard';
import { fits, roomOfCount } from '../../lib/notePage/room';
import type { BodyFormat } from '../../lib/notePage/schema';
import { refLabel } from '../../lib/threads/lines';
import { useAccessoryRoom, useKeyboardHeight, useViewportTop } from '../../lib/threads/useKeyboardHeight';
import type { CapturePatch } from '../../lib/captureBus';
import type { Faced } from '../../lib/moment';
import { signLabel, type ReactionId, type ReactionSet } from '../../lib/reactions/core';
import { Icon, type IconName } from '../icons';
import { ReactionPanel } from '../reactions/ReactionPanel';
import { MomentPicker } from '../threads/MomentPicker';
import { useMomentPool } from '../threads/useMomentPool';
import { OWNER_FONT } from '../journal/type';
import { theme } from '../ui';
import { useBaker } from '../Baker';
import { MediaEditor, type MediaEditorHandle } from '../edit/MediaEditor';
import { mentionKey, useMentionCards } from './useMentionCards';
import JournalEditor, { type FormatKind, type Formats, type JournalHandle, type Palette } from './JournalEditor';

/** How a page keeps what is written (NP9): a new note becomes a moment once it has words; then it is saved; left empty, it goes. */
export type NoteStore = {
  kept: boolean;
  create: (body: string) => Promise<void>;
  save: (body: string) => Promise<void>;
  remove: () => void;
};

/** A new note's store over the screen's own captures (NP1): kept by `keep`, then saved by its ids. */
export function newNoteStore(keep: (body: string) => Promise<{ id: string; piece_id: string } | null>, setNote: (ids: { id: string; piece_id: string }, body: string) => Promise<void>, remove: (ids: { id: string; piece_id: string }) => void): NoteStore {
  let ids: { id: string; piece_id: string } | null = null;
  return {
    kept: false,
    async create(body) {
      const k = await keep(body);
      if (!k) throw new Error('The note was not kept.');
      ids = k;
    },
    async save(body) {
      if (!ids) throw new Error('The note is not kept yet.');
      await setNote(ids, body);
    },
    remove() {
      if (ids) remove(ids);
    },
  };
}

export const PALETTE: Palette = { ink: theme.ink, muted: theme.muted, line: theme.line, edge: theme.edge, bg: theme.surface, surface: theme.bg, serif: OWNER_FONT };
export const PLACEHOLDER = 'Start writing';

/** The page's saving (NP9): `autosave.ts`'s reducer, its effects run through the store, a pause read every quarter second. */
function useAutosave(store: NoteStore, initial: string) {
  const [first] = useState(() => startSave({ kept: store.kept, body: initial, now: Date.now() }));
  const state = useRef(first);
  const storeRef = useRef(store);
  const alive = useRef(true);
  const [failed, setFailed] = useState(false);
  const runRef = useRef<(e: SaveEvent) => void>(() => {});
  // Left, the page closes once nothing is in flight; a failure keeps it open with its words (note-pages audit 4).
  const closeWhenKept = useRef<(() => void) | null>(null);
  useEffect(() => {
    storeRef.current = store;
    const exec = (fx: SaveEffect) => {
      const s = storeRef.current;
      if (fx.type === 'delete') return s.remove();
      const done = fx.type === 'create' ? s.create(fx.body) : s.save(fx.body);
      done.then(() => runRef.current({ type: 'saved', text: fx.body }), () => runRef.current({ type: 'failed' }));
    };
    runRef.current = (e) => {
      const r = stepSave(state.current, e);
      state.current = r.state;
      if (alive.current) setFailed(r.state.failed);
      r.effects.forEach(exec);
      const close = closeWhenKept.current;
      if (close && closable(state.current)) {
        closeWhenKept.current = null;
        close();
      } else if (close && state.current.failed) closeWhenKept.current = null;
    };
  });
  useEffect(() => {
    alive.current = true;
    const tick = setInterval(() => runRef.current({ type: 'tick', now: Date.now() }), 250);
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'background' || s === 'inactive') runRef.current({ type: 'background' });
    });
    return () => {
      alive.current = false;
      clearInterval(tick);
      app.remove();
      // Every way out keeps what is written (NP9), a host that closes the page too.
      if (!state.current.leaving) runRef.current({ type: 'leave' });
    };
  }, []);
  return {
    failed,
    edit: (text: string) => runRef.current({ type: 'edit', text, now: Date.now() }),
    /** Leaves: `close` runs once what is written is kept, or at once if nothing needs keeping; never after a failure. */
    leave: (close: () => void) => {
      closeWhenKept.current = close;
      runRef.current({ type: 'leave' });
    },
  };
}

const PANEL: { kind: FormatKind; label: string; glyph: string; on: (f: Formats) => boolean }[][] = [
  [
    { kind: 'h1', label: 'Heading', glyph: 'Heading', on: (f) => f.h1 },
    { kind: 'h2', label: 'Subheading', glyph: 'Subheading', on: (f) => f.h2 },
    { kind: 'body', label: 'Body', glyph: 'Body', on: (f) => !f.h1 && !f.h2 },
  ],
  [
    { kind: 'bold', label: 'Bold', glyph: 'B', on: (f) => f.bold },
    { kind: 'italic', label: 'Italic', glyph: 'I', on: (f) => f.italic },
    { kind: 'bullet', label: 'Bulleted list', glyph: '•', on: (f) => f.bullet },
    { kind: 'ordered', label: 'Numbered list', glyph: '1.', on: (f) => f.ordered },
    { kind: 'task', label: 'Checklist', glyph: '☐', on: (f) => f.task },
    { kind: 'quote', label: 'Quote', glyph: '❝', on: (f) => f.quote },
  ],
];
const NONE: Formats = { h1: false, h2: false, bold: false, italic: false, bullet: false, ordered: false, task: false, quote: false };

export type NotePageHandle = { requestClose(): void };

/** One of the page's tools: 44 pt, named, and pressed or not where it toggles (NP4); the bar's say their name (note-pages audit 21). */
const Tool = forwardRef<ComponentRef<typeof Pressable>, { testID: string; label: string; caption?: string; onPress: () => void; on?: boolean; disabled?: boolean; children: React.ReactNode }>(function Tool(props, ref) {
  return (
    <Pressable
      ref={ref}
      testID={props.testID}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ selected: props.on, disabled: props.disabled }}
      aria-pressed={props.on}
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [styles.tool, props.caption != null && styles.toolCaptioned, props.on && styles.toolOn, (pressed || props.disabled) && styles.dim]}
    >
      {props.children}
      {props.caption != null ? <Text style={styles.caption}>{props.caption}</Text> : null}
    </Pressable>
  );
});

/**
 * A note's page (NP1-NP14, decision 0151), in Apple Journal's manner: the day and the moment's context at its head,
 * the words under them, kept as they are written. Done is the one way out, and keeps (so do Escape and Back; note-pages
 * audit 19). Aa opens the format panel, @
 * the moment picker, the camera (where the page was opened to capture) a photo kept as its own moment and mentioned.
 * Drawn inside whichever Modal is open, never as a Modal of its own (iOS: no Modal over a Modal).
 */
export const NotePage = forwardRef<NotePageHandle, {
  body: string;
  bodyFormat: BodyFormat;
  head: NoteHead;
  store: NoteStore;
  onClose: () => void;
  /** The moment the page belongs to, so @ never mentions it. */
  self: string | null;
  onCamera?: () => Promise<{ id: string; label: string } | null>;
  /**
   * The moment's reactions and a tap on one (RX12, RX13): with it the page offers the Reaction tool in its bar, where
   * the Type tool was. A response's page has none (RX13).
   */
  reaction?: { set: ReactionSet; onPick: (id: ReactionId) => void; moment?: string | null };
  /** The page's own time, and its walk when that is known: a picture from another day or walk says so (note pictures NI16). */
  pageAt?: { t: number; walkId?: string | null };
  /**
   * Keeps an edit made from the page on the moment (NI14): with it a tap on a picture offers Edit, in the editor the
   * viewer uses. The page is one more place to reach it, never a copy of the photo.
   */
  onEditMedia?: (c: Faced, patch: CapturePatch) => Promise<void>;
}>(function NotePage(props, ref) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  // Pinned to the layout viewport, which iOS scrolls for the keyboard: the page starts where the screen does and keeps
  // its foot's controls clear of the keyboard's floating row (fix notes-expand-keyboard).
  const shift = useViewportTop();
  const floatRoom = useAccessoryRoom(keyboard);
  // The room for the floating row never takes the writing field under its floor (audit 1): the field is measured, and what
  // it would be with none of the room is what is judged (so the room taken does not feed back into the judging).
  const [fieldH, setFieldH] = useState<number | null>(null);
  const roomTaken = useRef(0);
  const accessory = noteAccessoryRoom({ room: floatRoom, field: fieldH });
  useEffect(() => {
    roomTaken.current = accessory;
  });
  const editor = useRef<JournalHandle>(null);
  const save = useAutosave(props.store, props.body);
  const [formats, setFormats] = useState<Formats>(NONE);
  const [panel, setPanel] = useState(false);
  const [picking, setPicking] = useState(false);
  const [typePanel, setTypePanel] = useState(false);
  const [past, setPast] = useState(false);
  const [shown, setShown] = useState('');
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const pool = useMomentPool(picking);
  // Its mentions as pictures (NI1): read again when the mentions change or a picture is edited, never on a keystroke.
  const [stored, setStored] = useState(props.body);
  const [again, setAgain] = useState(0);
  const [baker, bakers] = useBaker();
  const cardPool = useMomentPool(mentionKey(stored), again);
  const cards = useMentionCards(stored, cardPool, { pictures: { page: props.pageAt ?? null, baker: bakers } });
  // A tap on a picture offers its menu (NI13); Edit raises the media editor over the page (NI14).
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [editing, setEditing] = useState<Faced | null>(null);
  const mediaEditor = useRef<MediaEditorHandle>(null);
  // A picture just taken out (NI19): said with Undo until it is used, another picture is tapped or something is typed.
  const [removed, setRemoved] = useState(false);
  const removing = useRef(false);
  const [now] = useState(() => Date.now());
  // The room line counts what the editor counts, so it says full when the editor takes no more (note-pages audit 8).
  const room = roomOfCount(count);
  const onClose = props.onClose;
  // The camera's photo on its way (fix note-camera-photo audit 2): leaving waits for its keep and for its mention to
  // reach the words, so a photo is never kept with the note left not mentioning it.
  const shooting = useRef<Promise<void> | null>(null);
  const landed = useRef<(() => void) | null>(null);
  const leave = () => {
    const run = shooting.current;
    if (run) void run.finally(() => save.leave(onClose));
    else save.leave(onClose);
  };
  useImperativeHandle(ref, () => ({
    requestClose: () => {
      if (editing) mediaEditor.current?.requestClose();
      else if (menuFor) setMenuFor(null);
      else if (picking) setPicking(false);
      else if (typePanel) setTypePanel(false);
      else if (panel) setPanel(false);
      else leave();
    },
  }));
  const mention = (id: string, label: string): boolean => {
    if (!fits(shown, label) || !editor.current) return false;
    editor.current.insertMention(id, label);
    return true;
  };
  const menuCard = menuFor ? cards?.[menuFor] : undefined;
  const menuVideo = !!menuCard && !menuCard.gone && !!menuCard.picture?.video;
  const startEdit = () => {
    const v = menuFor ? cardPool.every.get(menuFor) : null;
    setMenuFor(null);
    if (!v) return;
    // The caret lets go, so the keyboard is down under the editor; it comes back when the editor closes.
    editor.current?.blur();
    setEditing(v.capture);
  };
  const removePicture = () => {
    const id = menuFor;
    setMenuFor(null);
    if (!id) return;
    removing.current = true;
    editor.current?.removeMention(id);
    setRemoved(true);
  };
  const camera = props.onCamera;
  const bottom = Platform.OS === 'web' ? keyboard : 0;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[StyleSheet.absoluteFill, styles.page, shift > 0 && { top: shift }]} testID="note-page">
      <View style={[styles.top, { paddingTop: insets.top + 6 }]} testID="note-top">
        <View style={styles.topBtn} />
        <Text style={[styles.short, save.failed && styles.failed]} numberOfLines={1} testID="note-short" accessibilityLiveRegion="polite">
          {save.failed ? 'Not saved yet' : past ? props.head.short : ''}
        </Text>
        <Pressable testID="note-done" accessibilityRole="button" accessibilityLabel="Done" onPress={leave} style={({ pressed }) => [styles.topBtn, styles.topRight, pressed && styles.dim]}>
          <Text style={[styles.topText, styles.done]}>Done</Text>
        </Pressable>
      </View>
      <View style={styles.body} onLayout={(e) => setFieldH(Math.round(e.nativeEvent.layout.height) + roomTaken.current)}>
        <JournalEditor
          ref={editor}
          dom={{ style: { flex: 1 }, keyboardDisplayRequiresUserAction: false } as never}
          body={props.body}
          bodyFormat={props.bodyFormat}
          editable
          autoFocus
          placeholder={PLACEHOLDER}
          maxChars={NOTE_MAX}
          head={{ day: props.head.day, line: props.head.line }}
          palette={PALETTE}
          mentions={cards}
          selectedId={menuFor}
          onPictureTap={(id) => {
            // A tap on the page is a return to the words: the reactions close, so the caret is not left under them.
            setTypePanel(false);
            if (id) setRemoved(false);
            setMenuFor((m) => (props.onEditMedia && id && id !== m ? id : null));
          }}
          onChange={(body, text, n) => {
            // The removal's own change keeps its line; whatever is typed after it takes the line away.
            if (removing.current) removing.current = false;
            else setRemoved(false);
            // Writing closes the reactions, as the journal's line does (RX7): on a phone the keyboard may never have gone down.
            setTypePanel(false);
            setStored(body);
            setShown(text);
            setCount(n);
            save.edit(body);
            landed.current?.();
            landed.current = null;
          }}
          onFormats={setFormats}
          onMention={() => setPicking(true)}
          onOpenMention={() => {}}
          onTapToEdit={() => {}}
          onScrolled={setPast}
        />
      </View>
      {panel && (
        <View style={styles.panel} testID="note-format-panel" accessibilityRole="toolbar" accessibilityLabel="Format">
          {PANEL.map((row, i) => (
            <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.panelRow}>
              {row.map((b) => (
                <Tool key={b.kind} testID={`note-format-${b.kind}`} label={b.label} on={b.on(formats)} onPress={() => editor.current?.format(b.kind)}>
                  <Text style={[styles.glyph, b.kind === 'bold' && styles.bold, b.kind === 'italic' && styles.italic]}>{b.glyph}</Text>
                </Tool>
              ))}
            </ScrollView>
          ))}
        </View>
      )}
      {menuFor && props.onEditMedia ? (
        <View style={styles.panel} testID="picture-menu" accessibilityRole="menu" accessibilityLabel="Picture">
          <Pressable testID="picture-edit" accessibilityRole="menuitem" accessibilityLabel={menuVideo ? 'Edit video' : 'Edit photo'} onPress={startEdit} style={({ pressed }) => [styles.menuRow, pressed && styles.dim]}>
            <Icon name="create" size={22} color={theme.ink} />
            <Text style={styles.glyph}>{menuVideo ? 'Edit video' : 'Edit photo'}</Text>
          </Pressable>
          <Pressable testID="picture-remove" accessibilityRole="menuitem" accessibilityLabel="Remove from page" onPress={removePicture} style={({ pressed }) => [styles.menuRow, pressed && styles.dim]}>
            <Icon name="trash-outline" size={22} color={theme.danger} />
            <Text style={[styles.glyph, styles.danger]}>Remove from page</Text>
          </Pressable>
        </View>
      ) : null}
      {removed && !menuFor ? (
        <View style={[styles.panel, styles.removedRow]} testID="picture-removed" accessibilityLiveRegion="polite">
          <Text style={styles.removedText}>Taken out of the page</Text>
          <Pressable testID="picture-undo" accessibilityRole="button" accessibilityLabel="Undo" onPress={() => { setRemoved(false); editor.current?.undo(); }} style={({ pressed }) => [styles.menuRow, pressed && styles.dim]}>
            <Text style={[styles.glyph, styles.done]}>Undo</Text>
          </Pressable>
        </View>
      ) : null}
      {typePanel && props.reaction ? (
        // A choice keeps the panel open, so a second family is one more tap (RX5); the tool, a tap on the page or the next character closes it.
        <ReactionPanel set={props.reaction.set} onPick={props.reaction.onPick} moment={props.reaction.moment} />
      ) : null}
      <View style={[styles.bar, { paddingBottom: (keyboard && Platform.OS !== 'ios' ? 0 : insets.bottom) + 6, marginBottom: bottom + accessory }]} testID="note-bar" accessibilityRole="toolbar">
        <Tool testID="note-format" label="Format" caption="Format" on={panel} onPress={() => { setTypePanel(false); setPanel((p) => !p); }}>
          <Text style={styles.glyph}>Aa</Text>
        </Tool>
        <Tool testID="note-mention" label="Mention a moment" caption="Mention" onPress={() => setPicking(true)}>
          <Text style={styles.glyph}>@</Text>
        </Tool>
        {props.reaction ? (
          <Tool testID="note-reaction-tool" label={signLabel(props.reaction.set)} caption="Reaction" on={typePanel} onPress={() => { setPanel(false); setTypePanel((o) => !o); }}>
            <Icon name="happy-outline" size={22} color={theme.ink} testID="note-reaction-face" />
          </Tool>
        ) : null}
        {camera ? (
          <Tool
            testID="note-camera"
            label="Take a photo or video"
            caption="Camera"
            disabled={busy}
            onPress={() => {
              setBusy(true);
              const run = camera()
                .then((k) =>
                  k
                    ? new Promise<void>((done) => {
                        // Its words reach the page by the editor's next change: waited for, at most a save's pause.
                        landed.current = done;
                        if (mention(k.id, k.label)) setTimeout(done, NOTE_SAVE_PAUSE);
                        else done();
                      })
                    : undefined,
                )
                .catch(() => {})
                .finally(() => {
                  landed.current = null;
                  shooting.current = null;
                  setBusy(false);
                });
              shooting.current = run;
            }}
          >
            <Icon name="camera" size={22} color={theme.ink} />
          </Tool>
        ) : null}
        <Text style={styles.room} testID="note-room" accessibilityLiveRegion="polite">{room.line ?? ''}</Text>
      </View>
      {baker}
      {editing && (
        // Inside the page's own Modal, never a second one (iOS): the viewer's editor, with every tool it has.
        <MediaEditor
          ref={mediaEditor}
          overlay
          key={editing.piece_id}
          capture={editing}
          onClose={() => {
            setEditing(null);
            editor.current?.focus();
          }}
          onSave={async (patch) => {
            await props.onEditMedia?.(editing, patch);
            setAgain((n) => n + 1);
          }}
        />
      )}
      {picking && (
        <MomentPicker
          pool={pool}
          self={props.self}
          title="Mention a moment"
          onPick={(v) => {
            setPicking(false);
            mention(v.id, refLabel(v, now));
          }}
          onClose={() => {
            setPicking(false);
            editor.current?.focus();
          }}
        />
      )}
    </KeyboardAvoidingView>
  );
});

/**
 * A note's page read in the viewer (NP5): the same head and drawing, nothing editable; a tap on the words asks to
 * edit, a mention opens its moment, a checkbox changes nothing (the steward's S1, decision 0114).
 */
export function NoteReader(props: { body: string; bodyFormat: BodyFormat; head: NoteHead; pageAt?: { t: number; walkId?: string | null }; onEdit?: () => void; onOpenMention: (id: string) => void }) {
  const [baker, bakers] = useBaker();
  const pool = useMomentPool(mentionKey(props.body));
  const mentions = useMentionCards(props.body, pool, { pictures: { page: props.pageAt ?? null, baker: bakers } });
  return (
    <View style={styles.reader} testID="note-reader">
      <JournalEditor
        dom={{ style: { flex: 1 } } as never}
        mentions={mentions}
        body={props.body}
        bodyFormat={props.bodyFormat}
        editable={false}
        autoFocus={false}
        placeholder=""
        maxChars={NOTE_MAX}
        head={{ day: props.head.day, line: props.head.line }}
        palette={PALETTE}
        onChange={() => {}}
        onFormats={() => {}}
        onMention={() => {}}
        onOpenMention={props.onOpenMention}
        onTapToEdit={() => props.onEdit?.()}
        onScrolled={() => {}}
      />
      {baker}
    </View>
  );
}


const styles = StyleSheet.create({
  page: { backgroundColor: theme.surface, zIndex: 10 },
  reader: { flex: 1, backgroundColor: theme.surface, position: 'relative' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.line, backgroundColor: theme.surface },
  topBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, minWidth: 64, paddingHorizontal: 6 },
  topRight: { justifyContent: 'flex-end' },
  topText: { fontSize: 17, color: theme.ink },
  done: { fontWeight: '600' },
  short: { flex: 1, textAlign: 'center', fontSize: 15, color: theme.muted },
  failed: { color: theme.ink, fontWeight: '600' },
  body: { flex: 1, position: 'relative' },
  removedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 18 },
  removedText: { fontSize: 15, color: theme.muted },
  danger: { color: theme.danger },
  menuRow: { minHeight: 48, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  panel: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.line, backgroundColor: theme.bg, paddingVertical: 6, gap: 4 },
  panelRow: { paddingHorizontal: 8, gap: 6, alignItems: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.line, backgroundColor: theme.surface },
  tool: { minWidth: 44, minHeight: 44, paddingHorizontal: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  toolCaptioned: { minWidth: 64, paddingVertical: 2, gap: 0 },
  caption: { fontSize: 11, color: theme.ink, marginTop: -2 },
  toolOn: { backgroundColor: theme.line, borderWidth: 1.5, borderColor: theme.ink },
  glyph: { fontSize: 17, color: theme.ink, fontWeight: '500' },
  bold: { fontWeight: '800' },
  italic: { fontStyle: 'italic' },
  room: { flex: 1, textAlign: 'right', fontSize: 13, color: theme.muted },
  dim: { opacity: 0.5 },
});
