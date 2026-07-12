import { UI_TEXT } from '../../config/uiText';
import type { FieldView } from '../../domain/types';

interface FieldViewControlsProps {
  value: FieldView;
  onChange: (view: FieldView) => void;
}

const FIELD_VIEWS: readonly FieldView[] = ['full', 'offense-half', 'defense-half'];

export function FieldViewControls({ value, onChange }: FieldViewControlsProps) {
  return (
    <div className="field-view-controls" role="group" aria-label={UI_TEXT.field.viewControlLabel}>
      {FIELD_VIEWS.map((view) => (
        <button
          key={view}
          type="button"
          className={value === view ? 'field-view-active' : undefined}
          aria-pressed={value === view}
          onClick={() => onChange(view)}
        >
          {UI_TEXT.field.views[view]}
        </button>
      ))}
    </div>
  );
}
