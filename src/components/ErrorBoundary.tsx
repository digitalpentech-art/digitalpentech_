import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#061426] text-[#EAF4FF] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#0D223A] border border-[#1B3A58] rounded-xl p-8 space-y-4">
            <h1 className="font-display text-2xl font-bold text-white">
              Something interrupted your session
            </h1>
            <p className="text-sm text-[#A8B8C9] leading-relaxed">
              We intercepted an error before it could affect your workspace. You can reload the
              application to continue safely.
            </p>
            <div className="bg-[#061426] border border-[#1B3A58] rounded-lg p-3 font-mono text-xs text-[#EF5350] break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-[#061426] bg-[#00BFFF] hover:bg-[#19C8FF] transition-colors cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
