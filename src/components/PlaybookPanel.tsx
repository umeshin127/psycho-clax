import { useRef, useState } from 'react';
import { UI_TEXT } from '../config/uiText';
import type { PlayTitleValidationResult } from '../domain/playbook';
import type { Play } from '../domain/types';

interface PlaybookPanelProps {
  plays: readonly Play[];
  activePlayId: string;
  disabled: boolean;
  onSelect: (playId: string) => void;
  onCreate: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onRename: (title: string) => PlayTitleValidationResult;
  onExportPlay: () => void;
  onExportPlaybook: () => void;
  onExportPng: () => void;
  onImport: (file: File) => Promise<void>;
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return UI_TEXT.playbook.unknownDate;
  return new Intl.DateTimeFormat('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function PlaybookPanel({
  plays,
  activePlayId,
  disabled,
  onSelect,
  onCreate,
  onDuplicate,
  onDelete,
  onRename,
  onExportPlay,
  onExportPlaybook,
  onExportPng,
  onImport,
}: PlaybookPanelProps) {
  const activePlay = plays.find((play) => play.id === activePlayId) ?? plays[0];
  const [title, setTitle] = useState(activePlay?.title ?? '');
  const [titleError, setTitleError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const resetTitle = () => {
    setTitle(activePlay?.title ?? '');
    setTitleError(null);
  };
  const commitTitle = () => {
    if (disabled) {
      resetTitle();
      return;
    }
    const result = onRename(title);
    if (!result.ok) {
      setTitleError(UI_TEXT.playbook.titleErrors[result.code]);
      return;
    }
    setTitle(result.value);
    setTitleError(null);
  };

  return (
    <section id="playbook-panel" className="playbook-panel" aria-labelledby="playbook-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{UI_TEXT.product.tagline}</p>
          <h2 id="playbook-title">{UI_TEXT.playbook.heading}</h2>
        </div>
        <button type="button" disabled={disabled} onClick={onCreate}>{UI_TEXT.playbook.newPlay}</button>
      </div>
      {activePlay ? (
        <label className="play-title-editor">
          <span>{UI_TEXT.playbook.rename}</span>
          <input
            value={title}
            disabled={disabled}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={commitTitle}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                resetTitle();
              } else if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
          {titleError ? <small className="field-error">{titleError}</small> : null}
        </label>
      ) : null}
      <ul className="play-list">
        {plays.map((play) => (
          <li key={play.id}>
            <button
              type="button"
              className={play.id === activePlayId ? 'play-list-active' : undefined}
              aria-pressed={play.id === activePlayId}
              disabled={disabled}
              onClick={() => onSelect(play.id)}
            >
              <strong>{play.title || UI_TEXT.playbook.emptyFallback}</strong>
              <span>{UI_TEXT.playbook.steps(play.steps.length)}</span>
              <small>{UI_TEXT.playbook.updatedAt} {formatUpdatedAt(play.updatedAt)}</small>
            </button>
          </li>
        ))}
      </ul>
      <div className="playbook-actions">
        <button type="button" disabled={disabled} onClick={onDuplicate}>{UI_TEXT.playbook.duplicate}</button>
        <button type="button" disabled={disabled || plays.length <= 1} onClick={onDelete}>{UI_TEXT.playbook.delete}</button>
        <button type="button" onClick={onExportPlay}>{UI_TEXT.playbook.exportPlay}</button>
        <button type="button" onClick={onExportPlaybook}>{UI_TEXT.playbook.exportPlaybook}</button>
        <button type="button" onClick={onExportPng}>{UI_TEXT.playbook.exportPng}</button>
        <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()}>{UI_TEXT.playbook.import}</button>
      </div>
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        disabled={disabled}
        accept="application/json,.json"
        aria-label={UI_TEXT.playbook.importAriaLabel}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void onImport(file);
        }}
      />
    </section>
  );
}
