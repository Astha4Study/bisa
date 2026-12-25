export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'bisa-gui-theme';

function bacaSimpanan(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function initialTheme(): Theme {
  const saved = bacaSimpanan();
  return saved === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // lingkungan tanpa localStorage (mis. test) diabaikan
  }
}
