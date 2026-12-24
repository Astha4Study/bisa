import { createFileRoute } from '@tanstack/react-router';
import AuditLogAndLocalFirstPrivacy from '@/pages/public/security/AuditLogAndLocalFirstPrivacy';
import RoleMatrixSection from '@/pages/public/security/RoleMatrixSection';
import SecurityHeroSection from '@/pages/public/security/SecurityHeroSection';

export const Route = createFileRoute('/_public/(landing)/security/')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <SecurityHeroSection />
      <RoleMatrixSection />
      <AuditLogAndLocalFirstPrivacy />
    </>
  );
}
