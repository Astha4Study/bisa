import { createFileRoute } from '@tanstack/react-router';
import DemoHeroSection from '@/pages/public/demo/DemoHeroSection';
import MultiAgentWorkspaceSection from '@/pages/public/demo/MultiAgentWorkspaceSection';

export const Route = createFileRoute('/_public/(landing)/demo/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <DemoHeroSection />
      <MultiAgentWorkspaceSection />
    </>
  );
}
