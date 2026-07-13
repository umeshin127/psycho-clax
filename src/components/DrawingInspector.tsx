import { useRef, useState } from 'react';
import { UI_TEXT } from '../config/uiText';
import type { DrawingStyle } from '../domain/drawingGeometry';
import type { DrawingObject, NormalizedPoint } from '../domain/types';

const COLOR_PRESETS = [
  { value: '#ff6ec7', label: UI_TEXT.drawingInspector.colors.magenta },
  { value: '#ff8a3d', label: UI_TEXT.drawingInspector.colors.orange },
  { value: '#ff5d5d', label: UI_TEXT.drawingInspector.colors.red },
  { value: '#b794ff', label: UI_TEXT.drawingInspector.colors.violet },
  { value: '#ffffff', label: UI_TEXT.drawingInspector.colors.white },
] as const;

const WIDTH_PRESETS = [
  { value: 0.004, label: UI_TEXT.drawingInspector.widths.thin },
  { value: 0.006, label: UI_TEXT.drawingInspector.widths.normal },
  { value: 0.011, label: UI_TEXT.drawingInspector.widths.thick },
] as const;

const FILL_PRESETS = [
  { value: 0, label: UI_TEXT.drawingInspector.fills.none },
  { value: 0.18, label: UI_TEXT.drawingInspector.fills.light },
  { value: 0.35, label: UI_TEXT.drawingInspector.fills.strong },
] as const;

const FONT_PRESETS = [
  { value: 0.032, label: UI_TEXT.drawingInspector.fontSizes.small },
  { value: 0.045, label: UI_TEXT.drawingInspector.fontSizes.medium },
  { value: 0.068, label: UI_TEXT.drawingInspector.fontSizes.large },
] as const;

function drawingTypeLabel(drawing: DrawingObject): string {
  if (drawing.type === 'arrow') return UI_TEXT.drawingInspector.types[drawing.arrowKind];
  if (drawing.type === 'line') return UI_TEXT.drawingInspector.types.pick;
  return UI_TEXT.drawingInspector.types[drawing.type];
}

interface DrawingInspectorProps {
  drawing: DrawingObject | null;
  pendingTextPosition: NormalizedPoint | null;
  defaultStyle: DrawingStyle;
  onStyleChange: (patch: Partial<DrawingStyle>) => void;
  onTextCommit: (text: string) => void;
  onTextCancel: () => void;
  onDelete: () => void;
}

export function DrawingInspector({
  drawing,
  pendingTextPosition,
  defaultStyle,
  onStyleChange,
  onTextCommit,
  onTextCancel,
  onDelete,
}: DrawingInspectorProps) {
  const isPendingText = pendingTextPosition !== null;
  const textDrawing = drawing?.type === 'text' ? drawing : null;
  const [textDraft, setTextDraft] = useState(textDrawing?.text ?? '');
  const didFinishText = useRef(false);

  const commitText = () => {
    if (didFinishText.current) return;
    didFinishText.current = true;
    if (textDraft.trim().length === 0) {
      if (isPendingText) onTextCancel();
      else if (textDrawing) onDelete();
      return;
    }
    onTextCommit(textDraft);
  };

  const color = drawing?.color ?? defaultStyle.color;
  const strokeWidth = drawing && drawing.type !== 'text' ? drawing.strokeWidth : defaultStyle.strokeWidth;
  const fillOpacity = drawing?.type === 'ellipse' || drawing?.type === 'rectangle'
    ? drawing.fillOpacity ?? defaultStyle.fillOpacity
    : defaultStyle.fillOpacity;
  const fontSize = textDrawing?.fontSize ?? defaultStyle.fontSize;

  return (
    <section className="inspector-panel drawing-inspector" aria-labelledby="drawing-inspector-title">
      <div className="inspector-heading">
        <p className="eyebrow">{UI_TEXT.drawingInspector.eyebrow}</p>
        <h2 id="drawing-inspector-title">
          {isPendingText ? UI_TEXT.drawingInspector.newTextHeading : UI_TEXT.drawingInspector.heading}
        </h2>
      </div>

      {drawing ? (
        <p className="drawing-type">
          <span>{UI_TEXT.drawingInspector.type}</span>
          <strong>{drawingTypeLabel(drawing)}</strong>
        </p>
      ) : null}

      {isPendingText || textDrawing ? (
        <label className="drawing-text-field">
          <span>{UI_TEXT.drawingInspector.text}</span>
          <textarea
            autoFocus
            value={textDraft}
            rows={4}
            onChange={(event) => setTextDraft(event.target.value)}
            onBlur={commitText}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                didFinishText.current = true;
                setTextDraft(textDrawing?.text ?? '');
                onTextCancel();
              } else if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                commitText();
              }
            }}
          />
          <small>{UI_TEXT.drawingInspector.commitHelp}</small>
        </label>
      ) : null}

      <fieldset className="style-fieldset">
        <legend>{UI_TEXT.drawingInspector.color}</legend>
        <div className="color-presets">
          {COLOR_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              className={color === preset.value ? 'style-active' : undefined}
              aria-label={preset.label}
              aria-pressed={color === preset.value}
              title={preset.label}
              style={{ '--preset-color': preset.value } as React.CSSProperties}
              onClick={() => onStyleChange({ color: preset.value })}
            />
          ))}
        </div>
      </fieldset>

      {!textDrawing && !isPendingText ? (
        <label className="style-select">
          <span>{UI_TEXT.drawingInspector.strokeWidth}</span>
          <select value={strokeWidth} onChange={(event) => onStyleChange({ strokeWidth: Number(event.target.value) })}>
            {WIDTH_PRESETS.map((preset) => <option key={preset.value} value={preset.value}>{preset.label}</option>)}
          </select>
        </label>
      ) : null}

      {drawing?.type === 'ellipse' || drawing?.type === 'rectangle' ? (
        <label className="style-select">
          <span>{UI_TEXT.drawingInspector.fillOpacity}</span>
          <select value={fillOpacity} onChange={(event) => onStyleChange({ fillOpacity: Number(event.target.value) })}>
            {FILL_PRESETS.map((preset) => <option key={preset.value} value={preset.value}>{preset.label}</option>)}
          </select>
        </label>
      ) : null}

      {textDrawing || isPendingText ? (
        <label className="style-select">
          <span>{UI_TEXT.drawingInspector.fontSize}</span>
          <select value={fontSize} onChange={(event) => onStyleChange({ fontSize: Number(event.target.value) })}>
            {FONT_PRESETS.map((preset) => <option key={preset.value} value={preset.value}>{preset.label}</option>)}
          </select>
        </label>
      ) : null}

      {drawing ? (
        <button type="button" className="delete-drawing" onClick={onDelete}>
          {UI_TEXT.drawingInspector.delete}
        </button>
      ) : null}
      <p className="inspector-help">{UI_TEXT.drawingInspector.styleHelp}</p>
    </section>
  );
}
