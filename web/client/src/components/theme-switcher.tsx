'use client';

import { MoonIcon, SunIcon } from 'lucide-react';
import * as React from 'react';
import { ButtonPrimary } from '@/components/pixel-button';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/lib/theme';

export function ThemeSwitcher({
  variant = 'primary',
}: {
  variant?: 'primary' | 'ghost';
}) {
  const { setTheme, resolvedTheme } = useTheme();

  const toggleTheme = React.useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  const dark = resolvedTheme === 'dark';
  const label = dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
  const icon = dark ? (
    <SunIcon className="size-4" aria-hidden="true" />
  ) : (
    <MoonIcon className="size-4" aria-hidden="true" />
  );

  if (variant === 'ghost') {
    return (
      <Button
        aria-label={label}
        className="text-muted-foreground"
        onClick={toggleTheme}
        size="icon-sm"
        title={label}
        variant="ghost"
      >
        {icon}
      </Button>
    );
  }

  return (
    <ButtonPrimary
      aria-label={label}
      className="size-9 gap-0 px-0"
      onClick={toggleTheme}
      title={label}
    >
      {icon}
    </ButtonPrimary>
  );
}
