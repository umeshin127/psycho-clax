import { UI_TEXT } from '../config/uiText';
import type { PlaybackStatus } from '../domain/playbackController';
import type { PlayStep } from '../domain/types';
import { PlaybackControls } from './PlaybackControls';

interface PresentationPanelProps {
  playTitle: string;
  step: PlayStep | undefined;
  stepIndex: number;
  stepCount: number;
  status: PlaybackStatus;
  speed: number;
  loop: boolean;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onFirst: () => void;
  onLoopChange: (loop: boolean) => void;
  onSpeedChange: (speed: number) => void;
  onToggleFullscreen: () => void;
  onExit: () => void;
}

export function PresentationPanel({
  playTitle,
  step,
  stepIndex,
  stepCount,
  status,
  speed,
  loop,
  isFullscreen,
  fullscreenSupported,
  onTogglePlayPause,
  onStop,
  onPrevious,
  onNext,
  onFirst,
  onLoopChange,
  onSpeedChange,
  onToggleFullscreen,
  onExit,
}: PresentationPanelProps) {
  return (
    <section className="presentation-panel" aria-label={UI_TEXT.header.present}>
      <div className="presentation-copy">
        <p>{playTitle}</p>
        <h2>{step?.name}</h2>
        <p className="presentation-description">
          {step?.description || UI_TEXT.presentation.noDescription}
        </p>
        <strong>{UI_TEXT.presentation.stepPosition(stepIndex + 1, stepCount)}</strong>
      </div>
      <PlaybackControls
        compact
        status={status}
        speed={speed}
        loop={loop}
        currentIndex={stepIndex}
        stepCount={stepCount}
        onPlayFromBeginning={onFirst}
        onPlayFromCurrent={onTogglePlayPause}
        onTogglePlayPause={onTogglePlayPause}
        onStop={onStop}
        onPrevious={onPrevious}
        onNext={onNext}
        onFirst={onFirst}
        onLoopChange={onLoopChange}
        onSpeedChange={onSpeedChange}
      />
      <div className="presentation-actions">
        {fullscreenSupported ? (
          <button type="button" onClick={onToggleFullscreen}>
            {isFullscreen ? UI_TEXT.presentation.exitFullscreen : UI_TEXT.presentation.fullscreen}
          </button>
        ) : null}
        <button type="button" onClick={onExit}>{UI_TEXT.presentation.exit}</button>
      </div>
    </section>
  );
}
