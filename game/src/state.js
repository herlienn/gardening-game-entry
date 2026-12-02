// Game state for Sprout & Season: one plain object holding everything the
// garden is, plus the helpers that read it. No drawing or input here.

import { CROPS, GOAL_COINS, PLOT_COLS, PLOT_ROWS, START_COINS, TOTAL_DAYS, seasonOf } from './crops.js';
import { makeRng } from './rng.js';

export const TOOLS = {
  PLANT: 'plant',
  WATER: 'water',
  HARVEST: 'harvest',
};

/** A fresh garden: day 1 of spring, a few starter seeds, twelve empty beds. */
export function newGame(seed) {
  const rng = makeRng(seed);
  // Rain is decided up front from the seed, so the calendar can show it.
  const rainDays = new Set();
  for (let d = 2; d <= TOTAL_DAYS; d += 1) {
    if (rng() < 0.28) rainDays.add(d);
  }
  const plots = [];
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      plots.push({ row, col, cropId: null, growth: 0, moisture: 55, dryDays: 0, withered: false });
    }
  }
  return {
    seed,
    day: 1,
    coins: START_COINS,
    seeds: { sunpetal: 3, moonberry: 2, starbean: 1, pumpking: 0, frostturnip: 0 },
    harvest: { sunpetal: 0, moonberry: 0, starbean: 0, pumpking: 0, frostturnip: 0 },
    plots,
    splashesLeft: 8,
    tool: TOOLS.PLANT,
    selectedSeed: 'sunpetal',
    rainDays,
    rainedToday: false,
    phase: 'play', // play | summary | won | lost
    summary: null, // the last end-of-day report, while phase is 'summary'
    message: 'Welcome to your garden! Plant a seed, then water it.',
    messageUntil: 0,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, withered: 0 },
    over: false,
  };
}

export function seasonNow(state) {
  return seasonOf(state.day);
}

export function plotAt(state, row, col) {
  return state.plots[row * PLOT_COLS + col];
}

export function isMature(plot) {
  if (!plot.cropId) return false;
  const crop = CROPS.find((c) => c.id === plot.cropId);
  return plot.growth >= crop.growthDays;
}

export function growthStage(plot) {
  // 0 = just sown, 1 = sprout, 2 = growing, 3 = mature.
  if (!plot.cropId) return 0;
  const crop = CROPS.find((c) => c.id === plot.cropId);
  if (plot.growth >= crop.growthDays) return 3;
  return Math.min(2, Math.floor((plot.growth / crop.growthDays) * 3) + 1);
}

export function harvestValue(state) {
  let total = 0;
  for (const crop of CROPS) total += state.harvest[crop.id] * crop.sellPrice;
  return total;
}

export function seedsOwned(state) {
  return CROPS.reduce((sum, c) => sum + state.seeds[c.id], 0);
}

export function livingCrops(state) {
  return state.plots.filter((p) => p.cropId && !p.withered).length;
}

export function goalProgress(state) {
  return Math.min(1, state.coins / GOAL_COINS);
}

/** A short toast message, shown for a few seconds. */
export function say(state, text, nowMs) {
  state.message = text;
  state.messageUntil = nowMs + 4000;
}
