// Maze generation and pathfinding for The Batik Labyrinth.
// A cloth is a grid of wall (1) and floor (0) cells carved by a randomized
// depth-first walk, then a few extra loops are knocked through so a wrong
// turn can be recovered from instead of always forcing a full backtrack.
import { makeRng, shuffleWith } from './random.js';

export const WALL = 1;
export const FLOOR = 0;
export const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function cellKey(x, y) {
  return x + ',' + y;
}

export function inside(grid, x, y) {
  return y >= 0 && y < grid.length && x >= 0 && x < grid[0].length;
}

export function isFloor(grid, x, y) {
  return inside(grid, x, y) && grid[y][x] === FLOOR;
}

export function generateMaze(cols, rows, seed, loops) {
  const rng = makeRng(seed);
  const grid = [];
  for (let y = 0; y < rows; y += 1) grid.push(new Array(cols).fill(WALL));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = FLOOR;
  while (stack.length > 0) {
    const here = stack[stack.length - 1];
    const options = shuffleWith(rng, DIRS).filter((d) => {
      const nx = here.x + d.x * 2;
      const ny = here.y + d.y * 2;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === WALL;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const step = options[0];
    grid[here.y + step.y][here.x + step.x] = FLOOR;
    grid[here.y + step.y * 2][here.x + step.x * 2] = FLOOR;
    stack.push({ x: here.x + step.x * 2, y: here.y + step.y * 2 });
  }
  // Knock through a few walls between two floors to make loops.
  let opened = 0;
  let guard = 0;
  while (opened < loops && guard < loops * 60) {
    guard += 1;
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    if (grid[y][x] !== WALL) continue;
    const horizontal = isFloor(grid, x - 1, y) && isFloor(grid, x + 1, y);
    const vertical = isFloor(grid, x, y - 1) && isFloor(grid, x, y + 1);
    if (horizontal !== vertical) {
      grid[y][x] = FLOOR;
      opened += 1;
    }
  }
  return grid;
}

/** Breadth-first distances from one floor cell to every reachable floor cell. */
export function distancesFrom(grid, start) {
  const dist = new Map();
  const queue = [start];
  dist.set(cellKey(start.x, start.y), 0);
  for (let head = 0; head < queue.length; head += 1) {
    const here = queue[head];
    const d = dist.get(cellKey(here.x, here.y));
    for (const dir of DIRS) {
      const nx = here.x + dir.x;
      const ny = here.y + dir.y;
      if (!isFloor(grid, nx, ny) || dist.has(cellKey(nx, ny))) continue;
      dist.set(cellKey(nx, ny), d + 1);
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

/** Shortest floor path from start to goal (both included), or null. */
export function solvePath(grid, start, goal) {
  if (!isFloor(grid, goal.x, goal.y)) return null;
  const parent = new Map();
  const queue = [start];
  parent.set(cellKey(start.x, start.y), null);
  for (let head = 0; head < queue.length; head += 1) {
    const here = queue[head];
    if (here.x === goal.x && here.y === goal.y) break;
    for (const dir of DIRS) {
      const nx = here.x + dir.x;
      const ny = here.y + dir.y;
      if (!isFloor(grid, nx, ny) || parent.has(cellKey(nx, ny))) continue;
      parent.set(cellKey(nx, ny), here);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!parent.has(cellKey(goal.x, goal.y))) return null;
  const path = [];
  let cursor = { x: goal.x, y: goal.y };
  while (cursor) {
    path.push(cursor);
    cursor = parent.get(cellKey(cursor.x, cursor.y));
  }
  return path.reverse();
}

export function floorCells(grid) {
  const cells = [];
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[0].length; x += 1) {
      if (grid[y][x] === FLOOR) cells.push({ x, y });
    }
  }
  return cells;
}
