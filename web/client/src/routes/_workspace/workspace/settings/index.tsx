import { createFileRoute } from '@tanstack/react-router';
import AccountSummaryTabs from '@/pages/workspace/settings/AccountSummaryTabs';

export const Route = createFileRoute('/_workspace/workspace/settings/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex flex-col gap-4">
      <AccountSummaryTabs />
    </div>
  );
}
