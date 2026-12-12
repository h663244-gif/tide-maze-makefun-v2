// Input for Tide Maze: keyboard, mouse click-to-walk, and on-screen buttons.
// One job: turn presses and clicks into world steps, never drawing anything.
import { stepPlayer, queueWalkTo } from './world.js';

const KEY_DIRS = {
  ArrowUp: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  w: { dx: 0, dy: -1 },
  s: { dx: 0, dy: 1 },
  a: { dx: -1, dy: 0 },
  d: { dx: 1, dy: 0 },
  W: { dx: 0, dy: -1 },
  S: { dx: 0, dy: 1 },
  A: { dx: -1, dy: 0 },
  D: { dx: 1, dy: 0 },
};

export function bindKeyboard(worldHolder, onAction) {
  document.addEventListener('keydown', (event) => {
    const world = worldHolder.world;
    if (!world) return;
    if (event.key === 'p' || event.key === 'P') {
      onAction('pause');
      event.preventDefault();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      onAction('restart');
      event.preventDefault();
      return;
    }
    if (event.key === 'h' || event.key === 'H') {
      onAction('hint');
      event.preventDefault();
      return;
    }
    const dir = KEY_DIRS[event.key];
    if (dir) {
      // No movement before the run starts: keys pressed behind the
      // start overlay used to move the diver and fill the chart
      // while the timer was frozen.
      if (!world.started) return;
      world.walkQueue = [];
      stepPlayer(world, dir.dx, dir.dy);
      onAction('step');
      event.preventDefault();
    }
  });
}

export function canvasCellFromEvent(event, canvas, maze, view) {
  const rect = canvas.getBoundingClientRect();
  const px = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const py = ((event.clientY - rect.top) / rect.height) * canvas.height;
  const gx = Math.floor((px - view.offsetX) / view.cellSize);
  const gy = Math.floor((py - view.offsetY) / view.cellSize);
  if (gx < 0 || gy < 0 || gx >= maze.width || gy >= maze.height) return null;
  return { x: gx, y: gy };
}

export function bindCanvasClick(canvas, worldHolder, viewHolder, onAction) {
  canvas.addEventListener('click', (event) => {
    const world = worldHolder.world;
    if (!world || !world.started || world.won || world.lost || world.paused) return;
    const cell = canvasCellFromEvent(event, canvas, world.maze, viewHolder.view);
    if (!cell) return;
    const steps = queueWalkTo(world, cell);
    if (steps > 0) onAction('walk');
  });
}

export function bindDirectionPad(worldHolder, onAction) {
  const buttons = document.querySelectorAll('[data-dir]');
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const world = worldHolder.world;
      if (!world || !world.started) return;
      const dx = Number(button.dataset.dx || 0);
      const dy = Number(button.dataset.dy || 0);
      world.walkQueue = [];
      stepPlayer(world, dx, dy);
      onAction('step');
    });
  });
}
