export type CellType = "wall" | "path" | "snack" | "exit";

export interface Position {
  x: number;
  y: number;
}

export interface MazeData {
  width: number;
  height: number;
  cells: CellType[][];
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
