import { describe, expect, it } from 'vitest';
import {
  applyCameraToViewport,
  BOARD_CAMERA_LIMITS,
  clampPan,
  clampZoom,
  panCameraBy,
  zoomCameraAtPoint,
} from './boardCamera';
import {
  createFieldViewport,
  FIELD_VIEW_BOUNDS,
  normalizedToStage,
  stageToNormalized,
} from './fieldViewport';

const FRAME = { x: 20, y: 30, width: 800, height: 400 };

describe('board camera', () => {
  it('clamps zoom and pan to safe ranges', () => {
    expect(clampZoom(0.1)).toBe(BOARD_CAMERA_LIMITS.minZoom);
    expect(clampZoom(99)).toBe(BOARD_CAMERA_LIMITS.maxZoom);
    expect(clampPan({ x: -5000, y: 200 }, FRAME, 2)).toEqual({ x: -800, y: 0 });
  });

  it('keeps the field point below the cursor stable while zooming', () => {
    const pointer = { x: 300, y: 200 };
    const camera = zoomCameraAtPoint({ zoom: 1, pan: { x: 0, y: 0 } }, 2, pointer, FRAME);
    const fieldXBefore = pointer.x - FRAME.x;
    const fieldXAfter = (pointer.x - FRAME.x - camera.pan.x) / camera.zoom;
    const fieldYBefore = pointer.y - FRAME.y;
    const fieldYAfter = (pointer.y - FRAME.y - camera.pan.y) / camera.zoom;

    expect(fieldXAfter).toBeCloseTo(fieldXBefore);
    expect(fieldYAfter).toBeCloseTo(fieldYBefore);
  });

  it('limits repeated pan and round-trips coordinates after zoom and pan', () => {
    const base = createFieldViewport(
      { width: 1000, height: 600 },
      { top: 20, right: 20, bottom: 20, left: 20 },
      FIELD_VIEW_BOUNDS['offense-half'],
    );
    const zoomed = zoomCameraAtPoint(
      { zoom: 1, pan: { x: 0, y: 0 } },
      2.5,
      { x: base.fieldRect.x + 100, y: base.fieldRect.y + 100 },
      base.fieldRect,
    );
    const panned = panCameraBy(zoomed, { x: -5000, y: 5000 }, base.fieldRect);
    const viewport = applyCameraToViewport(base, panned);
    const point = { x: 0.72, y: 0.36 };

    expect(panned.pan.x).toBeGreaterThanOrEqual(base.fieldRect.width * (1 - panned.zoom));
    expect(panned.pan.y).toBe(0);
    const roundTrip = stageToNormalized(normalizedToStage(point, viewport), viewport);
    expect(roundTrip.x).toBeCloseTo(point.x);
    expect(roundTrip.y).toBeCloseTo(point.y);
  });
});
