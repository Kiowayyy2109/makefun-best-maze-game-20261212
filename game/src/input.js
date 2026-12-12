// Keyboard and mouse input: WASD / arrow keys walk, H spends time on a
// golden-thread hint, M mutes the gamelan, R restarts the whole run, and
// clicking a corridor cell walks the cartographer there along the maze.
export function createInput(canvas, handlers) {
  const held = new Set();
  const KEY_DIRS = {
    arrowup: { x: 0, y: -1 }, w: { x: 0, y: -1 },
    arrowdown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
    arrowleft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
    arrowright: { x: 1, y: 0 }, d: { x: 1, y: 0 },
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (KEY_DIRS[key]) {
      held.add(key);
      event.preventDefault();
      handlers.onFirstInput();
    } else if (key === 'h') handlers.onHint();
    else if (key === 'm') handlers.onMute();
    else if (key === 'r') handlers.onRestart();
    else if (key === 'enter' || key === ' ') {
      handlers.onConfirm();
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    handlers.onFirstInput();
    handlers.onClick(x, y);
  });

  return {
    direction() {
      let x = 0;
      let y = 0;
      for (const key of held) {
        x += KEY_DIRS[key].x;
        y += KEY_DIRS[key].y;
      }
      return { x: Math.sign(x), y: Math.sign(y) };
    },
  };
}
