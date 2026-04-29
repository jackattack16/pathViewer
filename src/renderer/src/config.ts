/**
 * Central configuration for the application
 */

// Field dimensions (pixels)
export const FIELD_WIDTH = 1000;
export const FIELD_HEIGHT = 500;

// Real-world field dimensions (meters) - 2026 FRC field
export const FIELD_REAL_WIDTH = 16.54;
export const FIELD_REAL_HEIGHT = 8.21;

// TBA API configuration
export const TBA_API_BASE = 'https://www.thebluealliance.com/api/v3';

// Canvas colors
export const COLORS = {
  PATH: '#60a5fa',
  DRAWING: '#fbbf24',
  EDIT: '#f59e0b',
  START_POINT: '#ef4444',
  END_POINT: '#10b981',
  MIDDLE_POINT: '#3b82f6',
  DRAGGING_POINT: '#ef4444',
  HOVERED_POINT: '#f59e0b',
  WHITE: '#ffffff',
} as const;

// Waypoint settings
export const WAYPOINT_RADIUS = 8;
export const WAYPOINT_HIT_RADIUS = 15;

// Whiteboard colors
export const WHITEBOARD_COLORS = [
  '#ffffff', // White
  '#60a5fa', // Blue
  '#4ade80', // Green
  '#f87171', // Red
  '#facc15', // Yellow
  '#a78bfa', // Purple
  '#fb923c', // Orange
  '#f472b6', // Pink
  '#22d3ee', // Cyan
  '#84cc16', // Lime
];

// Field regions for path naming (from pathNaming.ts)
export interface Region {
  name: string;
  type: 'rect' | 'circle';
  x: number;
  y: number;
  w?: number;
  h?: number;
  r?: number;
}

export const FIELD_REGIONS: Region[] = [
  { name: "Blue Outpost", type: "rect", x: 0, y: 4.8, w: 1.5, h: 2.2 },
  { name: "Red Outpost", type: "rect", x: 15, y: 1.2, w: 1.5, h: 2.2 },
  { name: "Blue Depot", type: "rect", x: 0, y: .5, w: 2.5, h: 1.5 },
  { name: "Red Depot", type: "rect", x: 14.04, y: 6.2, w: 2.5, h: 1.5 },
  { name: "Blue Hub", type: "circle", x: 3.75, y: 4.105, r: 1.1 },
  { name: "Red Hub", type: "circle", x: 13.0, y: 4.105, r: 1.1 },
  { name: "Trench", type: "rect", x: 4.2, y: 6.55, w: 1.2, h: 1.5 },
  { name: "Bump", type: "rect", x: 4.2, y: 4.6, w: 1.2, h: 2 },
  { name: "Trench", type: "rect", x: 4.2, y: 0.0, w: 1.2, h: 1.6 },
  { name: "Bump", type: "rect", x: 4.2, y: 1.6, w: 1.2, h: 2 },
  { name: "Trench", type: "rect", x: 11.1, y: 6.55, w: 1.2, h: 1.5 },
  { name: "Bump", type: "rect", x: 11.1, y: 4.6, w: 1.2, h: 2 },
  { name: "Trench", type: "rect", x: 11.1, y: 0.0, w: 1.2, h: 1.6 },
  { name: "Bump", type: "rect", x: 11.1, y: 1.6, w: 1.2, h: 2 },
  { name: "Neutral Zone", type: "rect", x: 5.5, y: 0, w: 5.5, h: 8.21 },
  { name: "Blue Alliance Zone", type: "rect", x: 0, y: 0, w: 4.25, h: 8.21 },
  { name: "Red Alliance Zone", type: "rect", x: 12.24, y: 0, w: 4.5, h: 8.21 },
];
