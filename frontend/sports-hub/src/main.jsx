import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import PageError from '../components/PageError';
import SignedIn from '../components/SignedIn';
import Layout from './layout';
import Home from '../components/home';
import NotFound from '../components/NotFound';
import './index.css';

const pages = {
  '/sports-clubs': lazy(() => import('../components/sports-clubs')),
  '/club-details/:name': lazy(() => import('../components/club-details')),
  '/calender': lazy(() => import('../components/calender')),
  '/result': lazy(() => import('../components/result')),
  '/livesports': lazy(() => import('../components/livesports')),
  '/gamepage': lazy(() => import('../components/gamepage')),
  '/turf': lazy(() => import('../components/turf')),
  '/blog': lazy(() => import('../components/blog')),
  '/blog/:id': lazy(() => import('../components/story')),
  '/table': lazy(() => import('../components/table')),
  '/search': lazy(() => import('../components/search')),
  '/contact': lazy(() => import('../components/contact')),
  '/privacy': lazy(() => import('../components/privacy')),
  '/gallery': lazy(() => import('../components/gallery')),
  '/reviews': lazy(() => import('../components/reviews')),
  '/aboutus': lazy(() => import('../components/aboutus')),
  '/chatbot': lazy(() => import('../components/SportsBot')),
  '/login': lazy(() => import('../components/login')),
  '/register': lazy(() => import('../components/register')),
  '/verify-otp': lazy(() => import('../components/OTPVerification')),
  '/reset-password': lazy(() => import('../components/ResetPassword')),
  '/payment/PaymentSuccess': lazy(() => import('../components/payment/PaymentSuccess')),
  '/payment/PaymentFailed': lazy(() => import('../components/payment/PaymentFailed'))
};
const Profile = lazy(() => import('../components/profile'));
const AdminDashboard = lazy(() => import('../components/admin/Dashboard'));

const router = createBrowserRouter([{
  path: '/',
  element: <Layout />,
  errorElement: <PageError />,
  children: [
    { index: true, element: <Home /> },
    ...Object.entries(pages).map(([path, Page]) => ({ path, element: <Page /> })),
    { path: '/profile', element: <SignedIn><Profile /></SignedIn> },
    { path: '/admin', element: <SignedIn><AdminDashboard /></SignedIn> },
    { path: '*', element: <NotFound /> }
  ]
}]);

createRoot(document.getElementById('root')).render(
  <StrictMode><AuthProvider><RouterProvider router={router} /></AuthProvider></StrictMode>
);
