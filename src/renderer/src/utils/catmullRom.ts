import { Point2D } from '../models';

/**
 * Renders a sequence of points as a Catmull-Rom spline on a canvas context.
 * Produces a smooth curve that passes through all the given points.
 * Useful for smoothing out RDP simplified paths.
 * @param ctx - The canvas rendering context to draw on
 * @param points - Array of 2D points to render as a spline
 * @param tension - Controls the tightness of the curve (default 0.5)
 */
export function drawCatmullRomSpline(ctx: CanvasRenderingContext2D, points: Point2D[], tension: number = 0.5) {
  if (points.length < 2) return;

  if (points.length === 2) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[1].x, points[1].y);
    ctx.stroke();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  // Use a proper Catmull-Rom to Cubic Bezier conversion to ensure points are intersected
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = i === 0 ? points[0] : points[i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = i === points.length - 2 ? points[i + 1] : points[i + 2];

    const cp1x = p1.x + (p2.x - p0.x) / 6 * tension;
    const cp1y = p1.y + (p2.y - p0.y) / 6 * tension;

    const cp2x = p2.x - (p3.x - p1.x) / 6 * tension;
    const cp2y = p2.y - (p3.y - p1.y) / 6 * tension;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }

  ctx.stroke();
}
