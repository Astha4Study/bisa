import { createFileRoute, Outlet } from '@tanstack/react-router';
import Footer from '@/components/footer';
import { Header } from '@/components/header';

function PublicLayout() {
  return (
    <>
      <Header />
      <Outlet />
      <Footer />
    </>
  );
}

export const Route = createFileRoute('/_public')({
  component: PublicLayout,
});
