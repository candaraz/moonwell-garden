// Moonwell Garden — the ten-day season, its moon phases and the overnight advance.
// The calendar is also the player's map of what the season will pay.

import { SEASON } from './config.js';
import { growBedsOvernight } from './garden-beds.js';

export function advanceSeasonDay(state) {
  const fromDay = state.day;
  const grown = growBedsOvernight(state);
  state.day += 1;
  state.floaters = [];
  state.droplets = [];
  state.sparkles = [];
  state.pourBed = null;
  state.harvestFlashBed = null;
  return {
    fromDay,
    toDay: state.day,
    grown,
    seasonOver: state.day > SEASON.days,
  };
}

export function moonPhaseForDay(day) {
  if (day === SEASON.fullMoonDay) return 1;
  if (day < SEASON.fullMoonDay) return 0.25 + (day / SEASON.fullMoonDay) * 0.65;
  return Math.max(0.15, 1 - ((day - SEASON.fullMoonDay) / (SEASON.days - SEASON.fullMoonDay + 1)) * 0.8);
}

export function seasonCalendar(state) {
  return Array.from({ length: SEASON.days }, (_, index) => {
    const day = index + 1;
    return {
      day,
      phase: moonPhaseForDay(day),
      isToday: day === state.day,
      isPast: day < state.day,
      isFestival: day === SEASON.festivalDay,
      isFullMoon: day === SEASON.fullMoonDay,
    };
  });
}

export function daysRemaining(state) {
  return Math.max(0, SEASON.days - state.day + 1);
}

export function seasonPromiseLines(state) {
  const lines = [
    {
      title: `Harvest Festival · Day ${SEASON.festivalDay}`,
      body: `Every crop harvested on Day ${SEASON.festivalDay} sells for +40%.`,
      tone: 'gold',
    },
    {
      title: 'Emberroot · plant early',
      body: `+$${SEASON.earlyBonusPerDay} per day planted before Day ${SEASON.earlyCutoffDay}, on top of $${74}.`,
      tone: 'ember',
    },
    {
      title: `Moonbell · full moon Day ${SEASON.fullMoonDay}`,
      body: `+$${SEASON.fullMoonBonus} on a harvest from Day ${SEASON.fullMoonDay} onward.`,
      tone: 'moon',
    },
  ];
  if (state.day >= SEASON.festivalDay) {
    lines[0].body = 'The festival is today: every harvest pays +40%.';
  }
  return lines;
}

export function calendarCaption(state) {
  if (state.day >= SEASON.festivalDay) return 'Harvest Festival — sell everything you can today!';
  const left = SEASON.festivalDay - state.day;
  return `${left} day${left === 1 ? '' : 's'} until the Harvest Festival (+40%)`;
}
