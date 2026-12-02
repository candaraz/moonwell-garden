// Moonwell Garden — the shape of a run and the reproducible screenshot gardens.
// One state object holds the beds, pouch, basket, season day and the little effects in flight.

import { CROPS, SEASON, STARTING_SEEDS, bedRectangles } from './config.js';

export function buildInitialState() {
  const rects = bedRectangles();
  const bedding = [84, 71, 66, 89, 76, 62];
  return {
    screen: 'title',
    day: 1,
    coins: SEASON.startingCoins,
    seeds: { ...STARTING_SEEDS },
    harvest: { dewpea: 0, moonbell: 0, sunmelon: 0, emberroot: 0 },
    harvestEarnings: { dewpea: 0, moonbell: 0, sunmelon: 0, emberroot: 0 },
    basketValue: 0,
    totalEarned: 0,
    totalHarvested: 0,
    moonwater: SEASON.moonwaterCharges,
    canCharged: false,
    selectedSeed: 'dewpea',
    tool: 'can',
    beds: rects.map((rect, index) => ({
      id: index,
      crop: null,
      growth: 0,
      plantedDay: 0,
      moisture: 0,
      fertility: bedding[index],
      moonlit: false,
      moonlitLife: 0,
      lastWateredDay: 0,
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h,
    })),
    daySummary: null,
    toast: null,
    floaters: [],
    droplets: [],
    sparkles: [],
    pourBed: null,
    pourUntil: 0,
    harvestFlashBed: null,
    harvestFlashUntil: 0,
    hover: null,
    hoverRegion: null,
    shotMode: null,
    nextDayPulse: false,
    seasonStartedAt: null,
    lastGrown: [],
    muted: false,
  };
}

function furnishBed(state, index, crop, growth, moisture, fertility, plantedDay, moonlit = false) {
  const bed = state.beds[index];
  bed.crop = crop;
  bed.growth = growth;
  bed.moisture = moisture;
  bed.fertility = fertility;
  bed.plantedDay = plantedDay;
  bed.moonlit = moonlit;
}

export function buildScreenshotState(mode) {
  const state = buildInitialState();
  state.screen = 'play';
  state.shotMode = mode;
  state.seasonStartedAt = 0;

  if (mode === 'start') {
    state.screen = 'title';
    state.shotMode = 'start';
    return state;
  }

  state.day = 5;
  state.coins = 71;
  state.seeds = { dewpea: 2, moonbell: 1, sunmelon: 1, emberroot: 0 };
  state.harvest = { dewpea: 6, moonbell: 2, sunmelon: 1, emberroot: 0 };
  state.basketValue = 164;
  state.totalEarned = 198;
  state.totalHarvested = 9;
  state.moonwater = 2;
  state.selectedSeed = 'sunmelon';
  state.tool = 'can';

  // Six beds, staged so the cover reads at a glance:
  // sprout, young, mature and ready crops all sit side by side.
  furnishBed(state, 0, 'dewpea', 0, 2, 84, 5);          // sprout
  furnishBed(state, 1, 'moonbell', 2, 1, 71, 4);         // young
  furnishBed(state, 2, 'sunmelon', 4, 2, 66, 3, true);   // mature, moonlit
  furnishBed(state, 3, 'dewpea', 3, 1, 89, 3);           // ready
  furnishBed(state, 4, 'emberroot', 4, 2, 76, 3);        // young
  furnishBed(state, 5, 'sunmelon', 5, 0, 62, 2);         // ready

  if (mode === 'water') {
    state.tool = 'can';
    state.pourBed = 2;
    state.pourUntil = Number.POSITIVE_INFINITY;
    state.beds[2].moisture = 2;
  }

  if (mode === 'harvest') {
    state.tool = 'hand';
    state.harvest = { dewpea: 7, moonbell: 2, sunmelon: 1, emberroot: 0 };
    state.basketValue = 178;
    state.totalEarned = 212;
    state.totalHarvested = 10;
    state.coins = 85;
    furnishBed(state, 3, null, 0, 1, 82, 0);
    state.harvestEarnings = { dewpea: 92, moonbell: 48, sunmelon: 38, emberroot: 0 };
    state.harvestFlashBed = 3;
    state.harvestFlashUntil = Number.POSITIVE_INFINITY;
  }

  // A few basket counts and a full pouch make the panels readable in every shot.
  state.beds.forEach((bed) => {
    if (bed.crop && state.seeds[bed.crop] === undefined) state.seeds[bed.crop] = 0;
  });
  for (const id of Object.keys(CROPS)) {
    if (state.seeds[id] === undefined) state.seeds[id] = 0;
  }
  return state;
}

export function resizeBeds(state) {
  const rects = bedRectangles();
  state.beds.forEach((bed, index) => {
    bed.x = rects[index].x;
    bed.y = rects[index].y;
    bed.w = rects[index].w;
    bed.h = rects[index].h;
  });
}
