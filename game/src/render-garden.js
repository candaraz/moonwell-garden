// Moonwell Garden — the garden itself: night backdrop, six raised beds, four crops at four stages,
// and the watering can held in the foreground. All art is drawn with canvas paths.

import { CROPS, PALETTE } from './config.js';
import { bedStage, dampLabel } from './garden-beds.js';
import { harvestValueForBed } from './inventory.js';
import { clamp, drawCoin, drawDrop, easeOutCubic, fillRoundedRect, roundedRectPath, seededRandom, strokeRoundedRect } from './draw-utils.js';

// The last crop seen in each bed, so the harvest moment can show what was just picked.
const lastCropByBed = new Map();

const STAGE_TONES = [
  { bg: 'rgba(38, 84, 44, 0.94)', edge: '#8fe08a', text: '#e6ffd9' },
  { bg: 'rgba(46, 99, 52, 0.94)', edge: '#a6ea8c', text: '#eeffe0' },
  { bg: 'rgba(126, 81, 24, 0.94)', edge: '#ffc46a', text: '#fff2cf' },
  { bg: 'rgba(176, 109, 26, 0.96)', edge: '#ffe2a0', text: '#fffaf0' },
];

export function drawGardenScene(ctx, state, now, time) {
  drawGardenBackdrop(ctx, now, time);
  drawBedRow(ctx, state, now, time);
  drawHarvestMoment(ctx, state, now, time);
  drawGardenParticles(ctx, state, now, time);
  drawWateringCan(ctx, state, now, time);
}

export function drawGardenBackdrop(ctx, now, time) {
  const { width, height } = ctx.canvas;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0d0a20');
  sky.addColorStop(0.3, '#1d1533');
  sky.addColorStop(0.55, '#2b2440');
  sky.addColorStop(0.78, '#182820');
  sky.addColorStop(1, '#0d1814');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Stars: a fixed field so screenshots stay steady between frames.
  const random = seededRandom(90210);
  for (let index = 0; index < 140; index += 1) {
    const starX = random() * width;
    const starY = random() * 215;
    const radius = random() * 1.6 + 0.4;
    const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(time * 0.8 + index));
    ctx.fillStyle = `rgba(230, 236, 255, ${0.1 + twinkle * 0.55})`;
    ctx.beginPath();
    ctx.arc(starX, starY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // A handful of bright star sparkles, so the sky reads even when shrunk.
  const sparkleRandom = seededRandom(5150);
  for (let index = 0; index < 9; index += 1) {
    const starX = 60 + sparkleRandom() * 1160;
    const starY = 24 + sparkleRandom() * 150;
    const pulse = 0.55 + Math.sin(time * 1.6 + index * 1.3) * 0.45;
    drawStar(ctx, starX, starY, 3.4 + pulse * 2.2, 'rgba(236, 242, 255, 0.9)', 0.35 + pulse * 0.5);
  }

  // A small moon in the gap between the header and the beds.
  const moonX = 640;
  const moonY = 116;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 100);
  moonGlow.addColorStop(0, 'rgba(224, 232, 255, 0.5)');
  moonGlow.addColorStop(0.45, 'rgba(196, 208, 255, 0.16)');
  moonGlow.addColorStop(1, 'rgba(190, 201, 255, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 132, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(moonX, moonY, 29, 0, Math.PI * 2);
  ctx.fillStyle = '#eaefff';
  ctx.fill();
  ctx.fillStyle = 'rgba(176, 188, 233, 0.32)';
  ctx.beginPath();
  ctx.arc(moonX - 9, moonY - 6, 5, 0, Math.PI * 2);
  ctx.arc(moonX + 7, moonY + 8, 3.5, 0, Math.PI * 2);
  ctx.arc(moonX + 11, moonY - 9, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Distant hills and a near treeline.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(180, 96, 370, 142);
  ctx.quadraticCurveTo(560, 176, 730, 128);
  ctx.quadraticCurveTo(980, 70, 1280, 146);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(32, 45, 42, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, 170);
  ctx.quadraticCurveTo(240, 132, 470, 168);
  ctx.quadraticCurveTo(760, 208, 1040, 152);
  ctx.quadraticCurveTo(1180, 128, 1280, 160);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();

  // The garden floor.
  const ground = ctx.createLinearGradient(0, 150, 0, 720);
  ground.addColorStop(0, '#22382b');
  ground.addColorStop(0.6, '#182a21');
  ground.addColorStop(1, '#0d1915');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 150, width, height - 150);

  // Grass tufts, kept away from the bed grid and panels.
  const grassRandom = seededRandom(4242);
  for (let index = 0; index < 110; index += 1) {
    const x = grassRandom() * width;
    const y = 160 + grassRandom() * 540;
    const inGarden = x > 275 && x < 872 && y > 140 && y < 580;
    const inPanel = (x < 280 && y > 140) || (x > 872 && y > 8);
    if (inGarden || inPanel) continue;
    const sway = Math.sin(time * 1.1 + index) * 2;
    ctx.strokeStyle = index % 3 ? 'rgba(79, 115, 76, 0.55)' : 'rgba(110, 143, 88, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway, y - 8, x + sway + 2, y - 14);
    ctx.stroke();
  }

  // A low stone kerb behind the beds.
  ctx.fillStyle = 'rgba(58, 48, 42, 0.55)';
  ctx.fillRect(274, 570, 604, 12);
  ctx.fillStyle = 'rgba(96, 78, 62, 0.35)';
  for (let x = 280; x < 870; x += 38) {
    ctx.fillRect(x, 570, 30, 4);
  }

  // Two lanterns frame the beds.
  drawLantern(ctx, 268, 286, time);
  drawLantern(ctx, 874, 286, time + 1.7);

  // Fireflies drifting through the night garden.
  const flyRandom = seededRandom(778);
  for (let index = 0; index < 9; index += 1) {
    const baseX = 286 + flyRandom() * 594;
    const baseY = 250 + flyRandom() * 300;
    const x = baseX + Math.sin(time * 0.6 + index * 2.1) * 24;
    const y = baseY + Math.cos(time * 0.47 + index * 1.7) * 16;
    const pulse = 0.4 + Math.abs(Math.sin(time * 1.1 + index)) * 0.6;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 16);
    glow.addColorStop(0, `rgba(220, 255, 168, ${0.36 * pulse})`);
    glow.addColorStop(1, 'rgba(220, 255, 168, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(240, 255, 198, ${0.55 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // A gentle vignette: the beds stay the hero, the corners fall away.
  const vignette = ctx.createRadialGradient(width / 2, height * 0.48, height * 0.34, width / 2, height * 0.48, height * 1.02);
  vignette.addColorStop(0, 'rgba(4, 7, 16, 0)');
  vignette.addColorStop(0.72, 'rgba(4, 7, 16, 0.16)');
  vignette.addColorStop(1, 'rgba(3, 5, 12, 0.58)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function drawLantern(ctx, x, y, time) {
  const flicker = 0.82 + Math.sin(time * 3.7) * 0.1;
  const glow = ctx.createRadialGradient(x, y + 16, 4, x, y + 16, 92);
  glow.addColorStop(0, `rgba(255, 198, 112, ${0.42 * flicker})`);
  glow.addColorStop(1, 'rgba(255, 198, 112, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y + 16, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4d3b32';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y + 44);
  ctx.lineTo(x, y + 138);
  ctx.stroke();
  ctx.fillStyle = '#3d302a';
  ctx.fillRect(x - 20, y + 134, 40, 6);

  fillRoundedRect(ctx, x - 13, y - 8, 26, 34, 7, '#5c4636');
  fillRoundedRect(ctx, x - 9, y - 4, 18, 26, 5, `rgba(255, 206, 125, ${0.75 + flicker * 0.2})`);
  ctx.strokeStyle = '#7a5a3f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 4);
  ctx.lineTo(x + 13, y + 4);
  ctx.moveTo(x - 13, y + 14);
  ctx.lineTo(x + 13, y + 14);
  ctx.stroke();
  ctx.fillStyle = '#6a4f3b';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 8);
  ctx.lineTo(x + 16, y - 8);
  ctx.lineTo(x, y - 20);
  ctx.closePath();
  ctx.fill();
}

function drawBedRow(ctx, state, now, time) {
  for (const bed of state.beds) {
    drawBed(ctx, bed, state, now, time);
  }
}

function drawBed(ctx, bed, state, now, time) {
  const { x, y, w, h } = bed;
  const wet = bed.moisture > 0;
  const info = bedStage(state, bed);
  const hovered = state.hoverBed === bed.id;
  const ready = info.ready;
  const pouring = state.pourBed === bed.id && now < state.pourUntil;

  ctx.save();

  // Shadow beneath the raised bed.
  ctx.fillStyle = 'rgba(4, 10, 8, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 9, w * 0.52, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden frame.
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, '#845d40');
  frame.addColorStop(0.45, '#664832');
  frame.addColorStop(1, '#4c3527');
  fillRoundedRect(ctx, x, y, w, h, 16, frame);
  ctx.strokeStyle = hovered ? 'rgba(255, 225, 160, 0.95)' : 'rgba(28, 18, 13, 0.7)';
  ctx.lineWidth = hovered ? 2.6 : 2;
  ctx.beginPath();
  drawRoundedPath(ctx, x, y, w, h, 16);
  ctx.stroke();

  // Plank seams and nails.
  ctx.strokeStyle = 'rgba(30, 19, 14, 0.5)';
  ctx.lineWidth = 1.5;
  for (let seam = 1; seam < 4; seam += 1) {
    const seamX = x + (w / 4) * seam;
    ctx.beginPath();
    ctx.moveTo(seamX, y + 8);
    ctx.lineTo(seamX, y + h - 8);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(212, 178, 126, 0.34)';
  for (const [nailX, nailY] of [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]]) {
    ctx.beginPath();
    ctx.arc(nailX, nailY, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Inner rim highlight so the frame reads as a box at small size.
  ctx.strokeStyle = 'rgba(255, 224, 176, 0.18)';
  ctx.lineWidth = 1.4;
  drawRoundedPath(ctx, x + 4, y + 4, w - 8, h - 8, 13);
  ctx.stroke();

  drawSoil(ctx, bed, wet, pouring, time);

  if (bed.moonlit) {
    ctx.save();
    roundedRectPath(ctx, x + 10, y + 10, w - 20, h - 20, 10);
    ctx.clip();
    const glow = ctx.createRadialGradient(x + w / 2, y + h * 0.7, 10, x + w / 2, y + h * 0.7, 124);
    glow.addColorStop(0, 'rgba(126, 227, 216, 0.36)');
    glow.addColorStop(0.6, 'rgba(126, 227, 216, 0.1)');
    glow.addColorStop(1, 'rgba(126, 227, 216, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
    ctx.restore();
    ctx.strokeStyle = 'rgba(126, 227, 216, 0.8)';
    ctx.lineWidth = 2.4;
    drawRoundedPath(ctx, x + 9, y + 9, w - 18, h - 18, 10);
    ctx.stroke();
  }

  // The crop.
  if (bed.crop) {
    lastCropByBed.set(bed.id, bed.crop);
    if (ready) {
      const pulse = 0.52 + Math.sin(time * 2.4) * 0.22;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 217, 138, ${pulse})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.66, 70, 52, 0, 0, Math.PI * 2);
      ctx.stroke();
      const bedGlow = ctx.createRadialGradient(x + w / 2, y + h * 0.6, 20, x + w / 2, y + h * 0.6, 118);
      bedGlow.addColorStop(0, 'rgba(255, 217, 138, 0.14)');
      bedGlow.addColorStop(1, 'rgba(255, 217, 138, 0)');
      ctx.fillStyle = bedGlow;
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.restore();
    }
    drawCrop(ctx, bed, info.stage, now, time);
  } else {
    // Empty-bed furrows.
    ctx.strokeStyle = 'rgba(214, 188, 142, 0.14)';
    ctx.lineWidth = 1.4;
    for (let line = 0; line < 3; line += 1) {
      const ly = y + h * 0.55 + line * 15;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 36, ly);
      ctx.lineTo(x + w / 2 + 36, ly + 8);
      ctx.stroke();
    }
  }

  // Top label ribbon: crop name only, so the stage stays readable on the right.
  ctx.textBaseline = 'middle';
  const harvested = state.harvestFlashBed === bed.id && now < state.harvestFlashUntil;
  const label = bed.crop ? info.crop.name.toUpperCase() : harvested ? 'HARVESTED' : 'EMPTY BED';
  ctx.font = '700 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  const labelWidth = ctx.measureText(label).width + 18;
  fillRoundedRect(ctx, x + 12, y + 15, labelWidth, 23, 11.5, 'rgba(18, 13, 10, 0.86)');
  ctx.fillStyle = ready || harvested ? '#ffd98a' : bed.crop ? '#f0e7d5' : '#b8a58d';
  ctx.fillText(label, x + 21, y + 27);

  // The stage chip, biggest voice on the bed.
  if (bed.crop) {
    const tone = STAGE_TONES[info.stage];
    const stageText = info.label.toUpperCase();
    ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
    const stageWidth = ctx.measureText(stageText).width + 20;
    const chipX = x + w - 12 - stageWidth;
    ctx.save();
    if (ready) {
      ctx.shadowColor = 'rgba(255, 214, 138, 0.75)';
      ctx.shadowBlur = 12;
    }
    fillRoundedRect(ctx, chipX, y + 15, stageWidth, 23, 11.5, tone.bg);
    ctx.restore();
    strokeRoundedRect(ctx, chipX, y + 15, stageWidth, 23, 11.5, tone.edge, 1.3);
    ctx.fillStyle = tone.text;
    ctx.textAlign = 'right';
    ctx.fillText(stageText, x + w - 22, y + 27);

    if (!ready) {
      const left = info.crop.nights - bed.growth;
      ctx.fillStyle = 'rgba(244, 232, 208, 0.78)';
      ctx.font = '700 9.5px "Trebuchet MS", sans-serif';
      ctx.fillText(`${left} night${left === 1 ? '' : 's'} left`, x + w - 22, y + 54);
    }
  }

  if (bed.moonlit) {
    fillRoundedRect(ctx, x + 12, y + 43, 76, 18, 9, 'rgba(34, 122, 118, 0.92)');
    ctx.fillStyle = '#dcfffa';
    ctx.font = '700 8.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MOONLIT +10%', x + 50, y + 52.5);
    ctx.textAlign = 'left';
  }

  // Bottom info line: dampness, soil, payoff.
  ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  drawDrop(ctx, x + 14, y + h - 22, 3.2, wet ? '#8fe3d9' : '#8b725b');
  ctx.fillStyle = wet ? '#9cf0e5' : '#cfb190';
  ctx.fillText(dampLabel(bed), x + 22, y + h - 22);

  ctx.fillStyle = 'rgba(240, 226, 200, 0.82)';
  ctx.textAlign = 'center';
  ctx.fillText(`soil ${Math.round(bed.fertility)}%`, x + w / 2 + 12, y + h - 22);

  if (bed.crop) {
    const preview = harvestValueForBed(state, bed);
    ctx.textAlign = 'right';
    ctx.fillStyle = ready ? '#ffd98a' : 'rgba(240, 226, 200, 0.68)';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.fillText(ready ? `$${preview.value}` : `$${preview.value}?`, x + w - 18, y + h - 22);
  }

  // Overnight growth marker.
  if (state.lastGrown?.some((item) => item.index === bed.id)) {
    const bob = Math.sin(time * 3 + bed.id) * 2;
    // Bottom-row beds sit under the top row; lift this pill up into the open
    // soil area so it cannot overlap the bed footer above it (Moonbell).
    const pillLift = bed.id === 4 ? 92 : 62;
    ctx.save();
    ctx.shadowColor = 'rgba(243, 182, 94, 0.7)';
    ctx.shadowBlur = 10;
    fillRoundedRect(ctx, x + w / 2 - 48, y - pillLift + bob, 96, 21, 10.5, '#f3b65e');
    ctx.restore();
    ctx.fillStyle = '#33200d';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GREW OVERNIGHT', x + w / 2, y - pillLift + 11 + bob);
  }

  // Harvest flash: a warm double ring on the emptied bed.
  if (state.harvestFlashBed === bed.id && now < state.harvestFlashUntil) {
    const age = 1 - clamp((state.harvestFlashUntil - now) / 1400, 0, 1);
    const pulse = 0.6 + Math.sin(time * 5) * 0.25;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 217, 138, ${0.9 - age * 0.6})`;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.64, 48 + age * 46 + pulse * 6, 30 + age * 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 240, 200, ${(0.55 - age * 0.4) * pulse})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.64, 66 + age * 40, 42 + age * 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawSoil(ctx, bed, wet, pouring, time) {
  const soilX = bed.x + 10;
  const soilY = bed.y + 10;
  const soilW = bed.w - 20;
  const soilH = bed.h - 20;

  const soil = ctx.createLinearGradient(soilX, soilY, soilX, soilY + soilH);
  if (wet) {
    soil.addColorStop(0, '#3a2720');
    soil.addColorStop(0.55, '#291b17');
    soil.addColorStop(1, '#1f1411');
  } else {
    soil.addColorStop(0, '#7d5f43');
    soil.addColorStop(0.6, '#644b32');
    soil.addColorStop(1, '#4c3825');
  }
  fillRoundedRect(ctx, soilX, soilY, soilW, soilH, 10, soil);

  ctx.save();
  roundedRectPath(ctx, soilX, soilY, soilW, soilH, 10);
  ctx.clip();

  // Furrows: five tilled rows that give the bed structure at a glance.
  for (let row = 0; row < 5; row += 1) {
    const rowY = soilY + 24 + row * ((soilH - 48) / 4);
    ctx.strokeStyle = wet ? 'rgba(10, 6, 5, 0.5)' : 'rgba(46, 30, 18, 0.42)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(soilX + 4, rowY);
    ctx.quadraticCurveTo(soilX + soilW / 2, rowY + 8, soilX + soilW - 4, rowY);
    ctx.stroke();
    ctx.strokeStyle = wet ? 'rgba(112, 196, 184, 0.14)' : 'rgba(238, 206, 158, 0.26)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(soilX + 4, rowY + 4);
    ctx.quadraticCurveTo(soilX + soilW / 2, rowY + 12, soilX + soilW - 4, rowY + 4);
    ctx.stroke();
  }

  // Grain: dark crumbs and pale minerals.
  const grainRandom = seededRandom(1717 + bed.id * 31);
  for (let index = 0; index < 42; index += 1) {
    const gx = soilX + 8 + grainRandom() * (soilW - 16);
    const gy = soilY + 14 + grainRandom() * (soilH - 26);
    const size = 1 + grainRandom() * 2.4;
    ctx.fillStyle = index % 4 === 0
      ? (wet ? 'rgba(150, 214, 200, 0.16)' : 'rgba(232, 202, 154, 0.3)')
      : 'rgba(20, 12, 10, 0.34)';
    ctx.beginPath();
    ctx.arc(gx, gy, size, 0, Math.PI * 2);
    ctx.fill();
  }

  if (wet) {
    // Damp soil sits darker, with a sheen and tiny sparkle droplets.
    const damp = ctx.createLinearGradient(soilX, soilY, soilX, soilY + soilH);
    damp.addColorStop(0, 'rgba(10, 30, 27, 0.22)');
    damp.addColorStop(1, 'rgba(8, 20, 20, 0.4)');
    ctx.fillStyle = damp;
    ctx.fillRect(soilX, soilY, soilW, soilH);

    const sheen = ctx.createRadialGradient(soilX + soilW * 0.5, soilY + soilH * 0.5, 6, soilX + soilW * 0.5, soilY + soilH * 0.5, 110);
    sheen.addColorStop(0, 'rgba(150, 240, 228, 0.28)');
    sheen.addColorStop(0.7, 'rgba(126, 227, 216, 0.1)');
    sheen.addColorStop(1, 'rgba(126, 227, 216, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(soilX, soilY, soilW, soilH);

    const dropRandom = seededRandom(909 + bed.id * 17);
    for (let index = 0; index < 8; index += 1) {
      const dx = soilX + 12 + dropRandom() * (soilW - 24);
      const dy = soilY + 18 + dropRandom() * (soilH - 36);
      const size = 1.5 + dropRandom() * 2.4;
      ctx.fillStyle = 'rgba(190, 250, 242, 0.16)';
      ctx.beginPath();
      ctx.arc(dx, dy, size * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(212, 255, 250, 0.82)';
      ctx.beginPath();
      ctx.arc(dx, dy, size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(dx - size * 0.3, dy - size * 0.35, size * 0.36, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(126, 227, 216, 0.26)';
    ctx.lineWidth = 1.4;
    for (let ripple = 0; ripple < 2; ripple += 1) {
      const rippleY = soilY + soilH * 0.7 + ripple * 12;
      ctx.beginPath();
      ctx.ellipse(soilX + soilW / 2, rippleY, 46 + ripple * 16, 6 + ripple * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Dry soil stays paler and dustier.
    const dust = ctx.createLinearGradient(soilX, soilY, soilX, soilY + soilH);
    dust.addColorStop(0, 'rgba(255, 232, 192, 0.14)');
    dust.addColorStop(0.6, 'rgba(255, 232, 192, 0.03)');
    dust.addColorStop(1, 'rgba(58, 40, 26, 0.2)');
    ctx.fillStyle = dust;
    ctx.fillRect(soilX, soilY, soilW, soilH);
  }

  // The bed being watered visibly darkens while the water lands.
  if (pouring) {
    const soak = ctx.createLinearGradient(soilX, soilY, soilX, soilY + soilH);
    soak.addColorStop(0, 'rgba(8, 38, 36, 0.42)');
    soak.addColorStop(0.6, 'rgba(8, 30, 30, 0.34)');
    soak.addColorStop(1, 'rgba(6, 20, 22, 0.3)');
    ctx.fillStyle = soak;
    ctx.fillRect(soilX, soilY, soilW, soilH);
    const pourSheen = ctx.createRadialGradient(
      soilX + soilW / 2,
      soilY + soilH * 0.5,
      8,
      soilX + soilW / 2,
      soilY + soilH * 0.5,
      120,
    );
    pourSheen.addColorStop(0, `rgba(170, 250, 240, ${0.34 + Math.sin(time * 6) * 0.08})`);
    pourSheen.addColorStop(1, 'rgba(170, 250, 240, 0)');
    ctx.fillStyle = pourSheen;
    ctx.fillRect(soilX, soilY, soilW, soilH);
  }

  ctx.restore();
}

function drawRoundedPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function withPlant(ctx, bed, time, draw) {
  const sway = Math.sin(time * 1.25 + bed.id * 1.7) * 0.03;
  ctx.save();
  ctx.translate(bed.x + bed.w / 2, bed.y + bed.h * 0.78);
  ctx.rotate(sway);
  draw();
  ctx.restore();
}

function drawCrop(ctx, bed, stage, now, time) {
  const crop = CROPS[bed.crop];
  withPlant(ctx, bed, time, () => {
    if (bed.crop === 'dewpea') drawDewpea(ctx, stage, crop, time);
    else if (bed.crop === 'moonbell') drawMoonbell(ctx, stage, crop, time);
    else if (bed.crop === 'sunmelon') drawSunmelon(ctx, stage, crop, time);
    else drawEmberroot(ctx, stage, crop, time);
  });
}

function hexToRgba(hex, alpha) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawStar(ctx, x, y, radius, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let point = 0; point < 8; point += 1) {
    const r = point % 2 === 0 ? radius : radius * 0.3;
    const angle = (point / 8) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (point === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHalo(ctx, x, y, radius, color, pulse = 1) {
  const glow = ctx.createRadialGradient(x, y, radius * 0.08, x, y, radius);
  glow.addColorStop(0, hexToRgba(color, 0.5 * pulse));
  glow.addColorStop(0.42, hexToRgba(color, 0.24 * pulse));
  glow.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = hexToRgba(color, 0.55 * pulse);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 0.6, radius * 0.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = hexToRgba(color, 0.26 * pulse);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 0.78, radius * 0.78, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawLeaf(ctx, x, y, length, width, angle, color, dark, round = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  if (round) {
    ctx.ellipse(length / 2, 0, length / 2, width / 2, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length * 0.45, -width * 0.95, length, 0);
    ctx.quadraticCurveTo(length * 0.45, width * 0.95, 0, 0);
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = Math.max(1, width * 0.09);
  ctx.beginPath();
  ctx.moveTo(length * 0.16, 0);
  ctx.lineTo(length * 0.82, 0);
  ctx.stroke();
  ctx.restore();
}

function drawPod(ctx, x, y, radiusX, radiusY, angle, crop, ripe, time, index = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const pod = ctx.createLinearGradient(0, -radiusY, 0, radiusY);
  pod.addColorStop(0, ripe ? crop.glow : '#a7d178');
  pod.addColorStop(0.6, ripe ? crop.fruit : '#7fb055');
  pod.addColorStop(1, ripe ? '#7fae3c' : '#5c8b42');
  ctx.fillStyle = pod;
  ctx.beginPath();
  ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(38, 60, 28, 0.72)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  if (ripe) {
    ctx.fillStyle = crop.glow;
    for (let pea = 0; pea < 3; pea += 1) {
      ctx.beginPath();
      ctx.arc((pea - 1) * radiusX * 0.5, 0, radiusX * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    const sparkle = 0.45 + Math.abs(Math.sin(time * 4 + index)) * 0.55;
    drawStar(ctx, radiusX * 1.1, -radiusY * 0.7, 3.4, '#f1ffd2', sparkle);
  }
  ctx.restore();
}

function drawDewpea(ctx, stage, crop, time) {
  const height = [40, 64, 96, 110][stage];
  const stemWidth = [3.6, 3.9, 4.4, 4.8][stage];
  ctx.lineCap = 'round';
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = stemWidth;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(-9, -height * 0.5, 5, -height);
  ctx.stroke();
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = Math.max(1.2, stemWidth - 2);
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(-8, -height * 0.5, 5, -height);
  ctx.stroke();

  if (stage === 0) {
    // A bold two-leaf sprout: the brightest thing in the bed.
    drawLeaf(ctx, -3, -24, 30, 21, -2.45, crop.leaf, crop.leafDark);
    drawLeaf(ctx, 5, -31, 30, 21, -0.7, crop.leaf, crop.leafDark);
    ctx.fillStyle = crop.leafDark;
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(5, -height, 3.6, 0, Math.PI * 2);
    ctx.fill();
    drawStar(ctx, 15, -height - 4, 4.2, crop.glow, 0.6 + Math.sin(time * 3) * 0.25);
    return;
  }

  drawLeaf(ctx, -3, -height * 0.3, 28, 18, -2.5, crop.leaf, crop.leafDark);
  drawLeaf(ctx, 4, -height * 0.38, 28, 18, -0.66, crop.leaf, crop.leafDark);
  drawLeaf(ctx, -4, -height * 0.52, 27, 17, -2.7, crop.leaf, crop.leafDark);
  drawLeaf(ctx, 6, -height * 0.6, 27, 17, -0.48, crop.leaf, crop.leafDark);
  if (stage >= 2) {
    drawLeaf(ctx, -4, -height * 0.74, 26, 16, -2.75, crop.leaf, crop.leafDark);
    drawLeaf(ctx, 7, -height * 0.82, 25, 15, -0.42, crop.leaf, crop.leafDark);
  }
  if (stage >= 3) {
    drawLeaf(ctx, -2, -height * 0.93, 22, 14, -2.45, crop.leaf, crop.leafDark);
    const pulse = 0.66 + Math.sin(time * 2.2) * 0.2;
    drawHalo(ctx, 3, -height * 0.78, 62, crop.glow, pulse);
    drawPod(ctx, -18, -height * 0.54, 9, 17, -0.5, crop, true, time, 1);
    drawPod(ctx, 18, -height * 0.64, 8, 15, 0.42, crop, true, time, 2);
    // The hero pod, big and bright.
    drawPod(ctx, 2, -height * 0.82, 14, 26, 0.12, crop, true, time, 0);
  } else if (stage === 2) {
    drawPod(ctx, -16, -height * 0.55, 8, 14, -0.5, crop, false, time, 1);
    drawPod(ctx, 15, -height * 0.72, 7, 12, 0.4, crop, false, time, 2);
  } else {
    drawPod(ctx, -13, -height * 0.46, 5, 9, -0.5, crop, false, time, 1);
    drawPod(ctx, 12, -height * 0.58, 5, 8, 0.4, crop, false, time, 2);
  }
}

function drawBell(ctx, x, y, scale, crop, ripe, time, index) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 1.9 + index) * 0.08);
  ctx.scale(scale, scale);
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(0, -1);
  ctx.stroke();
  const bell = ctx.createLinearGradient(0, -8, 0, 16);
  bell.addColorStop(0, ripe ? '#eafaff' : '#b7d3e6');
  bell.addColorStop(0.45, ripe ? crop.glow : '#8fb8d8');
  bell.addColorStop(1, ripe ? crop.fruit : '#5f90b6');
  ctx.fillStyle = bell;
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  ctx.quadraticCurveTo(0, -16, 9, -4);
  ctx.quadraticCurveTo(11, 11, 0, 16);
  ctx.quadraticCurveTo(-11, 11, -9, -4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ripe ? 'rgba(74, 128, 176, 0.85)' : 'rgba(52, 84, 112, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = ripe ? '#ffffff' : '#d8e6ef';
  ctx.beginPath();
  ctx.arc(0, 10, 2.6, 0, Math.PI * 2);
  ctx.fill();
  if (ripe) {
    const sparkle = 0.45 + Math.abs(Math.sin(time * 3.2 + index)) * 0.5;
    drawStar(ctx, 8, -10, 3.6, '#f0fbff', sparkle);
  }
  ctx.restore();
}

function drawMoonbell(ctx, stage, crop, time) {
  const height = [28, 58, 90, 104][stage];
  ctx.lineCap = 'round';
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(12, -height * 0.55, 0, -height);
  ctx.stroke();
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(11, -height * 0.55, 0, -height);
  ctx.stroke();

  if (stage === 0) {
    drawLeaf(ctx, -4, -18, 22, 17, -2.6, crop.leaf, crop.leafDark, true);
    drawLeaf(ctx, 4, -25, 21, 16, -0.55, crop.leaf, crop.leafDark, true);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(2, -height - 2, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawStar(ctx, 10, -height - 8, 3.4, crop.glow, 0.55 + Math.sin(time * 3) * 0.25);
    return;
  }

  drawLeaf(ctx, -5, -height * 0.26, 25, 17, -2.65, crop.leaf, crop.leafDark, true);
  drawLeaf(ctx, 5, -height * 0.36, 25, 17, -0.5, crop.leaf, crop.leafDark, true);
  drawLeaf(ctx, -5, -height * 0.52, 23, 16, -2.75, crop.leaf, crop.leafDark, true);
  drawLeaf(ctx, 5, -height * 0.64, 22, 15, -0.42, crop.leaf, crop.leafDark, true);
  if (stage >= 2) {
    drawLeaf(ctx, -4, -height * 0.79, 20, 14, -2.8, crop.leaf, crop.leafDark, true);
    drawLeaf(ctx, 6, -height * 0.88, 19, 13, -0.35, crop.leaf, crop.leafDark, true);
  }

  const bells = stage === 1 ? 2 : stage === 2 ? 4 : 5;
  const bellScale = stage === 1 ? 0.46 : stage === 2 ? 0.82 : 1.02;
  if (stage >= 3) drawHalo(ctx, 0, -height * 0.82, 66, crop.glow, 0.62 + Math.sin(time * 2.2) * 0.2);
  for (let index = 0; index < bells; index += 1) {
    const spread = bells === 1 ? 0 : (index - (bells - 1) / 2) / ((bells - 1) / 2);
    const bx = spread * (14 + stage * 7);
    const by = -height + 2 + Math.abs(spread) * 8 + (index % 2) * 3;
    drawBell(ctx, bx, by, bellScale * (1 - Math.abs(spread) * 0.14), crop, stage === 3, time, index);
  }
}

function drawMelon(ctx, x, y, radius, crop, ripe, time) {
  ctx.save();
  const melon = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.45, 2, x, y, radius * 1.25);
  melon.addColorStop(0, ripe ? '#ffd08d' : '#b7d18e');
  melon.addColorStop(0.55, ripe ? crop.fruit : '#8cb167');
  melon.addColorStop(1, ripe ? '#c9612f' : '#5c7f45');
  ctx.fillStyle = melon;
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 1.16, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ripe ? 'rgba(128, 52, 24, 0.8)' : 'rgba(52, 78, 40, 0.65)';
  ctx.lineWidth = ripe ? 2.4 : 1.6;
  for (let stripe = -2; stripe <= 2; stripe += 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.16 * (0.24 + Math.abs(stripe) * 0.17), radius * 0.97, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ripe) {
    const glint = 0.5 + Math.sin(time * 2.2) * 0.22;
    ctx.fillStyle = `rgba(255, 236, 190, ${glint})`;
    ctx.beginPath();
    ctx.ellipse(x - radius * 0.4, y - radius * 0.4, radius * 0.3, radius * 0.17, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x - radius * 0.35, y - radius * 0.4, radius * 0.28, radius * 0.16, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSunmelon(ctx, stage, crop, time) {
  const stemHeight = [12, 26, 34, 38][stage];
  ctx.lineCap = 'round';
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, -stemHeight);
  ctx.stroke();

  if (stage === 0) {
    // Two round cotyledons, sitting wide and low: an unmistakable sprout.
    drawLeaf(ctx, -8, -10, 26, 20, -2.85, crop.leaf, crop.leafDark, true);
    drawLeaf(ctx, 8, -10, 26, 20, -0.3, crop.leaf, crop.leafDark, true);
    ctx.fillStyle = crop.leafDark;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawStar(ctx, 0, -26, 3.6, crop.glow, 0.55 + Math.sin(time * 3) * 0.22);
    return;
  }

  const rings = stage === 1 ? [4] : stage === 2 ? [4, 3] : [5, 4];
  rings.forEach((count, ringIndex) => {
    const ringY = -stemHeight + 2 - ringIndex * 8;
    for (let index = 0; index < count; index += 1) {
      const spread = count === 1 ? 0 : (index - (count - 1) / 2) / ((count - 1) / 2);
      const angle = -Math.PI / 2 + spread * 1.16 + ringIndex * 0.16;
      const leafX = Math.cos(angle) * (8 + ringIndex * 5);
      const leafY = ringY + Math.sin(angle) * 4;
      drawLeaf(
        ctx,
        leafX,
        leafY,
        (stage === 1 ? 26 : stage === 2 ? 30 : 34) - Math.abs(spread) * 4,
        stage === 1 ? 17 : stage === 2 ? 19 : 21,
        angle,
        crop.leaf,
        crop.leafDark,
        true,
      );
    }
  });

  if (stage === 3) {
    drawHalo(ctx, 0, -26, 68, crop.glow, 0.7 + Math.sin(time * 2.1) * 0.2);
    drawMelon(ctx, 0, -18, 27, crop, true, time);
  } else if (stage === 2) {
    drawMelon(ctx, 0, -14, 16, crop, false, time);
  } else {
    drawMelon(ctx, 0, -8, 8, crop, false, time);
  }
}

function drawEmberroot(ctx, stage, crop, time) {
  const frondCount = stage === 0 ? 2 : stage === 1 ? 4 : stage === 2 ? 6 : 7;
  const frondLength = [30, 46, 70, 84][stage];
  ctx.lineCap = 'round';
  for (let index = 0; index < frondCount; index += 1) {
    const spread = frondCount === 1 ? 0 : (index - (frondCount - 1) / 2) / ((frondCount - 1) / 2);
    const angle = -Math.PI / 2 + spread * 1.12;
    const length = frondLength - Math.abs(spread) * 10 + (index % 2) * 4;
    const tipX = Math.cos(angle) * length;
    const tipY = Math.sin(angle) * length - 2;
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(tipX * 0.35, tipY * 1.25, tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(tipX * 0.35, tipY * 1.25, tipX, tipY);
    ctx.stroke();
    drawLeaf(
      ctx,
      tipX * 0.62,
      tipY * 0.72,
      stage === 3 ? 26 : 16 + stage * 3,
      stage === 3 ? 12 : 7 + stage * 1.6,
      angle + (spread >= 0 ? 0.32 : -0.32),
      crop.leaf,
      crop.leafDark,
    );
  }

  const bulbRadius = stage === 0 ? 0 : stage === 1 ? 7 : stage === 2 ? 14 : 20;
  if (bulbRadius > 0) {
    if (stage === 3) drawHalo(ctx, 0, -4, 62, crop.glow, 0.7 + Math.sin(time * 2.4) * 0.22);
    const glow = ctx.createRadialGradient(0, -2, 3, 0, -2, bulbRadius * 2.4);
    glow.addColorStop(0, stage === 3 ? 'rgba(255, 190, 120, 0.55)' : 'rgba(242, 122, 69, 0.16)');
    glow.addColorStop(1, 'rgba(255, 176, 103, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -2, bulbRadius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    const bulb = ctx.createLinearGradient(0, -bulbRadius * 1.4, 0, bulbRadius);
    bulb.addColorStop(0, stage === 3 ? '#ffd9a0' : '#e09565');
    bulb.addColorStop(0.55, stage === 3 ? crop.fruit : '#b56442');
    bulb.addColorStop(1, stage === 3 ? '#c93f22' : '#7a4029');
    ctx.fillStyle = bulb;
    ctx.beginPath();
    ctx.ellipse(0, -2, bulbRadius * 1.16, bulbRadius, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(86, 34, 20, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (stage === 3) {
      ctx.fillStyle = 'rgba(255, 226, 168, 0.7)';
      ctx.beginPath();
      ctx.ellipse(-bulbRadius * 0.35, -2 - bulbRadius * 0.55, bulbRadius * 0.3, bulbRadius * 0.16, -0.4, 0, Math.PI * 2);
      ctx.fill();
      for (let ember = 0; ember < 5; ember += 1) {
        const angle = time * 1.4 + ember * 1.5;
        const ex = Math.cos(angle) * (20 + ember * 5);
        const ey = -18 - Math.abs(Math.sin(angle * 1.3)) * 22 - ember * 3;
        drawStar(ctx, ex, ey, 2 + Math.abs(Math.sin(time * 3 + ember)) * 1.8, '#ffc478', 0.65);
      }
    }
  }
}

function harvestCropId(state) {
  for (const floater of state.floaters) {
    if (typeof floater.text !== 'string' || !floater.text.startsWith('+$')) continue;
    for (const [cropId, crop] of Object.entries(CROPS)) {
      if (floater.text.includes(crop.name)) return cropId;
    }
  }
  return lastCropByBed.get(state.harvestFlashBed) ?? null;
}

function drawHarvestMoment(ctx, state, now, time) {
  const bedIndex = state.harvestFlashBed;
  if (bedIndex === null || bedIndex === undefined) return;
  if (!(now < state.harvestFlashUntil)) return;
  const bed = state.beds[bedIndex];
  if (!bed) return;
  const cropId = harvestCropId(state);
  if (!cropId) return;
  const crop = CROPS[cropId];
  const centreX = bed.x + bed.w / 2;
  const popY = bed.y - 20;
  const bob = Math.sin(time * 2.6) * 4;

  // A saturated halo ring behind the produce.
  drawHalo(ctx, centreX, popY + bob, 84, crop.glow, 0.9 + Math.sin(time * 2.3) * 0.1);

  // The produce pops up big above its bed.
  drawProduceIcon(ctx, cropId, centreX, popY + bob, 2.2, time);

  // Sparkle burst around the pop.
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2 + time * 0.6;
    const radius = 46 + Math.sin(time * 2 + index * 1.7) * 12;
    const sx = centreX + Math.cos(angle) * radius;
    const sy = popY + bob + Math.sin(angle) * radius * 0.7;
    const pulse = 0.4 + Math.abs(Math.sin(time * 2.4 + index)) * 0.6;
    drawStar(ctx, sx, sy, 2.6 + pulse * 2.6, index % 2 ? '#ffe7a6' : crop.glow, 0.4 + pulse * 0.6);
  }

  // Produce icons drifting toward the harvest basket.
  const basketX = 146;
  const basketY = 640;
  for (let index = 0; index < 4; index += 1) {
    const progress = (time * 0.26 + index / 4) % 1;
    const point = quadPoint(
      { x: centreX, y: popY + bob - 10 },
      { x: bed.x - 6, y: bed.y + bed.h * 0.98 },
      { x: basketX, y: basketY },
      progress,
    );
    if (progress > 0.9) continue;
    const scale = 1.7 - progress * 0.95;
    ctx.save();
    ctx.globalAlpha = 0.98 - progress * 0.45;
    drawProduceIcon(ctx, cropId, point.x, point.y, scale, time + index);
    ctx.restore();
    drawStar(ctx, point.x + 14, point.y - 14, 3.4, crop.glow, 0.55 - progress * 0.35);
  }
}

function drawProduceIcon(ctx, cropId, x, y, scale, time) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (cropId === 'dewpea') {
    drawPod(ctx, 0, 0, 14, 22, -0.2, crop, true, time, 0);
    drawLeaf(ctx, 4, -18, 20, 12, -0.8, crop.leaf, crop.leafDark);
  } else if (cropId === 'moonbell') {
    drawBell(ctx, 0, 0, 1.9, crop, true, time, 0);
  } else if (cropId === 'sunmelon') {
    drawMelon(ctx, 0, 0, 20, crop, true, time);
  } else {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    glow.addColorStop(0, 'rgba(255, 190, 120, 0.6)');
    glow.addColorStop(1, 'rgba(255, 176, 103, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();
    const bulb = ctx.createLinearGradient(0, -20, 0, 20);
    bulb.addColorStop(0, '#ffd9a0');
    bulb.addColorStop(0.55, crop.fruit);
    bulb.addColorStop(1, '#c93f22');
    ctx.fillStyle = bulb;
    ctx.beginPath();
    ctx.ellipse(0, 2, 19, 17, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(86, 34, 20, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 2.4;
    for (let frond = -1; frond <= 1; frond += 1) {
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(frond * 12, -24, frond * 18, -32);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawGardenParticles(ctx, state, now, time) {
  for (const drop of state.droplets) {
    const alpha = clamp(1 - drop.age / drop.life, 0, 1);
    ctx.fillStyle = drop.moon ? `rgba(169, 244, 234, ${alpha})` : `rgba(126, 227, 216, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y, 2.1, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(240, 255, 252, ${alpha * 0.75})`;
    ctx.beginPath();
    ctx.arc(drop.x - 0.6, drop.y - 0.8, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const spark of state.sparkles) {
    const alpha = clamp(1 - spark.age / spark.life, 0, 1);
    drawStar(ctx, spark.x, spark.y, 3.4, spark.color, alpha);
  }

  for (const floater of state.floaters) {
    const age = (now - floater.born) / 1000;
    const progress = clamp(age / (floater.life / 1000), 0, 1);
    if (progress >= 1) continue;
    const alpha = 1 - easeOutCubic(progress);
    const y = floater.y - progress * 38;
    const reward = typeof floater.text === 'string' && floater.text.startsWith('+$');
    const size = reward ? 26 : 13;
    ctx.save();
    ctx.globalAlpha = Math.max(alpha, reward ? 0.7 : 0);
    ctx.font = `700 ${size}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textWidth = ctx.measureText(floater.text).width;
    const pillWidth = textWidth + (reward ? 30 : 20);
    const pillHeight = reward ? 34 : 22;
    fillRoundedRect(
      ctx,
      floater.x - pillWidth / 2,
      y - pillHeight / 2,
      pillWidth,
      pillHeight,
      pillHeight / 2,
      reward ? 'rgba(28, 20, 10, 0.82)' : 'rgba(16, 24, 20, 0.66)',
    );
    strokeRoundedRect(
      ctx,
      floater.x - pillWidth / 2,
      y - pillHeight / 2,
      pillWidth,
      pillHeight,
      pillHeight / 2,
      reward ? 'rgba(255, 208, 120, 0.8)' : 'rgba(220, 236, 224, 0.3)',
      reward ? 1.4 : 1,
    );
    if (reward) {
      ctx.shadowColor = 'rgba(255, 198, 104, 0.9)';
      ctx.shadowBlur = 18;
    }
    ctx.lineWidth = reward ? 4.5 : 3;
    ctx.strokeStyle = 'rgba(14, 20, 16, 0.9)';
    ctx.strokeText(floater.text, floater.x, y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, y);
    ctx.restore();
  }
}

function quadPoint(a, b, c, t) {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    y: u * u * a.y + 2 * u * t * b.y + t * t * c.y,
  };
}

function drawPourStream(ctx, sx, sy, bed, time, moon) {
  const target = { x: bed.x + bed.w / 2, y: bed.y + bed.h * 0.58 };
  const control = { x: (sx + target.x) / 2 - 58, y: Math.min(sy, target.y) - 66 };
  const start = { x: sx, y: sy };
  const color = moon ? '#d4fff8' : '#a9f4ea';

  ctx.save();
  ctx.lineCap = 'round';
  for (const [width, style] of [
    [15, hexToRgba(color, 0.24)],
    [7, hexToRgba(color, 0.9)],
    [2.4, 'rgba(255, 255, 255, 0.8)'],
  ]) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(control.x, control.y, target.x, target.y);
    ctx.stroke();
  }

  // Bold droplets riding the arc.
  for (let index = 0; index < 12; index += 1) {
    const t = (time * 1.45 + index / 12) % 1;
    const point = quadPoint(start, control, target, t);
    const ahead = quadPoint(start, control, target, Math.min(1, t + 0.02));
    const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) - Math.PI / 2;
    const size = 2.8 + (1 - t) * 1.6;
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(angle);
    ctx.fillStyle = hexToRgba(color, 0.9 - t * 0.2);
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(-size * 0.3, -size * 0.4, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Splash rings where the drops land.
  const pool = ctx.createRadialGradient(target.x, target.y + 4, 2, target.x, target.y + 4, 46);
  pool.addColorStop(0, hexToRgba(color, 0.5));
  pool.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 4, 48, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let ring = 0; ring < 5; ring += 1) {
    const progress = (time * 1.5 + ring / 5) % 1;
    ctx.strokeStyle = hexToRgba(color, 0.95 * (1 - progress));
    ctx.lineWidth = 3.2 - progress * 2;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y + 4, 8 + progress * 58, 3 + progress * 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 4, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let index = 0; index < 5; index += 1) {
    const progress = (time * 2.1 + index * 0.19) % 1;
    const side = index % 2 === 0 ? -1 : 1;
    const bx = target.x + side * (10 + progress * 36);
    const by = target.y + 2 - Math.sin(progress * Math.PI) * 20;
    ctx.fillStyle = hexToRgba(color, 0.8 * (1 - progress));
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWateringCan(ctx, state, now, time) {
  const pouring = state.pourBed !== null && state.pourBed !== undefined && now < state.pourUntil;
  const charged = state.canCharged;
  const target = pouring ? state.beds[state.pourBed] : null;

  // The rose head is the pour point at the end of the long spout.
  const localRose = { x: -240, y: 46 };

  let centreX;
  let centreY;
  let shiftX = 0;
  let liftY = 0;
  let tilt = Math.sin(time * 1.4) * 0.02;
  let scale = 1;

  if (pouring && target) {
    // Raised and tilted so the spout points up toward the target bed, with the
    // rose head resting just below the bed's front edge.
    // Rose head sits just past the end of the target bed's footer text, over
    // the bed's frame corner, so it no longer clips the "soil 66%" readout.
    // Rose head sits at the target bed's front-right corner, entirely past the
    // price text, with the stream arcing back left onto the bed.
    const roseX = target.x + target.w + 14;
    const roseY = target.y + target.h + 4;
    // Shifted down/right into the dark gap beside the bed so the bed's footer
    // text stays readable, while the rose head remains at the bed's front edge.
    centreX = 1050;
    centreY = 560;
    const dx = roseX - centreX;
    const dy = roseY - centreY;
    const localLen = Math.hypot(localRose.x, localRose.y);
    scale = Math.hypot(dx, dy) / localLen;
    tilt = Math.atan2(dy, dx) - Math.atan2(localRose.y, localRose.x);
  } else {
    centreX = 835;
    centreY = 632;
    liftY = Math.sin(time * 1.4) * 3;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(4, 10, 8, 0.45)';
  ctx.beginPath();
  ctx.ellipse(centreX + shiftX, centreY + 74 * scale, 74 * scale, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const roseWorldX = centreX + shiftX + (localRose.x * cos - localRose.y * sin) * scale;
  const roseWorldY = centreY + liftY + (localRose.x * sin + localRose.y * cos) * scale;

  if (pouring && target) {
    drawPourStream(ctx, roseWorldX, roseWorldY, target, time, charged);
  }

  ctx.save();
  ctx.translate(centreX + shiftX, centreY + liftY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  if (charged) {
    const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 120);
    aura.addColorStop(0, 'rgba(126, 227, 216, 0.34)');
    aura.addColorStop(1, 'rgba(126, 227, 216, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.fill();
  }

  // Handle: a clear arched handle rising above the body.
  ctx.strokeStyle = '#256f6e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-30, -26);
  ctx.quadraticCurveTo(0, -86, 34, -26);
  ctx.stroke();
  ctx.strokeStyle = '#7ee3d8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-30, -26);
  ctx.quadraticCurveTo(0, -86, 34, -26);
  ctx.stroke();

  // Spout: long tube angling downward to the rose head.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#256f6e';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(-34, 10);
  ctx.quadraticCurveTo(-135, 22, -226, 40);
  ctx.stroke();
  ctx.strokeStyle = '#63cdc6';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-34, 10);
  ctx.quadraticCurveTo(-135, 22, -226, 40);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-38, 7);
  ctx.quadraticCurveTo(-135, 18, -226, 36);
  ctx.stroke();

  // Rose head: a distinct flared sprinkler face at the spout tip.
  ctx.save();
  ctx.translate(localRose.x, localRose.y);
  ctx.rotate(0.32);
  const rose = ctx.createLinearGradient(-20, -14, 20, 14);
  rose.addColorStop(0, '#f3b65e');
  rose.addColorStop(1, '#c9873b');
  ctx.fillStyle = rose;
  fillRoundedRect(ctx, -22, -14, 44, 28, 9, rose);
  ctx.strokeStyle = '#8a5a26';
  ctx.lineWidth = 1.6;
  roundedRectPath(ctx, -22, -14, 44, 28, 9);
  ctx.stroke();
  // Sprinkler holes.
  ctx.fillStyle = 'rgba(90, 55, 20, 0.7)';
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      ctx.beginPath();
      ctx.arc(-13 + col * 6.5, -5 + row * 10, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Body: rounded, bold.
  const body = ctx.createLinearGradient(-44, -40, 44, 46);
  body.addColorStop(0, '#b6f7ee');
  body.addColorStop(0.35, '#63cdc6');
  body.addColorStop(1, '#2a8583');
  fillRoundedRect(ctx, -44, -38, 88, 86, 24, body);
  ctx.strokeStyle = '#1f6b6a';
  ctx.lineWidth = 2.4;
  roundedRectPath(ctx, -44, -38, 88, 86, 24);
  ctx.stroke();

  // Brass bands and a moon rune.
  ctx.fillStyle = '#c9873b';
  ctx.fillRect(-44, -12, 88, 5);
  ctx.fillRect(-44, 26, 88, 5);
  ctx.strokeStyle = 'rgba(20, 78, 76, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(4, 6, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240, 255, 252, 0.8)';
  ctx.beginPath();
  ctx.arc(3, 6, 7, 0, Math.PI * 2);
  ctx.fill();

  // Water-level window.
  fillRoundedRect(ctx, -34, 8, 10, 30, 5, 'rgba(14, 58, 56, 0.6)');
  fillRoundedRect(ctx, -33, 18, 8, 18, 4, 'rgba(169, 244, 234, 0.9)');

  // Hands: two gloved grips on the handle and body.
  drawHand(ctx, -46, 8, -0.3);
  drawHand(ctx, 48, 16, 0.25);
  drawSleeve(ctx, -64, 24, -0.45);
  drawSleeve(ctx, 66, 32, 0.4);

  if (pouring) {
    drawStar(ctx, localRose.x - 14, localRose.y, 5, '#ffffff', 0.6 + Math.sin(time * 8) * 0.3);
  }

  ctx.restore();
}

function drawHand(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fillRoundedRect(ctx, -12, -9, 25, 18, 8, '#d9a06a');
  ctx.fillStyle = 'rgba(140, 82, 45, 0.4)';
  ctx.fillRect(-8, -2, 17, 1.7);
  ctx.fillRect(-8, 2.6, 17, 1.7);
  ctx.restore();
}

function drawSleeve(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fillRoundedRect(ctx, -10, -13, 38, 26, 12, '#3f5f45');
  ctx.strokeStyle = 'rgba(27, 46, 32, 0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-7, -9, 30, 18);
  ctx.restore();
}
