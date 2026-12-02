// Crop and season definitions for Sprout & Season. A crop is a small
// economy: what its seed costs, how many days of growth it needs, what a
// harvest sells for, and which season favours it (growth doubles there).

export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, sky: ['#bfe3c0', '#e8f5d8'], hill: '#7fb069', accent: '#e26d9c' },
  { id: 'summer', name: 'Summer', days: 7, sky: ['#ffe9a8', '#fff6d6'], hill: '#5da24a', accent: '#f4a900' },
  { id: 'autumn', name: 'Autumn', days: 7, sky: ['#ffd9a0', '#ffeecf'], hill: '#a8683a', accent: '#d95f2b' },
  { id: 'winter', name: 'Winter', days: 7, sky: ['#cfe0ee', '#eef4fa'], hill: '#8fa8bf', accent: '#7fb3d5' },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 28
export const GOAL_COINS = 150;
export const START_COINS = 24;
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
export const CAN_SPLASHES_PER_DAY = 8;

/** Crop catalogue, in the order the seed shelf shows them. */
export const CROPS = [
  {
    id: 'sunpetal',
    name: 'Sunpetal',
    kind: 'flower',
    seedCost: 2,
    sellPrice: 5,
    growthDays: 3,
    season: 'spring',
    blurb: 'Quick bloom, quick coins.',
    petal: '#ffd23f',
    centre: '#e07b39',
    leaf: '#3e8e4d',
  },
  {
    id: 'moonberry',
    name: 'Moonberry',
    kind: 'berry',
    seedCost: 4,
    sellPrice: 11,
    growthDays: 3,
    season: 'summer',
    blurb: 'Sweet berries, steady pay.',
    petal: '#8e6cc8',
    centre: '#5b3a8e',
    leaf: '#2f7d46',
  },
  {
    id: 'starbean',
    name: 'Starbean',
    kind: 'bean',
    seedCost: 5,
    sellPrice: 15,
    growthDays: 4,
    season: 'summer',
    blurb: 'Climbs high, pays well.',
    petal: '#7fd069',
    centre: '#2f7d46',
    leaf: '#2f7d46',
  },
  {
    id: 'pumpking',
    name: 'Pumpking',
    kind: 'pumpkin',
    seedCost: 6,
    sellPrice: 22,
    growthDays: 5,
    season: 'autumn',
    blurb: 'Slow giant, richest harvest.',
    petal: '#ff8c2f',
    centre: '#c85a17',
    leaf: '#3e8e4d',
  },
  {
    id: 'frostturnip',
    name: 'Frostturnip',
    kind: 'root',
    seedCost: 3,
    sellPrice: 9,
    growthDays: 3,
    season: 'winter',
    blurb: 'Hardy in the cold, never withers.',
    petal: '#e8e4f2',
    centre: '#9b7ec2',
    leaf: '#5b8e6a',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

/** Season (0-3) and day-within-season (1-7) for an absolute day (1-28). */
export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return { season: SEASONS[index], index, dayInSeason: day - index * DAYS_PER_SEASON };
}
