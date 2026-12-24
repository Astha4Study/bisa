import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Header } from "@/components/header";

function PublicLayout() {
  return (
    <>
      <Header />
      <Outlet />
    </>
  );
}

export const Route = createFileRoute("/_public")({
  component: PublicLayout,
});
