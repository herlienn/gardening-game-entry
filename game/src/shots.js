// Screenshot scenes for Sprout & Season. Each `?shot=` value builds one
// fixed, reachable game state from the seed, so a render is the same every
// time: the cover shows the garden mid-season, the others show planting,
// harvesting and the night summary.

import { TOOLS } from './state.js';
import { plotAt } from './state.js';

function setPlot(state, row, col, cropId, growth, moisture) {
  const plot = plotAt(state, row, col);
  plot.cropId = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.dryDays = 0;
  plot.withered = false;
}

function setDay(state, day) {
  state.day = day;
  state.splashesLeft = 8;
}

/** Cover: Summer day 10, beds at every stage, can in hand, full shelves. */
function cover(state, ui, timeMs) {
  setDay(state, 10);
  state.coins = 46;
  state.seeds = { sunpetal: 2, moonberry: 3, starbean: 2, pumpking: 1, frostturnip: 2 };
  state.harvest = { sunpetal: 3, moonberry: 2, starbean: 0, pumpking: 0, frostturnip: 1 };
  setPlot(state, 0, 0, 'sunpetal', 3, 90);
  setPlot(state, 0, 1, 'moonberry', 2, 60);
  setPlot(state, 0, 2, 'starbean', 1, 100);
  setPlot(state, 0, 3, 'pumpking', 3, 40);
  setPlot(state, 1, 0, 'sunpetal', 1, 80);
  setPlot(state, 1, 1, 'moonberry', 3, 95);
  setPlot(state, 1, 3, 'frostturnip', 2, 70);
  setPlot(state, 2, 0, 'starbean', 3, 45);
  setPlot(state, 2, 1, 'pumpking', 1, 100);
  setPlot(state, 2, 2, 'moonberry', 1, 30);
  setPlot(state, 2, 3, 'sunpetal', 1, 65);
  state.tool = TOOLS.WATER;
  state.splashesLeft = 5;
  state.selectedSeed = 'moonberry';
  state.message = 'Summer Day 10 — the garden is thriving!';
  state.messageUntil = timeMs + 60000;
  // The can hovers over the starbean sprout, mid-splash. Shot frames run
  // on a frozen clock at t=1200, so the splash is timed at t=1000.
  ui.mouse = { x: 216 + 2 * (224 + 10) + 112, y: 66 + 85 };
  ui.lastWater = { x: ui.mouse.x, y: ui.mouse.y, at: 1000 };
  ui.hover = { row: 0, col: 2 };
}

/** Planting: Spring day 2, fresh sprouts, a seed in hand over an empty bed. */
function plant(state, ui, timeMs) {
  setDay(state, 2);
  state.coins = 22;
  state.seeds = { sunpetal: 2, moonberry: 2, starbean: 1, pumpking: 0, frostturnip: 0 };
  setPlot(state, 0, 0, 'sunpetal', 1, 80);
  setPlot(state, 0, 1, 'sunpetal', 0, 60);
  setPlot(state, 1, 0, 'moonberry', 0, 70);
  state.tool = TOOLS.PLANT;
  state.selectedSeed = 'moonberry';
  state.message = 'Spring Day 2 — plant Moonberries while the soil is soft.';
  state.messageUntil = timeMs + 60000;
  ui.mouse = { x: 216 + 2 * (224 + 10) + 112, y: 66 + 85 };
  ui.hover = { row: 0, col: 2 };
}

/** Harvest: Autumn day 18, ripe pumpkins and beans, a full basket. */
function harvest(state, ui, timeMs) {
  setDay(state, 18);
  state.coins = 87;
  state.seeds = { sunpetal: 0, moonberry: 1, starbean: 1, pumpking: 2, frostturnip: 1 };
  state.harvest = { sunpetal: 0, moonberry: 1, starbean: 3, pumpking: 2, frostturnip: 0 };
  setPlot(state, 0, 0, 'pumpking', 5, 70);
  setPlot(state, 0, 1, 'pumpking', 5, 60);
  setPlot(state, 0, 2, 'starbean', 4, 80);
  setPlot(state, 0, 3, 'pumpking', 4, 45);
  setPlot(state, 1, 0, 'frostturnip', 2, 90);
  setPlot(state, 1, 1, 'starbean', 4, 75);
  setPlot(state, 1, 2, 'moonberry', 3, 55);
  setPlot(state, 2, 0, 'pumpking', 1, 85);
  setPlot(state, 2, 1, 'starbean', 3, 40);
  setPlot(state, 2, 3, 'frostturnip', 1, 65);
  state.tool = TOOLS.HARVEST;
  state.selectedSeed = 'pumpking';
  state.message = 'Autumn Day 18 — the pumpkins are ready!';
  state.messageUntil = timeMs + 60000;
  ui.mouse = { x: 216 + 112, y: 66 + 85 };
  ui.hover = { row: 0, col: 0 };
}

/** Summary: the night report after Summer day 11, rain and ripe crops. */
function summary(state, ui, timeMs) {
  cover(state, ui, timeMs);
  setDay(state, 12);
  state.coins = 58;
  state.summary = {
    day: 11,
    season: 'Summer',
    rained: true,
    grew: 6,
    ripe: 2,
    withered: 0,
    lines: [
      'Rain fell overnight — every bed is soaked.',
      '6 crops grew overnight.',
      '2 crops are ripe and ready to pick!',
    ],
  };
  state.phase = 'summary';
  state.message = '';
  state.messageUntil = 0;
  ui.mouse = null;
  ui.lastWater = null;
  ui.hover = null;
}

const SCENES = { cover, plant, harvest, summary };

/** Apply a named scene to a fresh state. Unknown names leave it as day 1. */
export function applyShot(state, ui, name, timeMs) {
  const scene = SCENES[name];
  if (scene) scene(state, ui, timeMs);
}
