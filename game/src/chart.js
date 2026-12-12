// The filling chart for Tide Maze: a small map that reveals only the
// cells the diver has explored, plus the coral exit once it is near.
// One job: draw the chart canvas and report how much is charted.
import { PALETTE, CHART } from './config.js';
import { exploredPercent } from './world.js';

export function drawChart(ctx, world) {
  const maze = world.maze;
  const cellW = CHART.width / maze.width;
  const cellH = CHART.height / maze.height;
  ctx.clearRect(0, 0, CHART.width, CHART.height);
  ctx.fillStyle = '#03101a';
  ctx.fillRect(0, 0, CHART.width, CHART.height);
  for (let y = 0; y < maze.height; y += 1) {
    for (let x = 0; x < maze.width; x += 1) {
      const key = `${x},${y}`;
      const px = x * cellW;
      const py = y * cellH;
      if (!world.explored.has(key)) {
        ctx.fillStyle = '#0a2436';
        ctx.fillRect(px, py, cellW - 0.5, cellH - 0.5);
        continue;
      }
      if (maze.grid[y][x] === 1) {
        ctx.fillStyle = PALETTE.wallTop;
      } else {
        ctx.fillStyle = PALETTE.sand;
      }
      ctx.fillRect(px, py, cellW - 0.5, cellH - 0.5);
    }
  }
  const exitKey = `${maze.exit.x},${maze.exit.y}`;
  if (world.explored.has(exitKey)) {
    ctx.fillStyle = PALETTE.coral;
    ctx.fillRect(maze.exit.x * cellW, maze.exit.y * cellH, cellW - 0.5, cellH - 0.5);
  }
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(world.player.x * cellW + cellW / 2, world.player.y * cellH + cellH / 2, Math.max(3, cellW * 0.4), 0, Math.PI * 2);
  ctx.fill();
  return exploredPercent(world);
}

export function chartLabel(world) {
  return `Chart ${exploredPercent(world)}%`;
}
