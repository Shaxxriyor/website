import { useSyncExternalStore } from 'react';

// Night mode. The choice is kept on this device; index.html applies it before the first
// paint, so a dark page never flashes white while loading.
const KEY = 'rcdi_theme';
const BAR = { light: '#fafafc', dark: '#161617' }; // the phone browser's own bar
const listeners = new Set();

const current = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme]);
  listeners.forEach((fn) => fn());
}

// Another open tab of the site switched: follow it.
window.addEventListener('storage', (e) => {
  if (e.key === KEY) apply(e.newValue === 'dark' ? 'dark' : 'light');
});

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** [isDark, toggle] */
export function useNightMode() {
  const dark = useSyncExternalStore(subscribe, current) === 'dark';
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private mode: the switch still works until the page is closed.
    }
    apply(next);
  };
  return [dark, toggle];
}
