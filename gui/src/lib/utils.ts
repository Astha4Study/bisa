import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format angka rupiah dengan pemisah ribuan titik, mis. 25000 → "Rp 25.000". */
export function formatRupiah(value: number): string {
  const whole = Math.round(value);
  return `Rp ${whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}
