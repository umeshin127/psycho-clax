import { clampNormalized, clampPoint } from './coordinates';
import type {
  ArrowDrawing,
  DrawingObject,
  EllipseDrawing,
  FreehandDrawing,
  LineDrawing,
  NormalizedPoint,
  RectangleDrawing,
  TextDrawing,
} from './types';

export type DrawingTool =
  | 'player-movement'
  | 'pass'
  | 'dodge'
  | 'shot'
  | 'pick'
  | 'ellipse'
  | 'rectangle'
  | 'freehand'
  | 'text';

export const DRAWING_TOOLS: readonly DrawingTool[] = [
  'player-movement',
  'pass',
  'dodge',
  'shot',
  'pick',
  'ellipse',
  'rectangle',
  'freehand',
  'text',
];

export function isDrawingTool(tool: string): tool is DrawingTool {
  return DRAWING_TOOLS.some((drawingTool) => drawingTool === tool);
}

export interface DrawingStyle {
  color: string;
  strokeWidth: number;
  fillOpacity: number;
  fontSize: number;
}

export const DRAWING_LIMITS = {
  minimumDistance: 0.012,
  minimumAreaSize: 0.018,
  freehandPointDistance: 0.006,
  maxFreehandPoints: 1200,
  strokeWidth: { min: 0.002, max: 0.024 },
  fontSize: { min: 0.02, max: 0.12 },
  fillOpacity: { min: 0, max: 0.5 },
} as const;

export const DEFAULT_DRAWING_STYLE: DrawingStyle = {
  color: '#ff6ec7',
  strokeWidth: 0.006,
  fillOpacity: 0.18,
  fontSize: 0.045,
};

const ARROW_TOOL_KIND = {
  'player-movement': 'movement',
  pass: 'pass',
  dodge: 'dodge',
  shot: 'shot',
} as const;

function distance(left: NormalizedPoint, right: NormalizedPoint): number {
  return Math.hypot(right.x - left.x, right.y - left.y);
}

function pointsEqual(left: NormalizedPoint, right: NormalizedPoint): boolean {
  return left.x === right.x && left.y === right.y;
}

export function normalizeDrawingStyle(style: DrawingStyle): DrawingStyle {
  return {
    color: style.color,
    strokeWidth: Math.min(
      DRAWING_LIMITS.strokeWidth.max,
      Math.max(DRAWING_LIMITS.strokeWidth.min, style.strokeWidth),
    ),
    fillOpacity: Math.min(
      DRAWING_LIMITS.fillOpacity.max,
      Math.max(DRAWING_LIMITS.fillOpacity.min, style.fillOpacity),
    ),
    fontSize: Math.min(
      DRAWING_LIMITS.fontSize.max,
      Math.max(DRAWING_LIMITS.fontSize.min, style.fontSize),
    ),
  };
}

export function createDragDrawing(
  tool: Exclude<DrawingTool, 'freehand' | 'text'>,
  id: string,
  start: NormalizedPoint,
  end: NormalizedPoint,
  style: DrawingStyle,
): DrawingObject | null {
  const safeStart = clampPoint(start);
  const safeEnd = clampPoint(end);
  const safeStyle = normalizeDrawingStyle(style);
  if (distance(safeStart, safeEnd) < DRAWING_LIMITS.minimumDistance) return null;

  if (tool in ARROW_TOOL_KIND) {
    return {
      id,
      type: 'arrow',
      arrowKind: ARROW_TOOL_KIND[tool as keyof typeof ARROW_TOOL_KIND],
      points: [safeStart, safeEnd],
      color: safeStyle.color,
      strokeWidth: safeStyle.strokeWidth,
    } satisfies ArrowDrawing;
  }

  if (tool === 'pick') {
    return {
      id,
      type: 'line',
      lineKind: 'pick',
      points: [safeStart, safeEnd],
      color: safeStyle.color,
      strokeWidth: safeStyle.strokeWidth,
    } satisfies LineDrawing;
  }

  const minX = Math.min(safeStart.x, safeEnd.x);
  const minY = Math.min(safeStart.y, safeEnd.y);
  const width = Math.abs(safeEnd.x - safeStart.x);
  const height = Math.abs(safeEnd.y - safeStart.y);
  if (width < DRAWING_LIMITS.minimumAreaSize || height < DRAWING_LIMITS.minimumAreaSize) {
    return null;
  }

  if (tool === 'ellipse') {
    return {
      id,
      type: 'ellipse',
      center: { x: minX + width / 2, y: minY + height / 2 },
      radiusX: width / 2,
      radiusY: height / 2,
      color: safeStyle.color,
      strokeWidth: safeStyle.strokeWidth,
      fillOpacity: safeStyle.fillOpacity,
    } satisfies EllipseDrawing;
  }

  return {
    id,
    type: 'rectangle',
    origin: { x: minX, y: minY },
    width,
    height,
    color: safeStyle.color,
    strokeWidth: safeStyle.strokeWidth,
    fillOpacity: safeStyle.fillOpacity,
  } satisfies RectangleDrawing;
}

export function appendFreehandPoint(
  points: readonly NormalizedPoint[],
  point: NormalizedPoint,
  minimumDistance: number = DRAWING_LIMITS.freehandPointDistance,
): NormalizedPoint[] {
  if (points.length >= DRAWING_LIMITS.maxFreehandPoints) return [...points];
  const safePoint = clampPoint(point);
  const lastPoint = points.at(-1);
  if (lastPoint && distance(lastPoint, safePoint) < minimumDistance) return [...points];
  return [...points, safePoint];
}

export function createFreehandDrawing(
  id: string,
  points: readonly NormalizedPoint[],
  style: DrawingStyle,
): FreehandDrawing | null {
  const reduced = points.reduce<NormalizedPoint[]>(
    (result, point) => appendFreehandPoint(result, point),
    [],
  );
  if (reduced.length < 2) return null;
  const length = reduced.slice(1).reduce(
    (total, point, index) => total + distance(reduced[index] ?? point, point),
    0,
  );
  if (length < DRAWING_LIMITS.minimumDistance) return null;
  const safeStyle = normalizeDrawingStyle(style);
  return {
    id,
    type: 'freehand',
    points: reduced,
    color: safeStyle.color,
    strokeWidth: safeStyle.strokeWidth,
  };
}

export function createTextDrawing(
  id: string,
  position: NormalizedPoint,
  text: string,
  style: DrawingStyle,
): TextDrawing | null {
  const normalizedText = text.trim();
  if (normalizedText.length === 0) return null;
  const safeStyle = normalizeDrawingStyle(style);
  return {
    id,
    type: 'text',
    position: clampPoint(position),
    text: normalizedText,
    color: safeStyle.color,
    fontSize: safeStyle.fontSize,
  };
}

export function generateDodgeWave(
  start: NormalizedPoint,
  end: NormalizedPoint,
  segmentCount = 32,
): NormalizedPoint[] {
  const safeStart = clampPoint(start);
  const safeEnd = clampPoint(end);
  const dx = safeEnd.x - safeStart.x;
  const dy = safeEnd.y - safeStart.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return [safeStart];
  const segments = Math.max(8, Math.floor(segmentCount));
  const amplitude = Math.min(0.018, length * 0.08);
  const perpendicular = { x: -dy / length, y: dx / length };

  return Array.from({ length: segments + 1 }, (_, index) => {
    const progress = index / segments;
    const envelope = Math.sin(Math.PI * progress);
    const offset = Math.sin(progress * Math.PI * 8) * amplitude * envelope;
    return clampPoint({
      x: safeStart.x + dx * progress + perpendicular.x * offset,
      y: safeStart.y + dy * progress + perpendicular.y * offset,
    });
  });
}

function drawingBounds(drawing: DrawingObject): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  if (drawing.type === 'ellipse') {
    return {
      minX: drawing.center.x - drawing.radiusX,
      minY: drawing.center.y - drawing.radiusY,
      maxX: drawing.center.x + drawing.radiusX,
      maxY: drawing.center.y + drawing.radiusY,
    };
  }
  if (drawing.type === 'rectangle') {
    return {
      minX: drawing.origin.x,
      minY: drawing.origin.y,
      maxX: drawing.origin.x + drawing.width,
      maxY: drawing.origin.y + drawing.height,
    };
  }
  if (drawing.type === 'text') {
    return { minX: drawing.position.x, minY: drawing.position.y, maxX: drawing.position.x, maxY: drawing.position.y };
  }
  const xs = drawing.points.map((point) => point.x);
  const ys = drawing.points.map((point) => point.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
  };
}

function clampDelta(drawing: DrawingObject, delta: NormalizedPoint): NormalizedPoint {
  const bounds = drawingBounds(drawing);
  return {
    x: Math.min(1 - bounds.maxX, Math.max(-bounds.minX, delta.x)),
    y: Math.min(1 - bounds.maxY, Math.max(-bounds.minY, delta.y)),
  };
}

export function moveDrawing(
  drawing: DrawingObject,
  delta: NormalizedPoint,
): DrawingObject {
  const safeDelta = clampDelta(drawing, delta);
  if (safeDelta.x === 0 && safeDelta.y === 0) return drawing;
  const movePoint = (point: NormalizedPoint): NormalizedPoint => ({
    x: clampNormalized(point.x + safeDelta.x),
    y: clampNormalized(point.y + safeDelta.y),
  });
  if (drawing.type === 'ellipse') return { ...drawing, center: movePoint(drawing.center) };
  if (drawing.type === 'rectangle') return { ...drawing, origin: movePoint(drawing.origin) };
  if (drawing.type === 'text') return { ...drawing, position: movePoint(drawing.position) };
  return { ...drawing, points: drawing.points.map(movePoint) } as DrawingObject;
}

export function setDrawingEndpoint(
  drawing: ArrowDrawing | LineDrawing,
  endpoint: 'start' | 'end',
  position: NormalizedPoint,
): ArrowDrawing | LineDrawing {
  const index = endpoint === 'start' ? 0 : drawing.points.length - 1;
  const safePosition = clampPoint(position);
  if (pointsEqual(drawing.points[index] ?? safePosition, safePosition)) return drawing;
  const oppositeIndex = endpoint === 'start' ? drawing.points.length - 1 : 0;
  const opposite = drawing.points[oppositeIndex];
  if (opposite && distance(opposite, safePosition) < DRAWING_LIMITS.minimumDistance) {
    return drawing;
  }
  const points = drawing.points.map((point, pointIndex) =>
    pointIndex === index ? safePosition : point,
  );
  return drawing.type === 'line'
    ? { ...drawing, points: [points[0] ?? safePosition, points[1] ?? safePosition] }
    : { ...drawing, points };
}

export function resizeAreaDrawing(
  drawing: EllipseDrawing | RectangleDrawing,
  handlePosition: NormalizedPoint,
): EllipseDrawing | RectangleDrawing {
  const safeHandle = clampPoint(handlePosition);
  if (drawing.type === 'ellipse') {
    const radiusX = Math.max(
      DRAWING_LIMITS.minimumAreaSize / 2,
      Math.min(Math.abs(safeHandle.x - drawing.center.x), drawing.center.x, 1 - drawing.center.x),
    );
    const radiusY = Math.max(
      DRAWING_LIMITS.minimumAreaSize / 2,
      Math.min(Math.abs(safeHandle.y - drawing.center.y), drawing.center.y, 1 - drawing.center.y),
    );
    if (radiusX === drawing.radiusX && radiusY === drawing.radiusY) return drawing;
    return { ...drawing, radiusX, radiusY };
  }
  const maxWidth = 1 - drawing.origin.x;
  const maxHeight = 1 - drawing.origin.y;
  const width = Math.min(maxWidth, Math.max(DRAWING_LIMITS.minimumAreaSize, safeHandle.x - drawing.origin.x));
  const height = Math.min(maxHeight, Math.max(DRAWING_LIMITS.minimumAreaSize, safeHandle.y - drawing.origin.y));
  if (width === drawing.width && height === drawing.height) return drawing;
  return { ...drawing, width, height };
}

export function updateDrawingText(drawing: TextDrawing, text: string): TextDrawing | null {
  const normalizedText = text.trim();
  if (normalizedText.length === 0) return null;
  return normalizedText === drawing.text ? drawing : { ...drawing, text: normalizedText };
}

export function updateDrawingStyle(
  drawing: DrawingObject,
  patch: Partial<DrawingStyle>,
): DrawingObject {
  const current: DrawingStyle = {
    color: drawing.color,
    strokeWidth: drawing.type === 'text' ? DEFAULT_DRAWING_STYLE.strokeWidth : drawing.strokeWidth,
    fillOpacity:
      drawing.type === 'ellipse' || drawing.type === 'rectangle'
        ? drawing.fillOpacity ?? DEFAULT_DRAWING_STYLE.fillOpacity
        : DEFAULT_DRAWING_STYLE.fillOpacity,
    fontSize: drawing.type === 'text' ? drawing.fontSize : DEFAULT_DRAWING_STYLE.fontSize,
  };
  const style = normalizeDrawingStyle({ ...current, ...patch });
  if (drawing.type === 'text') {
    return drawing.color === style.color && drawing.fontSize === style.fontSize
      ? drawing
      : { ...drawing, color: style.color, fontSize: style.fontSize };
  }
  if (drawing.type === 'ellipse' || drawing.type === 'rectangle') {
    return drawing.color === style.color &&
      drawing.strokeWidth === style.strokeWidth &&
      (drawing.fillOpacity ?? DEFAULT_DRAWING_STYLE.fillOpacity) === style.fillOpacity
      ? drawing
      : { ...drawing, color: style.color, strokeWidth: style.strokeWidth, fillOpacity: style.fillOpacity };
  }
  return drawing.color === style.color && drawing.strokeWidth === style.strokeWidth
    ? drawing
    : { ...drawing, color: style.color, strokeWidth: style.strokeWidth };
}
