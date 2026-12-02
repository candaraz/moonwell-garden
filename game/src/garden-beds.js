// Moonwell Garden — one bed's life: planting, watering, growing overnight and harvesting.
// Growth only happens at night, and only in soil that still holds water from today or yesterday.

import { CROPS, SEASON, cropStage } from './config.js';
import { addHarvestToBasket, harvestValueForBed } from './inventory.js';

export function plantSeed(state, bedIndex, cropId = state.selectedSeed, now = 0) {
  const bed = state.beds[bedIndex];
  if (!bed) return { ok: false, message: 'That bed is not in the garden.' };
  if (bed.crop) return { ok: false, message: 'That bed is already growing something.' };
  if (!CROPS[cropId]) return { ok: false, message: 'Choose a seed first.' };
  if ((state.seeds[cropId] ?? 0) <= 0) {
    return { ok: false, message: `No ${CROPS[cropId].name} seeds left. Buy more in the pouch.` };
  }

  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.growth = 0;
  bed.plantedDay = state.day;
  bed.moonlit = false;
  bed.moonlitLife = 0;
  state.lastGrown = [];
  floatText(state, bed, `planted ${CROPS[cropId].name}`, '#d8ff9a', now, 1200);
  return { ok: true, message: `Planted ${CROPS[cropId].name}. Water it before nightfall.` };
}

export function waterBed(state, bedIndex, now = 0) {
  const bed = state.beds[bedIndex];
  if (!bed) return { ok: false, message: 'That bed is not in the garden.' };
  const usedMoonwater = state.canCharged;
  let grew = false;

  if (usedMoonwater) {
    if (!bed.crop) {
      return { ok: false, message: 'Moonwater needs a crop to grow. Plant something first.' };
    }
    state.canCharged = false;
    bed.moonlit = true;
    bed.moonlitLife = 2;
    if (bed.growth < CROPS[bed.crop].nights) {
      bed.growth += 1;
      grew = true;
    }
  }

  bed.moisture = SEASON.dampDays;
  bed.lastWateredDay = state.day;
  state.pourBed = bedIndex;
  state.pourUntil = now + (usedMoonwater ? 1400 : 1000);
  for (let i = 0; i < 12; i += 1) {
    state.droplets.push({
      x: bed.x + 18 + Math.random() * (bed.w - 36),
      y: bed.y + 34 + Math.random() * 24,
      vx: (Math.random() - 0.5) * 34,
      vy: 40 + Math.random() * 55,
      life: 0.5 + Math.random() * 0.5,
      age: 0,
      moon: usedMoonwater,
    });
  }

  const label = usedMoonwater
    ? `moonwater! +1 night${grew ? '' : ' (already ripe)'}`
    : 'watered · damp for 2 days';
  floatText(state, bed, label, usedMoonwater ? '#a9f4ea' : '#8fe3d9', now, usedMoonwater ? 1900 : 1300);
  return {
    ok: true,
    moonwater: usedMoonwater,
    message: usedMoonwater
      ? 'Moonwater sank in: the crop jumped a whole night.'
      : 'Watered. The soil stays damp through tomorrow.',
  };
}

export function harvestCrop(state, bedIndex, now = 0) {
  const bed = state.beds[bedIndex];
  if (!bed?.crop) return { ok: false, message: 'Nothing is growing in that bed.' };
  const stage = cropStage(bed.crop, bed.growth);
  if (stage < 3) {
    return { ok: false, message: `${CROPS[bed.crop].name} is still ${['a sprout', 'young', 'maturing'][stage]}.` };
  }

  const crop = CROPS[bed.crop];
  const { value, tags } = harvestValueForBed(state, bed);
  addHarvestToBasket(state, bed.crop, value, 1);

  floatText(state, bed, `+$${value} ${crop.name}`, '#ffd98a', now, 2100);
  for (let i = 0; i < 16; i += 1) {
    state.sparkles.push({
      x: bed.x + bed.w / 2 + (Math.random() - 0.5) * 100,
      y: bed.y + 90 + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 70,
      vy: -40 - Math.random() * 70,
      life: 0.8 + Math.random() * 0.6,
      age: 0,
      color: i % 2 ? '#ffe7a6' : '#b9ef6a',
    });
  }

  state.harvestFlashBed = bedIndex;
  state.harvestFlashUntil = now + 1400;
  state.coins += 0;
  bed.crop = null;
  bed.growth = 0;
  bed.plantedDay = 0;
  bed.moonlit = false;
  bed.moonlitLife = 0;
  bed.fertility = Math.max(25, bed.fertility - 10);
  state.lastGrown = [];
  return { ok: true, value, crop: crop.name, tags, message: `Harvested ${crop.name} for $${value}.` };
}

export function growBedsOvernight(state) {
  const grown = [];
  for (const bed of state.beds) {
    if (bed.crop && bed.moisture > 0) {
      const crop = CROPS[bed.crop];
      if (bed.growth < crop.nights) {
        bed.growth += 1;
        grown.push({
          index: bed.id,
          crop: bed.crop,
          name: crop.name,
          stage: cropStage(bed.crop, bed.growth),
          ready: bed.growth >= crop.nights,
        });
      }
    }
    bed.moisture = Math.max(0, bed.moisture - 1);
    if (bed.moonlitLife > 0) {
      bed.moonlitLife -= 1;
      if (bed.moonlitLife === 0) bed.moonlit = false;
    }
  }
  state.lastGrown = grown;
  return grown;
}

export function bedStage(state, bed) {
  if (!bed.crop) return { stage: -1, label: 'Empty', ready: false, crop: null, progress: 0 };
  const crop = CROPS[bed.crop];
  const stage = cropStage(bed.crop, bed.growth);
  return {
    stage,
    label: ['Sprout', 'Young', 'Mature', 'Ready'][stage],
    ready: stage === 3,
    crop,
    progress: bed.growth / crop.nights,
  };
}

export function dampLabel(bed) {
  if (bed.moisture <= 0) return 'dry';
  return bed.moisture >= 2 ? 'damp ×2' : 'damp ×1';
}

function floatText(state, bed, text, color, now, life = 1500) {
  state.floaters.push({
    x: bed.x + bed.w / 2,
    y: bed.y + 70,
    text,
    color,
    born: now,
    life,
    size: 16,
  });
}
