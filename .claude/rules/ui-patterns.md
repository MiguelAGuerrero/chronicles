---
paths:
  - "src/components/**"
  - "src/app/**"
---
# UI patterns

Screens follow the platforms' own patterns before anything of our own (decision 0114). The sources, with quotes
and URLs, are in `docs/research/ui-references.md` (Apple HIG, Material Design 3, NN/g's heuristics H1-H10 and WCAG
2.2, all read first-hand); rule ids below (T7, M3, H3, ...) point there. How adjacent apps solve our jobs is in
`docs/research/ui-teardown.md` (each claim marked verified or not). Its goal-to-control matrix (section 2) is the first
stop for "which control is this?". **[app]** marks a house rule stricter than the sources.

## Where actions live

- **Controls live in bars, menus and sheets; never as loose buttons on content** (T7, V2). Content may run under a
  bar (T7); a control may not float over it. A transient toast may cross content. M3 allows icon buttons with their
  own filled container over images; ours is stricter **[app]**, and an exception needs a container and 3:1 contrast.
- **One primary action per bar or screen** (T-toolbar "only specify one primary action"; one FAB per screen).
- **A choice of several kinds to create is a pull-down menu from its button** (M3: three or more items; with only
  one or two kinds, separate buttons). An **action sheet** is for clarifying an action already started, such as
  discarding a draft (A1), never as a menu.
- **Rare actions on an item go in More** (matrix 3); a context menu or swipe is only ever a shortcut to something
  also in the visible UI (M4, X6).
- **"Capture is one tap away"** (`docs/VISION.md`) is about the capture stack on the screens you walk or capture
  from. An action on a moment that exists (reply, edit, add to a thread, save, delete) belongs in its toolbar or
  menu (decision 0114).

## Confirmation and feedback

- **Undo stays until it is used or dismissed** (F3; M3: "Snackbars with actions shouldn't auto-dismiss"; NN/g faults
  a few-second Undo): the pill has Undo and Close, and a killed app completes the delete (decision 0113).
- **A dialog has at most two actions** (A6); three or more choices are a menu or a bottom sheet.
- **Don't confirm a common delete that can be undone; act and offer Undo. Confirm a rare, irreversible one**,
  with the specific verb, never "OK" (A3, matrix 7, 8). A moment, a thread and a removal act at once; a walk and a
  walk's media (a bulk loss) still ask (`specs/ui-conformance` UC4, UC5).
- **One modal at a time** (S2): a sheet closes before another opens; overlays inside the viewer, never a Modal on a
  Modal (iOS).
- **No confirmation for routine success** (matrix 20); a status that needs no action sits inline and is announced
  to a screen reader without moving focus (F4).

## Layout and labels

- **Labels or icons, consistently within a bar** (T5): never mix labelled and icon-only items in one bar. Our
  toolbars are labelled (NN/g: "text labels are necessary"; M3 cautions against unlabelled icons; only the HIG
  prefers symbols); icon-only buttons carry a spoken name (X4).
- **A moment's responses sheet** (decision 0131) departs from matrix 11 and 24 on the owner's call: a full-height sheet whose entries open a moment on the viewer's stack, Back returning to the sheet, as iMessage's reply view.
- **A bottom toolbar and the tab bar never show together** (T8): a toolbar belongs to a screen that covers the tabs.
  One exception, the owner's (decision 0178): the journal's capture toolbar ("What did you notice?", the camera, the
  mic; the pen went with 0179), fixed above the tab bar as Day One's and Facebook's composers are.
- **Targets 44 pt on iOS, 48 dp on Android** (X0); WCAG 2.5.8's minimum is 24 px, so the platform sizes govern.
  Controls used while walking are bigger than the minimum (X0d).
- **Text over a picture needs its own solid ground** (V4, X1): 3:1 for controls and 4.5:1 for text.
- **Never colour alone to show state** (X3).
- **Nothing wraps on a 320 px phone at the default text size** **[app]**: a row that can't fit has too many
  controls. At 200% text, labels may wrap (M3, WCAG 1.4.4); content must not be lost.
- **The journal's toolbar carries one muted hint, "What did you notice?"** (decision 0171, its words 0312's, moved to the toolbar by 0178; matrix 17 asks for a hint): the owner's call, reversing 0155's no-hint rule. Nothing else on the line prompts. It keeps a spoken name ("Write an entry") and an edge at 3:1; the still mark is gone, the placeholder says where writing begins.
- **Inputs are 16 px or more on the web** **[app]** (iOS zooms otherwise; `react-native-web.md`).
- **In the moment viewer, a tap on a photo hides the bars** (T7, V1; UC7) and the photo fills the screen; it is
  centred in the whole screen in both states and never moves, the bars sitting over its margins (T7; UC7, audit 28). A screen reader keeps them up (T2; UC8). A video's own controls
  take its taps.

## Found before quiet

- **A control a person must find is drawn to be found** **[app]** (decision 0167): in ink, at a target's size, with a
  word or a symbol people already know for that job. Muted grey is for status and for what the app says, never for
  the only way to do something. Restraint (VISION.md) is about colour, motion and copy, not about hiding controls: a
  faint, wordless glyph that nobody finds is a missing feature, however quiet it looks.
- **A feature that belongs to a thing is on every surface where that thing is written or changed**, or the spec says
  why not. Listing the surfaces is done from the code (the component's hosts), never from memory.

## How it is checked

- A look big enough for a mock-up (a new screen, sheet, dialog, flow, transition or component, or a regrouping) is
  drawn before it is built, today's screen beside the change, and waits for the owner's approval (decisions 0252,
  0259, `.claude/skills/mockup.md`); the reviewers compare the built pictures with that drawing. A small element, a
  restyle within the tokens or reworded words is built on the builder's judgement.
- A slice's plan, when it changes a screen, lists each action with its intent and its matrix row (control, avoid).
- `/audit` captures the slice's journeys with `E2E_SHOTS` at 390 x 844. The `ux-reviewer` judges every picture
  against these rules and the matrix and cites the source of each finding (or marks it opinion); the auditor and
  the steward look at the pictures too.
- A journey that changes a screen calls `shot()` for each state of it (the default, a menu or sheet open, a long
  text), after the Modal's fade (`waitForTimeout(800)`), or the review has nothing to look at.
