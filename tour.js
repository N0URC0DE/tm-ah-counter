// Walkthrough. Runs by itself on a user's first visit (remembered in
// localStorage) and again whenever the header's ? button is pressed. Each
// step spotlights one part of the page and explains it in a card beside it.
//
// The tour never drives the app. A step whose subject lives on another
// screen spotlights that screen's tab and waits for the user to open it; the
// setup step waits for a real speaker, and the grid step for a real tap. So
// by the end the user has done the job once, on their own meeting, instead
// of watching it happen. That is also why the dialog is opened with show()
// and not showModal(): a modal makes the page behind it inert, and the page
// behind it is the whole point.
(function () {
    const SEEN_KEY = 'ahcounter_tour_seen';

    function t(key, vars) {
        return window.I18N ? window.I18N.t(key, vars) : key;
    }

    function viewOpen(name) {
        const view = document.getElementById(`view-${name}`);
        return Boolean(view) && !view.hidden;
    }

    // What the meeting holds, which `app.js` states on <body>. Asking the
    // drawn screen instead would answer "no speakers" for a full meeting
    // whenever the setup screen has not been opened yet.
    function meetingHas(key) {
        return Number(document.body.dataset[key] || 0) > 0;
    }

    function tabFor(name) {
        return `.view-tab[data-view="${name}"]`;
    }

    // Rebuilt on every start, so the tour speaks the current language.
    // A step with `done` is a task: the tour waits until the page says the
    // user has done it, shows `task` while waiting, and moves on by itself
    // the moment it is done. `focus` is what the keyboard should land on, so
    // the task can be finished without reaching for the mouse.
    function buildSteps() {
        return [
            {
                target: '.views',
                title: t('tour.views.title'),
                points: [
                    [t('nav.count'), t('tour.views.count')],
                    [t('nav.setup'), t('tour.views.setup')],
                    [t('nav.report'), t('tour.views.report')],
                ],
            },
            {
                target: tabFor('setup'),
                title: t('tour.openSetup.title'),
                text: t('tour.openSetup.text'),
                task: t('tour.task.openTab', { tab: t('nav.setup') }),
                done: () => viewOpen('setup'),
                focus: tabFor('setup'),
            },
            {
                target: '#setup-speakers',
                title: t('tour.setup.title'),
                text: t('tour.setup.text'),
                task: t('tour.task.addSpeaker'),
                done: () => meetingHas('speakers'),
                focus: '#speaker-input',
            },
            {
                target: '#setup-history',
                title: t('tour.history.title'),
                text: t('tour.history.text'),
            },
            {
                target: tabFor('count'),
                title: t('tour.openCount.title'),
                text: t('tour.openCount.text'),
                task: t('tour.task.openTab', { tab: t('nav.count') }),
                done: () => viewOpen('count'),
                focus: tabFor('count'),
            },
            {
                target: '.speaker-bar',
                title: t('tour.speaker.title'),
                text: t('tour.speaker.text'),
            },
            {
                target: '#word-grid',
                title: t('tour.grid.title'),
                text: t('tour.grid.text'),
                task: t('tour.task.tapWord'),
                done: () => meetingHas('taps'),
                focus: '#word-grid .word-tile',
            },
            {
                target: '#undo-btn',
                title: t('tour.undo.title'),
                text: t('tour.undo.text'),
            },
            {
                target: tabFor('report'),
                title: t('tour.openReport.title'),
                text: t('tour.openReport.text'),
                task: t('tour.task.openTab', { tab: t('nav.report') }),
                done: () => viewOpen('report'),
                focus: tabFor('report'),
            },
            {
                target: '#report-list',
                title: t('tour.report.title'),
                text: t('tour.report.text'),
            },
            {
                target: '.header-actions',
                title: t('tour.header.title'),
                points: [
                    ['🗣', t('tour.header.brief')],
                    // The second slot holds one or the other, never both
                    ['⬇', t('tour.header.install'), '#install-btn'],
                    ['?', t('tour.header.help'), '#help-btn'],
                    ['☰', t('tour.header.menu')],
                ],
            },
        ];
    }

    function elementFor(step) {
        const found = document.querySelector(step.target);
        return found && found.offsetParent !== null ? found : null;
    }

    const dialog = document.getElementById('tour');
    const spotlight = document.getElementById('tour-spotlight');
    const card = document.getElementById('tour-card');
    const stepLabel = document.getElementById('tour-step');
    const title = document.getElementById('tour-title');
    const text = document.getElementById('tour-text');
    const taskLine = document.getElementById('tour-task');
    const backBtn = document.getElementById('tour-back');
    const nextBtn = document.getElementById('tour-next');
    let index = 0;
    let steps = [];
    // True while the shown step is still waiting for its task, so the watcher
    // below knows that finishing it is a reason to move on
    let waiting = false;

    function hasSeen() {
        try {
            return localStorage.getItem(SEEN_KEY) === '1';
        } catch (error) {
            return true; // no storage: don't nag on every visit
        }
    }

    function markSeen() {
        try {
            localStorage.setItem(SEEN_KEY, '1');
        } catch (error) {
            // Storage unavailable: the tour may show again next visit
        }
    }

    // Spotlight the step's target and put the card below it, above it, or,
    // for a target taller than the space around it, over its lower part.
    function place() {
        const target = elementFor(steps[index]);
        // The user may have wandered off this step's screen: no ring, rather
        // than a ring around nothing. It comes back when they do.
        spotlight.hidden = !target;
        if (!target) return;
        const rect = target.getBoundingClientRect();
        const pad = 6;
        const gap = 12;
        const margin = 12;
        const viewWidth = document.documentElement.clientWidth;
        const viewHeight = window.innerHeight;

        spotlight.style.top = `${rect.top - pad}px`;
        spotlight.style.left = `${rect.left - pad}px`;
        spotlight.style.width = `${rect.width + pad * 2}px`;
        spotlight.style.height = `${rect.height + pad * 2}px`;

        const cardWidth = card.offsetWidth;
        const cardHeight = card.offsetHeight;
        let top;
        if (rect.bottom + pad + gap + cardHeight <= viewHeight - margin) {
            top = rect.bottom + pad + gap;
        } else if (rect.top - pad - gap - cardHeight >= margin) {
            top = rect.top - pad - gap - cardHeight;
        } else {
            top = viewHeight - cardHeight - margin;
        }
        const centred = rect.left + rect.width / 2 - cardWidth / 2;
        const left = Math.min(Math.max(margin, centred), viewWidth - cardWidth - margin);
        card.style.top = `${top}px`;
        card.style.left = `${left}px`;
    }

    function show(stepIndex) {
        index = stepIndex;
        const step = steps[index];
        const last = index === steps.length - 1;
        // A task already done — a returning user who has speakers, or who is
        // on that screen already — is not a task: it is just a step.
        waiting = Boolean(step.done) && !step.done();

        stepLabel.textContent = t('tour.of', { n: index + 1, total: steps.length });
        title.textContent = step.title;

        text.replaceChildren();
        if (step.text) {
            const paragraph = document.createElement('p');
            paragraph.textContent = step.text;
            text.appendChild(paragraph);
        }
        const points = (step.points || []).filter(([, , requires]) => {
            if (!requires) return true;
            const needed = document.querySelector(requires);
            return needed && needed.offsetParent !== null;
        });
        if (points.length) {
            const list = document.createElement('ul');
            list.className = 'tour-points';
            points.forEach(([label, meaning]) => {
                const item = document.createElement('li');
                const name = document.createElement('b');
                name.textContent = label;
                item.append(name, ` — ${meaning}`);
                list.appendChild(item);
            });
            text.appendChild(list);
        }

        taskLine.textContent = waiting ? step.task : '';
        taskLine.hidden = !waiting;
        backBtn.hidden = index === 0;
        nextBtn.disabled = waiting;
        nextBtn.textContent = last ? t('tour.done') : t('tour.next');

        const target = elementFor(step);
        if (target) target.scrollIntoView({ block: 'center', behavior: 'instant' });
        place();

        const handle = waiting && step.focus ? document.querySelector(step.focus) : null;
        if (handle && handle.offsetParent !== null) handle.focus();
        else if (!nextBtn.disabled) nextBtn.focus();
    }

    // The user works the real app while the tour is open, so the tour watches
    // the page instead of changing it: the spotlight follows whatever moved,
    // and a finished task carries the tour on by itself.
    const watcher = new MutationObserver(() => {
        if (!dialog.open) return;
        place();
        if (!waiting || !steps[index].done()) return;
        waiting = false;
        if (index < steps.length - 1) show(index + 1);
        else dialog.close();
    });

    function start() {
        if (dialog.open) return;
        // The tour works on the live page, so nothing modal may sit over it:
        // it is started from the menu, which is a modal dialog of its own
        const modal = document.querySelector('dialog[open]:modal');
        if (modal) modal.close();
        steps = buildSteps();
        dialog.show();
        watcher.observe(document.querySelector('.main-content'), {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['hidden', 'class'],
        });
        // The meeting is stated on <body>, outside the container above
        watcher.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-speakers', 'data-taps'],
        });
        show(0);
    }

    nextBtn.addEventListener('click', () => {
        if (index === steps.length - 1) dialog.close();
        else show(index + 1);
    });
    backBtn.addEventListener('click', () => show(index - 1));
    document.getElementById('tour-skip').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        watcher.disconnect();
        markSeen();
    });

    // A dialog opened with show() is not closed by Escape, so close it here —
    // unless a modal dialog is on top of the tour and Escape belongs to it
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !dialog.open) return;
        if (document.querySelector('dialog[open]:modal')) return;
        dialog.close();
    });

    window.addEventListener('resize', () => {
        if (dialog.open) place();
    });
    window.addEventListener('scroll', () => {
        if (dialog.open) place();
    }, { passive: true });

    // Both ways in: the header button and the menu row
    document.querySelectorAll('[data-action="tour"]').forEach((el) => {
        el.addEventListener('click', start);
    });

    // The language button is within reach while the tour runs, so follow it:
    // rebuild the steps and redraw the one being shown, in the new language
    if (window.I18N) {
        window.I18N.onChange(() => {
            if (!dialog.open) return;
            steps = buildSteps();
            show(index);
        });
    }

    if (!hasSeen()) {
        // Let the page settle first so the spotlight lands on the final layout
        window.addEventListener('load', () => setTimeout(start, 400));
    }
})();
