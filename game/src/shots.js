// Screenshot scenes behind ?shot=cover|parang|mendung|win. Each scene plays
// the real rules forward with a breadth-first autopilot (walk to the nearest
// canting, then the Dawn Gate), so every frame is a genuine moment of a run:
// the cloth map really filled by walking, the timer and steps really counted.
import { solvePath } from './maze.js';
import { SCREEN_PLAY, SCREEN_VICTORY } from './render.js';

const STEP = 1 / 30;

function autopilotInput(world, target) {
  const s = world.state;
  // Evade: if a shadow guard is close, step to the neighbouring corridor
  // that puts the most distance between the cartographer and every guard.
  const nearestGuard = Math.min(...s.guards.map((g) => Math.hypot(g.x - s.player.x, g.y - s.player.y)), 99);
  if (nearestGuard < 1.7 && s.time >= s.invulnerableUntil) {
    const cell = world.playerCell();
    let best = { x: 0, y: 0 };
    let bestScore = nearestGuard;
    for (const dir of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
      const nx = cell.x + dir.x;
      const ny = cell.y + dir.y;
      if (s.grid[ny] === undefined || s.grid[ny][nx] !== 0) continue;
      const score = Math.min(...s.guards.map((g) => Math.hypot(g.x - (nx + 0.5), g.y - (ny + 0.5))));
      if (score > bestScore) {
        bestScore = score;
        best = dir;
      }
    }
    return best;
  }
  const path = solvePath(s.grid, world.playerCell(), target);
  if (!path || path.length < 2) return { x: 0, y: 0 };
  const next = path[1];
  const vx = next.x + 0.5 - s.player.x;
  const vy = next.y + 0.5 - s.player.y;
  if (Math.abs(vx) > Math.abs(vy)) return { x: Math.sign(vx), y: 0 };
  return { x: 0, y: Math.sign(vy) };
}

function driveTo(world, target, maxSteps) {
  for (let i = 0; i < maxSteps && !world.state.done; i += 1) {
    const cell = world.playerCell();
    if (cell.x === target.x && cell.y === target.y) return true;
    world.step(STEP, autopilotInput(world, target));
  }
  const cell = world.playerCell();
  return cell.x === target.x && cell.y === target.y;
}

function driveToCantings(world, count) {
  let guard = 0;
  while (world.cantingHeld() < count && guard < 6) {
    guard += 1;
    const target = world.state.cantings.find((c) => !c.taken);
    if (!target) break;
    driveTo(world, target, 9000);
  }
}

function wander(world, cells) {
  // Walk toward a far unvisited corridor so the cloth map fills honestly.
  const s = world.state;
  let best = null;
  let bestScore = -1;
  for (let y = 1; y < s.rows - 1; y += 1) {
    for (let x = 1; x < s.cols - 1; x += 1) {
      if (s.grid[y][x] !== 0 || s.visited.has(x + ',' + y)) continue;
      const score = Math.abs(x - s.player.x) + Math.abs(y - s.player.y);
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }
  }
  if (best) driveTo(world, best, cells * 40);
}

function showThread(world) {
  // Spend the real hint, then hold its window open for the camera: a headless
  // screenshot's virtual clock would otherwise let the thread fade first.
  world.useHint();
  world.state.hintUntil = world.state.time + 600;
  world.state.messageUntil = world.state.time + 600;
}

export function stageShot(name, world) {
  if (name === 'parang') {
    world.loadLevel(1);
    driveToCantings(world, 1);
    wander(world, 26);
    showThread(world);
    return SCREEN_PLAY;
  }
  if (name === 'mendung') {
    world.loadLevel(2);
    driveToCantings(world, 2);
    wander(world, 30);
    showThread(world);
    return SCREEN_PLAY;
  }
  if (name === 'win') {
    // Play all three cloths for real, so the victory totals are honest.
    world.restart();
    for (let level = 0; level < 3; level += 1) {
      driveToCantings(world, 3);
      driveTo(world, world.state.gate, 9000);
      if (level < 2) world.nextLevel();
    }
    return SCREEN_VICTORY;
  }
  // Cover: first cloth, two canting dyed in, golden thread showing the way.
  world.loadLevel(0);
  driveToCantings(world, 2);
  wander(world, 18);
  showThread(world);
  return SCREEN_PLAY;
}
