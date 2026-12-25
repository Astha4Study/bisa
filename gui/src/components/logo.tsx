import darkLogo from '@/assets/logo/darkmode-logo.png';
import lightLogo from '@/assets/logo/lightmode-logo.png';
import { cn } from '@/lib/utils';

/** Logo BISA yang mengikuti tema aktif (light/dark) lewat kelas `.dark`. */
export function Logo({ className }: { className?: string }) {
  return (
    <>
      <img
        alt="BISA"
        className={cn('pixelated h-7 w-auto dark:hidden', className)}
        src={lightLogo}
      />
      <img
        alt="BISA"
        className={cn('pixelated hidden h-7 w-auto dark:block', className)}
        src={darkLogo}
      />
    </>
  );
}
