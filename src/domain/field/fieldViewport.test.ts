import { describe, expect, it } from 'vitest';
import {
  createFieldViewport,
  FIELD_VIEW_BOUNDS,
  normalizedToStage,
  stageToNormalized,
  type ViewportPadding,
} from './fieldViewport';

const PADDING: ViewportPadding = { top: 20, right: 20, bottom: 20, left: 20 };

describe('field viewport conversion', () => {
  it('maps full-field boundaries into a padded, aspect-ratio-preserving rectangle', () => {
    const viewport = createFieldViewport(
      { width: 1000, height: 600 },
      PADDING,
      FIELD_VIEW_BOUNDS.full,
    );

    expect(viewport.fieldRect.width / viewport.fieldRect.height).toBeCloseTo(110 / 60);
    expect(normalizedToStage({ x: 0, y: 0 }, viewport)).toEqual({
      x: viewport.fieldRect.x,
      y: viewport.fieldRect.y,
    });
    expect(normalizedToStage({ x: 1, y: 1 }, viewport)).toEqual({
      x: viewport.fieldRect.x + viewport.fieldRect.width,
      y: viewport.fieldRect.y + viewport.fieldRect.height,
    });
  });

  it('round-trips normalized positions inside the visible field range', () => {
    const viewport = createFieldViewport(
      { width: 1280, height: 720 },
      PADDING,
      FIELD_VIEW_BOUNDS.full,
    );
    const point = { x: 0.237, y: 0.814 };

    const result = stageToNormalized(normalizedToStage(point, viewport), viewport);

    expect(result.x).toBeCloseTo(point.x, 10);
    expect(result.y).toBeCloseTo(point.y, 10);
  });

  it('uses the same full-field coordinates for offense-half view', () => {
    const viewport = createFieldViewport(
      { width: 800, height: 700 },
      PADDING,
      FIELD_VIEW_BOUNDS['offense-half'],
    );

    expect(normalizedToStage({ x: 0.5, y: 0 }, viewport).x).toBeCloseTo(
      viewport.fieldRect.x,
    );
    expect(normalizedToStage({ x: 1, y: 1 }, viewport).x).toBeCloseTo(
      viewport.fieldRect.x + viewport.fieldRect.width,
    );
    expect(
      stageToNormalized(
        { x: viewport.fieldRect.x, y: viewport.fieldRect.y + viewport.fieldRect.height / 2 },
        viewport,
      ),
    ).toEqual({ x: 0.5, y: 0.5 });
  });

  it('clamps stage input to the active view and normalized input to the full field', () => {
    const viewport = createFieldViewport(
      { width: 800, height: 700 },
      PADDING,
      FIELD_VIEW_BOUNDS['defense-half'],
    );

    expect(
      stageToNormalized(
        { x: viewport.fieldRect.x - 100, y: viewport.fieldRect.y + viewport.fieldRect.height + 100 },
        viewport,
      ),
    ).toEqual({ x: 0, y: 1 });
    expect(normalizedToStage({ x: -1, y: 2 }, viewport)).toEqual({
      x: viewport.fieldRect.x,
      y: viewport.fieldRect.y + viewport.fieldRect.height,
    });
  });

  it('fits the field inside portrait and wide stage ratios without distortion', () => {
    const portrait = createFieldViewport(
      { width: 500, height: 900 },
      PADDING,
      FIELD_VIEW_BOUNDS.full,
    );
    const wide = createFieldViewport(
      { width: 1600, height: 500 },
      PADDING,
      FIELD_VIEW_BOUNDS.full,
    );

    expect(portrait.fieldRect.width).toBeLessThanOrEqual(460);
    expect(portrait.fieldRect.height).toBeLessThanOrEqual(860);
    expect(wide.fieldRect.width).toBeLessThanOrEqual(1560);
    expect(wide.fieldRect.height).toBeLessThanOrEqual(460);
    expect(portrait.fieldRect.width / portrait.fieldRect.height).toBeCloseTo(110 / 60);
    expect(wide.fieldRect.width / wide.fieldRect.height).toBeCloseTo(110 / 60);
  });
});
