import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Header from '../components/header';
import Footer from '../components/newFooter';

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const admin = pathname.startsWith('/admin');
  return (
    <>
      {!admin && <Header />}
      <main><Suspense fallback={<p className="state" role="status">Loading…</p>}><Outlet /></Suspense></main>
      {!admin && <Footer />}
      <Toaster position="top-center" />
    </>
  );
}
