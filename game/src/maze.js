// Prim's-algorithm maze generation for Tide Maze, plus loop openings,
// low (floodable) corridors, pearls, whirlpools and currents.
// Grid coordinates: cells are odd x/y in a (2*cols+1) x (2*rows+1) wall grid.
import { makeSeededRng, shuffleWithRng } from './rng.js';

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function isOpenCell(grid, x, y) {
  if (x < 0 || y < 0 || y >= grid.length || x >= grid[0].length) return false;
  return grid[y][x] === 0;
}

function carvePrimMaze(cols, rows, rng) {
  const w = cols * 2 + 1;
  const h = rows * 2 + 1;
  const grid = Array.from({ length: h }, () => Array(w).fill(1));
  const inMaze = Array.from({ length: rows }, () => Array(cols).fill(false));
  const frontier = [];
  const frontierSeen = new Set();
  const startCell = { cx: 0, cy: 0 };
  inMaze[0][0] = true;
  grid[1][1] = 0;

  function addFrontier(cx, cy) {
    const neighbours = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of neighbours) {
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || inMaze[ny][nx]) continue;
      const key = `${nx},${ny}`;
      if (frontierSeen.has(key)) continue;
      frontierSeen.add(key);
      frontier.push({ cx: nx, cy: ny });
    }
  }

  addFrontier(0, 0);
  while (frontier.length > 0) {
    const index = Math.floor(rng() * frontier.length);
    const [cell] = frontier.splice(index, 1);
    const carved = [];
    const neighbours = [
      [cell.cx + 1, cell.cy],
      [cell.cx - 1, cell.cy],
      [cell.cx, cell.cy + 1],
      [cell.cx, cell.cy - 1],
    ];
    for (const [nx, ny] of neighbours) {
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && inMaze[ny][nx]) carved.push([nx, ny]);
    }
    if (carved.length === 0) continue;
    const [px, py] = carved[Math.floor(rng() * carved.length)];
    const wallX = cell.cx + px + 1;
    const wallY = cell.cy + py + 1;
    grid[wallY][wallX] = 0;
    grid[cell.cy * 2 + 1][cell.cx * 2 + 1] = 0;
    inMaze[cell.cy][cell.cx] = true;
    addFrontier(cell.cx, cell.cy);
  }
  return { grid, w, h, startCell };
}

function openLoops(grid, cols, rows, rng, count) {
  const candidates = [];
  for (let cy = 0; cy < rows; cy += 1) {
    for (let cx = 0; cx < cols; cx += 1) {
      const gx = cx * 2 + 1;
      const gy = cy * 2 + 1;
      if (cx + 1 < cols && grid[gy][gx + 1] === 1) candidates.push([gx + 1, gy]);
      if (cy + 1 < rows && grid[gy + 1][gx] === 1) candidates.push([gx, gy + 1]);
    }
  }
  const shuffled = shuffleWithRng(candidates, rng);
  for (const [x, y] of shuffled.slice(0, count)) grid[y][x] = 0;
}

export function generateMaze(level) {
  const rng = makeSeededRng(level.seed);
  const { grid, w, h } = carvePrimMaze(level.cols, level.rows, rng);
  openLoops(grid, level.cols, level.rows, rng, Math.floor(level.cols * level.rows * 0.12));

  const start = { x: 1, y: 1 };
  const exit = { x: w - 2, y: h - 2 };
  const floorCells = [];
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      if (grid[y][x] === 0) floorCells.push({ x, y });
    }
  }
  const shuffledFloor = shuffleWithRng(floorCells, rng);
  const lowCells = new Set();
  const lowTarget = Math.floor(floorCells.length * level.lowShare);
  for (const cell of shuffledFloor) {
    if (lowCells.size >= lowTarget) break;
    if ((cell.x === start.x && cell.y === start.y) || (cell.x === exit.x && cell.y === exit.y)) continue;
    lowCells.add(cellKey(cell.x, cell.y));
  }

  const taken = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
  const pearls = [];
  for (const cell of shuffledFloor) {
    if (pearls.length >= level.pearls) break;
    const key = cellKey(cell.x, cell.y);
    if (taken.has(key)) continue;
    taken.add(key);
    pearls.push({ x: cell.x, y: cell.y, taken: false });
  }

  const whirlpools = [];
  const whirlCells = shuffledFloor.filter((c) => !taken.has(cellKey(c.x, c.y)));
  for (let i = 0; i < level.whirlpools * 2 && i + 1 < whirlCells.length; i += 2) {
    const a = whirlCells[i];
    const b = whirlCells[i + 1];
    taken.add(cellKey(a.x, a.y));
    taken.add(cellKey(b.x, b.y));
    whirlpools.push({ x: a.x, y: a.y, partner: whirlpools.length + 1 });
    whirlpools.push({ x: b.x, y: b.y, partner: whirlpools.length - 1 });
  }

  const currents = [];
  const directions = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];
  for (const cell of shuffledFloor) {
    if (currents.length >= level.currents) break;
    const key = cellKey(cell.x, cell.y);
    if (taken.has(key)) continue;
    const dir = directions[Math.floor(rng() * directions.length)];
    const ahead = { x: cell.x + dir.dx, y: cell.y + dir.dy };
    if (!isOpenCell(grid, ahead.x, ahead.y)) continue;
    taken.add(key);
    currents.push({ x: cell.x, y: cell.y, dx: dir.dx, dy: dir.dy });
  }

  return { grid, width: w, height: h, start, exit, lowCells, pearls, whirlpools, currents };
}

// Breadth-first shortest path through open cells, ignoring tide.
// The search simulates whirlpool teleports and current pushes exactly
// as stepPlayer applies them, so a path through a whirlpool pair can
// never loop: the state is the cell the diver lands on, while the
// returned path lists the cells actually stepped onto, in order.
export function findPathBfs(maze, from, to) {
  const whirlByKey = new Map();
  maze.whirlpools.forEach((w) => whirlByKey.set(cellKey(w.x, w.y), maze.whirlpools[w.partner]));
  const currentByKey = new Map();
  maze.currents.forEach((c) => currentByKey.set(cellKey(c.x, c.y), c));

  function resolveLanding(stepped) {
    let pos = { x: stepped.x, y: stepped.y };
    const whirl = whirlByKey.get(cellKey(pos.x, pos.y));
    if (whirl) pos = { x: whirl.x, y: whirl.y };
    const current = currentByKey.get(cellKey(pos.x, pos.y));
    if (current) {
      const pushed = { x: pos.x + current.dx, y: pos.y + current.dy };
      if (isOpenCell(maze.grid, pushed.x, pushed.y)) {
        pos = pushed;
        const whirlAfterPush = whirlByKey.get(cellKey(pos.x, pos.y));
        if (whirlAfterPush) pos = { x: whirlAfterPush.x, y: whirlAfterPush.y };
      }
    }
    return pos;
  }

  const prev = new Map();
  const startKey = cellKey(from.x, from.y);
  prev.set(startKey, null);
  const queue = [{ x: from.x, y: from.y }];
  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 },
  ];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const d of dirs) {
      const stepped = { x: cur.x + d.dx, y: cur.y + d.dy };
      if (!isOpenCell(maze.grid, stepped.x, stepped.y)) continue;
      const landing = resolveLanding(stepped);
      const key = cellKey(landing.x, landing.y);
      if (prev.has(key)) continue;
      prev.set(key, { prevKey: cellKey(cur.x, cur.y), stepped });
      queue.push(landing);
    }
  }
  const targetKey = cellKey(to.x, to.y);
  if (!prev.has(targetKey)) return [];
  const path = [];
  let key = targetKey;
  while (prev.get(key) !== null) {
    const record = prev.get(key);
    path.unshift(record.stepped);
    key = record.prevKey;
  }
  return path;
}
