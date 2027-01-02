# Chronicles: what the app is and does

A synopsis for agents. Read this first to know the product; read `AGENTS.md`
for the decisions, rules and traps behind it, and the owner's "Explorer App
Concept" doc in Claude Docs for the spec itself. When this file and
`AGENTS.md` disagree, `AGENTS.md` is right and this file needs an update.

The identity the features answer to, what the app never does and how an idea fits, is `docs/VISION.md`
(decision 0094).

## In one paragraph

Chronicles is a companion for wandering towns and cities on foot. Before a
walk it suggests where to drift. During the walk it records the way, finds
the route when asked, and keeps whatever you notice (photos, videos, voice
memos, notes) where you noticed it. After the walk it gives the outing back
as a replay, and later shows you what you kept the next time you pass that
spot. It replaces juggling a trails app for the way, a camera and notes for
the moments, and a replay app for the souvenir. Everything stays on the
device: no accounts, no backend, nothing sent anywhere.

## Who it is for

People who explore a town with no plan and want to remember it: a new city, a
neighbourhood they are getting to know, an afternoon with nowhere to be.
Not hikers (no trails), not runners (no fitness tracking), not completionists
(nothing is a score).

## Principles that shape every feature

- **The interesting way, not only the fastest.** Walk me back is the one
  shortest route; everything else may detour for life and sights.
- **Follow the wind.** A route is a suggestion. Drifting off it is never
  nagged.
- **Nothing is a score.** No completion, streaks, coverage or leaderboards.
  Unwalked streets stay faint, a find is a memory, counts are said in words.
- **Capture is the hinge.** A photo, memo or note joins the way (Navigate) to
  the memory (Chronicle), and can find a place for Explore.
- **Restraint.** The replay has five beats in a fixed order, no confetti, and
  the lows stay in ("Passed Hessian Memorial without stopping").
- **Local only.** No server, no simulation, no fake data in the app.
- **Native first.** Built on the Expo modules the phone uses; the web build is
  a fallback with each exception listed in `AGENTS.md`.

## The three tabs

The app is three tabs in one loop: Explore before, Navigate during,
Chronicle after. The bar reads Chronicle, Explore, Navigate, and the app opens on Chronicle's
Memories, a journal whose open line keeps a moment in one tap (decisions 0112, 0155). A walk screen opens over them while
recording, and a recording bar brings a minimized walk back. On every tab but Memories the bar holds a camera, a mic and
a pencil beside its held Stop: a photo, a voice memo recorded in place (Discard and Save where the camera and the mic
were, Undo above the bar) or a note's page over the tab, each joined to the walk without opening it. Its line says the
time alone, the distance in its spoken name, with a chevron back to the walk at every width, the red dot from 360 px (T11, T58, specs/recording-bar-captures).

### Explore (before)

- **An atlas of the areas near you** (decision 0066): neighborhoods, or towns
  through a Neighborhoods | Towns switch, as a grid of tiles nearest first,
  under a small map. The one you're in says "You're here": the town whose
  real border you are inside (town outlines: Overture's borders, decision
  0083), by its label point only where no border is known. Each town is one
  card however and wherever it was read: a map label and the border under it
  are one town, and your town leads even when its label is far (decision 0248).
  The map draws
  it tinted and frames the whole town, the towns around in grey lines (town borders, decision 0088),
  as do a town's page, the walk screen (lines only), the replay and a day.
- Each tile is the same picture at the same scale: an 800 m ring around the
  area's point, with its streets, storefront streets (magenta, graded faint to
  strong), parks, the streets
  you walked, a "?" for each kind still waiting and a check for each find. It
  also shows how far the area is, "New to you" or how often you walked there,
  and eight kinds (history, art, culture, green, views, food, shops,
  nightlife), each with 0 to 3 bars.
- The bars are presence, not quality. They are fixed steps per kind over the
  same ring everywhere, explained under "How the marks work". History, art,
  culture, green and views count only places worth finding (the ones that can
  turn up as a "?"), so a plain parish church counts toward nothing; food, shops
  and nightlife count every place. A ring with fewer than three mapped places
  says nothing about its kinds (atlas grading, decision 0084).
- **Where you are, now** (G17, decisions 0273 and 0275; current-position YH1-YH7): Explore reads one fresh fix each time
  it comes to the front, by its tab or when the app comes back from the back, and nothing watches between; back from a
  drive, the town you stand in leads, "You're here". It reads by itself only while location is allowed, asking once a
  launch otherwise and never on a return. With location refused it says so in the quiet notice, with where to turn it on,
  at each front until dismissed for the launch; with no fix it draws no dot, says no "You're here" or walk time, frames
  the town the list leads with and calls the page "Around <town>"; a fix says "You're here" for five minutes, then its
  dot is muted and the notice slot says "From where you were five minutes ago.", counting on, with no ✕; any fix ages out
  past thirty minutes. A read reframes only when your town changed. Navigate's ready map reads on the app's return too.
- **Sights and Local life** (decisions 0200, 0201; SG1-SG13): the card lists the kinds under two headings, **Sights**
  (history, art, culture, green, views: what can turn up as a "?", said in a line under the heading) and **Local life**
  (food, shops, nightlife: every place of its kind, never a "?"); a tile keeps one row with the two groups set apart by
  a hairline (decision 0202), says them aloud by name, and its line leads with the Sights ("Plenty of history and green space"), Local
  life only where there is no Sight. The Sights bars follow "What I'm into": a kind switched off leaves its bar at once.
  Culture moves to Local life in phase 2, once the places data covers National Park Service sites.
- A place may light two bars (presence and kinds, decision 0127): a museum or
  gallery lights History as well as Culture when the data already says it is
  historic (a listed museum in the places archive, or a historic word in its
  name), so the Coplay Cement Company Kilns light Coplay's History. A plain
  museum lights Culture alone, so the two bars never say the same thing.
- Rings are read by themselves while the tab is open, nearest first.
- **Whole towns** (decision 0132): a town's page lists every neighborhood inside its border, wherever you stand, nearest
  you first: the hamlets inside it too (Hanover Acres in Allentown), never a ward ("1st Ward"). A town with no border
  keeps its 5 km reach and 24 nearest. On the map, a town at its own scale shows every findable place as a small dot in
  its kind's colour, found or not; a neighborhood (or the town zoomed in) shows the places still to find: a "?" where it
  has room and a dot where it would crowd; a tap on a dot, or on a "?" with places under it, zooms in. Found places
  leave the "?" view (presence, not completion); the card still names them. Walks are placed in hamlets inside a town.
- **A walk planner for a kind** (decision 0102, walk planner WP1-WP27): on an area's card, a kind that has something under "What's here"
  (Green, History, ...) has a "Suggest a walk" button, which opens a page of its own over Explore. It plans up to three routes from where
  you are, drawn on the map and listed as rows: through the middle of where the kind is, across the area, and around the edge. The first is selected when the page opens, as in Apple or Google Maps. Each says
  only its own distance in the displayed unit, how much of the kind it passes and where ("plenty along much of the way", "mostly near the
  end"), how much of it is only getting there, which other kinds it also passes (by kind, never by place), and whether it can be walked the whole way; a strip along each row and a shading of the
  highlighted route show the same without a number. A route leans on the places you pass (monuments, buildings,
  churches, art, views) when there are enough of them to make one; museums and theatres, which you go into, still count
  toward how much of the kind it passes (decision 0127). It never shows or names a place not yet found, so the "?" marks stay hidden until
  reached; only places you have already found may be pinned. The settings are on the page: a loop (the default, back where you start)
  or a one way, a distance as a hard ceiling (2 km by default; where the kind fills less ground the route is shorter, and the page
  says so), how much of the kind a route must pass, and what to do about a stretch built around cars. "Suggest different routes"
  replaces the three and keeps no history. Start plans again from where you are and either routes the walk you have open (capture is
  on the page meanwhile) or starts one ready; it says distance only, never a time left. Scenic routes (0095) are a separate feature on
  Route here.
- **Plan an outing, destination first** (decisions 0209 and 0210, outing journey OJ1-OJ40; step 1 of three is built): the page below
  is now the map, with a field over it, "Where to?", that opens Explore's own search (towns and cities), and "Nowhere in particular" to
  stay around where you stand. With a place given, a sheet holds one list of chips, kinds of attraction (Art, Culture, Green, History,
  Views & oddities, on at first as "What I'm into" has them) beside kinds of shop (Antiques, Books, Thrifting, off at first); each chip on widens
  what a stop may be. It offers up to three journeys, one per leaning ("Among the shops", "Past old places", "Through green and views"), in a row
  that scrolls sideways, each summarised in words with its distance on foot and drawn on the map; none is ranked or timed. Opening one
  shows its stops by kind, a loop when one can be made, else one way. A named place far from you offers Start alone
  (decision 0274, specs/outing-far-start): one session records from your tap, the drive as a ride inside it, with a line over Start that
  says where recording begins (from here, toward the town with no position yet, or the recorder's own words when location is off); with
  no position Start begins at once and records from its first fix; on arrival the bar says the town is here and offers the way, and
  nothing begins until a tap. "When I get there" stays on Explore's card, tiles and pressed spot. The search box over chips and the Loop / One way switch of the first page are gone.
  One machine plans every outing (decision 0211): the page opens already proposing around where you stand; "How far to look" widens
  the reach to the towns about (Close by, then three steps out), and a destination looks at the towns toward it; either way a journey
  is chapters, a walk or one stop in each town that has something, with a line on each and Open in Maps. Chips that span leanings add
  a mixed journey, "A bit of each"; "Another like this" plans a journey again from other places; places and towns new to you come
  first, and a town you have not been in says "New to you." A journey is carried as a trip planner carries an itinerary, in this
  app's terms (decision 0213): Start begins a session wherever you are; between towns the walk screen says "Toward <town>" and how
  far, with Open in Maps and "Pass by"; within reach of a town it says the town is here and offers "Show the way", which begins only
  on a tap; a town left, driven past or drifted away from is let go without a word; nothing is numbered or marked done, and the
  plan, which holds only the towns still ahead, goes when the session stops. "Leave this town out" removes a
  town on the page. With a place picked, the app finds the road itself (the road engine, decisions 0215 and 0216, RE1-RE34): the
  road through the journey's towns is drawn on the page's map in place of the straight line, the place and each card say their
  distance "by road" (never a time), the page says once that the way keeps to the roads through the towns, and Open in Maps asks
  for driving directions for a town a drive away. The road is read from the map's own tiles only once a place is picked; when it
  can't be found the page says so and keeps the straight line. Between towns the session's bar offers "Drive there": on a tap it says once that the map
  holds no turn restrictions and no closures; each turn is spoken once as it nears ("Right ahead."), with "Mute turns" on the bar
  (decision 0217; where there is no voice it says turns are shown, not said), then the turn coming and how far ("Right. 310 m.") over the town, with End and nothing else to
  tap; off the way it shows no turn and says nothing, and finds the way again after a stretch; with the town at hand it ends by
  itself. Owed: speech with the phone locked, road names in a turn, and a published stores pack. None of it has run on a phone.
  A place too far to walk to no longer offers "When I get there" alone (decision 0218, DO6): Explore's card asks "Start now" or
  "When I get there" at every distance, and Start now begins the outing where you are, the drive included, with the place ahead
  on the session's bar as a journey's town is.
- **Towns on the way** (specs/journey-pick JP1-JP57, the owner's drawing, 2026-12-01; web verified by the `journey` journey, native unverified): with a
  destination named and a town besides it on the way, a row under the journeys, "Towns on the way", opens a view of its own with Back. It lists
  every town near the straight line, in the line's order, each a name and how far away it is; "How wide to look" sets the band in three steps
  named by distance (the first today's rule at this way's length). A row opens in place to say which of the chips that are on the town holds, in the chips' words (none on, no kind), with
  "New to you." there only; its one control, "Take this town along" or "Leave this town out", takes the town into Your way, said in words on
  the row and by the faint line through it on the map. Your way, planned by the same machine as the proposals, is the view's footer: its
  summary and Start once every taken town is read ("Looking." until then, "No stop is planned here." when nothing is), never a card among
  the proposals. A taken town with nothing of the chips is gone through, not a stop. While the view is open the map shows a plain dot for
  each town but the destination (kept apart, so a long way has fewer dots than rows), a faint band, and, once a town is taken, a faint line
  through it; a press on a dot opens its row. The row is under the journey card on the page at phone widths. Nothing is counted, numbered,
  ticked or kept: the picks are the page's own and go with a new destination or width.
- **Plan an outing** (decision 0196, quick circuit QC1-QC42): one control under Explore's title, "Plan an outing", opens a page of its own over
  Explore. You say what you want to see by picking from a short vocabulary (a search box over chips: Antiques, Books, Thrifting) and the page
  proposes one circuit from where you stand, a loop (the default, not remembered) or one way, within the planner's distance ceiling. Its stops are
  slots said by kind and how far ("An antiques shop, a short walk on"), named only on a tap or, on the walk, once when you are within 60 m; no
  name is stored, and no stop is numbered, counted or marked done. Each slot has "Swap this stop" (the nearest other shop of what you picked, never
  offered twice, no wrap). One line says "Opening hours aren't known here."; nothing says a shop is open or closed. "Include chains" is a switch, off by
  default: a thrifting trip across several Goodwills is a legitimate outing, and a chain is never a point of interest. Shops are presence, never marks
  or finds: the stops come from the places the map's tiles carry and, when one is published, the stores pack that chronicles-data builds. Start begins an
  ordinary walk that follows the proposal and never insists on it. The engine knows no kind of place: it plans over candidates with facets by
  dimension, so another dimension (how a shop trades) or another kind of place is a table row and a data change.
- **A neighborhood has its own ground** (neighborhood boundaries, decision 0152): selecting one on Explore draws one thin dark
  line around where it is, in place of the old 800 m ring: its real shape where the map data has one (Overture's neighborhoods and
  macrohoods; plazas and homeowners' associations are left out), or the edge of its nearest-point share where it has none. Two
  neighborhoods never claim one place: the smallest shape holding a point owns it, and a name inside another's shape is not listed.
  The same rule places a walk (every walk is placed again), Explore names a place, and the card counts across the line it draws.
  The line is one look for every neighborhood, with no fill, name or figure, and is gone when the selection changes.
- **The small map moves in steps** (discrete navigation, decision 0092, an
  experiment): a swipe goes to the next area that way, never panning. It
  selects the next neighborhood (its ring, its name, its tile scrolled into
  view) without opening its card; on a town's page with none of its
  neighborhoods selected, it opens the next town's page. A swipe lands where
  it would have panned the map (a flick goes further) and picks the area
  nearest there, on that side; a tap on the map clears the selection; the arrow keys step on
  the web. Pinch, the wheel, the two-finger turn and the long press stay.
- A tile opens the area's card:
  - the eight kinds in words;
  - its storefronts: one list of its storefront streets, nearest you first, each with Walk to;
  - what's waiting (kinds only, never names);
  - what you found;
  - the areas next door;
  - Walk to, which starts you on a street of its storefronts.
- **Open in Maps beside Walk** (decision 0195): every place shown with a way to walk there has two controls named for
  where you end up. The walk action (the accent: "Walk to <place>", "Walk here", "Walk there" on a tile) has
  Chronicles guide and record the walk; **"Open in Maps ↗"** (outlined, never the accent) opens your phone's maps app
  straight from the tap, with the destination alone and nothing recorded or saved. It is on every Explore tile (two
  half-width buttons), the area card's footer, its storefront and complex rows (even when too far to walk), Explore's
  long-press card, Chronicle's star sheet and Chronicle's long-press card. A tile's walk button follows the card's
  rule: within 2 km with a fresh fix it starts the walk; farther it opens the card with Walk now / When I get there
  showing; past 10 km it is "Set as destination", saving it for Navigate. Only the selected tile's Walk there is the
  accent. A star's title or "Your spot" never rides in the link.
- A long press on the small map still offers **What's here?** and
  **Walk here**. There are no counts of places on this tab.
- **Storefronts are a density of places you walk into** (activity density, decision 0080; storefronts, decision 0180):
  shops, food, drink, services, offices and the like count; parks, monuments, public art, views, curiosities and
  cemeteries don't. From
  OpenStreetMap and Overture Maps Places, measured along each street and
  graded against the town itself, so a small town shows where its activity
  centres. Never foot traffic, and never a number.
- Explore's route preview and "Walk this way" are deferred: Walk here and
  Walk to start at once.

- **Places worth the stop** (decision 0103): curiosities (follies, roadside
  oddities, natural oddities, covered bridges and lighthouses, places that
  mark a fact, ruins) and National Historic Landmarks join the map's own
  places as marks, from a weekly archive built from Wikidata. Curiosities are
  a kind of "Viewpoints & oddities" in What I'm into, on by default. Nothing
  is ranked or counted; a place shows only while its sources say it exists.
  Live since Nov 10, when its address was set (PW16). Since
  Nov 9 the archive comes from the places pipeline in chronicles-data
  (decision 0108): any open source can join through an adapter, a community
  source may only suggest a place for the owner's review, and an area is
  rebuilt only when its own places change. The app keeps to the contract that
  repo publishes.
- **Remarkable and public** (decisions 0109-0111): attractions in the map
  stay places to find, and the National Aviary joins them. A new kind,
  "Buildings and structures", on by default, holds the archive's listed
  buildings and structures. "Community spaces" (decision 0127), on by default
  unless Museums and galleries was switched off, holds arts centres, libraries
  and community centres whose names say they are historic. "Community parks" (decision 0143), on by default, is a
  subset of Parks the reader can switch off: a park whose name says playground, playfield, tot lot, ball field or courts,
  with nothing notable in or near it (a place to find inside it, a notable word in the name, a large outline, an archive
  place near). Every other park stays; nothing says what a park holds. A place to find with no street or path within 60 m
  says "No street or path close by" on its card; nothing is hidden for it. The
  replay whispers one or two passed places by name, more as "a few places". A
  place in both the map and the archive, of the same name and kind within
  200 m, is one place. The rule that takes a National Register listing when the
  place is public (its type, a sign it is open, or a Landmark) is built and
  moves to chronicles-data's pipeline. **Small places** (decision 0183): OpenStreetMap adds places of its own for a
  fixed table of small things, the kind Pikmin Bloom's postcards reach: time capsules and little libraries (on by
  default), plaques and markers, small memorials (benches, ghost bikes, Stolpersteine), milestones and boundary stones,
  and wayside shrines and crosses (off by default), each a switch under its kind in "What I'm into"; typed murals,
  sculptures and statues, and community gardens, join their kinds. An unnamed one is named by its type ("A time
  capsule"). **Subtypes** (decision 0191, contract v4): every kind may have subtypes, each a switch under it, and the
  archive adds what the app could not show before: waterfalls, caves, hot springs and old trees (a new kind, Nature),
  botanical gardens, zoos and aquariums (a kind of their own), fountains, concert halls,
  observatories and carousels; listed buildings split into bridges, mills, stations, lighthouses, courthouses, forts,
  clock towers and water towers (each its own switch since decision 0254), old machines and old taverns; ghost towns (off by default) apart from ruins; markers apart from plaques.
  Small things start off unless they are art. An area's bars count the subtypes by the size of the stop (a plaque a
  quarter, a little library a half) only for a reader who has them on; small places never keep a park a park, never lean a
  route, and a museum passed is never lost among plaques.
  **More attractions** (decision 0198): every museum by its type, not only listed ones (Culture alone unless listed,
  whatever its name), nature reserves and wildlife refuges, every kind of garden, amusement, theme and water parks (their
  own row, Amusement parks, under Zoos and aquariums, on by default, from the archive and the map alike), piers
  and boardwalks (no History unless listed), suspension bridges (Bridges; a bridge known only by its type, with no
  listing, adds nothing to History), national monuments, and natural national monuments such as
  Devils Tower (Natural monuments, under Nature). `npm run places:coverage` measures what
  the app keeps of a town's destinations, for the owner.
- **Complexes** (CX1-CX16, decision 0147). A named place made of other places (Strawberry Square,
  the Lehigh Valley Mall; a market, a campus, a station, a civic centre) is a subdivision of the area
  you are in. The area's card lists the nearest few by name with their kind as a word ("Shopping",
  "Market", "Campus", "Station", "Civic") and Walk to, and a "See more" lists the rest, with no number,
  no line about what a complex holds, no size or ranking; the selected area's complexes are quiet
  outlines on the map, named only at close zoom. A moment taken inside one leads its arrival line with
  it and keeps its street ("Strawberry Square, N 2nd St, Harrisburg"), from complexes already on the
  phone: viewing a moment fetches nothing. Information only: never a mark, a find or a place a walk is
  assigned to. A complex is a named building from Overture that holds enough places, or a market, a
  station, a campus or a civic building by its type; five switches, on What I'm into's page under their own
  heading "Complexes", hide a kind from the card and the map. Built on web, native unverified.
- **Everyday places** (EP1-EP10, G34, decisions 0294 and 0302). The kinds of food and shop a person picks
  on What I'm into's page (its last section: "Food and drink" and "Shops", every kind the map's tiles carry,
  each off until picked) show on Navigate's map and the Explore tab as quiet unnamed signs: the kind's own
  glyph in the muted ink on a small white disc, under the "?" and the waiting dots, from zoom 14. Chains
  are signs like any other; where two would overlap, the one drawn is chosen by place alone. A sign is
  never a find, a mark, an alert or a count, and opens nothing yet (the tap's card is the next slice). The
  Layers panel's last layer, "Everyday places", on at first, names the picked kinds in words; on the Explore
  tab the line ends with a link, "Set in What I’m into." ("No kinds picked yet. Pick them in What I’m into."
  with none picked), that opens What I'm into over the tab at its Everyday places heading, Back returning to
  the map (T91, the proxy's yes under decision 0157; the landing and the empty words the owner's, 2026-12-20);
  Navigate's line says "Set in What I’m into." plainly, its way there Walk settings' row. On the web the
  base map's own name of a picked kind's place is hidden while the layer is on. Read from the tiles the map
  already loaded; nothing stored but the picks. Built on web, native unverified.
  Where Ionicons, the app's icon set, has no fair glyph for a kind, the sign wears a drawing of our own in
  its outline weight (everyday-own-signs OS1-OS7, G41, decision 0306): Garden centres a plant in a pot,
  Bakeries a scored loaf; every other kind keeps its Ionicons glyph (Pets the fish and Florists the heart
  for now), and What I'm into's rows show the same drawings.

### Navigate (during)

- Navigate opens the walk screen itself, **ready**: full screen with no tab bar, a
  map around you from one fix, and the walk's bottom strip reading 0:00 and no
  distance, with **Start** where Stop will be. One tap starts recording in place,
  with the saved settings and the destination if one is set: the clock starts and
  the strip becomes the walk's controls, and nothing else moves. A chevron at the
  top-left goes back to the tab you came from. With a walk open, Navigate opens
  that walk.
- The bar pulls up (a drag on it, or a tap) into the **walk settings**: the
  destination (a long press on the map), the "?" range and the
  "What I'm into ›" row to its page (with Places or Sights on), reminders and alerts, distances. Start stays at its
  foot. A destination shows on the resting bar in one line ("To Your spot · 120 m
  away").
- The camera, mic and note are stacked at the right edge, above the bar, in the
  same place before and during a walk. Before Start they keep a moment with no
  walk open ("jot it down"), stored at once and placed when its one fix arrives;
  nothing tracks between moments.
- **A moment can hold several media** (moment stacks, decision 0123). After a capture, an "Add to this
  moment" pill left of the stack offers the camera, the mic and a note, one tap each: what it keeps joins
  the moment just made, with its own time, at the moment's one place (no new fix). It goes after two minutes
  with no capture, after 100 m walked from the moment's first capture, on Not now, on leaving the screen,
  opening another moment, or starting or stopping a walk. The stack's own buttons always make a new moment.
  A stacked moment shows once everywhere, by its first photo or video, with a small two-card mark; its
  viewer steps through what it holds (Previous and Next in this moment, the arrow keys, a swipe), never
  saying how many; More offers Delete this photo (one) or Delete this moment (all). Separate moments are
  grouped by a thread, never merged. More also offers Split this photo out (never the moment's first): it shows at
  once as its own moment, placed on the walk's trace at its own time (off a walk, at the moment's place), and is
  kept once its Undo has passed. Walk settings offer **Group captures into one moment**, off by default: with it on,
  the stack's own buttons add to the open moment, and "Adding to this moment · New moment" shows where the pill was.
  In the replay a stacked moment is one beat: its photos and videos come up together as a grid (up to 3×3, scrolling
  past nine, videos muted), held five seconds, its memos and notes as bubbles beside it.
- A Locate button sits above the stack (also on Explore): it reads one fresh
  fix, shows the dot there and frames 250 m around you. Nothing tracks after.

- **Explore from the walk screen** (G15, slice 1 of three; `specs/explore-in-navigate`, decisions 0258 and 0284): an ink-on-raise "Explore" pill at the top right, level
  with the chevron (Minimize while walking), raises a sheet over the walk's own map, ready or walking. It holds "Near you" and the row of area cards in Explore's
  order, and a tap on the selected card opens that area's card at full height in the sheet. The walk's map draws the selected area (a neighborhood's ring, a town's
  border) and names only it, with the walker, the trace and any route still drawn; one finger pans it. The capture stack, Layers and the pills ride above the sheet
  at the row's height and float over the card at full height, one tap at every height; on a short phone the row gives way and scrolls. Walk to sets the ready
  screen's destination, or routes the open walk, without leaving the screen; a far one asks as the tab does. Nothing raises the sheet by itself, and it shows no
  count and no place still to find. The Explore tab is unchanged: town pages, search, Plan an outing and the planner in the sheet are slice 2; the tab's removal, slice 3.
- **You and the area** (G35, `specs/you-and-the-area`, YA1-YA5): with an area selected and your position known, a round button in the edge column ("Show
  you and <the area>", a frame's four corners in ink) sits right above Locate on the Explore tab and on the raised Explore sheet (above Recenter on the walk).
  One tap fits the map once to your dot and the area (a neighborhood's ring, a town's border when known); nothing is kept: the next selection, a card and Locate
  frame as before, and on the walk lowering the sheet follows you again.

### The walk screen (during)

- The map follows a live dot, with the walked trace in green and rides (bus,
  train) dashed. The map stays north-up unless you turn it with two fingers (a compass then
  shows above the edge buttons and sets north again, decision 0082); a soft cone on the dot shows the way
  you are walking, read from the last 20 m of the trace (decision 0075). A green ring marks where the walk began; the replay adds a
  blue-violet bullseye where it ended (shape, not colour alone, tells them apart; decisions 0154, 0162). The map's colours are
  Earth and ink (decision 0188): walked streets in an ink apart from the accent, the trace green, each kind of moment an earth pigment. Every map has a scale bar in its bottom-left
  corner. Pins mark captures, grouped by screen distance when zoomed
  out. A pin of one photo shows the photo itself, small and round. Faint
  pins with a clock badge show earlier walks' captures nearby (memories on
  revisit); a tap previews them.
- Capture buttons (camera, mic, pencil) are stacked at the right edge, above the strip. Photos and
  videos come from the system camera (video capped at 30 s), memos from the
  mic, notes from the pencil. Captions can be added to photos later.
- **A capture on a walk is placed from fixes that agree** (G20, decision 0280, capture-placed-from-agreeing-fixes AF1-AF9): a note, photo or
  memo made when no fix the trace has corroborated (three that agree) is under 15 s old, as the line comes back from a gap, is kept at once with no
  place and asks for no position of its own; its pin shows at the last corroborated position, or none, and moves once, to the corroborated fix
  nearest its time, when the fixes agree, never to a fix the trace drops. A paused walk, a walk that has kept no fix, and a capture begun on a
  place's card keep the old way; one that is never placed is placed by the trace at Stop. Nothing new is shown, said or counted.
- **A note is a page** (note pages, decision 0151), in Apple Journal's manner: the pencil opens it full screen in
  one tap, headed by the day in large type and a line of when, where and which walk (the short form stays in the
  top bar once that scrolls away). Headings, lists, checklists, quotes, bold and italic come from typing (`# `,
  `- `, `[ ] `, `1. `, `> `, `**`) or from **Format** above the keyboard; **Mention** mentions a moment, and the
  **Camera** there keeps a photo as its own moment and mentions it where the cursor was (on a reply's page too). What
  is written is kept as it is written, with no Save; **Done** is the one way out (Escape and Back keep too), a page
  left empty keeps nothing, a note emptied and left goes with Undo, and a save that fails keeps the page open,
  "Not saved yet" in its top bar. In the viewer a note reads as its page, its mentions as cards of their moments;
  a tap on its words or a box opens it for writing. A note holds up to 20,000 characters; near the end the page says "Room for a few more lines". Checklists are
  never counted. Everywhere else a page reads as its words; a note written before pages reads as it was typed.
  A photo or video mentioned on a page (the camera's, or one picked with Mention) is drawn as the photo itself, on its
  own line at the page's width, in the page and in the viewer's reader (decision 0182): a video as its still under the
  play mark; a line under it says where it is from only when it is from another day or walk. While writing, a tap on
  a picture outlines it and offers **Edit photo**, which opens the media editor over the page with every tool it has
  (rotate, crop, filter, draw, text, and trim for a video; the edit is the photo's own, everywhere), and **Remove from
  page**, which takes out the mention only, says so with Undo, and leaves the photo in the Chronicle. The note still stores only the mention.
- When room for new photos and videos runs low, one line says so in words beside the capture buttons, once
  for each level (low under 500 MB, very low under 100 MB), with OK to dismiss; it never blocks a capture and
  never shows a number. A photo or video whose save fails is held with Retry ("Photo not saved"), and says why
  in words. Every photo, video and voice memo that fails to save is held by one holder for the app, not by the
  screen it was taken on: leaving a screen never drops one, every screen with capture pills (the walk screen,
  Navigate, ready, Memories' open line) shows it with Retry, which keeps it in its own walk, and both Stops (the walk
  screen's, the recording bar's) say what is held before the walk ends without it; the second hold lets it go, and one
  that fails after the walk has ended is kept as a moment of its own. Held while the app is open (unsaved captures UN1-UN15, decision 0196). On the web the app asks the browser once to keep its data, never mid-walk, and says once on
  Navigate, ready if it was refused. There is no Storage screen (0041). Storage awareness, decision 0107.
- The bottom strip has time, distance and walk options, with Pause alone while walking; paused, Resume (a solid
  orange pill) and hold-to-stop (a soft pill), as AllTrails has it (decision 0220). The recording bar keeps its own
  held Stop.
  A status chip shows only when something is wrong (waiting for GPS, weak GPS,
  not recording) or on a ride. "Not recording" is a button: it says why, with
  Open Settings on a phone, and the walk picks recording back up when you
  return with location allowed.
- **Pause** stops recording; captures still work while paused. A reminder
  shows after 10 min paused, as a notification on a phone.
- **Navigation inside a walk**: a long press picks a spot (Route here); a pin's
  viewer has Route here; **Walk me back** appears once 50 m from where it leads and
  takes the shorter of the trace and the streets. It leads to the walk's start,
  or, after a ride (a drive, a bus), to where the last ride ended; "Walk back
  here" on the long press's card sets the spot by hand for the walk (decision 0121). A blue bar shows the
  distance and time left, the route is drawn ahead of you, and the trace hides while
  navigating. Off-route re-routes quietly; arrival says "You're here".
  Bridges and tunnels cross what lies under them without a turn onto it, and a
  route starts on the street you are walking along.
- **Drive there first** (decision 0121): on Explore's area card, Walk to a
  place within 2 km starts the walk at once; past 2 km (or with no fresh
  position) it asks **Walk now** or **When I get there**, and past 10 km offers
  When I get there alone. When I get there keeps the place as Navigate's
  destination and starts nothing: the walk starts only when you tap Start,
  never because you arrived.
- **Scenic routes** (decision 0095): on Route here, or a destination set before
  Start, the app shows Direct beside up to three scenic routes, one per
  leaning switched on: **Through green** (parks, gardens, woods), **Past the
  sights** (places worth seeing, of the kinds in "What I'm into") and **Along
  storefronts**, which names the streets in the order you pass them. Each is at most 30% longer. Every row gives its own
  distance in km or miles, and a scenic row what it passes ("Through green ·
  360 m · through India Point Park"): never a time or minutes compared, never
  naming a place not yet found. A tap highlights one on the map; Go starts it; off
  route it re-routes on the same leaning. Within 5 km; with nothing scenic,
  the direct way at once. Walk me back stays the shortest way. A fourth leaning, **New to you** (decision 0293, off until you turn it on),
  goes down named streets none of your recorded walks has been down ("New to you · 1.2 km · down Hope Street, not on your walks"):
  never a count or a share, offered only when every walk near the way has been read. With only that leaning on and Direct alone
  back, it says why (decision 0310): "Your walks aren’t read yet", "None of your walks went down streets here" on a first walk, or
  "None of your walks are near here".
- **Open in Maps** hands the destination to the phone's maps app (Apple Maps
  on iPhone, the Android chooser, Google Maps elsewhere) for walking
  directions, when Chronicles' route is wrong: in the blue bar, on a route
  that can't be found, beside Route here on the long-press
  card and in a pin's viewer. Navigation and the walk go on.
- **The map above the walk's drawer** (specs/walk-map-above-drawer, G9): with This walk raised, the map keeps following you in the
  middle of the part left above it, moving with the drawer as it rises and falls; with Places on it fits the range ring there first,
  then follows you with the ring around you. Lowered, you are in the middle of the screen again. Not run on a phone.
- **No Explore mode** (decision 0234; a walk starts with the layers the ready map shows, and a switch on it is remembered for every map, decision 0260). The walk's Layers panel lists **Places**: "?" marks
  within range (60-300 m), with the range ring while the settings are up, an optional pocket alert (a double-tap once per place, on phones and
  browsers that can buzz; its row says it needs Places on), and a place's card carrying **Camera**, **Voice** and **Note**
  at any distance, a "?" too except on a ride (decisions 0246, 0247: a place is a point, and a long bridge's far end is still the bridge).
  An unfound place's card names its kind under the name ("Monuments and memorials · Plaques"; a "?" says "A place to find"
  alone) and has **More** at its top right, which opens **Show on the map** (decision 0254, `specs/poi-hide-from-card`): the
  kind and its subtype as What I'm into's own switches, acting at once on the map behind, then "What I’m into ›", which opens
  the page at that kind with Back reading "Walk"; a found place's card has no More (a find shows whatever its kind). Once the card names a
  statue, a sculpture or a mural whose maker OpenStreetMap knows, one line says so: "By Frank Boyden, 2002" (decision 0314,
  `specs/place-details`); a "?" never says it has one. The three capture buttons are icons, each spoken in words. A place you found keeps
  its pin and its card when the map data later drops it, and an old replay still names what it passed. A capture
  begun on a card finds the place, with nothing armed for a later one, and one taken near a place from the
  stack finds nothing by itself, so a find needs Places on. Taken within 30 m of places you haven't found, it brings one quiet line at the
  top of the map instead (decision 0251): "Was this photo about Old Bridge?" with Yes and Leave it; with several places they become choices
  on the map (a ring, their names) and a tap ties the moment to one. A tie shows "Found: Old Bridge" with Undo; Leave it keeps the moment
  on its own and that place is not asked about again on the walk; walking on, another moment or Pause lets the line go, nothing tied, and
  nothing buzzes or sounds for it. A found place's pin opens its card again, with "Moments here" (the moments taken within
  60 m of it and the one that found it wherever taken, newest three, in words, each opening it) and the same row. **Storefronts** gives the chip that names the storefront street
  you are on and the dead-zone pill. The layers are the walk's own, off at every walk's start. A place you pass within a few metres (4-20 m, 8 by
  default, a setting in the walk's options, always there) is named in the replay as passed without stopping, never counted (decision 0224), and
  only within the spans Places was on.
- **Remind me here**: flag a capture, and the next walk that passes within
  75 m of it shows its card, or a notification when the app is behind.
  Its pin wears a small bell on every map while the reminder is set.
- **The fog of unwalked streets** stays faint on every walk; the button that bolded it and counted them went (decision 0222): the trace says where you have been.
- **What happened here**: a long press on the map lists captures near that
  spot, from any walk.
- Walk options: the Explore switch, settings, motion permission, and
  **Share GPS log** (the raw readings, for diagnosing location problems).
  A finished walk's More (⋯) menu shares its log too.
- **Gaps in the trace** (the app closed, or the GPS lost for a minute or more)
  are read against the map: an obvious way fills in by itself as walked; any
  other walkable way is offered faint, the one whose length best fits the
  time at the walk's own pace, to keep or dismiss. A gap with nothing to offer
  is joined by grey dots. Every gap's card has **Draw my way**: tap along where
  you went and the line follows the paths between taps, on the walk screen or
  the replay.
- Standstills, GPS wander, rides and motion (step detection) are all read
  from the raw fixes at read time; nothing derived is stored as truth.

#### Map layers and walkability (before and during)

- **Layers.** One Layers button on the Explore map and the Navigate map opens a small panel of switches: Walkability, Storefronts, Town
  borders and Where I've been, and on Explore's map **Places** (decision 0230: the "?" and dots for places worth the stop, on by default; Navigate's and the walk's maps do not list
  it, and an area's card says only its kinds, never what is waiting). Each draws something over the base map and shows its own legend while on. All but Places start off, so a fresh map is nearly clear; the button is outlined, and its glyph
  and a firmer edge say a layer is on. One setting for every map, kept across launches.
- **Where I've been** (decision 0222) draws your earlier walks near the map, each its walked line in one muted sage green under today's
  trace: the same tone however often a street was walked, with no date and no count. Rides and gaps you didn't keep stay breaks.
  The walk being recorded joins once stopped. Only the Navigate map and Explore's main map draw it; turning it on the first time
  prepares older walks quietly ("Getting your walks ready…"), and the lines appear together.
- **Walkability** draws only the ground built around cars (streets far apart and busy): a soft slate hatch with a thin edge, its cells
  joined into rounded areas, fading out toward the edge of what was read; ground easy on foot is the plain map (decisions 0232, 0271). The
  edge of what was read, where the read ends and round a tile that could not be read, is a thin dashed grey line, and the layer's note says
  so ("the dashed line is as far as it has read"; tend walkability T67), so ground nobody read is not taken for plain ground; the note also
  says what plain ground means ("Ground left plain is easy on foot, mixed, or not read yet"; tend walkability T69).
  Inside each car area larger than the screen at walking zoom, the map writes the legend's words once, at the area's heart, quietly, in
  slate at its own label size ("Built around cars"; one per area, none on a small area, never a number, kept clear of the map's controls
  and its edge; tend walkability T68), so a screen inside car ground with no edge in view can still say what the hatch is. While
  navigating, the route's stretch through it wears a slate casing, and the heads-up's icon is the same slate. It is judged from how the ground is built, so a walkable grid with its
  sidewalks unmapped still reads walkable; a missing sidewalk never lowers a reading. It comes from Overture's transportation tiles, with
  OpenStreetMap through Overpass when those can't be read, kept on the device. No number, share or rank is shown anywhere.
- **Storefronts** (decision 0180; it was "Busy streets", which promised traffic the data can't see) is the graded magenta shading of streets lined with places you walk into, now on request on any walk. Turning it on where nothing is
  remembered reads the area once, in the background on the web and only once the map has stopped moving, so moving between neighborhoods stays
  smooth in a dense city (decision 0160). Its street names are the map's own text: one per street within 300 m, at its densest point, turned along it, never over
  another name, a "?" pin, the selected area's name or one of Explore's buttons; where they crowd, the heavier streets (a
  current area's first) keep theirs and zooming in brings the rest. On Explore they take the room first; on the walk screen
  and Navigate the map's own street names do, the trace draws over them, and only those within 800 m of you are named.
  Moving between neighborhoods redraws nothing already shown (decision 0166): on a town's page the lines stay put, a
  neighborhood's outline comes back at once, and the names leave as the map starts moving and come back once when it stops.
- An open area card (a neighborhood or a town) has an "On foot" line in words that say what the ground is ("Streets close together, with crossings",
  "Streets far apart and busy", or both side by side), read when the card opens; it says nothing where neither stands out.
- While navigating, with the Walkability layer on, a quiet line says "Next: a stretch built around cars on <street>" before a fast road, or "Next: an area built around cars"
  as the route enters one, 200 m ahead, once, with no sound; it never changes the route.

### Chronicle (after)

- **Chronicle opens on Memories** (decision 0098): a control at the top chooses
  **Memories | Walks | Days | Map | Media**, and leaving for another tab puts it back on
  Memories. The bar always names what is shown: the sheet's own Walks | Days and Map
  (and a drag, or a long press's Walk here) move it too, and one map stays up across
  Walks, Days and Map (SB1-SB5, decision 0136). The app opens here (decision 0112). Memories is a **journal**
  (decision 0155, the first of four cuts):
  - **The page**: every moment as an entry on one sheet, in the order made, oldest above, opening at today. Each day
    that has an entry begins with its date in full; a day with nothing does not appear. An entry has no card: a dateline
    in the app's voice ("8:15 this morning · Elm Street, Fox Point"; on a walk, "Forty minutes in, just after a photo"),
    then every piece in the order captured. Your words are in a serif, everything the app says in its sans. A tap on a
    placed entry's dateline, which ends in the words " · Show on the map", shows it on Chronicle's Map; a tap on the entry
    opens it, and its More has Show on the map too (from Memories' lists and lenses, the Media gallery and a day; a day goes back
    to Chronicle first), as an own thread's "…" does; "From …" opens its walk's replay. (Moment place on map, WM1-WM8, decision
    0290: built as the entry's fallback, with no sixth slot in the row and no ring on the arrival.)
  - **Quick actions under every entry** (decision 0197, SW1-SW20): a row of five icons, each with a one-word caption:
    **Reaction** (the reactions, any day), **Respond** (a new linked moment), **Thread** (Add to a thread), **Edit** and
    **Stack** (Stack with previous). A slot that does not apply is empty and moves no other; the entry being written has no row.
    An entry has no More and no reaction sign: Show less like this and Not this one are gone from entries (the slip keeps its own More).
  - **Stack with previous**: on the entry just kept in this sitting, while nothing points at it, one tap moves its pieces into
    the previous moment of the same day, same walk and within 100 m, with Undo ("Stacked with the earlier moment"). Each piece
    keeps its own time; one that was made later says "Added later, 4:12 pm" and names no place.
  - **A stack as a gallery**: a moment with several pieces shows its first photo or video, your words and voice notes as before,
    a quiet mark and its kinds in words ("a photo, a note and a voice note"); **Show all** opens a grid of every piece, three to a
    row, each tile with its own time, and **Show less** closes it. No count anywhere.
  - **When it opens** the page is aligned to the top: today's date, the last entry under it, and the empty page below,
    down to the toolbar. Pull down to read back; each day's date holds at the top while its entries pass.
  - **A toolbar at the foot** (decisions 0178, 0179): above the tab bar, wherever the page is scrolled, a soft grey
    field "What did you notice?" (decision 0312), then the camera and the mic; while an entry is open, Done after the field.
  - **The composer** (decision 0179): tap the field or the empty page and a sheet rises over the journal, from a dimmed
    edge to the keyboard: "New entry" and Done at its top, room to type in your serif, the camera, the mic and Open as
    a page at its foot. What you type is kept as you type; Done, a tap on the dimmed edge or Back closes it, and the entry
    is on the page. The page is for reading. The day's entries stack: each new one, words, photo
    or voice note, lands under the one before and stays in view, and when the page is full it slides up as it grows,
    the newest at the end. Writing is the capture: the first character begins an entry with its time and one fix,
    and it is kept as you write, with no Save. A photo, the line under it and a voice note made right after each other
    are one entry; Done ends it, as do two minutes without a piece. A voice note records in the toolbar, Stop in the
    mic's place. Any entry can carry **reactions** by choice (decision 0176): the face with a small plus by the composer's title (or at the end of the entry being written) opens Feeling (Happy, Neutral, Sad), Taste (Like, Dislike) and Thought (Question, Emphasis, Idea), named, just above the composer's tools, at most one of each; an entry kept today offers the same sign, and every entry's More has Reaction. They show under the entry's dateline, and the sign stays the face with a plus. In Memories each one there, and under the viewer's line, is a link to its lens ("Idea" opens Ideas; Back returns to the journal; decision 0177); elsewhere they are words. A reaction that could not be kept says "Not kept yet" in its panel. They are never asked for. Typing **@** references another moment, drawn on
    the page as that moment's card. Writing here starts no walk and no trace; with a walk minimized the entry is the
    walk's, shows on the page at once, and the recording bar shows no camera, mic or pencil on Memories. With nothing kept, Memories
    is today's date, one link, "See what’s around you", which shows Explore, and the empty page; the link is gone while
    anything is kept, with a walk open, and while the page loads or could not be read (decision 0312).
  - **The line and the page**: while you write, the line offers **Open as a page**, which opens the note's page (below) on
    the same entry with what you typed already there; from an empty line it opens a new page. An entry a page wrote is
    drawn on the sheet in its shape (a heading, bullets, numbered lines, checkboxes, quotes) as plain text in your
    serif; a long one is cut with "The entry goes on; open it to read the rest". In the line a photo joins the entry;
    on the page it is its own moment, mentioned in the note.
  - **A resurfaced moment** as a slip under today's date, different on each open, wearing its own date as a small heading
    ("Wednesday, September 24, 2025"; a past year adds the year) so it is not taken for something written today, in the
    user's own words, with a label under the date that says why ("A year ago today", "Last October", "You keep coming back to the water"). A tap opens it; its More
    holds **Relive it** (the replay of its walk, or its day), **Another**, and the two below. Nothing from the last day
    is resurfaced. It keeps its place while you write.
  - **The contents** (the selected Memories pill, which wears a chevron while there is something to open: the row of its own went with contents-pill, G27): **Threads**, **Reactions** (a row per reaction a moment has, named in words, "Ideas", "Dislikes", "Happy moments", never counted; each opens its moments oldest first, in their context, and the viewer steps through them), **Reminders** (the moments flagged Remind me here, as one list of their ordinary cards, oldest first by when each was kept, read when the list is opened and never while it is open; no count, no due or fired state, nothing about what remains; each opens in the viewer, whose More changes or stops the reminder and offers **When I get there**, which keeps the moment's place as Navigate's destination, replacing a saved one and saying so, and starts nothing; a row's … offers **Show on the map** for that one moment; decision 0032 pulled, reminders-anywhere RA1-RA27), **Hidden** (what you hid, set to fewer, removed or
    softened, each to bring back), the switch **Bring moments back**, **Your data**, and **Forget my choices**, set apart at the foot before Close. The four stand in groups split by a hairline (views, the switch, your data, Forget), and the sheet scrolls when it is taller than the screen.
  - **Threads**: things the user keeps coming back to, found in the words of
    notes and photo captions (a word in three moments on two days). A tile shows
    the user's own word and a line in words ("Just beginning", "Often, lately",
    "Comes back every October"). A thread's page shows two of the user's own
    sentences and its moments; **Rename** and **Not a thread** change only the
    thread. No rank or count is shown.
  - **Show less like this** and **Not this one** (on the ... of the slip and
    of every entry) change what is brought back, never what is kept; both have Undo.
  - Memos show here and join threads once the phone has read their words (memo transcripts, decision 0169): in the background, on the device only, a caption "Read by your phone" under the voice note in the viewer and on the journal page; a trimmed memo is read from a copy of its kept part; none on the web.
- **Media** (decision 0139), Chronicle's fifth section: every photo, video and voice memo piece kept, in an
  edge-to-edge grid of square tiles with hairline gaps, newest on top, as a photo gallery. A tile is bare (a photo's
  small copy; a video's still under its play mark and length; a memo's glyph and its length) and the context is the header of its day, pinned while its
  tiles scroll: the day ("Yesterday", "Tue, Nov 3", the year when not this one) and where ("A morning walk in Alfama",
  a walk's own title, "Not on a walk, on Hope Street"). Years, Months and Days on the gallery's bar; a month or year
  is its first photo large and its places in words (a walk's own title among them; an untitled walk with no area by its time of day, "A morning walk and Hope Street", the rest in words, "and another walk"; with nothing else named, the cover's walk, or the first walk in the Sort's order when the cover is itself outside a walk, never blank), and a tap goes one level in. The View menu holds Sort (Newest or
  Oldest First), Show (All Items, Photos, Videos, Memos; "Videos only" on the bar), Zoom In and Out (three, five or
  seven across; a pinch does the same) and Square or Aspect Ratio Grid; sort, size and shape are kept. A tile opens
  its moment whole in the viewer at that piece, with its place and walk, and the viewer steps through the gallery's
  moments in its order, with no "i of n". Nothing counts; notes have no tile. With nothing kept, one line.
- **A note mentions moments** (decision 0125): typing @ on a note's page (or its @ button) picks
  another moment; the viewer draws it as a card of that moment (its picture or kind, date, place and walk) that
  opens it, with Back to the note; elsewhere it reads as words. The moment mentioned says "Mentioned in a note",
  and its More opens the note. A mention touches no thread.
- **A moment's responses** (decision 0131): a moment that has been answered says so at the end of its viewer's
  info line, in words ("a couple of responses"), and More has **Responses**; either, or a swipe up as in iOS
  Photos, opens a sheet over the viewer. It reads like a conversation: the moment first, then every response
  oldest first, each with its date and time, its place (or "No place kept"), its walk ("not on a walk") and its
  content, a response to a response saying which it answers. A tap opens a response alone, with Back to the
  sheet; Respond, under the sheet, answers the sheet's moment, and the new response arrives at the end. No count,
  no unread mark, no bubble.
- **Threads the owner makes** (decisions 0104, 0105): moments the owner connected, beside the
  Chronicle's threads above it; both are "threads", told apart by an icon (a link for
  the owner's, a repeat arrow for the Chronicle's), spoken as "connected by you" and "found for you". From a moment's menu, **Add to a thread** names a
  thread or makes a new one with a second kept moment (the walk still open included, a photo or video shown by its
  small picture), opening on the thread last added to, with a search over threads and moments and an optional name
  for a new thread; right after a capture on the walk screen or Navigate, **Thread** on the Add to this moment pill
  opens it for the moment just kept (decision 0253); **Respond**, in the viewer's toolbar under the moment
  (a menu: photo or video, voice memo, note), keeps a new moment linked to the one it
  answers, in its thread. A thread reads oldest first, a reply under what it
  answers, like a conversation: a note is read in place, in a bubble with its time and
  walk (its More opens it full screen, to respond or edit), while a photo, video or memo keeps its card; its size is a phrase ("a few moments, since March"), its name is the
  owner's and optional. **Remove from this thread** and **Delete this thread**
  (with Undo) never delete a moment; a thread left with fewer than two moments
  dissolves. **Keep as my thread** copies a Chronicle thread. The viewer says "In a
  thread" and names it only from the thread itself.
- **Walks, Days and Map** are what Chronicle was before: the walks list, the days
  list with Replay this day, and the map with its stars. The map is mounted only
  there.
- The home map shows stars where walks were, at the level for the zoom
  (neighbourhoods, towns, states, countries; a walk's towns are the borders
  it crossed, by town outlines, drawn as tinted regions behind the stars from
  zoom 8, all alike). A merged star zooms in; a single
  star is selected and its walks listed. Placed loose moments are pins from
  z11.
- A bottom sheet with three heights peeks with **Walks | Days**:
  - **Walks**: a list of walks (date, distance, time, captures) under a
    header per month, or a place's walks. A row's More menu renames the walk
    (its title and one line), or deletes it or just its media.
  - **Days**: local midnight to midnight, each with its walks and loose
    moments as a timeline, and **Replay this day**.
- A star's sheet offers **Walk here**. With no walk finished, the peek shows
  an empty line and a Navigate button; with a walk open, "This walk is marked
  here when it ends" and no button, the recording bar's › being the way back
  (decision 0148).
- **A walk left running ends where it went quiet, if you say so** (G16, decision 0272; forgotten-stop QE1-QE10): holding
  Stop, on the walk screen or the recording bar, on a walk quiet 30 min or more since its last walking, ride, capture or
  Resume asks once, "This walk went quiet at 8:35 pm yesterday.", with End it at 8:35 pm (the walk's end moves back there:
  the replay, its card, Chronicle's row, the day, the areas and the streets read the walk up to it, and no dotted hop runs
  to where the phone was next) or Keep it all (as before). A kept walk with a quiet end has "End it where it went quiet"
  in its More (⋯). Its readings all stay stored (Share GPS log still holds them); nothing ends a walk by itself and
  nothing is notified. Native unverified.
- **A walk with nothing in it is dropped** (decision 0187): stopping a walk with no moment, pause (the one still open at Stop aside, decision 0220), still or gap and no movement past 15 m skips the replay and says "Walk not kept." with Undo; a killed app restores it.
- **The replay** (the make-or-break): reading the streets, the fog clearing,
  the path, the card, then naming. The path has a rhythm (decision 0085): the
  walker keeps a steady pace, slowing into each moment; the camera holds still and re-frames, rises on a
  stretch the walker crosses fast, and settles each photo's pin under its card (replay ceremony, decision 0206, on its
  branch); a gap is crossed by a dotted hop under "20 min later", with no dim. The path opens from the whole walk as
  the fog beat left it, north-up, diving to where the walk began while the faint trace fades out and the walker's dot
  fades in, and closes the same way: the walker stands, the camera pulls
  back to the whole walk above where the card will sit, and that last view shows the date and names each place
  passed without stopping before the card comes (a day's replay shows the whole day first, and names none). A clock
  rolls through the time of day. Notes and memos stack as speech bubbles in a
  corner; photos and videos grow from their place into a card, the map dimming a little under it, and shrink
  back onto that place, where the picture then stands (the later of two close together over the earlier); a tap
  on a standing picture opens that moment full screen, the replay holding until it is closed. Every picture is shown whole
  (decision 0287, G25): a photo of any shape stands entire on a card, on the map, in the stack and in a moment's grid, with bars of the
  card's own grey where its shape is not the frame's, never cropped, and a held photo's slow drift ends at the whole photo, not
  past it; a video is drawn whole on its card, in the same box before its first picture as after. Each
  such moment also joins a stack at the right edge, which grows upward, drops its oldest when it would reach the
  controls, never shows a number, and opens them all full screen. A moment of several pieces arrives whole: its
  pictures as a grid, then its videos in turn in the same card, its memos after. Places passed without stopping
  whisper by. Each moment takes its time (decision 0203): a photo is fully shown about four and a half seconds
  (several at one stop tighten, the last whole again), a moment's grid five, a note long enough to read, and a second
  of quiet follows a memo or video. Nothing shrinks to fit a length: a walk with many moments is simply longer.
  Nothing waits for a tap: a tap (or Pause) pauses it, Skip to end goes to the card ("Skip" on a phone too narrow for the longer word), and **Next**, under it, goes to the
  next moment, saying how much later it is and any place passed on the way; it counts nothing and goes when no
  moment is left. Memos and videos always in full (a soft skeleton
  stands in while one loads; a video's card keeps its own still, or a quiet field, until its first picture is on screen, and
  says "This video has not loaded" in plain words if the stage gives up waiting), and the screen stays awake while it plays. With a screen
  reader, the moments one at a time instead. The card says distance, time,
  captures, new streets in words ("your first time down Elm Street"), finds by
  name, and the low ("Passed ... without stopping"). **Name it** sets the
  title and an epilogue; **Not now** leaves it unnamed, and the card's More
  menu can rename it later. Every way out of the first replay ends on Chronicle.
  The replay is one ceremony, a view of the walk's story (decision 0086):
  another could be swapped in.
- **The day's replay** tells the day the same way: from moment to moment and
  walk to walk, each walk's own path, "3 h later" between them.
- **The capture viewer** opens from any pin: full-screen photos and videos
  over a thin strip of details, cards for notes and memos. Its More menu
  saves a keeper to the photo library (every edit and the caption baked in), edits a note's
  words, or deletes the moment. Remind me here lives here too.
- **Editing a photo or video** (Media editing, ME1-ME23): one Edit screen, from the
  viewer, or opened by itself once a new photo or video is accepted, before it is looked at on the map (the walk
  screen, Navigate, the recording bar and Memories' line; decision 0240, which replaced the Edit pill). Crop with
  Free, Square, 4:5 and 16:9, and Rotate; nine filters a phone's photo app has
  (Original, Vivid, Warm, Cool, Dramatic, Fade, Mono, Noir, Sepia; photos only);
  drawing like the iPhone's Markup (Pen, Marker, Eraser, three thicknesses, six
  swatches, Undo, Redo); a text bar; a trim for videos, and for voice memos (Edit in the viewer opens a trim-only editor: start and end handles, the kept times, Play kept part; the memo then plays only that part everywhere, says "Trimmed · 0:39 of 0:58" in the viewer and its kept length in lists; VS1-VS12). The file is never changed:
  edits are kept with the moment and can be changed or reverted later. Saving out
  renders everything into one photo or video.
- **Deletes** (a walk, a walk's media, one moment, a thread) hide at once with an
  Undo that waits until you tap Undo or Close or delete something else, then run
  as if it never happened. A moment or a thread goes with no question first; a
  walk and a walk's photos, videos and memos still ask and say what goes. A delete
  waiting when the app is killed is completed at the next launch (decision 0113).
- **The moment viewer** steps aside: a tap on a photo hides its bars. Its top bar
  is Close and More (Remind me here and Route here are in More), and what you just
  did to a moment (a reply kept, added to a thread, a reminder set) is said in its
  info line rather than in a pill.

## Settings and notifications

- Explore settings (in the drawers: the ready bar's with Explore chosen and the walk's with Explore on): the "?" range
  with a ring preview on the map, the pocket alert (phones, and browsers that can buzz: Android Chrome; not iPhone
  Safari, decision 0138), and one row, "What I'm into ›" (shown with Explore or scenic routes' Sights on, since both
  read the kinds), that opens **What I'm into's page** (decision 0192): a page
  of its own pushed over the screen with Back (reading "‹ Walk" when opened from the walk), the same from both drawers,
  about sixty switches under five headings (Art, History, Parks & green spaces, Culture, Viewpoints & oddities) and
  Complexes' five, each with its icon; each heading stays pinned while its rows scroll, with a hairline under it, and
  names as a second line the kind whose subtypes pass under it ("› Zoos and aquariums"); a kind's name is drawn heavier
  than its subtypes', with a quiet line naming only those switched from their default ("Ghost towns on", "Waterfalls
  off", never a count; none as installed), and a little space above a kind that follows a subtype;
  at large text the rows drop their icons and indents so labels wrap only between words; every switch saves as it
  changes. In the walk's drawer the row is a short section of its own, "Explore", after the walk's settings. A walk
  goes on under it; the row and the page carry no count. A place's card reaches the same page from its More (decision
  0254). Built on web, native unverified.
- Notifications: Remind me here and Pause reminder, each switchable, plus a
  test. Permission is asked only from a tap (first pause, a reminder saved, a
  switch turned on), never at launch. On the web, notifications come from a
  service worker and only work while the page is alive.
- Scenic routes: four switches in the walk settings (Green, Sights, Storefronts on by default; New to you off until
  switched on); all off, Route here goes the direct way.
- Distances show in km or miles: a "Distances" choice in the walk settings (the ready bar pulled up),
  defaulting from the device's region. It reaches every distance the app shows,
  the scale bar included.
- **Your data** (decisions 0241, 0249; specs/back-up-everything): the last row of Walk settings (the ready bar pulled
  up), "Your data" with "Back up every walk and moment" under it, opens a page of its own with Back. It says in one
  line what the file is and that anyone with it can see your walks, where they went, and your photos, videos and
  memos; **Back up everything** makes one plain zip of every walk, its trace, every moment with its files and every kept
  row, with your choices (units, layers, what you are into, notifications), and hands it over: a download on the web,
  the share sheet on a phone (the room read first; the file deleted from the phone's cache after). Under the button,
  "Last backup made October 3", or "Not backed up yet"; files that were gone are named by kind in words. No size, count
  or gauge, nothing celebrates, and nothing else ever reminds you to back up. The file names its format version, and
  the app reads every version it has written; restoring from it is the next slice. A library of any size is one
  zip (ZIP64 past 65,535 files or 4 GiB; decisions 0256, 0266; specs/backup-zip64), but on the web, which holds the file
  in memory, a backup past 4 GiB is refused in words. Built on web, native unverified.
- There is no Settings screen, no dark mode (light forced), and no account.

## Platforms

- **Phone (iOS, Android)**: the full app. Background location keeps recording
  with the screen off; memos record with the phone locked. Needs a development
  build (MapLibre and background location are native modules; Expo Go won't
  do). **Native has never run on a device**: every native path is unverified,
  and reports touching it must say so. The phone's map redraws a layer or a
  pin only when it changes, never on each step of the gliding dot or a
  replay's clock, and simplifies its lines as the web does (native map frames,
  NF1-NF8; unverified on a device). Every picture on screen is kept, decoded, in memory and on
  disk once drawn (expo-image, EI1-EI6), so a gallery scrolled back or a pin shown again appears at once.
- **Web**: the same loop with a browser's limits, deployed to GitHub Pages on
  every push to `main`. It traces the real browser location while the page is
  open and visible, holds a wake lock, and shows the gap when the page was
  hidden. iOS Safari suspends a hidden page, so a pocketed iPhone records
  nothing on web.
- Map data is OpenStreetMap via OpenFreeMap, with signal assumed (no offline
  maps). Streets, places and attractions are derived on the device from the
  vector tiles. Storefronts also read Overture Maps Places by tile, for the
  shops OpenStreetMap is missing (decision 0080).

## Status at a glance

| Area | State |
|---|---|
| v0: record, capture, stop, replay, storage | Shipped |
| v0.5: places (stars by area), navigate (walk me back, go here) | Shipped, audited |
| v1: discovery ("?" marks as the Places layer, finds, Remind me here, notifications) | Shipped, audited |
| Complexes (a named place made of other places on Explore's card and map and in a moment's line, CX1-CX16) | Built; web verified by the e2e `complexes`; native unverified |
| Reminder bell (a pin with a reminder wears a bell) | Shipped, audited (web verified by the e2e; native unverified) |
| v1.5: landing (busy areas on the Explore tab, strip chip, dead-zone nudge) | Shipped |
| Presence (what a place is, classified once and read by the map's density, the marks, the bars, scenic greens and the planner alike, the places archive included; memorials and nature reserves join the notable classes) | Shipped (both slices: PR1-PR8, PS1-PS11) |
| Explore atlas (the tab as a grid of area tiles, presence bars, familiarity) | Shipped, audited (web verified by the e2e; native unverified) |
| Discrete navigation (Explore's map never pans by one finger, DN1, DN10-DN13; the directional step retired by the carousel) | Shipped, audited, an experiment (web verified by the e2e; native unverified) |
| Free look (Explore: a Move map toggle frees one-finger panning; Show areas here lists the areas around the map's middle as its own page; Locate returns; FL1-FL21, decision 0150) | Built, web verified by the e2e (`freelook`); native unverified; not audited |
| Place search (Explore: a magnifier beside the title opens a labelled field; typing lists towns and cities from a GeoNames pack (bundled on a phone; on the web fetched from the app's own site on first search, so a page offline before its first search says "Search is unavailable."), nearest first, with region and country; a pick looks at the place, "Around <name>", Locate returns; nothing stored, nothing sent; GZ1-GZ19, decision 0184) | Built, web verified by the e2e (`placesearch`); native unverified; not audited |
| Explore carousel (a full-height map and one row of area cards; the selected area highlighted and the only one named; a map swipe steps the row; EC1-EC20, decision 0124) | Built, web verified by the e2e (`carousel`, `snap`); native unverified; not audited |
| Explore one level per row (near you the towns, yours leading and selected; a town's page its own card, then its neighborhoods; the title names the level, the back pill reads "Towns"; decision 0126, fix explore-town-scope) | Shipped 2026-11-10 (web verified by the e2e; native unverified) |
| Town identity (one town is one card on the row however it was read: a label and the border under it are one town, rows of one border merge, your town leads however far its label; TI1-TI10, decision 0248, from /fix duplicate-city) | Shipped 2026-11-21 (web verified by unit tests on Overture's real Philadelphia tiles and the e2e; native unverified) |
| Town presence (a town graded across its whole outline, with its busy areas listed) | Built (web verified by the e2e; native unverified) |
| Resurfaced moments (Chronicle opens on Memories: a moment brought back, threads from the user's words, Lately) | Built (web verified by the e2e `resurface`; native unverified) |
| Owner threads (respond to a moment; connect moments across walks; Threads on Memories) | Built (web verified by the e2e `threads`; native unverified) |
| Response thread (a moment's responses in a sheet over the viewer; RT1-RT14) | Built 2026-11-11 (web verified by the e2e `responses`; native unverified) |
| Moment references (a note mentions moments with @) | Built on `claude/ui-conformance` (web verified by the e2e `threads`; native unverified) |
| Capture from Chronicle (the app opens on Memories, one tap from keeping a moment; HC1-HC15; the band is the journal's open line since 0155) | Built (web verified by the e2e `capturehome`, `launch`; native unverified) |
| Chronicle journal, cut 1 (Memories as a journal page in book order, the open line where writing is the capture, the slip, the contents; JN1-JN24, decision 0155) | Built 2026-11-12 (web verified by the e2e `journal`; native unverified) |
| Moment stacks (a moment holds its media; Add to this moment; one card and pin per moment; the viewer's pieces; deleting one; Split out; the replay's grid; Group captures) | Built, rounds 0-2 (web verified by the e2e `upgrade` and `stacks`; native unverified) |
| Moments and days, memories on revisit, thumbnails | Shipped, audited |
| Video thumbnails (a video's still where its kept part starts, in every preview, under a play mark; VS1-VS9) | Built (web verified by the e2e `videothumbs`; native unverified) |
| Media gallery (Chronicle's fifth section: every photo, video and memo in a grid under day headers; Years, Months, Days; Sort, Show, Zoom, Square or Aspect; MG1-MG22) | Built (web verified by the e2e `gallery`; native unverified) |
| Rides, clearing walks and moments, motion polish | Shipped, audited |
| Navigation and tabs (three-tab layout, recording bar) | Shipped, two audit batches done |
| The Home Screen app's own ground, and an address it does not know (an address that is no page opens Chronicle's Memories, quietly, in place of the black "Unmatched Route"; the page is the app's own `#f4f2ee` and carries the Home Screen tags that name no file before its script runs; OG1-OG10, decision 0282; it does not by itself answer the black screen after Wispr that "stayed", which G22 and the watchdog are for) | Built (web verified by the e2e `launch`; native unverified) |
| Navigate, ready (Navigate is the walk screen, ready; the capture stack; the bar pulls up to the settings) | Shipped on web (native unverified) |
| Quality of life: start and end markers, scale bar, Locate on Navigate and Explore | Shipped (web verified by the qol e2e; native unverified) |
| Quality of life round 2: km or miles, time left while navigating, the "Not recording" chip with Open Settings and a retry on return | Shipped (web verified by the qol e2e; native unverified) |
| Reactions (any moment carries at most one reaction per family: Feeling, Taste, Thought; set from the journal's sign, More, the viewer's More and a note page's Reaction tool; drawn under an entry's dateline, the viewer's info line, a card and a bubble, and as ink bubbles on a single moment's pin; gathered in the journal's contents → Reactions, a lens per reaction, oldest first, no count; never inferred, never said of a place; replaced note types, decision 0176; in Memories a reaction under an entry or the viewer's line opens its lens, the sign always the face with a plus, decision 0177) | Built 2026-11-14 (web verified by the e2e `reactions`, `journal`, `notepage`, `qol`, `threads`, `responses`; native unverified) |
| Quality of life round 3: rename a walk later, edit a note, photos on their pins, months in the walks list | Shipped (web verified by the qol e2e; native unverified) |
| Bridges and Open in Maps | Shipped on web, audited (native unverified) |
| Scenic routes (Route here offers Direct and one route per leaning: green, sights, storefronts) | Shipped on web (native unverified) |
| New to you, a fourth leaning: a way down streets none of your walks has been down (NU1-NU10, decision 0293, G29) | Built (web verified by the scenic journey; native unverified) |
| Storefronts ("busy" becomes storefronts everywhere, nearest first; only places you walk into count; SF1-SF14, decision 0180) | Built (web verified by the e2e; native unverified) |
| Explore's route preview, "Walk this way" | Deferred |
| Media editing: crop, rotate, filters, drawing, text, video and voice-memo trim, all saved out (a memo is never saved out) | Shipped on web (native unverified; the video module never compiled) |
| Storage awareness: the room left said in words beside the captures; a failed save held for Retry; the web asks to be kept | Shipped on web (web verified by the space e2e; native unverified) |
| Unsaved captures have one owner: every failed photo, video and memo held app-wide, shown on every capture screen, asked by both Stops (UN1-UN15) | Shipped on web (web verified by the unsaved e2e; native unverified) |
| Backup and export of a walk | Code exists, no UI, deferred |
| Quick capture outside the app (widget, lock screen, share sheet) | Deferred |
| Remind me here outside a walk | Deferred (needs background location) |

## Out of scope

Trails and nature navigation, offline maps and routing, automatic 3D or video
replays, completion and leaderboards, fitness tracking, accounts and sync,
address search (needs a geocoding server); place search is only by name, for towns and cities, from data on the phone (decision 0184).

## Open questions (the owner's, in the spec)

- Two things are named Explore: the tab and the walk's mode.
- Whether the replay keeps its "Passed ..." low (now in words).
- What the Explore tab lists in a city, where a trails app lists trails (answered by the atlas, decision 0066).

## Where things live

- Spec: the "Explorer App Concept" doc in Claude Docs, one tab per version.
- Decisions and traps: `AGENTS.md`.
- Screens: `src/app/` (tabs, `walk.tsx`, `replay/[id].tsx`, `day/[key].tsx`).
- Pure logic with unit tests: `src/lib/` and `src/lib/__tests__/<feature>/` (the
  features are listed in `scripts/features.js`).
- End to end: `scripts/e2e-web.js` and one file per journey under `scripts/e2e/journeys/` (a headless walk with mocked GPS and fake
  streets).
