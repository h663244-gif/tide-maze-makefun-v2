// Tide Maze boot and frame loop: HUD, overlays, tide clock, walk queue,
// staged screenshots, and the play-test handle on window.
import { LEVELS } from './config.js';
import { createWorld, totalTimeSeconds, tidePhase, exploredPercent, useHint, nextLevelWorld } from './world.js';
import { drawMaze, computeMazeView } from './render.js';
import { drawChart, chartLabel } from './chart.js';
import { bindKeyboard, bindCanvasClick, bindDirectionPad } from './input.js';
import { playEventSound, setSoundOn, isSoundOn } from './audio.js';
import { stageShot } from './shots.js';
import { tideClockText, tideProgress } from './tide.js';
import { findPathBfs } from './maze.js';
import { stepPlayer } from './world.js';

const holder = { world: createWorld(0) };
const viewHolder = { view: computeMazeView(holder.world.maze) };
let frame = 0;
let lastTick = 0;
let walkTimer = 0;
let overlayMode = 'start';
let lastSoundEvent = '';

const mazeCanvas = document.getElementById('maze-canvas');
const chartCanvas = document.getElementById('chart-canvas');
const mazeCtx = mazeCanvas.getContext('2d');
const chartCtx = chartCanvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const overlayStats = document.getElementById('overlay-stats');
const btnStart = document.getElementById('btn-start');
const btnNext = document.getElementById('btn-next');

function formatTime(totalSeconds) {
  const s = Math.floor(totalSeconds);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function refreshHud() {
  const world = holder.world;
  const phase = tidePhase(world);
  document.getElementById('hud-level').textContent = `${world.levelIndex + 1} · ${world.level.name}`;
  document.getElementById('hud-time').textContent = formatTime(totalTimeSeconds(world));
  document.getElementById('hud-moves').textContent = String(world.moves);
  document.getElementById('hud-pearls').textContent = `${world.pearlsCollected} / ${world.maze.pearls.length}`;
  document.getElementById('hud-tide').textContent = tideClockText(phase);
  document.getElementById('hud-air').textContent = String(Math.round(world.air));
  document.getElementById('hud-chart').textContent = `${exploredPercent(world)}%`;
  document.getElementById('tidefill').style.width = `${Math.round(tideProgress(phase, world.elapsed, world.level.tideCycle) * 100)}%`;
  document.getElementById('tidefill').style.background = phase.flooded ? '#0e5a7d' : phase.warning ? '#ffd166' : '#1b7f9e';
  document.getElementById('chart-label').textContent = `${chartLabel(world)} — dark water is unexplored`;
  document.getElementById('message').textContent = world.message;
  document.getElementById('status').textContent = `${world.message} Time ${formatTime(totalTimeSeconds(world))}, ${world.moves} moves.`;
  btnStart.textContent = world.won || world.lost ? 'PLAY THIS LEVEL AGAIN' : `DIVE IN — START LEVEL ${world.levelIndex + 1}`;
}

function showOverlay(mode) {
  overlayMode = mode;
  const world = holder.world;
  if (mode === 'start') {
    overlay.style.display = 'flex';
    overlayTitle.textContent = 'TIDE MAZE';
    overlayText.textContent = 'The tide floods the low corridors on a timer. Shimmering sand means water is coming — deep water costs air. Grab pearls, ride currents, dodge whirlpools, and reach the coral EXIT gate.';
    overlayStats.textContent = '';
    btnStart.style.display = 'inline-block';
    btnNext.style.display = 'none';
  } else if (mode === 'won') {
    overlay.style.display = 'flex';
    overlayTitle.textContent = world.levelIndex + 1 >= LEVELS.length ? 'ABYSS GATE CLEARED!' : 'CORAL GATE REACHED!';
    overlayText.textContent = world.levelIndex + 1 >= LEVELS.length
      ? 'All five tides beaten. The whole reef is charted — you are the Tide Master.'
      : 'The gate glows behind you. The next tide runs faster and floods more corridors.';
    overlayStats.textContent = `Time ${formatTime(totalTimeSeconds(world))} · ${world.moves} moves · ${world.pearlsCollected}/${world.maze.pearls.length} pearls · Chart ${exploredPercent(world)}%`;
    btnStart.style.display = 'inline-block';
    btnStart.textContent = 'PLAY THIS LEVEL AGAIN';
    btnNext.style.display = world.levelIndex + 1 >= LEVELS.length ? 'none' : 'inline-block';
  } else if (mode === 'lost') {
    overlay.style.display = 'flex';
    overlayTitle.textContent = 'OUT OF AIR';
    overlayText.textContent = 'The tide wins this run. Watch for shimmering sand, cross low corridors at low tide, and restart.';
    overlayStats.textContent = `Time ${formatTime(totalTimeSeconds(world))} · ${world.moves} moves · ${world.pearlsCollected}/${world.maze.pearls.length} pearls`;
    btnStart.style.display = 'inline-block';
    btnNext.style.display = 'none';
  } else {
    overlay.style.display = 'none';
  }
}

function hideOverlay() {
  overlay.style.display = 'none';
  overlayMode = 'playing';
}

function startRun() {
  holder.world.paused = false;
  holder.world.started = true;
  hideOverlay();
}

function resetClocksForStaging() {
  // Staging sets world.elapsed directly; the loop clock must not jump it.
  lastTick = 0;
  walkTimer = 0;
  frame = 0;
  holder.world.flash = 0;
}

function handleAction(action) {
  const world = holder.world;
  if (action === 'pause') {
    if (overlayMode === 'playing') {
      world.paused = !world.paused;
      world.message = world.paused ? 'Paused. Press P to swim again.' : 'Swimming again.';
    }
  } else if (action === 'restart') {
    holder.world = createWorld(world.levelIndex);
    viewHolder.view = computeMazeView(holder.world.maze);
    showOverlay('start');
  } else if (action === 'hint') {
    // No hint penalty before the run starts, same as movement keys.
    if (world.started) useHint(world);
  }
  if (world.lastEvent && world.lastEvent !== lastSoundEvent) {
    playEventSound(world.lastEvent);
    lastSoundEvent = world.lastEvent;
  }
  refreshHud();
}

bindKeyboard(holder, handleAction);
bindCanvasClick(mazeCanvas, holder, viewHolder, handleAction);
bindDirectionPad(holder, handleAction);

btnStart.addEventListener('click', () => {
  const world = holder.world;
  if (world.won || world.lost) {
    holder.world = createWorld(world.levelIndex);
    viewHolder.view = computeMazeView(holder.world.maze);
  }
  startRun();
  refreshHud();
});
btnNext.addEventListener('click', () => {
  holder.world = nextLevelWorld(holder.world);
  viewHolder.view = computeMazeView(holder.world.maze);
  startRun();
  refreshHud();
});
document.getElementById('btn-pause').addEventListener('click', () => handleAction('pause'));
document.getElementById('btn-restart').addEventListener('click', () => handleAction('restart'));
document.getElementById('btn-hint').addEventListener('click', () => handleAction('hint'));
document.getElementById('btn-sound').addEventListener('click', (event) => {
  setSoundOn(!isSoundOn());
  event.currentTarget.textContent = isSoundOn() ? 'Sound: On' : 'Sound: Off';
});

function frameLoop(timestamp) {
  if (lastTick === 0) lastTick = timestamp;
  const dt = Math.min(0.1, (timestamp - lastTick) / 1000);
  lastTick = timestamp;
  frame += 1;
  const world = holder.world;
  if (overlayMode === 'playing' && !world.paused && !world.won && !world.lost) {
    if (world.started) world.elapsed += dt;
    if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 2);
  }
  viewHolder.view = drawMaze(mazeCtx, world, frame);
  drawChart(chartCtx, world);
  if (world.won && overlayMode !== 'won') showOverlay('won');
  if (world.lost && overlayMode !== 'lost') showOverlay('lost');
  if (world.lastEvent && world.lastEvent !== lastSoundEvent && overlayMode === 'playing') {
    playEventSound(world.lastEvent);
    lastSoundEvent = world.lastEvent;
  }
  refreshHud();
  requestAnimationFrame(frameLoop);
}

// Walk-queue stepping lives in its own interval so it stays steady even
// when the frame loop is busy: one queued step every 90 ms.
setInterval(() => {
  const world = holder.world;
  if (overlayMode !== 'playing' || world.paused || world.won || world.lost) return;
  if (world.walkQueue.length === 0) return;
  const next = world.walkQueue[0];
  const dx = Math.sign(next.x - world.player.x);
  const dy = Math.sign(next.y - world.player.y);
  world.walkQueue.shift();
  if (!stepPlayer(world, dx, dy)) world.walkQueue = [];
}, 90);

// Staged screenshots: drive the real world forward, then reset the loop
// clocks so the staged elapsed time renders exactly as staged.
const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  const mode = stageShot(holder.world, shotParam);
  resetClocksForStaging();
  if (mode === 'start') showOverlay('start');
  else if (mode === 'won') showOverlay('won');
  else hideOverlay();
  holder.world.started = true;
  refreshHud();
} else {
  showOverlay('start');
  refreshHud();
}

window.TIDE_MAZE = {
  getWorld() { return holder.world; },
  stepPlayer,
  findPath(from, to) { return findPathBfs(holder.world.maze, from, to); },
  startGame() { startRun(); refreshHud(); },
  createWorld,
  formatTime,
};

requestAnimationFrame(frameLoop);
