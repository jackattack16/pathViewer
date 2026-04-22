import { Point2D } from '../models';

/**
 * Renders a sequence of points as a Catmull-Rom spline on a canvas context.
 * Useful for smoothing out RDP simplified points.
 */
export function drawCatmullRomSpline(ctx: CanvasRenderingContext2D, points: Point2D[], tension: number = 0.5) {
  if (points.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y);
    ctx.stroke();
    return;
  }

  // We need at least 4 points to draw a complete Catmull-Rom spline segment properly.
  // We'll pad the start and end by duplicating the first and last points.
  const paddedPoints = [points[0], ...points, points[points.length - 1]];

  for (let i = 1; i < paddedPoints.length - 2; i++) {
    const p0 = paddedPoints[i - 1];
    const p1 = paddedPoints[i];
    const p2 = paddedPoints[i + 1];
    const p3 = paddedPoints[i + 2];

    // Compute control points for Bezier curve representation of Catmull-Rom segment
    const cp1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const cp1y = p1.y + ((p2.y - p0.y) / 6) * tension;

    const cp2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const cp2y = p2.y - ((p3.y - p1.y) / 6) * tension;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
  
  ctx.stroke();
}
