import { describe, it, expect } from 'vitest';
import { simplifyPath } from './rdp';
import { Point2D } from '../models';

describe('simplifyPath', () => {
  it('should return empty array for empty input', () => {
    const result = simplifyPath([], 1.0);
    expect(result).toEqual([]);
  });

  it('should return same array for less than 3 points', () => {
    const points: Point2D[] = [{ x: 0, y: 0 }];
    const result = simplifyPath(points, 1.0);
    expect(result).toEqual(points);
  });

  it('should simplify collinear points with high epsilon', () => {
    const points: Point2D[] = [
      { x: 0, y: 0 },
      { x: 5, y: 0.1 }, // Almost collinear
      { x: 10, y: 0 },
    ];
    const result = simplifyPath(points, 1.0);
    // Should keep only start and end points
    expect(result.length).toBe(2);
    expect(result[0]).toEqual({ x: 0, y: 0 });
    expect(result[1]).toEqual({ x: 10, y: 0 });
  });

  it('should keep non-collinear points with low epsilon', () => {
    const points: Point2D[] = [
      { x: 0, y: 0 },
      { x: 5, y: 5 }, // Far from line
      { x: 10, y: 0 },
    ];
    const result = simplifyPath(points, 0.1);
    // Should keep all points
    expect(result.length).toBe(3);
  });

  it('should handle points with duplicate coordinates', () => {
    const points: Point2D[] = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ];
    const result = simplifyPath(points, 0.5);
    expect(result.length).toBeGreaterThan(0);
  });
});
