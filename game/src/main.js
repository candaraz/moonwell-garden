// Moonwell Garden — the main loop ties the garden to the clock, the pointer and the keyboard.
// Screenshot states are built here from ?shot=start|play|water|harvest|nextday.

import { CROPS, SEASON } from './config.js';
import { buildInitialState, buildScreenshotState } from './game-state.js';
import { plantSeed, waterBed, harvestCrop } from './garden-beds.js';
import { buySeed } from './inventory.js';
import { chargeCanWithMoonwater } from './moonwell.js';
import { advanceSeasonDay } from './season-calendar.js';
import { makeDaySummary, summarizeSeason } from './scoring.js';
import { drawGardenScene } from './render-garden.js';
import { drawInterface, buildInterfaceRegions } from './render-interface.js';
import {
  drawTitleScreen,
  drawDaySummary,
  drawSeasonSummary,
  drawToast,
  drawShotCaption,
  buildScreenRegions,
} from './screens.js';
import { attachPointerTracking, attachKeyboardControls, findRegionAt } from './input.js';
import { createGardenAudio } from './audio.js';

export function startMoonwellGarden() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const audio = createGardenAudio();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');

  let state = loadStartingState(shot);
  let audioAwake = false;
  let lastFrame = performance.now();
  let shotDropletClock = 0;
  let shotSparkleClock = 0;
  let seasonTally = null;

  function loadStartingState(shotMode) {
    if (shotMode === 'start') return buildScreenshotState('start');
    if (shotMode === 'play' || shotMode === 'water' || shotMode === 'harvest' || shotMode === 'nextday') {
      const built = buildScreenshotState(shotMode);
      if (shotMode === 'nextday') {
        const advance = advanceSeasonDay(built);
        built.lastGrown = advance.grown;
        built.nextDayPulse = true;
        built.daySummary = null;
        built.seeds = { dewpea: 2, moonbell: 1, sunmelon: 1, emberroot: 0 };
        built.harvest = { dewpea: 6, moonbell: 2, sunmelon: 1, emberroot: 0 };
        built.basketValue = 164;
        built.totalEarned = 198;
        built.totalHarvested = 9;
        built.coins = 71;
      }
      return built;
    }
    return buildInitialState();
  }

  function wakeAudio() {
    if (audioAwake) return;
    audioAwake = true;
    audio.unlock();
    audio.startMusic();
  }

  function showToast(text, color = '#ffe6ab', now = performance.now(), duration = 2600) {
    state.toast = { text, color, until: now + duration };
  }

  function beginSeason(now) {
    state = buildInitialState();
    state.screen = 'play';
    state.seasonStartedAt = now;
    seasonTally = null;
    wakeAudio();
    audio.click();
    showToast('Day 1 · plant a seed, then water it before you end the day', '#ffe6ab', now, 3600);
  }

  function restartSeason(now) {
    beginSeason(now);
  }

  function finishDay(now) {
    if (state.screen !== 'play' || state.daySummary) return;
    const advance = advanceSeasonDay(state);
    state.lastGrown = advance.grown;
    state.toast = null;
    if (advance.seasonOver) {
      seasonTally = summarizeSeason(state);
      state.screen = 'end';
      state.daySummary = null;
      audio.seasonEnd();
      return;
    }
    state.daySummary = makeDaySummary(state, advance);
    audio.day();
  }

  function continueToNextDay(now) {
    if (!state.daySummary) return;
    state.daySummary = null;
    audio.click();
    showToast(`Day ${state.day} · water carries into tomorrow`, '#a9f4ea', now, 2400);
  }

  function chooseTool(toolId, now) {
    state.tool = toolId;
    const tool = { hand: 'Hand ready · click a ripe crop to harvest', can: 'Watering can ready · click a bed to water it', seed: `Seed pouch ready · ${CROPS[state.selectedSeed].name} selected` }[toolId];
    audio.click();
    showToast(tool, '#e8ddc7', now, 1900);
  }

  function actOnBed(index, now) {
    if (state.screen !== 'play' || state.daySummary) return;
    if (state.tool === 'can') {
      const result = waterBed(state, index, now);
      if (!result.ok) {
        audio.error();
      } else if (result.moonwater) {
        audio.moonwater();
      } else {
        audio.water();
      }
      showToast(result.message, result.moonwater ? '#a9f4ea' : '#a9f4ea', now, 2300);
      return;
    }
    if (state.tool === 'seed') {
      const result = plantSeed(state, index, state.selectedSeed, now);
      if (result.ok) audio.plant();
      else audio.error();
      showToast(result.message, result.ok ? '#d8ff9a' : '#ffc6a8', now, 2300);
      return;
    }
    const result = harvestCrop(state, index, now);
    if (result.ok) {
      audio.harvest();
      showToast(`${result.message}${result.tags.length ? ` · ${result.tags.join(' · ')}` : ''}`, '#ffd98a', now, 2600);
    } else {
      audio.error();
      showToast(result.message, '#ffc6a8', now, 2000);
    }
  }

  function handleRegion(region, now) {
    if (!region) return;
    if (region.kind === 'start') {
      beginSeason(now);
      return;
    }
    if (region.kind === 'restart') {
      restartSeason(now);
      return;
    }
    if (region.kind === 'continue') {
      continueToNextDay(now);
      return;
    }
    if (region.kind === 'bed') {
      actOnBed(region.index, now);
      return;
    }
    if (region.kind === 'tool') {
      chooseTool(region.tool, now);
      return;
    }
    if (region.kind === 'seed') {
      state.selectedSeed = region.crop;
      state.tool = 'seed';
      audio.click();
      showToast(`${CROPS[region.crop].name} selected · click an empty bed`, '#d8ff9a', now, 2100);
      return;
    }
    if (region.kind === 'buy') {
      const result = buySeed(state, region.crop);
      if (result.ok) audio.plant();
      else audio.error();
      showToast(result.message, result.ok ? '#d8ff9a' : '#ffc6a8', now, 2200);
      return;
    }
    if (region.kind === 'charge') {
      const result = chargeCanWithMoonwater(state, now);
      if (result.ok) audio.moonwell();
      else audio.error();
      showToast(result.message, result.ok ? '#a9f4ea' : '#ffc6a8', now, 2600);
      return;
    }
    if (region.kind === 'end') {
      finishDay(now);
    }
  }

  function collectRegions() {
    const screenRegions = buildScreenRegions(state);
    if (state.screen !== 'play' || state.daySummary) return screenRegions;
    const bedRegions = state.beds.map((bed) => ({
      kind: 'bed',
      index: bed.id,
      x: bed.x,
      y: bed.y,
      w: bed.w,
      h: bed.h,
    }));
    return [...buildInterfaceRegions(state), ...bedRegions];
  }

  function regionId(region) {
    if (!region) return null;
    if (region.kind === 'seed') return `seed:${region.crop}`;
    if (region.kind === 'buy') return `buy:${region.crop}`;
    if (region.kind === 'bed') return `bed:${region.index}`;
    return region.kind;
  }

  attachPointerTracking(canvas, {
    onMove(x, y) {
      const region = findRegionAt(collectRegions(), x, y);
      state.hoverRegion = regionId(region);
      state.hoverBed = region?.kind === 'bed' ? region.index : null;
      canvas.style.cursor = region ? 'pointer' : 'default';
    },
    onDown(x, y) {
      const now = performance.now();
      wakeAudio();
      const region = findRegionAt(collectRegions(), x, y);
      handleRegion(region, now);
    },
    onLeave() {
      state.hoverRegion = null;
      state.hoverBed = null;
      canvas.style.cursor = 'default';
    },
  });

  attachKeyboardControls((key) => {
    const now = performance.now();
    wakeAudio();
    if (key === '1' || key === '2' || key === '3') {
      if (state.screen === 'play' && !state.daySummary) {
        chooseTool(key === '1' ? 'hand' : key === '2' ? 'can' : 'seed', now);
      }
      return;
    }
    if (key === 'f' || key === 'F') {
      if (state.screen === 'play' && !state.daySummary) {
        const result = chargeCanWithMoonwater(state, now);
        if (result.ok) audio.moonwell();
        else audio.error();
        showToast(result.message, result.ok ? '#a9f4ea' : '#ffc6a8', now, 2600);
      }
      return;
    }
    if (key === 'm' || key === 'M') {
      const muted = !audio.isMuted();
      audio.setMuted(muted);
      state.muted = muted;
      showToast(muted ? 'Sound muted' : 'Sound on', '#e8ddc7', now, 1500);
      return;
    }
    if (state.screen === 'title') {
      if (key === 'Enter' || key === ' ') beginSeason(now);
      return;
    }
    if (state.screen === 'end') {
      if (key === 'r' || key === 'R' || key === 'Enter') restartSeason(now);
      return;
    }
    if (state.daySummary) {
      if (key === 'Enter' || key === ' ' || key === 'e' || key === 'E') continueToNextDay(now);
      return;
    }
    if (key === ' ' || key === 'Enter' || key === 'e' || key === 'E') finishDay(now);
  });

  function updateEffects(now, dt) {
    for (const drop of state.droplets) {
      drop.age += dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vy += 160 * dt;
    }
    state.droplets = state.droplets.filter((drop) => drop.age < drop.life);

    for (const spark of state.sparkles) {
      spark.age += dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 30 * dt;
    }
    state.sparkles = state.sparkles.filter((spark) => spark.age < spark.life);

    state.floaters = state.floaters.filter((floater) => now - floater.born < floater.life);

    if (state.pourBed !== null && now >= state.pourUntil) {
      state.pourBed = null;
    }

    if (state.shotMode === 'water' && now > shotDropletClock + 240) {
      shotDropletClock = now;
      const bed = state.beds[state.pourBed ?? 2];
      for (let index = 0; index < 2; index += 1) {
        state.droplets.push({
          x: bed.x + 30 + Math.random() * (bed.w - 60),
          y: bed.y + 40 + Math.random() * 30,
          vx: (Math.random() - 0.5) * 26,
          vy: 50 + Math.random() * 40,
          life: 1.2,
          age: 0,
          moon: true,
        });
      }
    }

    if (state.shotMode === 'harvest' && now > shotSparkleClock + 320) {
      shotSparkleClock = now;
      const bed = state.beds[state.harvestFlashBed ?? 3];
      state.sparkles.push({
        x: bed.x + bed.w / 2 + (Math.random() - 0.5) * 90,
        y: bed.y + 90 + (Math.random() - 0.5) * 40,
        vx: (Math.random() - 0.5) * 24,
        vy: -30 - Math.random() * 30,
        life: 1.4,
        age: 0,
        color: Math.random() > 0.5 ? '#ffe7a6' : '#b9ef6a',
      });
    }

    if (state.shotMode === 'nextday' && now > shotSparkleClock + 380) {
      shotSparkleClock = now;
      const grown = state.lastGrown[Math.floor(Math.random() * Math.max(1, state.lastGrown.length))];
      if (grown) {
        const bed = state.beds[grown.index];
        state.sparkles.push({
          x: bed.x + bed.w / 2 + (Math.random() - 0.5) * 80,
          y: bed.y + 80 + Math.random() * 50,
          vx: (Math.random() - 0.5) * 20,
          vy: -24,
          life: 1.6,
          age: 0,
          color: '#ffe7a6',
        });
      }
    }
  }

  function ensureShotDressing(now) {
    if (state.shotMode === 'harvest' && state.floaters.length === 0) {
      const bed = state.beds[state.harvestFlashBed ?? 3];
      state.floaters.push({
        x: bed.x + bed.w / 2,
        y: bed.y - 46,
        text: '+$14 Dewpea',
        color: '#ffd98a',
        born: now,
        life: 900000,
        size: 17,
      });
      const emberBed = state.beds[4];
      state.floaters.push({
        x: emberBed.x + 62,
        y: emberBed.y + 96,
        text: 'basket ×7',
        color: '#b9ef6a',
        born: now,
        life: 900000,
        size: 12,
      });
    }
  }

  ensureShotDressing(performance.now());

  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const time = now / 1000;

    updateEffects(now, dt);
    ensureShotDressing(now);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (state.screen === 'title') {
      drawTitleScreen(ctx, now, time);
    } else if (state.screen === 'end') {
      if (!seasonTally) seasonTally = summarizeSeason(state);
      drawSeasonSummary(ctx, state, seasonTally, now, time);
    } else {
      drawGardenScene(ctx, state, now, time);
      drawInterface(ctx, state, now, time);
      drawShotCaption(ctx, state);
      drawToast(ctx, state, now);
      if (state.daySummary) drawDaySummary(ctx, state, now, time);
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

startMoonwellGarden();
