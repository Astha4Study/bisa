import { createFileRoute } from '@tanstack/react-router';
import InstalationGuideSection from '@/pages/public/download/InstalationGuideSection';
import CTASection from '@/pages/public/landing/CTASection';

export const Route = createFileRoute('/_public/(landing)/download/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <CTASection variant="download" />
      <InstalationGuideSection />
    </>
  );
}
