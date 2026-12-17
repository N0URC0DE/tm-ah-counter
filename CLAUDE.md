# Ah-Counter – Project Guidelines

## Project Overview

A vanilla JavaScript web app for the Toastmasters **Ah-Counter** role: tally
filler words per speaker during a meeting and read the numbers out at the end.
No framework, no build step, no backend.

**Status:** Complete — counting, setup, report, two languages, offline install.
**Live:** <https://ah-counter.nourcode.com> — GitHub Pages from `main` of
`N0URC0DE/tm-ah-counter`. A push to `main` is a deploy; the `CNAME` file is
GitHub's own, written by the Pages settings, so leave it alone.
**Companion app:** the Toastmasters Timer. They are separate apps that only
link to each other; nothing is shared between them.

---

## The one hard requirement

The Ah-Counter is **listening**, not reading. Every decision on the counting
screen serves one thing: a tap must land correctly without looking.

- Nine tiles fit one 375px screen without scrolling, at 84px tall.
- A tap never rebuilds the grid, so a button cannot move under a thumb
  mid-press (`updateCounts()` changes only the numbers).
- Undo is exact, not approximate.
- Nothing on that screen opens a dialog, and no destructive control lives there.

---

## Tech Stack

- **HTML5 + CSS3 + vanilla JS** – no dependencies at all
- **localStorage** – all persistence
- **Service worker** – offline and installable
- **No audio.** Deliberately: the app must never make a sound during a speech.

---

## File Structure

```
ah-counter/
├── index.html           # All markup for the three screens and the dialogs
├── styles.css           # All styling, light and dark
├── app.js               # Meeting state, counting, setup, report
├── i18n.js              # Language, loaded in <head> before first paint
├── theme.js             # Light/dark choice, loaded in <head>
├── tour.js              # First-visit walkthrough, replayed from the ? button
├── briefing.js          # What the Ah-Counter tells the room
├── sw.js                # Service worker: offline support
├── manifest.webmanifest # Install-as-app metadata
├── icons/               # 192, 512, maskable 512, apple-touch 180
├── README.md            # User documentation
└── CLAUDE.md            # This file
```

---

## Architecture & Key Decisions

### Layout
- **No breakpoints.** `.container` is a fixed 560px column, centred, so a laptop
  shows exactly what a phone shows. Don't reintroduce `@media (max-width: …)`
  layout rules.
- The word grid is a **fixed 3 columns** for the same reason: `auto-fit` would
  be a breakpoint in disguise and would change the tile positions between
  devices — the thing muscle memory depends on.
- RTL is done with **logical properties** (`padding-inline-start`,
  `inset-inline-end`, `text-align: start`), never left/right pairs.

### Header and menu
The header carries only what a meeting needs: **Brief the room**, then one
second slot, and the menu. `showInstall()` in `app.js` is the single place that
decides the second slot — the install button when a browser offers an install
prompt, and the walkthrough otherwise. Everything else lives in the drawer
(`#menu`): the Timer link, the walkthrough, the language and the appearance.
The drawer is a modal `<dialog>` pinned with `margin-inline-start: auto`, so it
opens from the side the menu button is on and swaps with the language. Only its
slide-in needs a direction of its own, since `transform` has no logical form.

The walkthrough row closes the menu before the tour starts — the tour runs on
the live page and a modal dialog over it would make its card unclickable.
`tour.start()` closes any open modal for the same reason.

### Three screens, one page
`showView()` toggles `hidden` on `#view-setup` / `#view-count` / `#view-report`
and marks the tab. The tabs sit in the order the role is done — set up, count,
report — so Setup is not stranded in the middle of a sequence it begins. A
meeting with no speakers opens on **Setup**, since there is nothing to do on
the counting screen yet; once there are speakers it opens on **Count**, which
is where you are during the meeting.

### Reordering (`dragHandle` / `startDrag` in `app.js`)
Both setup lists are reordered by dragging the ⠿ handle at the start of a row.
There are no up/down buttons: moving a word nine places meant nine taps.

- The handle is the only thing that starts a drag, and it is the only element
  with `touch-action: none`. That pair is what makes a touch on the handle drag
  while a touch anywhere else still scrolls the page.
- **The pointer is captured by the `<ul>`, never by the handle.** `insertBefore`
  takes the dragged row out of the document and puts it back, and a capture ends
  the moment the capturing element leaves the document — so a capture on the
  handle dies at the first reorder, and the drop is never seen. This was a real
  bug, found by logging `lostpointercapture`. Do not "tidy" the capture onto the
  handle or the row.
- Rows swap places in the DOM as the drag passes them, so the screen always
  shows the order being proposed. Nothing is written until the pointer is
  released; a `pointercancel` redraws from the meeting and the drag is undone.
- Each reorder re-bases the drag by however far the row jumped in the layout, so
  it stays exactly under the pointer.
- The handle is a real `<button>`: with focus on it, the arrow keys move the row
  and the focus follows it into its new place. That is the keyboard and
  assistive-tech path, and it replaces what the two buttons used to do.

### Moving between speakers (`renderSpeakerDots` in `app.js`)
A circle per speaker sits above the chevrons on the counting screen, showing
their initials and their running total. Tapping one goes straight to that
person. The chevrons stay: they step one place at a time, which is what you
want when the meeting is running in order.

- Both the circles and the setup list call `openSpeaker`, so there is one
  owner of ‹this speaker is the one being counted›.
- The initials are the first letter of each of the first two words. The whole
  name is the button's `aria-label` and `title`, which is what a screen reader
  reads and what tells two speakers with the same initials apart.
- The badge is built once and filled by `updateCounts`. **A tap must never
  rebuild these buttons**, for the same reason the word tiles are not rebuilt:
  the thumb is still on them.
- They wrap onto another line rather than scrolling sideways. A speaker hidden
  past an edge is a speaker you will not reach while they are talking.

### Words and names (`currentWords` / `askText` in `app.js`)

**Each language holds its own word list.** They start from the same nine words
and part there: `defaultWords()` seeds one list per language in `I18N.langs`,
and from then on adding, editing, reordering and deleting act on the language
on screen only. Nothing is ever translated for the user — a word typed in
Arabic is an Arabic word — and nothing re-seeds a list that was emptied on
purpose, which is a promise `readMeeting()` keeps by trusting an empty array.

Both lists live in one `state.words` array, filtered by `lang` on the way out.
That is why `moveWord()` cannot simply splice: it reorders what is on screen
and writes it back into the slots those words already occupied, leaving the
other language's order alone.

**Renaming is the point of the ✎ button, and it never costs a count.** The id
stays, only the label changes, so the report, the circles and the chips all
follow. Speakers may share a name; words may not repeat inside one language
(`wordExists()`), and the check skips the word being edited, or correcting a
typo would be refused as a duplicate of itself.

`askText()` is `askConfirm()` with a line to type in. Its `check` returns why a
value cannot be used and the dialog **stays open** on it — closing would leave
nothing to correct — and typing clears the complaint. Escape, Cancel and the
late `close` event all mean no answer, so they resolve `null`.

### Past meetings (`archiveMeeting` / `renderHistory` in `app.js`)

Modelled on the Timer's Session History, at the user's request. It sits at the
bottom of **Setup**, under the New meeting button that fills it — not in the
report, which is for the meeting being counted now.

- `newMeeting()` files the meeting before it clears it, and only when something
  was counted. **It clears the speakers too** — they are this week's, while the
  words are the club's — so the archive is the only copy of who was there.
- **An uncounted meeting is asked about twice.** Clearing is normally safe
  because everything lands in the archive first; with nothing counted that
  safety net is not there, so the app says so in its own question before it
  asks the one that clears.
- A filed meeting is a `details` row built like a report row, because it is
  one — same `linesList()`, same open/close buttons. Both readings live in the
  one row, so each carries a small heading of its own.
- The ✕ sits inside the `summary`, so its handler calls `preventDefault()`:
  without it the press to delete would also open the row.
- `meetingDate()` formats in the app's language but forces Latin digits
  (`-u-nu-latn`), because every other number on the page uses them.

### The report (`reportRow` in `app.js`)
The report is the same numbers in two orders: by word, then by speaker. Both
halves are built by `reportRow`, because at the meeting they are read the same
way — a title, a number, and the lines behind it when you want them.

- Rows are `<details>`, collapsed on arrival. **Expand all / Collapse all** act
  on one half each; a button that would change nothing is disabled.
- `toggle` does not bubble, so each row carries its own listener to keep those
  buttons honest when a row is opened by hand.
- A speaker with nothing counted still gets a row that says so. They were in the
  meeting; a report that leaves them out looks like an oversight.
- The old ‹One speaker› picker is gone. It was a `<select>`: one person at a
  time, and a tap before you could read anything.

### Opening a speaker (`openSpeaker` in `app.js`)
A speaker's row in the setup list is a button: pressing it makes them the
current speaker and goes straight to the counting screen. During a meeting that
is the short way to the person about to speak, instead of stepping through the
list with the chevrons on the counting screen.

- The button covers everything between the drag handle and the remove button,
  so the target is the row and not the letters.
- **The drag handle is not part of it.** A press on the handle that never moves
  does nothing. Opening on a handle tap was tried and taken out: a drag that
  falls short of the slop would have thrown you onto another screen.
- A `›` at the end says the row opens something. It is a mirrored character,
  so Arabic turns it round by itself — do not swap it in code as well.
- Filler words have no such button. Their rows are plain text, because there is
  nothing for them to open.

### Language (`i18n.js`)
- Loaded in `<head>` **before** `theme.js` and before any paint: it sets `lang`
  and `dir` on `<html>`, so Arabic never flashes left-to-right.
- `localStorage` key `ahcounter_lang` (absent = English, the source language).
- Static text comes from `data-i18n` / `data-i18n-placeholder` attributes, so
  every string has one home. Dynamic text calls `I18N.t(key, vars)`.
- `I18N.onChange()` redraws labels only. **Counts are never touched by a
  language change** — `renderCount/Setup/Report` read the same state.
- `theme.js` takes its labels from `I18N` and re-applies on change.
- The speaker arrows are `‹` and `›`, which are **Unicode-mirrored characters**:
  the browser flips them itself in RTL. Swapping them in code flips them back —
  don't.

### Theme (`theme.js`)
A two-way switch, the menu's Appearance row: it flips to the opposite of the
theme **on screen** and saves that in `ahcounter_theme`. With the key absent the
theme follows the device, live — but that is only the starting point, never a
value the user can pick, so the row always reads Light or Dark. Flipping from
the theme on screen is what makes the first press on a device-dark phone go to
light. Once pressed the app no longer follows the device; there is no way back
short of clearing site data, and that is deliberate. It sets `data-theme` on
`<html>` before first paint, so dark styles are written as
`:root[data-theme="dark"] …`, never `@media (prefers-color-scheme)`.

### Offline / install (`sw.js`)
Precaches the app shell, then serves **network-first with a 3s timeout** falling
back to the cache, so a deploy shows up on the next visit. Cache keys drop the
`?v=` query (one entry per file). Bump `CACHE` only when `SHELL` changes, and
add any new file the page needs offline to `SHELL`.

### Walkthrough (`tour.js`)
Ten steps, and **the tour never drives the app**. A step whose subject is on
another screen spotlights that screen's tab and waits for the user to open it;
the setup step waits for a real speaker, the grid step for a real tap. So the
user does the job once, on their own meeting, instead of watching it. By the
end there is a speaker and a count, and every screen has had something real on
it.

- A step with a `done` predicate is a **task**: `Next` is disabled, `task` says
  what to do, and one `MutationObserver` re-reads the page after every change
  and carries the tour on the moment it is done. A task that is already done —
  a returning user with speakers — is shown as a plain step.
- **A gate about the meeting must not ask a screen.** A screen is only in the
  DOM once it has been shown, so `#speaker-list` is empty for a full meeting
  until Setup is opened. `markMeeting()` in `app.js` states the meeting on
  `<body>` as `data-speakers` and `data-taps`, on load and on every save, and
  the gates read those. Gates about *where the user is* do read the screen —
  that is what they are about. The observer watches `.main-content` for the
  screens and `<body>`'s two attributes for the meeting.
- `focus` is what the keyboard lands on, so a task can be finished without a
  mouse. **Nothing else may consume a key the app has already handled**: a
  `keydown` listener that acts on Enter must `preventDefault()`, or the default
  action fires again on whatever the tour has just focused.
- The dialog is opened with `show()`, not `showModal()`: a modal makes the page
  behind it inert, and the page behind it is the whole point. That is why
  `.tour` is `pointer-events: none` with the card set back to `auto`, why it
  needs a `z-index`, and why Escape is handled by hand (and ignored while a
  modal dialog of the app's own is on top).
- Steps are rebuilt on each start and again when the language changes, since
  the language button is within reach while the tour runs.

### Briefing (`briefing.js`)
Four slides for the meeting introduction: what the role is, what gets counted,
**today's actual buttons** (read live from `state.words`), and what happens at
the end. Arrow keys and space page through it for a clicker. Rebuilt on each
open, so the words and the language are current.

---

## Data model

The meeting being counted, one record in `localStorage` under
`ahcounter_meeting`:

```js
{
  speakers: [{ id, name }],            // meeting order
  words:    [{ id, lang, text }],      // button order, both languages
  counts:   { [speakerId]: { [wordId]: n } },
  taps:     [{ speakerId, wordId }],   // ordered; undo pops the last
  currentSpeakerId,
  startedAt
}
```

- `counts` is the fast read; `taps` is the history that makes undo exact. They
  are kept in step by `tapWord()` and `undoLastTap()` — nothing else writes both.
- **One word list per language, in one array.** `lang` says which list a word
  belongs to; `currentWords()` is what the setup rows and the counting grid
  read. The nine built-ins are seeded once for every language in `I18N.langs`,
  with ids like `ar-ah`, and after that the lists never meet: adding or editing
  in Arabic touches nothing in English.
- **Counts are per word, so they are per language too.** Counting in Arabic and
  then switching to English shows English buttons at zero. That is the price of
  separate lists; `reportWords()` pays what it can by keeping any counted word
  in the report whatever language is on screen.
- **A word saved before the split carried both labels.** `readWords()` gives
  each language its own copy and leaves the id with the copy in the language on
  screen, so the counts do not move. `init()` saves straight after reading, so
  the conversion happens once.
- `readMeeting()` is the only reader. It survives corrupted JSON, drops counts
  and taps that point at speakers or words no longer there, and falls back to a
  usable meeting rather than leaving the app broken mid-meeting.
Meetings already finished, under `ahcounter_history`, newest first:

```js
[{
  id,                            // the meeting's startedAt, as a string
  at,                            // when it began
  speakers: [{ name, n }],       // everyone on the list, zeros included
  words:    [{ text, n }]        // only the words actually heard
}]
```

- **Names, not ids.** The word buttons stay behind for the next meeting, so a
  word renamed or removed later would otherwise rewrite what last week's report
  says. A word is filed under the label it was counted with. Meetings filed
  before the lists were split hold `{ en, ar, n }` instead and go on following
  the language; `archivedLabel()` reads both shapes. The speakers are gone from `state` the moment the meeting
  is filed, so the archive is the only place their names still exist.
- **A separate key on purpose.** The meeting is written whole on every tap;
  the archive is not, and a damaged archive must not be able to stop a meeting
  that is running. `readHistory()` returns `[]` rather than throwing.
- A speaker who said nothing is kept at zero — that is a result, and the live
  report shows it too. A word nobody said is dropped.
- Other keys: `ahcounter_lang`, `ahcounter_theme`, `ahcounter_tour_seen`.

---

## Invariants

- **Every tap writes to storage immediately.** A refresh or a locked phone
  mid-meeting loses nothing.
- **Undo is driven by `taps`,** so it removes exactly the last tap — across a
  speaker switch and across a refresh. When the tap belonged to an earlier
  speaker, the app moves back to them *and saves that*, so a refresh lands where
  the screen already is.
- Switching speakers, theme or language never mutates counts.
- **Reordering never mutates counts.** Counts and taps are held against each
  record's `id`, so a word keeps its number wherever it lands.
- **Renaming never mutates counts either,** for the same reason: `renameSpeaker`
  and `renameWord` change `name` / `text` and nothing else. Getting a name wrong
  in the first minute must not cost the meeting.
- **A list emptied on purpose stays empty.** `readMeeting()` does not check
  `saved.words.length` before trusting it — that check is what used to hand the
  nine defaults back to somebody who had just deleted every one of them.
- **Words may not repeat inside one language;** speakers may repeat freely.
  `wordExists()` is the one place that decides, for adding and editing alike.
- **Reordering stays inside one language.** `moveWord()` works on the visible
  rows and writes them back into the slots they already held.
- **A finished meeting is read-only.** Nothing is ever counted into an archived
  meeting, and nothing but `renderHistory()` and `removeMeeting()` touches it.
- **`renderSetup()` never rebuilds the archive.** A past meeting the user has
  opened must survive adding a speaker on the same screen.
- Removing a speaker or a word asks first and says what data goes with it
  (`askConfirm()`); Escape counts as No.
- **A refused answer leaves the question up.** `askText()` keeps the dialog open
  and shows why, because a dialog that closes on a bad value leaves nothing to
  correct. Both dialogs guard their `close` event with `if (open) return`: the
  event lands a task late, and would otherwise answer the next question.
- **No press is silently ignored.** Add with an empty field says so under the
  field (`showNote()`) rather than doing nothing, which reads as a dead button.
- Counts are integers, never negative (`addCount()` clamps and deletes zeros).
- Speaker names and custom words reach the page through `textContent` only.
- The app plays no sound in any state.

---

## Working Instructions (Do Not Violate)

⛔ **NEVER push to GitHub.** User handles all deployment.
⛔ **NO Claude attribution** in commits, PRs or tracked files.
✅ **Commit locally** for history.
✅ **Version numbers** – `?v=N` query params in `index.html` for cache busting
during development.
ℹ️ **Favicon** – `icons/icon-192.png`, the same tally mark as the installed
app. The browser tab and the home screen must never show two different icons, so
the favicon is deliberately not its own artwork. No `?v=` on it: the file never
changes, and `sw.js` already precaches that exact path.

---

## How to Run

```bash
cd ah-counter && python3 -m http.server 8010
```

Then <http://127.0.0.1:8010>. The service worker needs a server (or HTTPS); the
rest of the app works from `file://`.

---

## Testing Checklist

- [✓] Taps register reliably on a 375px phone; all nine tiles on screen at once
- [✓] Undo removes the last tap, including the tap made before a speaker switch,
      and the speaker it returns to survives a refresh
- [✓] Refresh mid-meeting restores speakers, words, counts and current speaker
- [✓] Report rows are collapsed by default; totals match the sum of their rows
- [✓] The report reads both ways: by word and by speaker, with the same totals;
      a speaker with nothing counted still has a row, saying so
- [✓] Expand all / Collapse all act on their own half only, and a button that
      would change nothing is disabled, including on an empty meeting
- [✓] Speaker names and custom words render as literal text, never as HTML
- [✓] Language toggle: Arabic fully RTL, English fully LTR, choice survives reload
- [✓] Language switch keeps all counts
- [✓] Speaker arrows point the right way in both directions
- [✓] A circle per speaker with their initials; tapping one switches to them and
      the arrows and the name stay in step with it
- [✓] The circle badges follow every tap and every undo, and disappear at zero
- [✓] Twelve speakers wrap onto a second line with none hidden off screen
- [✓] Pressing a speaker's row opens the counting screen on them, keeps every
      count, and survives a reload; the keyboard reaches the row the same way
- [✓] A press on a drag handle opens nothing, and a drag opens nothing either
- [✓] Filler-word rows have no chevron and do nothing when pressed
- [✓] Dragging a handle reorders speakers and words, by mouse, in both
      languages; the order survives a reload and drives the counting tiles
- [✓] A drag that crosses several rows lands where it was dropped, and the
      capture holds for the whole gesture (no `lostpointercapture` mid-drag)
- [✓] Reordering keeps every count and tap, and the row chips move with the word
- [✓] A press on a handle that never moves changes nothing and leaves no row stuck
- [✓] With focus on a handle, the arrow keys move the row and focus follows it
- [ ] Dragging by **touch** on a real phone, and the page following the drag at
      the top and bottom edges (the in-app browser sends mouse events only, so
      neither path can be driven here)
- [✓] Removing a speaker or word, and New meeting, confirm first and say what goes
- [✓] New meeting clears the speakers, counts and taps, and keeps the words
- [✓] Theme: with nothing saved it follows the device on load; one press flips
  to the opposite of what is showing and survives reload
- [ ] Theme follows the device **while open** (the in-app browser's colour-scheme
  emulation fires no `change` event, so this needs a real OS switch)
- [✓] Same layout on a 375px phone and an 800px window (no breakpoints)
- [✓] Walkthrough, first visit: all 11 steps; each task gate holds until it is
      really done (speaker typed, tab opened, word tapped) and then moves on by
      itself; the card never covers the field or buttons the task needs —
      checked on the live site down to 360×520, where the card slides over the
      target's lower part and the field above it stays clear
- [✓] Walkthrough: it does not come back on the next visit (`markSeen()` runs
      on the dialog's `close` event, so it lands a task after the last press)
- [✓] Walkthrough, replay with a meeting in progress: gates already met are
      plain steps, gates not met still hold — including from the counting
      screen, with the setup screen never yet drawn
- [✓] Walkthrough: the app stays usable underneath, Escape closes it, and
      switching language mid-tour redraws the step
- [✓] Past meetings: New meeting files the meeting, clears the speakers and the
      counts, keeps the words, and the filed row shows the date, how many
      spoke, the total, and both readings; newest first; survives a reload
- [✓] New meeting with nothing counted: two questions in a row, the second one
      stays up (a dialog's `close` event lands a task late — see `askConfirm`);
      No or Escape at either one changes nothing
- [✓] Past meetings: an empty meeting files nothing, and the question says so
      rather than promising to file it
- [✓] Past meetings: ✕ asks first, Escape and Cancel delete nothing, the press
      does not open the row (mouse and keyboard alike), and what is left
      persists
- [✓] Past meetings: a speaker who said nothing is filed at zero; a speaker
      renamed or removed afterwards does not change what a filed meeting says
- [✓] Past meetings: a meeting filed in one language reads in the other —
      built-in words follow the language, a typed word stays as typed
- [✓] Past meetings: a row the user has opened survives adding a speaker on the
      same screen
- [✓] Past meetings: Expand all / Collapse all act on this section only, and
      each disables itself when it would change nothing
- [✓] Past meetings: the ✕ keeps 18px from the total, and at 320px the row
      still does not overflow — only the English heading takes a second line
- [✓] Words: each language has its own list; a word added or edited in one does
      not appear in the other, and both survive a reload
- [✓] Words: deleting them all leaves them deleted — the nine defaults do not
      come back on the next load
- [✓] Words: a duplicate is refused in the same language only, on adding and on
      editing, and editing a word to its own text is not a duplicate
- [✓] Words: reordering one language leaves the other's order untouched
- [✓] Editing: ✎ opens a filled field with the text selected; Save, Enter,
      Cancel and Escape all do what they say, and nothing is lost either way
- [✓] Editing: an empty or duplicate value keeps the dialog open with the
      reason under the field, and typing clears it
- [✓] Editing a speaker updates the setup row, the name and circle on the
      counting screen and both halves of the report, with every count intact
- [✓] Adding with an empty field says so under the field instead of doing nothing
- [✓] A meeting saved by the previous version opens with its counts intact, its
      words split one per language, and is written back in the new shape once
- [✓] A meeting counted in one language still shows those words, with their
      numbers, in the report read in the other
- [✓] The ✎ and ✕ keep 8px between them, and the row does not overflow at
      320px in either language
- [✓] Briefing: four slides, live word list, arrow keys page through
- [✓] The app plays no sound in any state
- [✓] The Timer link opens the Timer app
- [✓] Header holds three buttons at 360px and 1024px, in both languages, and
      the title gives way before it runs under them
- [✓] Menu: opens from the side the button is on and mirrors with the
      language; its rows read correctly in light and dark; language and
      appearance change in place; Timer and walkthrough close it first
- [✓] Menu closes on the ✕, on a tap outside it, and on Escape — and while
      the walkthrough is running, Escape closes the menu and leaves the tour
- [✓] The header's second slot is the install button when one is offered and
      the walkthrough when it is not, and the walkthrough step names whichever
      is on show
- [✓] Works offline after one online visit — the worker registers, precaches all
      13 shell entries, and the app loads with the network gone. Checked both
      locally and on the live site, in real Chrome with DNS resolution blocked;
      service workers do not register in the in-app browser preview, where the
      Timer app fails the same way, so test this in a real browser
- [ ] Install on a real Android phone and iPhone

---

## Common Customizations

### Change the default words
`BUILT_IN_WORDS` at the top of `app.js`. Each needs `id`, `en` and `ar`.

### Change where the Timer link goes
`TIMER_URL` at the top of `app.js`.

### Add a language
Add its code to `LANGS` and `DIR` in `i18n.js` (`I18N.langs` publishes it, and
`defaultWords()` seeds a word list from it), a `lang.<code>` string and a block
in `STRINGS`, and a label field on every entry of `BUILT_IN_WORDS`. The
app's own name is a proper name: it stays in English in every language.

---

**Remember:** this app is one screen with nine buttons and an undo. Every
addition has to earn its place against the person trying to listen.
