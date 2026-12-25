import { createFileRoute } from "@tanstack/react-router";
import ApprovalGateWorkspace from "@/pages/workspace/app/ApprovalGateWorkspace";
import DailyUsage from "@/pages/workspace/app/DailyUsage";
import DesktopStatus from "@/pages/workspace/app/DesktopStatus";
import RecentActivityWorkspace from "@/pages/workspace/app/RecentActivityWorkspace";
import SegmentedMetrics from "@/pages/workspace/app/SegmentedMetrics";
import { WorkspaceHero } from "@/pages/workspace/app/WorkspaceHero";

export const Route = createFileRoute("/_workspace/workspace/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex flex-col gap-4">
      <WorkspaceHero />
      <SegmentedMetrics />
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <DailyUsage />
        <DesktopStatus />
      </main>
      <ApprovalGateWorkspace />
      <RecentActivityWorkspace />
    </div>
  );
}
