// Maze rendering for Tide Maze: sand corridors, reef walls, flood water,
// pearls, currents, whirlpools, the coral exit and the diver.
// One job: draw one frame of the main maze canvas.
import { PALETTE, CANVAS } from './config.js';
import { cellKey, isOpenCell } from './maze.js';
import { tidePhaseAt, isCellFlooded, isCellWarning } from './tide.js';

export function computeMazeView(maze) {
  const cellSize = Math.max(12, Math.floor(Math.min((CANVAS.width - 24) / maze.width, (CANVAS.height - 24) / maze.height)));
  const offsetX = Math.floor((CANVAS.width - cellSize * maze.width) / 2);
  const offsetY = Math.floor((CANVAS.height - cellSize * maze.height) / 2);
  return { cellSize, offsetX, offsetY };
}

function drawPearl(ctx, cx, cy, r, frame) {
  const glow = 0.75 + 0.25 * Math.sin(frame / 9);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.7, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(244,240,255,${0.16 * glow})`;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.pearl;
  ctx.fill();
  ctx.strokeStyle = 'rgba(4,20,31,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.35, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}

function drawWhirlpool(ctx, cx, cy, r, frame) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(frame / 14);
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(0, 0, r * (0.5 + i * 0.35), (i * Math.PI * 2) / 3, (i * Math.PI * 2) / 3 + Math.PI * 0.8);
    ctx.strokeStyle = PALETTE.whirlpool;
    ctx.lineWidth = Math.max(2, r * 0.22);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCurrentArrow(ctx, cx, cy, r, current) {
  const angle = Math.atan2(current.dy, current.dx);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-r * 0.7, 0);
  ctx.lineTo(r * 0.7, 0);
  ctx.moveTo(r * 0.25, -r * 0.45);
  ctx.lineTo(r * 0.7, 0);
  ctx.lineTo(r * 0.25, r * 0.45);
  ctx.strokeStyle = PALETTE.current;
  ctx.lineWidth = Math.max(2, r * 0.28);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

export function drawMaze(ctx, world, frame) {
  const maze = world.maze;
  const view = computeMazeView(maze);
  const { cellSize, offsetX, offsetY } = view;
  const phase = tidePhaseAt(world.elapsed, world.level.tideCycle);
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
  ctx.fillStyle = '#03101a';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

  for (let y = 0; y < maze.height; y += 1) {
    for (let x = 0; x < maze.width; x += 1) {
      const px = offsetX + x * cellSize;
      const py = offsetY + y * cellSize;
      const open = maze.grid[y][x] === 0;
      if (!open) {
        ctx.fillStyle = PALETTE.wall;
        ctx.fillRect(px, py, cellSize, cellSize);
        ctx.fillStyle = PALETTE.wallTop;
        ctx.fillRect(px, py, cellSize, Math.max(2, cellSize * 0.12));
        continue;
      }
      const checker = (x + y) % 2 === 0;
      ctx.fillStyle = checker ? PALETTE.sand : PALETTE.sandDark;
      ctx.fillRect(px, py, cellSize, cellSize);
      const cell = { x, y };
      if (maze.lowCells.has(cellKey(x, y))) {
        ctx.fillStyle = 'rgba(27,127,158,0.22)';
        ctx.fillRect(px, py, cellSize, cellSize);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(px + 2, py + 2, Math.max(2, cellSize * 0.14), 2);
      }
      if (isCellWarning(maze, cell, phase)) {
        const shimmer = 0.25 + 0.3 * Math.abs(Math.sin(frame / 5 + x + y));
        ctx.fillStyle = `rgba(255,209,102,${shimmer})`;
        ctx.fillRect(px, py, cellSize, cellSize);
      }
      if (isCellFlooded(maze, cell, phase)) {
        const ripple = 0.55 + 0.15 * Math.sin(frame / 7 + x * 0.7 + y);
        ctx.fillStyle = `rgba(14,90,125,${ripple})`;
        ctx.fillRect(px, py, cellSize, cellSize);
        ctx.strokeStyle = 'rgba(142,240,226,0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px + 3, py + cellSize * 0.4 + Math.sin(frame / 6 + x) * 2);
        ctx.quadraticCurveTo(px + cellSize / 2, py + cellSize * 0.3, px + cellSize - 3, py + cellSize * 0.45);
        ctx.stroke();
      }
    }
  }

  if (world.hintPath.length > 0 && world.elapsed < world.hintUntil) {
    ctx.fillStyle = 'rgba(255,209,102,0.45)';
    for (const cell of world.hintPath) {
      ctx.fillRect(offsetX + cell.x * cellSize + 3, offsetY + cell.y * cellSize + 3, cellSize - 6, cellSize - 6);
    }
  }

  const cxOf = (x) => offsetX + x * cellSize + cellSize / 2;
  const cyOf = (y) => offsetY + y * cellSize + cellSize / 2;
  const r = cellSize * 0.32;

  for (const pearl of maze.pearls) {
    if (!pearl.taken) drawPearl(ctx, cxOf(pearl.x), cyOf(pearl.y), Math.max(4, r * 0.55), frame);
  }
  for (const whirl of maze.whirlpools) drawWhirlpool(ctx, cxOf(whirl.x), cyOf(whirl.y), Math.max(6, r), frame);
  for (const current of maze.currents) drawCurrentArrow(ctx, cxOf(current.x), cyOf(current.y), Math.max(6, r), current);

  const ex = cxOf(maze.exit.x);
  const ey = cyOf(maze.exit.y);
  const pulse = 0.7 + 0.3 * Math.sin(frame / 8);
  ctx.beginPath();
  ctx.arc(ex, ey, cellSize * 0.62 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,122,89,0.28)';
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.fillRect(ex - cellSize * 0.32, ey - cellSize * 0.32, cellSize * 0.64, cellSize * 0.64);
  ctx.fillStyle = PALETTE.coralGlow;
  ctx.fillRect(ex - cellSize * 0.18, ey - cellSize * 0.18, cellSize * 0.36, cellSize * 0.36);
  // EXIT label: dark outline + coral fill so it reads on sand, wall or margin alike.
  ctx.font = `bold ${Math.max(9, Math.floor(cellSize * 0.34))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#04141f';
  ctx.lineWidth = 3;
  ctx.strokeText('EXIT', ex, ey + cellSize * 0.42);
  ctx.fillStyle = PALETTE.coralGlow;
  ctx.fillText('EXIT', ex, ey + cellSize * 0.42);

  const px = cxOf(world.player.x);
  const py = cyOf(world.player.y) + Math.sin(frame / 6) * 1.5;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(7, r * 1.05), 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.player;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, Math.max(5, r * 0.72), 0, Math.PI * 2);
  ctx.fillStyle = '#eaf6f8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + r * 0.18, py, Math.max(3, r * 0.4), 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.playerDark;
  ctx.fill();
  // YOU label: dark outline so the light text reads on pale sand too.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold ${Math.max(10, Math.floor(cellSize * 0.3))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = '#04141f';
  ctx.lineWidth = 4;
  ctx.strokeText('YOU', px, py - cellSize * 0.62);
  ctx.fillText('YOU', px, py - cellSize * 0.62);

  if (world.flash > 0) {
    ctx.fillStyle = `rgba(244,240,255,${0.12 * world.flash})`;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  }
  return view;
}

export function mazeCellAt(maze, gx, gy) {
  return isOpenCell(maze.grid, gx, gy);
}
