// Moonwell Garden — the garden itself: night backdrop, six raised beds, four crops at four stages,
// and the watering can held in the foreground. All art is drawn with canvas paths.

import { CROPS, PALETTE, SEASON, cropStage } from './config.js';
import { bedStage, dampLabel } from './garden-beds.js';
import { harvestValueForBed } from './inventory.js';
import { clamp, drawCoin, drawDrop, easeOutCubic, fillRoundedRect, roundedRectPath, seededRandom } from './draw-utils.js';

export function drawGardenScene(ctx, state, now, time) {
  drawGardenBackdrop(ctx, now, time);
  drawBedRow(ctx, state, now, time);
  drawGardenParticles(ctx, state, now, time);
  drawWateringCan(ctx, state, now, time);
}

export function drawGardenBackdrop(ctx, now, time) {
  const { width, height } = ctx.canvas;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#120d26');
  sky.addColorStop(0.32, '#221839');
  sky.addColorStop(0.55, '#2f2941');
  sky.addColorStop(0.78, '#1c2b24');
  sky.addColorStop(1, '#12201b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Stars: a fixed field so screenshots stay steady between frames.
  const random = seededRandom(90210);
  for (let index = 0; index < 130; index += 1) {
    const starX = random() * width;
    const starY = random() * 210;
    const radius = random() * 1.5 + 0.4;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.8 + index));
    ctx.fillStyle = `rgba(230, 236, 255, ${0.12 + twinkle * 0.5})`;
    ctx.beginPath();
    ctx.arc(starX, starY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // A small moon in the gap between the header and the beds.
  const moonX = 640;
  const moonY = 118;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 86);
  moonGlow.addColorStop(0, 'rgba(218, 226, 255, 0.35)');
  moonGlow.addColorStop(0.5, 'rgba(190, 201, 255, 0.12)');
  moonGlow.addColorStop(1, 'rgba(190, 201, 255, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
  ctx.fillStyle = '#e9edff';
  ctx.fill();
  ctx.fillStyle = 'rgba(176, 188, 233, 0.35)';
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
  ctx.fillStyle = 'rgba(38, 52, 48, 0.7)';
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
  ground.addColorStop(0, '#24382c');
  ground.addColorStop(0.6, '#1a2b22');
  ground.addColorStop(1, '#101c17');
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
}

function drawLantern(ctx, x, y, time) {
  const flicker = 0.82 + Math.sin(time * 3.7) * 0.1;
  const glow = ctx.createRadialGradient(x, y + 16, 4, x, y + 16, 85);
  glow.addColorStop(0, `rgba(255, 198, 112, ${0.38 * flicker})`);
  glow.addColorStop(1, 'rgba(255, 198, 112, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y + 16, 85, 0, Math.PI * 2);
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

  ctx.save();

  // Shadow beneath the raised bed.
  ctx.fillStyle = 'rgba(5, 12, 9, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 8, w * 0.5, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden frame.
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, '#7a563c');
  frame.addColorStop(0.45, '#5e4330');
  frame.addColorStop(1, '#493327');
  fillRoundedRect(ctx, x, y, w, h, 16, frame);
  ctx.strokeStyle = hovered ? 'rgba(255, 225, 160, 0.9)' : 'rgba(35, 23, 17, 0.65)';
  ctx.lineWidth = hovered ? 2.5 : 2;
  ctx.beginPath();
  drawRoundedPath(ctx, x, y, w, h, 16);
  ctx.stroke();

  // Plank seams and nails.
  ctx.strokeStyle = 'rgba(32, 20, 15, 0.45)';
  ctx.lineWidth = 1.5;
  for (let seam = 1; seam < 4; seam += 1) {
    const seamX = x + (w / 4) * seam;
    ctx.beginPath();
    ctx.moveTo(seamX, y + 8);
    ctx.lineTo(seamX, y + h - 8);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(200, 166, 116, 0.28)';
  for (const [nailX, nailY] of [[x + 12, y + 12], [x + w - 12, y + 12], [x + 12, y + h - 12], [x + w - 12, y + h - 12]]) {
    ctx.beginPath();
    ctx.arc(nailX, nailY, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soil.
  const soilX = x + 10;
  const soilY = y + 10;
  const soilW = w - 20;
  const soilH = h - 20;
  const soil = ctx.createLinearGradient(soilX, soilY, soilX, soilY + soilH);
  if (wet) {
    soil.addColorStop(0, '#3a2a23');
    soil.addColorStop(0.55, '#2b1e1a');
    soil.addColorStop(1, '#221816');
  } else {
    soil.addColorStop(0, '#594433');
    soil.addColorStop(0.6, '#463327');
    soil.addColorStop(1, '#38281f');
  }
  fillRoundedRect(ctx, soilX, soilY, soilW, soilH, 10, soil);

  // Fertility grain: dark crumbs and pale minerals.
  const grainRandom = seededRandom(1717 + bed.id * 31);
  for (let index = 0; index < 26; index += 1) {
    const gx = soilX + 10 + grainRandom() * (soilW - 20);
    const gy = soilY + 18 + grainRandom() * (soilH - 34);
    const size = 1 + grainRandom() * 2.2;
    ctx.fillStyle = index % 4 === 0 ? 'rgba(198, 167, 118, 0.24)' : 'rgba(22, 14, 12, 0.35)';
    ctx.beginPath();
    ctx.arc(gx, gy, size, 0, Math.PI * 2);
    ctx.fill();
  }

  if (wet) {
    // A damp sheen and two ripples make watering instantly visible.
    const sheen = ctx.createRadialGradient(x + w * 0.55, y + h * 0.62, 4, x + w * 0.55, y + h * 0.62, 100);
    sheen.addColorStop(0, 'rgba(126, 227, 216, 0.3)');
    sheen.addColorStop(1, 'rgba(126, 227, 216, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(soilX, soilY, soilW, soilH);
    ctx.strokeStyle = 'rgba(126, 227, 216, 0.22)';
    ctx.lineWidth = 1.2;
    for (let ripple = 0; ripple < 2; ripple += 1) {
      const rippleY = y + h * 0.66 + ripple * 10;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, rippleY, 48 + ripple * 14, 6 + ripple * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (bed.moonlit) {
    ctx.save();
    roundedRectPath(ctx, soilX, soilY, soilW, soilH, 10);
    ctx.clip();
    const glow = ctx.createRadialGradient(x + w / 2, y + h * 0.7, 10, x + w / 2, y + h * 0.7, 116);
    glow.addColorStop(0, 'rgba(126, 227, 216, 0.3)');
    glow.addColorStop(0.6, 'rgba(126, 227, 216, 0.08)');
    glow.addColorStop(1, 'rgba(126, 227, 216, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(soilX, soilY, soilW, soilH);
    ctx.restore();
    ctx.strokeStyle = 'rgba(126, 227, 216, 0.65)';
    ctx.lineWidth = 2;
    drawRoundedPath(ctx, soilX - 1, soilY - 1, soilW + 2, soilH + 2, 10);
    ctx.stroke();
  }

  // The crop.
  if (bed.crop) {
    drawCrop(ctx, bed, info.stage, now, time);
    if (ready) {
      const pulse = 0.55 + Math.sin(time * 2.4) * 0.2;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 217, 138, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.67, 62, 42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Empty-bed cross-stitch.
    ctx.strokeStyle = 'rgba(214, 188, 142, 0.16)';
    ctx.lineWidth = 1.2;
    for (let line = 0; line < 3; line += 1) {
      const ly = y + h * 0.58 + line * 14;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 34, ly);
      ctx.lineTo(x + w / 2 + 34, ly + 8);
      ctx.stroke();
    }
  }

  // Top label ribbon: crop name only, so the stage stays readable on the right.
  const label = bed.crop ? info.crop.name.toUpperCase() : 'EMPTY BED';
  ctx.font = '700 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const labelWidth = ctx.measureText(label).width + 18;
  fillRoundedRect(ctx, x + 16, y + 18, labelWidth, 22, 11, 'rgba(24, 18, 14, 0.78)');
  ctx.fillStyle = ready ? '#ffd98a' : bed.crop ? '#e8ddc7' : '#b8a58d';
  ctx.fillText(label, x + 25, y + 30);

  if (bed.moonlit) {
    fillRoundedRect(ctx, x + 16, y + h - 46, 62, 17, 8.5, 'rgba(47, 143, 141, 0.9)');
    ctx.fillStyle = '#dcfffa';
    ctx.font = '700 7.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MOONLIT +10%', x + 47, y + h - 37);
    ctx.textAlign = 'left';
  }

  if (bed.crop) {
    ctx.textAlign = 'right';
    ctx.fillStyle = ready ? '#ffd98a' : info.stage === 0 ? '#9ed06c' : '#e8ddc7';
    ctx.font = '700 9px "Trebuchet MS", sans-serif';
    ctx.fillText(info.label.toUpperCase(), x + w - 18, y + 30);
    if (!ready) {
      ctx.fillStyle = 'rgba(232, 221, 199, 0.62)';
      ctx.font = '600 8px "Trebuchet MS", sans-serif';
      const left = info.crop.nights - bed.growth;
      ctx.fillText(`${left} night${left === 1 ? '' : 's'} left`, x + w - 18, y + 43);
    }
  }

  // Bottom info line: dampness, soil, payoff.
  ctx.textBaseline = 'middle';
  ctx.font = '600 10px "Trebuchet MS", sans-serif';
  ctx.fillStyle = wet ? '#8fe3d9' : '#c7a98a';
  ctx.textAlign = 'left';
  drawDrop(ctx, x + 25, y + h - 24, 3.2, wet ? '#8fe3d9' : '#8b725b');
  ctx.fillStyle = wet ? '#9ceadf' : '#b39678';
  ctx.fillText(dampLabel(bed), x + 33, y + h - 22);

  ctx.fillStyle = 'rgba(232, 218, 193, 0.74)';
  ctx.textAlign = 'center';
  ctx.fillText(`soil ${Math.round(bed.fertility)}%`, x + w / 2 + 6, y + h - 22);

  if (bed.crop) {
    const preview = harvestValueForBed(state, bed);
    ctx.textAlign = 'right';
    ctx.fillStyle = ready ? '#ffd98a' : 'rgba(232, 218, 193, 0.6)';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.fillText(ready ? `$${preview.value}` : `$${preview.value}?`, x + w - 20, y + h - 22);
    if (ready) drawCoin(ctx, x + w - 62, y + h - 22, 6.5);
  }

  // Overnight growth marker.
  if (state.lastGrown?.some((item) => item.index === bed.id)) {
    const bob = Math.sin(time * 3 + bed.id) * 2;
    fillRoundedRect(ctx, x + w / 2 - 44, y - 16 + bob, 88, 20, 10, 'rgba(243, 182, 94, 0.92)');
    ctx.fillStyle = '#3a2611';
    ctx.font = '700 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GREW OVERNIGHT', x + w / 2, y - 5 + bob);
  }

  // Harvest flash: a warm ring and a rising price.
  if (state.harvestFlashBed === bed.id && now < state.harvestFlashUntil) {
    const age = 1 - clamp((state.harvestFlashUntil - now) / 1400, 0, 1);
    ctx.strokeStyle = `rgba(255, 217, 138, ${0.85 - age * 0.6})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 0.68, 40 + age * 46, 26 + age * 30, 0, 0, Math.PI * 2);
    ctx.stroke();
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
  const sway = Math.sin(time * 1.25 + bed.id * 1.7) * 0.035;
  ctx.save();
  ctx.translate(bed.x + bed.w / 2, bed.y + bed.h * 0.73);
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

function drawLeaf(ctx, x, y, length, width, angle, color, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(length / 2, 0, length / 2, width / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(length - 3, 0);
  ctx.stroke();
  ctx.restore();
}

function drawDewpea(ctx, stage, crop, time) {
  const scale = [0.5, 0.8, 1, 1.08][stage];
  ctx.save();
  ctx.scale(scale, scale);
  const height = [10, 30, 50, 58][stage];
  const stemColor = crop.leafDark;
  ctx.strokeStyle = stemColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-6, -height * 0.5, 4, -height);
  ctx.stroke();

  const leafAngles = stage === 0 ? [-2.5, -0.6] : [-2.6, -0.5, -2.9, -0.2, -2.2, -0.9];
  leafAngles.forEach((angle, index) => {
    const ly = -height * (0.15 + index * 0.14);
    drawLeaf(ctx, index % 2 ? 2 : -2, ly, 15 + stage * 3, 8 + stage * 1.5, index % 2 ? angle + 0.4 : angle - 0.4, crop.leaf, crop.leafDark);
  });

  if (stage >= 2) {
    const pods = stage === 2 ? 2 : 4;
    for (let index = 0; index < pods; index += 1) {
      const podX = index % 2 === 0 ? -12 : 10;
      const podY = -height * (0.45 + index * 0.14);
      ctx.save();
      ctx.translate(podX, podY);
      ctx.rotate(index % 2 === 0 ? -0.45 : 0.4);
      const podGradient = ctx.createLinearGradient(0, -8, 0, 8);
      podGradient.addColorStop(0, stage === 3 ? crop.glow : '#8dbd63');
      podGradient.addColorStop(1, stage === 3 ? crop.fruit : '#5f8f46');
      ctx.fillStyle = podGradient;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40, 62, 30, 0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (stage === 3) {
        ctx.fillStyle = crop.glow;
        for (let pea = 0; pea < 3; pea += 1) {
          ctx.beginPath();
          ctx.arc((pea - 1) * 4.4, 0, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        const spark = 0.5 + Math.sin(time * 4 + index) * 0.4;
        ctx.fillStyle = `rgba(216, 255, 154, ${spark})`;
        ctx.beginPath();
        ctx.arc(10, -10, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  if (stage === 3) {
    ctx.fillStyle = 'rgba(216, 255, 154, 0.16)';
    ctx.beginPath();
    ctx.arc(0, -height * 0.5, 44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMoonbell(ctx, stage, crop, time) {
  const scale = [0.5, 0.78, 0.96, 1.06][stage];
  ctx.save();
  ctx.scale(scale, scale);
  const height = [12, 32, 50, 58][stage];
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(8, -height * 0.55, 0, -height);
  ctx.stroke();

  drawLeaf(ctx, -2, -height * 0.25, 17, 8, -2.7, crop.leaf, crop.leafDark);
  drawLeaf(ctx, 2, -height * 0.45, 18, 8, -0.4, crop.leaf, crop.leafDark);
  if (stage >= 2) drawLeaf(ctx, -1, -height * 0.68, 14, 7, -2.9, crop.leaf, crop.leafDark);

  const bells = stage === 0 ? 1 : stage === 1 ? 2 : stage === 2 ? 3 : 4;
  for (let index = 0; index < bells; index += 1) {
    const angle = -0.9 + index * 0.55;
    const bx = Math.sin(angle) * (16 + stage * 4);
    const by = -height + Math.cos(angle) * 4 + index * 2;
    const bloom = stage === 3 ? 1 : 0.55;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.sin(time * 2 + index) * 0.06);
    const bell = ctx.createLinearGradient(0, -10, 0, 16);
    bell.addColorStop(0, stage === 3 ? crop.glow : '#8fb8d8');
    bell.addColorStop(0.6, stage === 3 ? crop.fruit : '#6f9ec9');
    bell.addColorStop(1, stage === 3 ? '#5f9fc7' : '#4b7a9f');
    ctx.fillStyle = bell;
    ctx.beginPath();
    ctx.moveTo(-9 * bloom - 2, -4);
    ctx.quadraticCurveTo(0, -15, 9 * bloom + 2, -4);
    ctx.quadraticCurveTo(10 * bloom, 12, 0, 15);
    ctx.quadraticCurveTo(-10 * bloom, 12, -9 * bloom - 2, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 64, 88, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = stage === 3 ? '#f4fbff' : '#c9dbe8';
    ctx.beginPath();
    ctx.arc(0, 10, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 3) {
      const spark = 0.45 + Math.sin(time * 3.5 + index) * 0.4;
      ctx.fillStyle = `rgba(215, 242, 255, ${spark})`;
      ctx.beginPath();
      ctx.arc(6, -8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (stage === 3) {
    const glow = ctx.createRadialGradient(0, -height * 0.8, 4, 0, -height * 0.8, 52);
    glow.addColorStop(0, 'rgba(159, 216, 255, 0.24)');
    glow.addColorStop(1, 'rgba(159, 216, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -height * 0.8, 52, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSunmelon(ctx, stage, crop, time) {
  const scale = [0.5, 0.78, 0.95, 1.05][stage];
  ctx.save();
  ctx.scale(scale, scale);
  const height = [8, 22, 34, 40][stage];
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -height);
  ctx.stroke();

  const leaves = stage === 0 ? 2 : stage === 1 ? 4 : 6;
  for (let index = 0; index < leaves; index += 1) {
    const angle = -Math.PI / 2 + (index - (leaves - 1) / 2) * 0.5;
    const leafX = Math.cos(angle) * (10 + stage * 4);
    const leafY = -height + Math.sin(angle) * 6;
    drawLeaf(ctx, leafX, leafY, 18 + stage * 5, 11 + stage * 2, angle, crop.leaf, crop.leafDark);
  }

  if (stage >= 2) {
    const melonRadius = stage === 3 ? 25 : 12;
    const melonY = -melonRadius * 0.55;
    ctx.save();
    const melon = ctx.createRadialGradient(-melonRadius * 0.35, melonY - melonRadius * 0.4, 2, 0, melonY, melonRadius * 1.2);
    melon.addColorStop(0, stage === 3 ? '#ffe0a1' : '#a9c77e');
    melon.addColorStop(0.65, stage === 3 ? crop.fruit : '#7fa763');
    melon.addColorStop(1, stage === 3 ? '#c9763f' : '#5e8149');
    ctx.fillStyle = melon;
    ctx.beginPath();
    ctx.ellipse(0, melonY, melonRadius * 1.2, melonRadius, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = stage === 3 ? 'rgba(150, 78, 38, 0.65)' : 'rgba(58, 84, 44, 0.55)';
    ctx.lineWidth = 1.5;
    for (let stripe = -2; stripe <= 2; stripe += 1) {
      ctx.beginPath();
      ctx.ellipse(0, melonY, melonRadius * 1.2 * (0.28 + Math.abs(stripe) * 0.16), melonRadius * 0.96, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (stage === 3) {
      const glint = 0.5 + Math.sin(time * 2.2) * 0.25;
      ctx.fillStyle = `rgba(255, 225, 170, ${glint})`;
      ctx.beginPath();
      ctx.ellipse(-melonRadius * 0.35, melonY - melonRadius * 0.35, 6, 3.4, -0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 208, 141, 0.14)';
      ctx.beginPath();
      ctx.arc(0, melonY, 46, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawEmberroot(ctx, stage, crop, time) {
  const scale = [0.5, 0.78, 0.94, 1.04][stage];
  ctx.save();
  ctx.scale(scale, scale);
  const frondCount = stage === 0 ? 2 : stage === 1 ? 4 : 6;
  for (let index = 0; index < frondCount; index += 1) {
    const angle = -Math.PI * 0.85 + (index / Math.max(1, frondCount - 1)) * Math.PI * 0.7;
    const length = 20 + stage * 13 + (index % 2) * 5;
    const tipX = Math.cos(angle) * length;
    const tipY = -6 + Math.sin(angle) * length * 0.55;
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(tipX * 0.4, tipY * 1.5, tipX, tipY);
    ctx.stroke();
    drawLeaf(ctx, tipX * 0.82, tipY * 0.82, 14 + stage * 3, 7 + stage, angle + (index % 2 ? 0.5 : -0.5), crop.leaf, crop.leafDark);
  }

  // The bulb shoulders out of the soil; it blazes when ripe.
  const bulbRadius = stage === 0 ? 0 : stage === 1 ? 6 : stage === 2 ? 12 : 17;
  if (bulbRadius > 0) {
    const glow = ctx.createRadialGradient(0, -2, 3, 0, -2, bulbRadius * 2.6);
    glow.addColorStop(0, stage === 3 ? 'rgba(255, 176, 103, 0.5)' : 'rgba(242, 122, 69, 0.12)');
    glow.addColorStop(1, 'rgba(255, 176, 103, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -2, bulbRadius * 2.6, 0, Math.PI * 2);
    ctx.fill();

    const bulb = ctx.createLinearGradient(0, -bulbRadius * 1.4, 0, bulbRadius);
    bulb.addColorStop(0, stage === 3 ? '#ffc185' : '#d48254');
    bulb.addColorStop(0.6, stage === 3 ? crop.fruit : '#a65a3b');
    bulb.addColorStop(1, stage === 3 ? '#c94d2c' : '#6f3a29');
    ctx.fillStyle = bulb;
    ctx.beginPath();
    ctx.ellipse(0, -2, bulbRadius * 1.15, bulbRadius, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80, 34, 22, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (stage === 3) {
      for (let ember = 0; ember < 4; ember += 1) {
        const angle = time * 1.4 + ember * 1.6;
        const ex = Math.cos(angle) * (18 + ember * 4);
        const ey = -18 - Math.sin(angle * 1.3) * 16;
        ctx.fillStyle = `rgba(255, 196, 120, ${0.4 + Math.abs(Math.sin(time * 3 + ember)) * 0.5})`;
        ctx.beginPath();
        ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawGardenParticles(ctx, state, now, time) {
  for (const drop of state.droplets) {
    const alpha = clamp(1 - drop.age / drop.life, 0, 1);
    ctx.fillStyle = drop.moon ? `rgba(169, 244, 234, ${alpha})` : `rgba(126, 227, 216, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y, 1.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const spark of state.sparkles) {
    const alpha = clamp(1 - spark.age / spark.life, 0, 1);
    ctx.fillStyle = spark.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  for (const floater of state.floaters) {
    const age = (now - floater.born) / 1000;
    const progress = clamp(age / (floater.life / 1000), 0, 1);
    if (progress >= 1) continue;
    const alpha = 1 - easeOutCubic(progress);
    const y = floater.y - progress * 38;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${floater.size ?? 15}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(18, 25, 22, 0.85)';
    ctx.strokeText(floater.text, floater.x, y);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, y);
    ctx.restore();
  }

  // Water splashes on the bed being watered.
  if (state.pourBed !== null && now < state.pourUntil) {
    const bed = state.beds[state.pourBed];
    if (bed) {
      const splash = 0.55 + Math.sin(time * 8) * 0.2;
      ctx.strokeStyle = `rgba(126, 227, 216, ${splash})`;
      ctx.lineWidth = 2.4;
      for (let ring = 0; ring < 4; ring += 1) {
        ctx.beginPath();
        ctx.ellipse(bed.x + bed.w / 2, bed.y + bed.h * 0.66, 22 + ring * 18, 6 + ring * 3, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      // Droplets arc down onto the wet soil from the lip of the can.
      for (let index = 0; index < 7; index += 1) {
        const phase = (time * 0.9 + index * 0.14) % 1;
        const dropX = 770 - phase * 150 + Math.sin(index) * 6;
        const dropY = 560 + phase * 90;
        ctx.fillStyle = `rgba(169, 244, 234, ${0.85 - phase * 0.55})`;
        ctx.beginPath();
        ctx.ellipse(dropX, dropY, 2.4, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawWateringCan(ctx, state, now, time) {
  const { x, y, w, h } = { x: 700, y: 578, w: 150, h: 122 };
  const pouring = state.pourBed !== null && now < state.pourUntil;
  const tilt = pouring ? -0.16 : Math.sin(time * 1.4) * 0.015;
  const charged = state.canCharged;

  ctx.save();
  ctx.translate(x + 72, y + 82);
  ctx.rotate(tilt);
  ctx.translate(-72, -82);

  // Soft shadow and glow.
  ctx.fillStyle = 'rgba(5, 12, 9, 0.45)';
  ctx.beginPath();
  ctx.ellipse(76, 112, 62, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  if (charged) {
    const aura = ctx.createRadialGradient(64, 58, 8, 64, 58, 88);
    aura.addColorStop(0, 'rgba(126, 227, 216, 0.32)');
    aura.addColorStop(1, 'rgba(126, 227, 216, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(64, 58, 88, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spout.
  ctx.strokeStyle = '#2f8f8d';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(28, 50);
  ctx.quadraticCurveTo(-16, 34, -34, 6);
  ctx.stroke();
  ctx.strokeStyle = '#7ee3d8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(27, 48);
  ctx.quadraticCurveTo(-12, 33, -30, 7);
  ctx.stroke();
  ctx.fillStyle = '#c9873b';
  ctx.beginPath();
  ctx.ellipse(-34, 4, 8, 5.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3b65e';
  ctx.beginPath();
  ctx.ellipse(-36, 2, 4, 2.6, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Body.
  const body = ctx.createLinearGradient(20, 30, 100, 100);
  body.addColorStop(0, '#a4f2e7');
  body.addColorStop(0.35, '#63cdc6');
  body.addColorStop(1, '#2f8f8d');
  fillRoundedRect(ctx, 28, 26, 74, 72, 16, body);
  ctx.strokeStyle = '#1f6b6a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28 + 16, 26);
  ctx.arcTo(102, 26, 102, 98, 16);
  ctx.arcTo(102, 98, 28, 98, 16);
  ctx.arcTo(28, 98, 28, 26, 16);
  ctx.arcTo(28, 26, 102, 26, 16);
  ctx.stroke();

  // Brass bands and a moon rune.
  ctx.fillStyle = '#c9873b';
  ctx.fillRect(28, 44, 74, 4);
  ctx.fillRect(28, 82, 74, 4);
  ctx.strokeStyle = 'rgba(24, 82, 80, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(66, 63, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(236, 255, 251, 0.7)';
  ctx.beginPath();
  ctx.arc(65, 63, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Handle.
  ctx.strokeStyle = '#2f8f8d';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(66, 26, 24, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.strokeStyle = '#8fe3d9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(66, 26, 24, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Hands: two gloved grips on the handle and body.
  drawHand(ctx, 39, 56, -0.3);
  drawHand(ctx, 89, 66, 0.25);
  drawSleeve(ctx, 20, 70, -0.45);
  drawSleeve(ctx, 104, 86, 0.4);

  // Water level window.
  fillRoundedRect(ctx, 42, 54, 8, 26, 4, 'rgba(18, 62, 60, 0.55)');
  fillRoundedRect(ctx, 43, 62, 6, 17, 3, 'rgba(169, 244, 234, 0.85)');

  if (pouring) {
    // A short, bright pour from the spout.
    ctx.strokeStyle = 'rgba(169, 244, 234, 0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-36, 8);
    ctx.quadraticCurveTo(-52, 42, -58, 68);
    ctx.stroke();
    for (let drop = 0; drop < 4; drop += 1) {
      const phase = (time * 2 + drop * 0.25) % 1;
      ctx.fillStyle = `rgba(169, 244, 234, ${0.8 - phase * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(-58 - phase * 8, 68 + phase * 26, 2.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  // A small hand label so the can in hand is unmistakable.
  fillRoundedRect(ctx, x + 24, y - 6, 96, 19, 9, 'rgba(18, 32, 29, 0.78)');
  ctx.fillStyle = charged ? '#a9f4ea' : '#cfe8df';
  ctx.font = '700 9px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(charged ? 'MOONWATER IN HAND' : 'WATERING CAN', x + 72, y + 4);
}

function drawHand(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#d9a06a';
  fillRoundedRect(ctx, -11, -8, 24, 17, 8, '#d9a06a');
  ctx.fillStyle = 'rgba(140, 82, 45, 0.4)';
  ctx.fillRect(-8, -2, 17, 1.6);
  ctx.fillRect(-8, 2.4, 17, 1.6);
  ctx.restore();
}

function drawSleeve(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fillRoundedRect(ctx, -10, -12, 36, 24, 11, '#3f5f45');
  ctx.strokeStyle = 'rgba(27, 46, 32, 0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-7, -9, 29, 18);
  ctx.restore();
}
