// Light/dark theme. Loaded in <head>, before the page paints, so the chosen
// theme is in place from the first frame. With no saved choice the theme
// follows the system setting, including when it changes while the app is open.
(function () {
    const KEY = 'ahcounter_theme';
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const NEXT = { system: 'light', light: 'dark', dark: 'system' };
    const ICONS = { system: '◐', light: '☀', dark: '☾' };
    const NAME_KEYS = { system: 'theme.system', light: 'theme.light', dark: 'theme.dark' };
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
            if (preference === 'system') localStorage.removeItem(KEY);
            else localStorage.setItem(KEY, preference);
        } catch (error) {
            // Storage unavailable: the choice still applies for this visit
        }
    }

    let preference = readPreference();

    function apply() {
        const theme = preference === 'system' ? (systemDark.matches ? 'dark' : 'light') : preference;
        document.documentElement.dataset.theme = theme;

        const bar = document.querySelector('meta[name="theme-color"]');
        if (bar) bar.content = BAR_COLORS[theme];

        // The menu row: its own glyph and the name of the setting it is on.
        // This runs before the page is parsed too, when there is no row yet.
        const button = document.getElementById('theme-btn');
        const icon = document.getElementById('theme-icon');
        const value = document.getElementById('theme-value');
        if (button && icon && value) {
            const name = window.I18N ? window.I18N.t(NAME_KEYS[preference]) : preference;
            icon.textContent = ICONS[preference];
            value.textContent = name;
            button.setAttribute('aria-label', window.I18N ? window.I18N.t('theme.change', { name }) : name);
        }
    }

    systemDark.addEventListener('change', () => {
        if (preference === 'system') apply();
    });

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('theme-btn').addEventListener('click', () => {
            preference = NEXT[preference];
            savePreference(preference);
            apply();
        });
        // The button's label is text like any other: it follows the language
        if (window.I18N) window.I18N.onChange(apply);
        apply();
    });

    apply();
})();
