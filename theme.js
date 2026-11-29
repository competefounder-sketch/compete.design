(() => {
  'use strict';

  const key = 'compete-theme';
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const initialURL = new URL(location.href);
  const valid = value => value === 'light' || value === 'dark';
  let theme = 'light';

  function savedTheme() {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function save(value) {
    try { localStorage.setItem(key, value); } catch {}
  }

  function apply(value) {
    theme = value;
    root.dataset.theme = value;
    themeMeta.content = value === 'dark' ? '#08090a' : '#e9ebe3';
    for (const button of document.querySelectorAll('.theme-toggle')) {
      const label = value === 'dark' ? 'Light mode' : 'Dark mode';
      button.querySelector('.theme-label').textContent = label;
      button.setAttribute('aria-label', 'Switch to ' + label.toLowerCase());
      button.title = label;
      button.hidden = false;
    }
    // Keep the theme across pages even when storage is unavailable.
    for (const link of document.querySelectorAll('[data-theme-link]')) {
      const target = new URL(link.href);
      target.searchParams.set('theme', value);
      link.href = target.href;
    }
  }

  const requested = initialURL.searchParams.get('theme');
  if (valid(requested)) save(requested);
  apply(valid(requested) ? requested : savedTheme() === 'dark' ? 'dark' : 'light');

  function replaceThemeInURL(value) {
    const url = new URL(location.href);
    url.searchParams.set('theme', value);
    history.replaceState(history.state, '', url);
  }

  document.addEventListener('DOMContentLoaded', () => {
    apply(theme);
    document.addEventListener('click', event => {
      if (!event.target.closest?.('.theme-toggle')) return;
      const next = theme === 'dark' ? 'light' : 'dark';
      save(next);
      apply(next);
      replaceThemeInURL(next);
    });
  });

  function sync(value) {
    if (!valid(value) || theme === value) return;
    apply(value);
    replaceThemeInURL(value);
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) sync(savedTheme());
  });
  window.addEventListener('storage', event => {
    if (event.key === key) sync(event.newValue);
  });
})();
