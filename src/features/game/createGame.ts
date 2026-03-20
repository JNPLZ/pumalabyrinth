import { createJoystick } from "../../components/joystick/createJoystick";
import type { CellType, Direction, GameState } from "../../types/game";
import { createGameState, movePlayer, resetGameState } from "./gameState";
import styles from "./game.module.css";

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowRight: { x: 1, y: 0 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }
};

function cellClassName(cellType: CellType, isPlayer: boolean): string {
  if (isPlayer) {
    return `${styles.cell} ${styles.player}`;
  }

  return `${styles.cell} ${styles[cellType]}`;
}

export function createGame(): HTMLElement {
  let state = createGameState();
  let renderGame = (): void => undefined;

  const shell = document.createElement("main");
  shell.className = styles.shell;

  const layout = document.createElement("div");
  layout.className = styles.layout;
  shell.append(layout);

  layout.append(createHeader(), createGamePanel());

  function createHeader(): HTMLElement {
    const header = document.createElement("section");
    header.className = `${styles.panel} ${styles.hero}`;

    const eyebrow = document.createElement("p");
    eyebrow.className = styles.eyebrow;
    eyebrow.textContent = "Kinder-Labyrinth";

    const title = document.createElement("h1");
    title.className = styles.title;
    title.textContent = "Puma Pepes Snack-Suche";

    const intro = document.createElement("p");
    intro.className = styles.intro;
    intro.textContent =
      "Finde den Ausgang auf der rechten Seite und sammle unterwegs moeglichst viele leckere Happen fuer Pepe den Puma.";

    const badges = document.createElement("div");
    badges.className = styles.badges;
    badges.append(
      createBadge("Pfeiltasten oder Steuerkreuz"),
      createBadge("Neues Labyrinth bei jedem Laden"),
      createBadge("Sammelt Snacks fuer Extrapunkte")
    );

    header.append(eyebrow, title, intro, badges);
    return header;
  }

  function createBadge(text: string): HTMLElement {
    const badge = document.createElement("span");
    badge.className = styles.badge;
    badge.textContent = text;
    return badge;
  }

  function createGamePanel(): HTMLElement {
    const panel = document.createElement("section");
    panel.className = `${styles.panel} ${styles.gameArea}`;

    const boardFrame = document.createElement("div");
    boardFrame.className = styles.boardFrame;

    const board = document.createElement("div");
    board.className = styles.board;
    board.setAttribute("role", "img");
    board.setAttribute("aria-label", "Labyrinth mit Puma, Snacks und Ausgang");
    boardFrame.append(board);

    const controls = document.createElement("aside");
    controls.className = styles.controls;

    const stats = document.createElement("div");
    stats.className = styles.badges;

    const scoreBadge = createBadge("");
    const snackBadge = createBadge("");
    stats.append(scoreBadge, snackBadge);

    const hint = document.createElement("p");
    hint.className = styles.hint;
    hint.textContent =
      "Tipp: Der Ausgang ist das gruene Feld am rechten Rand. Wandfelder blockieren deinen Weg.";

    const status = document.createElement("p");
    status.className = styles.status;
    status.setAttribute("aria-live", "polite");

    const actions = document.createElement("div");
    actions.className = styles.actions;

    const newGameButton = document.createElement("button");
    newGameButton.type = "button";
    newGameButton.className = styles.button;
    newGameButton.textContent = "Neues Labyrinth";
    newGameButton.addEventListener("click", () => {
      state = resetGameState();
      render();
    });

    const restartButton = document.createElement("button");
    restartButton.type = "button";
    restartButton.className = `${styles.button} ${styles.buttonSecondary}`;
    restartButton.textContent = "Von vorne";
    restartButton.addEventListener("click", () => {
      state = {
        ...state,
        player: { ...state.maze.start },
        score: 0,
        collectedSnacks: 0,
        finished: false
      };
      render();
    });

    actions.append(newGameButton, restartButton);

    const joystick = createJoystick((direction) => {
      state = movePlayer(state, direction);
      render();
    });

    controls.append(stats, hint, joystick, actions, status);
    panel.append(boardFrame, controls);

    function renderBoard(gameState: GameState): void {
      board.textContent = "";
      board.style.gridTemplateColumns = `repeat(${gameState.maze.width}, minmax(0, 1fr))`;

      for (let y = 0; y < gameState.maze.height; y += 1) {
        for (let x = 0; x < gameState.maze.width; x += 1) {
          const cell = document.createElement("div");
          const isPlayer = gameState.player.x === x && gameState.player.y === y;
          cell.className = cellClassName(gameState.maze.cells[y][x], isPlayer);
          board.append(cell);
        }
      }
    }

    function renderStats(gameState: GameState): void {
      scoreBadge.textContent = `Punkte: ${gameState.score}`;
      snackBadge.textContent = `Snacks: ${gameState.collectedSnacks}/${gameState.maze.totalSnacks}`;
      status.textContent = gameState.finished
        ? "Geschafft! Pepe ist draussen."
        : "Sammle Snacks und finde den Ausgang.";
    }

    function render(): void {
      renderBoard(state);
      renderStats(state);
    }

    renderGame = render;
    render();
    return panel;
  }

  window.addEventListener("keydown", (event) => {
    const direction = KEY_TO_DIRECTION[event.key];

    if (!direction) {
      return;
    }

    event.preventDefault();
    state = movePlayer(state, direction);
    renderGame();
  });

  return shell;
}
