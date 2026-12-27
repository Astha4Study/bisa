import { createFileRoute } from '@tanstack/react-router';
import StripsTabs from '@/pages/workspace/ai-credits/StripsTabs';

export const Route = createFileRoute('/_workspace/workspace/ai-credits/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="flex flex-col gap-4">
      <StripsTabs />
    </div>
  );
}
