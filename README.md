# Toastmasters Ah-Counter

**[ah-counter.nourcode.com](https://ah-counter.nourcode.com/)**

A counting app for the Toastmasters **Ah-Counter** role. One job: let you tap a
count **without looking at the screen**, while you are listening.

It is a companion to the [Toastmasters Timer](https://tm-timer.nourcode.com/),
not part of it. The two apps only link to each other.

- No account, no server, no build step. Everything stays in your browser.
- Works offline once you have opened it, and installs on a phone.
- English and Arabic, with a full right-to-left layout in Arabic.
- **No sound.** Nothing beeps while you are listening to a speaker.

## Using it

### 1. Setup

Add the speakers for the meeting, and check the filler-word buttons. Nine words
come ready: `Ah / Um`, `So`, `And`, `But`, `Well`, `You know`, `Like`, `Repeat`,
`Restart`. Add your club's own, remove what you never hear, and drag the ⠿
handle to reorder them — the order here is the order of the buttons you will be
tapping, so put what you hear most where your thumb already is. The same handle
works with the keyboard: focus it and use the arrow keys.

**✎** edits a name or a word that came out wrong, and **nothing counted
against it is lost** — the numbers are held against the record, not against what
it is called. Two speakers may share a name; the room sometimes holds two Omars.
A word may not appear twice in the same list.

**The word lists are one per language.** What you add or edit in Arabic is
Arabic, and English keeps its own list — nothing is translated behind your
back. Both start from the same nine words, and once you delete one it is gone:
it will not come back on the next visit, or the next meeting.

Press a speaker's row to jump straight to counting for them.

At the bottom of this screen, **New meeting** files the meeting you have just
finished under **Past meetings** and then clears everything of it: the speakers
and their counts. Only the word buttons stay — in both languages — because
those are your club's habits, not this week's agenda. Open any past meeting to read its numbers again
— by speaker and by word, exactly as the report showed them on the day — or
delete one with ✕.

If nothing was counted there is nothing to file, so the app says so and asks
twice before it clears: once that the meeting will not be kept, and again
before the list goes.

### 2. Count

A circle for each speaker sits at the top, showing their initials and their
running total; tap one to go straight to that person. Below it the current
speaker's name, with an arrow on each side to move
through the list. Below it, one large button per word, each showing that
speaker's count.

**Undo** removes the **last tap you made**, whichever word it was — even if you
have moved on to the next speaker since, in which case it takes you back to
them. Mis-taps are the normal case in this role, so undo is exact rather than
clever.

### 3. Report

The same numbers twice, in the two orders you need them. **By word**: each word
and its total for the meeting; tap it to see who said it. **By speaker**: each
speaker and their total; tap them to see their words. Every row starts closed,
and each half has **Expand all** and **Collapse all** so you are not tapping
your way through a list while the room waits.

The report is numbers. It writes no commentary, no ranking and no suggested
script: how you deliver it is yours to decide.

### The menu

Only two things sit at the top of the screen during a meeting: **Brief the
room**, which gives you slides to explain the role when it is introduced, and
either the install button or the walkthrough. Everything else is behind ☰ —
the link to the Timer, the walkthrough again, the language, and light or dark.

## Running it locally

Any static web server will do:

```bash
cd ah-counter && python3 -m http.server 8010
```

Then open <http://127.0.0.1:8010>. Opening `index.html` straight from disk works
too, except that the service worker (offline support) needs a real server.

## Deploying

It is a folder of static files — no backend, no build.

- **GitHub Pages** — push the folder and turn Pages on for the branch. This
  app runs that way, from `main` at the domain in `CNAME`. Set a custom domain
  from the Pages settings rather than writing `CNAME` by hand: GitHub commits
  the file itself, and point a DNS `CNAME` record at `<user>.github.io`.
- **Netlify / Vercel** — drop the folder in; there is nothing to configure.

Over HTTPS (or on `localhost`) the app registers a service worker and from then
on works offline, and phones offer to install it.

If the Timer ever moves, change `TIMER_URL` at the top of `app.js`.

## Your data

Everything lives in your own browser's `localStorage`, under keys starting with
`ahcounter_`. Nothing is sent anywhere. Clearing your browser's site data for
this app clears the meeting — and every past meeting — with it.

---

© 2026 [NourCode](https://nourcode.com/)
