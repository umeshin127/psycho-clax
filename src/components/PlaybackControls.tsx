import { UI_TEXT } from '../config/uiText';
import { PLAYBACK_SPEEDS } from './usePlaybackController';
import type { PlaybackStatus } from '../domain/playbackController';

interface PlaybackControlsProps {
  status: PlaybackStatus;
  speed: number;
  loop: boolean;
  currentIndex: number;
  stepCount: number;
  compact?: boolean;
  onPlayFromBeginning: () => void;
  onPlayFromCurrent: () => void;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onFirst: () => void;
  onLoopChange: (loop: boolean) => void;
  onSpeedChange: (speed: number) => void;
}

export function PlaybackControls({
  status,
  speed,
  loop,
  currentIndex,
  stepCount,
  compact = false,
  onPlayFromBeginning,
  onPlayFromCurrent,
  onTogglePlayPause,
  onStop,
  onPrevious,
  onNext,
  onFirst,
  onLoopChange,
  onSpeedChange,
}: PlaybackControlsProps) {
  const hasTransitions = stepCount > 1;
  return (
    <div className={`playback-controls${compact ? ' playback-compact' : ''}`} aria-label={UI_TEXT.playback.ariaLabel}>
      {!compact ? (
        <>
          <button type="button" disabled={!hasTransitions} onClick={onPlayFromBeginning}>{UI_TEXT.playback.playFromStart}</button>
          <button type="button" disabled={!hasTransitions} onClick={onPlayFromCurrent}>{UI_TEXT.playback.playFromCurrent}</button>
        </>
      ) : null}
      <button type="button" onClick={onFirst}>{UI_TEXT.playback.first}</button>
      <button type="button" disabled={currentIndex <= 0} onClick={onPrevious}>{UI_TEXT.playback.previous}</button>
      <button type="button" disabled={!hasTransitions} onClick={onTogglePlayPause}>
        {status === 'playing' ? UI_TEXT.playback.pause : UI_TEXT.playback.play}
      </button>
      <button type="button" disabled={status === 'stopped'} onClick={onStop}>{UI_TEXT.playback.stop}</button>
      <button type="button" disabled={currentIndex >= stepCount - 1} onClick={onNext}>{UI_TEXT.playback.next}</button>
      <span className="playback-position">{UI_TEXT.playback.position(Math.min(stepCount, currentIndex + 1), stepCount)}</span>
      <label>
        <span>{UI_TEXT.playback.speed}</span>
        <select value={speed} onChange={(event) => onSpeedChange(Number(event.target.value))}>
          {PLAYBACK_SPEEDS.map((value) => <option key={value} value={value}>{UI_TEXT.playback.speedOption(value)}</option>)}
        </select>
      </label>
      <label className="loop-toggle">
        <input type="checkbox" checked={loop} onChange={(event) => onLoopChange(event.target.checked)} />
        <span>{UI_TEXT.playback.loop}</span>
      </label>
    </div>
  );
}
