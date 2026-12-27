import type { ComponentPropsWithRef } from 'react';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { cn } from '@/lib/utils';

type PillButtonProps = ComponentPropsWithRef<'button'> & {
  active?: boolean;
};

/** Tombol filter pill dengan gaya tombol pixel yang sama. */
export function PillButton({
  active = false,
  className,
  ...props
}: PillButtonProps) {
  const Komponen = active ? ButtonPrimary : ButtonSecondary;
  return (
    <Komponen
      className={cn(
        'rounded-full px-3.5 py-1.5 font-label text-[12px] leading-[14px] tracking-[0.3px]',
        className,
      )}
      {...props}
    />
  );
}
