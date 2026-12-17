// Ah-Counter. One job: let someone tap a count without looking at the
// screen, while they are listening. Everything is stored locally and the
// app produces numbers only — never a judgement or a suggested script.

// The companion Timer app, opened from the header. Change this if it moves.
const TIMER_URL = 'https://tm-timer.nourcode.com/';

const STORAGE_KEY = 'ahcounter_meeting';
const HISTORY_KEY = 'ahcounter_history';

// The seed for every language's word list: one entry per language, taken
// once at the start. After that each list is the user's own.
const BUILT_IN_WORDS = [
    { id: 'ah', en: 'Ah / Um', ar: 'أه / إمم' },
    { id: 'so', en: 'So', ar: 'إذن' },
    { id: 'and', en: 'And', ar: 'و' },
    { id: 'but', en: 'But', ar: 'بس' },
    { id: 'well', en: 'Well', ar: 'طيب' },
    { id: 'youknow', en: 'You know', ar: 'يعني' },
    { id: 'like', en: 'Like', ar: 'كده' },
    { id: 'repeat', en: 'Repeat', ar: 'تكرار' },
    { id: 'restart', en: 'Restart', ar: 'إعادة بدء' },
];

// The language the app is reading in, which is also the list of words it is
// counting with. Everything that asks "which words?" asks this first.
function uiLang() {
    return window.I18N ? window.I18N.lang : 'en';
}

function knownLangs() {
    return window.I18N ? window.I18N.langs : ['en'];
}

// Each language starts from the same nine words and then goes its own way:
// two separate lists, seeded once. A word added in Arabic is an Arabic word,
// and a word deleted is deleted for good -- nothing re-seeds a list that
// somebody has emptied on purpose.
function defaultWords() {
    return knownLangs().flatMap((lang) => BUILT_IN_WORDS.map((word) => ({
        id: `${lang}-${word.id}`,
        lang,
        text: word[lang],
    })));
}

let state = defaultMeeting();
// Meetings already finished, newest first. Deliberately not part of `state`:
// the meeting is written to storage whole, and the archive must not be
// rewritten every time somebody taps a word.
let past = [];
let currentView = 'count';

const elements = {};

function t(key, vars) {
    return window.I18N ? window.I18N.t(key, vars) : key;
}

/* ---------------------------------------------------------------- storage */

function defaultMeeting() {
    return {
        speakers: [],
        words: defaultWords(),
        counts: {},
        taps: [],
        currentSpeakerId: null,
        startedAt: Date.now(),
    };
}

// The only way the meeting is read: anything missing or corrupted falls back
// to a usable meeting rather than leaving the app broken mid-session.
// Before the lists were split, one word carried both labels and showed in
// both languages. So each language inherits every word that was there, and the
// copy in the language on screen keeps the id -- which is where the counts
// hang, so none of them move.
function readWords(list) {
    const words = [];
    const used = new Set();
    const here = uiLang();
    const langs = knownLangs();
    list.forEach((word) => {
        if (!word || typeof word.id !== 'string' || used.has(word.id)) return;
        if (typeof word.text === 'string') {
            if (!langs.includes(word.lang)) return;
            used.add(word.id);
            words.push({ id: word.id, lang: word.lang, text: word.text });
            return;
        }
        if (typeof word.en !== 'string') return;
        const label = (lang) => (typeof word[lang] === 'string' ? word[lang] : word.en);
        used.add(word.id);
        words.push({ id: word.id, lang: here, text: label(here) });
        langs.filter((lang) => lang !== here).forEach((lang) => {
            const twin = `${lang}-${word.id}`;
            if (used.has(twin)) return;
            used.add(twin);
            words.push({ id: twin, lang, text: label(lang) });
        });
    });
    return words;
}

function readMeeting() {
    let raw = null;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
        return defaultMeeting();
    }
    if (!raw) return defaultMeeting();

    let saved;
    try {
        saved = JSON.parse(raw);
    } catch (error) {
        return defaultMeeting();
    }
    if (!saved || typeof saved !== 'object') return defaultMeeting();

    const meeting = defaultMeeting();

    if (Array.isArray(saved.speakers)) {
        meeting.speakers = saved.speakers
            .filter((speaker) => speaker && typeof speaker.id === 'string' && typeof speaker.name === 'string')
            .map((speaker) => ({ id: speaker.id, name: speaker.name }));
    }

    // No length check here, deliberately. An empty list is an answer, not a
    // gap: reading it as "nothing saved" is what used to hand the nine default
    // words back to somebody who had just deleted every one of them.
    if (Array.isArray(saved.words)) {
        meeting.words = readWords(saved.words);
    }

    const speakerIds = new Set(meeting.speakers.map((speaker) => speaker.id));
    const wordIds = new Set(meeting.words.map((word) => word.id));

    if (saved.counts && typeof saved.counts === 'object') {
        Object.entries(saved.counts).forEach(([speakerId, row]) => {
            if (!speakerIds.has(speakerId) || !row || typeof row !== 'object') return;
            Object.entries(row).forEach(([wordId, value]) => {
                if (!wordIds.has(wordId)) return;
                const n = Math.max(0, Math.floor(Number(value) || 0));
                if (n > 0) addCount(meeting, speakerId, wordId, n);
            });
        });
    }

    if (Array.isArray(saved.taps)) {
        meeting.taps = saved.taps
            .filter((tap) => tap && speakerIds.has(tap.speakerId) && wordIds.has(tap.wordId))
            .map((tap) => ({ speakerId: tap.speakerId, wordId: tap.wordId }));
    }

    meeting.currentSpeakerId = speakerIds.has(saved.currentSpeakerId)
        ? saved.currentSpeakerId
        : (meeting.speakers[0] ? meeting.speakers[0].id : null);

    meeting.startedAt = Number(saved.startedAt) || Date.now();
    return meeting;
}

// What the meeting holds, stated on the page itself. A screen only exists in
// the DOM once it has been shown, so anything that reads the page to learn
// about the meeting — the walkthrough's gates — would otherwise get the answer
// for the screen that happens to be drawn rather than for the meeting.
function markMeeting() {
    document.body.dataset.speakers = String(state.speakers.length);
    document.body.dataset.taps = String(state.taps.length);
}

function saveMeeting() {
    markMeeting();
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
        // Storage full or unavailable: the meeting still works for this visit
    }
}

/* ------------------------------------------------------------------ counts */

function addCount(meeting, speakerId, wordId, delta) {
    const row = meeting.counts[speakerId] || (meeting.counts[speakerId] = {});
    const next = Math.max(0, Math.floor((row[wordId] || 0) + delta));
    if (next === 0) delete row[wordId];
    else row[wordId] = next;
}

function countOf(speakerId, wordId) {
    const row = state.counts[speakerId];
    return (row && row[wordId]) || 0;
}

function speakerTotal(speakerId) {
    const row = state.counts[speakerId];
    if (!row) return 0;
    return Object.values(row).reduce((sum, n) => sum + n, 0);
}

function wordTotal(wordId) {
    return state.speakers.reduce((sum, speaker) => sum + countOf(speaker.id, wordId), 0);
}

function grandTotal() {
    return state.speakers.reduce((sum, speaker) => sum + speakerTotal(speaker.id), 0);
}

function findWord(wordId) {
    return state.words.find((word) => word.id === wordId) || null;
}

function findSpeaker(speakerId) {
    return state.speakers.find((speaker) => speaker.id === speakerId) || null;
}

// A word belongs to one language and reads there exactly as it was typed
function wordLabel(word) {
    return word ? word.text : '';
}

// The words of the language on screen, in their own order: the list behind the
// setup rows and the counting grid alike
function currentWords() {
    const lang = uiLang();
    return state.words.filter((word) => word.lang === lang);
}

// Those, plus any word that was counted in the other language. Switching
// language mid-meeting must never make a number already recorded disappear.
function reportWords() {
    const lang = uiLang();
    return state.words.filter((word) => word.lang === lang || wordTotal(word.id) > 0);
}

function newId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/* ------------------------------------------------------------- the counting */

// Every tap is recorded in order, so Undo can always remove exactly the last
// one — including the tap made just before moving to the next speaker.
function tapWord(wordId) {
    const speakerId = state.currentSpeakerId;
    if (!speakerId || !findWord(wordId)) return;

    addCount(state, speakerId, wordId, 1);
    state.taps.push({ speakerId, wordId });
    saveMeeting();
    updateCounts();
}

function undoLastTap() {
    const tap = state.taps.pop();
    if (!tap) return;
    addCount(state, tap.speakerId, tap.wordId, -1);
    // The tap may have belonged to an earlier speaker: go back to them, and
    // save that too, so a refresh lands where the screen already is
    const movedBack = tap.speakerId !== state.currentSpeakerId;
    if (movedBack) state.currentSpeakerId = tap.speakerId;
    saveMeeting();
    if (movedBack) renderCount();
    else updateCounts();
}

// A circle for each speaker above the chevrons. At a meeting you go to
// whoever has just stood up, which stepping one place at a time does not do.
// They wrap onto another line rather than scrolling sideways, so a speaker is
// never hidden past an edge the eye has no reason to look at.
function renderSpeakerDots() {
    elements.speakerDots.replaceChildren();
    state.speakers.forEach((speaker) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'speaker-dot';
        const current = speaker.id === state.currentSpeakerId;
        dot.classList.toggle('is-current', current);
        dot.setAttribute('aria-current', current ? 'true' : 'false');
        // The initials are a glance, not a name. The whole name is on the
        // button itself, which is what a screen reader reads and what tells
        // two speakers apart when their initials are the same.
        dot.title = speaker.name;
        dot.setAttribute('aria-label', speaker.name);

        const mark = document.createElement('span');
        mark.textContent = initialsOf(speaker.name);
        dot.appendChild(mark);

        // The badge is built empty and filled by `updateCounts`, which is the
        // one place a tap is allowed to touch: a tap must not rebuild these
        // buttons out from under the thumb that is pressing them.
        const badge = document.createElement('b');
        badge.className = 'speaker-dot-count';
        badge.hidden = true;
        dot.dataset.speakerId = speaker.id;
        dot.appendChild(badge);

        dot.addEventListener('click', () => openSpeaker(speaker.id));
        elements.speakerDots.appendChild(dot);
    });
}

// The first letter of each of the first two words: enough to tell a room of
// speakers apart, short enough to stay legible in a circle. Spread rather
// than [0], so a letter made of two code units is not cut in half.
function initialsOf(name) {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => [...part][0])
        .join('')
        .toUpperCase();
}

function stepSpeaker(delta) {
    if (!state.speakers.length) return;
    const index = state.speakers.findIndex((speaker) => speaker.id === state.currentSpeakerId);
    const from = index === -1 ? 0 : index;
    const next = Math.min(state.speakers.length - 1, Math.max(0, from + delta));
    if (state.speakers[next].id === state.currentSpeakerId) return;
    state.currentSpeakerId = state.speakers[next].id;
    saveMeeting();
    renderCount();
}

/* ------------------------------------------------------------------- views */

function showView(name) {
    currentView = name;
    ['setup', 'count', 'report'].forEach((view) => {
        elements[`view-${view}`].hidden = view !== name;
    });
    elements.views.querySelectorAll('.view-tab').forEach((tab) => {
        tab.classList.toggle('is-active', tab.dataset.view === name);
        tab.setAttribute('aria-current', tab.dataset.view === name ? 'page' : 'false');
    });
    if (name === 'count') renderCount();
    if (name === 'setup') renderSetup();
    if (name === 'report') renderReport();
}

/* ----------------------------------------------------------- count rendering */

function renderCount() {
    const hasSpeakers = state.speakers.length > 0;
    elements.countEmpty.hidden = hasSpeakers;
    elements.countLive.hidden = !hasSpeakers;
    if (!hasSpeakers) return;

    if (!findSpeaker(state.currentSpeakerId)) state.currentSpeakerId = state.speakers[0].id;

    const index = state.speakers.findIndex((speaker) => speaker.id === state.currentSpeakerId);
    const speaker = state.speakers[index];
    elements.speakerName.textContent = speaker.name;
    elements.speakerPosition.textContent = t('count.position', { n: index + 1, total: state.speakers.length });
    renderSpeakerDots();
    elements.prevSpeaker.disabled = index === 0;
    elements.nextSpeaker.disabled = index === state.speakers.length - 1;
    // The chevrons are mirrored characters: the browser flips them itself in
    // Arabic, where the previous speaker sits on the right. Swapping them
    // here as well would flip them back.

    const words = currentWords();
    elements.wordGrid.replaceChildren();
    if (!words.length) {
        const empty = document.createElement('p');
        empty.className = 'empty-message';
        empty.textContent = t('count.noWords');
        elements.wordGrid.appendChild(empty);
    }
    words.forEach((word) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'word-tile';
        button.dataset.wordId = word.id;

        const label = document.createElement('span');
        label.className = 'word-tile-label';
        label.textContent = wordLabel(word);

        const count = document.createElement('b');
        count.className = 'word-tile-count';
        count.textContent = String(countOf(speaker.id, word.id));

        button.append(count, label);
        elements.wordGrid.appendChild(button);
    });

    updateCounts();
}

// Called on every tap: the numbers change, the buttons do not get rebuilt,
// so a press never loses its target under the thumb.
function updateCounts() {
    const speakerId = state.currentSpeakerId;
    elements.wordGrid.querySelectorAll('.word-tile').forEach((tile) => {
        const n = countOf(speakerId, tile.dataset.wordId);
        tile.querySelector('.word-tile-count').textContent = String(n);
        tile.classList.toggle('has-count', n > 0);
    });
    elements.speakerTotal.textContent = String(speakerTotal(speakerId));

    // Every speaker's running total, not just this one's: the point of the
    // circles is to see who is climbing while you are still counting
    elements.speakerDots.querySelectorAll('.speaker-dot').forEach((dot) => {
        const total = speakerTotal(dot.dataset.speakerId);
        const badge = dot.querySelector('.speaker-dot-count');
        badge.textContent = String(total);
        badge.hidden = total === 0;
    });

    const last = state.taps[state.taps.length - 1];
    elements.undoBtn.disabled = !last;
    if (!last) {
        elements.undoWhat.textContent = t('count.undoNothing');
        return;
    }
    const word = wordLabel(findWord(last.wordId));
    const speaker = findSpeaker(last.speakerId);
    elements.undoWhat.textContent = last.speakerId === speakerId
        ? word
        : `${word} — ${speaker ? speaker.name : ''}`;
}

/* ----------------------------------------------------------- setup rendering */

function listRow(label, handle, controls, open) {
    const item = document.createElement('li');
    item.className = 'row-item';
    const text = document.createElement('span');
    text.className = 'row-label';
    text.textContent = label;
    // A row that opens something wraps its text in a button that fills the
    // whole width, so the target is the row rather than the letters, and the
    // keyboard and assistive tech reach it as the control it is.
    let body = text;
    if (open) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'row-open';
        const chevron = document.createElement('span');
        chevron.className = 'row-chevron';
        // A mirrored character: Arabic turns it the other way by itself, so
        // it must not be swapped here as well
        chevron.textContent = '›';
        chevron.setAttribute('aria-hidden', 'true');
        button.append(text, chevron);
        button.title = open.title;
        button.setAttribute('aria-label', open.title);
        button.addEventListener('click', open.run);
        body = button;
    }
    const actions = document.createElement('span');
    actions.className = 'row-actions';
    controls.forEach((control) => actions.appendChild(control));
    // The handle leads the row, so it sits at the side the language reads from
    item.append(handle, body, actions);
    return item;
}

function iconButton(glyph, titleKey, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn-row';
    button.textContent = glyph;
    button.title = t(titleKey);
    button.setAttribute('aria-label', t(titleKey));
    button.addEventListener('click', onClick);
    return button;
}

/* ------------------------------------------------------ reordering by drag */

const DRAG_SLOP = 4;        // px of travel before a press counts as a drag
const DRAG_EDGE = 64;       // px from the window edge where the page follows
const DRAG_SPEED = 10;      // px the page moves per frame at the edge

// A row's drag handle: the only part of the row that starts a drag, which is
// why a touch anywhere else still scrolls the page. It is a real button, so
// the keyboard can reorder too: the arrow keys move the row it belongs to.
// `moveBy(from, to)` does the actual move and reports whether it happened.
function dragHandle(listEl, index, moveBy, name) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'row-handle';
    button.textContent = '⠿';
    const label = t('setup.reorder', { name });
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('pointerdown', (event) => {
        startDrag(event, button, listEl, index, moveBy);
    });
    button.addEventListener('keydown', (event) => {
        const delta = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
        if (!delta) return;
        // Without this the page scrolls as well, and the row runs off the screen
        event.preventDefault();
        if (!moveBy(index, index + delta)) return;
        // The list was rebuilt, so the focus has to follow the row that moved
        const moved = listEl.children[index + delta];
        if (moved) moved.querySelector('.row-handle').focus();
    });
    return button;
}

// Dragging works on the drawn rows: the one being dragged follows the pointer,
// and rows swap places in the DOM as it passes them, so what is on screen is
// always the order being proposed. The meeting itself is only written when the
// pointer is released, so a cancelled drag leaves the order exactly as it was.
function startDrag(event, handle, listEl, from, moveBy) {
    const row = handle.closest('.row-item');
    if (!row || (event.pointerType === 'mouse' && event.button !== 0)) return;
    // Stops the text of the row being selected as the pointer travels
    event.preventDefault();

    let startY = event.clientY;     // the pointer position the row is drawn from
    let pointerY = event.clientY;
    let dragging = false;
    let frame = 0;

    function draw() {
        row.style.transform = `translateY(${pointerY - startY}px)`;
    }

    // Put the row where it now belongs among its siblings, judged by its middle
    function reorder() {
        const box = row.getBoundingClientRect();
        const middle = box.top + box.height / 2;
        let before = null;
        for (const other of listEl.children) {
            if (other === row) continue;
            const edge = other.getBoundingClientRect();
            if (middle < edge.top + edge.height / 2) {
                before = other;
                break;
            }
        }
        if (before === row.nextElementSibling) return;
        listEl.insertBefore(row, before);
        // The row just jumped to a new place in the layout. Move the baseline
        // by the same amount, so it stays exactly under the pointer.
        startY += row.getBoundingClientRect().top - box.top;
    }

    function update() {
        draw();
        reorder();
        draw();
    }

    // Near the top or bottom of the window the page follows the drag, so a row
    // can be taken past the edge of a list that is taller than the screen
    function follow() {
        if (!dragging) return;
        const push = pointerY < DRAG_EDGE ? -DRAG_SPEED
            : pointerY > window.innerHeight - DRAG_EDGE ? DRAG_SPEED : 0;
        if (push) {
            const was = window.scrollY;
            window.scrollBy(0, push);
            startY -= window.scrollY - was;
            update();
        }
        frame = requestAnimationFrame(follow);
    }

    function onMove(move) {
        pointerY = move.clientY;
        if (!dragging) {
            if (Math.abs(pointerY - startY) < DRAG_SLOP) return;
            dragging = true;
            row.classList.add('row-dragging');
            listEl.classList.add('row-list-dragging');
            frame = requestAnimationFrame(follow);
        }
        update();
    }

    function finish(keep) {
        listEl.removeEventListener('pointermove', onMove);
        listEl.removeEventListener('pointerup', onUp);
        listEl.removeEventListener('pointercancel', onCancel);
        cancelAnimationFrame(frame);
        row.style.transform = '';
        row.classList.remove('row-dragging');
        listEl.classList.remove('row-list-dragging');
        // A press that never travelled is not a drag, and the handle does
        // nothing else: opening a speaker belongs to the rest of the row.
        if (!dragging) return;
        const to = Array.prototype.indexOf.call(listEl.children, row);
        if (keep && to !== from) moveBy(from, to);
        else renderSetup();             // redraw from the meeting, order unchanged
    }

    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    // The pointer is captured by the LIST, not by the handle, and this is not a
    // detail to tidy away. Moving a row with insertBefore takes it out of the
    // document and puts it back, and a capture is released the moment the
    // capturing element leaves the document. Captured on the handle, the drag
    // therefore died at the first reorder: the rest of the gesture went to
    // whatever was under the pointer and the drop was never seen. The list
    // itself never moves, so capturing there holds for the whole gesture.
    listEl.setPointerCapture(event.pointerId);
    listEl.addEventListener('pointermove', onMove);
    listEl.addEventListener('pointerup', onUp);
    listEl.addEventListener('pointercancel', onCancel);
}

function renderSetup() {
    elements.speakerCount.textContent = t('setup.countSpeakers', { n: state.speakers.length });
    elements.speakerList.replaceChildren();
    if (!state.speakers.length) {
        const empty = document.createElement('li');
        empty.className = 'empty-message';
        empty.textContent = t('setup.noSpeakers');
        elements.speakerList.appendChild(empty);
    }
    state.speakers.forEach((speaker, index) => {
        const row = listRow(
            speaker.name,
            dragHandle(elements.speakerList, index, moveSpeaker, speaker.name),
            [
                iconButton('✎', 'setup.rename', () => renameSpeaker(speaker.id)),
                iconButton('✕', 'setup.remove', () => removeSpeaker(speaker.id)),
            ],
            {
                title: t('setup.openSpeaker', { name: speaker.name }),
                run: () => openSpeaker(speaker.id),
            },
        );
        const total = speakerTotal(speaker.id);
        if (total) {
            const chip = document.createElement('span');
            chip.className = 'row-chip';
            chip.textContent = String(total);
            row.querySelector('.row-label').after(chip);
        }
        elements.speakerList.appendChild(row);
    });

    const words = currentWords();
    elements.wordCount.textContent = t('setup.countWords', { n: words.length });
    elements.wordList.replaceChildren();
    if (!words.length) {
        const empty = document.createElement('li');
        empty.className = 'empty-message';
        empty.textContent = t('setup.noWords');
        elements.wordList.appendChild(empty);
    }
    words.forEach((word, index) => {
        const row = listRow(
            wordLabel(word),
            dragHandle(elements.wordList, index, moveWord, wordLabel(word)),
            [
                iconButton('✎', 'setup.rename', () => renameWord(word.id)),
                iconButton('✕', 'setup.remove', () => removeWord(word.id)),
            ],
        );
        const total = wordTotal(word.id);
        if (total) {
            const chip = document.createElement('span');
            chip.className = 'row-chip';
            chip.textContent = String(total);
            row.querySelector('.row-label').after(chip);
        }
        elements.wordList.appendChild(row);
    });
}

// Reordering never touches the counts: they are kept against each record's id,
// so a word keeps its number wherever in the list it ends up.
function commitMove(list, from, to) {
    if (to < 0 || to >= list.length || to === from) return false;
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    saveMeeting();
    renderSetup();
    return true;
}

// The one way a speaker becomes the one being counted: the setup list and the
// circles above the chevrons both come here, so neither can drift from the
// other. Already on the counting screen, `showView` simply redraws it.
function openSpeaker(speakerId) {
    if (!findSpeaker(speakerId)) return;
    state.currentSpeakerId = speakerId;
    saveMeeting();
    showView('count');
}

function moveSpeaker(from, to) {
    return commitMove(state.speakers, from, to);
}

// The rows being dragged are one language's words, but they live scattered
// through a list that holds both. So the move is made on what is on screen and
// written back into the places those words already occupied: the other
// language keeps its own order, untouched.
function moveWord(from, to) {
    const visible = currentWords();
    if (to < 0 || to >= visible.length || to === from) return false;
    const slots = [];
    const lang = uiLang();
    state.words.forEach((word, index) => { if (word.lang === lang) slots.push(index); });
    const moved = visible.slice();
    const [item] = moved.splice(from, 1);
    moved.splice(to, 0, item);
    slots.forEach((slot, index) => { state.words[slot] = moved[index]; });
    saveMeeting();
    renderSetup();
    return true;
}

function addSpeaker() {
    const name = elements.speakerInput.value.trim();
    // Pressing Add on an empty field used to do nothing at all, which reads as
    // a broken button rather than as a question that was never answered.
    if (!name) {
        showNote(elements.speakerInput, t('setup.emptyName'));
        return;
    }
    state.speakers.push({ id: newId('s'), name });
    if (!state.currentSpeakerId) state.currentSpeakerId = state.speakers[0].id;
    elements.speakerInput.value = '';
    saveMeeting();
    renderSetup();
}

function addWord() {
    const text = elements.wordInput.value.trim();
    if (!text) {
        showNote(elements.wordInput, t('setup.emptyWord'));
        return;
    }
    if (wordExists(text, uiLang())) {
        showNote(elements.wordInput, t('setup.duplicate'));
        return;
    }
    state.words.push({ id: newId('w'), lang: uiLang(), text });
    elements.wordInput.value = '';
    saveMeeting();
    renderSetup();
}

// A short message under the field it belongs to, replaced rather than stacked
function showNote(field, message) {
    const row = field.closest('.add-row') || field.parentElement;
    let note = row.nextElementSibling;
    if (!note || !note.classList.contains('field-note')) {
        note = document.createElement('p');
        note.className = 'field-note';
        note.setAttribute('role', 'status');
        row.after(note);
    }
    note.textContent = message;
    clearTimeout(note.dataset.timer);
    note.dataset.timer = String(setTimeout(() => note.remove(), 2500));
}

// Within one language only: the Arabic «و» and the English "And" are two
// different buttons, not the same word twice.
function wordExists(text, lang, exceptId) {
    const key = text.toLowerCase();
    return state.words.some((word) => word.lang === lang && word.id !== exceptId
        && word.text.toLowerCase() === key);
}

// Renaming keeps the record and only changes what it is called, so every
// number counted against it stays exactly where it was. That is the whole
// point: getting a name wrong in the first minute should not cost a meeting.
async function renameSpeaker(speakerId) {
    const speaker = findSpeaker(speakerId);
    if (!speaker) return;
    const name = await askText({
        title: t('edit.speakerTitle'),
        value: speaker.name,
        maxlength: 40,
        // Two speakers may share a name -- a room sometimes holds two Omars --
        // so the only answer refused here is no answer at all.
        check: (value) => (value ? '' : t('setup.emptyName')),
    });
    if (name === null || name === speaker.name) return;
    speaker.name = name;
    saveMeeting();
    renderSetup();
    renderCount();
    renderReport();
}

async function renameWord(wordId) {
    const word = findWord(wordId);
    if (!word) return;
    const text = await askText({
        title: t('edit.wordTitle'),
        value: word.text,
        maxlength: 24,
        check: (value) => {
            if (!value) return t('setup.emptyWord');
            if (wordExists(value, word.lang, word.id)) return t('setup.duplicate');
            return '';
        },
    });
    if (text === null || text === word.text) return;
    word.text = text;
    saveMeeting();
    renderSetup();
    renderCount();
    renderReport();
}

async function removeSpeaker(speakerId) {
    const speaker = findSpeaker(speakerId);
    if (!speaker) return;
    const total = speakerTotal(speakerId);
    const ok = await askConfirm({
        title: t('confirm.removeSpeakerTitle', { name: speaker.name }),
        text: t('confirm.removeSpeakerText', { n: total }),
    });
    if (!ok) return;

    state.speakers = state.speakers.filter((item) => item.id !== speakerId);
    delete state.counts[speakerId];
    state.taps = state.taps.filter((tap) => tap.speakerId !== speakerId);
    if (state.currentSpeakerId === speakerId) {
        state.currentSpeakerId = state.speakers.length ? state.speakers[0].id : null;
    }
    saveMeeting();
    renderSetup();
}

async function removeWord(wordId) {
    const word = findWord(wordId);
    if (!word) return;
    const total = wordTotal(wordId);
    const speakers = state.speakers.filter((speaker) => countOf(speaker.id, wordId) > 0).length;
    const ok = await askConfirm({
        title: t('confirm.removeWordTitle', { name: wordLabel(word) }),
        text: t('confirm.removeWordText', { n: total, speakers }),
    });
    if (!ok) return;

    state.words = state.words.filter((item) => item.id !== wordId);
    Object.values(state.counts).forEach((row) => { delete row[wordId]; });
    state.taps = state.taps.filter((tap) => tap.wordId !== wordId);
    saveMeeting();
    renderSetup();
}

async function newMeeting() {
    const total = grandTotal();

    // Nothing counted means nothing is filed, and a meeting that is not filed
    // is a meeting that is gone. That is worth saying on its own, before the
    // question that does the clearing — which otherwise reads as safe,
    // because every other time it is.
    if (!total) {
        const go = await askConfirm({
            title: t('confirm.emptyTitle'),
            text: t('confirm.emptyText'),
            okLabel: t('confirm.emptyOk'),
        });
        if (!go) return;
    }

    const ok = await askConfirm({
        title: t('confirm.newMeetingTitle'),
        text: total ? t('confirm.newMeetingText', { n: total }) : t('confirm.clearText'),
        okLabel: total ? t('confirm.newMeetingOk') : t('confirm.clearOk'),
    });
    if (!ok) return;

    if (total > 0) {
        past.unshift(archiveMeeting());
        saveHistory();
    }

    // Everything the meeting was, except the buttons. The speakers are this
    // week's and the words are the club's: next week brings other people and
    // the same habits, so keeping the names would only mean deleting them.
    state.speakers = [];
    state.counts = {};
    state.taps = [];
    state.startedAt = Date.now();
    state.currentSpeakerId = null;
    saveMeeting();
    renderSetup();
    renderHistory();
}

/* ---------------------------------------------------------- report rendering */

function renderReport() {
    elements.reportTotal.textContent = t('report.total', { n: grandTotal() });
    renderWordRows();
    renderSpeakerRows();
    updateOpenControls();
}

// Both halves of the report are read the same way at the meeting: a title, a
// number, and the lines behind it when you want them. So they are built by one
// function, and the only difference is which way round the counts are read.
function reportRow(title, total, lines, emptyText) {
    const row = document.createElement('details');
    row.className = 'report-row';
    // `toggle` does not bubble, so each row tells the buttons itself
    row.addEventListener('toggle', updateOpenControls);

    const head = document.createElement('summary');
    const name = document.createElement('span');
    name.className = 'report-title';
    name.textContent = title;
    const count = document.createElement('b');
    count.className = 'report-count';
    count.textContent = String(total);
    head.append(name, count);
    row.appendChild(head);

    if (!lines.length) {
        const none = document.createElement('p');
        none.className = 'report-none';
        none.textContent = emptyText;
        row.appendChild(none);
        return row;
    }

    row.appendChild(linesList(lines));
    return row;
}

// The lines behind a number, wherever they are read: the live report and a
// filed meeting show the same thing, so they are built in one place.
function linesList(lines) {
    const list = document.createElement('ul');
    list.className = 'report-lines';
    lines.forEach(({ label, n }) => {
        const item = document.createElement('li');
        const who = document.createElement('span');
        who.textContent = label;
        const value = document.createElement('b');
        value.textContent = String(n);
        item.append(who, value);
        list.appendChild(item);
    });
    return list;
}

function emptyReport(listEl) {
    const empty = document.createElement('p');
    empty.className = 'empty-message';
    empty.textContent = t('report.empty');
    listEl.replaceChildren(empty);
}

function renderWordRows() {
    const words = reportWords();
    elements.reportList.replaceChildren();
    if (!words.length || !state.speakers.length) {
        emptyReport(elements.reportList);
        return;
    }
    words.forEach((word) => {
        const lines = state.speakers
            .map((speaker) => ({ label: speaker.name, n: countOf(speaker.id, word.id) }))
            .filter((line) => line.n > 0);
        elements.reportList.appendChild(
            reportRow(wordLabel(word), wordTotal(word.id), lines, t('report.noneForWord')),
        );
    });
}

function renderSpeakerRows() {
    elements.reportPeople.replaceChildren();
    if (!reportWords().length || !state.speakers.length) {
        emptyReport(elements.reportPeople);
        return;
    }
    state.speakers.forEach((speaker) => {
        const lines = state.words
            .map((word) => ({ label: wordLabel(word), n: countOf(speaker.id, word.id) }))
            .filter((line) => line.n > 0);
        elements.reportPeople.appendChild(
            reportRow(speaker.name, speakerTotal(speaker.id), lines, t('report.speakerEmpty')),
        );
    });
}

// Opening nine rows one at a time to read a report out loud is nobody's idea
// of a good time, so each half can be opened or closed in one press.
function setAllOpen(listEl, open) {
    listEl.querySelectorAll('details').forEach((row) => { row.open = open; });
    updateOpenControls();
}

// A button that would change nothing is disabled rather than silently idle
function updateOpenControls() {
    [
        [elements.reportList, elements.wordsOpen, elements.wordsClose],
        [elements.reportPeople, elements.peopleOpen, elements.peopleClose],
        [elements.historyList, elements.historyOpen, elements.historyClose],
    ].forEach(([listEl, openBtn, closeBtn]) => {
        const rows = [...listEl.querySelectorAll('details')];
        openBtn.disabled = !rows.length || rows.every((row) => row.open);
        closeBtn.disabled = !rows.length || rows.every((row) => !row.open);
    });
}

/* ----------------------------------------------------------- past meetings */

// Read once, at startup. Anything unreadable gives an empty archive rather
// than an exception: these are last month's numbers, and losing them must
// never be able to stop the meeting that is about to start.
function readHistory() {
    let raw = null;
    try {
        raw = localStorage.getItem(HISTORY_KEY);
    } catch (error) {
        return [];
    }
    if (!raw) return [];

    let saved;
    try {
        saved = JSON.parse(raw);
    } catch (error) {
        return [];
    }
    if (!Array.isArray(saved)) return [];

    return saved
        .filter((meeting) => meeting && typeof meeting === 'object')
        .map((meeting) => ({
            id: typeof meeting.id === 'string' ? meeting.id : '',
            at: Number(meeting.at) || 0,
            speakers: readArchivedSpeakers(meeting.speakers),
            words: readArchivedWords(meeting.words),
        }))
        .filter((meeting) => meeting.id && meeting.speakers.length);
}

function readArchivedSpeakers(lines) {
    if (!Array.isArray(lines)) return [];
    return lines
        .filter((line) => line && typeof line.name === 'string' && Number(line.n) >= 0)
        .map((line) => ({ name: line.name, n: Math.max(0, Math.floor(Number(line.n))) }));
}

// A word keeps both of its labels, so a meeting filed in Arabic still reads
// in English when the language is switched afterwards
function readArchivedWords(lines) {
    if (!Array.isArray(lines)) return [];
    return lines
        .filter((line) => line && Number(line.n) > 0
            && (typeof line.text === 'string' || typeof line.en === 'string'))
        .map((line) => {
            const n = Math.floor(Number(line.n));
            if (typeof line.text === 'string') return { text: line.text, n };
            return { en: line.en, ar: typeof line.ar === 'string' ? line.ar : line.en, n };
        });
}

// A word is filed under the label it was counted with. Meetings filed before
// the lists were split carry both labels instead, and those go on following
// the language, exactly as they did on the day.
function archivedLabel(line) {
    if (typeof line.text === 'string') return line.text;
    return line[uiLang()] || line.en;
}

function saveHistory() {
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(past));
    } catch (error) {
        // Storage full or unavailable: the meeting still works for this visit
    }
}

// What is kept of a finished meeting: its names as they read on the day, and
// its numbers. Not the ids. The speakers and the word buttons stay behind for
// the next meeting, so one renamed or removed next week would otherwise
// rewrite what last week's report says.
function archiveMeeting() {
    return {
        id: String(state.startedAt),
        at: state.startedAt,
        // Everyone who was on the list, zero included: a speaker with nothing
        // counted is the best result there is, and the report says so too.
        // A word nobody said is the opposite — nothing to record.
        speakers: state.speakers.map((speaker) => ({ name: speaker.name, n: speakerTotal(speaker.id) })),
        words: state.words
            .map((word) => ({ text: word.text, n: wordTotal(word.id) }))
            .filter((line) => line.n > 0),
    };
}

function meetingTotal(meeting) {
    return meeting.speakers.reduce((sum, line) => sum + line.n, 0);
}

// The date reads in the app's language but with the same digits as the counts
// beside it: `nu-latn` keeps Arabic on the numerals the rest of the page uses.
function meetingDate(at) {
    if (!at) return '';
    const date = new Date(at);
    const arabic = window.I18N && window.I18N.lang === 'ar';
    try {
        return date.toLocaleString(arabic ? 'ar-EG-u-nu-latn' : 'en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch (error) {
        return date.toLocaleString();
    }
}

// Rebuilt only when the archive itself changes or the language does, never
// from `renderSetup`: a row the user has opened must survive adding a speaker.
function renderHistory() {
    elements.historyList.replaceChildren();
    if (!past.length) {
        const empty = document.createElement('p');
        empty.className = 'empty-message';
        empty.textContent = t('history.empty');
        elements.historyList.appendChild(empty);
        updateOpenControls();
        return;
    }
    past.forEach((meeting) => elements.historyList.appendChild(historyRow(meeting)));
    updateOpenControls();
}

// A filed meeting reads like a report row, because that is what it is: the
// same numbers, read the same two ways, a week later.
function historyRow(meeting) {
    const row = document.createElement('details');
    row.className = 'report-row history-row';
    row.addEventListener('toggle', updateOpenControls);

    const head = document.createElement('summary');
    const name = document.createElement('span');
    name.className = 'report-title';
    const when = document.createElement('span');
    when.textContent = meetingDate(meeting.at);
    const who = document.createElement('small');
    who.className = 'history-when';
    who.textContent = t('setup.countSpeakers', { n: meeting.speakers.length });
    name.append(when, who);

    const count = document.createElement('b');
    count.className = 'report-count';
    count.textContent = String(meetingTotal(meeting));

    const remove = iconButton('✕', 'history.remove', (event) => {
        // The button sits inside the summary, so its press is also a press on
        // the summary: without this the row would open on the way to deleting
        event.preventDefault();
        event.stopPropagation();
        removeMeeting(meeting.id);
    });

    head.append(name, count, remove);
    row.appendChild(head);

    row.append(
        historyGroup(t('report.bySpeaker'), meeting.speakers.map((line) => ({ label: line.name, n: line.n }))),
        historyGroup(t('report.byWord'), meeting.words.map((line) => ({ label: archivedLabel(line), n: line.n }))),
    );
    return row;
}

// Both readings live in one row here, so each needs saying which it is; in
// the live report a whole section heading does that job.
function historyGroup(title, lines) {
    const group = document.createDocumentFragment();
    const heading = document.createElement('h3');
    heading.className = 'history-group';
    heading.textContent = title;
    group.append(heading, linesList(lines));
    return group;
}

async function removeMeeting(id) {
    const meeting = past.find((item) => item.id === id);
    if (!meeting) return;
    const ok = await askConfirm({
        title: t('confirm.removeMeetingTitle', { date: meetingDate(meeting.at) }),
        text: t('confirm.removeMeetingText', { n: meetingTotal(meeting) }),
    });
    if (!ok) return;
    past = past.filter((item) => item.id !== id);
    saveHistory();
    renderHistory();
}

/* ------------------------------------------------------------------ confirm */

let confirmResolve = null;

function askConfirm({ title, text, okLabel }) {
    elements.confirmTitle.textContent = title;
    elements.confirmText.textContent = text;
    elements.confirmOk.textContent = okLabel || t('confirm.remove');
    elements.confirm.showModal();
    return new Promise((resolve) => { confirmResolve = resolve; });
}

function settleConfirm(answer) {
    if (elements.confirm.open) elements.confirm.close();
    const resolve = confirmResolve;
    confirmResolve = null;
    if (resolve) resolve(answer);
}

/* ------------------------------------------------------------------ editing */

let promptResolve = null;
let promptCheck = null;

// The same question as askConfirm with a line to type in: it hands back the
// text, or null when the user backs out. `check` returns why a value cannot be
// used, and the dialog stays open on it -- an answer that is refused must not
// take the question away with it, or there is nothing left to correct.
function askText({ title, value, maxlength, check }) {
    elements.promptTitle.textContent = title;
    elements.promptInput.maxLength = maxlength;
    elements.promptInput.value = value;
    promptCheck = check || (() => '');
    showPromptError('');
    elements.prompt.showModal();
    elements.promptInput.select();
    return new Promise((resolve) => { promptResolve = resolve; });
}

function showPromptError(message) {
    elements.promptError.textContent = message;
    elements.promptError.hidden = !message;
}

function submitPrompt() {
    const value = elements.promptInput.value.trim();
    const problem = promptCheck ? promptCheck(value) : '';
    if (problem) {
        showPromptError(problem);
        elements.promptInput.focus();
        return;
    }
    settlePrompt(value);
}

function settlePrompt(answer) {
    if (elements.prompt.open) elements.prompt.close();
    const resolve = promptResolve;
    promptResolve = null;
    promptCheck = null;
    if (resolve) resolve(answer);
}

/* --------------------------------------------------------------- app set-up */

function cacheElements() {
    const ids = {
        views: 'views',
        'view-count': 'view-count',
        'view-setup': 'view-setup',
        'view-report': 'view-report',
        countEmpty: 'count-empty',
        countLive: 'count-live',
        speakerDots: 'speaker-dots',
        speakerName: 'speaker-name',
        speakerPosition: 'speaker-position',
        prevSpeaker: 'prev-speaker',
        nextSpeaker: 'next-speaker',
        wordGrid: 'word-grid',
        undoBtn: 'undo-btn',
        undoWhat: 'undo-what',
        speakerTotal: 'speaker-total',
        speakerInput: 'speaker-input',
        speakerList: 'speaker-list',
        speakerCount: 'speaker-count',
        wordInput: 'word-input',
        wordList: 'word-list',
        wordCount: 'word-count',
        reportList: 'report-list',
        reportTotal: 'report-total',
        reportPeople: 'report-people',
        wordsOpen: 'words-open',
        wordsClose: 'words-close',
        peopleOpen: 'people-open',
        peopleClose: 'people-close',
        historyList: 'history-list',
        historyOpen: 'history-open',
        historyClose: 'history-close',
        confirm: 'confirm',
        confirmTitle: 'confirm-title',
        confirmText: 'confirm-text',
        confirmOk: 'confirm-ok',
        prompt: 'prompt',
        promptTitle: 'prompt-title',
        promptInput: 'prompt-input',
        promptError: 'prompt-error',
        promptOk: 'prompt-ok',
        installBtn: 'install-btn',
        installHint: 'install-hint',
        helpBtn: 'help-btn',
        menu: 'menu',
    };
    Object.entries(ids).forEach(([key, id]) => { elements[key] = document.getElementById(id); });
}

/* -------------------------------------------------------------------- menu */

// The header's second slot: the install button when there is one to offer,
// and otherwise the walkthrough, which the menu lists either way
function showInstall(on) {
    elements.installBtn.hidden = !on;
    elements.helpBtn.hidden = on;
}

function setupMenu() {
    document.getElementById('menu-btn').addEventListener('click', () => elements.menu.showModal());
    document.getElementById('menu-close').addEventListener('click', () => elements.menu.close());
    // Clicking the dimmed page outside the drawer closes it, as a drawer does
    elements.menu.addEventListener('click', (event) => {
        if (event.target === elements.menu) elements.menu.close();
    });
    // Picking a destination closes the menu; language and appearance leave it
    // open, so their new value can be seen where it was chosen
    elements.menu.querySelectorAll('#timer-link, #menu-help').forEach((row) => {
        row.addEventListener('click', () => elements.menu.close());
    });
}

function setupEventListeners() {
    elements.views.addEventListener('click', (event) => {
        const tab = event.target.closest('.view-tab');
        if (tab) showView(tab.dataset.view);
    });

    // One listener for the whole grid: tiles are rebuilt, the grid is not
    elements.wordGrid.addEventListener('click', (event) => {
        const tile = event.target.closest('.word-tile');
        if (tile) tapWord(tile.dataset.wordId);
    });
    elements.undoBtn.addEventListener('click', undoLastTap);
    elements.prevSpeaker.addEventListener('click', () => stepSpeaker(-1));
    elements.nextSpeaker.addEventListener('click', () => stepSpeaker(1));

    // Enter is handled here, so the browser must not also act on it: its
    // default action runs against whatever holds the focus by then, and
    // adding the record can move the focus (the walkthrough does exactly that)
    elements.speakerInput.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        addSpeaker();
    });
    elements.wordInput.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        addWord();
    });
    document.getElementById('add-speaker').addEventListener('click', addSpeaker);
    document.getElementById('add-word').addEventListener('click', addWord);
    document.getElementById('reset-meeting').addEventListener('click', newMeeting);

    elements.wordsOpen.addEventListener('click', () => setAllOpen(elements.reportList, true));
    elements.wordsClose.addEventListener('click', () => setAllOpen(elements.reportList, false));
    elements.peopleOpen.addEventListener('click', () => setAllOpen(elements.reportPeople, true));
    elements.peopleClose.addEventListener('click', () => setAllOpen(elements.reportPeople, false));
    elements.historyOpen.addEventListener('click', () => setAllOpen(elements.historyList, true));
    elements.historyClose.addEventListener('click', () => setAllOpen(elements.historyList, false));

    elements.confirmOk.addEventListener('click', () => settleConfirm(true));
    document.getElementById('confirm-cancel').addEventListener('click', () => settleConfirm(false));
    // Escape closes the dialog: that is a No, not a silent hang. But a close
    // event is delivered in a later task than the close itself, so when one
    // answer leads straight to the next question this event arrives with that
    // next question already on screen — and would answer it No before it has
    // been read. A dialog that is open again is a dialog nobody dismissed.
    elements.confirm.addEventListener('close', () => {
        if (elements.confirm.open) return;
        settleConfirm(false);
    });

    elements.promptOk.addEventListener('click', submitPrompt);
    document.getElementById('prompt-cancel').addEventListener('click', () => settlePrompt(null));
    elements.promptInput.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        // The field is alone in the dialog, so Enter means "that is my answer"
        event.preventDefault();
        submitPrompt();
    });
    // Typing is the user answering the complaint: it goes as they do
    elements.promptInput.addEventListener('input', () => showPromptError(''));
    elements.prompt.addEventListener('close', () => {
        if (elements.prompt.open) return;
        settlePrompt(null);
    });

    if (window.I18N) {
        window.I18N.onChange(() => {
            // The words are a different list in each language, so this is not
            // only a change of labels: the grid and the setup list are rebuilt
            // from the other language's words. The counts stay where they are.
            renderCount();
            renderSetup();
            renderReport();
            renderHistory();
        });
    }
}

// Install as an app: the service worker keeps it working offline, and the
// Install button appears only where installing is possible
function setupInstall() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch((error) => {
            console.log('Offline support unavailable:', error);
        });
    }

    // Until a browser offers an install prompt there is nothing to install
    showInstall(false);

    const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (installed) return;

    // iOS has no install prompt to trigger; explain the Share-sheet route.
    // iPadOS reports itself as a Mac, so check for touch too.
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS) {
        showInstall(true);
        elements.installBtn.addEventListener('click', () => {
            elements.installHint.hidden = !elements.installHint.hidden;
        });
        return;
    }

    let installPrompt = null;
    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        installPrompt = event;
        showInstall(true);
    });
    elements.installBtn.addEventListener('click', async () => {
        if (!installPrompt) return;
        installPrompt.prompt();
        await installPrompt.userChoice;
        installPrompt = null;
        showInstall(false);
    });
    window.addEventListener('appinstalled', () => {
        showInstall(false);
    });
}

function init() {
    cacheElements();
    state = readMeeting();
    // Written straight back, because reading can migrate: a meeting saved
    // before the word lists were split is converted as it is read, and the
    // conversion must not have to happen again on the next visit.
    saveMeeting();
    past = readHistory();
    markMeeting();
    document.getElementById('timer-link').href = TIMER_URL;
    setupEventListeners();
    setupMenu();
    setupInstall();
    // Counting is the screen this app exists for, but with nobody to count
    // there is nothing to do on it: a new meeting starts in Setup.
    renderHistory();
    showView(state.speakers.length ? 'count' : 'setup');
}

document.addEventListener('DOMContentLoaded', init);
