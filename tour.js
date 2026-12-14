// Walkthrough. Runs by itself on a user's first visit (remembered in
// localStorage) and again whenever the header's ? button is pressed. Each
// step spotlights one part of the page and explains it in a card beside it.
// Only the counting screen is on show while the tour runs, so the screens
// themselves are explained from the tabs rather than by opening each one.
(function () {
    const SEEN_KEY = 'ahcounter_tour_seen';

    function t(key, vars) {
        return window.I18N ? window.I18N.t(key, vars) : key;
    }

    // Rebuilt on every start, so the tour speaks the current language.
    // A step names its target and, after it, what to spotlight instead when
    // that part of the page is not on screen — on a first visit there are no
    // speakers yet, so the counting screen is empty and its own tab stands
    // in for it. That way every step is always shown.
    const SETUP_TAB = '.view-tab[data-view="setup"]';
    const COUNT_TAB = '.view-tab[data-view="count"]';
    const REPORT_TAB = '.view-tab[data-view="report"]';

    function buildSteps() {
        return [
            {
                target: ['.views'],
                title: t('tour.views.title'),
                points: [
                    [t('nav.count'), t('tour.views.count')],
                    [t('nav.setup'), t('tour.views.setup')],
                    [t('nav.report'), t('tour.views.report')],
                ],
            },
            {
                target: ['#setup-speakers', SETUP_TAB],
                title: t('tour.setup.title'),
                text: t('tour.setup.text'),
            },
            {
                target: ['.speaker-bar', COUNT_TAB],
                title: t('tour.speaker.title'),
                text: t('tour.speaker.text'),
            },
            {
                target: ['#word-grid', COUNT_TAB],
                title: t('tour.grid.title'),
                text: t('tour.grid.text'),
            },
            {
                target: ['#undo-btn', COUNT_TAB],
                title: t('tour.undo.title'),
                text: t('tour.undo.text'),
            },
            {
                target: ['#report-list', REPORT_TAB],
                title: t('tour.report.title'),
                text: t('tour.report.text'),
            },
            {
                target: ['.header-actions'],
                title: t('tour.header.title'),
                points: [
                    ['\u23f1', t('tour.header.timer')],
                    ['\ud83d\udde3', t('tour.header.brief')],
                    ['?', t('tour.header.help')],
                    ['\u0639 / EN', t('tour.header.lang')],
                    ['\u25d0', t('tour.header.theme')],
                    // Only some browsers offer an install prompt
                    ['\u2b07', t('tour.header.install'), '#install-btn'],
                ],
            },
        ];
    }

    function elementFor(step) {
        for (const selector of step.target) {
            const found = document.querySelector(selector);
            if (found && found.offsetParent !== null) return found;
        }
        return null;
    }

    const dialog = document.getElementById('tour');
    const spotlight = document.getElementById('tour-spotlight');
    const card = document.getElementById('tour-card');
    const stepLabel = document.getElementById('tour-step');
    const title = document.getElementById('tour-title');
    const text = document.getElementById('tour-text');
    const backBtn = document.getElementById('tour-back');
    const nextBtn = document.getElementById('tour-next');
    let index = 0;
    let steps = [];

    function visibleSteps() {
        return buildSteps().filter((step) => elementFor(step) !== null);
    }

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
        backBtn.hidden = index === 0;
        nextBtn.textContent = last ? t('tour.done') : t('tour.next');

        const target = elementFor(step);
        if (target) target.scrollIntoView({ block: 'center', behavior: 'instant' });
        place();
        nextBtn.focus();
    }

    function start() {
        if (dialog.open) return;
        steps = visibleSteps();
        if (!steps.length) return;
        dialog.showModal();
        show(0);
    }

    nextBtn.addEventListener('click', () => {
        if (index === steps.length - 1) dialog.close();
        else show(index + 1);
    });
    backBtn.addEventListener('click', () => show(index - 1));
    document.getElementById('tour-skip').addEventListener('click', () => dialog.close());
    // Escape closes the dialog too; either way the tour counts as seen
    dialog.addEventListener('close', markSeen);

    window.addEventListener('resize', () => {
        if (dialog.open) place();
    });
    window.addEventListener('scroll', () => {
        if (dialog.open) place();
    }, { passive: true });

    document.getElementById('help-btn').addEventListener('click', start);

    if (!hasSeen()) {
        // Let the page settle first so the spotlight lands on the final layout
        window.addEventListener('load', () => setTimeout(start, 400));
    }
})();
