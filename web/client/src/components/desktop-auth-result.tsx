import {
  CheckCircle2Icon,
  InfoIcon,
  RefreshCwIcon,
  XCircleIcon,
} from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import BerhasilIllustration from '@/assets/illustration/berhasil-login-illustration.png';
import GagalIllustration from '@/assets/illustration/gagal-login-illustration.png';
import { Logo } from '@/components/icon';
import { Link } from '@/components/link';
import { ButtonPrimary } from '@/components/pixel-button';

type DesktopAuthResultProps = {
  status: 'success' | 'failed';
  title: string;
  message: string;
  note?: ReactNode;
  tip: ReactNode;
  actionLabel: string;
  onAction: () => void;
  footerMeta?: ReactNode;
  footerLinkLabel: string;
  footerLinkTo: ComponentProps<typeof Link>['to'];
};

export function DesktopAuthResult({
  status,
  title,
  message,
  note,
  tip,
  actionLabel,
  onAction,
  footerMeta,
  footerLinkLabel,
  footerLinkTo,
}: DesktopAuthResultProps) {
  const berhasil = status === 'success';

  return (
    <main className="relative flex min-h-dvh w-full items-center justify-center px-4 py-6">
      <Link
        className="absolute top-4 right-4 z-20 inline-flex items-center sm:top-6 sm:right-6"
        to="/"
      >
        <Logo className="h-7" />
      </Link>

      <section className="flex w-full max-w-md flex-col items-center gap-3 rounded-lg border bg-card p-5 text-center shadow-sm sm:p-6">
        <div className="flex w-44 items-center justify-center sm:w-48">
          <img
            alt={
              berhasil
                ? 'Ilustrasi berhasil login dari BISA Desktop ke web UMKM'
                : 'Ilustrasi gagal login dari BISA Desktop ke web UMKM'
            }
            className="h-auto w-full object-contain [image-rendering:pixelated]"
            src={berhasil ? BerhasilIllustration : GagalIllustration}
          />
        </div>

        <span
          className={
            berhasil
              ? 'inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-label text-xs text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              : 'inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 font-label text-xs text-red-700 dark:bg-red-950 dark:text-red-300'
          }
        >
          {berhasil ? (
            <CheckCircle2Icon aria-hidden="true" className="size-3.5" />
          ) : (
            <XCircleIcon aria-hidden="true" className="size-3.5" />
          )}
          {berhasil
            ? 'Sesi Aktif • BISA Desktop'
            : 'Gagal Terhubung • BISA Desktop'}
        </span>

        <div className="flex max-w-md flex-col gap-1">
          <h1 className="text-balance font-title text-lg font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-pretty font-sans text-sm text-muted-foreground">
            {message}
          </p>
          {note ? (
            <p className="text-pretty font-sans text-xs text-red-700 dark:text-red-300">
              {note}
            </p>
          ) : null}
        </div>

        <div className="flex w-full items-start gap-2 rounded-sm border bg-muted/40 p-3 text-left">
          <InfoIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400"
          />
          <p className="text-pretty font-sans text-xs leading-relaxed text-muted-foreground">
            {tip}
          </p>
        </div>

        <div className="flex w-full items-center justify-center pt-0.5">
          <ButtonPrimary
            className="w-full gap-2 py-2.5 sm:w-auto"
            onClick={onAction}
            type="button"
          >
            <RefreshCwIcon aria-hidden="true" className="size-4" />
            <span className="whitespace-nowrap">{actionLabel}</span>
          </ButtonPrimary>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t pt-3 font-label text-xs text-muted-foreground">
          <span className="truncate">{footerMeta}</span>
          <Link
            className="shrink-0 text-blue-600 hover:underline dark:text-blue-400"
            to={footerLinkTo}
          >
            {footerLinkLabel}
          </Link>
        </div>
      </section>
    </main>
  );
}
