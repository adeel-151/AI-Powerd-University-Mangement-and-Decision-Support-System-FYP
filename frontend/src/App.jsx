import { Providers } from './app/providers';
import AppRoutes from './routes/app-routes';
import AppErrorBoundary from './components/common/error-boundary';

function App() {
  return (
    <AppErrorBoundary>
      <Providers>
        <AppRoutes />
      </Providers>
    </AppErrorBoundary>
  );
}

export default App;
