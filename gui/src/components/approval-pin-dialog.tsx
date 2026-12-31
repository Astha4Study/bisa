import { KeyRoundIcon } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ButtonPrimary, ButtonSecondary } from '@/components/pixel-button';
import { cn } from '@/lib/utils';

interface ApprovalPinDialogProps {
  open: boolean;
  judul: string;
  deskripsi: string;
  konfirmasiLabel?: string;
  proses?: boolean;
  galat?: string | null;
  onBatal: () => void;
  onKonfirmasi: (pin: string) => void;
  onLupaPin?: () => void;
}

/**
 * Dialog konfirmasi PIN Approval Owner (4 digit). Dipakai untuk keputusan
 * gabung staf dan aksi kelola anggota, selaras dengan PIN di Approval Gate.
 */
export function ApprovalPinDialog({
  open,
  judul,
  deskripsi,
  konfirmasiLabel = 'Konfirmasi',
  proses = false,
  galat = null,
  onBatal,
  onKonfirmasi,
  onLupaPin,
}: ApprovalPinDialogProps) {
  const [pin, setPin] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setPin('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  const pinLengkap = pin.length === 4;

  function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pinLengkap || proses) return;
    onKonfirmasi(pin);
  }

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
      <button
        aria-label="Tutup konfirmasi PIN"
        className="absolute inset-0 bg-black/50"
        onClick={onBatal}
        type="button"
      />
      <form
        className="relative z-10 flex w-full max-w-sm flex-col gap-4 rounded-lg border bg-card p-5 shadow-lg"
        onSubmit={kirim}
        role="dialog"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-md border bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
            <KeyRoundIcon className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="font-title text-base font-semibold text-foreground">{judul}</h2>
            <p className="font-sans text-xs text-muted-foreground">{deskripsi}</p>
          </div>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-label text-xs text-muted-foreground">PIN Owner (4 digit)</span>
          <input
            autoComplete="off"
            className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 font-sans text-sm tracking-[0.5em] text-foreground shadow-xs transition outline-none placeholder:text-muted-foreground focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/30 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={proses}
            inputMode="numeric"
            maxLength={4}
            onChange={(event) =>
              setPin(event.target.value.replace(/\D/g, '').slice(0, 4))
            }
            placeholder="••••"
            ref={inputRef}
            required
            type="password"
            value={pin}
          />
          {onLupaPin ? (
            <button
              className="self-start font-sans text-[11px] text-blue-600 underline-offset-2 hover:underline dark:text-blue-400"
              disabled={proses}
              onClick={onLupaPin}
              type="button"
            >
              Lupa PIN Owner?
            </button>
          ) : null}
        </label>

        {galat ? (
          <p className="rounded-sm border border-red-300 bg-red-50 px-3 py-2 font-sans text-xs text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300" role="alert">
            {galat}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              'font-label text-[10px]',
              pinLengkap ? 'text-emerald-600 dark:text-emerald-300' : 'text-muted-foreground',
            )}
          >
            {pinLengkap ? 'PIN siap dikonfirmasi' : 'Masukkan 4 digit angka'}
          </span>
          <div className="flex items-center gap-2">
            <ButtonSecondary disabled={proses} onClick={onBatal} type="button">
              Batal
            </ButtonSecondary>
            <ButtonPrimary disabled={proses || !pinLengkap} type="submit">
              {proses ? 'Memproses…' : konfirmasiLabel}
            </ButtonPrimary>
          </div>
        </div>
      </form>
    </div>
  );
}
