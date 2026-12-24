import { cn } from '@/lib/utils';
import darkLogo from '@/assets/logo/darkmode-logo.png';
import lightLogo from '@/assets/logo/lightmode-logo.png';

export function Logo({ className }: { className?: string }) {
  return (
    <>
      <img
        src={lightLogo}
        alt="Bisa"
        width={96}
        height={32}
        className={cn('h-8 w-auto shrink-0 dark:hidden', className)}
      />
      <img
        src={darkLogo}
        alt=""
        width={96}
        height={32}
        className={cn('hidden h-8 w-auto shrink-0 dark:block', className)}
      />
    </>
  );
}
