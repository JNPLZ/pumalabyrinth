import type { CellType, MazeData, Position, SnackType } from "../../types/game";
import { randomItem, shuffle } from "../../utils/random";

const DEFAULT_WIDTH = 17;
const DEFAULT_HEIGHT = 15;
const SNACK_CHANCE = 0.22;
const SNACK_TYPES: SnackType[] = ["deer", "fish", "bird", "mouse"];

const STEP_DIRECTIONS = [
  { x: 0, y: -2 },
  { x: 2, y: 0 },
  { x: 0, y: 2 },
  { x: -2, y: 0 }
] as const;

function createFilledGrid(width: number, height: number, cell: CellType): CellType[][] {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => cell));
}

function createSnackGrid(width: number, height: number): (SnackType | null)[][] {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => null));
}

function inBounds(x: number, y: number, width: number, height: number): boolean {
  return x > 0 && y > 0 && x < width - 1 && y < height - 1;
}

function carveMaze(
  cells: CellType[][],
  x: number,
  y: number,
  width: number,
  height: number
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
      distance: Math.abs(candidate.y - start.y)
    }))
    .sort((left, right) => left.distance - right.distance);

  return preferred[preferred.length - 1]?.candidate ?? { x: cells[0].length - 1, y: start.y };
}

function placeSnacks(
  cells: CellType[][],
  snacks: (SnackType | null)[][],
  start: Position,
  exit: Position
): number {
  let totalSnacks = 0;

  for (let y = 1; y < cells.length - 1; y += 1) {
    for (let x = 1; x < cells[0].length - 1; x += 1) {
      if (cells[y][x] !== "path") {
        continue;
      }

      const isStart = x === start.x && y === start.y;
      const isNextToExit = x === exit.x - 1 && y === exit.y;

      if (isStart || isNextToExit || Math.random() > SNACK_CHANCE) {
        continue;
      }

      snacks[y][x] = randomItem(SNACK_TYPES);
      totalSnacks += 1;
    }
  }

  return totalSnacks;
}

export function generateMaze(width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT): MazeData {
  const safeWidth = width % 2 === 0 ? width + 1 : width;
  const safeHeight = height % 2 === 0 ? height + 1 : height;
  const cells = createFilledGrid(safeWidth, safeHeight, "wall");
  const snacks = createSnackGrid(safeWidth, safeHeight);
  const possibleStartRows = Array.from({ length: (safeHeight - 1) / 2 }, (_, index) => index * 2 + 1);
  const startY = randomItem(possibleStartRows);
  const start = { x: 0, y: startY };

  carveMaze(cells, 1, startY, safeWidth, safeHeight);
  cells[startY][0] = "path";

  const exit = findExitPosition(cells, start);
  cells[exit.y][safeWidth - 2] = "path";
  cells[exit.y][safeWidth - 1] = "exit";

  const pathPositions = collectPathPositions(cells);
  if (pathPositions.length < 8) {
    return generateMaze(safeWidth + 2, safeHeight + 2);
  }

  const totalSnacks = placeSnacks(cells, snacks, start, exit);

  return {
    width: safeWidth,
    height: safeHeight,
    cells,
    snacks,
    start,
    exit,
    totalSnacks
  };
}
