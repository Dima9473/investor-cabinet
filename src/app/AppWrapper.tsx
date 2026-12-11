import { createBrowserRouter, RouterProvider } from 'react-router';

import { AuthProvider } from 'features/auth';
import { QueryClientProvider } from './providers/QueryClientProvider';
import AppRoutes from './routes';

const baseUrl = import.meta.env.BASE_URL;
const basename = baseUrl === '/' ? undefined : baseUrl.replace(/\/$/, '');
const router = createBrowserRouter(AppRoutes, { basename });

function AppWrapper() {
  return (
    <QueryClientProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default AppWrapper;
