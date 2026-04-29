import { Point2D } from '../models';
import { FIELD_WIDTH, FIELD_HEIGHT, FIELD_REAL_WIDTH, FIELD_REAL_HEIGHT, FIELD_REGIONS } from '../config';

/**
 * Determines the field region a point is located in.
 * @param p - The 2D point (in pixel coordinates)
 * @returns The name of the region, or "Unknown Area" if not in any defined region
 */
export function getRegionName(p: Point2D) {
  // Convert pixel coordinates to real-world meters
  const mx = p.x * (FIELD_REAL_WIDTH / FIELD_WIDTH);
  const my = p.y * (FIELD_REAL_HEIGHT / FIELD_HEIGHT);

  for (const r of FIELD_REGIONS) {
    if (r.type === 'rect') {
      if (mx >= r.x && mx <= r.x + r.w! && my >= r.y && my <= r.y + r.h!) return r.name;
    } else if (r.type === 'circle') {
      const dist = Math.sqrt((mx - r.x) ** 2 + (my - r.y) ** 2);
      if (dist <= r.r!) return r.name;
    }
  }
  return "Unknown Area";
}

/**
 * Generates a name and tags for a path based on the regions its points pass through.
 * @param points - The path points
 * @returns An object containing the generated name and tags (unique regions visited)
 */
export function generatePathDesignation(points: Point2D[]) {
  if (points.length === 0) return { name: "New Path", tags: [] };
  const start = getRegionName(points[0]);
  const end = getRegionName(points[points.length - 1]);
  
  const visited = new Set<string>();
  points.forEach(p => visited.add(getRegionName(p)));
  visited.delete("Unknown Area");
  
  const tags = Array.from(visited);
  const name = start === end ? `${start} Clear` : `${start} to ${end}`;
  
  return { name, tags };
}
