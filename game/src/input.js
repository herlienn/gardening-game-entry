// Input for Sprout & Season: mouse clicks on beds, shelves and buttons,
// plus the keyboard shortcuts. Input never draws; it calls the garden
// actions and tells the shell what changed (for sounds and cursors).

import { CROPS, cropById } from './crops.js';
import { TOOLS } from './state.js';
import { buySeed, endDay, harvestPlot, plantSeed, sellHarvest, waterPlot } from './garden.js';
import { say } from './state.js';
import { plotAtPoint } from './render.js';

/**
 * Handle a click at canvas coordinates. `ui` carries the frame's button
 * list, the mouse position and the last-watering marker. Returns a sound
 * name ('plant' | 'water' | 'harvest' | 'coin' | 'click' | 'error' | null).
 */
export function handleClick(state, ui, x, y, nowMs) {
  // Overlays first: their buttons sit on top of everything.
  if (ui.showHelp) {
    const close = ui.buttons.find((b) => b.id === 'closehelp');
    if (close && inside(x, y, close)) {
      ui.showHelp = false;
      return 'click';
    }
    return null;
  }
  if (state.phase === 'summary') {
    const next = ui.buttons.find((b) => b.id === 'nextday');
    if (next && inside(x, y, next)) {
      state.phase = 'play';
      state.summary = null;
      return 'click';
    }
    return null;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    const again = ui.buttons.find((b) => b.id === 'restart');
    if (again && inside(x, y, again)) return 'restart';
    return null;
  }

  // Buttons (tools, seeds, buy, sell, end day, help).
  for (const button of ui.buttons) {
    if (!inside(x, y, button)) continue;
    const [kind, arg] = button.id.split(':');
    if (kind === 'tool') {
      state.tool = arg;
      say(state, arg === TOOLS.PLANT ? 'Trowel ready — plant a seed.' : arg === TOOLS.WATER ? 'Watering can in hand.' : 'Basket ready — pick ripe crops.', nowMs);
      return 'click';
    }
    if (kind === 'seed') {
      state.selectedSeed = arg;
      state.tool = TOOLS.PLANT;
      say(state, `${cropById(arg).name} selected. Click an empty bed to plant it.`, nowMs);
      return 'click';
    }
    if (kind === 'buy') {
      return buySeed(state, arg, nowMs) ? 'coin' : 'error';
    }
    if (button.id === 'sell') return sellHarvest(state, nowMs) ? 'coin' : 'error';
    if (button.id === 'endday') {
      endDay(state);
      return 'click';
    }
    if (button.id === 'help') {
      ui.showHelp = true;
      return 'click';
    }
  }

  // Beds.
  const plot = plotAtPoint(state, x, y);
  if (plot) {
    if (state.tool === TOOLS.PLANT) return plantSeed(state, plot.row, plot.col, nowMs) ? 'plant' : 'error';
    if (state.tool === TOOLS.WATER) {
      const ok = waterPlot(state, plot.row, plot.col, nowMs);
      if (ok) ui.lastWater = { x, y, at: nowMs };
      return ok ? 'water' : 'error';
    }
    return harvestPlot(state, plot.row, plot.col, nowMs) ? 'harvest' : 'error';
  }
  return null;
}

/** Handle a key press. Returns a sound name, 'restart', or null. */
export function handleKey(state, ui, key, nowMs) {
  const k = key.toLowerCase();
  if (k === 'h') {
    ui.showHelp = !ui.showHelp;
    return 'click';
  }
  if (k === 'r') return 'restart';
  if (k === 'm') {
    ui.muted = !ui.muted;
    say(state, ui.muted ? 'Sound off.' : 'Sound on.', nowMs);
    return 'click';
  }
  if (ui.showHelp) return null;
  if (state.phase === 'summary' && (k === 'n' || k === 'enter' || k === ' ')) {
    state.phase = 'play';
    state.summary = null;
    return 'click';
  }
  if (state.phase !== 'play') return null;
  if (k >= '1' && k <= '5') {
    const crop = CROPS[Number(k) - 1];
    state.selectedSeed = crop.id;
    state.tool = TOOLS.PLANT;
    say(state, `${crop.name} selected. Click an empty bed to plant it.`, nowMs);
    return 'click';
  }
  if (k === 't') {
    const order = [TOOLS.PLANT, TOOLS.WATER, TOOLS.HARVEST];
    state.tool = order[(order.indexOf(state.tool) + 1) % order.length];
    return 'click';
  }
  if (k === 'n') {
    endDay(state);
    return 'click';
  }
  if (k === 's') return sellHarvest(state, nowMs) ? 'coin' : 'error';
  if (k === 'b') return buySeed(state, state.selectedSeed, nowMs) ? 'coin' : 'error';
  return null;
}

function inside(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}
