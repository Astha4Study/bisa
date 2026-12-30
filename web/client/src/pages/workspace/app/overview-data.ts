export type PeriodId = '7d' | '30d';

export const periods: {
  id: PeriodId;
  label: string;
  days: number;
  rangeLabel: string;
}[] = [
  { id: '7d', label: '7 Hari', days: 7, rangeLabel: '7 hari terakhir' },
  { id: '30d', label: '30 Hari', days: 30, rangeLabel: '30 hari terakhir' },
];

export type DailyUsageStat = {
  /** 0 = hari ini, 29 = 29 hari lalu. */
  daysAgo: number;
  tasks: number;
  tokens: number;
  costRp: number;
  approvals: number;
};

// [hari lalu, tugas agen, token terpakai, biaya (Rp), tiket butuh validasi]
// 7 baris terakhir (daysAgo 0-6) dijumlahkan = 1.284 tugas, 320K token, Rp 48.200
// supaya angkanya sama dengan kartu Ringkasan di bawah hero.
const rows: [
  daysAgo: number,
  tasks: number,
  tokens: number,
  costRp: number,
  approvals: number,
][] = [
  [29, 132, 33800, 5070, 0],
  [28, 146, 36500, 5480, 1],
  [27, 151, 38100, 5720, 0],
  [26, 138, 35200, 5280, 0],
  [25, 162, 40400, 6060, 1],
  [24, 149, 37600, 5640, 0],
  [23, 121, 31200, 4680, 0],
  [22, 156, 39200, 5880, 1],
  [21, 168, 42100, 6320, 0],
  [20, 159, 39800, 5970, 0],
  [19, 144, 36900, 5540, 0],
  [18, 171, 42700, 6410, 1],
  [17, 163, 40800, 6120, 0],
  [16, 134, 34100, 5120, 0],
  [15, 158, 39600, 5940, 1],
  [14, 172, 43100, 6470, 0],
  [13, 166, 41400, 6210, 0],
  [12, 149, 37800, 5670, 0],
  [11, 177, 44200, 6630, 2],
  [10, 169, 42300, 6350, 0],
  [9, 141, 35800, 5370, 0],
  [8, 175, 43800, 6570, 1],
  [7, 181, 45200, 6780, 0],
  [6, 171, 43000, 6450, 1],
  [5, 186, 46800, 7020, 0],
  [4, 178, 44200, 6630, 1],
  [3, 192, 48500, 7275, 0],
  [2, 201, 50600, 7590, 1],
  [1, 189, 47700, 7155, 0],
  [0, 167, 39200, 6080, 0],
];

export const dailyUsageStats: DailyUsageStat[] = rows.map(
  ([daysAgo, tasks, tokens, costRp, approvals]) => ({
    daysAgo,
    tasks,
    tokens,
    costRp,
    approvals,
  }),
);

export type PeriodSummary = {
  id: PeriodId;
  label: string;
  rangeLabel: string;
  days: number;
  tasks: number;
  tokens: number;
  costRp: number;
  approvals: number;
  avgTasksPerDay: number;
  avgCostPerDay: number;
};

/** Menjumlahkan statistik harian untuk rentang 7 atau 30 hari terakhir. */
export function summarizePeriod(id: PeriodId): PeriodSummary {
  const period = periods.find((item) => item.id === id) ?? periods[0];
  const harian = dailyUsageStats.filter((stat) => stat.daysAgo < period.days);
  const total = harian.reduce(
    (jumlah, stat) => ({
      tasks: jumlah.tasks + stat.tasks,
      tokens: jumlah.tokens + stat.tokens,
      costRp: jumlah.costRp + stat.costRp,
      approvals: jumlah.approvals + stat.approvals,
    }),
    { tasks: 0, tokens: 0, costRp: 0, approvals: 0 },
  );
  const jumlahHari = harian.length || 1;

  return {
    id: period.id,
    label: period.label,
    rangeLabel: period.rangeLabel,
    days: period.days,
    ...total,
    avgTasksPerDay: Math.round(total.tasks / jumlahHari),
    avgCostPerDay: Math.round(total.costRp / jumlahHari),
  };
}

export function formatJumlah(value: number): string {
  return value.toLocaleString('id-ID');
}

export function formatRupiah(value: number): string {
  return `Rp ${formatJumlah(value)}`;
}

export function formatToken(value: number): string {
  if (value >= 1_000_000) {
    const juta = (value / 1_000_000).toLocaleString('id-ID', {
      maximumFractionDigits: 1,
    });
    return `${juta} Jt token`;
  }
  return `${Math.round(value / 1000)}K token`;
}
