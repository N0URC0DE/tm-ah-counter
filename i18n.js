// Language. Loaded in <head> before anything paints, so Arabic renders
// right-to-left from the first frame instead of flipping after load.
// English is the source language and the default; the choice is remembered,
// so the app reopens in the language last used.
(function () {
    const KEY = 'ahcounter_lang';
    const LANGS = ['en', 'ar'];
    const DIR = { en: 'ltr', ar: 'rtl' };
    // The button shows the language it switches to

    const STRINGS = {
        en: {
            // A proper name: the same in both languages
            'app.name': 'Toastmasters Ah-Counter',
            'lang.en': 'English',
            'lang.ar': 'العربية',
            'nav.count': 'Count',
            'nav.setup': 'Setup',
            'nav.report': 'Report',

            'install.hint': 'To install on iPhone or iPad: tap the Share button, then Add to Home Screen.',

            'header.brief': 'Brief the room on the role',
            'header.install': 'Install',
            'header.help': 'Walkthrough',
            'header.menu': 'Menu',

            'menu.title': 'Menu',
            'menu.close': 'Close',
            'menu.timer': 'Toastmasters Timer',
            'menu.help': 'Walkthrough',
            'menu.lang': 'Language',
            'menu.theme': 'Appearance',
            'menu.langTo': 'Switch to {name}',

            'count.empty': 'Add the speakers in Setup, then come back here.',
            'count.undo': 'Undo',
            'count.total': 'Total for this speaker',
            'count.position': 'Speaker {n} of {total}',
            'count.prev': 'Previous speaker',
            'count.next': 'Next speaker',
            'count.noWords': 'No buttons yet. Add filler words in Setup.',
            'count.undoNothing': 'nothing to undo',

            'setup.speakers': 'Speakers',
            'setup.speakerPlaceholder': 'Speaker name',
            'setup.wordPlaceholder': 'Another word to count',
            'setup.add': 'Add',
            'setup.words': 'Filler words',
            'setup.wordsNote': 'These are the buttons on the counting screen, in this order.',
            'setup.meeting': 'Meeting',
            'setup.newMeeting': 'New meeting',
            'setup.noSpeakers': 'No speakers yet.',
            'setup.noWords': 'No words yet.',
            'setup.countSpeakers': 'Speakers: {n}',
            'setup.countWords': 'Words: {n}',
            'setup.reorder': 'Reorder {name}: drag it, or use the arrow keys',
            'setup.openSpeaker': 'Count {name}: opens the counting screen on them',
            'setup.remove': 'Remove',
            'setup.rename': 'Rename',
            'setup.duplicate': 'That is already on the list.',
            'setup.rename': 'Edit',
            'setup.emptyName': 'Type a name first.',
            'setup.emptyWord': 'Type a word first.',
            'edit.speakerTitle': 'Edit the name',
            'edit.wordTitle': 'Edit the word',
            'edit.save': 'Save',

            'report.title': 'Report',
            'report.note': 'Tap a word to see who used it.',
            'report.empty': 'Nothing counted yet.',
            'report.total': 'Total: {n}',
            'report.noneForWord': 'Not used by anyone.',
            'report.byWord': 'By word',
            'report.bySpeaker': 'By speaker',
            'report.bySpeakerNote': 'Tap a speaker to see their words.',
            'report.expandAll': 'Expand all',
            'report.collapseAll': 'Collapse all',
            'report.speakerEmpty': 'Nothing counted for them.',

            'history.title': 'Past meetings',
            'history.note': 'Starting a new meeting files this one here first.',
            'history.empty': 'No past meetings yet.',
            'history.remove': 'Delete this meeting',

            'confirm.cancel': 'Cancel',
            'confirm.remove': 'Remove',
            'confirm.removeSpeakerTitle': 'Remove {name}?',
            'confirm.removeSpeakerText': 'Their counts for this meeting go with them: {n} in total.',
            'confirm.removeWordTitle': 'Remove {name}?',
            'confirm.removeWordText': 'Every count of this word goes with it: {n} in total, across {speakers} speakers.',
            'confirm.newMeetingTitle': 'Start a new meeting?',
            'confirm.newMeetingText': 'This meeting is filed in Past meetings first — {n} in total — and then everything of it is cleared: the speakers and their counts. Only the word buttons stay.',
            'confirm.newMeetingOk': 'File and clear',
            'confirm.emptyTitle': 'Nothing counted yet',
            'confirm.emptyText': 'This meeting has no counts, so it is not filed in Past meetings. Nothing of it will be kept.',
            'confirm.emptyOk': 'Continue',
            'confirm.clearText': 'Everything of this meeting is cleared: the speakers and their counts. Only the word buttons stay. This cannot be undone.',
            'confirm.clearOk': 'Clear it',
            'confirm.removeMeetingTitle': 'Delete the meeting of {date}?',
            'confirm.removeMeetingText': 'Its numbers go with it: {n} in total. Nothing else is affected.',

            'theme.light': 'Light',
            'theme.dark': 'Dark',
            'theme.change': 'Appearance: {name}. Switch to {other}',

            'tour.skip': 'Skip',
            'tour.back': 'Back',
            'tour.next': 'Next',
            'tour.done': 'Done',
            'tour.of': '{n} of {total}',

            // What the user has to do before a step lets go
            'tour.task.openTab': 'Tap {tab} to carry on',
            'tour.task.addSpeaker': 'Add one speaker to carry on',
            'tour.task.tapWord': 'Tap any word to carry on',

            'tour.openSetup.title': 'Setup first',
            'tour.openSetup.text': 'There is nobody to count yet. Setup is where you add the people speaking today \u2014 do it now, the walkthrough waits for you.',
            'tour.openCount.title': 'Now the counting',
            'tour.openCount.text': 'This is the screen you stay on for the whole meeting.',
            'tour.openReport.title': 'And at the end',
            'tour.openReport.text': 'When the meeting ends, the numbers are waiting here.',

            'tour.views.title': 'Three screens',
            'tour.views.count': 'tap while you listen',
            'tour.views.setup': 'the speakers and the words',
            'tour.views.report': 'the numbers, at the end',
            'tour.setup.title': 'Set up the meeting',
            'tour.setup.text': 'Add the speakers, and the words your club actually says. The order here is the order of the buttons. ✎ fixes a name you got wrong, without losing a single count. The words are this language\'s own: what you add in English stays in English.',
            'tour.history.title': 'Nothing is lost',
            'tour.history.text': 'New meeting files this one here before it clears, so last week is still here to read. Only the word buttons carry over; the speakers are this week\'s. Delete a meeting with ✕.',
            'tour.report.title': 'The report',
            'tour.report.text': 'By word here, by speaker below, every row closed. Tap one to open it, or open a whole half at once. Numbers only — how you say it is up to you.',
            'tour.speaker.title': 'Who is speaking',
            'tour.speaker.text': 'The circles above are your speakers, with their running totals. Tap one to go straight to that person; the arrows step one at a time. Nothing on this screen can lose your place.',
            'tour.grid.title': 'Tap, without looking',
            'tour.grid.text': 'One button per filler word, with its count for this speaker. The buttons are large on purpose: you are listening, not reading.',
            'tour.undo.title': 'The mis-tap button',
            'tour.undo.text': 'Undo removes the last tap you made, whichever word it was, even if you have moved on to the next speaker since.',
            'tour.header.title': 'The buttons up here',
            'tour.header.brief': 'explain the role to the room',
            'tour.header.help': 'replay this walkthrough',
            'tour.header.menu': 'the Timer, this walkthrough, the language and how the app looks',
            'tour.header.install': 'add the app to your phone and use it offline',

            'brief.1.title': 'The Ah-Counter',
            'brief.1.text': 'My job today is to listen for filler words. The point is not to catch anyone out: most of us use them out of habit and never hear ourselves do it.',
            'brief.2.title': 'What I count',
            'brief.2.text': 'Sounds, crutch words, repeated words, and restarts.',
            'brief.2.soundsLabel': 'Sounds',
            'brief.2.crutchLabel': 'Crutch words',
            'brief.2.repeatLabel': 'Repeats',
            'brief.2.restartLabel': 'Restarts',
            'brief.2.sounds': 'ah, um, er',
            'brief.2.crutch': 'so, and, but, well, you know',
            'brief.2.repeat': 'the same word twice over',
            'brief.2.restart': 'a sentence dropped and begun again',
            'brief.3.title': "Today's words",
            'brief.3.note': 'One tap each time I hear one.',
            'brief.4.title': 'At the end',
            'brief.4.text': 'I will read the numbers, word by word. Nothing more is meant by them than the count itself.',

            'lang.switched': 'Language changed',
        },
        ar: {
            'app.name': 'Toastmasters Ah-Counter',
            'lang.en': 'English',
            'lang.ar': 'العربية',
            'nav.count': 'العدّ',
            'nav.setup': 'الإعداد',
            'nav.report': 'التقرير',

            'install.hint': 'للتثبيت على iPhone أو iPad: اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».',

            'header.brief': 'اشرح الدور للقاعة',
            'header.install': 'تثبيت',
            'header.help': 'جولة تعريفية',
            'header.menu': 'القائمة',

            'menu.title': 'القائمة',
            'menu.close': 'إغلاق',
            'menu.timer': 'Toastmasters Timer',
            'menu.help': 'الجولة التعريفية',
            'menu.lang': 'اللغة',
            'menu.theme': 'المظهر',
            'menu.langTo': 'التبديل إلى {name}',

            'count.empty': 'أضف المتحدثين من شاشة الإعداد، ثم ارجع هنا.',
            'count.undo': 'تراجع',
            'count.total': 'إجمالي هذا المتحدث',
            'count.position': 'المتحدث {n} من {total}',
            'count.prev': 'المتحدث السابق',
            'count.next': 'المتحدث التالي',
            'count.noWords': 'لا توجد أزرار بعد. أضف كلمات الحشو من شاشة الإعداد.',
            'count.undoNothing': 'لا يوجد ما يُتراجَع عنه',

            'setup.speakers': 'المتحدثون',
            'setup.speakerPlaceholder': 'اسم المتحدث',
            'setup.wordPlaceholder': 'كلمة أخرى تُحسب',
            'setup.add': 'إضافة',
            'setup.words': 'كلمات الحشو',
            'setup.wordsNote': 'دي أزرار شاشة العدّ، بنفس الترتيب ده.',
            'setup.meeting': 'الاجتماع',
            'setup.newMeeting': 'اجتماع جديد',
            'setup.noSpeakers': 'لا يوجد متحدثون بعد.',
            'setup.noWords': 'لا توجد كلمات بعد.',
            'setup.countSpeakers': 'المتحدثون: {n}',
            'setup.countWords': 'الكلمات: {n}',
            'setup.reorder': 'إعادة ترتيب {name}: اسحبه أو استخدم الأسهم',
            'setup.openSpeaker': 'عدّ لـ {name}: يفتح شاشة العدّ عليه',
            'setup.remove': 'حذف',
            'setup.rename': 'إعادة تسمية',
            'setup.duplicate': 'موجودة في القائمة بالفعل.',
            'setup.rename': 'تعديل',
            'setup.emptyName': 'اكتب الاسم أولًا.',
            'setup.emptyWord': 'اكتب الكلمة أولًا.',
            'edit.speakerTitle': 'تعديل الاسم',
            'edit.wordTitle': 'تعديل الكلمة',
            'edit.save': 'حفظ',

            'report.title': 'التقرير',
            'report.note': 'اضغط على الكلمة لتعرف مَن استخدمها.',
            'report.empty': 'لم يُحسب شيء بعد.',
            'report.total': 'الإجمالي: {n}',
            'report.noneForWord': 'لم يستخدمها أحد.',
            'report.byWord': 'لكل كلمة',
            'report.bySpeaker': 'لكل متحدث',
            'report.bySpeakerNote': 'اضغط على المتحدث لتعرف كلماته.',
            'report.expandAll': 'توسيع الكل',
            'report.collapseAll': 'طيّ الكل',
            'report.speakerEmpty': 'لم يُحسب له شيء.',

            'history.title': 'اجتماعات سابقة',
            'history.note': 'بدء اجتماع جديد يحفظ هذا الاجتماع هنا أولًا.',
            'history.empty': 'لا توجد اجتماعات سابقة بعد.',
            'history.remove': 'حذف هذا الاجتماع',

            'confirm.cancel': 'إلغاء',
            'confirm.remove': 'حذف',
            'confirm.removeSpeakerTitle': 'حذف {name}؟',
            'confirm.removeSpeakerText': 'أرقامه في هذا الاجتماع تُحذف معه: {n} إجمالًا.',
            'confirm.removeWordTitle': 'حذف {name}؟',
            'confirm.removeWordText': 'كل مرات هذه الكلمة تُحذف معها: {n} إجمالًا، موزّعة على {speakers} من المتحدثين.',
            'confirm.newMeetingTitle': 'بدء اجتماع جديد؟',
            'confirm.newMeetingText': 'يُحفظ هذا الاجتماع في «اجتماعات سابقة» أولًا — {n} إجمالًا — ثم يُمسح كل ما يخصه: المتحدثون وأرقامهم. تبقى أزرار الكلمات وحدها.',
            'confirm.newMeetingOk': 'احفظ وامسح',
            'confirm.emptyTitle': 'لم يُحسب شيء بعد',
            'confirm.emptyText': 'هذا الاجتماع بلا أرقام، فلن يُحفظ في «اجتماعات سابقة». لن يبقى منه شيء.',
            'confirm.emptyOk': 'متابعة',
            'confirm.clearText': 'يُمسح كل ما يخص هذا الاجتماع: المتحدثون وأرقامهم. تبقى أزرار الكلمات وحدها. لا يمكن التراجع.',
            'confirm.clearOk': 'امسح',
            'confirm.removeMeetingTitle': 'حذف اجتماع {date}؟',
            'confirm.removeMeetingText': 'أرقامه تذهب معه: {n} إجمالًا. لا يتأثر شيء آخر.',

            'theme.light': 'فاتح',
            'theme.dark': 'داكن',
            'theme.change': 'المظهر: {name}. اضغط للتبديل إلى {other}',

            'tour.skip': 'تخطّي',
            'tour.back': 'السابق',
            'tour.next': 'التالي',
            'tour.done': 'تمام',
            'tour.of': '{n} من {total}',

            // اللي المستخدم لازم يعمله عشان الخطوة تسيبه يكمل
            'tour.task.openTab': 'اضغط «{tab}» عشان تكمل',
            'tour.task.addSpeaker': 'ضيف متحدث واحد عشان تكمل',
            'tour.task.tapWord': 'دوس على أي كلمة عشان تكمل',

            'tour.openSetup.title': 'الإعداد الأول',
            'tour.openSetup.text': 'لسه مفيش حد نعدّ عليه. الإعداد هو مكان إضافة المتحدثين بتوع النهارده \u2014 اعملها دلوقتي، الجولة مستنياك.',
            'tour.openCount.title': 'دلوقتي العدّ',
            'tour.openCount.text': 'دي الشاشة اللي هتفضل عليها طول الاجتماع.',
            'tour.openReport.title': 'وفي الآخر',
            'tour.openReport.text': 'أول ما الاجتماع يخلص، الأرقام مستنياك هنا.',

            'tour.views.title': 'ثلاث شاشات',
            'tour.views.count': 'تضغط وأنت بتسمع',
            'tour.views.setup': 'المتحدثون والكلمات',
            'tour.views.report': 'الأرقام، في الآخر',
            'tour.setup.title': 'جهّز الاجتماع',
            'tour.setup.text': 'أضف المتحدثين، والكلمات اللي ناديك بيقولها فعلًا. الترتيب هنا هو ترتيب الأزرار. وزرار ✎ بيصلّح اسم غلط من غير ما يضيع رقم واحد. والكلمات لكل لغة قايمتها: اللي تضيفه بالعربي يفضل عربي.',
            'tour.history.title': 'لا شيء يضيع',
            'tour.history.text': 'زر «اجتماع جديد» يحفظ هذا الاجتماع هنا قبل أن يمسحه، فاجتماع الأسبوع الماضي يظل موجودًا للقراءة. تبقى أزرار الكلمات وحدها، أما المتحدثون فهم متحدثو هذا الأسبوع. وللحذف اضغط ✕.',
            'tour.report.title': 'التقرير',
            'tour.report.text': 'لكل كلمة هنا، ولكل متحدث تحت، وكل الصفوف مقفولة. اضغط على واحد يفتح، أو افتح قسم كامل مرة واحدة. أرقام وبس — طريقة قولها عليك إنت.',
            'tour.speaker.title': 'مين بيتكلم دلوقتي',
            'tour.speaker.text': 'الدواير اللي فوق هي المتحدثون، وعليها أرقامهم. دوس على واحدة تروح له على طول، والسهمان بينقلوك واحد واحد. مفيش حاجة في الشاشة دي ممكن تضيّع مكانك.',
            'tour.grid.title': 'اضغط من غير ما تبص',
            'tour.grid.text': 'زرار لكل كلمة حشو، وجنبه عدد مراتها مع المتحدث الحالي. الأزرار كبيرة بقصد: إنت بتسمع، مش بتقرأ.',
            'tour.undo.title': 'زرار الضغطة الغلط',
            'tour.undo.text': 'التراجع بيشيل آخر ضغطة عملتها، أيًّا كانت الكلمة، حتى لو بقيت على المتحدث اللي بعده.',
            'tour.header.title': 'الأزرار اللي فوق',
            'tour.header.brief': 'يشرح الدور للقاعة',
            'tour.header.help': 'يعيد الجولة دي',
            'tour.header.menu': 'المؤقّت، والجولة دي، واللغة، وشكل التطبيق',
            'tour.header.install': 'يضيف التطبيق لتليفونك ويشتغل بدون نت',

            'brief.1.title': 'عدّاد الحشو',
            'brief.1.text': 'شغلي النهارده إني أسمع كلمات الحشو. الهدف مش الإمساك بحد: أغلبنا بيقولها بالعادة ومش بيسمع نفسه وهو بيقولها.',
            'brief.2.title': 'اللي بحسبه',
            'brief.2.text': 'أصوات، وكلمات اتكاء، وتكرار، وإعادة بدء.',
            'brief.2.soundsLabel': 'أصوات',
            'brief.2.crutchLabel': 'كلمات اتكاء',
            'brief.2.repeatLabel': 'تكرار',
            'brief.2.restartLabel': 'إعادة بدء',
            'brief.2.sounds': 'أه، إمم، إيه',
            'brief.2.crutch': 'يعني، بس، طيب، كده',
            'brief.2.repeat': 'نفس الكلمة مرتين وراء بعض',
            'brief.2.restart': 'جملة اتقطعت واتبدأت من جديد',
            'brief.3.title': 'كلمات النهارده',
            'brief.3.note': 'ضغطة واحدة كل مرة أسمع واحدة منها.',
            'brief.4.title': 'في الآخر',
            'brief.4.text': 'هقرأ الأرقام، كلمة كلمة. مفيش مقصود منها غير العدد نفسه.',

            'lang.switched': 'تم تغيير اللغة',
        },
    };

    function read() {
        try {
            const saved = localStorage.getItem(KEY);
            return LANGS.includes(saved) ? saved : 'en';
        } catch (error) {
            return 'en';
        }
    }

    function save(lang) {
        try {
            if (lang === 'en') localStorage.removeItem(KEY);
            else localStorage.setItem(KEY, lang);
        } catch (error) {
            // Storage unavailable: the choice still applies for this visit
        }
    }

    let lang = read();
    const listeners = [];

    // Applied before first paint, and again on every change
    function applyRoot() {
        const root = document.documentElement;
        root.lang = lang;
        root.dir = DIR[lang];
    }

    function t(key, vars) {
        const table = STRINGS[lang] || STRINGS.en;
        let value = table[key];
        if (value === undefined) value = STRINGS.en[key];
        if (value === undefined) return key;
        if (!vars) return value;
        return value.replace(/\{(\w+)\}/g, (match, name) => (
            Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
        ));
    }

    // Static text in the markup: one attribute per string, so the page has a
    // single source for every label and nothing is translated twice.
    function applyDocument() {
        document.querySelectorAll('[data-i18n]').forEach((el) => {
            el.textContent = t(el.dataset.i18n);
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
            el.placeholder = t(el.dataset.i18nPlaceholder);
        });
        document.title = t('app.name');

        // The menu row names the language it is on; pressing it swaps to the
        // other one, which only the label for assistive tech needs to say
        const langValue = document.getElementById('lang-value');
        if (langValue) langValue.textContent = t(`lang.${lang}`);
        const langBtn = document.getElementById('lang-btn');
        if (langBtn) {
            const other = lang === 'en' ? 'ar' : 'en';
            langBtn.setAttribute('aria-label', t('menu.langTo', { name: t(`lang.${other}`) }));
        }
        [['brief-btn', 'header.brief'], ['install-btn', 'header.install'],
            ['help-btn', 'header.help'], ['menu-btn', 'header.menu'],
            ['menu-close', 'menu.close']].forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.title = t(key);
            el.setAttribute('aria-label', t(key));
        });
        const prev = document.getElementById('prev-speaker');
        const next = document.getElementById('next-speaker');
        if (prev) prev.setAttribute('aria-label', t('count.prev'));
        if (next) next.setAttribute('aria-label', t('count.next'));
    }

    function set(next) {
        if (!LANGS.includes(next) || next === lang) return;
        lang = next;
        save(lang);
        applyRoot();
        applyDocument();
        // Counts are never touched here: listeners only redraw labels
        listeners.forEach((fn) => fn(lang));
    }

    window.I18N = {
        t,
        // The word lists are seeded one per language, and app.js must not keep
        // its own copy of this list to do it with
        langs: LANGS.slice(),
        get lang() { return lang; },
        get dir() { return DIR[lang]; },
        set,
        toggle() { set(lang === 'en' ? 'ar' : 'en'); },
        apply: applyDocument,
        onChange(fn) { listeners.push(fn); },
    };

    applyRoot();

    document.addEventListener('DOMContentLoaded', () => {
        applyDocument();
        document.getElementById('lang-btn').addEventListener('click', () => window.I18N.toggle());
    });
})();
