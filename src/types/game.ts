export type CellType = "wall" | "path" | "exit";

export type SnackType = "deer" | "fish" | "bird" | "mouse";

export type Difficulty = "easy" | "medium" | "hard";

export type ScreenMode = "start" | "playing" | "completed";

export interface Position {
  x: number;
  y: number;
}

export interface MazeData {
  width: number;
  height: number;
  difficulty: Difficulty;
  cells: CellType[][];
  animals: (SnackType | null)[][];
  pellets: boolean[][];
  start: Position;
  exit: Position;
  totalAnimals: number;
}

export interface GameState {
  maze: MazeData;
  player: Position;
  score: number;
  collectedAnimals: number;
  collectedPellets: number;
  finished: boolean;
}

export interface Direction {
  x: number;
  y: number;
}
