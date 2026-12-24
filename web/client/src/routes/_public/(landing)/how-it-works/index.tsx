import { createFileRoute } from '@tanstack/react-router';
import { HowItWorksHeroSection } from '@/pages/public/how-it-works/HowItWorksHeroSection';
import PlayBookSection from '@/pages/public/how-it-works/PlayBookSection';
import TimelineSection from '@/pages/public/how-it-works/TimelineSection';

export const Route = createFileRoute('/_public/(landing)/how-it-works/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <HowItWorksHeroSection />
      <TimelineSection />
      <PlayBookSection />
    </>
  );
}
