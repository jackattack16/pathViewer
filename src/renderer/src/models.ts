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
