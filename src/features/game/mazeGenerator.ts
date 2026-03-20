import type {
  CellType,
  Difficulty,
  MazeData,
  Position,
  SnackType,
} from "../../types/game";
import { randomItem, shuffle } from "../../utils/random";

const BASE_WIDTH = 17;
const BASE_HEIGHT = 15;
const ANIMAL_CHANCE = 0.22;
const ANIMAL_TYPES: SnackType[] = ["deer", "fish", "bird", "mouse"];

const DIFFICULTY_SCALE: Record<Difficulty, number> = {
  easy: 1,
  medium: 1.5,
  hard: 2,
};

const STEP_DIRECTIONS = [
  { x: 0, y: -2 },
  { x: 2, y: 0 },
  { x: 0, y: 2 },
  { x: -2, y: 0 },
] as const;

function toOddSize(value: number): number {
  const rounded = Math.round(value);
  return rounded % 2 === 0 ? rounded + 1 : rounded;
}

function getMazeSize(difficulty: Difficulty): { width: number; height: number } {
  const scale = DIFFICULTY_SCALE[difficulty];

  return {
    width: toOddSize(BASE_WIDTH * scale),
    height: toOddSize(BASE_HEIGHT * scale),
  };
}

function createFilledGrid(
  width: number,
  height: number,
  cell: CellType,
): CellType[][] {
  return Array.from({ length: height }, () =>
    Array.from({ length: width }, () => cell),
  );
}

function createAnimalGrid(width: number, height: number): (SnackType | null)[][] {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => null));
}

function createPelletGrid(width: number, height: number): boolean[][] {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => false));
}

function inBounds(x: number, y: number, width: number, height: number): boolean {
  return x > 0 && y > 0 && x < width - 1 && y < height - 1;
}

function carveMaze(
  cells: CellType[][],
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  cells[y][x] = "path";

  for (const direction of shuffle([...STEP_DIRECTIONS])) {
    const nextX = x + direction.x;
    const nextY = y + direction.y;

    if (!inBounds(nextX, nextY, width, height) || cells[nextY][nextX] !== "wall") {
      continue;
    }

    cells[y + direction.y / 2][x + direction.x / 2] = "path";
    carveMaze(cells, nextX, nextY, width, height);
  }
}

function collectPathPositions(cells: CellType[][]): Position[] {
  const positions: Position[] = [];

  for (let y = 1; y < cells.length - 1; y += 1) {
    for (let x = 1; x < cells[0].length - 1; x += 1) {
      if (cells[y][x] === "path") {
        positions.push({ x, y });
      }
    }
  }

  return positions;
}

function findExitPosition(cells: CellType[][], start: Position): Position {
  const candidates: Position[] = [];

  for (let y = 1; y < cells.length - 1; y += 1) {
    if (cells[y][cells[0].length - 2] === "path") {
      candidates.push({ x: cells[0].length - 1, y });
    }
  }

  const preferred = candidates
    .map((candidate) => ({
      candidate,
      distance: Math.abs(candidate.y - start.y),
    }))
    .sort((left, right) => left.distance - right.distance);

  return preferred[preferred.length - 1]?.candidate ?? {
    x: cells[0].length - 1,
    y: start.y,
  };
}

function placeCollectibles(
  cells: CellType[][],
  animals: (SnackType | null)[][],
  pellets: boolean[][],
  start: Position,
  exit: Position,
): number {
  let totalAnimals = 0;

  for (let y = 1; y < cells.length - 1; y += 1) {
    for (let x = 1; x < cells[0].length - 1; x += 1) {
      if (cells[y][x] !== "path") {
        continue;
      }

      const isStart = x === start.x && y === start.y;
      const isExitNeighbor = x === exit.x - 1 && y === exit.y;

      if (isStart || isExitNeighbor) {
        continue;
      }

      if (Math.random() <= ANIMAL_CHANCE) {
        animals[y][x] = randomItem(ANIMAL_TYPES);
        totalAnimals += 1;
        continue;
      }

      pellets[y][x] = true;
    }
  }

  return totalAnimals;
}

export function generateMaze(difficulty: Difficulty): MazeData {
  const { width, height } = getMazeSize(difficulty);
  const cells = createFilledGrid(width, height, "wall");
  const animals = createAnimalGrid(width, height);
  const pellets = createPelletGrid(width, height);
  const possibleStartRows = Array.from(
    { length: (height - 1) / 2 },
    (_, index) => index * 2 + 1,
  );
  const startY = randomItem(possibleStartRows);
  const start = { x: 0, y: startY };

  carveMaze(cells, 1, startY, width, height);
  cells[startY][0] = "path";

  const exit = findExitPosition(cells, start);
  cells[exit.y][width - 2] = "path";
  cells[exit.y][width - 1] = "exit";

  const pathPositions = collectPathPositions(cells);
  if (pathPositions.length < 8) {
    return generateMaze(difficulty);
  }

  const totalAnimals = placeCollectibles(cells, animals, pellets, start, exit);

  return {
    width,
    height,
    difficulty,
    cells,
    animals,
    pellets,
    start,
    exit,
    totalAnimals,
  };
}
