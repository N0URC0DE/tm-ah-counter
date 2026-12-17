// What the Ah-Counter tells the room when the role is introduced: what a
// filler word is, what gets counted, and today's actual buttons.
// Reads state and wordLabel from app.js, which loads first.
(function () {
    const dialog = document.getElementById('briefing');
    const stepLabel = document.getElementById('briefing-step');
    const title = document.getElementById('briefing-title');
    const body = document.getElementById('briefing-body');
    const backBtn = document.getElementById('briefing-back');
    const nextBtn = document.getElementById('briefing-next');

    let slides = [];
    let index = 0;

    function t(key, vars) {
        return window.I18N ? window.I18N.t(key, vars) : key;
    }

    function text(parent, tag, className, content) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        el.textContent = content;
        parent.appendChild(el);
        return el;
    }

    function points(parent, rows) {
        const list = document.createElement('ul');
        list.className = 'briefing-points';
        rows.forEach(([label, example]) => {
            const item = document.createElement('li');
            const name = document.createElement('b');
            name.textContent = label;
            item.append(name, example);
            list.appendChild(item);
        });
        parent.appendChild(list);
    }

    // The buttons actually set up for this meeting, so the room hears the
    // same words that will be counted -- which is this language's list, not
    // every word the app is holding.
    function wordsSlide() {
        return {
            title: t('brief.3.title'),
            render(into) {
                const chips = document.createElement('div');
                chips.className = 'briefing-words';
                currentWords().forEach((word) => {
                    const chip = document.createElement('span');
                    chip.textContent = wordLabel(word);
                    chips.appendChild(chip);
                });
                into.appendChild(chips);
                text(into, 'p', 'briefing-note', t('brief.3.note'));
            },
        };
    }

    function buildSlides() {
        return [
            {
                title: t('brief.1.title'),
                render(into) {
                    text(into, 'p', 'briefing-lead', t('brief.1.text'));
                },
            },
            {
                title: t('brief.2.title'),
                render(into) {
                    text(into, 'p', 'briefing-lead', t('brief.2.text'));
                    points(into, [
                        [t('brief.2.soundsLabel'), t('brief.2.sounds')],
                        [t('brief.2.crutchLabel'), t('brief.2.crutch')],
                        [t('brief.2.repeatLabel'), t('brief.2.repeat')],
                        [t('brief.2.restartLabel'), t('brief.2.restart')],
                    ]);
                },
            },
            wordsSlide(),
            {
                title: t('brief.4.title'),
                render(into) {
                    text(into, 'p', 'briefing-lead', t('brief.4.text'));
                },
            },
        ];
    }

    function show(stepIndex) {
        index = stepIndex;
        const slide = slides[index];
        const last = index === slides.length - 1;

        stepLabel.textContent = t('tour.of', { n: index + 1, total: slides.length });
        title.textContent = slide.title;
        body.replaceChildren();
        slide.render(body);

        backBtn.disabled = index === 0;
        nextBtn.textContent = last ? t('tour.done') : t('tour.next');
    }

    function start() {
        if (dialog.open) return;
        slides = buildSlides(); // the words and the language may have changed
        dialog.showModal();
        show(0);
    }

    function step(delta) {
        const target = index + delta;
        if (target < 0) return;
        if (target >= slides.length) dialog.close();
        else show(target);
    }

    // Switching language used to leave the open briefing in the old one. It
    // matters more now that the words are a different list per language, not
    // the same list relabelled: what is on screen would be the wrong words.
    if (window.I18N) {
        window.I18N.onChange(() => {
            if (!dialog.open) return;
            slides = buildSlides();
            show(index);
        });
    }

    nextBtn.addEventListener('click', () => step(1));
    backBtn.addEventListener('click', () => step(-1));
    document.getElementById('briefing-close').addEventListener('click', () => dialog.close());

    // Arrow keys and space, so a presentation clicker works
    dialog.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight' || event.key === ' ') {
            event.preventDefault();
            step(1);
        } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            step(-1);
        }
    });

    document.getElementById('brief-btn').addEventListener('click', start);
})();
