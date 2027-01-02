import { HistoryIcon, MonitorSmartphoneIcon } from 'lucide-react';
import { Link } from '@/components/link';
import {
  type RecentActivityEntry,
  RecentActivityTable,
  type RecentActivityTone,
} from '@/components/table/recent-activity-table';
import type { OverviewActivity } from '@/lib/auth';
import { formatWaktuWIB } from './overview-data';

const MAKS_AKTIVITAS = 10;

function toneDari(status: string): RecentActivityTone {
  if (status === 'Gagal') return 'failed';
  if (status === 'Menunggu Gate') return 'pending';
  return 'success';
}

function keEntri(activity: OverviewActivity): RecentActivityEntry {
  return {
    id: activity.id,
    time: formatWaktuWIB(activity.created_at, true),
    title: activity.title,
    detail: activity.detail,
    status: activity.status,
    tone: toneDari(activity.status),
  };
}

function Kosong({ judul, pesan }: { judul: string; pesan: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
      <span className="grid size-10 place-items-center rounded-lg border bg-muted/40 text-muted-foreground">
        <HistoryIcon aria-hidden="true" className="size-5" />
      </span>
      <p className="font-title text-sm font-medium text-foreground">{judul}</p>
      <p className="max-w-sm font-sans text-sm text-muted-foreground">
        {pesan}
      </p>
    </div>
  );
}

export default function RecentSyncActivity({
  activities,
}: {
  activities: OverviewActivity[];
}) {
  const entries = activities.slice(0, MAKS_AKTIVITAS).map(keEntri);

  return (
    <section className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex flex-col gap-3 border-b px-5 py-4 lg:px-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 font-title text-base font-semibold tracking-tight text-foreground">
            Aktivitas Sinkronisasi Terbaru
          </h2>
          <Link
            className="inline-flex shrink-0 items-center gap-1.5 font-label text-xs text-muted-foreground hover:text-foreground"
            to="/workspace/desktop-sync"
          >
            <MonitorSmartphoneIcon aria-hidden="true" className="size-3.5" />
            Kelola sinkron
          </Link>
        </div>
        <p className="font-sans text-sm text-muted-foreground">
          {MAKS_AKTIVITAS} kegiatan terakhir: pembaruan data dari komputer toko
          dan persetujuan tindakan oleh pemilik usaha.
        </p>
      </div>

      {entries.length === 0 ? (
        <Kosong
          judul="Belum ada aktivitas"
          pesan="Riwayat akan muncul setelah BISA Desktop melakukan sinkronisasi pertama."
        />
      ) : (
        <RecentActivityTable entries={entries} />
      )}
    </section>
  );
}
