import { MailIcon, RefreshCwIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ButtonSecondary } from "@/components/pixel-button";
import { Card, CardHeader } from "@/components/ui/card";
import { fetchInvitationEmailTemplate } from "@/lib/auth";

export const Route = createFileRoute("/_workspace/workspace/email-template/")({
  component: RouteComponent,
});

function RouteComponent() {
  const [html, setHtml] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(true);

  const muat = useCallback(() => {
    setMemuat(true);
    setGalat(null);
    fetchInvitationEmailTemplate()
      .then((result) => setHtml(result))
      .catch((error) => {
        setGalat(error instanceof Error ? error.message : "Gagal memuat template email.");
      })
      .finally(() => setMemuat(false));
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-title text-base font-semibold text-foreground">
              Template Email Undangan Staf
            </span>
            <span className="font-sans text-sm text-muted-foreground">
              Pratinjau email undangan staf yang dikirim lewat Resend.
            </span>
          </div>
          <ButtonSecondary className="gap-2" disabled={memuat} onClick={muat} type="button">
            <RefreshCwIcon className={memuat ? "size-4 animate-spin" : "size-4"} />
            Muat ulang
          </ButtonSecondary>
        </CardHeader>
        <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5 font-label text-xs text-muted-foreground sm:px-5">
          <MailIcon className="size-3.5" />
          <span>Template otomatis memakai nama store dan tautan undangan aktif.</span>
        </div>
        {galat ? (
          <p className="border-b bg-red-50 px-4 py-3 font-sans text-sm text-red-700 sm:px-5" role="alert">
            {galat}
          </p>
        ) : null}
        <div className="bg-muted/30 p-4 sm:p-5">
          {memuat ? (
            <div className="flex min-h-[420px] items-center justify-center rounded-md border bg-card font-label text-xs text-muted-foreground">
              Memuat template…
            </div>
          ) : html ? (
            <iframe
              className="h-[720px] w-full rounded-md border bg-white shadow-sm"
              sandbox=""
              srcDoc={html}
              title="Pratinjau template email undangan staf"
            />
          ) : null}
        </div>
      </Card>
    </div>
  );
}
