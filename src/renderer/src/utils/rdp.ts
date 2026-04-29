import { Point2D } from '../models';

/**
 * Calculates the perpendicular distance from a point to a line segment.
 * Used internally by the Ramer-Douglas-Peucker algorithm.
 * @param point - The point to measure distance from
 * @param lineStart - Start point of the line segment
 * @param lineEnd - End point of the line segment
 * @returns The perpendicular distance from the point to the line segment
 */
function perpendicularDistance(point: Point2D, lineStart: Point2D, lineEnd: Point2D): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  
  // If the line is just a point
  if (dx === 0 && dy === 0) {
    return Math.hypot(point.x - lineStart.x, point.y - lineStart.y);
  }
  
  const length = Math.hypot(dx, dy);
  return Math.abs(dx * (lineStart.y - point.y) - (lineStart.x - point.x) * dy) / length;
}

/**
 * Simplifies a path using the Ramer-Douglas-Peucker algorithm.
 * Reduces the number of points in a path while preserving its shape.
 * @param points - The original path points
 * @param epsilon - The tolerance (distance) for simplification. Higher values result in fewer points.
 * @returns The simplified path points
 */
export function simplifyPath(points: Point2D[], epsilon: number): Point2D[] {
  if (points.length < 3) return points;

  let dmax = 0;
  let index = 0;
  const end = points.length - 1;

  for (let i = 1; i < end; i++) {
    const d = perpendicularDistance(points[i], points[0], points[end]);
    if (d > dmax) {
      index = i;
      dmax = d;
    }
  }

  if (dmax > epsilon) {
    const recResults1 = simplifyPath(points.slice(0, index + 1), epsilon);
    const recResults2 = simplifyPath(points.slice(index), epsilon);

    return recResults1.slice(0, recResults1.length - 1).concat(recResults2);
  } else {
    return [points[0], points[end]];
  }
}
