# Expectations: notify

What a person would reasonably expect of notify (decision 0236): drafted by `/tend`'s lens 0, ratified by the
owner. Changed only through `npm run expectations`; a line's words, status and answer are the owner's.

- E-notify-1 [ratified 2026-12-19] A person who goes out to notice, using notifications, would reasonably expect the app to ask for permission to show notices only from a tap of their own, never when it opens or from the background.
  Check: test:"NT5: a reminder from the background never asks for permission; it only checks"
  Grounds: VISION "Who it is for"; VISION Never, "Nagging" (Remind me here is opt-in per capture, decision 0032); adjacent-apps "A reminder that arrives while you are busy" (iPhone Notification Center, Android notifications; verified)
  Serves: Return; upholds "Restraint in motion, colour and copy": the app asks nothing until the person does something that needs a notice
  Answer: "Ratify as drafted (Recommended)" (the owner, 2026-12-19)
- E-notify-2 [ratified 2026-12-19] A person who goes out to notice, using notifications, would reasonably expect a kind of notice they have switched off to send nothing.
  Check: test:"NT4: a kind switched off sends nothing"
  Grounds: VISION "Who it is for"; adjacent-apps "A reminder that arrives while you are busy" (iPhone Notification Center: a muted app's notices go quietly to the list; verified)
  Serves: Return
  Answer: "Ratify as drafted (Recommended)" (the owner, 2026-12-19)
- E-notify-3 [ratified 2026-12-19] A person who goes out to notice, using notifications, would reasonably expect a tapped notice to bring up the memory it names, with the app already open or opened by the tap.
  Check: test:"NT8: a cold open from a tapped web notification carries the tap in the URL, read once"
  Grounds: VISION "Who it is for"; adjacent-apps "A reminder that arrives while you are busy" (iPhone Notification Center: one leaves when the person acts on it; verified)
  Serves: Return
  Answer: "Ratify as drafted (Recommended)" (the owner, 2026-12-19)
- E-notify-4 [ratified 2026-12-19] A person who goes out to notice, using the Home Screen app, would reasonably expect it to open with no signal, on their memories, as it opened the last time they had one.
  Check: shell:"KS1: with the network off a reload brings up Chronicle's Memories from the phone ("
  Grounds: VISION "Who it is for"; adjacent-apps "Open or resume an installed web app" (web.dev and Workbox keep a minimal shell on the device; WebKit exempts the Home Screen app from its 7-day cap on it; verified); not yet recorded (a native app is installed whole, from memory)
  Serves: Honour; upholds "Capture is one tap away on every screen you walk or capture from": the app is there to capture into with or without a line
  Answer: "Ratify as drafted (Recommended)" (the owner, 2026-12-19)
