import { generateDodgeWave } from '../../domain/drawingGeometry';
import {
  normalizedDistanceToStageX,
  normalizedDistanceToStageY,
  normalizedToStage,
  type FieldViewport,
  type StagePoint,
} from '../../domain/field/fieldViewport';
import type { DrawingObject, NormalizedPoint } from '../../domain/types';

export const DRAWING_RENDER_LIMITS = {
  strokeMinPx: 2,
  strokeMaxPx: 13,
  fontMinPx: 14,
  fontMaxPx: 48,
  arrowPointerMinPx: 10,
  arrowPointerMaxPx: 24,
} as const;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function drawingStrokeWidthPx(drawing: DrawingObject, viewport: FieldViewport): number {
  if (drawing.type === 'text') return DRAWING_RENDER_LIMITS.strokeMinPx;
  const multiplier = drawing.type === 'arrow' && drawing.arrowKind === 'shot' ? 1.65 : 1;
  return clamp(
    drawing.strokeWidth * viewport.fieldRect.height * multiplier,
    DRAWING_RENDER_LIMITS.strokeMinPx,
    DRAWING_RENDER_LIMITS.strokeMaxPx,
  );
}

export function drawingFontSizePx(drawing: DrawingObject, viewport: FieldViewport): number {
  if (drawing.type !== 'text') return DRAWING_RENDER_LIMITS.fontMinPx;
  return clamp(
    drawing.fontSize * viewport.fieldRect.height,
    DRAWING_RENDER_LIMITS.fontMinPx,
    DRAWING_RENDER_LIMITS.fontMaxPx,
  );
}

export function drawingPoints(drawing: DrawingObject): readonly NormalizedPoint[] {
  if (drawing.type === 'ellipse' || drawing.type === 'rectangle' || drawing.type === 'text') {
    return [];
  }
  if (drawing.type === 'arrow' && drawing.arrowKind === 'dodge') {
    const start = drawing.points[0];
    const end = drawing.points.at(-1);
    return start && end ? generateDodgeWave(start, end) : drawing.points;
  }
  return drawing.points;
}

export function flattenStagePoints(
  points: readonly NormalizedPoint[],
  viewport: FieldViewport,
): number[] {
  return points.flatMap((point) => {
    const stagePoint = normalizedToStage(point, viewport);
    return [stagePoint.x, stagePoint.y];
  });
}

export function drawingDash(drawing: DrawingObject, strokeWidth: number): number[] {
  if (drawing.type === 'arrow' && drawing.arrowKind === 'pass') {
    return [strokeWidth * 2.5, strokeWidth * 2];
  }
  return [];
}

export function arrowPointerSize(strokeWidth: number, emphasized: boolean): number {
  const multiplier = emphasized ? 2.5 : 1.8;
  return clamp(
    strokeWidth * multiplier,
    DRAWING_RENDER_LIMITS.arrowPointerMinPx,
    DRAWING_RENDER_LIMITS.arrowPointerMaxPx,
  );
}

export function ellipseRadii(
  drawing: Extract<DrawingObject, { type: 'ellipse' }>,
  viewport: FieldViewport,
): StagePoint {
  return {
    x: normalizedDistanceToStageX(drawing.radiusX, viewport),
    y: normalizedDistanceToStageY(drawing.radiusY, viewport),
  };
}

export function rectangleSize(
  drawing: Extract<DrawingObject, { type: 'rectangle' }>,
  viewport: FieldViewport,
): StagePoint {
  return {
    x: normalizedDistanceToStageX(drawing.width, viewport),
    y: normalizedDistanceToStageY(drawing.height, viewport),
  };
}

export function withAlpha(color: string, opacity: number): string {
  const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color);
  if (!match) return color;
  const red = Number.parseInt(match[1] ?? '0', 16);
  const green = Number.parseInt(match[2] ?? '0', 16);
  const blue = Number.parseInt(match[3] ?? '0', 16);
  return `rgba(${red}, ${green}, ${blue}, ${clamp(opacity, 0, 1)})`;
}
