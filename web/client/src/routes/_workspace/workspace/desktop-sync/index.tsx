import { createFileRoute } from '@tanstack/react-router';
import DesktopAgentBridge from '@/pages/workspace/desktop-sync/DesktopAgentBridge';
import FolderMapping from '@/pages/workspace/desktop-sync/FolderMapping';
import RecentSync from '@/pages/workspace/desktop-sync/RecentSync';
import TelemetryStrip from '@/pages/workspace/desktop-sync/TelemetryStrip';

export const Route = createFileRoute('/_workspace/workspace/desktop-sync/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex flex-col gap-4">
      <TelemetryStrip />
      <DesktopAgentBridge />
      <FolderMapping />
      <RecentSync />
    </div>
  );
}
