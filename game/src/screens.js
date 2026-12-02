// Moonwell Garden — the screens around the beds: title, dawn report, season tally,
// the small toast ribbon and the captions that name what a screenshot is showing.

import { CROPS, PALETTE, SEASON } from './config.js';
import { drawGardenBackdrop } from './render-garden.js';
import { basketTotalCount } from './inventory.js';
import { fillRoundedRect, strokeRoundedRect } from './draw-utils.js';

export function drawTitleScreen(ctx, now, time) {
  drawGardenBackdrop(ctx, now, time);

  const card = { x: 178, y: 92, w: 924, h: 548 };
  ctx.save();
  ctx.shadowColor = 'rgba(2, 8, 6, 0.6)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  fillRoundedRect(ctx, card.x, card.y, card.w, card.h, 26, 'rgba(20, 34, 29, 0.94)');
  ctx.restore();
  strokeRoundedRect(ctx, card.x, card.y, card.w, card.h, 26, 'rgba(243, 182, 94, 0.55)', 1.6);

  // A moon crest at the top of the card.
  const crestX = 640;
  const crestY = 139;
  const glow = ctx.createRadialGradient(crestX, crestY, 4, crestX, crestY, 52);
  glow.addColorStop(0, 'rgba(223, 230, 255, 0.3)');
  glow.addColorStop(1, 'rgba(223, 230, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(crestX, crestY, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eef1ff';
  ctx.beginPath();
  ctx.arc(crestX, crestY, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(166, 178, 224, 0.5)';
  ctx.beginPath();
  ctx.arc(crestX - 6, crestY - 5, 3, 0, Math.PI * 2);
  ctx.arc(crestX + 6, crestY + 5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(243, 182, 94, 0.85)';
  ctx.font = '700 10px "Trebuchet MS", sans-serif';
  ctx.fillText('A  N I G H T  G A R D E N', 640, 181);

  ctx.fillStyle = '#f6f1e4';
  ctx.font = '700 62px Georgia, "Times New Roman", serif';
  ctx.fillText('MOONWELL GARDEN', 640, 232);

  ctx.fillStyle = 'rgba(232, 224, 204, 0.82)';
  ctx.font = '600 16px "Trebuchet MS", sans-serif';
  ctx.fillText('Plant, water and harvest six beds — and make the Harvest Festival pay.', 640, 279);

  // Feature chips that name the game's depth.
  const chips = [
    { text: 'WATER CARRIES 2 DAYS', tone: '#7ee3d8' },
    { text: 'SOIL FERTILITY PERSISTS', tone: '#9ed06c' },
    { text: 'MOONWATER GROWS A NIGHT', tone: '#ffe6ab' },
  ];
  let chipX = 640 - 352;
  for (const chip of chips) {
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    const chipWidth = ctx.measureText(chip.text).width + 30;
    fillRoundedRect(ctx, chipX, 306, chipWidth, 28, 14, 'rgba(243, 232, 210, 0.08)');
    strokeRoundedRect(ctx, chipX, 306, chipWidth, 28, 14, `${chip.tone}55`, 1);
    ctx.fillStyle = chip.tone;
    ctx.textAlign = 'center';
    ctx.fillText(chip.text, chipX + chipWidth / 2, 321);
    chipX += chipWidth + 12;
  }

  // Controls in a neat two-column block.
  const controls = [
    ['1', 'HAND', 'harvest a ripe bed'],
    ['2', 'WATERING CAN', 'water · soil stays damp 2 days'],
    ['3', 'SEED POUCH', 'plant the selected seed'],
    ['F', 'MOONWELL', 'charge the can with moonwater'],
    ['SPACE / E', 'END DAY', 'crops grow overnight'],
    ['CLICK', 'A BED', 'do the current tool’s work'],
  ];
  controls.forEach((control, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const lineX = 316 + col * 330;
    const lineY = 370 + row * 42;
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    const keyWidth = Math.max(42, ctx.measureText(control[0]).width + 18);
    fillRoundedRect(ctx, lineX, lineY - 14, keyWidth, 26, 7, 'rgba(243, 182, 94, 0.16)');
    strokeRoundedRect(ctx, lineX, lineY - 14, keyWidth, 26, 7, 'rgba(243, 182, 94, 0.4)', 1);
    ctx.fillStyle = '#f3d39a';
    ctx.textAlign = 'center';
    ctx.fillText(control[0], lineX + keyWidth / 2, lineY);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f0e8d6';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.fillText(control[1], lineX + keyWidth + 12, lineY - 5);
    ctx.fillStyle = 'rgba(232, 222, 202, 0.72)';
    ctx.font = '600 10.5px "Trebuchet MS", sans-serif';
    ctx.fillText(control[2], lineX + keyWidth + 12, lineY + 9);
  });

  // The season promise, on the title too.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(238, 230, 210, 0.74)';
  ctx.font = '700 11px "Trebuchet MS", sans-serif';
  ctx.fillText(`TEN DAYS  ·  HARVEST FESTIVAL ON DAY ${SEASON.festivalDay}  ·  FULL MOON ON DAY ${SEASON.fullMoonDay}`, 640, 518);

  const pulse = 0.65 + Math.sin(time * 2.2) * 0.2;
  const button = { x: 490, y: 544, w: 300, h: 52 };
  fillRoundedRect(ctx, button.x, button.y, button.w, button.h, 14, `rgba(243, 182, 94, ${pulse})`);
  ctx.strokeStyle = 'rgba(255, 230, 171, 0.8)';
  ctx.lineWidth = 1.4;
  strokeRoundedRect(ctx, button.x, button.y, button.w, button.h, 14, 'rgba(255, 230, 171, 0.8)', 1.4);
  ctx.fillStyle = '#31200d';
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO START', 640, button.y + 27);
  ctx.fillStyle = 'rgba(49, 32, 13, 0.68)';
  ctx.font = '600 9px "Trebuchet MS", sans-serif';
  ctx.fillText('or click here · sound begins after your first input', 640, button.y + 42);

  ctx.fillStyle = 'rgba(232, 224, 204, 0.42)';
  ctx.font = '600 9px "Trebuchet MS", sans-serif';
  ctx.fillText('MOONWELL GARDEN  ·  original game, all art and sound made in code', 640, 620);
}

export function drawDaySummary(ctx, state, now, time) {
  const summary = state.daySummary;
  if (!summary) return;
  ctx.save();
  ctx.fillStyle = 'rgba(6, 12, 10, 0.62)';
  ctx.fillRect(0, 0, 1280, 720);

  const card = { x: 358, y: 186, w: 564, h: 348 };
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  fillRoundedRect(ctx, card.x, card.y, card.w, card.h, 20, '#f5ecd8');
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = 'transparent';
  strokeRoundedRect(ctx, card.x, card.y, card.w, card.h, 20, 'rgba(150, 126, 94, 0.45)', 1.4);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '700 10px "Trebuchet MS", sans-serif';
  ctx.fillText(`DAY ${summary.fromDay} FADES`, 640, 219);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 32px Georgia, serif';
  ctx.fillText(summary.seasonOver ? 'The season turns' : `Day ${summary.toDay} begins`, 640, 253);

  ctx.textAlign = 'left';
  ctx.font = '600 11px "Trebuchet MS", sans-serif';
  summary.lines.forEach((line, index) => {
    const lineY = 294 + index * 27;
    ctx.fillStyle = '#6f9a5a';
    ctx.beginPath();
    ctx.arc(card.x + 42, lineY - 1, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(line, card.x + 56, lineY);
  });

  const dayCount = Math.max(0, SEASON.days - summary.toDay + 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '600 9px "Trebuchet MS", sans-serif';
  ctx.fillText(
    summary.seasonOver ? 'counting the season’s harvest' : `${dayCount} day${dayCount === 1 ? '' : 's'} left · festival on Day ${SEASON.festivalDay}`,
    640,
    410,
  );

  const button = { x: 470, y: 438, w: 340, h: 46 };
  fillRoundedRect(ctx, button.x, button.y, button.w, button.h, 12, '#3f5f45');
  ctx.fillStyle = '#eef5e4';
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText(summary.seasonOver ? 'PRESS ENTER TO SEE THE TALLY' : 'PRESS ENTER TO KEEP GARDENING', 640, button.y + 23);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '600 9px "Trebuchet MS", sans-serif';
  ctx.fillText(`purse $${state.coins}  ·  basket ${basketTotalCount(state)} crops`, card.x + card.w - 28, card.y + card.h - 22);
  ctx.restore();
}

export function drawSeasonSummary(ctx, state, tally, now, time) {
  drawGardenBackdrop(ctx, now, time * 0.4);
  ctx.save();
  ctx.fillStyle = 'rgba(6, 12, 10, 0.7)';
  ctx.fillRect(0, 0, 1280, 720);

  const card = { x: 250, y: 72, w: 780, h: 576 };
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  fillRoundedRect(ctx, card.x, card.y, card.w, card.h, 24, '#f5ecd8');
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = 'transparent';
  strokeRoundedRect(ctx, card.x, card.y, card.w, card.h, 24, 'rgba(150, 126, 94, 0.5)', 1.4);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '700 10px "Trebuchet MS", sans-serif';
  ctx.fillText('THE SEASON CLOSES', 640, 112);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText(tally.title, 640, 151);

  ctx.fillStyle = PALETTE.goldDeep;
  ctx.font = '700 56px Georgia, serif';
  ctx.fillText(`$${tally.score}`, 640, 218);
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.fillText('SEASON SCORE · TOTAL PAID BY THE MARKET', 640, 252);

  // Crop table.
  const tableX = 330;
  const tableY = 280;
  ctx.textAlign = 'left';
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.fillText('CROP', tableX, tableY);
  ctx.textAlign = 'right';
  ctx.fillText('HARVESTED', tableX + 300, tableY);
  ctx.fillText('EARNED', tableX + 500, tableY);

  Object.entries(CROPS).forEach(([cropId, crop], index) => {
    const rowY = tableY + 30 + index * 37;
    ctx.strokeStyle = 'rgba(150, 126, 94, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, rowY + 14);
    ctx.lineTo(tableX + 500, rowY + 14);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.fillText(crop.name, tableX, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '700 14px "Trebuchet MS", sans-serif';
    ctx.fillText(`×${tally.rows[index].count}`, tableX + 300, rowY);
    ctx.fillStyle = PALETTE.goldDeep;
    ctx.fillText(`$${tally.rows[index].earned}`, tableX + 500, rowY);
  });

  ctx.strokeStyle = 'rgba(150, 126, 94, 0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tableX, 440);
  ctx.lineTo(tableX + 500, 440);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '600 12px "Trebuchet MS", sans-serif';
  ctx.fillText(`${tally.totalCrops} crops harvested · ${tally.leftover} bed${tally.leftover === 1 ? '' : 's'} left growing`, tableX, 464);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText(`purse $${tally.coins}`, tableX + 500, 464);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '600 10px "Trebuchet MS", sans-serif';
  ctx.fillText('The seeds, water and moonwater are gone; only the tally remains.', 640, 500);

  const button = { x: 470, y: 530, w: 340, h: 50 };
  fillRoundedRect(ctx, button.x, button.y, button.w, button.h, 12, '#3f5f45');
  strokeRoundedRect(ctx, button.x, button.y, button.w, button.h, 12, 'rgba(63, 95, 69, 0.5)', 1);
  ctx.fillStyle = '#eef5e4';
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS R TO PLAY AGAIN', 640, button.y + 25);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '600 9px "Trebuchet MS", sans-serif';
  ctx.fillText('MOONWELL GARDEN', card.x + card.w - 28, card.y + card.h - 24);
  ctx.restore();
}

export function drawToast(ctx, state, now) {
  if (!state.toast || now > state.toast.until) return;
  const remaining = state.toast.until - now;
  const alpha = Math.min(1, remaining / 300);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  const width = ctx.measureText(state.toast.text).width + 44;
  const x = 580 - width / 2;
  fillRoundedRect(ctx, x, 104, width, 32, 16, 'rgba(14, 23, 20, 0.94)');
  strokeRoundedRect(ctx, x, 104, width, 32, 16, 'rgba(243, 182, 94, 0.55)', 1.2);
  ctx.fillStyle = state.toast.color || '#ffe6ab';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.toast.text, 580, 120);
  ctx.restore();
}

export function drawShotCaption(ctx, state) {
  if (!state.shotMode || state.shotMode === 'start') return;
  let text = '';
  let color = '#ffe6ab';
  if (state.shotMode === 'water') {
    text = 'WATERING  ·  WET SOIL CARRIES INTO TOMORROW';
    color = '#a9f4ea';
  } else if (state.shotMode === 'harvest') {
    text = 'HARVEST  ·  BASKET AND PURSE RISE AT ONCE';
    color = '#ffd98a';
  } else if (state.shotMode === 'nextday') {
    text = 'THE NEXT DAY  ·  SAME BEDS, ONE NIGHT OF GROWTH';
    color = '#c8e8a6';
  } else {
    return;
  }
  ctx.save();
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  const width = ctx.measureText(text).width + 40;
  fillRoundedRect(ctx, 580 - width / 2, 111, width, 28, 14, 'rgba(14, 23, 20, 0.92)');
  strokeRoundedRect(ctx, 580 - width / 2, 111, width, 28, 14, `${color}88`, 1.2);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 580, 125);
  ctx.restore();
}

export function buildScreenRegions(state) {
  if (state.screen === 'title') {
    return [{ kind: 'start', x: 490, y: 544, w: 300, h: 52 }];
  }
  if (state.screen === 'end') {
    return [{ kind: 'restart', x: 470, y: 530, w: 340, h: 50 }];
  }
  if (state.daySummary) {
    return [{ kind: 'continue', x: 470, y: 438, w: 340, h: 46 }];
  }
  return [];
}
