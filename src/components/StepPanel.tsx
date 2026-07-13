import { useState } from 'react';
import { UI_TEXT } from '../config/uiText';
import type { PlayStep } from '../domain/types';

interface StepPanelProps {
  steps: readonly PlayStep[];
  activeStepId: string;
  disabled: boolean;
  onSelect: (stepId: string) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (stepId: string, targetIndex: number) => void;
}

export function StepPanel({
  steps,
  activeStepId,
  disabled,
  onSelect,
  onAdd,
  onDuplicate,
  onDelete,
  onMove,
}: StepPanelProps) {
  const [draggedStepId, setDraggedStepId] = useState<string | null>(null);
  return (
    <section className="steps-panel" aria-labelledby="steps-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{UI_TEXT.steps.sequence}</p>
          <h2 id="steps-title">{UI_TEXT.steps.heading}</h2>
        </div>
        <button type="button" disabled={disabled} aria-label={UI_TEXT.steps.addAriaLabel} onClick={onAdd}>+</button>
      </div>
      <div className="step-panel-actions">
        <button type="button" disabled={disabled} onClick={onDuplicate}>{UI_TEXT.steps.duplicate}</button>
        <button type="button" disabled={disabled || steps.length <= 1} onClick={onDelete}>{UI_TEXT.steps.delete}</button>
      </div>
      <ol className="step-list">
        {steps.map((step, index) => {
          const active = step.id === activeStepId;
          return (
            <li
              key={step.id}
              className={`step-card${active ? ' step-card-active' : ''}`}
              draggable={!disabled}
              onDragStart={() => setDraggedStepId(step.id)}
              onDragEnd={() => setDraggedStepId(null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (draggedStepId) onMove(draggedStepId, index);
                setDraggedStepId(null);
              }}
            >
              <button type="button" className="step-select" disabled={disabled} title={UI_TEXT.steps.select} aria-pressed={active} onClick={() => onSelect(step.id)}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <span>
                  <strong>{step.name}</strong>
                  <small>{UI_TEXT.steps.durationSeconds(step.transitionDurationMs)}</small>
                </span>
              </button>
              <span className="step-order-actions">
                <button type="button" disabled={disabled || index === 0} aria-label={UI_TEXT.steps.moveUp} onClick={() => onMove(step.id, index - 1)}>↑</button>
                <button type="button" disabled={disabled || index === steps.length - 1} aria-label={UI_TEXT.steps.moveDown} onClick={() => onMove(step.id, index + 1)}>↓</button>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
