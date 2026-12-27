import { AiCreditsSkeleton } from './ai-credits-skeleton';
import { ApprovalGateSkeleton } from './approval-gate-skeleton';
import { AuditLogSkeleton } from './audit-log-skeleton';
import { DesktopSyncSkeleton } from './desktop-sync-skeleton';
import { WorkspaceOverviewSkeleton } from './overview-skeleton';
import { PolicySkeleton } from './policy-skeleton';
import { SettingsSkeleton } from './settings-skeleton';
import { TasksSkeleton } from './tasks-skeleton';

/** Memilih skeleton yang bentuknya sama dengan halaman aktif di dalam workspace. */
export function WorkspacePageSkeleton({ pathname }: { pathname?: string }) {
  if (pathname?.startsWith('/workspace/ai-credits'))
    return <AiCreditsSkeleton />;
  if (pathname?.startsWith('/workspace/approval-gate'))
    return <ApprovalGateSkeleton />;
  if (pathname?.startsWith('/workspace/audit-log')) return <AuditLogSkeleton />;
  if (pathname?.startsWith('/workspace/desktop-sync'))
    return <DesktopSyncSkeleton />;
  if (pathname?.startsWith('/workspace/policy')) return <PolicySkeleton />;
  if (pathname?.startsWith('/workspace/settings')) return <SettingsSkeleton />;
  if (pathname?.startsWith('/workspace/tasks')) return <TasksSkeleton />;
  return <WorkspaceOverviewSkeleton />;
}
