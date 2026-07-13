import type { FieldViewport, StagePoint, StageRect } from './fieldViewport';

export interface BoardCamera {
  zoom: number;
  pan: StagePoint;
}

export const BOARD_CAMERA_LIMITS = {
  minZoom: 1,
  maxZoom: 4,
  wheelFactor: 1.12,
  buttonFactor: 1.25,
} as const;

export const RESET_BOARD_CAMERA: BoardCamera = { zoom: 1, pan: { x: 0, y: 0 } };

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return BOARD_CAMERA_LIMITS.minZoom;
  return Math.min(BOARD_CAMERA_LIMITS.maxZoom, Math.max(BOARD_CAMERA_LIMITS.minZoom, zoom));
}

export function clampPan(pan: StagePoint, frame: StageRect, zoom: number): StagePoint {
  const safeZoom = clampZoom(zoom);
  const minX = frame.width * (1 - safeZoom);
  const minY = frame.height * (1 - safeZoom);
  return {
    x: Math.min(0, Math.max(minX, Number.isFinite(pan.x) ? pan.x : 0)),
    y: Math.min(0, Math.max(minY, Number.isFinite(pan.y) ? pan.y : 0)),
  };
}

export function normalizeCamera(camera: BoardCamera, frame: StageRect): BoardCamera {
  const zoom = clampZoom(camera.zoom);
  return { zoom, pan: clampPan(camera.pan, frame, zoom) };
}

export function zoomCameraAtPoint(
  camera: BoardCamera,
  requestedZoom: number,
  pointer: StagePoint,
  frame: StageRect,
): BoardCamera {
  const current = normalizeCamera(camera, frame);
  const zoom = clampZoom(requestedZoom);
  const fieldX = (pointer.x - frame.x - current.pan.x) / current.zoom;
  const fieldY = (pointer.y - frame.y - current.pan.y) / current.zoom;
  return normalizeCamera(
    {
      zoom,
      pan: {
        x: pointer.x - frame.x - fieldX * zoom,
        y: pointer.y - frame.y - fieldY * zoom,
      },
    },
    frame,
  );
}

export function panCameraBy(
  camera: BoardCamera,
  delta: StagePoint,
  frame: StageRect,
): BoardCamera {
  return normalizeCamera(
    { zoom: camera.zoom, pan: { x: camera.pan.x + delta.x, y: camera.pan.y + delta.y } },
    frame,
  );
}

export function applyCameraToViewport(
  viewport: FieldViewport,
  camera: BoardCamera,
): FieldViewport {
  const normalized = normalizeCamera(camera, viewport.fieldRect);
  return {
    ...viewport,
    fieldRect: {
      x: viewport.fieldRect.x + normalized.pan.x,
      y: viewport.fieldRect.y + normalized.pan.y,
      width: viewport.fieldRect.width * normalized.zoom,
      height: viewport.fieldRect.height * normalized.zoom,
    },
  };
}

export function stageDeltaToNormalized(
  delta: StagePoint,
  viewport: FieldViewport,
): StagePoint {
  return {
    x: (delta.x / viewport.fieldRect.width) * (viewport.bounds.maxX - viewport.bounds.minX),
    y: (delta.y / viewport.fieldRect.height) * (viewport.bounds.maxY - viewport.bounds.minY),
  };
}
