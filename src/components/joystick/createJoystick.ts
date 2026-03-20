import type { Direction } from "../../types/game";
import styles from "./joystick.module.css";

type MoveHandler = (direction: Direction) => void;

const THRESHOLD = 12;
const REPEAT_MS = 140;

function getDirection(offsetX: number, offsetY: number): Direction | null {
  if (Math.abs(offsetX) < THRESHOLD && Math.abs(offsetY) < THRESHOLD) {
    return null;
  }

  if (Math.abs(offsetX) > Math.abs(offsetY)) {
    return offsetX > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 };
  }

  return offsetY > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 };
}

export function createJoystick(onMove: MoveHandler): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = styles.joystick;
  wrapper.setAttribute("aria-label", "Steuerkreuz");

  const base = document.createElement("div");
  base.className = styles.base;

  const thumb = document.createElement("div");
  thumb.className = styles.thumb;
  base.append(thumb);
  wrapper.append(base);

  let intervalId: number | null = null;
  let activePointerId: number | null = null;
  let currentDirection: Direction | null = null;

  function stopRepeating(): void {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  function resetThumb(): void {
    thumb.style.transform = "translate(-50%, -50%)";
    thumb.classList.remove(styles.thumbActive);
    currentDirection = null;
    stopRepeating();
  }

  function startRepeating(direction: Direction): void {
    stopRepeating();
    onMove(direction);
    intervalId = window.setInterval(() => {
      onMove(direction);
    }, REPEAT_MS);
  }

  function updateFromEvent(event: PointerEvent): void {
    const rect = base.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const rawX = event.clientX - centerX;
    const rawY = event.clientY - centerY;
    const maxRadius = rect.width * 0.24;
    const distance = Math.hypot(rawX, rawY);
    const factor = distance > maxRadius ? maxRadius / distance : 1;
    const offsetX = rawX * factor;
    const offsetY = rawY * factor;
    const nextDirection = getDirection(rawX, rawY);

    thumb.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;
    thumb.classList.add(styles.thumbActive);

    if (!nextDirection) {
      currentDirection = null;
      stopRepeating();
      return;
    }

    if (
      !currentDirection ||
      currentDirection.x !== nextDirection.x ||
      currentDirection.y !== nextDirection.y
    ) {
      currentDirection = nextDirection;
      startRepeating(nextDirection);
    }
  }

  base.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    activePointerId = event.pointerId;
    base.setPointerCapture(event.pointerId);
    updateFromEvent(event);
  });

  base.addEventListener("pointermove", (event) => {
    if (event.pointerId !== activePointerId) {
      return;
    }

    updateFromEvent(event);
  });

  function endPointer(event: PointerEvent): void {
    if (event.pointerId !== activePointerId) {
      return;
    }

    activePointerId = null;
    resetThumb();
  }

  base.addEventListener("pointerup", endPointer);
  base.addEventListener("pointercancel", endPointer);
  base.addEventListener("lostpointercapture", () => {
    activePointerId = null;
    resetThumb();
  });

  return wrapper;
}
