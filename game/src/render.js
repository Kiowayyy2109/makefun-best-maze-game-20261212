// Rendering for The Batik Labyrinth: an indigo-and-gold cloth world drawn
// entirely with canvas paths — kawung petals, parang diagonals and mega
// mendung arcs are procedural motifs, the maze is the cloth being dyed, and
// the side panel is the cartographer's cloth map filling in as she walks.
import { CANTING_NEEDED, MAP_BOX, MAZE_BOX, PALETTE, VIEW } from './config.js';
import { cellKey, isFloor } from './maze.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_LEVEL_DONE = 'leveldone';
export const SCREEN_VICTORY = 'victory';

export const BUTTONS = [
  { id: 'hint', label: 'Golden thread hint  (H, +10s)', x: 848, y: 572, width: 380, height: 38 },
  { id: 'sound', label: 'Gamelan sound  (M)', x: 848, y: 618, width: 184, height: 38 },
  { id: 'restart', label: 'Restart run  (R)', x: 1044, y: 618, width: 184, height: 38 },
];

const FONT = 'Georgia, "Times New Roman", serif';
const SANS = 'Verdana, Geneva, sans-serif';

export function formatTime(seconds) {
  const whole = Math.floor(seconds);
  const mins = String(Math.floor(whole / 60)).padStart(2, '0');
  const secs = String(whole % 60).padStart(2, '0');
  const tenth = Math.floor((seconds - whole) * 10);
  return mins + ':' + secs + '.' + tenth;
}

export function mazeGeometry(state) {
  const cell = Math.floor(Math.min(MAZE_BOX.width / state.cols, MAZE_BOX.height / state.rows));
  return {
    cell,
    ox: MAZE_BOX.x + Math.floor((MAZE_BOX.width - cell * state.cols) / 2),
    oy: MAZE_BOX.y + Math.floor((MAZE_BOX.height - cell * state.rows) / 2),
  };
}

export function pointToCell(state, px, py) {
  const g = mazeGeometry(state);
  const x = Math.floor((px - g.ox) / g.cell);
  const y = Math.floor((py - g.oy) / g.cell);
  return isFloor(state.grid, x, y) ? { x, y } : null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Kawung: four overlapping petals around a centre dot, the classic batik flower. */
export function drawKawung(ctx, cx, cy, radius, colour, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(1, radius * 0.09);
  for (let i = 0; i < 4; i += 1) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(angle) * radius * 0.52,
      cy + Math.sin(angle) * radius * 0.52,
      radius * 0.55,
      radius * 0.34,
      angle,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Parang: a diagonal ribbon of S-curves, drawn as chained arcs. */
export function drawParang(ctx, x, y, size, colour, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(x, y + size);
  ctx.bezierCurveTo(x + size * 0.1, y + size * 0.45, x + size * 0.55, y + size * 0.55, x + size, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.72);
  ctx.bezierCurveTo(x + size * 0.18, y + size * 0.3, x + size * 0.62, y + size * 0.38, x + size * 0.8, y);
  ctx.stroke();
  ctx.restore();
}

function drawBackdrop(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.night);
  grad.addColorStop(1, PALETTE.nightDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let x = 36; x < VIEW.width; x += 72) {
    drawKawung(ctx, x, 36, 17, PALETTE.gold, 0.16);
    drawKawung(ctx, x, VIEW.height - 18, 13, PALETTE.gold, 0.12);
  }
  ctx.strokeStyle = 'rgba(232,182,76,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, VIEW.width - 20, VIEW.height - 20);
  ctx.strokeStyle = 'rgba(232,182,76,0.25)';
  ctx.strokeRect(16, 16, VIEW.width - 32, VIEW.height - 32);
  void now;
}

function drawHudChip(ctx, x, label, value, width) {
  roundRect(ctx, x, 24, width, 44, 10);
  ctx.fillStyle = 'rgba(11,15,42,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 11px ' + SANS;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 12, 42);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 19px ' + SANS;
  ctx.fillText(value, x + 12, 63);
}

function drawHud(ctx, world) {
  const s = world.state;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 30px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('THE BATIK LABYRINTH', 28, 52);
  ctx.fillStyle = 'rgba(246,234,208,0.85)';
  ctx.font = 'italic 14px ' + FONT;
  ctx.fillText(s.spec.name + '  ·  dye the cloth, find the canting, reach the Dawn Gate', 30, 74);
  const held = world.cantingHeld();
  const cantingIcons = '◆'.repeat(held) + '◇'.repeat(CANTING_NEEDED - held);
  drawHudChip(ctx, 560, 'LEVEL', String(world.levelIndex + 1) + ' / 3', 92);
  drawHudChip(ctx, 662, 'TIME', formatTime(s.time), 118);
  drawHudChip(ctx, 790, 'STEPS', String(s.steps), 92);
  drawHudChip(ctx, 892, 'CANTING', cantingIcons + ' ' + held + '/3', 150);
  drawHudChip(ctx, 1052, 'CLOTH MAP', world.mapPercent() + '% dyed', 200);
}

function drawCantingIcon(ctx, cx, cy, size, now) {
  const bob = Math.sin(now * 3 + cx * 0.05) * size * 0.06;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.shadowColor = PALETTE.goldBright;
  ctx.shadowBlur = size * 0.55;
  // The canting: a copper wax cup with a spout, drawn as a golden droplet tool.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.42);
  ctx.bezierCurveTo(size * 0.34, -size * 0.05, size * 0.3, size * 0.3, 0, size * 0.42);
  ctx.bezierCurveTo(-size * 0.3, size * 0.3, -size * 0.34, -size * 0.05, 0, -size * 0.42);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = Math.max(1.5, size * 0.06);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.moveTo(size * 0.08, -size * 0.34);
  ctx.lineTo(size * 0.42, -size * 0.52);
  ctx.stroke();
  ctx.fillStyle = '#fff6da';
  ctx.beginPath();
  ctx.arc(-size * 0.1, size * 0.05, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDawnGate(ctx, cx, cy, cell, open, held, now) {
  ctx.save();
  ctx.translate(cx, cy);
  const pulse = 0.75 + Math.sin(now * 2.4) * 0.25;
  if (open) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, cell * 1.5);
    glow.addColorStop(0, 'rgba(255,217,119,' + (0.75 * pulse) + ')');
    glow.addColorStop(1, 'rgba(255,154,61,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-cell * 1.5, -cell * 1.5, cell * 3, cell * 3);
  }
  // Sunrise arch: concentric dawn bands inside a pointed gate frame.
  const bands = ['#ff9a3d', '#ffb84d', '#ffd977', '#fff3c4'];
  bands.forEach((colour, i) => {
    ctx.fillStyle = open ? colour : ['#5a4a63', '#6b5870', '#7d6878', '#8f7a86'][i];
    ctx.beginPath();
    const r = cell * (0.46 - i * 0.1);
    ctx.arc(0, cell * 0.42, r, Math.PI, 0);
    ctx.lineTo(r, cell * 0.46);
    ctx.lineTo(-r, cell * 0.46);
    ctx.closePath();
    ctx.fill();
  });
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.beginPath();
  ctx.moveTo(-cell * 0.48, cell * 0.48);
  ctx.lineTo(-cell * 0.48, -cell * 0.05);
  ctx.quadraticCurveTo(0, -cell * 0.62, cell * 0.48, -cell * 0.05);
  ctx.lineTo(cell * 0.48, cell * 0.48);
  ctx.stroke();
  if (!open) {
    // Three wax seals; each canting found melts one away.
    for (let i = 0; i < CANTING_NEEDED; i += 1) {
      ctx.fillStyle = i < held ? 'rgba(232,182,76,0.25)' : PALETTE.rust;
      ctx.beginPath();
      ctx.arc((i - 1) * cell * 0.3, cell * 0.12, cell * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.cream;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCartographer(ctx, px, py, cell, facing, moving, now) {
  const bob = moving ? Math.abs(Math.sin(now * 11)) * cell * 0.05 : 0;
  ctx.save();
  ctx.translate(px, py - bob);
  ctx.fillStyle = 'rgba(16,20,46,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.4 + bob, cell * 0.3, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.beginPath();
  ctx.arc(0, 0, cell * 0.4, 0, Math.PI * 2);
  ctx.stroke();
  // Sarong body, teal sash, cream head, rust headscarf.
  ctx.fillStyle = PALETTE.rust;
  ctx.beginPath();
  ctx.moveTo(-cell * 0.26, cell * 0.38);
  ctx.quadraticCurveTo(-cell * 0.3, -cell * 0.05, 0, -cell * 0.12);
  ctx.quadraticCurveTo(cell * 0.3, -cell * 0.05, cell * 0.26, cell * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = cell * 0.11;
  ctx.beginPath();
  ctx.moveTo(-cell * 0.24, cell * 0.14);
  ctx.lineTo(cell * 0.24, cell * 0.3);
  ctx.stroke();
  ctx.fillStyle = '#f2c894';
  ctx.beginPath();
  ctx.arc(0, -cell * 0.24, cell * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.magenta;
  ctx.beginPath();
  ctx.arc(0, -cell * 0.3, cell * 0.18, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(facing * cell * 0.07, -cell * 0.23, cell * 0.035, 0, Math.PI * 2);
  ctx.fill();
  drawCantingIcon(ctx, facing * cell * 0.34, cell * 0.12, cell * 0.42, now);
  ctx.restore();
}

function drawShadowGuard(ctx, px, py, cell, facing, now) {
  const sway = Math.sin(now * 2.2 + px * 0.03) * cell * 0.04;
  ctx.save();
  ctx.translate(px + sway, py);
  ctx.fillStyle = 'rgba(10,8,32,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, -cell * 0.48);
  ctx.quadraticCurveTo(cell * 0.34, -cell * 0.1, cell * 0.3, cell * 0.44);
  ctx.lineTo(cell * 0.12, cell * 0.32);
  ctx.lineTo(0, cell * 0.46);
  ctx.lineTo(-cell * 0.12, cell * 0.32);
  ctx.lineTo(-cell * 0.3, cell * 0.44);
  ctx.quadraticCurveTo(-cell * 0.34, -cell * 0.1, 0, -cell * 0.48);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,61,99,0.9)';
  ctx.lineWidth = Math.max(1.5, cell * 0.05);
  ctx.stroke();
  // Wayang crown spikes.
  ctx.strokeStyle = PALETTE.gold;
  ctx.beginPath();
  for (let i = -2; i <= 2; i += 1) {
    ctx.moveTo(i * cell * 0.09, -cell * 0.4);
    ctx.lineTo(i * cell * 0.13, -cell * (0.58 - Math.abs(i) * 0.05));
  }
  ctx.stroke();
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(facing * cell * 0.08 - cell * 0.09, -cell * 0.24, cell * 0.045, 0, Math.PI * 2);
  ctx.arc(facing * cell * 0.08 + cell * 0.09, -cell * 0.24, cell * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMaze(ctx, world, now) {
  const s = world.state;
  const g = mazeGeometry(s);
  roundRect(ctx, MAZE_BOX.x - 8, MAZE_BOX.y - 8, MAZE_BOX.width + 16, MAZE_BOX.height + 16, 14);
  ctx.fillStyle = 'rgba(246,234,208,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const held = world.cantingHeld();
  for (let y = 0; y < s.rows; y += 1) {
    for (let x = 0; x < s.cols; x += 1) {
      const px = g.ox + x * g.cell;
      const py = g.oy + y * g.cell;
      if (!isFloor(s.grid, x, y)) {
        const grad = ctx.createLinearGradient(px, py, px, py + g.cell);
        grad.addColorStop(0, PALETTE.indigo);
        grad.addColorStop(1, PALETTE.indigoWall);
        ctx.fillStyle = grad;
        ctx.fillRect(px, py, g.cell, g.cell);
        if ((x + y) % 2 === 0) drawKawung(ctx, px + g.cell / 2, py + g.cell / 2, g.cell * 0.34, PALETTE.gold, 0.28);
        ctx.fillStyle = 'rgba(255,217,119,0.5)';
        if (isFloor(s.grid, x, y + 1)) ctx.fillRect(px, py + g.cell - 2, g.cell, 2);
        if (isFloor(s.grid, x, y - 1)) ctx.fillRect(px, py, g.cell, 2);
      } else {
        const visited = s.visited.has(cellKey(x, y));
        ctx.fillStyle = visited ? PALETTE.cream : PALETTE.parchment;
        ctx.fillRect(px, py, g.cell, g.cell);
        if (visited) {
          const colour = (x * 3 + y) % 3 === 0 ? PALETTE.teal : (x + y) % 2 === 0 ? PALETTE.rust : PALETTE.magenta;
          drawKawung(ctx, px + g.cell / 2, py + g.cell / 2, g.cell * 0.4, colour, 0.75);
        } else {
          drawParang(ctx, px + 2, py + 2, g.cell - 4, 'rgba(160,110,50,0.35)', 0.8);
        }
      }
    }
  }
  // Golden thread hint.
  if (s.hintPath && s.time < s.hintUntil) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([g.cell * 0.3, g.cell * 0.16]);
    const traceThread = () => {
      ctx.beginPath();
      s.hintPath.forEach((cell, i) => {
        const px = g.ox + (cell.x + 0.5) * g.cell;
        const py = g.oy + (cell.y + 0.5) * g.cell;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(6, g.cell * 0.26);
    traceThread();
    ctx.strokeStyle = PALETTE.rust;
    ctx.lineWidth = Math.max(3.5, g.cell * 0.15);
    traceThread();
    ctx.restore();
  }
  // Checkpoint flag.
  const cp = s.checkpoint;
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  const cpx = g.ox + (cp.x + 0.5) * g.cell;
  const cpy = g.oy + (cp.y + 0.5) * g.cell;
  ctx.moveTo(cpx, cpy - g.cell * 0.34);
  ctx.lineTo(cpx + g.cell * 0.3, cpy - g.cell * 0.22);
  ctx.lineTo(cpx, cpy - g.cell * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cpx, cpy - g.cell * 0.36);
  ctx.lineTo(cpx, cpy + g.cell * 0.3);
  ctx.stroke();
  drawDawnGate(
    ctx,
    g.ox + (s.gate.x + 0.5) * g.cell,
    g.oy + (s.gate.y + 0.5) * g.cell,
    g.cell,
    held >= CANTING_NEEDED,
    held,
    now,
  );
  for (const canting of s.cantings) {
    if (!canting.taken) {
      drawCantingIcon(ctx, g.ox + (canting.x + 0.5) * g.cell, g.oy + (canting.y + 0.5) * g.cell, g.cell * 0.95, now);
    }
  }
  for (const guard of s.guards) {
    drawShadowGuard(ctx, g.ox + guard.x * g.cell, g.oy + guard.y * g.cell, g.cell, guard.facing, now);
  }
  if (!(s.time < s.invulnerableUntil && Math.floor(now * 8) % 2 === 0)) {
    drawCartographer(ctx, g.ox + s.player.x * g.cell, g.oy + s.player.y * g.cell, g.cell, s.player.facing, s.player.moving, now);
  }
  // Message ribbon over the cloth.
  if (s.time < s.messageUntil) {
    const text = s.message;
    ctx.font = 'bold 16px ' + SANS;
    const width = Math.min(MAZE_BOX.width - 24, ctx.measureText(text).width + 36);
    roundRect(ctx, MAZE_BOX.x + (MAZE_BOX.width - width) / 2, MAZE_BOX.y + MAZE_BOX.height - 46, width, 36, 18);
    ctx.fillStyle = 'rgba(11,15,42,0.88)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.textAlign = 'center';
    ctx.fillText(text, MAZE_BOX.x + MAZE_BOX.width / 2, MAZE_BOX.y + MAZE_BOX.height - 23);
  }
}

/** The cloth map: blank cloth that fills with dyed motif where you have walked. */
export function drawClothMap(ctx, world, now) {
  const s = world.state;
  const box = { x: MAP_BOX.x + 24, y: MAP_BOX.y + 58, width: MAP_BOX.width - 48, height: 286 };
  const cell = Math.min(box.width / s.cols, box.height / s.rows);
  const ox = box.x + (box.width - cell * s.cols) / 2;
  const oy = box.y + (box.height - cell * s.rows) / 2;
  ctx.fillStyle = '#e9dcc0';
  ctx.fillRect(ox - 6, oy - 6, cell * s.cols + 12, cell * s.rows + 12);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(ox - 6, oy - 6, cell * s.cols + 12, cell * s.rows + 12);
  for (let y = 0; y < s.rows; y += 1) {
    for (let x = 0; x < s.cols; x += 1) {
      const px = ox + x * cell;
      const py = oy + y * cell;
      const visited = s.visited.has(cellKey(x, y));
      const nearVisited = visited
        || s.visited.has(cellKey(x + 1, y)) || s.visited.has(cellKey(x - 1, y))
        || s.visited.has(cellKey(x, y + 1)) || s.visited.has(cellKey(x, y - 1));
      if (!isFloor(s.grid, x, y)) {
        if (nearVisited) {
          ctx.fillStyle = PALETTE.indigoWall;
          ctx.fillRect(px, py, cell, cell);
        } else {
          ctx.fillStyle = '#ded0ae';
          ctx.fillRect(px, py, cell, cell);
        }
      } else if (visited) {
        ctx.fillStyle = (x * 3 + y) % 3 === 0 ? '#bfe0d8' : (x + y) % 2 === 0 ? '#f3cfb4' : '#ecc9d4';
        ctx.fillRect(px, py, cell, cell);
        drawKawung(ctx, px + cell / 2, py + cell / 2, cell * 0.42, (x + y) % 2 === 0 ? PALETTE.rust : PALETTE.teal, 0.85);
      } else {
        ctx.fillStyle = '#f1e5c8';
        ctx.fillRect(px, py, cell, cell);
      }
    }
  }
  const gateSeen = s.visited.has(cellKey(s.gate.x, s.gate.y))
    || Math.abs(s.gate.x - Math.floor(s.player.x)) + Math.abs(s.gate.y - Math.floor(s.player.y)) <= 6
    || world.cantingHeld() >= CANTING_NEEDED;
  if (gateSeen) {
    drawDawnGate(ctx, ox + (s.gate.x + 0.5) * cell, oy + (s.gate.y + 0.5) * cell, Math.max(cell, 16), world.cantingHeld() >= CANTING_NEEDED, world.cantingHeld(), now);
  }
  for (const canting of s.cantings) {
    if (!canting.taken) drawCantingIcon(ctx, ox + (canting.x + 0.5) * cell, oy + (canting.y + 0.5) * cell, Math.max(cell, 15), now);
  }
  for (const guard of s.guards) {
    ctx.fillStyle = '#241b4d';
    ctx.beginPath();
    ctx.arc(ox + guard.x * cell, oy + guard.y * cell, Math.max(3.5, cell * 0.32), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(ox + guard.x * cell, oy + guard.y * cell, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.rust;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox + s.player.x * cell, oy + s.player.y * cell, Math.max(4.5, cell * 0.38), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawSidePanel(ctx, world, muted, now) {
  const s = world.state;
  roundRect(ctx, MAP_BOX.x, MAP_BOX.y - 8, MAP_BOX.width, MAP_BOX.height + 16, 14);
  ctx.fillStyle = 'rgba(11,15,42,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 21px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('CLOTH MAP — fills as you walk', MAP_BOX.x + 24, MAP_BOX.y + 26);
  ctx.fillStyle = 'rgba(246,234,208,0.9)';
  ctx.font = '14px ' + SANS;
  ctx.fillText(world.mapPercent() + '% dyed  ·  ' + s.visited.size + ' of ' + s.floorTotal + ' corridors inked', MAP_BOX.x + 24, MAP_BOX.y + 48);
  drawClothMap(ctx, world, now);
  const ly = MAP_BOX.y + 372;
  ctx.font = 'bold 15px ' + SANS;
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText('Goal: 3 golden canting ◆ open the Dawn Gate ☀', MAP_BOX.x + 24, ly);
  ctx.font = '14px ' + SANS;
  ctx.fillStyle = 'rgba(246,234,208,0.92)';
  const lines = [
    'Walk: WASD / arrow keys, or click a corridor.',
    'Shadow guards send you to your checkpoint (+5s).',
    'Each canting dyes a new checkpoint. Hint costs +10s.',
    'Run so far: ' + formatTime(s.time) + ' · ' + s.steps + ' steps · caught ' + s.caught + '×',
  ];
  lines.forEach((line, i) => ctx.fillText(line, MAP_BOX.x + 24, ly + 26 + i * 22));
  for (const button of BUTTONS) {
    roundRect(ctx, button.x, button.y, button.width, button.height, 10);
    ctx.fillStyle = button.id === 'hint' ? 'rgba(200,90,50,0.9)' : 'rgba(35,44,99,0.95)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 14px ' + SANS;
    ctx.textAlign = 'center';
    const label = button.id === 'sound' ? (muted ? 'Gamelan: OFF (M)' : 'Gamelan: ON (M)') : button.label;
    ctx.fillText(label, button.x + button.width / 2, button.y + 24);
    ctx.textAlign = 'left';
  }
}

function drawOverlayPanel(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(8,10,30,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 720;
  const h = 120 + lines.length * 30 + 70;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  roundRect(ctx, x, y, w, h, 20);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#232c63');
  grad.addColorStop(1, '#141a3d');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < 9; i += 1) {
    drawKawung(ctx, x + 48 + i * 78, y + 34, 16, PALETTE.gold, 0.5);
  }
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 40px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW.width / 2, y + 92);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = '18px ' + SANS;
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, y + 138 + i * 30));
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = 'bold 19px ' + SANS;
  ctx.fillText(footer, VIEW.width / 2, y + h - 30);
  ctx.textAlign = 'left';
}

export function render(ctx, world, screen, muted, now) {
  const s = world.state;
  drawBackdrop(ctx, now);
  drawHud(ctx, world);
  drawMaze(ctx, world, now);
  drawSidePanel(ctx, world, muted, now);
  if (screen === SCREEN_TITLE) {
    drawOverlayPanel(ctx, 'THE BATIK LABYRINTH', [
      'You are the cartographer of a living cloth.',
      'Every corridor you walk is dyed into the cloth map.',
      'Collect 3 golden canting to unseal the Dawn Gate,',
      'dodge the shadow guards, and beat your own clock.',
      'WASD / arrows or click to walk · H hint (+10s) · M sound',
      'Three cloths: Kawung Dawn, Parang Current, Mega Mendung.',
    ], 'Press ENTER or click to begin the timed run');
  } else if (screen === SCREEN_LEVEL_DONE) {
    drawOverlayPanel(ctx, 'CLOTH COMPLETE!', [
      s.spec.name + ' dyed and escaped through the Dawn Gate.',
      'Time ' + formatTime(s.time) + '   ·   Steps ' + s.steps + '   ·   Cloth map ' + world.mapPercent() + '%',
      'Caught ' + s.caught + '×   ·   Hints ' + s.hintsUsed + '   ·   Canting 3/3 ◆◆◆',
      'The next cloth is larger, with more shadow guards.',
    ], 'Press ENTER or click for the next cloth');
  } else if (screen === SCREEN_VICTORY) {
    drawOverlayPanel(ctx, '☀ DAWN BREAKS — YOU WIN! ☀', [
      'All three cloths dyed, all nine canting found.',
      'Total time ' + formatTime(world.totalTime) + '   ·   Total steps ' + world.totalSteps,
      'Final cloth map ' + world.mapPercent() + '% dyed · caught ' + s.caught + '× on the last cloth',
      'The labyrinth is a finished batik, signed by your route.',
    ], 'Press ENTER or click to play again');
  }
}
