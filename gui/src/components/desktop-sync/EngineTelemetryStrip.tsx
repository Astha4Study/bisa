import {
  ClockIcon,
  DatabaseIcon,
  ShieldCheckIcon,
  WifiIcon,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { buatTelemetriEngine } from './desktop-sync-data';

const ikonTelemetri = [WifiIcon, DatabaseIcon, ClockIcon, ShieldCheckIcon];

export function EngineTelemetryStrip({
  totalBaris,
  sumberAktif,
  terhubung,
  watcherJeda,
}: {
  totalBaris: number;
  sumberAktif: number;
  terhubung: boolean;
  watcherJeda: boolean;
}) {
  return (
    <Card>
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x">
        {buatTelemetriEngine(totalBaris, sumberAktif, terhubung, watcherJeda).map((item, i) => {
          const Icon = ikonTelemetri[i] ?? WifiIcon;
          return (
            <div className="flex flex-col gap-1 px-4 py-3.5" key={item.label}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-xs text-muted-foreground">
                  {item.label}
                </span>
                <Icon className="size-4 text-muted-foreground" />
              </div>
              <span className="font-title text-base font-semibold text-foreground tabular-nums">
                {item.value}
              </span>
              <span className="font-label text-xs text-muted-foreground">
                {item.note}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
