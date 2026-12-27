import { ChevronDownIcon } from 'lucide-react';
import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/lib/utils';

type SelectBasicProps = ComponentPropsWithRef<'select'> & {
  className?: string;
  selectClassName?: string;
};

/** Select polos bergaya shadcn; padanan komponen SelectBasic web. */
export function SelectBasic({
  className,
  selectClassName,
  children,
  ...props
}: SelectBasicProps) {
  return (
    <div className={cn('relative inline-flex w-full', className)}>
      <select
        className={cn(
          'h-10 w-full appearance-none rounded-md border border-input bg-card px-3 pr-8 font-sans text-sm text-foreground shadow-xs transition outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/30 disabled:cursor-not-allowed disabled:opacity-60',
          selectClassName,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
