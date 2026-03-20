import { createJoystick } from "../../components/joystick/createJoystick";
import type {
  CellType,
  Direction,
  GameState,
  SnackType,
} from "../../types/game";
import { createGameState, movePlayer, resetGameState } from "./gameState";
import styles from "./game.module.css";

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowRight: { x: 1, y: 0 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
};

const SNACK_EMOJIS: Record<SnackType, string> = {
  deer: "🦌",
  fish: "🐟",
  bird: "🐦‍⬛",
  mouse: "🐁",
};

const SNACK_POINTS: Record<SnackType, number> = {
  deer: 25,
  fish: 15,
  bird: 10,
  mouse: 5,
};

interface CollectEffect {
  id: number;
  x: number;
  y: number;
  snack: SnackType;
  points: number;
}

function cloneGameState(gameState: GameState): GameState {
  return {
    ...gameState,
    player: { ...gameState.player },
    maze: {
      ...gameState.maze,
      start: { ...gameState.maze.start },
      exit: { ...gameState.maze.exit },
      cells: gameState.maze.cells.map((row) => [...row]),
      snacks: gameState.maze.snacks.map((row) => [...row]),
    },
  };
}

function cellClassName(cellType: CellType, isPlayer: boolean): string {
  if (isPlayer) {
    return `${styles.cell} ${styles.player}`;
  }

  return `${styles.cell} ${styles[cellType]}`;
}

export function createGame(): HTMLElement {
  let state = createGameState();
  let initialState = cloneGameState(state);
  let renderGame = (): void => undefined;
  let addCollectEffect = (_effect: CollectEffect): void => undefined;
  let nextEffectId = 1;
  let collectEffects: CollectEffect[] = [];
  const effectNodes = new Map<number, HTMLDivElement>();

  const shell = document.createElement("main");
  shell.className = styles.shell;

  const layout = document.createElement("div");
  layout.className = styles.layout;
  shell.append(layout);

  layout.append(createGamePanel());

  function createBadge(text: string): HTMLElement {
    const badge = document.createElement("span");
    badge.className = styles.badge;
    badge.textContent = text;
    return badge;
  }

  function createGamePanel(): HTMLElement {
    const panel = document.createElement("section");
    panel.className = `${styles.panel} ${styles.gameArea}`;

    const topBar = document.createElement("div");
    topBar.className = styles.topBar;

    const title = document.createElement("h1");
    title.className = styles.title;
    title.textContent = "Puma-Labyrinth";

    const stats = document.createElement("div");
    stats.className = styles.badges;

    const scoreBadge = createBadge("");
    const snackBadge = createBadge("");
    stats.append(snackBadge, scoreBadge);

    const actions = document.createElement("div");
    actions.className = styles.actions;

    const newGameButton = document.createElement("button");
    newGameButton.type = "button";
    newGameButton.className = `${styles.iconButton} ${styles.primaryAction}`;
    newGameButton.textContent = "⟳";
    newGameButton.title = "Neues Labyrinth";
    newGameButton.setAttribute("aria-label", "Neues Labyrinth");
    newGameButton.addEventListener("click", () => {
      clearCollectEffects();
      state = resetGameState();
      initialState = cloneGameState(state);
      render();
    });

    const restartButton = document.createElement("button");
    restartButton.type = "button";
    restartButton.className = styles.iconButton;
    restartButton.textContent = "↺";
    restartButton.title = "Von vorne";
    restartButton.setAttribute("aria-label", "Von vorne starten");
    restartButton.addEventListener("click", () => {
      clearCollectEffects();
      state = cloneGameState(initialState);
      render();
    });

    actions.append(newGameButton, restartButton);
    topBar.append(title, stats, actions);

    const boardFrame = document.createElement("div");
    boardFrame.className = styles.boardFrame;

    const board = document.createElement("div");
    board.className = styles.board;
    board.setAttribute("role", "img");
    board.setAttribute("aria-label", "Labyrinth mit Puma, Snacks und Ausgang");
    boardFrame.append(board);

    const effectsLayer = document.createElement("div");
    effectsLayer.className = styles.effectsLayer;
    boardFrame.append(effectsLayer);

    const controlsBar = document.createElement("aside");
    controlsBar.className = styles.controlsBar;

    const hint = document.createElement("p");
    hint.className = styles.hint;
    hint.textContent = "Gruen = Ausgang";

    const status = document.createElement("p");
    status.className = styles.status;
    status.setAttribute("aria-live", "polite");

    const joystick = createJoystick((direction) => {
      state = movePlayer(state, direction);
      render();
    });

    controlsBar.append(hint, joystick, status);
    panel.append(topBar, boardFrame, controlsBar);

    function updateBoardScale(gameState: GameState): void {
      if (!panel.isConnected) {
        return;
      }

      const panelStyles = window.getComputedStyle(panel);
      const gap = Number.parseFloat(panelStyles.rowGap) || 0;
      const paddingTop = Number.parseFloat(panelStyles.paddingTop) || 0;
      const paddingBottom = Number.parseFloat(panelStyles.paddingBottom) || 0;
      const paddingLeft = Number.parseFloat(panelStyles.paddingLeft) || 0;
      const paddingRight = Number.parseFloat(panelStyles.paddingRight) || 0;
      const topBarHeight = topBar.getBoundingClientRect().height;
      const controlsHeight = controlsBar.getBoundingClientRect().height;
      const availableWidth = Math.max(
        panel.clientWidth - paddingLeft - paddingRight - 6,
        120,
      );
      const availableHeight = Math.max(
        panel.clientHeight -
          paddingTop -
          paddingBottom -
          topBarHeight -
          controlsHeight -
          gap * 2 -
          6,
        120,
      );
      const cellSize = Math.max(
        14,
        Math.floor(
          Math.min(
            availableWidth / gameState.maze.width,
            availableHeight / gameState.maze.height,
          ),
        ),
      );

      boardFrame.style.height = `${availableHeight}px`;
      board.style.setProperty("--cell-size", `${cellSize}px`);
      effectsLayer.style.setProperty("--cell-size", `${cellSize}px`);
    }

    function renderBoard(gameState: GameState): void {
      board.textContent = "";
      board.style.gridTemplateColumns = `repeat(${gameState.maze.width}, minmax(0, 1fr))`;

      for (let y = 0; y < gameState.maze.height; y += 1) {
        for (let x = 0; x < gameState.maze.width; x += 1) {
          const cell = document.createElement("div");
          const isPlayer = gameState.player.x === x && gameState.player.y === y;
          cell.className = cellClassName(gameState.maze.cells[y][x], isPlayer);

          const snack = gameState.maze.snacks[y][x];
          if (!isPlayer && snack) {
            const emoji = document.createElement("span");
            emoji.className = styles.snackEmoji;
            emoji.textContent = SNACK_EMOJIS[snack];
            emoji.setAttribute("aria-hidden", "true");
            cell.append(emoji);
          }

          board.append(cell);
        }
      }
    }

    function renderStats(gameState: GameState): void {
      scoreBadge.textContent = `Punkte ${gameState.score}`;
      snackBadge.textContent = `Snacks ${gameState.collectedSnacks}/${gameState.maze.totalSnacks}`;
      status.textContent = gameState.finished ? "Geschafft!" : "";
    }

    function clearCollectEffects(): void {
      collectEffects = [];
      effectNodes.forEach((node) => node.remove());
      effectNodes.clear();
    }

    function updateEffectPositions(): void {
      const boardRect = board.getBoundingClientRect();
      const frameRect = boardFrame.getBoundingClientRect();
      const leftOffset = boardRect.left - frameRect.left;
      const topOffset = boardRect.top - frameRect.top;

      for (const effect of collectEffects) {
        const item = effectNodes.get(effect.id);

        if (!item) {
          continue;
        }

        item.style.left = `calc(${leftOffset}px + (${effect.x} + 0.5) * var(--cell-size))`;
        item.style.top = `calc(${topOffset}px + (${effect.y} + 0.5) * var(--cell-size))`;
      }
    }

    addCollectEffect = (effect: CollectEffect): void => {
      const item = document.createElement("div");
      item.className = styles.collectEffect;

      const emoji = document.createElement("span");
      emoji.className = styles.collectEmoji;
      emoji.textContent = SNACK_EMOJIS[effect.snack];

      const points = document.createElement("span");
      points.className = styles.collectPoints;
      points.textContent = `+${effect.points}`;

      item.append(emoji, points);
      effectsLayer.append(item);
      effectNodes.set(effect.id, item);
      updateEffectPositions();
    };

    function render(): void {
      updateBoardScale(state);
      renderBoard(state);
      renderStats(state);
      updateEffectPositions();
    }

    renderGame = render;
    requestAnimationFrame(render);

    window.addEventListener("resize", render);
    return panel;
  }

  window.addEventListener("keydown", (event) => {
    const direction = KEY_TO_DIRECTION[event.key];

    if (!direction) {
      return;
    }

    event.preventDefault();
    const nextX = state.player.x + direction.x;
    const nextY = state.player.y + direction.y;
    const collectedSnack = state.maze.snacks[nextY]?.[nextX] ?? null;

    state = movePlayer(state, direction);

    if (collectedSnack) {
      const effectId = nextEffectId;
      nextEffectId += 1;

      const effect: CollectEffect = {
        id: effectId,
        x: nextX,
        y: nextY,
        snack: collectedSnack,
        points: SNACK_POINTS[collectedSnack],
      };

      collectEffects = [...collectEffects, effect];
      addCollectEffect(effect);

      window.setTimeout(() => {
        collectEffects = collectEffects.filter((effect) => effect.id !== effectId);
        effectNodes.get(effectId)?.remove();
        effectNodes.delete(effectId);
      }, 1100);
    }

    renderGame();
  });

  return shell;
}
