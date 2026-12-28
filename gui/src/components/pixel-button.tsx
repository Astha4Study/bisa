import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/lib/utils';

const base =
  'inline-flex items-center justify-center gap-1.5 rounded border-2 px-3 py-1.5 font-sans text-sm font-normal transition hover:translate-x-px hover:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-50';

const variants = {
  primary:
    'border-slate-900 bg-blue-600 text-white shadow-[2px_2px_0_#0f172a] hover:shadow-[1px_1px_0_#0f172a] dark:border-blue-300 dark:bg-blue-500 dark:shadow-[2px_2px_0_#93c5fd] dark:hover:shadow-[1px_1px_0_#93c5fd]',
  secondary:
    'border-slate-900 bg-white text-slate-900 shadow-[2px_2px_0_#0f172a] hover:shadow-[1px_1px_0_#0f172a] dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[2px_2px_0_#94a3b8] dark:hover:shadow-[1px_1px_0_#94a3b8]',
  danger:
    'border-red-900 bg-red-600 text-white shadow-[2px_2px_0_#450a0a] hover:shadow-[1px_1px_0_#450a0a] dark:border-red-300 dark:bg-red-500 dark:shadow-[2px_2px_0_#fca5a5] dark:hover:shadow-[1px_1px_0_#fca5a5]',
  ghost:
    'border-transparent bg-transparent text-muted-foreground shadow-none hover:bg-muted hover:text-foreground dark:border-transparent dark:bg-transparent dark:text-muted-foreground dark:shadow-none',
} as const;

export const tombolKotak =
  'inline-flex size-8 shrink-0 items-center justify-center rounded border-2 border-slate-900 bg-card text-muted-foreground shadow-[2px_2px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:bg-muted hover:text-foreground hover:shadow-[1px_1px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-50 dark:border-slate-400 dark:shadow-[2px_2px_0_#94a3b8] dark:hover:shadow-[1px_1px_0_#94a3b8]';

type ButtonProps = {
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithRef<'button'>, 'className' | 'children'>;

function ActionButton({
  variant,
  className,
  ...props
}: ButtonProps & { variant: keyof typeof variants }) {
  return (
    <button
      className={cn(base, variants[variant], className)}
      type="button"
      {...props}
    />
  );
}

export function ButtonPrimary(props: ButtonProps) {
  return <ActionButton variant="primary" {...props} />;
}

export function ButtonSecondary(props: ButtonProps) {
  return <ActionButton variant="secondary" {...props} />;
}

export function ButtonDanger(props: ButtonProps) {
  return <ActionButton variant="danger" {...props} />;
}

export function ButtonGhost(props: ButtonProps) {
  return <ActionButton variant="ghost" {...props} />;
}

export function IconButton({
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded border-2 border-slate-900 bg-white text-slate-900 shadow-[2px_2px_0_#0f172a] transition hover:translate-x-px hover:translate-y-px hover:shadow-[1px_1px_0_#0f172a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-50 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[2px_2px_0_#94a3b8] dark:hover:shadow-[1px_1px_0_#94a3b8]',
        className,
      )}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}
