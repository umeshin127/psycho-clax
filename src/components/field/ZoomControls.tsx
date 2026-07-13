import { UI_TEXT } from '../../config/uiText';
import { BOARD_CAMERA_LIMITS } from '../../domain/field/boardCamera';

interface ZoomControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

export function ZoomControls({ zoom, onZoomIn, onZoomOut, onReset }: ZoomControlsProps) {
  return (
    <div className="zoom-controls" aria-label={UI_TEXT.zoom.ariaLabel}>
      <button
        type="button"
        aria-label={UI_TEXT.zoom.out}
        title={UI_TEXT.zoom.out}
        disabled={zoom <= BOARD_CAMERA_LIMITS.minZoom}
        onClick={onZoomOut}
      >
        −
      </button>
      <span aria-live="polite">{Math.round(zoom * 100)}%</span>
      <button
        type="button"
        aria-label={UI_TEXT.zoom.in}
        title={UI_TEXT.zoom.in}
        disabled={zoom >= BOARD_CAMERA_LIMITS.maxZoom}
        onClick={onZoomIn}
      >
        +
      </button>
      <button type="button" title={UI_TEXT.zoom.resetHelp} onClick={onReset}>
        {UI_TEXT.zoom.reset}
      </button>
    </div>
  );
}
