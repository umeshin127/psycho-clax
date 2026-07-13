import { useEffect, useRef } from 'react';
import { UI_TEXT } from '../config/uiText';

interface FirstUseGuideProps {
  onDismiss: () => void;
}

export function FirstUseGuide({ onDismiss }: FirstUseGuideProps) {
  const dismissButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    dismissButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onDismiss();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onDismiss]);

  return (
    <div className="first-use-backdrop">
      <section
        className="first-use-guide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-use-title"
        aria-describedby="first-use-description"
      >
        <p className="eyebrow">{UI_TEXT.firstUse.eyebrow}</p>
        <h2 id="first-use-title">{UI_TEXT.firstUse.heading}</h2>
        <p id="first-use-description" className="first-use-description">
          {UI_TEXT.firstUse.description}
        </p>
        <ol>
          {UI_TEXT.firstUse.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <button
          ref={dismissButtonRef}
          type="button"
          aria-label={UI_TEXT.firstUse.closeAriaLabel}
          onClick={onDismiss}
        >
          {UI_TEXT.firstUse.dismiss}
        </button>
      </section>
    </div>
  );
}
