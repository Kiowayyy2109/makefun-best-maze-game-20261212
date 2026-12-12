// World rules for The Batik Labyrinth: the cartographer walks the cloth,
// every floor cell stepped on is dyed into the cloth map, three golden
// canting tools unseal the Dawn Gate, and shadow guards patrol the
// corridors — being caught sends you back to your last checkpoint with a
// time penalty, so a wrong turn into a guard costs real seconds.
import {
  CANTING_NEEDED,
  GUARD_PENALTY_SECONDS,
  HINT_PENALTY_SECONDS,
  HINT_SECONDS,
  LEVELS,
  PLAYER_SPEED,
} from './config.js';
import { cellKey, distancesFrom, floorCells, generateMaze, isFloor, solvePath } from './maze.js';
import { makeRng, shuffleWith } from './random.js';

export const EVENT_CANTING = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_GATE_OPEN = 4;
export const EVENT_LEVEL_DONE = 8;
export const EVENT_STEP = 16;

function pickSpreadCells(grid, start, count, rng, minDistance) {
  const dist = distancesFrom(grid, start);
  const candidates = floorCells(grid)
    .filter((c) => (dist.get(cellKey(c.x, c.y)) || 0) >= minDistance)
    .sort((a, b) => (dist.get(cellKey(b.x, b.y)) || 0) - (dist.get(cellKey(a.x, a.y)) || 0));
  const picked = [];
  for (const cell of shuffleWith(rng, candidates.slice(0, Math.max(count * 14, 24)))) {
    if (picked.length >= count) break;
    if (picked.every((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) >= 7)) picked.push(cell);
  }
  for (const cell of candidates) {
    if (picked.length >= count) break;
    if (!picked.some((p) => p.x === cell.x && p.y === cell.y)) picked.push(cell);
  }
  return picked;
}

export function createWorld(seedBase = 20261212) {
  const world = {
    seedBase,
    levelIndex: 0,
    totalTime: 0,
    totalSteps: 0,
    finished: false,
    levelDoneAt: 0,
    state: null,
  };

  function loadLevel(index) {
    const spec = LEVELS[index];
    const seed = seedBase + index * 7919;
    const grid = generateMaze(spec.cols, spec.rows, seed, spec.loops);
    const rng = makeRng(seed ^ 0x9e3779b9);
    const start = { x: 1, y: 1 };
    const dist = distancesFrom(grid, start);
    let gate = start;
    for (const cell of floorCells(grid)) {
      if ((dist.get(cellKey(cell.x, cell.y)) || 0) > (dist.get(cellKey(gate.x, gate.y)) || 0)) gate = cell;
    }
    const cantingCells = pickSpreadCells(grid, start, CANTING_NEEDED, rng, 9)
      .filter((c) => !(c.x === gate.x && c.y === gate.y));
    while (cantingCells.length < CANTING_NEEDED) {
      const extra = pickSpreadCells(grid, start, CANTING_NEEDED + 2, rng, 5)
        .find((c) => !cantingCells.some((p) => p.x === c.x && p.y === c.y)
          && !(c.x === gate.x && c.y === gate.y));
      if (!extra) break;
      cantingCells.push(extra);
    }
    // Guards patrol the middle corridors, never camping a canting or the gate.
    const guardHomes = pickSpreadCells(grid, start, spec.guards + 4, rng, 12)
      .filter((home) => cantingCells.every((c) => Math.abs(c.x - home.x) + Math.abs(c.y - home.y) >= 5)
        && Math.abs(gate.x - home.x) + Math.abs(gate.y - home.y) >= 5)
      .slice(0, spec.guards);
    while (guardHomes.length < spec.guards) {
      const extra = pickSpreadCells(grid, start, spec.guards + 6, rng, 8)
        .find((home) => !guardHomes.some((g) => g.x === home.x && g.y === home.y));
      if (!extra) break;
      guardHomes.push(extra);
    }
    const guards = guardHomes.map((home, i) => ({
      x: home.x + 0.5,
      y: home.y + 0.5,
      home,
      path: [],
      pathIndex: 0,
      speed: spec.guardSpeed * (1 + i * 0.08),
      wait: i * 0.7,
      facing: 1,
    }));
    world.levelIndex = index;
    world.state = {
      spec,
      grid,
      cols: spec.cols,
      rows: spec.rows,
      start,
      gate,
      cantings: cantingCells.map((c) => ({ x: c.x, y: c.y, taken: false })),
      guards,
      player: { x: start.x + 0.5, y: start.y + 0.5, facing: 1, moving: false },
      checkpoint: { x: start.x, y: start.y },
      visited: new Set([cellKey(start.x, start.y)]),
      floorTotal: floorCells(grid).length,
      time: 0,
      steps: 0,
      caught: 0,
      hintsUsed: 0,
      hintPath: null,
      hintUntil: 0,
      walkPath: [],
      message: 'Find 3 golden canting, then reach the Dawn Gate.',
      messageUntil: 6,
      invulnerableUntil: 0,
      lastCell: cellKey(start.x, start.y),
      gateOpenAnnounced: false,
      done: false,
    };
    return world.state;
  }

  function playerCell() {
    const p = world.state.player;
    return { x: Math.floor(p.x), y: Math.floor(p.y) };
  }

  function cantingHeld() {
    return world.state.cantings.filter((c) => c.taken).length;
  }

  function mapPercent() {
    return Math.round((world.state.visited.size / world.state.floorTotal) * 100);
  }

  function say(text, seconds = 3.5) {
    world.state.message = text;
    world.state.messageUntil = world.state.time + seconds;
  }

  function useHint() {
    const s = world.state;
    if (s.done || s.time < s.hintUntil - HINT_SECONDS + 1) return false;
    const target = s.cantings.find((c) => !c.taken) || s.gate;
    const path = solvePath(s.grid, playerCell(), target);
    if (!path) return false;
    s.hintPath = path;
    s.hintUntil = s.time + HINT_SECONDS;
    s.hintsUsed += 1;
    s.time += HINT_PENALTY_SECONDS;
    say('Golden thread shown (+' + HINT_PENALTY_SECONDS + 's). Follow it before it fades.');
    return true;
  }

  function walkTo(cell) {
    const s = world.state;
    if (s.done || !isFloor(s.grid, cell.x, cell.y)) return false;
    const path = solvePath(s.grid, playerCell(), cell);
    if (!path || path.length < 2) return false;
    s.walkPath = path.slice(1);
    return true;
  }

  function movePlayer(dt, input) {
    const s = world.state;
    const p = s.player;
    let dx = input.x;
    let dy = input.y;
    if (dx !== 0 || dy !== 0) s.walkPath = [];
    if (dx === 0 && dy === 0 && s.walkPath.length > 0) {
      const next = s.walkPath[0];
      const tx = next.x + 0.5;
      const ty = next.y + 0.5;
      const vx = tx - p.x;
      const vy = ty - p.y;
      if (Math.hypot(vx, vy) < 0.2 || (Math.floor(p.x) === next.x && Math.floor(p.y) === next.y)) {
        s.walkPath.shift();
      } else if (Math.abs(vx) > Math.abs(vy)) {
        dx = Math.sign(vx);
      } else {
        dy = Math.sign(vy);
      }
    }
    p.moving = dx !== 0 || dy !== 0;
    if (!p.moving) return 0;
    if (dx !== 0 && dy !== 0) {
      if (Math.abs(input.x) >= Math.abs(input.y)) dy = 0;
      else dx = 0;
    }
    if (dx !== 0) p.facing = dx;
    const radius = 0.3;
    const stepLen = PLAYER_SPEED * dt;
    // Glide toward the corridor centre line so turns feel forgiving.
    if (dx !== 0) {
      const centreY = Math.floor(p.y) + 0.5;
      p.y += Math.max(-stepLen, Math.min(stepLen, centreY - p.y));
    } else {
      const centreX = Math.floor(p.x) + 0.5;
      p.x += Math.max(-stepLen, Math.min(stepLen, centreX - p.x));
    }
    const nx = p.x + dx * stepLen;
    const ny = p.y + dy * stepLen;
    const blocked = (px, py) => !isFloor(s.grid, Math.floor(px - radius), Math.floor(py - radius))
      || !isFloor(s.grid, Math.floor(px + radius), Math.floor(py - radius))
      || !isFloor(s.grid, Math.floor(px - radius), Math.floor(py + radius))
      || !isFloor(s.grid, Math.floor(px + radius), Math.floor(py + radius));
    if (!blocked(nx, ny)) {
      p.x = nx;
      p.y = ny;
    } else if (!blocked(nx, p.y)) {
      p.x = nx;
    } else if (!blocked(p.x, ny)) {
      p.y = ny;
    }
    const cell = playerCell();
    const key = cellKey(cell.x, cell.y);
    let events = 0;
    if (key !== s.lastCell) {
      s.lastCell = key;
      s.steps += 1;
      s.visited.add(key);
      events |= EVENT_STEP;
    }
    return events;
  }

  function moveGuards(dt) {
    const s = world.state;
    const rng = makeRng(world.seedBase + Math.floor(s.time * 2) * 131 + world.levelIndex);
    for (const guard of s.guards) {
      if (guard.wait > 0) {
        guard.wait -= dt;
        continue;
      }
      if (guard.pathIndex >= guard.path.length) {
        const here = { x: Math.floor(guard.x), y: Math.floor(guard.y) };
        const dist = distancesFrom(s.grid, here);
        const reachable = floorCells(s.grid)
          .filter((c) => {
            const d = dist.get(cellKey(c.x, c.y)) || 0;
            return d >= 6 && d <= 16;
          });
        const target = reachable[Math.floor(rng() * reachable.length)] || guard.home;
        guard.path = solvePath(s.grid, here, target) || [];
        guard.pathIndex = 1;
        continue;
      }
      const next = guard.path[guard.pathIndex];
      const tx = next.x + 0.5;
      const ty = next.y + 0.5;
      const vx = tx - guard.x;
      const vy = ty - guard.y;
      const len = Math.hypot(vx, vy);
      if (len < 0.05) {
        guard.pathIndex += 1;
        continue;
      }
      if (Math.abs(vx) > 0.05) guard.facing = Math.sign(vx);
      const stepLen = Math.min(len, guard.speed * dt);
      guard.x += (vx / len) * stepLen;
      guard.y += (vy / len) * stepLen;
    }
  }

  function step(dt, input) {
    const s = world.state;
    if (!s || s.done) return 0;
    s.time += dt;
    let events = movePlayer(dt, input);
    moveGuards(dt);
    const cell = playerCell();
    for (const canting of s.cantings) {
      if (!canting.taken && canting.x === cell.x && canting.y === cell.y) {
        canting.taken = true;
        s.checkpoint = { x: cell.x, y: cell.y };
        events |= EVENT_CANTING;
        const held = cantingHeld();
        if (held >= CANTING_NEEDED) {
          events |= EVENT_GATE_OPEN;
          s.gateOpenAnnounced = true;
          say('All 3 canting found — the Dawn Gate is open! Run to the sunrise arch.', 5);
        } else {
          say('Golden canting ' + held + ' of 3 — checkpoint dyed here. ' + (3 - held) + ' to go.');
        }
      }
    }
    for (const guard of s.guards) {
      const near = Math.hypot(guard.x - s.player.x, guard.y - s.player.y) < 0.52;
      if (near && s.time >= s.invulnerableUntil) {
        s.caught += 1;
        s.time += GUARD_PENALTY_SECONDS;
        s.player.x = s.checkpoint.x + 0.5;
        s.player.y = s.checkpoint.y + 0.5;
        s.walkPath = [];
        s.lastCell = cellKey(s.checkpoint.x, s.checkpoint.y);
        // The guard returns to its home corridor and the cartographer is
        // briefly untouchable, so a catch can never chain into a camp.
        guard.x = guard.home.x + 0.5;
        guard.y = guard.home.y + 0.5;
        guard.path = [];
        guard.pathIndex = 0;
        guard.wait = 1.2;
        s.invulnerableUntil = s.time + 2.5;
        events |= EVENT_CAUGHT;
        say('A shadow guard caught you! Back to your checkpoint (+' + GUARD_PENALTY_SECONDS + 's).');
        break;
      }
    }
    if (cell.x === s.gate.x && cell.y === s.gate.y) {
      if (cantingHeld() >= CANTING_NEEDED) {
        s.done = true;
        world.totalTime += s.time;
        world.totalSteps += s.steps;
        world.levelDoneAt = s.time;
        if (world.levelIndex >= LEVELS.length - 1) world.finished = true;
        events |= EVENT_LEVEL_DONE;
      } else if (s.time > s.messageUntil) {
        say('The Dawn Gate is sealed: ' + cantingHeld() + ' of 3 canting. Find the golden tools first.');
      }
    }
    return events;
  }

  loadLevel(0);
  return {
    get state() { return world.state; },
    get levelIndex() { return world.levelIndex; },
    get finished() { return world.finished; },
    get totalTime() { return world.totalTime; },
    get totalSteps() { return world.totalSteps; },
    loadLevel,
    nextLevel() {
      if (world.levelIndex < LEVELS.length - 1) loadLevel(world.levelIndex + 1);
      return world.state;
    },
    restart() {
      world.totalTime = 0;
      world.totalSteps = 0;
      world.finished = false;
      loadLevel(0);
      return world.state;
    },
    step,
    useHint,
    walkTo,
    playerCell,
    cantingHeld,
    mapPercent,
  };
}
