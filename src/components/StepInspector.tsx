import { useState } from 'react';
import { UI_TEXT } from '../config/uiText';
import type {
  StepDetailsDraft,
  StepDetailsErrorCode,
  StepDetailsValidationResult,
} from '../domain/stepCommands';
import { STEP_LIMITS } from '../domain/stepCommands';
import type { PlayStep } from '../domain/types';

interface StepInspectorProps {
  step: PlayStep;
  disabled: boolean;
  onCommit: (draft: StepDetailsDraft) => StepDetailsValidationResult;
}

export function StepInspector({ step, disabled, onCommit }: StepInspectorProps) {
  const [name, setName] = useState(step.name);
  const [description, setDescription] = useState(step.description);
  const [duration, setDuration] = useState(String(step.transitionDurationMs));
  const [error, setError] = useState<StepDetailsErrorCode | null>(null);

  const reset = () => {
    setName(step.name);
    setDescription(step.description);
    setDuration(String(step.transitionDurationMs));
    setError(null);
  };
  const commit = () => {
    if (disabled) {
      reset();
      return;
    }
    const result = onCommit({
      name,
      description,
      transitionDurationMs: Number(duration),
    });
    if (!result.ok) {
      setError(result.code);
      return;
    }
    setName(result.value.name);
    setDescription(result.value.description);
    setDuration(String(result.value.transitionDurationMs));
    setError(null);
  };
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      reset();
    } else if (event.key === 'Enter' && event.currentTarget instanceof HTMLInputElement) {
      event.preventDefault();
      event.currentTarget.blur();
    }
  };

  return (
    <section className="inspector-panel step-inspector" aria-labelledby="step-inspector-title">
      <div className="inspector-heading">
        <p className="eyebrow">{UI_TEXT.steps.sequence}</p>
        <h2 id="step-inspector-title">{UI_TEXT.steps.details}</h2>
      </div>
      <fieldset disabled={disabled}>
        <label>
          <span>{UI_TEXT.steps.name}</span>
          <input value={name} onChange={(event) => setName(event.target.value)} onBlur={commit} onKeyDown={handleKeyDown} />
        </label>
        <label>
          <span>{UI_TEXT.steps.description}</span>
          <textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} onBlur={commit} onKeyDown={handleKeyDown} />
        </label>
        <label>
          <span>{UI_TEXT.steps.transition}</span>
          <input type="number" min={STEP_LIMITS.transitionMinMs} max={STEP_LIMITS.transitionMaxMs} step={100} value={duration} onChange={(event) => setDuration(event.target.value)} onBlur={commit} onKeyDown={handleKeyDown} />
        </label>
      </fieldset>
      {error ? <p className="field-error" role="alert">{UI_TEXT.steps.errors[error]}</p> : null}
      <p className="inspector-help">{UI_TEXT.steps.commitHelp}</p>
    </section>
  );
}
