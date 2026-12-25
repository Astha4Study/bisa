import { ButtonDanger, ButtonSecondary } from '@/components/pixel-button';

export default function CriticalSecurity() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-card p-5 shadow-sm">
      <div className="flex flex-col gap-0.5">
        <h2 className="font-title text-base font-semibold tracking-tight text-red-700 dark:text-red-300">
          Keamanan PIN &amp; Perangkat
        </h2>
        <span className="font-label text-xs text-muted-foreground">
          LAPTOP-KASIR-01 • PIN 4-Digit Aktif
        </span>
      </div>
      <div className="flex items-center gap-2.5">
        <ButtonSecondary type="button">Ubah PIN Owner</ButtonSecondary>
        <ButtonDanger type="button">Putuskan Desktop</ButtonDanger>
      </div>
    </section>
  );
}
