// Moonwell Garden — the short dawn report and the season's final scorecard.
// The score is what the market actually paid across the season, so every bed matters.

import { CROPS, SEASON } from './config.js';
import { cropStage } from './config.js';

export function makeDaySummary(state, advance) {
  const grown = advance.grown;
  const readyNow = state.beds.filter((bed) => bed.crop && cropStage(bed.crop, bed.growth) === 3).length;
  const dampBeds = state.beds.filter((bed) => bed.moisture > 0).length;
  const lines = [];

  if (grown.length > 0) {
    const names = [...new Set(grown.map((item) => item.name))];
    lines.push(`${grown.length} bed${grown.length === 1 ? '' : 's'} grew overnight: ${names.join(', ')}.`);
  } else {
    lines.push('No crop grew overnight — dry beds sleep through the night.');
  }
  lines.push(dampBeds === 1 ? '1 bed still holds water into today.' : `${dampBeds} beds still hold water into today.`);
  if (readyNow > 0) lines.push(`${readyNow} crop${readyNow === 1 ? ' is' : 's are'} ready to harvest.`);
  if (advance.seasonOver) {
    lines.push('The season turns. Time to count the harvest.');
  } else if (state.day === SEASON.festivalDay) {
    lines.push('The Harvest Festival is today: every crop pays +40%.');
  } else if (state.day === SEASON.fullMoonDay) {
    lines.push('Tonight the moon is full: Moonbells pay their bonus.');
  } else if (SEASON.festivalDay - state.day <= 2) {
    lines.push(`The Harvest Festival is ${SEASON.festivalDay - state.day} day${SEASON.festivalDay - state.day === 1 ? '' : 's'} away.`);
  }

  return {
    fromDay: advance.fromDay,
    toDay: advance.toDay,
    day: state.day,
    grown,
    lines,
    seasonOver: advance.seasonOver,
  };
}

export function summarizeSeason(state) {
  const rows = Object.entries(CROPS).map(([id, crop]) => ({
    id,
    name: crop.name,
    count: state.harvest[id] ?? 0,
    earned: state.harvestEarnings?.[id] ?? 0,
  }));
  const score = state.totalEarned;
  const leftover = state.beds.filter((bed) => bed.crop).length;
  let title = 'A modest harvest';
  if (score >= 70) title = 'A good season';
  if (score >= 130) title = 'A generous season';
  if (score >= 200) title = 'A moonlit triumph';
  return {
    rows,
    score,
    title,
    leftover,
    totalCrops: state.totalHarvested,
    coins: state.coins,
    bestCrop: rows.slice().sort((a, b) => b.earned - a.earned)[0],
  };
}

export function scoreSeason(state) {
  return state.totalEarned;
}
