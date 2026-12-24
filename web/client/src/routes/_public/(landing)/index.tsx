import { createFileRoute } from "@tanstack/react-router";
import HeroSection from "@/pages/public/landing/HeroSection";
import FeatureSection from "@/pages/public/landing/FeatureSection";
import HowItWorkSection from "@/pages/public/landing/HowItWorkSection";
import CTASection from "@/pages/public/landing/CTASection";

export const Route = createFileRoute("/_public/(landing)/")({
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
