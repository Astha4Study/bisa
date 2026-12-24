import InstalationGuideSection from "@/pages/public/download/InstalationGuideSection";
import CTASection from "@/pages/public/landing/CTASection";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_public/(landing)/download/")({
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
