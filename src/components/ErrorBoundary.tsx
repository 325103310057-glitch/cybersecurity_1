import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Database access error (${parsed.operationType || 'operation'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }
      return (
        <div className="min-h-screen bg-[#101010] text-[#F2EBDD] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#F2EBDD]/15 bg-[#191817] p-8 space-y-5">
            <h1 className="font-display text-3xl text-[#F2EBDD]">
              Session Interrupted
            </h1>
            <p className="text-sm text-[#B8B0A3] leading-relaxed">{friendly}</p>
            <button
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d8bc8b] transition-colors cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
