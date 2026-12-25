import { CheckIcon } from 'lucide-react';
import type { ComponentPropsWithRef } from 'react';
import { cn } from '@/lib/utils';

type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type'> & {
  label?: string;
};

/** Checkbox bergaya shadcn; label teks tetap dapat diklik. */
export function Checkbox({
  className,
  label,
  id,
  checked,
  ...props
}: CheckboxProps) {
  return (
    <label className={cn('inline-flex items-center gap-2', className)}>
      <span className="relative inline-flex size-4 shrink-0 items-center justify-center">
        <input
          checked={checked}
          className="peer size-4 appearance-none rounded-[4px] border border-input bg-card transition checked:border-blue-600 checked:bg-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          id={id}
          type="checkbox"
          {...props}
        />
        <CheckIcon className="pointer-events-none absolute size-3 text-white opacity-0 peer-checked:opacity-100" />
      </span>
      {label ? (
        <span className="font-sans text-sm text-foreground">{label}</span>
      ) : null}
    </label>
  );
}
