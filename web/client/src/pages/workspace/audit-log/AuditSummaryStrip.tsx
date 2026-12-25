import PerisaiIllustration from '@/assets/illustration/perisai-illustration.png';

const metrics = [
  {
    label: 'Total Log (7 Hari)',
    value: '1,284 log',
    note: 'Tersimpan lokal AES-256',
    noteClass: 'text-muted-foreground',
  },
  {
    label: 'Biaya AI (Pay-As-You-Go)',
    value: 'Rp 48.200',
    note: '320K token terpakai',
    noteClass: 'text-muted-foreground',
  },
  {
    label: 'Disetujui Owner',
    value: '94%',
    note: 'Validasi PIN terverifikasi',
    noteClass: 'text-emerald-700 dark:text-emerald-300',
  },
];

export default function AuditSummaryStrip() {
  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div className="flex flex-col gap-1 p-4" key={metric.label}>
            <span className="font-label text-xs text-muted-foreground">
              {metric.label}
            </span>
            <span className="font-title text-lg font-extrabold tabular-nums text-foreground">
              {metric.value}
            </span>
            <span className={`font-label text-xs ${metric.noteClass}`}>
              {metric.note}
            </span>
          </div>
        ))}

        <div className="flex items-center gap-3 p-4">
          <img
            alt="Ilustrasi perisai dan gembok keamanan BISA"
            className="size-14 shrink-0 object-contain [image-rendering:pixelated]"
            height={56}
            src={PerisaiIllustration}
            width={56}
          />
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-xs text-foreground">
              Integritas Hash
            </span>
            <span className="font-label text-xs text-emerald-700 dark:text-emerald-300">
              100% Terverifikasi
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
