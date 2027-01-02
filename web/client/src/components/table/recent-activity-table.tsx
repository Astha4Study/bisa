import { CheckIcon, ClockIcon, XIcon } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type RecentActivityTone = "success" | "pending" | "failed";

export type RecentActivityEntry = {
  id: string;
  time: string;
  title: string;
  detail: string;
  status: string;
  tone: RecentActivityTone;
};

const tones = {
  success: {
    icon: CheckIcon,
    style: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  },
  pending: {
    icon: ClockIcon,
    style: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  failed: {
    icon: XIcon,
    style: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
};

function StatusBadge({ entry }: { entry: RecentActivityEntry }) {
  const { icon: Ikon, style } = tones[entry.tone];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 font-label text-xs", style)}>
      <Ikon aria-hidden="true" className="size-3" />
      {entry.status}
    </span>
  );
}

export function RecentActivityTable({ entries }: { entries: RecentActivityEntry[] }) {
  return (
    <>
      {/* Ponsel: daftar bertumpuk, tanpa geser ke samping */}
      <ul className="divide-y md:hidden">
        {entries.map((entry) => (
          <li className={cn("flex flex-col gap-1.5 px-5 py-3", entry.tone === "pending" && "bg-amber-50/40 dark:bg-amber-950/15")} key={entry.id}>
            <div className="flex items-start justify-between gap-3">
              <span className="min-w-0 font-title text-sm font-semibold text-foreground">{entry.title}</span>
              <StatusBadge entry={entry} />
            </div>
            <p className="wrap-break-word font-sans text-sm text-muted-foreground">{entry.detail}</p>
            <span className="font-label text-xs tabular-nums text-muted-foreground">{entry.time}</span>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <Table className="min-w-190">
          <TableHeader>
            <TableRow>
              <TableHead className="px-5 py-3 font-label text-xs tracking-wide">Aktivitas</TableHead>
              <TableHead className="px-5 py-3 font-label text-xs tracking-wide">Detail</TableHead>
              <TableHead className="px-5 py-3 font-label text-xs tracking-wide">Status</TableHead>
              <TableHead className="px-5 py-3 text-right font-label text-xs tracking-wide">Waktu</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow className={cn(entry.tone === "pending" && "bg-amber-50/40 hover:bg-amber-50/70 dark:bg-amber-950/15")} key={entry.id}>
                <TableCell className="px-5 py-3.5">
                  <span className="font-title text-sm font-semibold text-foreground">{entry.title}</span>
                </TableCell>
                <TableCell className="px-5 py-3.5">
                  <span className="wrap-break-word font-sans text-sm text-muted-foreground">{entry.detail}</span>
                </TableCell>
                <TableCell className="px-5 py-3.5">
                  <StatusBadge entry={entry} />
                </TableCell>
                <TableCell className="px-5 py-3.5 text-right">
                  <span className="whitespace-nowrap font-label text-xs tabular-nums text-muted-foreground">{entry.time}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
