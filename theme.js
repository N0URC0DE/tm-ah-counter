// Light/dark theme. Loaded in <head>, before the page paints, so the chosen
// theme is in place from the first frame. With no saved choice the theme
// follows the system setting, including when it changes while the app is open.
// The menu's Appearance row is a plain two-way switch: it flips to the opposite
// of the theme on screen and saves that, so the first press on a device-dark
// phone goes to light. "Follow the device" is the starting point, never a
// value the user can pick, so the row always reads Light or Dark.
(function () {
    const KEY = 'ahcounter_theme';
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const ICONS = { light: '☀', dark: '☾' };
    const NAME_KEYS = { light: 'theme.light', dark: 'theme.dark' };
    const BAR_COLORS = { light: '#ffffff', dark: '#16181d' };

    function readPreference() {
        try {
            const saved = localStorage.getItem(KEY);
            return saved === 'light' || saved === 'dark' ? saved : 'system';
        } catch (error) {
            return 'system';
        }
    }

    function savePreference(preference) {
        try {
            localStorage.setItem(KEY, preference);
        } catch (error) {
            // Storage unavailable: the choice still applies for this visit
        }
    }

    let preference = readPreference();

    // The theme actually on screen, which is what the switch works from
    function current() {
        if (preference === 'light' || preference === 'dark') return preference;
        return systemDark.matches ? 'dark' : 'light';
    }

    function apply() {
        const theme = current();
        document.documentElement.dataset.theme = theme;

        const bar = document.querySelector('meta[name="theme-color"]');
        if (bar) bar.content = BAR_COLORS[theme];

        // The menu row: the glyph and name of the theme in force.
        // This runs before the page is parsed too, when there is no row yet.
        const button = document.getElementById('theme-btn');
        const icon = document.getElementById('theme-icon');
        const value = document.getElementById('theme-value');
        if (button && icon && value) {
            const other = theme === 'dark' ? 'light' : 'dark';
            const name = window.I18N ? window.I18N.t(NAME_KEYS[theme]) : theme;
            icon.textContent = ICONS[theme];
            value.textContent = name;
            // aria-label replaces the row's own text, so it carries both the
            // theme in force and the one the press would bring
            button.setAttribute('aria-label', window.I18N
                ? window.I18N.t('theme.change', { name, other: window.I18N.t(NAME_KEYS[other]) })
                : name);
        }
    }

    systemDark.addEventListener('change', () => {
        if (preference === 'system') apply();
    });

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('theme-btn').addEventListener('click', () => {
            preference = current() === 'dark' ? 'light' : 'dark';
            savePreference(preference);
            apply();
        });
        // The button's label is text like any other: it follows the language
        if (window.I18N) window.I18N.onChange(apply);
        apply();
    });

    apply();
})();
