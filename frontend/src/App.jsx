import { Providers } from './app/providers';

function App() {
  return (
    <Providers>
      <div className="min-h-screen bg-background text-foreground">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              UniSmart AI
            </h1>
            <p className="text-lg text-muted-foreground">
              AI-Powered University Management & Decision Support System
            </p>
            <p className="text-sm text-muted-foreground">
              Environment ready — start building!
            </p>
          </div>
        </div>
      </div>
    </Providers>
  );
}

export default App;
