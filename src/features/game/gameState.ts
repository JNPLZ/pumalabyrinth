import type {
  Difficulty,
  Direction,
  GameState,
  MazeData,
  Position,
  SnackType,
} from "../../types/game";
import { playPelletSound, playSnackSound, playWinSound } from "./audio";
import { generateMaze } from "./mazeGenerator";

const ANIMAL_SCORES: Record<SnackType, number> = {
  deer: 25,
  fish: 15,
  bird: 10,
  mouse: 5,
};

export interface MoveResult {
  state: GameState;
  collectedAnimal: SnackType | null;
  animalPoints: number;
  collectedPellet: boolean;
  pelletPoints: number;
  reachedExit: boolean;
}

function clonePosition(position: Position): Position {
  return { x: position.x, y: position.y };
}

export function cloneMaze(maze: MazeData): MazeData {
  return {
    ...maze,
    start: { ...maze.start },
    exit: { ...maze.exit },
    cells: maze.cells.map((row) => [...row]),
    animals: maze.animals.map((row) => [...row]),
    pellets: maze.pellets.map((row) => [...row]),
  };
}

export function cloneGameState(gameState: GameState): GameState {
  return {
    ...gameState,
    player: { ...gameState.player },
    maze: cloneMaze(gameState.maze),
  };
}

export function createGameState(difficulty: Difficulty, maze?: MazeData): GameState {
  const nextMaze = maze ? cloneMaze(maze) : generateMaze(difficulty);

  return {
    maze: nextMaze,
    player: clonePosition(nextMaze.start),
    score: 0,
    collectedAnimals: 0,
    collectedPellets: 0,
    finished: false,
  };
}

export function resetGameState(difficulty: Difficulty): GameState {
  return createGameState(difficulty);
}

export function movePlayer(state: GameState, direction: Direction): MoveResult {
  if (state.finished) {
    return {
      state,
      collectedAnimal: null,
      animalPoints: 0,
      collectedPellet: false,
      pelletPoints: 0,
      reachedExit: false,
    };
  }

  const nextX = state.player.x + direction.x;
  const nextY = state.player.y + direction.y;
  const targetCell = state.maze.cells[nextY]?.[nextX];

  if (!targetCell || targetCell === "wall") {
    return {
      state,
      collectedAnimal: null,
      animalPoints: 0,
      collectedPellet: false,
      pelletPoints: 0,
      reachedExit: false,
    };
  }

  const nextState: GameState = {
    ...state,
    maze: cloneMaze(state.maze),
    player: { x: nextX, y: nextY },
  };

  let collectedAnimal: SnackType | null = null;
  let animalPoints = 0;
  let collectedPellet = false;
  let pelletPoints = 0;
  let reachedExit = false;

  const animal = nextState.maze.animals[nextY][nextX];
  if (animal) {
    nextState.maze.animals[nextY][nextX] = null;
    collectedAnimal = animal;
    animalPoints = ANIMAL_SCORES[animal];
    nextState.score += animalPoints;
    nextState.collectedAnimals += 1;
    playSnackSound();
  } else if (nextState.maze.pellets[nextY][nextX]) {
    nextState.maze.pellets[nextY][nextX] = false;
    collectedPellet = true;
    pelletPoints = 1;
    nextState.score += pelletPoints;
    nextState.collectedPellets += 1;
    playPelletSound();
  }

  if (targetCell === "exit") {
    nextState.finished = true;
    nextState.score += 25;
    reachedExit = true;
    playWinSound();
  }

  return {
    state: nextState,
    collectedAnimal,
    animalPoints,
    collectedPellet,
    pelletPoints,
    reachedExit,
  };
}
