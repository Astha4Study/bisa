import { createFileRoute } from "@tanstack/react-router";
import HeroSection from "../../../pages/public/landing/HeroSection";

export const Route = createFileRoute("/_public/(landing)/")({
  component: RouteComponent,
});

function RouteComponent() {
  return <HeroSection />;
}
