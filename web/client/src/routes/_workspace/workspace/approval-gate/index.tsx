import { createFileRoute } from '@tanstack/react-router';
import ApprovalGate from '@/pages/workspace/approval-gate/ApprovalGate';
import GateOtomation from '@/pages/workspace/approval-gate/GateOtomation';

export const Route = createFileRoute('/_workspace/workspace/approval-gate/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex flex-col gap-4">
      <ApprovalGate />
      <GateOtomation />
    </div>
  );
}
