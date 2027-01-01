'use client';

import { MoonIcon, SunIcon } from 'lucide-react';
import { useTheme } from '@/lib/theme';
import * as React from 'react';
import { ButtonPrimary } from '@/components/pixel-button';

export function ThemeSwitcher() {
  const { setTheme, resolvedTheme } = useTheme();

  const toggleTheme = React.useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  const dark = resolvedTheme === 'dark';

  return (
    <ButtonPrimary
      aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      className="size-9 gap-0 px-0"
      onClick={toggleTheme}
      title={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
    >
      {dark ? (
        <SunIcon className="size-4" aria-hidden="true" />
      ) : (
        <MoonIcon className="size-4" aria-hidden="true" />
      )}
    </ButtonPrimary>
  );
}
