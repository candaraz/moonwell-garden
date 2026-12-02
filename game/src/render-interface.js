// Moonwell Garden — the tidy interface around the beds: pouch, basket, calendar,
// moonwell, season ledger, tools and the End Day button. Also the regions a click can hit.

import { CROPS, LAYOUT, PALETTE, SEASON, TOOLS } from './config.js';
import { moonwellDrops, moonwaterStatus } from './moonwell.js';
import { seasonCalendar, calendarCaption, seasonPromiseLines } from './season-calendar.js';
import { basketTotalCount } from './inventory.js';
import {
  drawCoin,
  drawDrop,
  fillRoundedRect,
  roundedRectPath,
  strokeRoundedRect,
  drawWrappedText,
} from './draw-utils.js';

export function drawInterface(ctx, state, now, time) {
  drawBrandHeader(ctx, state, time);
  drawSeedPouch(ctx, state);
  drawHarvestBasket(ctx, state);
  drawSeasonCalendar(ctx, state, time);
  drawMoonwell(ctx, state, time);
  drawGardenLedger(ctx, state);
  drawToolbar(ctx, state, time);
}

export function buildInterfaceRegions(state) {
  const regions = [];
  const panel = LAYOUT.seedPanel;
  Object.keys(CROPS).forEach((cropId, index) => {
    const cardX = panel.x + 12;
    const cardY = panel.y + 44 + index * 86;
    regions.push({ kind: 'seed', crop: cropId, x: cardX, y: cardY, w: 226, h: 78 });
    regions.push({ kind: 'buy', crop: cropId, x: cardX + 146, y: cardY + 48, w: 70, h: 24 });
  });

  regions.push({ kind: 'charge', x: LAYOUT.moonwellPanel.x + 126, y: LAYOUT.moonwellPanel.y + 150, w: 180, h: 32 });

  TOOLS.forEach((tool, index) => {
    regions.push({
      kind: 'tool',
      tool: tool.id,
      x: LAYOUT.toolbar.x + 12 + index * 94,
      y: LAYOUT.toolbar.y + 22,
      w: 86,
      h: 66,
    });
  });

  regions.push({ kind: 'end', x: 584, y: 616, w: 94, h: 66 });
  return regions;
}

function drawPanel(ctx, rect, fill = PALETTE.panel, radius = 14) {
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 8, 0.4)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  fillRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, fill);
  ctx.restore();
  strokeRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, radius, 'rgba(74, 57, 38, 0.35)', 1.2);
}

function drawBrandHeader(ctx, state, time) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.moon;
  ctx.font = '700 25px Georgia, "Times New Roman", serif';
  ctx.fillText('MOONWELL', 24, 36);
  const moonWidth = ctx.measureText('MOONWELL').width;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('GARDEN', 24 + moonWidth + 9, 36);
  ctx.fillStyle = 'rgba(224, 216, 240, 0.7)';
  ctx.font = '600 9.5px "Trebuchet MS", sans-serif';
  ctx.letterSpacing = '2.6px';
  ctx.fillText('WATER CARRIES 2 DAYS  ·  SOIL KEEPS ITS STRENGTH  ·  NIGHT GROWS CROPS', 25, 76);
  ctx.letterSpacing = '0px';

  // Purse.
  fillRoundedRect(ctx, 386, 20, 168, 46, 12, 'rgba(14, 21, 19, 0.82)');
  strokeRoundedRect(ctx, 386, 20, 168, 46, 12, 'rgba(243, 182, 94, 0.55)', 1.4);
  drawCoin(ctx, 410, 43, 13);
  ctx.fillStyle = '#ffe6ab';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(`$${state.coins}`, 431, 45);
  ctx.fillStyle = 'rgba(243, 226, 190, 0.78)';
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.fillText('PURSE', 431, 30);

  // Season chip.
  fillRoundedRect(ctx, 566, 20, 178, 46, 12, 'rgba(14, 21, 19, 0.82)');
  strokeRoundedRect(ctx, 566, 20, 178, 46, 12, 'rgba(223, 230, 255, 0.42)', 1.4);
  ctx.fillStyle = 'rgba(226, 234, 255, 0.78)';
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.fillText('SEASON DAY', 584, 31);
  ctx.fillStyle = '#f4f6ff';
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText(`${Math.min(state.day, SEASON.days)} / ${SEASON.days}`, 584, 52);
  drawMoonGlyph(ctx, 720, 43, 13, 1);
  ctx.restore();
}

function drawSeedPouch(ctx, state) {
  const panel = LAYOUT.seedPanel;
  drawPanel(ctx, panel);
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText('SEED POUCH', panel.x + 16, panel.y + 22);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '600 9.5px "Trebuchet MS", sans-serif';
  ctx.fillText('pick a seed · then click an empty bed', panel.x + 16, panel.y + 38);

  Object.entries(CROPS).forEach(([cropId, crop], index) => {
    const cardX = panel.x + 12;
    const cardY = panel.y + 44 + index * 86;
    const selected = state.selectedSeed === cropId;
    const count = state.seeds[cropId] ?? 0;
    fillRoundedRect(ctx, cardX, cardY, 226, 78, 10, selected ? '#fff8e6' : '#efe3cb');
    strokeRoundedRect(ctx, cardX, cardY, 226, 78, 10, selected ? PALETTE.goldDeep : 'rgba(150, 126, 94, 0.35)', selected ? 2.2 : 1);

    if (state.hoverRegion === `seed:${cropId}` || state.hoverRegion === `buy:${cropId}`) {
      fillRoundedRect(ctx, cardX, cardY, 226, 78, 10, 'rgba(255, 246, 219, 0.45)');
    }

    drawCropEmblem(ctx, cropId, cardX + 32, cardY + 30, 18);

    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 16px "Trebuchet MS", sans-serif';
    ctx.fillText(crop.name, cardX + 58, cardY + 20);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '600 9px "Trebuchet MS", sans-serif';
    ctx.fillText(crop.note, cardX + 58, cardY + 36);

    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 15px "Trebuchet MS", sans-serif';
    ctx.fillText(`SEEDS ×${count}`, cardX + 58, cardY + 62);

    const canAfford = state.coins >= crop.seedCost;
    fillRoundedRect(ctx, cardX + 146, cardY + 48, 70, 24, 7, canAfford ? '#3e5d43' : '#c3b49b');
    ctx.fillStyle = canAfford ? '#f2f7e8' : '#f4ead9';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`BUY $${crop.seedCost}`, cardX + 181, cardY + 60);
    ctx.textAlign = 'left';

    if (selected) {
      fillRoundedRect(ctx, cardX + 6, cardY + 6, 7, 66, 3.5, PALETTE.goldDeep);
    }
  });
  ctx.restore();
}

function drawCropEmblem(ctx, cropId, x, y, radius) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(37, 48, 35, 0.1)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 98, 70, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (cropId === 'dewpea') {
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 10);
    ctx.quadraticCurveTo(x + 2, y, x, y - 10);
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    for (let pea = 0; pea < 3; pea += 1) {
      ctx.beginPath();
      ctx.arc(x - 5 + pea * 5, y + 2 + pea * 2, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x + 6, y - 6, 7, 4, -0.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'moonbell') {
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.quadraticCurveTo(x - 5, y, x, y - 8);
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 8);
    ctx.quadraticCurveTo(x, y - 15, x + 8, y - 8);
    ctx.quadraticCurveTo(x + 7, y + 3, x, y + 7);
    ctx.quadraticCurveTo(x - 7, y + 3, x - 8, y - 8);
    ctx.fill();
    ctx.fillStyle = '#f4fbff';
    ctx.beginPath();
    ctx.arc(x, y + 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'sunmelon') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 11, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 78, 38, 0.6)';
    ctx.lineWidth = 1.2;
    for (let stripe = -1; stripe <= 1; stripe += 1) {
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 11 * (0.3 + Math.abs(stripe) * 0.2), 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x - 8, y - 8, 7, 4, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 2;
    for (let frond = -1; frond <= 1; frond += 1) {
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.quadraticCurveTo(x + frond * 8, y - 2, x + frond * 12, y - 12);
      ctx.stroke();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(x, y + 5, 8, 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.glow;
    ctx.beginPath();
    ctx.arc(x, y + 3, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHarvestBasket(ctx, state) {
  const panel = LAYOUT.harvestPanel;
  drawPanel(ctx, panel);
  const total = basketTotalCount(state);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText('HARVEST BASKET', panel.x + 16, panel.y + 20);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.goldDeep;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(`$${state.basketValue}`, panel.x + panel.w - 18, panel.y + 22);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '700 8.5px "Trebuchet MS", sans-serif';
  ctx.fillText('BASKET VALUE', panel.x + panel.w - 18, panel.y + 36);

  Object.entries(CROPS).forEach(([cropId, crop], index) => {
    const itemX = panel.x + 16 + index * 58;
    const itemY = panel.y + 38;
    drawCropEmblem(ctx, cropId, itemX + 22, itemY + 18, 15);
    ctx.textAlign = 'center';
    ctx.fillStyle = (state.harvest[cropId] ?? 0) > 0 ? PALETTE.ink : PALETTE.inkFaint;
    ctx.font = '700 20px "Trebuchet MS", sans-serif';
    ctx.fillText(`×${state.harvest[cropId] ?? 0}`, itemX + 22, itemY + 48);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '700 9.5px "Trebuchet MS", sans-serif';
    ctx.fillText(crop.name, itemX + 22, itemY + 64);
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '600 9.5px "Trebuchet MS", sans-serif';
  ctx.fillText(`${total} crops sold this season`, panel.x + 16, panel.y + 120);
  ctx.restore();
}

function drawSeasonCalendar(ctx, state, time) {
  const panel = LAYOUT.calendarPanel;
  drawPanel(ctx, panel);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText('SEASON CALENDAR', panel.x + 16, panel.y + 21);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText(`DAY ${Math.min(state.day, SEASON.days)} OF ${SEASON.days}`, panel.x + panel.w - 18, panel.y + 21);

  const days = seasonCalendar(state);
  days.forEach((entry, index) => {
    const col = index % 5;
    const row = Math.floor(index / 5);
    const cellX = panel.x + 22 + col * 68;
    const cellY = panel.y + 44 + row * 40;
    const isToday = entry.isToday;
    const fill = isToday ? PALETTE.gold : entry.isFestival ? '#f7e6bb' : entry.isFullMoon ? '#dfe6ff' : '#ece0c9';
    fillRoundedRect(ctx, cellX, cellY, 60, 32, 9, fill);
    strokeRoundedRect(
      ctx,
      cellX,
      cellY,
      60,
      32,
      9,
      isToday ? PALETTE.goldDeep : entry.isFestival ? '#cfa04f' : 'rgba(150, 126, 94, 0.3)',
      isToday ? 2 : 1,
    );
    drawMoonGlyph(ctx, cellX + 12, cellY + 16, 8, entry.phase, entry.isFullMoon);
    ctx.fillStyle = isToday ? '#3a2611' : entry.isPast ? PALETTE.inkFaint : PALETTE.ink;
    ctx.font = '700 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(entry.day), cellX + 28, cellY + 16);

    if (entry.isFestival) {
      ctx.fillStyle = '#a25c19';
      ctx.beginPath();
      ctx.arc(cellX + 51, cellY + 9, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (entry.isFullMoon) {
      ctx.fillStyle = '#6b79b8';
      ctx.beginPath();
      ctx.arc(cellX + 51, cellY + 9, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = state.day >= SEASON.festivalDay ? '#a25c19' : PALETTE.inkSoft;
  ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
  ctx.fillText(calendarCaption(state), panel.x + 18, panel.y + 141);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '600 8.5px "Trebuchet MS", sans-serif';
  ctx.fillText('● festival   ● full moon', panel.x + panel.w - 18, panel.y + 140);
  ctx.restore();
}

function drawMoonGlyph(ctx, x, y, radius, phase = 1, full = false) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = full || phase >= 0.95 ? '#f2f5ff' : '#c8d2f2';
  ctx.fill();
  ctx.strokeStyle = 'rgba(98, 112, 162, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (phase < 0.94) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x + radius * (1.1 - phase), y - radius * 0.12, radius * (0.82 - phase * 0.18), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMoonwell(ctx, state, time) {
  const panel = LAYOUT.moonwellPanel;
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 8, 0.4)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  fillRoundedRect(ctx, panel.x, panel.y, panel.w, panel.h, 16, '#17302d');
  ctx.restore();
  strokeRoundedRect(ctx, panel.x, panel.y, panel.w, panel.h, 16, 'rgba(126, 227, 216, 0.45)', 1.4);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a9f4ea';
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.fillText('THE MOONWELL', panel.x + 16, panel.y + 22);
  ctx.fillStyle = 'rgba(207, 239, 232, 0.65)';
  ctx.font = '600 8.5px "Trebuchet MS", sans-serif';
  ctx.fillText('the garden’s twist · one drop, one whole night', panel.x + 16, panel.y + 37);

  // The well.
  const wellX = panel.x + 66;
  const wellY = panel.y + 128;
  const glow = ctx.createRadialGradient(wellX, wellY - 34, 4, wellX, wellY - 34, 96);
  glow.addColorStop(0, 'rgba(150, 246, 234, 0.55)');
  glow.addColorStop(0.45, 'rgba(126, 227, 216, 0.2)');
  glow.addColorStop(1, 'rgba(126, 227, 216, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(wellX, wellY - 34, 96, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2b3d38';
  ctx.beginPath();
  ctx.ellipse(wellX, wellY + 24, 44, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  fillRoundedRect(ctx, wellX - 36, wellY - 8, 72, 34, 8, '#3a4d46');
  ctx.strokeStyle = '#566b5f';
  ctx.lineWidth = 1.4;
  for (let brick = 0; brick < 3; brick += 1) {
    ctx.beginPath();
    ctx.moveTo(wellX - 34 + brick * 22, wellY - 6);
    ctx.lineTo(wellX - 34 + brick * 22, wellY + 24);
    ctx.stroke();
  }
  for (let row = 0; row < 2; row += 1) {
    ctx.beginPath();
    ctx.moveTo(wellX - 34, wellY + 4 + row * 12);
    ctx.lineTo(wellX + 34, wellY + 4 + row * 12);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(wellX, wellY - 8, 38, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#22322e';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(wellX, wellY - 8, 31, 9, 0, 0, Math.PI * 2);
  const water = ctx.createLinearGradient(wellX, wellY - 16, wellX, wellY);
  water.addColorStop(0, '#b9fff4');
  water.addColorStop(1, '#3b9c95');
  ctx.fillStyle = water;
  ctx.fill();
  ctx.strokeStyle = 'rgba(126, 227, 216, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(wellX + Math.sin(time * 1.5) * 4, wellY - 8, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // A glowing rim around the well mouth.
  ctx.save();
  ctx.shadowColor = 'rgba(169, 244, 234, 0.9)';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = `rgba(196, 255, 248, ${0.7 + Math.sin(time * 2.2) * 0.2})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(wellX, wellY - 8, 31, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Drops.
  const drops = moonwellDrops(state);
  const status = moonwaterStatus(state);
  drops.forEach((filled, index) => {
    const dropX = panel.x + 132 + index * 20;
    const dropY = panel.y + 58;
    drawDrop(ctx, dropX, dropY, 5, filled ? '#a9f4ea' : 'rgba(126, 227, 216, 0.22)');
    if (!filled) {
      ctx.strokeStyle = 'rgba(169, 244, 234, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(dropX, dropY, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  ctx.textAlign = 'left';
  ctx.fillStyle = status.tone === 'charged' ? '#ffe6ab' : '#a9f4ea';
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.fillText(status.label, panel.x + 132, panel.y + 82);

  ctx.fillStyle = 'rgba(220, 242, 235, 0.8)';
  ctx.font = '600 10px "Trebuchet MS", sans-serif';
  drawWrappedText(ctx, 'Water a crop with moonwater and it grows one whole night instantly, glowing soil and all.', panel.x + 132, panel.y + 98, 226, 14);

  const canCharge = state.moonwater > 0 && !state.canCharged;
  fillRoundedRect(ctx, panel.x + 126, panel.y + 150, 180, 32, 9, canCharge ? '#2f8f8d' : 'rgba(47, 143, 141, 0.3)');
  strokeRoundedRect(ctx, panel.x + 126, panel.y + 150, 180, 32, 9, 'rgba(169, 244, 234, 0.5)', 1);
  ctx.fillStyle = canCharge ? '#eafffb' : 'rgba(234, 255, 251, 0.55)';
  ctx.font = '700 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.canCharged ? 'CAN IS CHARGED' : state.moonwater > 0 ? 'CHARGE CAN  ·  F' : 'WELL EMPTY THIS SEASON', panel.x + 216, panel.y + 166);
  ctx.restore();
}

function drawGardenLedger(ctx, state) {
  const panel = LAYOUT.notesPanel;
  drawPanel(ctx, panel);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillText('SEASON PROMISE', panel.x + 16, panel.y + 22);
  ctx.fillStyle = PALETTE.inkFaint;
  ctx.font = '600 8.5px "Trebuchet MS", sans-serif';
  ctx.fillText('what the calendar is really worth', panel.x + 16, panel.y + 37);

  const tones = { gold: '#c9892f', ember: '#cf6b3b', moon: '#6878b4' };
  seasonPromiseLines(state).forEach((line, index) => {
    const rowY = panel.y + 52 + index * 44;
    ctx.fillStyle = tones[line.tone];
    ctx.beginPath();
    ctx.arc(panel.x + 22, rowY + 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.fillText(line.title, panel.x + 34, rowY + 4);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '600 9px "Trebuchet MS", sans-serif';
    ctx.fillText(line.body, panel.x + 34, rowY + 18);
  });

  const dividerY = panel.y + 196;
  ctx.strokeStyle = 'rgba(150, 126, 94, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panel.x + 16, dividerY);
  ctx.lineTo(panel.x + panel.w - 16, dividerY);
  ctx.stroke();

  const stats = [
    { label: 'HARVESTED', value: String(state.totalHarvested) },
    { label: 'EARNED', value: `$${state.totalEarned}` },
    { label: 'PURSE', value: `$${state.coins}` },
  ];
  stats.forEach((stat, index) => {
    const statX = panel.x + 22 + index * 118;
    ctx.fillStyle = PALETTE.inkFaint;
    ctx.font = '700 8px "Trebuchet MS", sans-serif';
    ctx.fillText(stat.label, statX, panel.y + 218);
    ctx.fillStyle = index === 1 ? PALETTE.goldDeep : PALETTE.ink;
    ctx.font = '700 24px Georgia, serif';
    ctx.fillText(stat.value, statX, panel.y + 242);
  });

  fillRoundedRect(ctx, panel.x + 16, panel.y + 266, panel.w - 32, 24, 8, 'rgba(63, 95, 69, 0.1)');
  ctx.fillStyle = '#4b6b4f';
  ctx.font = '600 8.5px "Trebuchet MS", sans-serif';
  ctx.fillText('Damp soil grows crops for 2 nights · fertility falls with every harvest', panel.x + 26, panel.y + 278);
  ctx.restore();
}

function drawToolbar(ctx, state, time) {
  const bar = LAYOUT.toolbar;
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 8, 0.4)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  fillRoundedRect(ctx, bar.x, bar.y, bar.w, bar.h, 16, 'rgba(24, 32, 27, 0.92)');
  ctx.restore();
  strokeRoundedRect(ctx, bar.x, bar.y, bar.w, bar.h, 16, 'rgba(240, 226, 198, 0.18)', 1.2);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(232, 220, 196, 0.62)';
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.fillText('TOOLS', bar.x + 14, bar.y + 12);
  const activeTool = TOOLS.find((tool) => tool.id === state.tool) ?? TOOLS[0];
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(232, 220, 196, 0.5)';
  ctx.font = '600 9px "Trebuchet MS", sans-serif';
  ctx.letterSpacing = '0.6px';
  ctx.fillText(`${activeTool.name.toUpperCase()} · ${activeTool.hint.toUpperCase()}`, bar.x + bar.w - 14, bar.y + 12);
  ctx.letterSpacing = '0px';
  ctx.textAlign = 'left';

  TOOLS.forEach((tool, index) => {
    const slotX = bar.x + 12 + index * 94;
    const slotY = bar.y + 22;
    const active = state.tool === tool.id;
    fillRoundedRect(ctx, slotX, slotY, 86, 66, 10, active ? '#f3e8d2' : 'rgba(240, 226, 198, 0.09)');
    strokeRoundedRect(ctx, slotX, slotY, 86, 66, 10, active ? PALETTE.gold : 'rgba(240, 226, 198, 0.2)', active ? 2 : 1);

    ctx.font = '700 8.5px "Trebuchet MS", sans-serif';
    const keyWidth = Math.max(16, ctx.measureText(tool.key).width + 8);
    fillRoundedRect(ctx, slotX + 6, slotY + 4, keyWidth, 16, 4, active ? 'rgba(243, 182, 94, 0.28)' : 'rgba(232, 220, 196, 0.12)');
    ctx.fillStyle = active ? PALETTE.ink : 'rgba(232, 220, 196, 0.82)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tool.key, slotX + 6 + keyWidth / 2, slotY + 12);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawToolGlyph(ctx, tool.id, slotX + 24, slotY + 36, active, time);
    ctx.fillStyle = active ? PALETTE.ink : 'rgba(232, 220, 196, 0.82)';
    ctx.font = '700 9.5px "Trebuchet MS", sans-serif';
    ctx.fillText(tool.short.toUpperCase(), slotX + 42, slotY + 37);
  });

  const end = { x: 584, y: 616, w: 94, h: 66 };
  const hover = state.hoverRegion === 'end';
  const endGradient = ctx.createLinearGradient(end.x, end.y, end.x, end.y + end.h);
  endGradient.addColorStop(0, hover ? '#ffd28b' : '#f3b65e');
  endGradient.addColorStop(1, hover ? '#e4a24a' : '#cf8b3e');
  fillRoundedRect(ctx, end.x, end.y, end.w, end.h, 10, endGradient);
  ctx.strokeStyle = 'rgba(90, 55, 20, 0.4)';
  ctx.lineWidth = 1.2;
  roundedRectPath(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.stroke();
  ctx.fillStyle = '#3a2611';
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('END DAY', end.x + end.w / 2, end.y + 27);
  ctx.font = '600 8px "Trebuchet MS", sans-serif';
  ctx.fillText('SPACE / E', end.x + end.w / 2, end.y + 43);
  ctx.font = '600 8px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(58, 38, 17, 0.7)';
  ctx.fillText('grow overnight', end.x + end.w / 2, end.y + 54);
  ctx.restore();
}

function drawToolGlyph(ctx, toolId, x, y, active, time) {
  ctx.save();
  ctx.translate(x, y);
  if (toolId === 'can') {
    // Mini watering can silhouette: side profile with long spout and flared rose.
    const bodyFill = active ? '#63cdc6' : '#5d7f78';
    const metal = active ? '#2f8f8d' : '#8fb7ad';
    const brass = active ? '#c9873b' : '#8a9c92';
    ctx.lineCap = 'round';
    // Handle arch rising above the body.
    ctx.strokeStyle = metal;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(5, -4);
    ctx.quadraticCurveTo(14, -18, 22, -4);
    ctx.stroke();
    // Body.
    fillRoundedRect(ctx, -2, -8, 18, 16, 5, bodyFill);
    ctx.strokeStyle = metal;
    ctx.lineWidth = 1.2;
    roundedRectPath(ctx, -2, -8, 18, 16, 5);
    ctx.stroke();
    // Brass band.
    ctx.fillStyle = brass;
    ctx.fillRect(-2, -1, 18, 2);
    // Long spout angling down-left.
    ctx.strokeStyle = metal;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-2, 2);
    ctx.lineTo(-12, 9);
    ctx.stroke();
    // Flared rose head, clearly wider than the spout tube.
    fillRoundedRect(ctx, -20, 6, 11, 7, 2, brass);
    ctx.fillStyle = active ? '#8a5a26' : '#5a6b62';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(-17 + i * 3.2, 9.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (toolId === 'seed') {
    fillRoundedRect(ctx, -10, -6, 22, 17, 6, active ? '#c9873b' : '#8f7a5b');
    ctx.fillStyle = active ? '#ffe6ab' : '#c0ab8a';
    ctx.beginPath();
    ctx.arc(1, 2, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = active ? '#8a5a26' : '#9d8a6c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.quadraticCurveTo(-14, -14, -4, -13);
    ctx.stroke();
    ctx.fillStyle = active ? '#6fae5a' : '#8aa37a';
    ctx.beginPath();
    ctx.ellipse(8, -8, 6, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = active ? '#d9a06a' : '#a08b72';
    fillRoundedRect(ctx, -9, -4, 18, 16, 7, active ? '#d9a06a' : '#a08b72');
    ctx.fillStyle = active ? '#c08a54' : '#8e7a62';
    for (let finger = 0; finger < 3; finger += 1) {
      fillRoundedRect(ctx, -8 + finger * 6, -10, 5, 10, 2.5, active ? '#d9a06a' : '#a08b72');
    }
    ctx.fillStyle = active ? '#9ed06c' : '#7f9668';
    ctx.beginPath();
    ctx.arc(6, 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
