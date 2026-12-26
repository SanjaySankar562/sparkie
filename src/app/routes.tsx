import { lazy } from 'react';
import { Navigate, createBrowserRouter } from 'react-router';
import { AppShell } from '@/components/navigation/AppShell';
import { NotFoundPage, RouteError } from '@/components/shared/Errors';

const CookPage = lazy(() => import('@/features/cook/CookPage'));
const RecipePage = lazy(() => import('@/features/cook/RecipePage'));
const MealDbPage = lazy(() => import('@/features/cook/MealDbPage'));
const OrderPage = lazy(() => import('@/features/order/OrderPage'));
const WatchPage = lazy(() => import('@/features/watch/WatchPage'));
const YouPage = lazy(() => import('@/features/preferences/YouPage'));
const PrivacyPage = lazy(() => import('@/features/privacy/PrivacyPage'));
const SearchPage = lazy(() => import('@/features/search/SearchPage'));

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/cook" replace /> },
      { path: 'cook', element: <CookPage />, errorElement: <RouteError /> },
      { path: 'cook/recipe/:id', element: <RecipePage />, errorElement: <RouteError /> },
      { path: 'cook/meal/:id', element: <MealDbPage />, errorElement: <RouteError /> },
      { path: 'order', element: <OrderPage />, errorElement: <RouteError /> },
      { path: 'watch', element: <WatchPage />, errorElement: <RouteError /> },
      { path: 'you', element: <YouPage />, errorElement: <RouteError /> },
      { path: 'privacy', element: <PrivacyPage />, errorElement: <RouteError /> },
      { path: 'search', element: <SearchPage />, errorElement: <RouteError /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
