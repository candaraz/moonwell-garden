// Moonwell Garden — pouch, basket and the prices crops fetch.
// The same value function is used for the preview on a bed and for the coins a harvest pays.

import { CROPS, SEASON } from './config.js';

export function harvestValueForBed(state, bed) {
  if (!bed.crop) return { value: 0, tags: [], multiplier: 1 };
  const crop = CROPS[bed.crop];
  const tags = [];
  let value = crop.baseValue;

  if (bed.crop === 'emberroot' && bed.plantedDay < SEASON.earlyCutoffDay) {
    const early = SEASON.earlyBonusPerDay * (SEASON.earlyCutoffDay - bed.plantedDay);
    if (early > 0) {
      value += early;
      tags.push(`early +$${early}`);
    }
  }

  if (bed.crop === 'moonbell' && state.day >= SEASON.fullMoonDay) {
    value += SEASON.fullMoonBonus;
    tags.push(`full moon +$${SEASON.fullMoonBonus}`);
  }

  if (state.day >= SEASON.festivalDay) {
    value *= 1 + SEASON.festivalBonus;
    tags.push('festival +40%');
  }

  const multiplier = 0.8 + bed.fertility / 250;
  value *= multiplier;
  if (bed.moonlit) {
    value *= 1 + SEASON.moonlitBonus;
    tags.push('moonlit +10%');
  }
  return { value: Math.max(1, Math.round(value)), tags, multiplier };
}

export function addHarvestToBasket(state, cropId, value, count = 1) {
  state.harvest[cropId] = (state.harvest[cropId] ?? 0) + count;
  if (!state.harvestEarnings) state.harvestEarnings = {};
  state.harvestEarnings[cropId] = (state.harvestEarnings[cropId] ?? 0) + value;
  state.basketValue += value;
  state.totalEarned += value;
  state.totalHarvested += count;
  state.coins += value;
  return value;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, message: 'No such seed.' };
  if (state.coins < crop.seedCost) {
    return { ok: false, message: `Need $${crop.seedCost} for ${crop.name} seed.` };
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  return { ok: true, message: `Bought ${crop.name} seed for $${crop.seedCost}.` };
}

export function basketTotalCount(state) {
  return Object.values(state.harvest).reduce((sum, count) => sum + count, 0);
}

export function inventorySummaryText(state) {
  const parts = Object.entries(state.harvest)
    .filter(([, count]) => count > 0)
    .map(([id, count]) => `${count} ${CROPS[id].plural}`);
  return parts.length ? parts.join(', ') : 'an empty basket';
}
