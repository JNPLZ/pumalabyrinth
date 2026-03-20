import type { Direction } from "../../types/game";
import styles from "./joystick.module.css";

type MoveHandler = (direction: Direction) => void;

const DIRECTIONS: Record<string, Direction> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }
};

function createButton(label: string, directionKey: keyof typeof DIRECTIONS, onMove: MoveHandler): HTMLButtonElement {
  const button = document.createElement("button");
  let intervalId: number | null = null;

  button.type = "button";
  button.className = styles.button;
  button.textContent = label;
  button.setAttribute("aria-label", `Gehe nach ${directionKey}`);

  const startMoving = (): void => {
    button.classList.add(styles.buttonPressed);
    onMove(DIRECTIONS[directionKey]);

    intervalId = window.setInterval(() => {
      onMove(DIRECTIONS[directionKey]);
    }, 140);
  };

  const stopMoving = (): void => {
    button.classList.remove(styles.buttonPressed);

    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };

  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    startMoving();
  });

  button.addEventListener("pointerup", stopMoving);
  button.addEventListener("pointerleave", stopMoving);
  button.addEventListener("pointercancel", stopMoving);

  return button;
}

export function createJoystick(onMove: MoveHandler): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = styles.joystick;
  wrapper.setAttribute("aria-label", "Steuerkreuz");

  const topRow = document.createElement("div");
  topRow.className = styles.crossRow;
  topRow.append(createSpacer(), createButton("↑", "up", onMove), createSpacer());

  const middleRow = document.createElement("div");
  middleRow.className = styles.crossRow;
  middleRow.append(
    createButton("←", "left", onMove),
    createCenterKnob(),
    createButton("→", "right", onMove)
  );

  const bottomRow = document.createElement("div");
  bottomRow.className = styles.crossRow;
  bottomRow.append(createSpacer(), createButton("↓", "down", onMove), createSpacer());

  wrapper.append(topRow, middleRow, bottomRow);

  return wrapper;
}

function createSpacer(): HTMLDivElement {
  const spacer = document.createElement("div");
  spacer.className = styles.spacer;
  spacer.setAttribute("aria-hidden", "true");
  return spacer;
}

function createCenterKnob(): HTMLDivElement {
  const knob = document.createElement("div");
  knob.className = styles.button;
  knob.textContent = "●";
  knob.setAttribute("aria-hidden", "true");
  return knob;
}
