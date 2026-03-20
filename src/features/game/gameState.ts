import type { Direction, GameState, Position, SnackType } from "../../types/game";
import { playSnackSound, playWinSound } from "./audio";
import { generateMaze } from "./mazeGenerator";

const SNACK_SCORES: Record<SnackType, number> = {
  deer: 25,
  fish: 15,
  bird: 10,
  mouse: 5
};

function clonePosition(position: Position): Position {
  return { x: position.x, y: position.y };
}

export function createGameState(): GameState {
  const maze = generateMaze();

  return {
    maze,
    player: clonePosition(maze.start),
    score: 0,
    collectedSnacks: 0,
    finished: false
  };
}

export function resetGameState(): GameState {
  return createGameState();
}

export function movePlayer(state: GameState, direction: Direction): GameState {
  if (state.finished) {
    return state;
  }

  const nextX = state.player.x + direction.x;
  const nextY = state.player.y + direction.y;
  const targetCell = state.maze.cells[nextY]?.[nextX];

  if (!targetCell || targetCell === "wall") {
    return state;
  }

  const nextState: GameState = {
    ...state,
    maze: {
      ...state.maze,
      cells: state.maze.cells.map((row) => [...row]),
      snacks: state.maze.snacks.map((row) => [...row])
    },
    player: { x: nextX, y: nextY }
  };

  const snack = nextState.maze.snacks[nextY][nextX];

  if (snack) {
    nextState.maze.snacks[nextY][nextX] = null;
    nextState.score += SNACK_SCORES[snack];
    nextState.collectedSnacks += 1;
    playSnackSound();
  }

  if (targetCell === "exit") {
    nextState.finished = true;
    nextState.score += 25;
    playWinSound();
  }

  return nextState;
}
