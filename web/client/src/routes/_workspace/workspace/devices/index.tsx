import { createFileRoute } from '@tanstack/react-router';
import SignedDevices from '@/pages/workspace/devices/SignedDevices';

export const Route = createFileRoute('/_workspace/workspace/devices/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex flex-col gap-4">
      <SignedDevices />
    </div>
  );
}
