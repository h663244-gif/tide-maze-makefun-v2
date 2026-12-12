// Game state for Tide Maze: creating a run, moving the diver, pearls,
// currents, whirlpools, air, penalties, hints and winning.
import { LEVELS, TIDE_TUNING } from './config.js';
import { generateMaze, findPathBfs, cellKey, isOpenCell } from './maze.js';
import { tidePhaseAt, isCellFlooded } from './tide.js';

export function createWorld(levelIndex) {
  const level = LEVELS[levelIndex];
  const maze = generateMaze(level);
  const world = {
    levelIndex,
    level,
    maze,
    player: { x: maze.start.x, y: maze.start.y },
    moves: 0,
    elapsed: 0,
    penaltySeconds: 0,
    pearlsCollected: 0,
    air: TIDE_TUNING.maxAir,
    started: false,
    won: false,
    lost: false,
    paused: false,
    message: 'Reach the coral gate before the tide traps you.',
    explored: new Set(),
    walkQueue: [],
    hintUntil: 0,
    hintPath: [],
    flash: 0,
    lastEvent: '',
  };
  markExplored(world, world.player);
  return world;
}

export function totalTimeSeconds(world) {
  return Math.max(0, world.elapsed + world.penaltySeconds);
}

export function tidePhase(world) {
  return tidePhaseAt(world.elapsed, world.level.tideCycle);
}

export function markExplored(world, cell) {
  const dirs = [
    { dx: 0, dy: 0 },
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];
  for (const d of dirs) {
    const nx = cell.x + d.dx;
    const ny = cell.y + d.dy;
    if (isOpenCell(world.maze.grid, nx, ny)) world.explored.add(cellKey(nx, ny));
  }
}

export function exploredPercent(world) {
  let floorCount = 0;
  for (let y = 0; y < world.maze.height; y += 1) {
    for (let x = 0; x < world.maze.width; x += 1) {
      if (world.maze.grid[y][x] === 0) floorCount += 1;
    }
  }
  return floorCount === 0 ? 0 : Math.round((world.explored.size / floorCount) * 100);
}

function applyCellEffects(world, cell) {
  const phase = tidePhase(world);
  if (isCellFlooded(world.maze, cell, phase)) {
    world.air = Math.max(0, world.air - TIDE_TUNING.deepAirCost);
    world.message = 'Deep water! Air dropping — get to dry sand.';
    world.lastEvent = 'flood';
    if (world.air <= 0) {
      world.lost = true;
      world.message = 'Out of air. The tide wins this run — restart and try again.';
      world.lastEvent = 'lost';
      return;
    }
  } else {
    world.air = Math.min(TIDE_TUNING.maxAir, world.air + TIDE_TUNING.dryAirRegen);
  }
  for (const pearl of world.maze.pearls) {
    if (!pearl.taken && pearl.x === cell.x && pearl.y === cell.y) {
      pearl.taken = true;
      world.pearlsCollected += 1;
      world.penaltySeconds += TIDE_TUNING.pearlBonusSeconds;
      world.message = `Pearl ${world.pearlsCollected} of ${world.maze.pearls.length} — a little faster now.`;
      world.lastEvent = 'pearl';
      world.flash = 1;
    }
  }
  const whirl = world.maze.whirlpools.find((w) => w.x === cell.x && w.y === cell.y);
  if (whirl) {
    const partner = world.maze.whirlpools[whirl.partner];
    if (partner) {
      world.player = { x: partner.x, y: partner.y };
      world.penaltySeconds += TIDE_TUNING.whirlpoolPenaltySeconds;
      world.air = Math.max(0, world.air - TIDE_TUNING.whirlpoolAirCost);
      world.message = 'Whirlpool! A shortcut — but it costs time and air.';
      world.lastEvent = 'whirlpool';
      markExplored(world, world.player);
    }
  }
  if (cell.x === world.maze.exit.x && cell.y === world.maze.exit.y) {
    world.won = true;
    world.message = 'You reached the coral gate!';
    world.lastEvent = 'win';
  }
}

export function stepPlayer(world, dx, dy) {
  if (world.won || world.lost || world.paused) return false;
  const target = { x: world.player.x + dx, y: world.player.y + dy };
  if (!isOpenCell(world.maze.grid, target.x, target.y)) {
    world.message = 'Reef wall. Dead ends cost time — check the chart.';
    world.lastEvent = 'bump';
    return false;
  }
  world.started = true;
  world.player = target;
  world.moves += 1;
  world.lastEvent = 'move';
  markExplored(world, world.player);
  applyCellEffects(world, world.player);
  if (world.won || world.lost) return true;
  const current = world.maze.currents.find((c) => c.x === world.player.x && c.y === world.player.y);
  if (current) {
    const pushed = { x: world.player.x + current.dx, y: world.player.y + current.dy };
    if (isOpenCell(world.maze.grid, pushed.x, pushed.y)) {
      world.player = pushed;
      world.message = 'Current caught you — pushed one cell onward.';
      world.lastEvent = 'current';
      markExplored(world, world.player);
      applyCellEffects(world, world.player);
    }
  }
  return true;
}

export function queueWalkTo(world, cell) {
  const path = findPathBfs(world.maze, world.player, cell);
  world.walkQueue = path;
  return path.length;
}

export function advanceWalkQueue(world) {
  if (world.walkQueue.length === 0 || world.won || world.lost || world.paused) return;
  const next = world.walkQueue.shift();
  const dx = Math.sign(next.x - world.player.x);
  const dy = Math.sign(next.y - world.player.y);
  if (!stepPlayer(world, dx, dy)) world.walkQueue = [];
}

export function useHint(world) {
  if (world.won || world.lost) return;
  world.penaltySeconds += TIDE_TUNING.hintPenaltySeconds;
  world.hintPath = findPathBfs(world.maze, world.player, world.maze.exit);
  world.hintUntil = world.elapsed + 4;
  world.message = 'Hint: the glowing route costs +5 seconds.';
  world.lastEvent = 'hint';
}

export function restartLevel(world) {
  return createWorld(world.levelIndex);
}

export function nextLevelWorld(world) {
  const next = Math.min(LEVELS.length - 1, world.levelIndex + 1);
  return createWorld(next);
}
