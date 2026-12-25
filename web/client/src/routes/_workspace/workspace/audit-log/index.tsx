import { createFileRoute } from '@tanstack/react-router';
import AuditSummaryStrip from '@/pages/workspace/audit-log/AuditSummaryStrip';
import AuditTrail from '@/pages/workspace/audit-log/AuditTrail';

export const Route = createFileRoute('/_workspace/workspace/audit-log/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex flex-col gap-4">
      <AuditSummaryStrip />
      <AuditTrail />
    </div>
  );
}
