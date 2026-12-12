// Deterministic staged scenes for Tide Maze screenshots.
// Each ?shot= value drives the real world forward with the real step
// function, then freezes the clocks so the frame loop renders it as-is.
// Staged runs detour for pearls first, so the shots show pearl collecting.
import { findPathBfs } from './maze.js';
import { stepPlayer } from './world.js';

function walkToCell(world, target, maxSteps) {
  let taken = 0;
  let guard = 0;
  while (taken < maxSteps && guard < 300) {
    guard += 1;
    if (world.won || world.lost) break;
    if (world.player.x === target.x && world.player.y === target.y) break;
    const path = findPathBfs(world.maze, world.player, target);
    if (path.length === 0) break;
    const next = path[0];
    const before = `${world.player.x},${world.player.y}`;
    stepPlayer(world, Math.sign(next.x - world.player.x), Math.sign(next.y - world.player.y));
    taken += 1;
    if (`${world.player.x},${world.player.y}` === before && !world.won) break;
  }
  return taken;
}

function collectNearestPearl(world, maxSteps) {
  let best = null;
  let bestLen = Infinity;
  for (const pearl of world.maze.pearls) {
    if (pearl.taken) continue;
    const path = findPathBfs(world.maze, world.player, pearl);
    if (path.length > 0 && path.length < bestLen) {
      best = pearl;
      bestLen = path.length;
    }
  }
  if (!best) return 0;
  const before = world.pearlsCollected;
  walkToCell(world, best, maxSteps);
  return world.pearlsCollected - before;
}

function walkAlongPath(world, stepsWanted) {
  return walkToCell(world, world.maze.exit, stepsWanted);
}

export function stageShot(world, shotName) {
  world.paused = false;
  world.walkQueue = [];
  world.hintPath = [];
  if (shotName === 'start') {
    world.elapsed = 0;
    world.started = false;
    world.message = 'The tide is out. Find the coral gate — chart the maze as you go.';
    return 'start';
  }
  if (shotName === 'play') {
    world.elapsed = 83;
    collectNearestPearl(world, 20);
    walkAlongPath(world, Math.max(0, 20 - world.moves));
    world.elapsed = 83;
    world.message = 'Pearl found! Each pearl gives back 2 seconds. The tide is coming.';
    return 'playing';
  }
  if (shotName === 'tide') {
    world.elapsed = 15;
    collectNearestPearl(world, 20);
    walkAlongPath(world, Math.max(0, 24 - world.moves));
    world.elapsed = 15;
    world.message = 'HIGH TIDE — low corridors are deep water. Every step there costs air — cross fast!';
    return 'playing';
  }
  if (shotName === 'win') {
    collectNearestPearl(world, 30);
    collectNearestPearl(world, 30);
    walkAlongPath(world, 400);
    world.elapsed = 101;
    world.message = 'You reached the coral gate!';
    return 'won';
  }
  return 'playing';
}
