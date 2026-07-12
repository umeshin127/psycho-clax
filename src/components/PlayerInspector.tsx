import { useState, type KeyboardEvent } from 'react';
import { UI_TEXT } from '../config/uiText';
import {
  PLAYER_METADATA_LIMITS,
  type PlayerMetadataDraft,
  type PlayerMetadataField,
  type PlayerMetadataValidationResult,
} from '../domain/playCommands';
import type { Player } from '../domain/types';

interface PlayerInspectorProps {
  player: Player;
  isBallCarrier: boolean;
  onCommit: (draft: PlayerMetadataDraft) => PlayerMetadataValidationResult;
  onSetBallCarrier: () => void;
  onClearBallCarrier: () => void;
}

function draftFromPlayer(player: Player): PlayerMetadataDraft {
  return {
    name: player.name,
    number: player.number,
    positionLabel: player.positionLabel,
  };
}

export function PlayerInspector({
  player,
  isBallCarrier,
  onCommit,
  onSetBallCarrier,
  onClearBallCarrier,
}: PlayerInspectorProps) {
  const [draft, setDraft] = useState<PlayerMetadataDraft>(() => draftFromPlayer(player));
  const [errors, setErrors] = useState<Partial<Record<PlayerMetadataField, string>>>({});

  const commitField = (field: PlayerMetadataField) => {
    const candidate: PlayerMetadataDraft = {
      name: field === 'name' ? draft.name : player.name,
      number: field === 'number' ? draft.number : player.number,
      positionLabel:
        field === 'positionLabel' ? draft.positionLabel : player.positionLabel,
    };
    const result = onCommit(candidate);
    if (!result.ok) {
      setErrors((current) => ({
        ...current,
        [result.field]: UI_TEXT.inspector.errors[result.code],
      }));
      return;
    }
    setErrors((current) => ({ ...current, [field]: '' }));
    setDraft(result.value);
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    field: PlayerMetadataField,
  ) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setDraft((current) => ({ ...current, [field]: player[field] }));
      setErrors((current) => ({ ...current, [field]: '' }));
    }
  };

  return (
    <section className="inspector-panel" aria-labelledby="inspector-title">
      <div className="inspector-heading">
        <p className="eyebrow">{UI_TEXT.inspector.eyebrow}</p>
        <h2 id="inspector-title">{UI_TEXT.inspector.heading}</h2>
      </div>
      <div className="inspector-fields">
        <label>
          <span>{UI_TEXT.inspector.name}</span>
          <input
            value={draft.name}
            maxLength={PLAYER_METADATA_LIMITS.nameMaxLength}
            onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
            onBlur={() => commitField('name')}
            onKeyDown={(event) => handleKeyDown(event, 'name')}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name ? <small className="field-error">{errors.name}</small> : null}
        </label>
        <label>
          <span>{UI_TEXT.inspector.number}</span>
          <input
            value={draft.number}
            inputMode="numeric"
            maxLength={2}
            onChange={(event) => setDraft((current) => ({ ...current, number: event.target.value }))}
            onBlur={() => commitField('number')}
            onKeyDown={(event) => handleKeyDown(event, 'number')}
            aria-invalid={Boolean(errors.number)}
          />
          {errors.number ? <small className="field-error">{errors.number}</small> : null}
        </label>
        <label>
          <span>{UI_TEXT.inspector.position}</span>
          <input
            value={draft.positionLabel}
            maxLength={PLAYER_METADATA_LIMITS.positionMaxLength}
            onChange={(event) =>
              setDraft((current) => ({ ...current, positionLabel: event.target.value }))
            }
            onBlur={() => commitField('positionLabel')}
            onKeyDown={(event) => handleKeyDown(event, 'positionLabel')}
            aria-invalid={Boolean(errors.positionLabel)}
          />
          {errors.positionLabel ? (
            <small className="field-error">{errors.positionLabel}</small>
          ) : null}
        </label>
      </div>
      <button
        type="button"
        className={isBallCarrier ? 'ball-action ball-action-remove' : 'ball-action'}
        onClick={isBallCarrier ? onClearBallCarrier : onSetBallCarrier}
      >
        {isBallCarrier ? UI_TEXT.inspector.removeBall : UI_TEXT.inspector.giveBall}
      </button>
      <p className="inspector-help">{UI_TEXT.inspector.commitHelp}</p>
    </section>
  );
}
