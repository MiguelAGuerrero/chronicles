# 0311. Chronicles is a field journal for explorers: the journal opens first, and exploring leads

Date: 2027-01-01 · Status: accepted · Area: product, vision · Amends: [0094](0094-the-vision-gate.md) and [0209](0209-the-session-is-an-outing.md) (the vision page's "What it is") · Keeps: [0112](0112-the-app-opens-on-chronicle.md), [0155](0155-chronicle-is-a-journal.md)

## Context
The owner, Jan 1: "I want to sharpen it and make its identity as an explorer’s app feel intentional". A reading of the
docs and the web build (https://claude.ai/artifact/Eq8ooa1k15GZSkExSm6hJH) found the parts of an explorer's app behind a
diary's first screen: a date, an empty page and "What’s on your mind?". The vision page said exploration exists "to feed
the corpus of moments", which put remembering ahead of exploring.

## Decision
Asked "Choose what Chronicles should feel like first: exploring, or remembering?", the owner chose **"A field journal for
explorers"** (the recommended option) over "Explore opens first" and "Keep memory first". As the card said: "Still opens
on the journal, but the words, newness and place lead, and every memory points back out. Rewords the vision's “Chronicle
first”."

- The app still opens on Chronicle's Memories, and capture stays one tap from launch.
- "What it is" on `docs/VISION.md` is reworded to say so. The sentences there are the agent's draft of the owner's choice.
- The Never and Always lists are unchanged.

## Not decided here
Each needs the owner's yes of its own; this record approves none of them:

- the journal's placeholder (0171), a line on the empty first page, and "Explore around here" from a moment;
- the name of the merged tab (0258 removes the Explore tab);
- what Explore's cards lead with (0066, 0201, 0230), and New to you on by default (0293);
- one word for each thing (walk, outing, journey; voice memo, voice note);
- whether driving between towns is part of the identity;
- the loop's ranking of work, Return then Honour then Earn (0129), which rests on "Chronicle first".

## Consequences
- `/vision` and the `steward` argue from the new wording. No app code changes with this record.
