import type { Direction } from "../../types/game";
import styles from "./joystick.module.css";

type MoveHandler = (direction: Direction) => void;

const THRESHOLD = 12;
const REPEAT_MS = 120;
const DRAG_ACTIVATION_DISTANCE = 10;

function getDirections(offsetX: number, offsetY: number): Direction[] {
  const horizontalDirection =
    Math.abs(offsetX) >= THRESHOLD ? { x: offsetX > 0 ? 1 : -1, y: 0 } : null;
  const verticalDirection =
    Math.abs(offsetY) >= THRESHOLD ? { x: 0, y: offsetY > 0 ? 1 : -1 } : null;

  if (Math.abs(offsetX) < THRESHOLD && Math.abs(offsetY) < THRESHOLD) {
    return [];
  }

  if (horizontalDirection && verticalDirection) {
    return Math.abs(offsetX) > Math.abs(offsetY)
      ? [horizontalDirection, verticalDirection]
      : [verticalDirection, horizontalDirection];
  }

  return horizontalDirection ? [horizontalDirection] : [verticalDirection!];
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
  let currentDirectionKey = "";
  let currentDirections: Direction[] = [];
  let nextDirectionIndex = 0;
  let dragStartX = 0;
  let dragStartY = 0;
  let isDragging = false;

  function stopRepeating(): void {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  function resetThumb(): void {
    thumb.style.transform = "translate(-50%, -50%)";
    thumb.classList.remove(styles.thumbActive);
    currentDirectionKey = "";
    currentDirections = [];
    nextDirectionIndex = 0;
    isDragging = false;
    stopRepeating();
  }

  function directionKey(directions: Direction[]): string {
    return directions.map((direction) => `${direction.x},${direction.y}`).join("|");
  }

  function emitMove(): void {
    if (currentDirections.length === 0) {
      return;
    }

    const direction = currentDirections[nextDirectionIndex];
    nextDirectionIndex = (nextDirectionIndex + 1) % currentDirections.length;
    onMove(direction);
  }

  function startRepeating(directions: Direction[]): void {
    stopRepeating();
    currentDirections = directions;
    nextDirectionIndex = 0;
    emitMove();
    intervalId = window.setInterval(() => {
      emitMove();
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
    const nextDirections = getDirections(rawX, rawY);
    const nextDirectionKey = directionKey(nextDirections);

    thumb.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;
    thumb.classList.add(styles.thumbActive);

    if (nextDirections.length === 0) {
      currentDirectionKey = "";
      currentDirections = [];
      nextDirectionIndex = 0;
      stopRepeating();
      return;
    }

    if (currentDirectionKey !== nextDirectionKey) {
      currentDirectionKey = nextDirectionKey;
      startRepeating(nextDirections);
    }
  }

  base.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    activePointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    isDragging = false;
    base.setPointerCapture(event.pointerId);
  });

  base.addEventListener("pointermove", (event) => {
    if (event.pointerId !== activePointerId) {
      return;
    }

    if (!isDragging) {
      const dragDistance = Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY);

      if (dragDistance < DRAG_ACTIVATION_DISTANCE) {
        return;
      }

      isDragging = true;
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
