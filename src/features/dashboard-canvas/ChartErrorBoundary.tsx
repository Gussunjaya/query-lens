'use client';

import * as React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ChartErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
  children: React.ReactNode;
}

interface ChartErrorBoundaryState {
  hasError: boolean;
}

export class ChartErrorBoundary extends React.Component<
  ChartErrorBoundaryProps,
  ChartErrorBoundaryState
> {
  constructor(props: ChartErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ChartErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    // Error is intentionally contained within this card boundary.
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[180px] flex-col items-center justify-center rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 text-center"
        >
          <AlertTriangle className="h-5 w-5 text-[var(--warning)]" aria-hidden="true" />
          <p className="mt-2 text-xs font-semibold text-[var(--text-primary)]">{this.props.title}</p>
          <p className="mt-1 max-w-xs text-[11px] text-[var(--text-secondary)]">
            {this.props.description}
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={this.handleRetry}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{this.props.retryLabel}</span>
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
