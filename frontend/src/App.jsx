import { Providers } from './app/providers';
import AppRoutes from './routes/app-routes';

function App() {
  return (
    <Providers>
      <AppRoutes />
    </Providers>
  );
}

export default App;
