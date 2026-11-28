import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import queryClient from './query-client';
import { useAuthStore } from '../store/auth.store';
import { useThemeStore } from '../store/theme.store';
import ConfirmDialog from '../components/common/confirm-dialog';

export function Providers({ children }) {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const initializeTheme = useThemeStore((state) => state.initializeTheme);
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    initializeAuth();
    initializeTheme();
  }, [initializeAuth, initializeTheme]);

  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        {children}
        <ConfirmDialog />
        <Toaster
          theme={theme === 'dark' ? 'dark' : 'light'}
          richColors
          position="top-right"
          closeButton
          toastOptions={{
            duration: 4000,
            className: 'font-sans text-sm',
          }}
        />
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </BrowserRouter>
  );
}
