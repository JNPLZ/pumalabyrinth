# Puma-Labyrinth

Puma-Labyrinth is a small browser game built with Vite and TypeScript. You guide a puma through a procedurally generated maze, collect snacks and pellets for points, and try to reach the exit on the right side of the board.

## Game Overview

- Each run creates a new random maze.
- The goal is to find the green exit tile on the right edge of the maze.
- You can collect animals and pellets on the way to increase your score.
- The game includes three difficulty levels: easy, medium, and hard.
- Sound effects can be toggled on and off in the top bar.
- After finishing a level, you can replay the same maze or start a new one.

## Controls

- Use the arrow keys on desktop.
- Use the on-screen joystick on touch devices.
- Use the top bar buttons to mute sound, start a new maze, or restart the current level.

## Scoring

- Mouse: 5 points
- Bird: 10 points
- Fish: 15 points
- Deer: 25 points
- Pellet: 1 point
- Reaching the exit: 25 points

## Tech Stack

- Vite
- TypeScript
- Plain DOM rendering with modular CSS
- Web Audio API for simple sound effects

## Run Locally

### Requirements

- A current Node.js version
- npm

### Install dependencies

```bash
npm install
```

### Start the development server

```bash
npm run dev
```

Vite will print a local URL in the terminal, usually `http://localhost:5173`.

### Create a production build

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

## Notes

- The README is in English, but the current in-game UI text is still in German.
- The project uses `package-lock.json`, so npm is the expected package manager.
- If you have multiple Node versions installed, make sure a modern one is active before running the npm scripts. In this workspace, Node 12 was too old for the installed Vite and TypeScript versions.
