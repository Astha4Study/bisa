import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('size-8 shrink-0', className)}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="4"
        fill="#2563EB"
        stroke="#0F172A"
        strokeWidth="2"
      />
      <rect x="9" y="9" width="4" height="4" fill="#FFFFFF" />
      <rect x="14" y="9" width="4" height="4" fill="#FFFFFF" />
      <rect x="19" y="9" width="4" height="4" fill="#FFFFFF" />
      <rect x="9" y="14" width="4" height="4" fill="#FFFFFF" />
      <rect x="14" y="14" width="4" height="4" fill="#10B981" />
      <rect x="19" y="14" width="4" height="4" fill="#F59E0B" />
      <rect x="9" y="19" width="4" height="4" fill="#FFFFFF" />
      <rect x="14" y="19" width="4" height="4" fill="#FFFFFF" />
      <rect x="19" y="19" width="4" height="4" fill="#FFFFFF" />
    </svg>
  );
}
