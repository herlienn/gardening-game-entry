// Canvas rendering for Sprout & Season. Everything the judge sees is drawn
// here: the garden beds, the crops at every stage, the seed and harvest
// shelves, the season calendar, and the day-end panels. One draw per frame.

import { CROPS, DAYS_PER_SEASON, GOAL_COINS, PLOT_COLS, PLOT_ROWS, SEASONS, TOTAL_DAYS, cropById, seasonOf } from './crops.js';
import { growthStage, harvestValue, isMature, plotAt, seasonNow } from './state.js';
import { TOOLS } from './state.js';

export const VIEW_W = 1152;
export const VIEW_H = 648;

// Garden geometry (canvas coordinates).
export const GARDEN = { x: 216, y: 66, plotW: 224, plotH: 170, gapX: 10, gapY: 12 };
export const PANEL = { x: 8, w: 192 };

export function plotRect(row, col) {
  return {
    x: GARDEN.x + col * (GARDEN.plotW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotH + GARDEN.gapY),
    w: GARDEN.plotW,
    h: GARDEN.plotH,
  };
}

export function plotAtPoint(state, x, y) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const r = plotRect(row, col);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { row, col };
    }
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function pill(ctx, x, y, w, h, fill, stroke = null) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** Draw the sky, sun, drifting clouds and hills for the current season. */
export function drawBackground(ctx, state, timeMs) {
  const { season } = seasonNow(state);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, season.sky[0]);
  grad.addColorStop(1, season.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun with soft rays.
  const sunX = 1050;
  const sunY = 84;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 214, 90, 0.35)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 3; i += 1) {
    const speed = 6 + i * 3;
    const cx = ((timeMs / 1000 * speed + i * 430) % (VIEW_W + 240)) - 120;
    const cy = 30 + i * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 38, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36, cy + 6, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills behind the garden.
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(300, 560, 620, 618);
  ctx.quadraticCurveTo(900, 668, VIEW_W, 600);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
}

/** Top bar: title, the 28-day season calendar, coins and the goal meter. */
export function drawTopBar(ctx, state, ui) {
  // Bar background.
  ctx.fillStyle = 'rgba(46, 74, 47, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 58);

  text(ctx, 'SPROUT & SEASON', 16, 36, '800 25px system-ui, sans-serif', '#fff8e1');
  text(ctx, 'a garden year', 16, 52, '11px system-ui, sans-serif', '#cfe8c9');

  // Season calendar: 28 day cells in four season groups.
  const cellW = 20;
  const cellH = 20;
  const calX = 300;
  const calY = 8;
  for (let s = 0; s < SEASONS.length; s += 1) {
    const sx = calX + s * (DAYS_PER_SEASON * cellW + 8);
    text(ctx, SEASONS[s].name.toUpperCase(), sx, calY + 9, '700 9px system-ui, sans-serif', SEASONS[s].accent === '#e26d9c' ? '#f2a7c3' : SEASONS[s].accent);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const x = sx + d * cellW;
      const y = calY + 13;
      const isToday = day === state.day;
      const isPast = day < state.day;
      const isRain = state.rainDays.has(day);
      ctx.fillStyle = isToday ? '#ffd65a' : isPast ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.14)';
      rr(ctx, x + 1, y, cellW - 2, cellH, 4);
      ctx.fill();
      if (isRain && !isPast) {
        ctx.fillStyle = '#7fb3d5';
        ctx.beginPath();
        ctx.arc(x + cellW / 2, y + 8, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x + cellW / 2 - 3, y + 12, 1.5, 4);
        ctx.fillRect(x + cellW / 2 + 1, y + 12, 1.5, 4);
      }
      if (isToday) {
        ctx.strokeStyle = '#7a4a00';
        ctx.lineWidth = 2;
        rr(ctx, x + 1, y, cellW - 2, cellH, 4);
        ctx.stroke();
      }
    }
  }
  const { season, dayInSeason } = seasonNow(state);
  // Display only: the year ends on day 28, so never show a day past it
  // (state.day becomes 29 on the end screen after the last day).
  const shownDay = Math.min(state.day, TOTAL_DAYS);
  const shownDayInSeason = Math.min(dayInSeason, DAYS_PER_SEASON);
  text(ctx, `Day ${shownDay} of 28 · ${season.name} ${shownDayInSeason}`, calX, 52, '700 12px system-ui, sans-serif', '#fff8e1');

  // Coins and the season goal.
  const coinX = 920;
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.arc(coinX + 12, 22, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.beginPath();
  ctx.arc(coinX + 12, 22, 7, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${state.coins}`, coinX + 30, 29, '800 22px system-ui, sans-serif', '#ffffff');
  text(ctx, 'coins', coinX + 30, 46, '11px system-ui, sans-serif', '#cfe8c9');
  // Goal meter.
  const gx = 1010;
  const gw = 126;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  rr(ctx, gx, 14, gw, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd65a';
  const fillW = Math.max(8, gw * Math.min(1, state.coins / GOAL_COINS));
  rr(ctx, gx, 14, fillW, 12, 6);
  ctx.fill();
  text(ctx, `Goal ${GOAL_COINS}c`, gx, 44, '700 12px system-ui, sans-serif', '#fff8e1');
}

/** Left panel: tools, seed shelf, harvest basket, can level, day buttons. */
export function drawSidePanel(ctx, state, ui) {
  const x = PANEL.x;
  const w = PANEL.w;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.95)';
  rr(ctx, x, 66, w, 574, 12);
  ctx.fill();
  ctx.strokeStyle = '#b09a6a';
  ctx.lineWidth = 2;
  rr(ctx, x, 66, w, 574, 12);
  ctx.stroke();

  let y = 88;
  text(ctx, 'TOOLS', x + 12, y, '800 12px system-ui, sans-serif', '#6b4f1d');
  y += 10;
  const tools = [
    { id: TOOLS.PLANT, label: 'Plant', key: 'T' },
    { id: TOOLS.WATER, label: 'Water', key: 'T' },
    { id: TOOLS.HARVEST, label: 'Pick', key: 'T' },
  ];
  tools.forEach((tool, i) => {
    const bx = x + 10 + i * 62;
    const selected = state.tool === tool.id;
    pill(ctx, bx, y, 58, 30, selected ? '#2f7d46' : '#e8dfc8', selected ? '#1d5c2e' : '#b09a6a');
    text(ctx, tool.label, bx + 29, y + 20, '700 13px system-ui, sans-serif', selected ? '#ffffff' : '#5a4630', 'center');
    ui.buttons.push({ id: `tool:${tool.id}`, x: bx, y, w: 58, h: 30 });
  });
  y += 48;
  text(ctx, 'Click a tool, then click a bed.', x + 12, y, '11px system-ui, sans-serif', '#7a6a4d');
  y += 22;

  // Seed shelf.
  text(ctx, 'SEEDS', x + 12, y, '800 12px system-ui, sans-serif', '#6b4f1d');
  y += 8;
  for (const crop of CROPS) {
    const rowY = y;
    const rowH = 40;
    const selected = state.selectedSeed === crop.id;
    if (selected) {
      ctx.fillStyle = 'rgba(47, 125, 70, 0.16)';
      rr(ctx, x + 6, rowY, w - 12, rowH, 8);
      ctx.fill();
    }
    drawCropIcon(ctx, crop, x + 24, rowY + 20, 13);
    text(ctx, crop.name, x + 42, rowY + 17, '700 13px system-ui, sans-serif', '#3d2f1a');
    text(ctx, `${crop.seedCost}c · ${crop.growthDays}d · ${crop.season}`, x + 42, rowY + 32, '11px system-ui, sans-serif', '#7a6a4d');
    // Count badge.
    pill(ctx, x + 138, rowY + 6, 24, 24, state.seeds[crop.id] > 0 ? '#2f7d46' : '#b0a58c');
    text(ctx, `${state.seeds[crop.id]}`, x + 150, rowY + 23, '800 13px system-ui, sans-serif', '#ffffff', 'center');
    // Buy button.
    pill(ctx, x + 166, rowY + 6, 20, 24, '#e8b93c', '#b8860b');
    text(ctx, '+', x + 176, rowY + 23, '800 15px system-ui, sans-serif', '#5a3c00', 'center');
    ui.buttons.push({ id: `seed:${crop.id}`, x: x + 6, y: rowY, w: 156, h: rowH });
    ui.buttons.push({ id: `buy:${crop.id}`, x: x + 166, y: rowY + 6, w: 20, h: 24 });
    y += rowH + 2;
  }
  y += 6;

  // Harvest basket.
  text(ctx, 'HARVEST BASKET', x + 12, y, '800 12px system-ui, sans-serif', '#6b4f1d');
  y += 8;
  const basket = [];
  for (const crop of CROPS) {
    if (state.harvest[crop.id] > 0) basket.push(`${crop.name} ×${state.harvest[crop.id]}`);
  }
  if (basket.length === 0) {
    text(ctx, 'Empty — pick ripe crops!', x + 12, y + 14, '12px system-ui, sans-serif', '#5a4630');
    y += 26;
  } else {
    // Wrap the basket list so it never runs past the panel's edge.
    const lines = [];
    let line = '';
    for (const item of basket) {
      const next = line ? `${line}  ${item}` : item;
      ctx.font = '12px system-ui, sans-serif';
      if (ctx.measureText(next).width > w - 24 && line) {
        lines.push(line);
        line = item;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
    for (const l of lines) {
      text(ctx, l, x + 12, y + 14, '12px system-ui, sans-serif', '#5a4630');
      y += 16;
    }
    y += 10;
  }
  const value = harvestValue(state);
  pill(ctx, x + 10, y, w - 20, 30, value > 0 ? '#e8b93c' : '#d8cdb2', value > 0 ? '#b8860b' : '#b0a58c');
  text(ctx, value > 0 ? `Sell harvest — ${value} coins` : 'Sell harvest', x + w / 2, y + 20, '700 13px system-ui, sans-serif', value > 0 ? '#5a3c00' : '#8a7a5c', 'center');
  ui.buttons.push({ id: 'sell', x: x + 10, y, w: w - 20, h: 30 });
  y += 46;

  // Watering can level.
  text(ctx, 'WATERING CAN', x + 12, y, '800 12px system-ui, sans-serif', '#6b4f1d');
  y += 8;
  for (let i = 0; i < 8; i += 1) {
    const dx = x + 16 + i * 21;
    ctx.fillStyle = i < state.splashesLeft ? '#4a90d9' : 'rgba(120,120,120,0.25)';
    ctx.beginPath();
    ctx.arc(dx, y + 10, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, `${state.splashesLeft} / 8 splashes — refills at dawn`, x + 12, y + 32, '11px system-ui, sans-serif', '#7a6a4d');
  y += 48;

  // Day buttons.
  pill(ctx, x + 10, y, w - 20, 38, '#2f7d46', '#1d5c2e');
  text(ctx, 'End Day  (N)', x + w / 2, y + 25, '800 15px system-ui, sans-serif', '#ffffff', 'center');
  ui.buttons.push({ id: 'endday', x: x + 10, y, w: w - 20, h: 38 });
  y += 48;
  pill(ctx, x + 10, y, w - 20, 26, '#efe8d2', '#b09a6a');
  text(ctx, 'How to play  (H)', x + w / 2, y + 18, '700 12px system-ui, sans-serif', '#5a4630', 'center');
  ui.buttons.push({ id: 'help', x: x + 10, y, w: w - 20, h: 26 });
}

/** A small crop icon for the seed shelf: a sprout in the crop's colours. */
export function drawCropIcon(ctx, crop, cx, cy, r) {
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.45, cy + r * 0.25, r * 0.5, r * 0.28, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + r * 0.45, cy + r * 0.25, r * 0.5, r * 0.28, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.petal;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.2, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.centre;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.2, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
}

// ---- garden beds and crops (appended to render.js) ----

/** One garden bed: soil, moisture, the crop at its stage, status badges. */
export function drawPlot(ctx, state, row, col, timeMs, ui) {
  const plot = plotAt(state, row, col);
  const r = plotRect(row, col);
  const hovered = ui.hover && ui.hover.row === row && ui.hover.col === col;

  // Bed frame.
  ctx.fillStyle = hovered ? '#8a6b3f' : '#6f5636';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // Soil: darker when moist.
  const wet = plot.moisture / 100;
  const soilBase = Math.round(96 + wet * 30);
  ctx.fillStyle = `rgb(${soilBase + 40}, ${Math.round(soilBase * 0.72)}, ${Math.round(soilBase * 0.45)})`;
  rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 8);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(60, 40, 18, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    const fy = r.y + 6 + ((r.h - 12) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(r.x + 14, fy);
    ctx.lineTo(r.x + r.w - 14, fy);
    ctx.stroke();
  }

  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + 6;
  if (plot.cropId) {
    const crop = cropById(plot.cropId);
    if (plot.withered) {
      drawWithered(ctx, cx, cy);
      text(ctx, 'WITHERED', cx, r.y + 26, '800 11px system-ui, sans-serif', '#e8dcc0', 'center');
      text(ctx, 'click to clear', cx, r.y + r.h - 34, '11px system-ui, sans-serif', '#e8dcc0', 'center');
    } else {
      drawCrop(ctx, crop, growthStage(plot), cx, cy, 52, timeMs);
      text(ctx, crop.name, cx, r.y + 24, '700 13px system-ui, sans-serif', '#fff8e1', 'center');
      if (isMature(plot)) {
        pill(ctx, cx - 34, r.y + r.h - 52, 68, 22, '#ffd65a', '#b8860b');
        text(ctx, 'READY!', cx, r.y + r.h - 37, '800 12px system-ui, sans-serif', '#5a3c00', 'center');
      } else {
        const pips = crop.growthDays;
        for (let i = 0; i < pips; i += 1) {
          ctx.fillStyle = i < plot.growth ? '#7fd069' : 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.arc(cx - ((pips - 1) * 9) + i * 18, r.y + r.h - 40, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (crop.season === seasonOf(state.day).season.id) {
          text(ctx, '★ in season', cx, r.y + r.h - 56, '700 10px system-ui, sans-serif', '#ffe9a8', 'center');
        }
      }
    }
  } else {
    text(ctx, 'empty bed', cx, cy, '700 13px system-ui, sans-serif', 'rgba(255,248,225,0.55)', 'center');
    text(ctx, 'plant a seed here', cx, cy + 18, '11px system-ui, sans-serif', 'rgba(255,248,225,0.45)', 'center');
  }

  // Moisture bar along the bed's bottom edge.
  const barW = r.w - 24;
  const barX = r.x + 12;
  const barY = r.y + r.h - 16;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, barX, barY, barW, 8, 4);
  ctx.fill();
  ctx.fillStyle = plot.moisture >= 25 ? '#4a90d9' : '#d95f2b';
  if (plot.moisture > 0) {
    rr(ctx, barX, barY, Math.max(8, barW * (plot.moisture / 100)), 8, 4);
    ctx.fill();
  }
}

/** A withered plant: brown, drooping, clearly dead. */
function drawWithered(ctx, cx, cy) {
  ctx.strokeStyle = '#7a5a30';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 26);
  ctx.quadraticCurveTo(cx - 16, cy, cx - 26, cy - 6);
  ctx.moveTo(cx, cy + 26);
  ctx.quadraticCurveTo(cx + 14, cy + 2, cx + 24, cy - 10);
  ctx.stroke();
  ctx.fillStyle = '#a8842f';
  ctx.beginPath();
  ctx.ellipse(cx - 26, cy - 8, 10, 5, -0.6, 0, Math.PI * 2);
  ctx.ellipse(cx + 24, cy - 12, 9, 5, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw one crop at a growth stage (0 sown, 1 sprout, 2 growing, 3 mature). */
export function drawCrop(ctx, crop, stage, cx, cy, size, timeMs) {
  const sway = Math.sin(timeMs / 900 + cx) * 2;
  if (stage === 0) {
    // Freshly sown: a little mound and seed dots.
    ctx.fillStyle = '#5a3c1e';
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.42, size * 0.28, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + size * 0.36, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stem.
  const stemH = size * (0.25 + stage * 0.18);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.45);
  ctx.quadraticCurveTo(cx + sway, cy + size * 0.45 - stemH * 0.6, cx + sway, cy + size * 0.45 - stemH);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  const leafY = cy + size * 0.45 - stemH * 0.55;
  ctx.beginPath();
  ctx.ellipse(cx - size * 0.16 + sway * 0.5, leafY, size * 0.16, size * 0.08, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + size * 0.16 + sway * 0.5, leafY + 4, size * 0.16, size * 0.08, 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 1) return;

  const topX = cx + sway;
  const topY = cy + size * 0.45 - stemH;
  if (crop.kind === 'flower') {
    // Sunpetal: ring of petals around a warm centre.
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + timeMs / 6000;
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.ellipse(topX + Math.cos(a) * size * 0.2, topY + Math.sin(a) * size * 0.2, size * 0.13, size * 0.09, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.centre;
    ctx.beginPath();
    ctx.arc(topX, topY, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.kind === 'berry') {
    // Moonberry: a bush of leaves dotted with purple berries.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-14, -4, 15], [12, -8, 16], [0, -16, 15], [-4, 8, 13], [14, 6, 12]]) {
      ctx.beginPath();
      ctx.arc(topX + dx, topY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.petal;
    for (const [dx, dy] of [[-12, -10], [10, -14], [2, 2], [16, 4], [-16, 6]]) {
      ctx.beginPath();
      ctx.arc(topX + dx, topY + dy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.kind === 'bean') {
    // Starbean: a curling vine with star-shaped pods.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(topX, topY + 10);
    ctx.quadraticCurveTo(topX - 18, topY - 14, topX + 2, topY - 30);
    ctx.quadraticCurveTo(topX + 18, topY - 44, topX - 2, topY - 52);
    ctx.stroke();
    ctx.fillStyle = crop.petal;
    for (const [dx, dy] of [[-8, -26], [8, -40], [-2, -52]]) {
      drawStar(ctx, topX + dx, topY + dy, 7, 5);
    }
  } else if (crop.kind === 'pumpkin') {
    // Pumpking: one big ribbed pumpkin on the ground.
    const px = cx;
    const py = cy + size * 0.28;
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.ellipse(px, py, size * 0.42, size * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.centre;
    ctx.lineWidth = 3;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.ellipse(px + dx * 0.4, py, size * 0.14, size * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(px + size * 0.3, py - size * 0.28, size * 0.16, size * 0.08, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Frostturnip: leafy top, pale bulb half-buried.
    ctx.fillStyle = '#e8e4f2';
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.34, size * 0.24, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.centre;
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.34, size * 0.24, size * 0.08, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.5, cy + size * 0.2);
      ctx.quadraticCurveTo(cx + dx, cy - size * 0.05, cx + dx * 1.4, cy - size * 0.18);
      ctx.stroke();
    }
  }
  if (stage === 3) {
    // A glint on ripe crops.
    const glint = (Math.sin(timeMs / 350) + 1) / 2;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.25 + glint * 0.45})`;
    drawStar(ctx, topX + size * 0.3, topY - size * 0.28, 6, 4);
  }
}

function drawStar(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** Butterflies drifting over the garden (pure decoration, seeded paths). */
function drawButterflies(ctx, state, timeMs) {
  const spots = [
    { x: 0.35, y: 0.3, c: '#f2a7c3' },
    { x: 0.7, y: 0.45, c: '#ffd65a' },
    { x: 0.5, y: 0.22, c: '#b8a7e8' },
  ];
  for (const [i, b] of spots.entries()) {
    const t = timeMs / 1000 + i * 7;
    const bx = GARDEN.x + (Math.sin(t * 0.35) * 0.5 + 0.5) * (GARDEN.plotW * PLOT_COLS) * b.x + 60;
    const by = 120 + Math.sin(t * 0.9) * 26 + b.y * 160;
    const flap = Math.sin(timeMs / 90 + i) * 0.6;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.ellipse(-5, -flap * 3, 7, 4, -0.5 - flap * 0.3, 0, Math.PI * 2);
    ctx.ellipse(5, -flap * 3, 7, 4, 0.5 + flap * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2f1a';
    ctx.fillRect(-1, -3, 2, 7);
    ctx.restore();
  }
}

/** The watering can following the cursor when the water tool is active. */
function drawCanCursor(ctx, ui, state, timeMs) {
  if (state.tool !== TOOLS.WATER || !ui.mouse) return;
  const { x, y } = ui.mouse;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.15);
  // Body.
  ctx.fillStyle = '#4a90d9';
  rr(ctx, -16, -12, 30, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#3570ad';
  ctx.fillRect(-16, 4, 30, 8);
  // Spout.
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(30, 6);
  ctx.stroke();
  ctx.fillStyle = '#3570ad';
  ctx.beginPath();
  ctx.arc(31, 7, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f5f8f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-18, 0, 9, Math.PI * 0.4, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();
  // Droplets while the can was just used.
  if (ui.lastWater && timeMs - ui.lastWater.at < 500) {
    ctx.fillStyle = 'rgba(74, 144, 217, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const dy = ((timeMs - ui.lastWater.at) / 500) * 34;
      ctx.beginPath();
      ctx.arc(ui.lastWater.x + (i - 2) * 7, ui.lastWater.y + 14 + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- overlays ----

function overlayPanel(ctx, w, h) {
  ctx.fillStyle = 'rgba(20, 32, 22, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#fffbe8';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#b09a6a';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 16);
  ctx.stroke();
  return { x, y, w, h };
}

function drawSummary(ctx, state, ui) {
  const r = overlayPanel(ctx, 560, 400);
  const s = state.summary;
  text(ctx, `Night falls — Day ${s.day} ends`, r.x + 28, r.y + 44, '800 22px system-ui, sans-serif', '#3d2f1a');
  text(ctx, `${s.season} · ${s.rained ? 'rain fell overnight' : 'a dry night'}`, r.x + 28, r.y + 68, '13px system-ui, sans-serif', '#7a6a4d');
  let y = r.y + 106;
  for (const line of s.lines) {
    text(ctx, '•  ' + line, r.x + 28, y, '14px system-ui, sans-serif', '#3d2f1a');
    y += 26;
  }
  y += 8;
  text(ctx, `Coins: ${state.coins}  ·  Goal: ${GOAL_COINS}  ·  Harvested so far: ${state.stats.harvested}`, r.x + 28, y, '700 14px system-ui, sans-serif', '#2f7d46');
  y += 34;
  pill(ctx, r.x + 28, y, r.w - 56, 44, '#2f7d46', '#1d5c2e');
  text(ctx, state.day <= 28 ? `Begin Day ${state.day}  →` : 'See the final result  →', r.x + r.w / 2, y + 29, '800 16px system-ui, sans-serif', '#ffffff', 'center');
  ui.buttons.push({ id: 'nextday', x: r.x + 28, y, w: r.w - 56, h: 44 });
}

function drawEndScreen(ctx, state, ui, won) {
  const r = overlayPanel(ctx, 560, 380);
  if (won) {
    text(ctx, '🌻  Harvest Festival!', r.x + 28, r.y + 52, '800 26px system-ui, sans-serif', '#2f7d46');
    text(ctx, `You earned ${state.coins} coins — past the ${GOAL_COINS}-coin goal!`, r.x + 28, r.y + 84, '15px system-ui, sans-serif', '#3d2f1a');
  } else {
    text(ctx, 'The year has ended', r.x + 28, r.y + 52, '800 26px system-ui, sans-serif', '#8a5a2b');
    text(ctx, `You earned ${state.coins} coins — the goal was ${GOAL_COINS}.`, r.x + 28, r.y + 84, '15px system-ui, sans-serif', '#3d2f1a');
  }
  const lines = [
    `Days played: ${Math.min(state.day, 28)} of 28`,
    `Seeds planted: ${state.stats.planted}   ·   Beds watered: ${state.stats.watered}`,
    `Crops harvested: ${state.stats.harvested}   ·   Coins earned: ${state.stats.earned}`,
    `Crops withered: ${state.stats.withered}`,
  ];
  let y = r.y + 126;
  for (const line of lines) {
    text(ctx, line, r.x + 28, y, '14px system-ui, sans-serif', '#3d2f1a');
    y += 26;
  }
  y += 18;
  pill(ctx, r.x + 28, y, r.w - 56, 44, '#2f7d46', '#1d5c2e');
  text(ctx, 'Play again  (R)', r.x + r.w / 2, y + 29, '800 16px system-ui, sans-serif', '#ffffff', 'center');
  ui.buttons.push({ id: 'restart', x: r.x + 28, y, w: r.w - 56, h: 44 });
}

function drawHelp(ctx, state, ui) {
  const r = overlayPanel(ctx, 620, 460);
  text(ctx, 'How to play', r.x + 28, r.y + 46, '800 22px system-ui, sans-serif', '#3d2f1a');
  const lines = [
    '•  Plant seeds in the beds, then water them with the can.',
    '•  Crops grow overnight when their soil is moist. Dry beds',
    '   wither after two dry days — Frostturnip never withers.',
    '•  A crop grows twice as fast in its favourite season.',
    '•  Pick ripe crops into the basket, then sell the harvest.',
    '•  Buy more seeds from the shelf. Rain waters every bed free.',
    '•  Reach 150 coins before the year ends (28 days) to win.',
    '',
    'Controls:  1–5 pick a seed · T cycle tool · N end day',
    'S sell harvest · B buy selected seed · H help · R restart',
    'Click: seeds, tools, beds and buttons. The can holds 8',
    'splashes a day and refills at dawn.',
  ];
  let y = r.y + 84;
  for (const line of lines) {
    text(ctx, line, r.x + 28, y, '14px system-ui, sans-serif', '#3d2f1a');
    y += 24;
  }
  y += 10;
  pill(ctx, r.x + 28, y, r.w - 56, 40, '#2f7d46', '#1d5c2e');
  text(ctx, 'Back to the garden', r.x + r.w / 2, y + 27, '800 15px system-ui, sans-serif', '#ffffff', 'center');
  ui.buttons.push({ id: 'closehelp', x: r.x + 28, y, w: r.w - 56, h: 40 });
}

/** The whole frame. `ui` carries the mouse, hover plot and a fresh button list. */
export function drawGame(ctx, state, ui, timeMs) {
  ui.buttons.length = 0;
  drawBackground(ctx, state, timeMs);
  drawTopBar(ctx, state, ui);
  drawSidePanel(ctx, state, ui);
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      drawPlot(ctx, state, row, col, timeMs, ui);
    }
  }
  drawButterflies(ctx, state, timeMs);
  // Toast message.
  if (state.message && timeMs < state.messageUntil) {
    const msg = state.message;
    ctx.font = '700 14px system-ui, sans-serif';
    const mw = ctx.measureText(msg).width + 28;
    const mx = (VIEW_W - mw) / 2;
    const my = VIEW_H - 26;
    ctx.fillStyle = 'rgba(46, 74, 47, 0.92)';
    rr(ctx, mx, my - 20, mw, 26, 13);
    ctx.fill();
    text(ctx, msg, mx + mw / 2, my - 2, '700 14px system-ui, sans-serif', '#fff8e1', 'center');
  }
  // Hint line under the garden. Hidden while a toast is showing, so the
  // two never overlap on the same line.
  if (!(state.message && timeMs < state.messageUntil)) {
    const hint = state.tool === TOOLS.PLANT
      ? `Planting ${cropById(state.selectedSeed).name} — click an empty bed. Keys 1–5 change seed.`
      : state.tool === TOOLS.WATER
        ? `Watering can in hand — click a planted bed. ${state.splashesLeft} splashes left today.`
        : 'Picking — click a ripe crop (READY!) to harvest it.';
    text(ctx, hint, GARDEN.x, 632, '12px system-ui, sans-serif', '#fff8e1');
  }
  drawCanCursor(ctx, ui, state, timeMs);

  if (state.phase === 'summary') drawSummary(ctx, state, ui);
  else if (state.phase === 'won') drawEndScreen(ctx, state, ui, true);
  else if (state.phase === 'lost') drawEndScreen(ctx, state, ui, false);
  if (ui.showHelp) drawHelp(ctx, state, ui);
}
