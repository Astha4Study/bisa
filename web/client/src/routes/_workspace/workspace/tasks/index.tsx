import { createFileRoute } from "@tanstack/react-router";
import { getSession } from "@/lib/auth";

export const Route = createFileRoute("/_workspace/workspace/tasks/")({
  component: RouteComponent,
});

function RouteComponent() {
  const session = getSession();
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border bg-card p-5 shadow-sm">
        <h1 className="font-title text-xl font-semibold text-foreground">Tugas Saya</h1>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          Halo {session?.user.name ?? "Staff"}, belum ada tugas untuk Anda saat ini.
        </p>
      </div>
    </div>
  );
}
