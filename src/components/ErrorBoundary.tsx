import React from 'react';
import { DraqenorLogo } from './DraqenorLogo';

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
        <div className="min-h-dvh bg-[#080C12] text-[#F2F6F9] flex items-center justify-center p-4 sm:p-6 pt-safe pb-safe">
          <div className="max-w-lg w-full border border-[#2A3946] surface-graphite p-8 space-y-5">
            <DraqenorLogo variant="horizontal" theme="dark" showDescriptor size="sm" />
            <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#8BC7D8] pt-2">
              System Notice
            </p>
            <h1 className="font-display text-3xl text-[#F2F6F9]">
              Session Interrupted
            </h1>
            <p className="text-sm text-[#A9B8C5] leading-relaxed">{friendly}</p>
            <button
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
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
