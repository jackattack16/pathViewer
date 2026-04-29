import { z } from 'zod';

export interface Point2D {
  x: number;
  y: number;
}

export interface AutonPath {
  id: string;
  name: string;
  teamNumber: number;
  eventCode: string;
  notes: string;
  points: Point2D[];
  tags?: string[];
  createdAt?: number;
}

export interface AppData {
  tbaApiKey: string;
  paths: AutonPath[];
}

export interface TBATeam {
  key: string;
  team_number: number;
  nickname: string;
  name: string;
}

// Zod schemas for validation
export const Point2DSchema = z.object({
  x: z.number(),
  y: z.number(),
});

export const AutonPathSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  teamNumber: z.number().int().nonnegative(),
  eventCode: z.string().optional(),
  notes: z.string().optional(),
  points: z.array(Point2DSchema).min(1),
  tags: z.array(z.string()).optional(),
  createdAt: z.number().optional(),
});

export const AppDataSchema = z.object({
  tbaApiKey: z.string().optional(),
  paths: z.array(AutonPathSchema),
});
