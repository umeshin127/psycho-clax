import { describe, expect, it } from 'vitest';
import { clampNormalized, clampPoint } from './coordinates';

describe('normalized coordinates', () => {
  it('clamps values to the field boundary', () => {
    expect(clampNormalized(-0.2)).toBe(0);
    expect(clampNormalized(0.4)).toBe(0.4);
    expect(clampNormalized(1.2)).toBe(1);
  });

  it('turns non-finite input into a safe coordinate', () => {
    expect(clampPoint({ x: Number.NaN, y: Number.POSITIVE_INFINITY })).toEqual({ x: 0, y: 0 });
  });
});
