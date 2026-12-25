import { createFileRoute } from '@tanstack/react-router';
import AccessRights from '@/pages/workspace/policy/AccessRights';
import CriticalSecurity from '@/pages/workspace/policy/CriticalSecurity';
import GateRulesOtonom from '@/pages/workspace/policy/GateRulesOtonom';
import WorkspaceIdentity from '@/pages/workspace/policy/WorkspaceIdentity';

export const Route = createFileRoute('/_workspace/workspace/policy/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex flex-col gap-4">
      <WorkspaceIdentity />
      <GateRulesOtonom />
      <AccessRights />
      <CriticalSecurity />
    </div>
  );
}
