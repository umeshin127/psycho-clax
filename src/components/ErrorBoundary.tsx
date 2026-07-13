import { Component, type ErrorInfo, type ReactNode } from 'react';
import { PRODUCT } from '../config/product';
import { UI_TEXT } from '../config/uiText';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

interface ApplicationErrorFallbackProps {
  onReload: () => void;
}

export function ApplicationErrorFallback({ onReload }: ApplicationErrorFallbackProps) {
  return (
    <main className="fatal-error" role="alert">
      <section>
        <p className="eyebrow">{UI_TEXT.fatalError.eyebrow}</p>
        <h1>{PRODUCT.displayName}</h1>
        <h2>{UI_TEXT.fatalError.heading}</h2>
        <p>{UI_TEXT.fatalError.description}</p>
        <button type="button" onClick={onReload}>{UI_TEXT.fatalError.reload}</button>
      </section>
    </main>
  );
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(`${PRODUCT.displayName} rendering error`, error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <ApplicationErrorFallback onReload={() => window.location.reload()} />;
    }
    return this.props.children;
  }
}
