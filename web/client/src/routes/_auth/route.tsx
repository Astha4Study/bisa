import { grid } from "@/lib/grid";
import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div style={grid}>
      <Outlet />
    </div>
  );
}
