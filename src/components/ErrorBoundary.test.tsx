import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { UI_TEXT } from '../config/uiText';
import { ApplicationErrorFallback, ErrorBoundary } from './ErrorBoundary';

describe('ErrorBoundary', () => {
  it('enters the fallback state after a descendant error', () => {
    expect(ErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true });
  });

  it('renders a localized recovery message', () => {
    const markup = renderToStaticMarkup(
      <ApplicationErrorFallback onReload={vi.fn()} />,
    );

    expect(markup).toContain(UI_TEXT.fatalError.heading);
    expect(markup).toContain(UI_TEXT.fatalError.reload);
  });
});
