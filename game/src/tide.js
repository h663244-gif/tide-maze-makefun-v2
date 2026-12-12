// Tide cycles for Tide Maze: low corridors flood on a repeating clock.
// Phases run LOW -> RISING (warning shimmer) -> HIGH (deep water) -> EBB,
// then the cycle repeats. Flooded cells stay walkable but cost air.
import { cellKey } from './maze.js';

export function tidePhaseAt(elapsedSeconds, cycleSeconds) {
  const t = ((elapsedSeconds % cycleSeconds) + cycleSeconds) % cycleSeconds;
  const frac = t / cycleSeconds;
  if (frac < 0.38) return { name: 'LOW TIDE', key: 'low', flooded: false, warning: false, untilNext: cycleSeconds * 0.38 - t };
  if (frac < 0.55) return { name: 'TIDE RISING', key: 'rising', flooded: false, warning: true, untilNext: cycleSeconds * 0.55 - t };
  if (frac < 0.80) return { name: 'HIGH TIDE', key: 'high', flooded: true, warning: false, untilNext: cycleSeconds * 0.80 - t };
  return { name: 'TIDE EBBING', key: 'ebb', flooded: true, warning: false, untilNext: cycleSeconds - t };
}

export function isCellFlooded(maze, cell, phase) {
  if (!phase.flooded) return false;
  return maze.lowCells.has(cellKey(cell.x, cell.y));
}

export function isCellWarning(maze, cell, phase) {
  if (!phase.warning) return false;
  return maze.lowCells.has(cellKey(cell.x, cell.y));
}

export function tideClockText(phase) {
  const secs = Math.max(0, Math.ceil(phase.untilNext));
  return `${phase.name} · ${secs}s`;
}

export function tideProgress(phase, elapsedSeconds, cycleSeconds) {
  const t = ((elapsedSeconds % cycleSeconds) + cycleSeconds) % cycleSeconds;
  return t / cycleSeconds;
}
