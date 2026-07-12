import { clampNormalized, clampPoint } from '../coordinates';
import type { FieldView, NormalizedPoint } from '../types';
import { MEN_FIELD_ASPECT_RATIO } from './fieldDimensions';

export interface StagePoint {
  x: number;
  y: number;
}

export interface StageSize {
  width: number;
  height: number;
}

export interface ViewportPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface FieldViewBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface StageRect extends StagePoint {
  width: number;
  height: number;
}

export interface FieldViewport {
  stageSize: StageSize;
  padding: ViewportPadding;
  bounds: FieldViewBounds;
  fieldRect: StageRect;
}

export const FIELD_VIEW_BOUNDS: Readonly<Record<FieldView, FieldViewBounds>> = {
  full: { minX: 0, minY: 0, maxX: 1, maxY: 1 },
  'offense-half': { minX: 0.5, minY: 0, maxX: 1, maxY: 1 },
  'defense-half': { minX: 0, minY: 0, maxX: 0.5, maxY: 1 },
};

function safePositive(value: number): number {
  return Number.isFinite(value) ? Math.max(1, value) : 1;
}

function safePadding(value: number, limit: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(0, value), limit);
}

export function createFieldViewport(
  stageSize: StageSize,
  padding: ViewportPadding,
  bounds: FieldViewBounds,
): FieldViewport {
  const safeStageSize = {
    width: safePositive(stageSize.width),
    height: safePositive(stageSize.height),
  };
  const orderedBounds = {
    minX: clampNormalized(Math.min(bounds.minX, bounds.maxX)),
    minY: clampNormalized(Math.min(bounds.minY, bounds.maxY)),
    maxX: clampNormalized(Math.max(bounds.minX, bounds.maxX)),
    maxY: clampNormalized(Math.max(bounds.minY, bounds.maxY)),
  };
  const safeBounds = {
    minX: orderedBounds.maxX > orderedBounds.minX ? orderedBounds.minX : 0,
    minY: orderedBounds.maxY > orderedBounds.minY ? orderedBounds.minY : 0,
    maxX: orderedBounds.maxX > orderedBounds.minX ? orderedBounds.maxX : 1,
    maxY: orderedBounds.maxY > orderedBounds.minY ? orderedBounds.maxY : 1,
  };
  const maxHorizontalPadding = Math.max(0, safeStageSize.width / 2 - 0.5);
  const maxVerticalPadding = Math.max(0, safeStageSize.height / 2 - 0.5);
  const safeViewportPadding = {
    top: safePadding(padding.top, maxVerticalPadding),
    right: safePadding(padding.right, maxHorizontalPadding),
    bottom: safePadding(padding.bottom, maxVerticalPadding),
    left: safePadding(padding.left, maxHorizontalPadding),
  };
  const availableWidth = Math.max(
    1,
    safeStageSize.width - safeViewportPadding.left - safeViewportPadding.right,
  );
  const availableHeight = Math.max(
    1,
    safeStageSize.height - safeViewportPadding.top - safeViewportPadding.bottom,
  );
  const boundsWidth = safeBounds.maxX - safeBounds.minX;
  const boundsHeight = safeBounds.maxY - safeBounds.minY;
  const visibleAspectRatio = MEN_FIELD_ASPECT_RATIO * (boundsWidth / boundsHeight);
  const width = Math.min(availableWidth, availableHeight * visibleAspectRatio);
  const height = width / visibleAspectRatio;

  return {
    stageSize: safeStageSize,
    padding: safeViewportPadding,
    bounds: safeBounds,
    fieldRect: {
      x: safeViewportPadding.left + (availableWidth - width) / 2,
      y: safeViewportPadding.top + (availableHeight - height) / 2,
      width,
      height,
    },
  };
}

export function normalizedToStage(
  point: NormalizedPoint,
  viewport: FieldViewport,
): StagePoint {
  const safePoint = clampPoint(point);
  const boundsWidth = viewport.bounds.maxX - viewport.bounds.minX;
  const boundsHeight = viewport.bounds.maxY - viewport.bounds.minY;

  return {
    x:
      viewport.fieldRect.x +
      ((safePoint.x - viewport.bounds.minX) / boundsWidth) * viewport.fieldRect.width,
    y:
      viewport.fieldRect.y +
      ((safePoint.y - viewport.bounds.minY) / boundsHeight) * viewport.fieldRect.height,
  };
}

export function stageToNormalized(
  point: StagePoint,
  viewport: FieldViewport,
): NormalizedPoint {
  const relativeX = clampNormalized((point.x - viewport.fieldRect.x) / viewport.fieldRect.width);
  const relativeY = clampNormalized((point.y - viewport.fieldRect.y) / viewport.fieldRect.height);

  return {
    x: clampNormalized(
      viewport.bounds.minX + relativeX * (viewport.bounds.maxX - viewport.bounds.minX),
    ),
    y: clampNormalized(
      viewport.bounds.minY + relativeY * (viewport.bounds.maxY - viewport.bounds.minY),
    ),
  };
}

export function normalizedDistanceToStageX(distance: number, viewport: FieldViewport): number {
  return (
    (distance / (viewport.bounds.maxX - viewport.bounds.minX)) * viewport.fieldRect.width
  );
}

export function normalizedDistanceToStageY(distance: number, viewport: FieldViewport): number {
  return (
    (distance / (viewport.bounds.maxY - viewport.bounds.minY)) * viewport.fieldRect.height
  );
}
