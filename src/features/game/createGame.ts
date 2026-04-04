import { createJoystick } from "../../components/joystick/createJoystick";
import type { CellType, Difficulty, Direction, SnackType } from "../../types/game";
import {
  cloneGameState,
  createGameState,
  movePlayer,
  resetGameState,
} from "./gameState";
import { isSoundEnabled, setSoundEnabled } from "./audio";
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

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Einfach",
  medium: "Mittel",
  hard: "Schwer",
};

type ViewMode = "start" | "playing" | "completed";

interface CollectEffect {
  id: number;
  x: number;
  y: number;
  snack: SnackType;
  points: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function cellClassName(cellType: CellType, isPlayer: boolean): string {
  if (isPlayer) {
    return `${styles.cell} ${styles.player}`;
  }

  return `${styles.cell} ${styles[cellType]}`;
}

export function createGame(): HTMLElement {
  let difficulty: Difficulty = "easy";
  let mode: ViewMode = "start";
  let state = createGameState(difficulty);
  let initialState = cloneGameState(state);
  let completedScore = 0;
  let nextEffectId = 1;
  let renderFrame = 0;
  let collectEffects: CollectEffect[] = [];
  const effectNodes = new Map<number, HTMLDivElement>();
  const effectTimers = new Map<number, number>();

  const shell = document.createElement("main");
  shell.className = styles.shell;

  const layout = document.createElement("section");
  layout.className = styles.layout;
  shell.append(layout);

  const gameArea = document.createElement("div");
  gameArea.className = styles.gameArea;
  layout.append(gameArea);

  const topBar = document.createElement("header");
  topBar.className = styles.topBar;
  gameArea.append(topBar);

  const title = document.createElement("h1");
  title.className = styles.title;
  const titleButton = document.createElement("button");
  titleButton.type = "button";
  titleButton.className = styles.titleButton;
  titleButton.textContent = "Puma-Labyrinth";
  titleButton.setAttribute("aria-label", "Zum Startmenue");
  title.append(titleButton);
  topBar.append(title);

  const stats = document.createElement("div");
  stats.className = styles.badges;
  topBar.append(stats);

  const scoreBadge = document.createElement("span");
  scoreBadge.className = styles.badge;
  stats.append(scoreBadge);

  const actions = document.createElement("div");
  actions.className = styles.actions;
  topBar.append(actions);

  const soundButton = createIconButton("🔊", "Ton an oder aus");
  const newGameButton = createIconButton("⟳", "Neues Labyrinth");
  const restartButton = createIconButton("↺", "Level neu starten");
  actions.append(soundButton, newGameButton, restartButton);

  const boardFrame = document.createElement("div");
  boardFrame.className = styles.boardFrame;
  gameArea.append(boardFrame);

  const board = document.createElement("div");
  board.className = styles.board;
  board.setAttribute("role", "img");
  board.setAttribute("aria-label", "Labyrinth mit Puma, Punkten, Tieren und Ausgang");
  boardFrame.append(board);

  const effectsLayer = document.createElement("div");
  effectsLayer.className = styles.effectsLayer;
  boardFrame.append(effectsLayer);

  const controlsBar = document.createElement("div");
  controlsBar.className = styles.controlsBar;
  gameArea.append(controlsBar);

  const joystick = createJoystick((directions) => {
    handleMovePattern(directions);
  });

  const status = document.createElement("p");
  status.className = styles.status;
  status.setAttribute("aria-live", "polite");
  controlsBar.append(joystick, status);

  const overlay = document.createElement("section");
  overlay.className = styles.overlay;
  gameArea.append(overlay);

  const overlayCard = document.createElement("div");
  overlayCard.className = styles.overlayCard;
  overlay.append(overlayCard);

  const overlayTitle = document.createElement("h2");
  overlayTitle.className = styles.overlayTitle;

  const overlayText = document.createElement("p");
  overlayText.className = styles.overlayText;

  const overlayScore = document.createElement("p");
  overlayScore.className = styles.overlayScore;

  const difficultyField = document.createElement("fieldset");
  difficultyField.className = styles.difficultyField;

  const difficultyLegend = document.createElement("legend");
  difficultyLegend.className = styles.difficultyLegend;
  difficultyLegend.textContent = "Schwierigkeit";

  const difficultyOptions = document.createElement("div");
  difficultyOptions.className = styles.difficultyOptions;
  difficultyField.append(difficultyLegend, difficultyOptions);

  const difficultyInputs = new Map<Difficulty, HTMLInputElement>();
  for (const value of ["easy", "medium", "hard"] as Difficulty[]) {
    const label = document.createElement("label");
    label.className = styles.difficultyOption;

    const input = document.createElement("input");
    input.type = "radio";
    input.name = "difficulty";
    input.value = value;
    input.checked = value === difficulty;
    input.addEventListener("change", () => {
      difficulty = value;
      if (mode !== "playing") {
        clearCollectEffects();
        state = createGameState(difficulty);
        initialState = cloneGameState(state);
      }
      scheduleRender();
    });

    const text = document.createElement("span");
    text.textContent = DIFFICULTY_LABELS[value];

    label.append(input, text);
    difficultyOptions.append(label);
    difficultyInputs.set(value, input);
  }

  const overlayActions = document.createElement("div");
  overlayActions.className = styles.overlayActions;

  const startButton = document.createElement("button");
  startButton.type = "button";
  startButton.className = `${styles.overlayButton} ${styles.overlayPrimary}`;

  const replayButton = document.createElement("button");
  replayButton.type = "button";
  replayButton.className = styles.overlayButton;
  replayButton.textContent = "Level nochmal";

  overlayActions.append(startButton, replayButton);
  overlayCard.append(
    overlayTitle,
    overlayText,
    overlayScore,
    difficultyField,
    overlayActions,
  );

  function createIconButton(icon: string, label: string): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = styles.iconButton;
    button.textContent = icon;
    button.setAttribute("aria-label", label);
    button.title = label;
    return button;
  }

  function clearCollectEffects(): void {
    collectEffects = [];
    effectTimers.forEach((timer) => window.clearTimeout(timer));
    effectTimers.clear();
    effectNodes.forEach((node) => node.remove());
    effectNodes.clear();
  }

  function openStartMenu(): void {
    clearCollectEffects();
    mode = "start";
    state = createGameState(difficulty);
    initialState = cloneGameState(state);
    scheduleRender();
  }

  function startLevel(): void {
    clearCollectEffects();
    state = resetGameState(difficulty);
    initialState = cloneGameState(state);
    mode = "playing";
    scheduleRender();
  }

  function replayLevel(): void {
    clearCollectEffects();
    state = createGameState(difficulty, initialState.maze);
    mode = "playing";
    scheduleRender();
  }

  function finishLevel(): void {
    completedScore = state.score;
    mode = "completed";
    scheduleRender();
  }

  function isCompactLayout(): boolean {
    return (
      window.matchMedia("(max-width: 820px)").matches ||
      window.matchMedia("(pointer: coarse)").matches
    );
  }

  function isSideBySideLayout(): boolean {
    return isCompactLayout() && window.matchMedia("(orientation: landscape)").matches;
  }

  function getMinimumBottomSpace(): number {
    return isSideBySideLayout() ? 100 : 75;
  }

  function updateBoardScale(): void {
    const availableWidth = Math.max(boardFrame.clientWidth - 10, 120);
    let availableHeight = Math.max(boardFrame.clientHeight - 10, 120);
    const boardStyles = window.getComputedStyle(board);
    const gap = Number.parseFloat(boardStyles.columnGap || boardStyles.gap) || 0;
    const paddingX =
      (Number.parseFloat(boardStyles.paddingLeft) || 0) +
      (Number.parseFloat(boardStyles.paddingRight) || 0);
    const paddingY =
      (Number.parseFloat(boardStyles.paddingTop) || 0) +
      (Number.parseFloat(boardStyles.paddingBottom) || 0);

    if (isCompactLayout() && !isSideBySideLayout()) {
      const minimumJoystickSize = 96;
      const minimumBottomSpace = getMinimumBottomSpace();
      const controlChrome = status.offsetHeight + 36;
      const layoutHeight = Math.max(gameArea.clientHeight - topBar.offsetHeight, 120);

      availableHeight = Math.max(
        Math.min(
          layoutHeight - minimumJoystickSize - minimumBottomSpace - controlChrome,
          layoutHeight,
        ),
        120,
      );
    }

    const widthCellSize = Math.floor(
      (availableWidth - paddingX - gap * (state.maze.width - 1)) / state.maze.width,
    );
    const heightCellSize = Math.floor(
      (availableHeight - paddingY - gap * (state.maze.height - 1)) / state.maze.height,
    );
    const cellSize = Math.max(8, Math.min(widthCellSize, heightCellSize));

    board.style.setProperty("--cell-size", `${cellSize}px`);
  }

  function updateJoystickScale(): void {
    if (!isCompactLayout()) {
      joystick.style.removeProperty("--joystick-size");
      return;
    }

    const statusHeight = status.offsetHeight;
    const reservedBottomSpace = getMinimumBottomSpace();
    const verticalPadding = 32;
    const usableHeight =
      controlsBar.clientHeight - statusHeight - reservedBottomSpace - verticalPadding;
    const usableWidth = controlsBar.clientWidth - 24;
    const nextSize = clamp(
      Math.min(usableHeight * 0.78, usableWidth * 0.58, 250),
      96,
      250,
    );

    joystick.style.setProperty("--joystick-size", `${Math.round(nextSize)}px`);
  }

  function renderBoard(): void {
    board.textContent = "";
    board.style.gridTemplateColumns = `repeat(${state.maze.width}, minmax(0, 1fr))`;

    for (let y = 0; y < state.maze.height; y += 1) {
      for (let x = 0; x < state.maze.width; x += 1) {
        const cell = document.createElement("div");
        const isPlayer = state.player.x === x && state.player.y === y;
        cell.className = cellClassName(state.maze.cells[y][x], isPlayer);
        cell.dataset.x = String(x);
        cell.dataset.y = String(y);

        if (!isPlayer) {
          const animal = state.maze.animals[y][x];
          if (animal) {
            const emoji = document.createElement("span");
            emoji.className = styles.snackEmoji;
            emoji.textContent = SNACK_EMOJIS[animal];
            emoji.setAttribute("aria-hidden", "true");
            cell.append(emoji);
          } else if (state.maze.pellets[y][x]) {
            const pellet = document.createElement("span");
            pellet.className = styles.pellet;
            pellet.setAttribute("aria-hidden", "true");
            cell.append(pellet);
          }
        }

        board.append(cell);
      }
    }
  }

  function updateEffectPositions(): void {
    for (const effect of collectEffects) {
      const item = effectNodes.get(effect.id);
      const cell = board.querySelector<HTMLElement>(
        `[data-x="${effect.x}"][data-y="${effect.y}"]`,
      );

      if (!item || !cell) {
        continue;
      }

      const cellRect = cell.getBoundingClientRect();
      const frameRect = boardFrame.getBoundingClientRect();
      item.style.left = `${cellRect.left - frameRect.left + cellRect.width / 2}px`;
      item.style.top = `${cellRect.top - frameRect.top + cellRect.height / 2}px`;
    }
  }

  function addCollectEffect(effect: CollectEffect): void {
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

    window.requestAnimationFrame(() => {
      item.classList.add(styles.collectEffectVisible);
    });

    const timer = window.setTimeout(() => {
      collectEffects = collectEffects.filter((entry) => entry.id !== effect.id);
      effectNodes.get(effect.id)?.remove();
      effectNodes.delete(effect.id);
      effectTimers.delete(effect.id);
    }, 1300);

    effectTimers.set(effect.id, timer);
  }

  function renderOverlay(): void {
    const showingOverlay = mode !== "playing";
    overlay.classList.toggle(styles.hidden, !showingOverlay);
    controlsBar.classList.toggle(styles.hidden, showingOverlay);

    if (mode === "start") {
      overlayTitle.textContent = "Puma-Labyrinth";
      overlayText.textContent =
        "Pfeiltasten oder Steuerkreuz. Sammle Punkte und finde rechts den Ausgang.";
      overlayScore.textContent = "";
      startButton.textContent = "Starten";
      replayButton.classList.add(styles.hidden);
    } else {
      overlayTitle.textContent = "Geschafft!";
      overlayText.textContent =
        "Du hast den Ausgang gefunden. Spiele das gleiche Level nochmal oder starte ein neues.";
      overlayScore.textContent = `Deine Punkte: ${completedScore}`;
      startButton.textContent = "Neues Level";
      replayButton.classList.remove(styles.hidden);
    }
  }

  function renderStats(): void {
    scoreBadge.textContent = `Punkte ${state.score}`;
    soundButton.textContent = isSoundEnabled() ? "🔊" : "🔇";
    status.textContent = "";
  }

  function renderNow(): void {
    difficultyInputs.get(difficulty)!.checked = true;
    renderOverlay();
    renderStats();
    updateBoardScale();
    renderBoard();
    updateJoystickScale();
    updateEffectPositions();
  }

  function scheduleRender(): void {
    window.cancelAnimationFrame(renderFrame);
    renderFrame = window.requestAnimationFrame(() => {
      renderNow();
    });
  }

  function handleMove(direction: Direction): void {
    if (mode !== "playing") {
      return;
    }

    const result = movePlayer(state, direction);
    state = result.state;

    if (result.collectedAnimal) {
      const effect: CollectEffect = {
        id: nextEffectId,
        x: state.player.x,
        y: state.player.y,
        snack: result.collectedAnimal,
        points: result.animalPoints,
      };
      nextEffectId += 1;
      collectEffects = [...collectEffects, effect];
      addCollectEffect(effect);
    }

    if (result.reachedExit) {
      finishLevel();
      return;
    }

    scheduleRender();
  }

  function handleMovePattern(directions: Direction[]): void {
    for (const direction of directions) {
      if (mode !== "playing") {
        return;
      }

      handleMove(direction);
    }
  }

  titleButton.addEventListener("click", () => {
    openStartMenu();
  });

  soundButton.addEventListener("click", () => {
    setSoundEnabled(!isSoundEnabled());
    renderStats();
  });

  newGameButton.addEventListener("click", () => {
    startLevel();
  });

  restartButton.addEventListener("click", () => {
    replayLevel();
  });

  startButton.addEventListener("click", () => {
    startLevel();
  });

  replayButton.addEventListener("click", () => {
    replayLevel();
  });

  window.addEventListener("keydown", (event) => {
    const direction = KEY_TO_DIRECTION[event.key];

    if (!direction) {
      return;
    }

    event.preventDefault();
    handleMove(direction);
  });

  window.addEventListener("resize", scheduleRender);
  scheduleRender();

  return shell;
}
