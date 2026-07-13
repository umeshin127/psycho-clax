import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DRAWING_STYLE,
  DRAWING_LIMITS,
  appendFreehandPoint,
  createDragDrawing,
  createFreehandDrawing,
  createTextDrawing,
  generateDodgeWave,
  moveDrawing,
  resizeAreaDrawing,
  setDrawingEndpoint,
  updateDrawingText,
} from './drawingGeometry';
import type { ArrowDrawing, EllipseDrawing, RectangleDrawing } from './types';

describe('drawing creation', () => {
  it('creates tactical lines, ellipses, and rectangles in normalized coordinates', () => {
    const start = { x: 0.2, y: 0.3 };
    const end = { x: 0.7, y: 0.8 };
    const arrow = createDragDrawing('pass', 'pass-1', start, end, DEFAULT_DRAWING_STYLE);
    const ellipse = createDragDrawing('ellipse', 'ellipse-1', start, end, DEFAULT_DRAWING_STYLE);
    const rectangle = createDragDrawing('rectangle', 'rect-1', start, end, DEFAULT_DRAWING_STYLE);

    expect(arrow).toMatchObject({ type: 'arrow', arrowKind: 'pass', points: [start, end] });
    expect(ellipse?.type).toBe('ellipse');
    if (ellipse?.type === 'ellipse') {
      expect(ellipse.center.x).toBeCloseTo(0.45);
      expect(ellipse.center.y).toBeCloseTo(0.55);
      expect(ellipse.radiusX).toBeCloseTo(0.25);
      expect(ellipse.radiusY).toBeCloseTo(0.25);
    }
    expect(rectangle?.type).toBe('rectangle');
    if (rectangle?.type === 'rectangle') {
      expect(rectangle.origin).toEqual(start);
      expect(rectangle.width).toBeCloseTo(0.5);
      expect(rectangle.height).toBeCloseTo(0.5);
    }
  });

  it('does not create nearly zero-size drawings', () => {
    const start = { x: 0.5, y: 0.5 };
    const end = { x: 0.504, y: 0.503 };
    expect(createDragDrawing('shot', 'short', start, end, DEFAULT_DRAWING_STYLE)).toBeNull();
    expect(createDragDrawing('ellipse', 'tiny', start, end, DEFAULT_DRAWING_STYLE)).toBeNull();
  });

  it('creates and safely edits non-empty text', () => {
    const drawing = createTextDrawing(
      'text-1',
      { x: 1.4, y: -0.2 },
      '  スライド  ',
      DEFAULT_DRAWING_STYLE,
    );
    expect(drawing).toMatchObject({ position: { x: 1, y: 0 }, text: 'スライド' });
    expect(drawing && updateDrawingText(drawing, 'ローテーション')?.text).toBe('ローテーション');
    expect(drawing && updateDrawingText(drawing, '   ')).toBeNull();
  });
});

describe('drawing geometry editing', () => {
  it('clamps whole-object movement to the field', () => {
    const drawing = createDragDrawing(
      'rectangle',
      'rect',
      { x: 0.7, y: 0.7 },
      { x: 0.9, y: 0.9 },
      DEFAULT_DRAWING_STYLE,
    ) as RectangleDrawing;
    const moved = moveDrawing(drawing, { x: 0.5, y: -1 }) as RectangleDrawing;

    expect(moved.origin.x + moved.width).toBeCloseTo(1);
    expect(moved.origin.y).toBe(0);
  });

  it('edits line endpoints while rejecting a collapsed line', () => {
    const drawing = createDragDrawing(
      'player-movement',
      'line',
      { x: 0.2, y: 0.2 },
      { x: 0.8, y: 0.8 },
      DEFAULT_DRAWING_STYLE,
    ) as ArrowDrawing;
    const edited = setDrawingEndpoint(drawing, 'end', { x: 1.2, y: 0.4 });

    expect(edited.points.at(-1)).toEqual({ x: 1, y: 0.4 });
    expect(setDrawingEndpoint(edited, 'start', { x: 0.999, y: 0.4 })).toBe(edited);
  });

  it('resizes ellipses and rectangles with a minimum size', () => {
    const ellipse = createDragDrawing(
      'ellipse',
      'ellipse',
      { x: 0.2, y: 0.2 },
      { x: 0.6, y: 0.6 },
      DEFAULT_DRAWING_STYLE,
    ) as EllipseDrawing;
    const rectangle = createDragDrawing(
      'rectangle',
      'rect',
      { x: 0.2, y: 0.2 },
      { x: 0.6, y: 0.6 },
      DEFAULT_DRAWING_STYLE,
    ) as RectangleDrawing;

    const resizedEllipse = resizeAreaDrawing(ellipse, { x: 0.9, y: 0.7 });
    expect(resizedEllipse.type).toBe('ellipse');
    if (resizedEllipse.type === 'ellipse') {
      expect(resizedEllipse.radiusX).toBeCloseTo(0.4);
      expect(resizedEllipse.radiusY).toBeCloseTo(0.3);
    }
    expect(resizeAreaDrawing(rectangle, { x: 0.201, y: 0.201 })).toMatchObject({
      width: 0.018,
      height: 0.018,
    });
  });

  it('reduces freehand points by distance and commits one valid path', () => {
    const points = [
      { x: 0.1, y: 0.1 },
      { x: 0.101, y: 0.101 },
      { x: 0.2, y: 0.2 },
      { x: 0.201, y: 0.201 },
      { x: 0.3, y: 0.25 },
    ];
    const reduced = points.reduce<typeof points>(
      (result, point) => appendFreehandPoint(result, point),
      [],
    );
    const drawing = createFreehandDrawing('freehand', points, DEFAULT_DRAWING_STYLE);

    expect(reduced).toHaveLength(3);
    expect(drawing?.points).toHaveLength(3);

    const capped = Array.from({ length: DRAWING_LIMITS.maxFreehandPoints }, (_, index) => ({
      x: index / DRAWING_LIMITS.maxFreehandPoints,
      y: 0.5,
    }));
    expect(appendFreehandPoint(capped, { x: 1, y: 1 })).toHaveLength(
      DRAWING_LIMITS.maxFreehandPoints,
    );
  });

  it('generates a clamped dodge wave with stable endpoints', () => {
    const start = { x: 0.05, y: 0.5 };
    const end = { x: 0.95, y: 0.5 };
    const wave = generateDodgeWave(start, end, 24);

    expect(wave).toHaveLength(25);
    expect(wave[0]).toEqual(start);
    expect(wave.at(-1)).toEqual(end);
    expect(wave.some((point) => Math.abs(point.y - 0.5) > 0.005)).toBe(true);
    expect(wave.every((point) => point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1)).toBe(true);
  });
});
