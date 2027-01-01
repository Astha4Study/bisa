import type { LinkProps } from '@tanstack/react-router';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Link } from '@/components/link';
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
} as const;

type ButtonProps = {
  className?: string;
  children?: ReactNode;
  to?: LinkProps['to'];
  search?: LinkProps['search'];
  hash?: string;
} & Omit<ComponentPropsWithRef<'button'>, 'className' | 'children'>;

function ActionButton({
  variant,
  to,
  search,
  hash,
  className,
  ...props
}: ButtonProps & { variant: keyof typeof variants }) {
  const classes = cn(base, variants[variant], className);

  if (to) {
    return (
      <Link
        className={classes}
        hash={hash}
        search={search}
        to={to}
        {...(props as unknown as Omit<
          LinkProps,
          'to' | 'search' | 'hash' | 'className'
        >)}
      />
    );
  }

  return <button className={classes} type="button" {...props} />;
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
