// Bootstrap and game loop for Sprout & Season. Wires the canvas, input and
// sound together, runs one frame per animation tick, and exposes a small
// `window.__garden` handle the play-test harness drives.

import { VIEW_H, VIEW_W, drawGame, plotAtPoint } from './render.js';
import { handleClick, handleKey } from './input.js';
import { playSound } from './audio.js';
import { buySeed, endDay, harvestPlot, plantSeed, sellHarvest, waterPlot } from './garden.js';
import { newGame } from './state.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

let state = newGame(seed);

// The frame's shared UI state: mouse, hovered bed, buttons, overlays.
const ui = {
  mouse: null,
  hover: null,
  buttons: [],
  showHelp: false,
  muted: false,
  lastWater: null,
};

if (shot) applyShot(state, ui, shot, 0);

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  ui.mouse = p;
  ui.hover = plotAtPoint(state, p.x, p.y);
});

canvas.addEventListener('click', (event) => {
  const p = canvasPoint(event);
  const now = performance.now();
  const sound = handleClick(state, ui, p.x, p.y, now);
  if (sound === 'restart') restart();
  else playSound(sound, ui.muted);
  announce();
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const now = performance.now();
  const sound = handleKey(state, ui, event.key, now);
  if (sound === 'restart') restart();
  else playSound(sound, ui.muted);
  announce();
});

function restart() {
  state = newGame(seed);
  ui.showHelp = false;
  ui.lastWater = null;
  announce();
}

function announce() {
  if (!statusEl) return;
  statusEl.textContent = `Day ${state.day} of 28, ${state.coins} coins, ${state.message}`;
}

// Test handle: the play-test harness drives the real game through this.
window.__garden = {
  get state() {
    return state;
  },
  ui,
  actions: { plantSeed, waterPlot, harvestPlot, buySeed, sellHarvest, endDay },
  restart,
};

let firstFrame = true;
// Screenshot scenes run on a frozen clock so a render is byte-identical
// every time; live play uses the real animation clock.
const SHOT_TIME_MS = 1200;
function frame(nowMs) {
  drawGame(ctx, state, ui, shot ? SHOT_TIME_MS : nowMs);
  if (firstFrame) {
    firstFrame = false;
    window.__ready = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
