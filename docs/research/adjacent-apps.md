# Adjacent apps: who does our jobs, and how

The one list of the apps Chronicles is measured against, and the one place their implementations are recorded
(decision 0193). The owner, Nov 17: "Ensure, moving forward, that our skills, when looking at the extending
workflow, ground suggestions in how current apps adjacent to this product implement a feature, so we have a model
to evaluate our UI and user experience."

- **Who reads it.** `/vision` (the gate's `Precedent:` line), `/slice` (the spec's "How adjacent apps do it" and
  the plan's comparison), `/tend` (each `T` and `G` entry's `Precedent:`), `/audit`, the `steward` and the
  `ux-reviewer` (they judge against what is recorded here), and the tend orchestrator (every recommended option
  it puts to the owner cites one).
- **Precedent informs how, never what.** VISION.md: "The overlap with adjacent apps is incidental". An app doing a
  thing is no reason to build it (`/tend` section 9), and a precedent that breaks a Never line (Apple's star ratings,
  Journal's streaks) is recorded as a counter-example, never as a model. A departure from every recorded app is
  fine when it has a reason; say the reason.
- **What `docs/research/ui-teardown.md` is.** The dated, two-pass teardown of six moment jobs (Nov 9-10, decision
  0114), kept whole as the evidence behind the jobs below. This file is the living index: it was made beside the
  teardown, not in it, because the teardown is a closed research pass organised by app, with its own synthesis and
  URL ledger; a growing list organised by job would have rewritten it.

## How to add an entry

Under its job (add the job if it is new), one line per app:

```
- **<App>** (<platform, version if known>): <what it does: the controls, their words, the flow>. Source: <a URL |
  observed <date> on <device> | from memory, unverified>. **Verified** | **Unverified**.
```

**Verified** means the source was read or the app was seen, and the line says only what it showed. A source that
cannot be fetched is written "from memory, unverified", never cited. Unverified lines are leads, not models: a
recommendation resting only on them says so. Correct a line in place when a source contradicts it, and add the
source.

## The apps

| App | Kind | Why it is adjacent | Our verb |
|---|---|---|---|
| Apple Photos (iOS) | photo and media | The phone's own viewer: what a full-screen moment, its details and resurfaced memories feel like to our walkers | Return |
| Google Photos | photo and media | The same jobs on Android; memories that resurface, and how they are turned off | Return |
| Apple Voice Memos | photo and media | One-tap sound capture; recordings named after the place | Honour |
| Day One | journaling and memories | A journal with media, a map of entries, On This Day: the nearest whole to the Chronicle | Honour, Return |
| Apple Journal | journaling and memories | The system journal: capture entry points, Places map, suggestions (and streaks, a counter-example) | Honour, Return |
| Polarsteps | journaling and memories; walking and outdoor | A trip told as a route with steps and photos: the nearest to a replay | Return |
| Apple Messages, Slack | replies | How a reply to one item is started and shown: our responses and threads | Return |
| Apple Maps | maps and navigation | The phone's walking directions and route options; Visited Places; custom walks | Earn |
| Google Maps | maps and navigation; location history | Walking directions; Timeline, a day of visits kept on the device | Earn, Return |
| Organic Maps | maps and navigation | Offline, no-account maps on OpenStreetMap, with a track recorder: our data and privacy stance | Earn |
| Komoot | walking and outdoor | Route planning on foot, recorded tours with highlights and photos | Earn, Honour |
| AllTrails | walking and outdoor | Recording a walk (start, pause, stop) and photos along a trail | Honour |
| Strava | walking and outdoor | Recording a walk; the social and score shapes we refuse (a counter-example) | Honour |
| Fog of World | walking and outdoor; location history | Revealing the map where you have been: the shape our fog and familiarity must not become a score | Earn |
| Swarm (Foursquare) | location check-ins | Marking that you were at a place, and a history of them | Honour, Return |
| OpenStreetMap Carto | maps and navigation | osm.org's standard style, drawn from the data our maps use: how it draws borders and places | Earn |
| Positron (OpenMapTiles) | maps and navigation | Our own base map's style: what our borders and marks sit on | Earn, Return |
| iPhone Notification Center, Android notifications | the phone's own | Where a notification waits when the person is busy: the model for a reminder that is never lost | Return |
| Wispr Flow, Superwhisper (iOS keyboards) | dictation | Dictating into a text field of ours sends the person to the dictation app and back: what the return looks like to the app they left | Honour |
| Home Screen web apps (iOS), installed PWAs (Android) | the phone's own | What the phone does when it opens or resumes an installed web app, and what the app can show first | Honour |

## Implementations, by job

### Capture in one tap (Honour)

- **Day One** (iOS): tap **+** starts an entry; a long press opens the other kinds (since 2024.13, June 2024); tried
  in 2018 and reverted within months to an action sheet. A Lock Screen "Quick Entry" widget (2025.15). Source:
  https://dayoneapp.com/guides/day-one-ios/creating-entries-in-day-one-for-ios/ and its iOS release notes
  (`docs/research/ui-teardown.md` section 3). **Verified**.
- **Apple Journal** (iOS 27): **+** opens suggestions and prompts first; "Show Suggested Moments" in Settings turns
  that off. Home Screen quick actions: New Entry, Add Photos, Record Audio. Source:
  https://support.apple.com/guide/iphone/write-in-your-journal-iph9824e83ce/27/ios/27 (teardown section 2).
  **Verified**.
- **Apple Voice Memos** (iOS 27): one Record button; "saved with the name New Recording or the name of your location,
  if Location Services is turned on"; the Action button can start one. Source:
  https://support.apple.com/guide/iphone/make-a-recording-iph4d2a39a3b/27/ios/27 (teardown section 7). **Verified**.
- **Polarsteps**: photos join a step only when the step is edited. Source: from memory, unverified (the host refused
  fetches, teardown section 5). **Unverified**.

### Edit right after the shutter (Honour)

- **Instagram** and **Snapchat** (iOS, Android): the editor opens straight after the shutter, before anything is
  posted or saved; its ✕ throws the shot away. Source: from memory, unverified. **Unverified**.
- **Apple Photos** and **Google Photos**: the camera keeps the shot; Edit is on the photo's own toolbar later (see
  "View one moment full screen"). **Verified** (as cited there).
- **Chronicles** (decision 0240): the editor opens by itself once the shot is accepted, the moment already kept, so
  its ✕ keeps the photo as taken and the editor says it is kept.

### A capture that could not be saved (Honour)

- **Google Photos** (Android): each item not yet in the cloud keeps a status on its own thumbnail: "Item isn’t backed
  up", "In Queue or Paused: Item isn’t currently backing up but it will eventually", "Permanent failure: Item
  permanently failed"; nothing leaves the library while it waits. Source:
  https://support.google.com/photos/answer/6193313 , read Nov 17, 2026. **Verified**.
- **Apple Photos** (iOS 26 and later): iCloud uploads are one library-wide state, read and paused for a day from one
  place ("open the Photos app, then tap Collections. Tap the profile button, then tap Pause"). Source:
  https://support.apple.com/en-us/108782 , read Nov 17, 2026. **Verified**.
- **Day One** (iOS): "An exclamation mark next to your avatar indicates a sync issue"; the state is in one place ("Tap
  the Profile Icon in the top right. Then tap Sync > Sync Status"). Source:
  https://dayoneapp.com/guides/day-one-sync/sync-status/ , read Nov 17, 2026. **Verified**.

### View one moment full screen (Return)

- **Apple Photos** (iOS 27): tap hides or shows the controls; named actions Share, Info, Edit, Delete; More holds
  Hide, Duplicate, Copy, Add To, Adjust Info; swipe up for details (caption, keywords, place); Back at the top left.
  Source: https://support.apple.com/guide/iphone/view-photos-and-videos-iph3d267610/27/ios/27 (teardown section 1).
  **Verified** (button positions unverified). Counter-example: 1 to 5 star ratings, off by default.
- **Google Photos** (Android): "At the bottom, tap [Share]", "At the bottom, tap Edit"; the rest under More, "At the
  top"; "you can swipe up to view the photo details". Source:
  https://support.google.com/photos/answer/6220402?hl=en&co=GENIE.Platform%3DAndroid and
  https://support.google.com/photos/answer/7362432?hl=en&co=GENIE.Platform%3DAndroid (teardown section 4).
  **Verified**.

### Reply to a moment; a thread across days (Return)

- **Apple Messages** (iOS 27): "Swipe right on the message bubble ... Touch and hold ..., then tap Reply"; the reply
  quotes the original in a focused view over a blurred conversation. Source:
  https://support.apple.com/guide/iphone/send-and-reply-to-messages-iph82fb73ba3/27/ios/27 . **Verified** (the
  "X Replies" label unverified).
- **Slack** (mobile): "Tap the message ... Tap Reply in Thread, or tap the Add a reply field"; a Threads list.
  Source: https://slack.com/help/articles/115000769927 . **Verified**.
- **Day One**: links entry to entry from selected text (2026.13); no backlinks documented. Source:
  https://dayoneapp.com/guides/tips-and-tutorials/linking-journal-entries/ . **Verified**.

### Show something while a moment's video loads (Return)

- **Apple, Human Interface Guidelines, Loading**: "Show something as soon as possible. If you make people wait for
  loading to complete before displaying anything, they can interpret the lack of content as a problem with your app or
  game. Instead, consider showing placeholder text, graphics, or animations as content loads, replacing these elements
  as content becomes available." Progress indicators are for loading that "takes more than a moment or two". Source:
  https://developer.apple.com/design/human-interface-guidelines/loading.md , read Dec 3, 2026. **Verified**.
- **Nielsen Norman Group, skeleton screens**: used "exclusively for full-page loads" and for waits under 10 seconds;
  under a second a skeleton or spinner "isn't necessary"; a pulsing skeleton "can potentially be distracting,
  annoying, or even create accessibility problems"; a skeleton that is only a frame with nothing in it risks users
  assuming "the page isn't working because the screen is mostly blank". Source:
  https://www.nngroup.com/articles/skeleton-screens/ , read Dec 3, 2026. **Verified** (a page's load, not a single
  video's; its caution on motion and on a bare frame is the part that carries over).
- **HTML `<video>`, MDN**: `poster` is "an image to be shown while the video is downloading. If this attribute isn't
  specified, nothing is displayed until the first frame is available, then the first frame is shown as the poster
  frame"; `preload` is "a mere hint" and its default differs per browser. Source:
  https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video , read Dec 3, 2026. **Verified**.
- **WebKit, iOS Safari** (the engine under a Home Screen web app): "we don't even begin loading media data until play()
  is called" (a WebKit engineer, bug 234743, status NEW); a poster image disappears on `play()` and the video "doesn't
  show frames until enough data has loaded", leaving the element blank; a suggested workaround is to call `load()`
  first and wait for `canplaythrough` before playing, which reporters say reduces the blink but does not remove it.
  Source: https://bugs.webkit.org/show_bug.cgi?id=234743 , read Dec 3, 2026; the 2016 policy post says Safari honours
  `preload="metadata"` only (https://webkit.org/blog/6784/new-video-policies-for-ios/). **Verified** (an open bug
  report, not a specification: current iOS behaviour is for the phone to say).
- **Apple Photos** (iOS), **Google Photos** (Android), **Instagram**: a video's tile or story shows its still frame,
  often with a small spinner over it, until the first frame plays. Source: from memory, unverified. **Unverified**.
- **Day One**: a video in an entry shows its thumbnail under a play mark until it is tapped. Source: from memory,
  unverified. **Unverified**.

What they share: the moment's own picture, or a plain field where the product has none, stands where the video will
be; a bare blank frame is the failure all of them name, and the pulse is the part most often warned against.

### A feed, resurfacing, "a year ago today" (Return)

- **Day One**: List under date headings; On This Day (from More or a Calendar date; excludes today; off per journal;
  its notifications a separate setting). Source: https://dayoneapp.com/guides/tips-and-tutorials/on-this-day-view/ .
  **Verified**.
- **Apple Photos** (iOS 27): from a memory, touch and hold, then Feature Less ("Feature This Day Less", "Feature This
  Place Less") or Delete Memory; "Reset Suggested Memories" undoes. Source:
  https://support.apple.com/guide/iphone/share-or-delete-memories-iph2af67b000/27/ios/27 . **Verified**.
- **Google Photos** (Android): memories carousel at the top; tap to advance, "To pause on a photo: Touch and hold
  it"; More, "Hide this date from all memories". Source:
  https://support.google.com/photos/answer/9454489?hl=en&co=GENIE.Platform%3DAndroid . **Verified**.
- **Apple Journal**: Insights shows streaks and word counts. Counter-example (VISION.md, Never: streaks). Source:
  https://support.apple.com/guide/iphone/build-a-journaling-habit-iph70107aec2/27/ios/27 (teardown section 2).
  **Verified**.

Recorded for the brought-back slip that reads as one of the owner's own entries (`docs/research/feed-surface.md`): how
adjacent apps set a resurfaced item apart from what the person wrote.

- **Day One** (iOS, Android, Mac): the resurfaced past is a view of its own, not a row among the entries. On This Day
  "surfaces more of your past moments in a cleaner, more immersive layout", reached from the More tab (iOS), the Sidebar
  or More button (Android) or the Journal pane (Mac), and at the bottom of the Today view opened from a Calendar date; it
  reads "the entries you've written on a day over the years"; "Show in On This Day" is a per-journal switch (Advanced,
  Hiding options). Source: https://dayoneapp.com/guides/tips-and-tutorials/on-this-day-view/ , read Dec 5, 2026.
  **Verified** (the quoted wording; the page does not say how the entries are listed or grouped).
- **Google Photos** (Android): memories are "a single featured memories carousel at the top of the Photos view", "above
  the photo grid": set apart from the library, one memory at a time; "Tap or swipe right or left" moves within a memory,
  "Swipe up or down" goes to another; "Featured memories are updated frequently"; the page gives no count. Hide a whole
  memory, a photo, a date or people from More. Source:
  https://support.google.com/photos/answer/9454489?hl=en&co=GENIE.Platform%3DAndroid , read Dec 5, 2026. **Verified**
  (wording; no count is stated).
- **Apple Photos** (iOS 14 guide): Memories are opened from the For You tab, and "In the top right of the screen is a See
  All button, which shows you all your Memories"; favourites are under See All. The page does not say whether the For
  You tab shows them as a list or a carousel, or how many. Source:
  https://support.apple.com/en-kg/guide/iphone/view-memories-iphd4f70e68f/14.0/ios , read Dec 5, 2026. **Verified**
  (wording only).

### Replay a walk; moments on a map (Return)

- **Day One**: a Map view; "Tap on the pins to view the entries associated with those locations"; long press on the
  map starts an entry there. Source: https://dayoneapp.com/guides/day-one-ios/journal-views-in-day-one-for-ios/ .
  **Verified**.
- **Apple Journal**: Places, a map of entries with a location. Source:
  https://support.apple.com/guide/iphone/view-and-search-journal-entries-iph6257be047/27/ios/27 . **Verified**.
- **Polarsteps**: a trip drawn as a route with steps; users report photos covering the path and straight lines
  between stops. Source: from memory, unverified (teardown section 5). **Unverified**.
- **Google Photos** (Android): a memory advances on a tap and pauses on touch-and-hold, with no visible control for either
  (its entry under the feed job has the words). Source:
  https://support.google.com/photos/answer/9454489?hl=en&co=GENIE.Platform%3DAndroid . **Verified**.
- **Apple Photos** (iOS): a memory plays as a movie with music; a tap shows a pause control and a strip of its photos to scrub.
  The music and the movie's pans are counter-examples (VISION.md, restraint; `replay-cinematography.md`). Source: from memory,
  unverified. **Unverified**.
- **Relive** (iOS, Android): a route replayed as a video, its photos popping up along the line, with a scrub bar. The flyover
  camera and the scrub bar are counter-examples here (screen direction; RR19, no progress bar). Source: from memory, unverified.
  **Unverified**.
- **Pikmin Bloom** (iOS, Android): the day's recap draws the path walked with what was planted along it, then steps and counts.
  The path is the model; the counts are a counter-example (Never: scores, tallies). Source: from memory, unverified.
  **Unverified**.
- **Strava**: a recorded activity as a map with its line, then pace, splits and kudos. The map is the model; the
  numbers and kudos are counter-examples (Never: fitness numbers, likes). Source: from memory, unverified.
  **Unverified**.

### Say a read is under way while nothing can be touched: the replay's "Reading the streets" (Return)

- **Apple, Human Interface Guidelines, "Loading"**: "If you make people wait for loading to complete before displaying
  anything, they can interpret the lack of content as a problem with your app"; "consider showing placeholder text,
  graphics, or animations as content loads"; "you use a *determinate* progress indicator when you know how long loading
  will take, and you use an *indeterminate* progress indicator when you don't". Source:
  https://developer.apple.com/design/human-interface-guidelines/loading.md , read Dec 3, 2026. **Verified**.
- **Apple, Human Interface Guidelines, "Progress indicators"**: "People tend to associate a stationary indicator with a
  stalled process or a frozen app"; indeterminate is for "unquantifiable tasks, such as loading or synchronizing complex
  data"; "Showing 90 percent completion in five seconds and the last 10 percent in 5 minutes can make people wonder if
  your app is still working and can even feel deceptive"; "Avoid vague terms like *loading*"; "When it's feasible, let
  people halt processing" (a Cancel). Source: https://developer.apple.com/design/human-interface-guidelines/progress-indicators.md
  , read Dec 3, 2026. **Verified**.
- **Nielsen Norman Group, "Progress Indicators Make a Slow System Less Insufferable"**: a looped animation "should be
  reserved for actions that take between 2-10 seconds" (the conclusion says 2-9; the article is not consistent); "we
  don't recommend looped animation for actions that take longer than 10 seconds"; "percent-done progress indicators
  should be used for longer processes that take 10 or more seconds". Source: https://nngroup.com/articles/progress-indicators
  , read Dec 3, 2026. **Verified** (a 1990s-era article restated; its cutoffs are rules of thumb).
- **Strava** (the developer API, an upload): "Uploading to Strava is an asynchronous process"; the activity "will not appear
  in other API requests until it has finished processing"; status is polled and says "Your activity is still being
  processed." with a null id until it is done; the mean processing time is "under 2 seconds". It gives a state in words and
  no percentage. Source: https://developers.strava.com/docs/uploads/ , read Dec 3, 2026. **Verified** (the API's
  behaviour, not the phone app's screen).
- **Our own, Go here** (`app/walk.tsx`, "Finding a route"): a pill over the map with a system spinner, a line of words and
  Cancel, while the map is covered and the camera steps through views. No percentage. Source: observed in the code, Dec 3,
  2026. **Verified** (code read; never seen on a phone).
- **Apple Maps, Google Maps** (iOS, Android): a base map draws tile by tile as it arrives, the streets coming in over a
  blank ground; no bar. A counter-example to covering the map while it is read, not a model for the replay, which keeps its
  cover so the camera's steps are never seen. Source: from memory, unverified. **Unverified**.
- **Relive** (iOS, Android): a finished route is "processing" before its video plays, a state in words with a bar. Source:
  from memory, unverified. **Unverified**. (Its video and its bar are counter-examples elsewhere in this file; RR19.)

What they share: a wait of a few seconds gets a sign that something is happening and, where the work can be counted, a
bar; a long wait gets the bar or the progress of what has been done, and a stationary screen reads as frozen. The two
rules of ours that pull against that are the replay's "no progress bar" (RR19, RC45, decision 0203) and "no spinner" for
its skeleton (decision 0087).

### Read a long note while the replay plays (Return)

The job: words shown for a few seconds over something that keeps moving, when there are more words than the room or the
time holds. Chronicles' own precedent is its video and memo (a long clip holds its card for its whole length, decision
0264) and the journal's "The entry goes on; open it to read the rest" (`journal/blocks.ts`).

- **W3C WCAG 2.2, 2.2.2 Pause, Stop, Hide (Level A)**: moving, blinking or scrolling information that starts
  automatically, lasts more than five seconds and sits beside other content needs "a mechanism for the user to pause,
  stop, or hide it", unless the movement is essential. Source: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide
  (read 2026-12-03). **Verified**. Auto-scrolling a note is moving text for more than five seconds; the replay's Pause
  is the mechanism, so it must hold the scroll too.
- **W3C WCAG technique SCR36** (moving text in a small window): "Scrolling the text in a small text window makes the
  content available for users who can read quickly enough"; the remedy is "a mechanism to stop the movement and make the
  entire block of text available statically", in a separate window or a larger section. Source:
  https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR36 (read 2026-12-03). **Verified**. An example
  technique, not a requirement: the evidence against a scrolling window as the only way to read.
- **Netflix timed text style guide (English)**: subtitles for adult programs "up to 20 characters per second", at most
  42 characters a line and two lines a subtitle. Source:
  https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-Timed-Text-Style-Guide (read 2026-12-03).
  **Verified**. The reading rate for timed words over moving picture: a dwell is sized by the characters shown, and
  the text is cut to a few short lines instead of shown whole.
- **Apple Journal** (iOS): "Nothing happens if you tap an entry"; the items inside an entry open full screen when
  tapped. Source: https://www.macstories.net/reviews/apples-journal-app-journaling-for-all/ (read 2026-12-03).
  **Verified** for the tap, and the review says nothing of how a long entry is cut in the timeline. A counter-example to
  a note that opens on a tap.
- **Google Photos** (Android): a memory advances on a tap and pauses on touch-and-hold (the entry under "Replay a walk"
  above), so a hold is already how a viewer stops a timed telling to read. **Verified** (that entry's source).
- **Instagram** (iOS, Android): a feed caption is cut with "more" after about 125 characters and opens in place; Stories
  have no caption field, their text is drawn on the picture, and advice for long Story text is to split it across Stories
  or lengthen its display time (the default is 5 seconds). Source: a search's summaries of marketing blogs (not
  Instagram's own pages, which redirected), from memory, unverified. **Unverified**.
- **Day One** (iOS): a timeline entry cut to a preview with a tap to the whole entry. Source: from memory, unverified.
  **Unverified**.

### Go from one moment to its place on the map (Return)

- **Day One** (iOS): a Map view among the journal's views; "Tap on the pins to view the entries associated with those
  locations". The page documents the map to the entry only, and says nothing of going from an entry to its place on
  the map. Source: https://dayoneapp.com/guides/day-one-ios/journal-views-in-day-one-for-ios/ , read Dec 6, 2026.
  **Verified**.
- **Apple Journal** (iOS): Places, in the sidebar: "You can see your entries based on their location with the map
  view"; "Entries that include a location, or photos with location information, are added to the map". The guide
  documents no jump from one entry to its place. Source:
  https://support.apple.com/guide/iphone/view-and-search-journal-entries-iph6257be047/ios , section "View entries by
  location", read Dec 6, 2026. **Verified**.
- **Apple Photos** (iOS) and **Google Photos** (Android): the info panel of a photo, opened by swiping up, shows where
  it was taken, with a small map that opens the place. Google's help page read on Dec 6 says only "swipe up to open
  the photo's info panel" and gives no location steps. Source: from memory, unverified. **Unverified**.
- The two verified apps put the map beside the list and open an entry from its pin; neither documents a link from
  an entry to its place. Used by `docs/research/moment-place-on-map.md` (the viewer's item and the arrival's pin take
  the photo apps' place-in-the-details as the lead, unverified).

### Come back to a place you marked, from anywhere (Return)

- **Google Maps** (Android, iOS): a place saved to a list (Favorites, Want to go, Starred places) is found again under the
  Saved tab and can carry a note; the lists open from anywhere, not only near the places. "Want to go" is a bucket list, the
  collector's attitude VISION.md refuses (Never; decision 0230), so it is a counter-example for what the list says of what is
  left. Source: https://support.google.com/maps/answer/7280933 (a search summary of Google's help page; the page itself was
  not opened). **Unverified**.
- **Apple Reminders** (iOS): a reminder can be set to fire "when I arrive" at, or leave, a place, and it sits in a list you
  can open at any time; Location Services must be on for it to fire. The ticks and due dates are counter-examples (Never:
  completion; nagging). Source: https://support.apple.com/en-kg/guide/iphone/set-location-based-reminders-iphdd13e4266/12.0/ios
  (a search summary of Apple's guide; the page itself was not opened). **Unverified**.

### Group and search (Return)

- **Day One**: tags with an Any/All filter; Media view filtered by Photos, Video, Audio, PDF. Source:
  https://dayoneapp.com/guides/tips-and-tutorials/tagging-guide/ . **Verified**.
- **Apple Voice Memos**: search reaches transcripts. Source:
  https://support.apple.com/guide/iphone/search-for-or-rename-a-recording-iph0e546e6ec/27/ios/27 . **Verified**.

### File a moment into a group as it is kept (Honour, Return)

- **Google Keep** (web): select the note, More, then "Add label" or "Change labels"; under "Label note" check a label
  or enter a name and Create; "You'll see the label at the bottom of the note." Source:
  https://support.google.com/keep/answer/6191044 . **Verified** (it says nothing of a recent or suggested label).
- **Google Keep** (Android, iOS): typing # in a note offers existing labels to apply or a new one to create. Source:
  from memory, unverified (2016 launch coverage; the support page covers only the menu). **Unverified**.
- **Day One** (iOS): while writing, More above the keyboard, then Tag: type a new tag or choose an existing one;
  hashtags in the text can become tags; no recent tags (a forum request). Source: from memory, unverified (the help
  page's host is blocked from cloud sessions). **Unverified**.
- **Pinterest** (mobile): Save, then choose a board or Create board, each time; on desktop a one-click save suggests a
  board with a chevron to change it. Source: from memory, unverified (host blocked). **Unverified**.
- **Adobe Lightroom Classic**: "Set as Target Collection", then B adds the selected photos to it; the Quick
  Collection is the default target. Source: from memory, unverified (host blocked). **Unverified**. A remembered
  target, one key per photo: the model for "the last thread first".
- **Adobe Lightroom** (mobile): an album's Camera icon captures straight into that album; "Auto add from device" per
  album. Source: from memory, unverified (host blocked). **Unverified**. A sequence mode: the album is chosen before
  the shutter.
- **Cam Albums, TidyCam, AlbumCamera** (iOS, third-party cameras): choose an album first, and every shot is saved
  into it until another is chosen. Source: from memory, unverified (App Store listings, host blocked).
  **Unverified**. The plainest "keep threading" mode; it puts a choice before the shutter.
- **Google Photos** Group Camera: a review screen after the shot, "Add" contributes it to the shared album. Source:
  from memory, unverified (host blocked). **Unverified**.
- **Chronicles** (decision 0253): after the moment is kept, Thread on the Add to this moment pill, one tap, the
  thread last added to first; nothing asked before the shutter, no mode.

### Record a walk: start, pause, stop (Honour)

- **AllTrails**: Record, then pause and resume, Finish to save; photos taken during the recording are placed on the
  line. Source: from memory, unverified (support.alltrails.com unreachable from cloud sessions, Nov 17). **Unverified**.
- **Komoot**: record a tour, then save it with highlights and photos placed on the map. Source: from memory,
  unverified (support.komoot.com unreachable, Nov 17). **Unverified**.
- **A capture's place against the recorded line** (`/investigate` capture-off-the-walker, Dec 1; the job: a photo, memo
  or note taken on a recording sits where the walker was, and never off the line):
  - **AllTrails**: a photo taken with the phone's own camera is placed from its embedded location ("If your phone's
    camera app saves location data with those photos, their locations can appear on your activity map as red dots");
    nothing found says it is matched against the recorded line by time. Source: a search summary of
    support.alltrails.com, "How to take photos while navigating" (the page itself answered 403 to the fetch, Dec 1).
    **Unverified**.
  - **Strava**: a photo is placed from its geotag, not its timestamp; users report a photo "from somewhere I wasn't"
    when the camera's tag is wrong, and ask for timestamp matching. Source: user reports found by search (a cyclechat.net
    thread, a Reddit thread, dcrainmaker.com), no Strava page read, Dec 1. **Unverified**.
  - **COROS**, **GPSTuner** and **Lightroom Classic with a GPX file**: place a photo by its timestamp along the
    recorded track, which is the fix people use for a wrong geotag; COROS also lets a finish-line photo be placed by
    hand. Source: search summaries (support.coros.com answered 403 to the fetch, Dec 1). **Unverified**.
  - Neither way is recorded as checking a bad first fix after a gap. The apps that take the photo's own location show
    the error this job's bug is: the capture keeps a position the recorded line does not.
- **Organic Maps**: a track recorder kept as a track among bookmarks, offline, without an account. Source: from
  memory, unverified (organicmaps.app unreachable, Nov 17). **Unverified**.

### End a recording left running; trim its end (Honour, Return)

- **Apple Watch Workout** (watchOS 8 guide): "End Workout Reminder" "will also remind you to end your workout, in case
  you get distracted when you're cooling down"; with Start Workout Reminder it is changed in the watch's Settings ›
  Workout, or the iPhone's Watch app › My Watch › Workout, and the reminders are on by default. The page does not say
  what an ignored reminder does. Source: https://support.apple.com/en-kz/guide/watch/apde0be691be/8.0 , read Nov 27,
  2026. **Verified**.
- **Strava**: Crop, from an activity's ellipsis menu on the web and in the app, trims the start or the end of a GPS
  activity (resting time, a motor-assisted part, GPS errors); a middle part needs a split first, and a crop cannot be
  undone. Source: from memory and a search summary, unverified (support.strava.com unreachable from cloud sessions,
  Nov 27). **Unverified**.
- **AllTrails**: "How do I crop the length of my recording": for a Navigate session left running ("driven off by
  accident"), the activity's end point is dragged back on the map, on the web the end only, in the app the start or
  the end. Source: from memory and a search summary, unverified (support.alltrails.com unreachable, Nov 27).
  **Unverified**.
- **Garmin Connect**: an activity's Edit › Trim Activity cuts its start or end by time or distance and recalculates
  its stats, for some activity types only. Source: from memory and a search summary, unverified (garmin.com
  unreachable, Nov 27). **Unverified**.
- **Gaia GPS** (Android): crop the start or the finish of a recorded track. Source: from memory and a search summary,
  unverified (help.gaiagps.com unreachable, Nov 27). **Unverified**.

None of them ends a recording by itself: the watch asks while it runs, the others trim afterwards by hand from a
menu, and none offers the cut point it infers (an inference from the pages and summaries, not their words).

### Suggest a way on foot (Earn)

- **Apple Maps** (iOS 27): "Touch and hold anywhere on the map or enter an address in the search field, then tap the
  directions button", then "Tap Go or Steps for the route you want to take"; Options, below Directions, avoids
  "hills, stairs, or busy roads". Saved and custom walks or hikes are separate topics. Source:
  https://support.apple.com/guide/iphone/get-walking-directions-iph8eae299d1/ios , read Nov 17, 2026. **Verified**
  (how several routes are listed is not on the page).
- **Komoot**: planned routes with surface and way types and a difficulty. Source: from memory, unverified.
  **Unverified**.
- **Google Maps**: a destination, then "Add stop" and a search along the route by category, results as pins with the
  minutes each adds. Source: from memory, unverified. **Unverified**. A counter-example in part: minutes rank the stops.
- **Roadtrippers**: a start and an end, then categories of place shown within a distance of the route, added one by one
  to an itinerary. Source: from memory, unverified. **Unverified**. A counter-example in part: an itinerary is a list.
  More, by search summary, Nov 28, 2026 (**partly verified**, the pages were not opened): the distance off the route is a radius drawn as a
  shaded area along it (5 miles by default on the phone, 30 on the desktop site); a stop can be held as an unrouted waypoint that does
  not change the route; stops are ordered "by what is most efficient"; Autopilot is curated. Source: support.roadtrippers.com's help
  centre (Planning a Trip) and Roadtrippers' press release on its itinerary planner. Recorded by `/slice journey-pick`.

### Mark ground that is hard on foot (Earn)

None of these pages could be fetched from the cloud session (Nov 19, DNS refused); each line comes from a search result's summary of
the page, so all are leads. Recorded by `/investigate` (`docs/research/walkability-car-ground.md`).

- **Google Maps**: walking directions carry a caution in words, "Use caution – walking directions may not always reflect real-world
  conditions"; nothing marks the ground on the map. Source: quoted at https://walksydney.org/2018/12/10/pedestrians-left-at-the-kerb-by-google-maps/
  (search summary, page not read). **Unverified**.
- **Komoot**: route warnings (off-grid sections, steps, steep or dangerous terrain) add information the map does not show; the
  distance indicator shows which section a warning applies to. Source: https://www.komoot.com/help/warnings (search summary, page
  unreachable Nov 19). **Unverified**.
- **AccessMap** (Seattle, web): footways coloured by how their incline affects pace, an inaccessible one as a dotted red line, with a
  legend. Source: https://taskarcenteratuw.github.io/tcat-wiki/accessmap/user-manual/interface (search summary, page unreachable
  Nov 19). **Unverified**. A counter-example in part: red as a verdict.
- **Aviation charts** (Esri's charting conventions): restricted airspace drawn with a hatched band along the inside of its boundary,
  not a filled interior. Source: https://desktop.arcgis.com/en/arcmap/latest/extensions/aviation-charting/symbolizing-restricted-airspace.htm
  (search summary, page unreachable Nov 19). **Unverified**.

### See a recording now, or later, as it ends (Return)

Recorded by `/investigate walk-review-opt-in` (Dec 13; `docs/research/walk-review-opt-in.md`): what a person is shown the moment they
end a recording, and whether looking at it can wait.

- **Apple Watch** (Workout, watchOS 7 guide): "Swipe right, then tap End", then "Turn the Digital Crown to scroll through the results
  summary, then tap Done at the bottom"; the fuller look (route, pace, history) is in the Fitness app on iPhone, later, by tapping a
  workout. The summary comes at once and Done dismisses it. Source: https://support.apple.com/en-asia/guide/watch/apd91635a9e6/7.0 .
  **Verified**.
- **Strava** (iOS, Android): "Pressing the Finish button will take you to the save activity screen"; Save Activity, or Discard Activity
  with a confirm ("there is no way for Strava to recover the activity"); the details are viewed later, "after it is done syncing". A step
  between ending and the record, but its choice is keep or throw away, not now or later. Source:
  https://support.strava.com/hc/en-us/articles/216917397-Recording-an-Activity . **Verified**.
- **Relive** (iOS, Android): the video is made from an activity on request ("All users can create a video with up to 10 photos and
  video clips"); the page read does not show what comes right after a recording ends. Source:
  https://support.relive.com/kb/guide/en/how-to-create-a-relive-video-GC0y9odBLN/Steps/3682288 . **Unverified** (the flow).
- **AllTrails**: Finish saves the recording, found later under Activities in the profile. Source: a search summary of
  support.alltrails.com, "How to track and record an activity" (the page answered 403 to the fetch, Dec 13). **Unverified**.

### Ask how it went, just after (Honour, Return)

Seen only as search summaries from a cloud session (Nov 20; the pages could not be fetched). Recorded by `/investigate`
(`docs/research/walk-notes.md`), where the same pattern is used for the owner's own walk notes, not for an app feature.

- **Strava**: after an activity, the save or edit screen asks "How did that activity feel?", optional, a 1-10 scale on mobile
  (a slider on the web), feeding its effort features; it can be added later, one activity at a time. Source:
  https://support.strava.com/hc/en-us/articles/360032535512-Perceived-Exertion (search summary, page not read). **Unverified**.
  A counter-example in part: the answer is a number.
- **Apple Journal** (iOS 17.2 and later): suggestions built on the device from photos, workouts and places visited, and open
  reflection prompts beside an empty entry. Source:
  https://www.apple.com/newsroom/2023/12/apple-launches-journal-app-a-new-app-for-reflecting-on-everyday-moments/ (search summary,
  page not read). **Unverified**.

### Say what an area holds: findable places apart from the places you go into (Earn)

- **Atlas Obscura** (web and app): lists only curiosities and odd places, each a page; restaurants and shops are not in
  it. Source: from memory, unverified. **Unverified**.
- **Google Maps** (Android and iOS): nearby search offers chips by type (Restaurants, Coffee, Shopping, Things to do,
  Hotels); landmarks and attractions sit under "Things to do", apart from places to eat or shop. Source: from memory,
  unverified. **Unverified**.
- **Walk Score** (web): groups nearby amenities by type (dining and drinking, groceries, shopping, errands, parks,
  schools, culture and entertainment) and sums them into a 0-100 score. Counter-example (Never: scores); the grouping by
  type is the model. Source: from memory, unverified. **Unverified**.

### Places worth noticing nearby (Earn)

- **Pikmin Bloom** (iOS, Android): postcards come from Niantic's Wayspot database (Ingress portals, PokéStops), seeded from
  the Historical Marker Database and grown by players' nominations under "a great place to explore … unique story";
  Decor Pikmin use OpenStreetMap and Foursquare place types. Source: docs/research/small-places-wayspots.md (Nov 14, with
  its URLs). **Verified**.
- **Google Maps** (iOS, Android): "Things to do" and the Explore sheet list attractions by category, ordered with star
  ratings and review counts. A counter-example (VISION Never: ratings, popularity). Source: from memory, unverified.
  **Unverified**.
- **Atlas Obscura** (iOS): a curated editorial list of odd places near you, each with a written entry. A counter-example
  (editorial guidance, and its terms forbid reuse of its data). Source: from memory, unverified; the terms from the
  research pass of Nov 17 (research_notes, state_city_nonprofit). **Unverified**.

### Say what a place is, once you are there (Earn)

- **Public Art PDX** (iOS): a tapped pin shows a picture, details of the artwork and a description or artist's statement; the collection is
  searched by title, artist or medium. Source: https://apps.apple.com/us/app/id416967691, read 2027-01-02, not the app. **Verified**.
- **Historical Markers** (iOS): the full plaque text, photos and links. Source:
  https://apps.apple.com/us/app/historical-markers/id355474646, read 2027-01-02, not the app. **Verified**.
- **Street Art Cities** (iOS): artwork information and artist backgrounds; also pieces marked as seen, badges and a streak. A
  counter-example (VISION Never: streaks, badges). Source: https://apps.apple.com/app/street-art-cities/id1161541872, read 2027-01-02, not
  the app. **Verified**.

### Mark a town's staples: the tourist office, the hall, the library (Earn)

- **Michelin town plans** (print): practical facilities, tourist information points, post offices, hospitals and police
  among them, are marked with their own symbols beside the places of interest, and the red guides give each town's tourist
  office address. Source: a bookseller's listing of a Michelin street plan and a guidebook review, read as search
  summaries (Nov 21), not Michelin's own legend. **Unverified**.
- **OpenStreetMap tagging** (the data, not an app): a town's or region's tourist office is `tourism=information` with
  `information=office`; a visitor centre tied to one attraction is `information=visitor_centre`, and the wiki says the two
  are not the same. Source: https://wiki.openstreetmap.org/wiki/Tag:information%3Doffice and
  https://wiki.openstreetmap.org/wiki/Tag:information%3Dvisitor_centre, read as search summaries (Nov 21). **Unverified**.
- **Apple Maps** (iOS): civic places (a town hall, a library, a post office, a station) are drawn on the base map with
  their own glyphs at the zooms they fit, with no switch and no list. Source: from memory, unverified (`specs/town-fixtures`,
  Nov 18). **Unverified**.
- **AllTrails** (iOS, Android): a trailhead's facilities (parking, toilets, a visitor centre) are a row of words and glyphs
  above its description. Source: from memory, unverified. **Unverified**.
- **Foursquare / Swarm** (iOS): a town hall or a station is a place to check in to, counted and ranked. A counter-example
  (VISION Never: tallies). Source: from memory, unverified. **Unverified**.

### Show the kinds of everyday place you care about on the map, unnamed (Earn)

Recorded for Everyday places (`docs/research/everyday-places.md`, Dec 12).

- **OsmAnd** (Android, iOS): "Menu → Configure map → POI overlay…" picks one or more categories (Android: "switch between
  selecting one or more points of interest"), and every place of them is shown on the map, "with an orange circle (starting
  at zoom level 9)"; "By default, Favorites and points of interest (POI) are displayed without names", names being a
  separate setting ("Point Labels"); a tap opens the place's context menu. Source:
  https://docs.osmand.net/docs/user/map/point-layers-on-map and https://docs.osmand.net/docs/user/map/configure-map-menu
  (read Dec 12). **Verified**. The model: chosen kinds, a mark each, no name; Chronicles departs in drawing the mark in
  quiet ink rather than a loud circle, under its finds.
- **Google Maps** (Android, iOS): "use the category buttons for search suggestions" at the top of the screen; results
  come as "red mini-pins or red dots, where mini-pins show the top results. The square pins are ads", and a pin's details
  carry "ratings or reviews". Source: https://support.google.com/maps/answer/3092445 (read Dec 12; the page does not
  name the Coffee button itself). **Verified**. A counter-example (VISION Never: ratings, "top results", ads); a search
  you start each time, not a layer that stays.
- **Apple Maps** (iOS): cafés and shops are drawn on the base map with a glyph of their kind and their name at the zooms
  the map chooses, with no switch for which kinds. Source: from memory, unverified. **Unverified**.

### Places that share a spot on the map (Earn)

- **Leaflet.markercluster** (web map library): markers that stay together at the bottom zoom are spread out when
  their cluster is clicked (`spiderfyOnMaxZoom`, on by default), each on a drawn leg back to the shared point
  (`spiderLegPolylineOptions`: weight 1.5, colour #222, opacity 0.5); otherwise a cluster "shows the marker count in a
  circle". The legs are the model for `fix mark-overlap`'s row (drawn at once, not on a click, since two or three marks
  need no tap to part); the count is a counter-example (nothing is a score). Source:
  https://github.com/Leaflet/Leaflet.markercluster , read Nov 18, 2026. **Verified**.
- **Google Maps** (Android SDK marker clustering): nearby markers merge into one bubble with their number. A
  counter-example (a count). Source: from memory, unverified (developers.google.com unreachable from the session).
  **Unverified**.
- **Apple MapKit** (`displayPriority`, `collisionMode`): an annotation of lower priority that collides with another is
  hidden until the map zooms in. Not followed: a hidden mark is a place lost from the walk. Source: from memory,
  unverified (the page returned no body). **Unverified**.

### Choose among a journal's views (Return)

Recorded for Chronicle's section bar (`docs/research/chronicle-chips.md`, G36).

- **Day One** (iOS): a journal's views are List, Calendar, Media and Map: "The view options are along the top of the
  app. Each one is a tap away." One control per view. Source:
  https://dayoneapp.com/guides/tips-and-tutorials/journal-views-in-day-one-for-ios/ , read Dec 3, 2026. **Verified**
  (the views and the wording; the page shows no second control for the same view).
- **Journey** (iOS, Android): the views are named Journey, Calendar, Media and Atlas (the map of geo-tagged entries):
  "When you select an entry from Journey, Calendar, Media, or Atlas view, Journey opens the timeline interface."
  Source: https://support.journey.cloud/en/categories/app-interface-functionalities/articles/timeline-interface-in-journey ,
  read Dec 12, 2026. **Verified** (the names only; how a person switches between them is not said, and the Android help
  page answered 503).

### Where you have been: visits and history (Return, Earn)

- **Google Maps Timeline** (Android): kept on the device ("saving each of your devices' precise locations to that
  device"); opened from the profile picture, "Your Timeline"; a day chosen from **Today** at the top; tabs Places,
  Cities, World; a wrong visit edited from "Select place", one removed with More, then Remove. Source:
  https://support.google.com/maps/answer/6258979?hl=en&co=GENIE.Platform%3DAndroid , read Nov 17, 2026. **Verified**.
- **Apple Maps Visited Places**: "helps you keep track of places you've been, so you can easily revisit or share
  them later"; kept for 3 months, 1 year or Forever, chosen when turned on; one place removed from its card's More,
  or Clear History at the bottom of the list; end-to-end encrypted. Source:
  https://support.apple.com/guide/personal-safety/ipsae6d4500b/web , read Nov 17, 2026. **Verified**.
- **Fog of World**: the map stays fogged except where you have been; a percentage explored and levels.
  Counter-example (Never: coverage, levels); the fog alone is the model for our faint fog. Source: from memory,
  unverified. **Unverified**.
- **Swarm**: a check-in marks a place with an optional note and photo; a history map of places checked into, with
  streaks and stickers (counter-examples). Source: from memory, unverified. **Unverified**.
- **Strava personal heatmap**: every recorded activity's line overlaid on one map, brighter where you have gone more often,
  filtered by sport and date; a subscriber feature. Counter-example for the brightness (frequency drawn as intensity; the
  owner chose one even tone, decision 0222); the overlay of your own lines turned on and off is the job of Where I've been.
  Source: from memory, unverified (recorded for `specs/where-ive-been`, Nov 18). **Unverified**.

### Choose what you are shown: a long list of switches (Earn)

Recorded for the What I'm into page (decision 0192, `specs/what-im-into-page`).

- **iOS Settings, Notifications** (iOS): the Notifications page lists the apps under "Notification Style"; a tap on
  one opens that app's own page of switches (Allow Notifications, Time Sensitive Notifications, Badges), with "Customize
  Notifications" a further row for the app's types; each switch acts at once, there is no Save, and Back returns.
  Source: https://support.apple.com/guide/iphone/change-notification-settings-iph7c3d96bab/ios , read Nov 18, 2026.
  **Verified**.
- **Android system settings, an app's notification categories** (Android 8 and later): each app's notification
  settings are a page of their own listing its categories, each a switch, which the app may gather under group
  headings ("Notification channel settings with groups for personal and work accounts"). Source:
  https://developer.android.com/develop/ui/views/notifications/channels , read Nov 18, 2026. **Verified**.
- **Google Maps** (iOS, Android): Settings, then Notifications, opens a page of its own whose switches sit under
  plain section headings; the headings scroll away with their rows. Source: from memory, unverified. **Unverified**.
- **AllTrails** (iOS): Filters opens a full-screen page of sections (activities, difficulty, length, attractions), a
  heading over each block of chips; a filter for one search, not a lasting preference. Source: from memory,
  unverified. **Unverified**.
- **iOS Contacts** (iOS): a plain list whose letter headings stay pinned at the top while their names scroll under
  them, the next heading pushing the last one out. Source: from memory, unverified. **Unverified**.
- **iOS Settings, Notifications, the per-app summary line** (iOS): under each app's name in the Notifications list a
  short line says how its notifications are set ("Deliver Quietly", "Off", "Banners, Sounds, Badges"), in words and with
  no count. The precedent for a kind row's quiet line naming what was changed (`what-im-into-page` WI18, audit 7).
  Source: from memory, unverified. **Unverified**.
- **iOS navigation bar, the back button's title** (iOS): a pushed page's back button carries the previous screen's
  title ("‹ Settings"), and VoiceOver speaks it with "back button"; with no room the title drops to "Back" or the
  chevron alone. The precedent for Back reading "Walk" from the walk (WI20, audits 8, 10, 14). Source: from memory,
  unverified. **Unverified**.

### Hide a kind of thing from one item (Earn)

Recorded for hiding a kind of place from its card (`docs/research/poi-hide-from-card.md`, decision 0253).

- **Google Discover** (Android, the Google app): a card's More, at its bottom right, offers "Not interested in [Topic]"
  or "Don't show content from [Source]": two levels from one item. Undone under Settings, Interests, Not interested,
  Unhide (the page warns its settings are being updated). Source: https://support.google.com/websearch/answer/2819496?hl=en ,
  read Nov 21, 2026. **Verified**.
- **YouTube**: a video's More (the three dots beside its title, on Home or Watch Next) offers "Not interested" (then
  "Tell us why") and "Don't recommend channel"; the feedback is cleared together in My Activity, not one by one. Source:
  https://support.google.com/youtube/answer/6342839?hl=en , read Nov 21, 2026. **Verified**.
- **OsmAnd** (iOS, Android): which POI categories show is chosen in Configure map, POI overlay, not from a POI's own
  menu; a quick action "Show/hide POI" for a chosen category can sit on the map screen. Source: from memory and forum
  threads in search results, unverified (osmand.net could not be reached from the session). **Unverified**.

### Keep the map's focus clear of a raised sheet (Earn)

Recorded for the walk's map under its raised drawer (`docs/research/walk-map-under-drawer.md`, Nov 20). The docs
hosts were unreachable from the cloud session, so the app lines are from memory.

- **Google Maps** (iOS, Android): pulled up, a place's or a trip's sheet leaves the map above it, and the blue dot or
  the place is moved into that part, not left under the sheet. Source: from memory, unverified. **Unverified**.
- **Apple Maps** (iOS): with the card at the bottom raised, the map's centre sits in the part left above it. Source:
  from memory, unverified. **Unverified**.

### Browse what is near from the map you walk on (Earn)

Recorded for Explore in Navigate (`docs/research/explore-in-navigate.md`, Nov 22). support.alltrails.com and
9to5google.com were unreachable from the cloud session; those lines rest on search summaries, not the pages.

- **Apple Maps** (iOS 15 guide): nearby places start from the search card's "Find Nearby" categories over the one map;
  "swipe up on the information card to see all results", and "drag the map to another area … then tap Search Here".
  Source: https://support.apple.com/en-asia/guide/iphone/iphbaf51b2c0/15.0/ios (read Nov 22, partly as a summary).
  **Verified**.
- **Google Maps** (Android, iOS, 2024-25): the Explore tab's content is a sheet over the same map, which can be lowered
  but not hidden; the tab itself stays (Explore, You, Contribute). Source: 9to5google, "Google Maps redesign sheets"
  (Jan 21, 2025) and the bottom-bar redesign (Jul 31, 2024), from a search summary. **Unverified**.
- **AllTrails** (iOS, Android): Explore (find trails, list or map) and Navigate (record an activity) are separate tabs;
  a trail is followed by opening it from Explore and tapping Start, or from Navigate with "Add route". Source:
  support.alltrails.com, "Understanding the AllTrails App" and "Using the Navigate feature", from a search summary.
  **Unverified**. The split Chronicles leaves (0258): its Explore is the ground around you on foot, not a catalogue
  you drive to.

### Bring the map back to north while following (Earn)

- **Apple Maps** (iOS 27): "Tap [the Tracking Off button]. Your position is marked in the middle of the map. The top
  of the map is north." Then "Show your heading instead of north at the top: Tap [the Tracking On button]." and
  "Resume showing north at the top: Tap [the Tracking On With Heading button] or [the Compass button]." (the buttons
  are icons; the bracketed names are the page's own alt text). The page does not say whether the map keeps following
  once the compass is tapped. Source: https://support.apple.com/guide/iphone/set-up-maps-iph10d7bdf26/ios , read
  Nov 18, 2026. **Verified**.
- **Apple Maps in CarPlay** (iOS 27): when not following directions, "Show your current location: Tap [the Tracking
  Off button]. Your position is marked in the middle of the map." and "Show your heading at the top of the screen: Tap
  [the Tracking On button]. To resume showing north at the top, tap [the Tracking On Heading button]." Source:
  https://support.apple.com/guide/iphone/change-the-map-view-iph93c7df449/ios , read Nov 18, 2026. **Verified**.

Both make heading or north a state of the location button, and back to north one tap, with the walker's position the
centre of the map. `tend map 15` (CP4) cited the CarPlay page; that the position stays in the middle "throughout", so
back to north keeps following, is that run's reading: neither page says it in words.

### Draw a town's border on the map (Earn, Return)

- **OpenStreetMap Carto** (osm.org's standard style): borders are lines only, in a muted purple
  (`@admin-boundaries: #8d618b; // Lch(47,30,327)`); a town's (admin level 8) from zoom 12 is a 1.4 px line dashed
  `8,2,2,2,2.5,2,2,2` over a white 1.4 px backing line, 1.6 px from zoom 14; no fill. Source:
  https://raw.githubusercontent.com/gravitystorm/openstreetmap-carto/master/style/admin.mss , read Nov 17, 2026 (the
  T33 comparison) and again Nov 18, 2026. **Verified**.
- **Positron** (our base map, OpenMapTiles): only state (dashed) and country borders, both `rgb(230, 204, 207)`, a
  pale pink; no town borders, no fill. Source: https://raw.githubusercontent.com/openmaptiles/positron-gl-style/master/style.json ,
  read Nov 17 and Nov 18, 2026 (its `boundary_state` and `boundary_country_*` layers). **Verified**.
- **Organic Maps**: country and region borders only, in warm greys (`@border_country: #63635C`,
  `@border_region: #73726B`) at 0.7 opacity, regions dashed; no town borders, no fill. Source:
  https://raw.githubusercontent.com/organicmaps/organicmaps/master/data/styles/default/include/Basemap.mapcss and
  https://raw.githubusercontent.com/organicmaps/organicmaps/master/data/styles/default/light/colors.mapcss , read
  Nov 17 and Nov 18, 2026. **Verified**.
- **Google Maps**: a searched town is outlined with a red or pink dashed line, no fill, nothing dimmed outside it.
  Source: from memory, unverified (its help pages read for T33 do not describe it). **Unverified**.

A border is a quiet line in a hue the map's other layers do not use, and none tints the region. Our tinted,
firm-edged town (TB10) is our own; decision 0199 chose cocoa `#6e4f3f`, beside Organic Maps' warm greys, from this
comparison.

### A reminder that arrives while you are busy (Return)

- **iPhone Notification Center** (iOS 27): "Unless you have notifications silenced with a Focus, iPhone displays them
  as they arrive"; Notification Center keeps them ("Swipe down from the top-left corner. Then you can scroll up to see
  older notifications, if there are any"); one leaves when the person clears it ("Swipe left on the notification or
  group of notifications, then tap Clear or Clear All"), and a muted app's go "directly to Notification Center".
  Source: https://support.apple.com/guide/iphone/view-and-respond-to-notifications-iph6534c01bc/ios , read Nov 18,
  2026. **Verified**.
- **Android notifications** (Android Help; "Some of these steps may vary based on your device"): "At the top of your
  screen, notifications show when you swipe down"; one is dismissed by the person ("To dismiss one notification, swipe
  it left or right"); notification history, where the device has it, keeps "Snoozed notifications", "Recently
  dismissed notifications" and "A history of the day’s notifications". Source:
  https://support.google.com/android/answer/9079661?hl=en , read Nov 18, 2026. **Verified**.

On both pages a notification leaves the list when the person clears it, and neither describes one dropped unseen
(an inference from what the pages say, not their words). That is the model `tend explore 21-24` followed (a fire
waits until a place in front can show it). Those runs wrote "until it is seen", from memory; the pages say it stays
until it is cleared.

### Guide a drive (Earn)

- **Apple Maps** (iOS 27): directions from a search or a press on the map, then Go or Steps; the route card lists several driving
  routes, each with its time and distance; spoken directions go on with the phone locked or another app open; Options, below
  Directions, has an Avoid section. Source: https://support.apple.com/guide/iphone/get-driving-directions-ipha84a94043/ios , read
  Nov 18, 2026 through a fetcher that summarised the article's body (not verbatim). **Partly verified**. A counter-example in part:
  several routes ranked by time.
- **Organic Maps**: turn-by-turn driving on OpenStreetMap, on the device, with no account; voice guidance optional. Source: from
  memory, unverified (organicmaps.app unreachable from cloud sessions). **Unverified**.
- **Google Maps**: a route with its arrival time, spoken turns, "faster route available" prompts and rerouting said aloud. Source:
  from memory, unverified. **Unverified**. A counter-example: the prompt to change route is the nag this product leaves out.

### See the towns ahead on the road you're driving (Earn)

- **Garmin Drive** (Drive 52, Drive 5 Pro): "While you are traveling on a highway or navigating a route that includes a highway,
  the Cities Ahead tool provides information about upcoming cities along the highway"; for each city "the distance to the highway
  exit and the services available". Source: https://www8.garmin.com/manuals/webhelp/drive52/EN-US/GUID-346636C4-D7A6-41F3-92F1-C9218CA3A685.html ,
  read Dec 13, 2026 through a fetcher. **Verified**. The model: no route needed, a list along the road. Recorded by `/investigate towns-ahead`.
- **Garmin DriveTrack 71**: "From the map, select Map tools > Up Ahead"; the road-signs list "is available only while you are
  traveling on a highway or when your route includes a highway". Source:
  https://www8.garmin.com/manuals/webhelp/garmindrivetrack71/EN-US/GUID-033B9E44-1B66-4923-9E36-F2DB57CA85A4.html , read Dec 13, 2026
  through a fetcher. **Verified**. Opened by the user from the map's tools, never pushed.
- **iExit** (iOS): "It figures out where you are on the Interstate, and shows you what's ahead"; only on US limited-access highways;
  no destination is asked. Source: https://apps.apple.com/us/app/iexit-interstate-exit-guide/id401746066 , read Dec 13, 2026 (the
  developer's listing). **Verified**. The model for no destination; a counter-example in part: "which station is cheapest" ranks.
- **Apple Maps** (iPadOS 16): stops are found along a route only "while following a route", from Add Stop on the route card.
  Source: https://support.apple.com/guide/ipad/find-stops-along-your-route-ipad590dd01f/16.0/ipados , read Dec 13, 2026 through a
  fetcher's summary (cut off). **Partly verified**. The counter-model: it needs a destination.

### Keep a drive as part of the day (Honour, Return)

- **Apple Voice Memos**: the Action button can start a recording, saved with the name of your location. Source: support.apple.com,
  as read by the session that ran the gate for decision 0218 (Nov 18, 2026). **Verified there, not re-read here**. The model for a
  capture without the screen.
- **Polarsteps**: a trip as a route with steps; users report straight lines between stops. Source: from memory. **Unverified**. The
  model for the road in a replay, and the straight lines are what to avoid.
- **Google Maps Timeline**: kept on the device, and it records your day unasked. Source: as read by the same session. **Verified
  there, not re-read here**. A counter-example: nothing here is started for you.
- **iOS Driving Focus**: silences notifications while driving. Source: from memory. **Unverified**.
- **Google Maps Timeline** (Android, iOS): "off by default for your Google Account and can only be turned on if you opt in"; once
  on, it works by "automatically saving your visits and routes", so the drive and the places stopped at along it are kept
  together. Source: https://support.google.com/maps/answer/6258979 , read Nov 27, 2026 through a fetcher. **Verified**. The model for
  the drive and its stops kept as one day; the counter-example stays its recording unasked once opted in.
- **Polarsteps** (Android, iOS): the Travel Tracker is turned on when you create a trip, and the route between places is kept with
  the trip; it does not start by itself. Source: a search result's summary of support.polarsteps.com (the articles returned 403,
  Nov 27, 2026), not read. **Unverified**. The model for one start that keeps the travel between stops.

### Compose a plan from several choices: one page, a filter sheet, or steps (Earn)

Looked up Nov 18, 2026, for the owner's question on shop facets ("we might opt to using a step form like a wizard, but that decision
depends on how other apps handle this"). Every line here is from a web search's summary of the page named, not from the page read in
full: **partly verified** at best.

- **Roadtrippers Autopilot**: a short run of steps. A start and a destination first, then "a few simple questions" (who is
  travelling, where to eat and stay, interests, the vehicle); the plan it returns is a starting point that can be edited, and a
  suggestion can be asked for one stop at a time. Source: https://support.roadtrippers.com/hc/en-us/articles/24995143275412 and
  https://roadtrippers.com/autopilot , by search summary. **Partly verified**. The nearest precedent for a wizard: used once per
  trip, for a plan of days.
- **Komoot**: steps, because order matters. Plan, then the sport and the fitness level, then the destination: the sport changes
  which paths can be routed, so it is asked first. Source: third-party how-to guides (mantel.com, cyclingweekly.com), by search
  summary. **Partly verified**.
- **Airbnb**: the constraints are a place, dates and guests, each its own small step in one search panel; since 2022 the first
  screen leads with categories to pick from, not the question "where". Source: https://www.airbnb.com/2022-summer and a design
  critique (ixd.prattsi.org), by search summary. **Partly verified**.
- **Ecommerce filtering on a phone (Baymard)**: facets live in a separate layer (a full-screen sheet) with a sticky Apply, and the
  filters applied stay visible outside it so they can be removed without reopening it. Source:
  https://baymard.com/guidelines/1125-apply-buttons-in-mobile-filtering-interfaces and
  https://baymard.com/blog/how-to-design-applied-filters , by search summary. **Partly verified**. Its counts beside each value
  are what this product leaves out.
- **NN/g on wizards**: a wizard is steps in a set order where later steps can depend on earlier answers; it suits novices and
  processes done rarely (setup, configuration). Source: https://www.nngroup.com/articles/wizards/ , by search summary (the article's
  full list was not retrieved). **Partly verified**. Other pattern libraries (PatternFly, Visa) say never to use one where a single
  page would do; that is theirs, not NN/g's.

What they share: steps are used where an answer changes what the next question is (Komoot's sport), or where the plan is large and
made rarely (a road trip of days); filters that are independent of each other sit together, on the page or in one sheet, with what
is applied left in view.


### Tying a moment to a place (Honour)

- **Swarm (Foursquare)**: the person picks the venue from the places near them and checks in; the nearest is never assumed. Source: from memory, unverified.
- **Day One**: an entry's place is offered from nearby places; the writer picks one or none. Source: from memory, unverified.
- **Apple Journal**: a place is a suggestion the person attaches or leaves; nothing is attached unseen. Source: from memory, unverified. Used by `specs/tap-to-capture-places` and `specs/moment-assignment-fallback` (with Day One and Swarm: all three ask while the entry is written; ours asks after the capture, which stays one tap).
- **Google Maps**: a place's sheet carries "Add photos"; the photo taken or picked goes to that place in one step, with nothing armed for a later one (public, unlike ours). Source: from memory, unverified. **Unverified**. Used by `specs/capture-at-a-place`.
- **Swarm (Foursquare)**: the check-in screen for the chosen venue has a camera button in line; the photo belongs to that check-in. Source: from memory, unverified. **Unverified**. Used by `specs/capture-at-a-place`.

### Back up everything and restore it (Honour, Return)

- **Apple Journal** (iOS): Settings > Apps > Journal > "Export All Journal Entries", then "Export": one ZIP,
  "AppleJournalEntries", in Files, with photos, locations and other media. The page describes no import back into
  Journal; its restore is an encrypted device backup through Finder. Source: https://support.apple.com/121822 , read
  2026-11-20 (`/investigate` app-backup). **Verified**.
- **Day One** (iOS, macOS, Android, web): Settings > Import/Export, all journals and the full date range, "Export Day
  One JSON": "exports all data and media and can be re-imported into Day One"; back in with "Import JSON" (macOS:
  File > Import > JSON Zip File). The page does not say whether an import merges or replaces. Source:
  https://dayoneapp.com/guides/tips-and-tutorials/transitioning-day-one-data-to-a-new-device and
  https://dayoneapp.com/guides/settings/importing-data-to-day-one/ , read 2026-11-20. **Verified**.
- **Organic Maps**: every bookmark and track as a single KMZ the app and Google Earth read; "Import Bookmarks and
  Tracks" reads a folder of KML, KMZ and GPX files back in. Source: from memory and a search summary of
  organicmaps.app's FAQ and its 2024-03-11 news (the host did not resolve from the session), unverified. **Unverified**.
- **Polarsteps**: "Download my data" in the website's account settings mails a link to a zip of trips, steps, photos
  and routes as JSON; no import back. Source: a search summary of support.polarsteps.com article 124 (the host
  refused the fetch), unverified. **Unverified**.

What they share: one file, made from settings on a tap, holding the media with the words. Only Day One reads its own
file back; Apple Journal and Polarsteps export a copy you can keep but not restore. Used by
`docs/research/app-backup.md` (decision 0241).

### Say what kind of place an area is, and what it is part of (Earn, Return)

Looked up Dec 12, 2026, for the owner's `/investigate` of a place that is not quite a neighborhood (a hamlet, a village,
a community inside a township; `docs/research/place-hierarchy.md`).

- **Wikipedia** (a settlement's article): the lead names the kind and the parent in one sentence, "Lake Hiawatha is an
  unincorporated community and census-designated place (CDP) located within Parsippany–Troy Hills Township in Morris
  County"; the infobox's type line, "Census-designated place in New Jersey, United States", then a line each for its
  County ("Morris") and Township ("Parsippany-Troy Hills"). Source: https://en.wikipedia.org/wiki/Lake_Hiawatha,_New_Jersey ,
  read Dec 12, 2026. **Verified**.
- **Overture Maps divisions** (our outline source): a locality's `class` is one of `megacity`, `city`, `town`,
  `village` ("A smallish permanent human settlement that is smaller than a town, but larger than a hamlet"), `hamlet`
  ("A very small, isolated human settlement in a rural area"), "more specific than its `subtype`". Lake Hiawatha's
  record is class `village`, its parent the township. Source:
  https://docs.overturemaps.org/schema/reference/divisions/types/division_class/ , read Dec 12, 2026. **Verified**.
- **Nominatim** (OpenStreetMap's geocoder): a reverse lookup names a point's parents by kind, most specific first,
  `village`, `town`, `city`, `county`, `country` ("Wylde Green", "Sutton Coldfield", "City of Birmingham", "West
  Midlands (county)", "United Kingdom"), and `display_name` joins them with commas; `addresstype` says what kind the
  result itself is. Source: https://nominatim.org/release-docs/latest/api/Reverse/ , read Dec 12, 2026. **Verified**.
- **Apple Maps / MapKit**: a place's area carries a `locality` and, under it, a `subLocality` (a neighborhood or named
  area) and `dependentLocalities`; a place card's subtitle names the kind and its parent ("Neighborhood · Brooklyn").
  Source: from memory, unverified (the MapKit JS page rendered no text when read Dec 12). **Unverified**.
- **Google Maps**: a searched settlement's panel names it with a kind line from its knowledge panel ("Census-designated
  place in New Jersey"). Source: from memory, unverified. **Unverified**.

What they share: the kind is a short word or phrase beside the name, never a badge, and the parent is named after it
("within", "in", a comma), most specific first. Nobody calls a community a neighborhood; the reference works say what it
is and what holds it.

### Know where you are when a screen lists or plans from it (Earn)

Looked up Nov 27, 2026, for the owner's `/investigate` of Plan an outing planning from a town left hours before
(`docs/research/current-position.md`).

- **Apple Maps** (iOS 27): "Tap [the Tracking Off button]. Your position is marked in the middle of the map."; when
  Maps shows an alert that Location Services or Precise Location is off, "follow the onscreen instructions to turn it
  on" (the alert's own words are not on the page). Source: https://support.apple.com/en-am/guide/iphone/iph10d7bdf26/ios
  , read Nov 27. **Verified**.
- **Google Maps** (computer): "The blue dot shows your location on the map"; "When Google Maps isn't sure about your
  location, a light blue circle shows around the blue dot"; "If the blue dot isn't visible or is gray, Maps can't find
  your current location. Maps shows the last location you visited."; with no permission, "In your browser, give Maps
  location permission." Source: https://support.google.com/maps/answer/2839911?hl=en , read Nov 27 (the Android and
  iPhone tabs were not read). **Verified**.
- **Apple Human Interface Guidelines, Privacy**: "Ideally, wait to request permission until people actually use an app
  feature that requires access"; "Avoid requesting permission at launch unless the data or resource is required for
  your app to function"; the location button gives "one-time permission to access their location" at the moment a task
  needs it. A screen before the system alert has one button that opens it, never Allow, and no way to leave it. Source:
  https://developer.apple.com/design/human-interface-guidelines/privacy (read as its `.md`), Nov 27. **Verified**.
- **Komoot**: the route planner starts from "Current location", read as the planner opens. Source: from memory,
  unverified. **Unverified**.

What they share: the position a screen plans from is read when that screen asks for it; a position that is not
current is marked as such (Google's gray dot), never shown as you; location off is said where it matters, with the
way to turn it on. None needs tracking between uses to do this.

### Keep your position live while the app is open, keeping nothing until a recording starts (Earn, Honour)

Looked up Dec 14, 2026, for the owner's `/investigate` of a live position between walks (`docs/research/continuous-location.md`).

- **Apple, "Choosing the Location Services Authorization to Request"**: "When In Use: Your app can use all location
  services and receive events while the app is in use."; "Whenever possible, request only When In Use authorization.";
  Always is for an app that "records numerous locations throughout the day, such as for a diary app". Source:
  https://developer.apple.com/documentation/bundleresources/choosing-the-location-services-authorization-to-request.md ,
  read Dec 14. **Verified**.
- **Android (Google Account Help)**: "Allow only while using the app: The app can use your location only when you're
  using that app."; "Allow all the time: The app can use your location at any time." Source:
  https://support.google.com/accounts/answer/6179507?hl=en , read Dec 14. **Verified**.
- **Apple Maps, Google Maps**: the blue dot follows you while the map is open; nothing is kept unless a history feature
  is turned on (Google Timeline, Apple Visited Places, see "Where you have been"). Source: from memory, unverified.
  **Unverified**.
- **Strava, AllTrails**: the map shows where you are while the app is open; a track is kept only after Record or Start.
  AllTrails' help page on location (https://support.alltrails.com/hc/en-gb/articles/360018931292) refused automated
  reading (403). Source: from memory, unverified. **Unverified**.

What they share: a live position while you use the app, asked as "While Using"; keeping a track is a separate, started
act. "Always" is named for apps that record a day.

### See where a chosen place lies from you (Earn)

Looked up Dec 12, 2026, for the owner's `/investigate` of framing the selected area and their dot together
(`docs/research/selection-relative-to-me.md`).

- **Apple Maps** (iOS 27): "You can zoom out to see your entire route onscreen, from the starting point to the
  destination"; an "Overview Mode button" shows it, a "Turn-by-Turn Mode button" goes back. Source:
  https://support.apple.com/en-ie/guide/iphone/iph1b3553719/ios , read Dec 12, partly as a summary (the words may not
  be exact). **Verified**.
- **Apple Maps** (iOS 14): walking or transit, "Tap the route card at the bottom of the screen, then tap Overview."
  Source: https://support.apple.com/guide/iphone/overview-route-directions-a-list-iphd18fd55e5/14.0 , read Dec 12,
  partly as a summary. **Verified**.
- **Google Maps** (Android): the navigation help page has no overview of the whole route; "Show route overview" is
  listed as a voice command by androidcentral. Source: https://support.google.com/maps/answer/3273406?hl=en (read Dec
  12, whole: the absence is verified); the voice command from a search summary. **Unverified**.

Both of Apple's overviews frame a route, start to destination, by one tap and a way back. Chronicles has no route to
a selected area, so its shape keeps the one tap and frames you and the area.

### Come back to the app after dictating in another one (Honour)

The owner dictates into Chronicles' text fields with Wispr Flow's keyboard; the keyboard cannot record in some states,
so Wispr opens its own app and then tries to send the person back (`docs/research/wispr-redirect-black-screen.md`).

- **Wispr Flow** (iPhone keyboard, iOS 26.4 note): "tapping the mic opens Wispr Flow to record and then sends you back
  once it knows which app you came from"; "If it cannot identify a way back, it shows manual return instructions"
  (a "Flow is on" screen: swipe right across the bottom edge); Lockdown Mode always takes the open-app route. The page
  names no web app, Home Screen app or Safari case. Source: https://docs.wisprflow.ai/articles/6269634092-adapting-to-ios-26-4
  , read Dec 2, 2026. **Verified**. Its FAQ's "not all apps allow us to reopen the app after you turn on Flow" is
  from a search result only (the page returned 404 when fetched): **Unverified**.
- **Superwhisper** (iPhone keyboard, iOS 26.4): "Superwhisper used to return you to your app after you started
  dictation. That behavior is no longer available"; the person swipes back to the app themselves. Source:
  https://superwhisper.com/docs/common-issues/ios-26-keyboard-changes , read Dec 2, 2026. **Verified**.
- **Apple, for any keyboard that hands off to its app** (Developer Forums, May 2026, DTS): asked whether there is a
  public way to identify the host app, or the app that opened the extension, and to return to it on iOS 26.4: "No" to
  both; the feedback report is open with no date; "I can imagine ways that we might provide that functionality without
  revealing the identity of the host application, which is an obvious privacy concern." Source:
  https://developer.apple.com/forums/thread/826851 , read Dec 2, 2026. **Verified**. The same story, as one
  developer's report that the host's bundle id "is now nil" on 26.4: https://developer.apple.com/forums/thread/836168
  , read Dec 2, 2026. **Verified** (a report, not Apple's statement).
- **Native apps that are handed back to** (RFC 8252, OAuth for native apps): the app registers a private-use scheme
  or claims an `https` URL; "the operating system launches the app and passes the URI as a launch parameter"; the app
  "inspects the URI's parameters"; claimed `https` is preferred because "the identity of the destination app is
  guaranteed ... by the operating system". Source: https://www.rfc-editor.org/rfc/rfc8252.html (section 7), read
  Dec 2, 2026. **Verified**.
- **x-callback-url** (Drafts, Bear and other iOS apps): "source apps can provide parameters instructing the target app
  to return data and control back to the source app after executing an action", over custom URL schemes. Source:
  http://x-callback-url.com/ , read Dec 2, 2026 (the parameter names were not on the page). **Verified** for that
  sentence only.
- **Universal links** (Apple): an `https` URL of your domain opens your app when installed, verified by the domain's
  association file and an entitlement; a custom scheme is unverified and fails with no handler. Source: from memory
  (the Apple page returned only its title), unverified. **Unverified**.

What they share: a native app is handed back to by a URL it registered, and the URL carries what the app needs; a
keyboard's hand-back to a host it cannot name is the part iOS does not give anyone, so the dictation apps fall back to
the system's own swipe. A web app has no registered URL: see the next job.

### Open or resume an installed web app (Honour)

- **iOS Home Screen web apps** (iOS 26): "Only a push message can open an installed PWA" (link capturing is listed as
  unsupported); `apple-touch-startup-image` is "still the only way to define splash screens"; `background_color` is
  unsupported; `protocol_handlers` is unsupported. Source: https://firt.dev/notes/pwa-ios/ , read Dec 2, 2026.
  **Verified** (a compatibility table kept by one author, not Apple).
- **Apple, Safari Web Content Guide**: a launch screen image "is displayed while your web application launches ...
  By default, a screenshot of the web application the last time it was launched is used". Source:
  https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html
  , read Dec 2, 2026 (an archived guide). **Verified**.
- **WebKit, Safari 26**: "By default, every website added to the Home Screen opens as a web app"; a manifest "is no
  longer required". Source: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ , read Dec 2, 2026.
  **Verified**.
- **A report of a cold launch** (WebKit bug 311569, open): in dark mode "dark (system splash), then white for one or a
  few frames, then dark (first web paint)"; a dark `background_color`, an inline `background-color` and critical CSS
  did not remove the white frame. Source: https://bugs.webkit.org/show_bug.cgi?id=311569 , read Dec 2, 2026.
  **Verified** (one reporter).
- **A report of `webapp://`** (Discourse, iOS 16.4 and later): an installed web app opens from the `webapp://` scheme
  (Shortcuts, other apps); "the PWA shell opens correctly" but the path is dropped and the home page loads on a cold
  start. Source: https://meta.discourse.org/t/pwa-launched-via-webapp-always-loads-homepage-not-intended-path/375036
  , read Dec 2, 2026. **Verified** (a feature request, unresolved; not Apple's documentation).
- **Installed PWAs on Android** (MDN, `launch_handler`): `client_mode` lets an installed app choose
  `navigate-new`, `navigate-existing` or `focus-existing` for a launch with a URL, and read it from
  `Window.launchQueue`; "experimental", "not Baseline". Source:
  https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/launch_handler , read
  Dec 2, 2026. **Verified**.
- **Keeping a web app's shell on the device** (web.dev, "Caching"): "One of the most common scenarios is to cache a
  minimum set of assets when the service worker is installed", in the `install` event; "The Cache Storage API doesn't
  update your assets if you change them on your server nor does it delete them", so the code manages both. Source:
  https://web.dev/learn/pwa/caching , read Dec 2, 2026. **Verified**.
- **Workbox, precaching** (Chrome for Developers): precache "critical assets": "global stylesheets, global JavaScript, and
  application shell HTML"; "err on the side of precaching less rather than more"; precached markup "will always be
  served from the cache later until the service worker is updated". Source:
  https://developer.chrome.com/docs/workbox/precaching-dos-and-donts , read Dec 2, 2026. **Verified**.
- **WebKit, Intelligent Tracking Prevention**: "ITP deletes all cookies created in JavaScript and all other
  script-writeable storage after 7 days" without interaction, the list including "Service Worker registrations and
  cache"; "The first-party domain of home screen web applications is exempt from ITP's 7-day cap." Source:
  https://webkit.org/tracking-prevention/ , read Dec 2, 2026. **Verified**. (So a shell kept by the Home Screen app
  stays; one kept by the same page in Safari may be cleared after a week unused.)

What they share: an installed web app cannot be addressed by URL from another app on iOS, so what it shows when the
phone brings it back is the phone's own decision (a screenshot or a splash) followed by the page's first paint; the
page's colours and its launch images are what it controls.


### Reach a page's menu without a row of its own (Return)

Recorded for the Contents button on Chronicle's Memories page (`docs/research/chronicle-contents-strip.md`).

- **Day One** (iOS): a journal's other views and its journals are not a row of their own. "The view options are along
  the top of the app. Each one is a tap away" (List, Calendar, Media, Map); the Journal Drawer opens from "the
  hamburger menu (three horizontal lines) in the top-left corner, or [a] swipe from left to right". One icon in the top
  bar, no word, no line to itself. Source: https://dayoneapp.com/guides/tips-and-tutorials/journal-views-in-day-one-for-ios/
  and https://dayoneapp.com/?p=2068 , read Dec 3, 2026. **Verified** (the quoted wording; the pages do not say whether the
  views share a row with other buttons).
- **Apple Journal** (iOS 26): the journal's search and its other choices are buttons of the bar above the entries: "Tap
  the Search button, then choose a category such as Photos or Reflections"; "Tap the More button, tap Sort By"; "To see
  only bookmarked entries, tap the Search button, then tap Bookmarked". The filter button sits "in the top-right corner".
  Source: https://support.apple.com/en-ng/guide/iphone/iph6257be047/26/ios/26 and
  https://www.macrumors.com/how-to/use-apple-journal-app , read Dec 3, 2026. **Verified** (wording and the corner; not
  a picture of the bar).
- **Apple's title menu** (iOS 16 and later, UIKit and SwiftUI): the screen's own title in the navigation bar can open a
  menu ("a menu that can be presented by tapping the navigation title"), so a page's choices ride on its name rather
  than a row. Source: a search result quoting SwiftUI's `ToolbarTitleMenu` documentation, page not read; whether the
  title wears a chevron is not confirmed. **Unverified**.
- **Apple Notes** (iOS): inside a folder, the More button (three dots) at the top right holds sort, gallery view,
  select, rename and share; the list's own title is not a row of buttons. Source: search results quoting Apple's
  support pages, page not read. **Unverified**.

### Show a photo whole or filled in a small frame (Return)

(`/investigate` replay-pictures, Dec 3: the replay's card, the pictures standing on its map and its stack fill their frames and cut what
does not fit. Nothing here was seen running; every line below is a lead, not a model, until a page is read.)

- **Apple Photos** (iOS): the grid has two shapes, **Square Photo Grid** (a photo fills its square, cropped) and **Aspect Ratio
  Grid** ("to view each thumbnail in its captured dimension"), under View Options; the full-screen viewer shows a photo whole.
  The model for a choice between filled and whole, and the app's own default is the filled square. Source: a search result's
  quotation of Apple's iPhone guide ("Customize the Photos app on iPhone",
  https://support.apple.com/en-gw/guide/iphone/iph4efb36f5c/ios ), the page itself read through the fetcher without its
  grid section. **Unverified**.
- **Relive** (iOS, Android): a route replayed as a video, rendered 16:9. Its support text, as a search result gave it: a 4:3
  photo "will be displayed with black bars on the sides", a vertical photo "always" shows them, and there is no setting: the
  fix it offers is to shoot horizontally. The nearest to a replay that shows photos whole: bars, never a crop, never a blur.
  Source: https://support.relive.com/kb/guide/en/full-screen-photos-in-my-video-iiwAIXKbGq/Steps/3669594 (the page
  returned 404 to the fetcher; the wording is the search result's). **Unverified**.
- **Instagram Stories** (iOS, Android): a photo of another shape is shown with blurred or black bars, or cropped to fill,
  depending on the source; the blurred fill is the usual workaround. Sources were marketing blogs that disagree on the
  default (https://www.lilachbullock.com/which-aspect-ratio-works-best-for-instagram-stories/ ,
  https://instasize.com/blog/why-are-my-instagram-stories-big). A blurred fill is decoration, a counter-example to
  VISION.md's restraint; recorded as the one way a mat is made of the photo itself. **Unverified**.
- **Chronicles' own gallery** (this repo, MG21, decision 0139, `src/components/gallery/GalleryTile.tsx`): Square Photo Grid is the
  default, where a photo fills its cell cropped, or Aspect Ratio Grid, where it shows whole inside its square cell on the tile's
  ground. The same two fits (`Picture`'s `fit`) the replay's pictures would use. Source: the code and spec, read Dec 3, 2026.
  **Verified** (in this repo).
- **iMovie** (iOS, Mac): a photo placed in a project is "Fit" (whole, with bars), "Crop to Fill" or "Ken Burns", chosen by the
  maker, per clip; people ask for whole vertical photos and get bars or a crop. Source: Apple Community answers surfaced
  by a search (https://discussions.apple.com/thread/255672939 and its neighbours), not read. **Unverified**.

What they share: where a person looks at a photo as the subject (a viewer, a replay of a trip) the whole photo is shown, with
bars where its shape differs; where a picture is a small marker in a grid, filling the square is the default and whole is
the opt-in.
