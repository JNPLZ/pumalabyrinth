export type CellType = "wall" | "path" | "exit";

export type SnackType = "deer" | "fish" | "bird" | "mouse";

export interface Position {
  x: number;
  y: number;
}

export interface MazeData {
  width: number;
  height: number;
  cells: CellType[][];
  snacks: (SnackType | null)[][];
  start: Position;
  exit: Position;
  totalSnacks: number;
}

export interface GameState {
  maze: MazeData;
  player: Position;
  score: number;
  collectedSnacks: number;
  finished: boolean;
}

export interface Direction {
  x: number;
  y: number;
}
