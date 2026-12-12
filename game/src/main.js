// The Batik Labyrinth — entry point. Wires the world rules, the batik
// renderer, keyboard/mouse input and the synthesized gamelan together, and
// stages deterministic screenshot scenes when ?shot= asks for one.
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import {
  BUTTONS,
  SCREEN_LEVEL_DONE,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_VICTORY,
  pointToCell,
  render,
} from './render.js';
import { stageShot } from './shots.js';
import { EVENT_CAUGHT, EVENT_CANTING, EVENT_GATE_OPEN, EVENT_LEVEL_DONE, EVENT_STEP, createWorld } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 720;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 20261212;
const world = createWorld(seed);
const audio = createAudio();
let screen = SCREEN_TITLE;
const shot = params.get('shot');
if (shot) screen = stageShot(shot, world);

function announce(text) {
  status.textContent = text;
}

function confirm() {
  audio.unlock();
  if (screen === SCREEN_TITLE) {
    screen = SCREEN_PLAY;
    announce('Run started. Find three golden canting, then the Dawn Gate.');
  } else if (screen === SCREEN_LEVEL_DONE) {
    world.nextLevel();
    screen = SCREEN_PLAY;
    announce('Next cloth: ' + world.state.spec.name);
  } else if (screen === SCREEN_VICTORY) {
    world.restart();
    screen = SCREEN_PLAY;
    announce('New run started.');
  }
}

const input = createInput(canvas, {
  onFirstInput: () => audio.unlock(),
  onHint: () => {
    if (screen === SCREEN_PLAY && world.useHint()) announce(world.state.message);
  },
  onMute: () => announce(audio.toggleMute() ? 'Gamelan muted.' : 'Gamelan on.'),
  onRestart: () => {
    world.restart();
    screen = SCREEN_PLAY;
    announce('Run restarted from the first cloth.');
  },
  onConfirm: confirm,
  onClick: (x, y) => {
    if (screen !== SCREEN_PLAY) {
      confirm();
      return;
    }
    for (const button of BUTTONS) {
      if (x >= button.x && x <= button.x + button.width && y >= button.y && y <= button.y + button.height) {
        if (button.id === 'hint' && world.useHint()) announce(world.state.message);
        if (button.id === 'sound') announce(audio.toggleMute() ? 'Gamelan muted.' : 'Gamelan on.');
        if (button.id === 'restart') {
          world.restart();
          announce('Run restarted from the first cloth.');
        }
        return;
      }
    }
    const cell = pointToCell(world.state, x, y);
    if (cell && world.walkTo(cell)) announce('Walking to the clicked corridor.');
  },
});

let last = performance.now();
let stepNotes = 0;
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (screen === SCREEN_PLAY) {
    const events = world.step(dt, input.direction());
    if (events & EVENT_STEP) {
      stepNotes += 1;
      if (stepNotes % 3 === 0) audio.stepNote();
    }
    if (events & EVENT_CANTING) {
      audio.cantingChime(world.cantingHeld());
      announce(world.state.message);
    }
    if (events & EVENT_GATE_OPEN) audio.gateGong();
    if (events & EVENT_CAUGHT) {
      audio.caughtThud();
      announce(world.state.message);
    }
    if (events & EVENT_LEVEL_DONE) {
      if (world.finished) {
        screen = SCREEN_VICTORY;
        audio.victoryArpeggio();
        announce('You win. All three cloths complete.');
      } else {
        screen = SCREEN_LEVEL_DONE;
        audio.gateGong();
        announce('Cloth complete.');
      }
    }
  }
  render(ctx, world, screen, audio.muted, nowMs / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
