import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050507] text-neutral-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-neutral-800 bg-[#0C0C10] p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-orange-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-base font-display font-semibold">Something went wrong</h1>
            </div>
            <p className="text-xs text-neutral-300 leading-relaxed">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-orange-500 text-black hover:bg-orange-400 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reload Platform
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
