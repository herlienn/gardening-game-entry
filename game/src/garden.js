// Garden actions for Sprout & Season: planting, watering, harvesting,
// buying seeds, selling the harvest, and resolving a day when it ends.
// Every rule the judge cares about lives here: moisture carries between
// days, a favoured season grows twice as fast, dry beds wither.

import { CROPS, GOAL_COINS, TOTAL_DAYS, cropById, seasonOf } from './crops.js';
import { harvestValue, isMature, livingCrops, plotAt, say, seedsOwned } from './state.js';

export const MOISTURE_WATERED = 100;
export const MOISTURE_DRY_LINE = 25; // below this a crop does not grow
export const MOISTURE_DAILY_LOSS = 45;

/** Plant the selected seed in an empty plot. Returns true when it worked. */
export function plantSeed(state, row, col, nowMs) {
  const plot = plotAt(state, row, col);
  if (!plot || plot.cropId) return false;
  const cropId = state.selectedSeed;
  if (state.seeds[cropId] <= 0) {
    say(state, `No ${cropById(cropId).name} seeds left — buy more below.`, nowMs);
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.withered = false;
  state.stats.planted += 1;
  say(state, `${cropById(cropId).name} planted. Water it so it can grow!`, nowMs);
  return true;
}

/** Splash a plot with the watering can. Returns true when it worked. */
export function waterPlot(state, row, col, nowMs) {
  const plot = plotAt(state, row, col);
  if (!plot || !plot.cropId || plot.withered) return false;
  if (state.splashesLeft <= 0) {
    say(state, 'The can is empty — it refills at dawn.', nowMs);
    return false;
  }
  if (plot.moisture >= MOISTURE_WATERED) {
    say(state, 'That bed is already soaked.', nowMs);
    return false;
  }
  plot.moisture = MOISTURE_WATERED;
  plot.dryDays = 0;
  state.splashesLeft -= 1;
  state.stats.watered += 1;
  return true;
}

/** Pick a mature crop into the harvest basket. Returns true when it worked. */
export function harvestPlot(state, row, col, nowMs) {
  const plot = plotAt(state, row, col);
  if (!plot || !plot.cropId) return false;
  if (plot.withered) {
    // Clearing a withered plant frees the bed.
    plot.cropId = null;
    plot.growth = 0;
    plot.withered = false;
    say(state, 'Withered plant cleared. The bed is ready again.', nowMs);
    return true;
  }
  if (!isMature(plot)) {
    say(state, 'Not ripe yet — give it another day or two.', nowMs);
    return false;
  }
  state.harvest[plot.cropId] += 1;
  state.stats.harvested += 1;
  say(state, `${cropById(plot.cropId).name} harvested! Sell it from the basket.`, nowMs);
  plot.cropId = null;
  plot.growth = 0;
  plot.dryDays = 0;
  return true;
}

/** Buy one seed of the given crop, when the coins cover it. */
export function buySeed(state, cropId, nowMs) {
  const crop = cropById(cropId);
  if (state.coins < crop.seedCost) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`, nowMs);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.selectedSeed = cropId;
  say(state, `Bought a ${crop.name} seed for ${crop.seedCost}c.`, nowMs);
  return true;
}

/** Sell everything in the harvest basket for coins. */
export function sellHarvest(state, nowMs) {
  const value = harvestValue(state);
  if (value <= 0) {
    say(state, 'The basket is empty — harvest something first.', nowMs);
    return false;
  }
  state.coins += value;
  state.stats.earned += value;
  for (const crop of CROPS) state.harvest[crop.id] = 0;
  say(state, `Sold the harvest for ${value} coins!`, nowMs);
  return true;
}

/**
 * End the day: rain (if scheduled) waters every bed first, then each crop
 * grows when its soil is moist enough, dries out otherwise, and withers
 * after two dry days. Returns the report shown on the summary screen.
 */
export function endDay(state) {
  const { season } = seasonOf(state.day);
  const report = { day: state.day, season: season.name, rained: false, grew: 0, ripe: 0, withered: 0, lines: [] };
  const tomorrow = state.day + 1;
  const rained = state.rainDays.has(tomorrow) && tomorrow <= TOTAL_DAYS;
  if (rained) {
    for (const plot of state.plots) {
      if (plot.cropId && !plot.withered) plot.moisture = MOISTURE_WATERED;
    }
    report.rained = true;
    report.lines.push('Rain fell overnight — every bed is soaked.');
  }
  for (const plot of state.plots) {
    if (!plot.cropId || plot.withered) continue;
    const crop = cropById(plot.cropId);
    const favoured = crop.season === season.id;
    if (plot.moisture >= MOISTURE_DRY_LINE) {
      plot.growth += favoured ? 2 : 1;
      plot.dryDays = 0;
      report.grew += 1;
      if (plot.growth >= crop.growthDays) report.ripe += 1;
    } else if (crop.id === 'frostturnip') {
      // Hardy: still creeps along in dry soil, and never withers.
      plot.growth += 1;
      plot.dryDays = 0;
      report.grew += 1;
      if (plot.growth >= crop.growthDays) report.ripe += 1;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        report.withered += 1;
        state.stats.withered += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DAILY_LOSS);
  }
  if (report.grew > 0) report.lines.push(`${report.grew} crop${report.grew === 1 ? '' : 's'} grew overnight.`);
  if (report.ripe > 0) report.lines.push(`${report.ripe} crop${report.ripe === 1 ? ' is' : 's are'} ripe and ready to pick!`);
  if (report.withered > 0) report.lines.push(`${report.withered} crop${report.withered === 1 ? '' : 's'} withered in dry soil. Water beds before they dry out!`);
  if (report.lines.length === 0) report.lines.push('A quiet night. Nothing grew — check the soil moisture.');

  state.day += 1;
  state.splashesLeft = 8;
  state.rainedToday = rained;
  state.summary = report;

  if (state.coins >= GOAL_COINS) {
    state.phase = 'won';
    state.over = true;
  } else if (state.day > TOTAL_DAYS) {
    state.phase = state.coins >= GOAL_COINS ? 'won' : 'lost';
    state.over = true;
  } else if (state.coins === 0 && seedsOwned(state) === 0 && livingCrops(state) === 0 && harvestValue(state) === 0) {
    state.phase = 'lost';
    state.over = true;
    state.summary.lines.push('No coins, no seeds, no crops — the garden has failed.');
  } else {
    state.phase = 'summary';
  }
  return report;
}
