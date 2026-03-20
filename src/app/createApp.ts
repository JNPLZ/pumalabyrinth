import { createGame } from "../features/game/createGame";

export function createApp(root: HTMLElement): void {
  root.replaceChildren(createGame());
}
