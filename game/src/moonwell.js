// Moonwell Garden — the garden's twist in one small file.
// A moonwell charge is spent to fill the can; the next watering grows a crop a whole night at once.

import { SEASON } from './config.js';

export function chargeCanWithMoonwater(state, now = 0) {
  if (state.canCharged) {
    return { ok: false, message: 'The can is already brimming with moonwater.' };
  }
  if (state.moonwater <= 0) {
    return { ok: false, message: 'The moonwell is empty until next season.' };
  }
  state.moonwater -= 1;
  state.canCharged = true;
  state.floaters.push({
    x: 1069,
    y: 300,
    text: 'can charged',
    color: '#a9f4ea',
    born: now,
    life: 1500,
    size: 15,
  });
  return {
    ok: true,
    message: 'The can glows with moonwater. Water a crop to grow it one whole night.',
  };
}

export function moonwaterStatus(state) {
  if (state.canCharged) return { label: 'CAN CHARGED', tone: 'charged' };
  if (state.moonwater <= 0) return { label: 'EMPTY', tone: 'empty' };
  return {
    label: `${state.moonwater} OF ${SEASON.moonwaterCharges} DROPS`,
    tone: 'ready',
  };
}

export function moonwellDrops(state) {
  return Array.from({ length: SEASON.moonwaterCharges }, (_, index) => index < state.moonwater);
}
