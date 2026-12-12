import { RouterProvider } from 'react-router';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { useApplyTheme, useIsDark } from '@/hooks/useAppChrome';
import { useCloudSync } from '@/services/storage/useCloudSync';
import { router } from './routes';

export function App() {
  useApplyTheme();
  useCloudSync();
  const dark = useIsDark();
  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Toaster position="top-center" theme={dark ? 'dark' : 'light'} richColors closeButton offset={{ top: 'calc(env(safe-area-inset-top) + 12px)' }} />
    </MotionConfig>
  );
}
