import { MoonIcon, SunIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { applyTheme, type Theme, initialTheme } from '@/lib/theme';

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>(() => initialTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <button
      aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground"
      onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      type="button"
    >
      {theme === 'dark' ? (
        <SunIcon className="size-4" />
      ) : (
        <MoonIcon className="size-4" />
      )}
    </button>
  );
}
