import { describe, it, expect, vi } from 'vitest';
import { drawCatmullRomSpline } from './catmullRom';
import { Point2D } from '../models';

describe('drawCatmullRomSpline', () => {
  // Mock canvas context
  const createMockContext = () => ({
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    stroke: vi.fn(),
  });

  it('should do nothing with less than 2 points', () => {
    const ctx = createMockContext() as unknown as CanvasRenderingContext2D;
    drawCatmullRomSpline(ctx, []);
    expect(ctx.beginPath).not.toHaveBeenCalled();
  });

  it('should draw line with 2 points', () => {
    const ctx = createMockContext() as unknown as CanvasRenderingContext2D;
    const points: Point2D[] = [{ x: 0, y: 0 }, { x: 10, y: 10 }];
    drawCatmullRomSpline(ctx, points);
    expect(ctx.lineTo).toHaveBeenCalledWith(10, 10);
    expect(ctx.stroke).toHaveBeenCalled();
  });

  it('should draw curve with 4 points', () => {
    const ctx = createMockContext() as unknown as CanvasRenderingContext2D;
    const points: Point2D[] = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 20, y: 0 },
      { x: 30, y: 10 },
    ];
    drawCatmullRomSpline(ctx, points);
    expect(ctx.bezierCurveTo).toHaveBeenCalled();
    expect(ctx.stroke).toHaveBeenCalled();
  });
});
