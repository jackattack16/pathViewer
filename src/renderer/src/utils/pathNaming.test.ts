import { describe, it, expect } from 'vitest';
import { getRegionName, generatePathDesignation } from './pathNaming';
import { Point2D } from '../models';

describe('getRegionName', () => {
  it('should return Blue Alliance Zone for left side', () => {
    const point: Point2D = { x: 100, y: 250 }; // ~1.654m, 4.105m → Blue Alliance Zone
    const result = getRegionName(point);
    expect(result).toBe('Blue Alliance Zone');
  });

  it('should return Red Alliance Zone for right side', () => {
    const point: Point2D = { x: 900, y: 250 }; // ~14.886m, 4.105m → Red Alliance Zone
    const result = getRegionName(point);
    expect(result).toBe('Red Alliance Zone');
  });

  it('should return Neutral Zone for middle', () => {
    const point: Point2D = { x: 500, y: 250 }; // ~8.27m, 4.105m → Neutral Zone
    const result = getRegionName(point);
    expect(result).toBe('Neutral Zone');
  });

  it('should return Unknown Area for out of bounds', () => {
    const point: Point2D = { x: 2000, y: 500 }; // 33.08m x 8.21m (out of 16.54m width)
    const result = getRegionName(point);
    expect(result).toBe('Unknown Area');
  });
});

describe('generatePathDesignation', () => {
  it('should return default for empty points', () => {
    const result = generatePathDesignation([]);
    expect(result).toEqual({ name: 'New Path', tags: [] });
  });

  it('should generate name from start and end regions', () => {
    const points: Point2D[] = [
      { x: 100, y: 250 }, // Blue Alliance Zone
      { x: 900, y: 250 }, // Red Alliance Zone
    ];
    const result = generatePathDesignation(points);
    expect(result.name).toBe('Blue Alliance Zone to Red Alliance Zone');
    expect(result.tags).toContain('Blue Alliance Zone');
    expect(result.tags).toContain('Red Alliance Zone');
  });

  it('should append Clear if start and end are same', () => {
    const points: Point2D[] = [
      { x: 100, y: 250 }, // Blue Alliance Zone
      { x: 150, y: 300 }, // Also Blue Alliance Zone
    ];
    const result = generatePathDesignation(points);
    expect(result.name).toBe('Blue Alliance Zone Clear');
  });
});
