import { createFileRoute } from '@tanstack/react-router';
import CTASection from '@/pages/public/landing/CTASection';
import FeatureSection from '@/pages/public/landing/FeatureSection';
import HeroSection from '@/pages/public/landing/HeroSection';
import HowItWorkSection from '@/pages/public/landing/HowItWorkSection';

export const Route = createFileRoute('/_public/(landing)/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <HeroSection />
      <FeatureSection />
      <HowItWorkSection />
      <CTASection />
    </>
  );
}
