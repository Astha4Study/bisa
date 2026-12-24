import { createFileRoute } from '@tanstack/react-router';
import { FeaturesHeroSection } from '@/pages/public/features/FeaturesHeroSection';
import IntegrationSection from '@/pages/public/features/IntegrationSection';
import FeatureSection from '@/pages/public/landing/FeatureSection';

export const Route = createFileRoute('/_public/(landing)/features/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <FeaturesHeroSection />
      <FeatureSection />
      <IntegrationSection />
    </>
  );
}
