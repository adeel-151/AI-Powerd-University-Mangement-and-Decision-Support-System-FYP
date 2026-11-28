import { Component } from 'react';
import { ShieldAlert, RefreshCw, Home } from 'lucide-react';

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('UniSmart UI Boundary caught error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
          <div className="w-full max-w-lg bento-card p-8 space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/12 border border-rose-500/25 text-rose-500 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-extrabold text-foreground">
                Unexpected Interface Interruption
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                A rendering exception occurred in this portal module. Your session and database records remain safe.
              </p>
            </div>

            {this.state.error?.message && (
              <div className="p-3 rounded-xl bg-secondary border border-border text-left text-xs font-mono text-rose-500 overflow-x-auto">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button type="button" onClick={this.handleGoHome} className="btn-secondary !px-4 !py-2">
                <Home className="w-4 h-4" />
                <span>Return to Dashboard</span>
              </button>
              <button type="button" onClick={this.handleReload} className="btn-primary !px-4 !py-2">
                <RefreshCw className="w-4 h-4" />
                <span>Reload Portal</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
