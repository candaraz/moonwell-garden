// Moonwell Garden — tiny drawing helpers shared by the garden and the interface.

export function roundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function fillRoundedRect(ctx, x, y, width, height, radius, fillStyle) {
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = fillStyle;
  ctx.fill();
}

export function strokeRoundedRect(ctx, x, y, width, height, radius, strokeStyle, lineWidth = 1) {
  roundedRectPath(ctx, x, y, width, height, radius);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function drawCoin(ctx, x, y, radius, style = '#f3b65e') {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, radius * 0.15, x, y, radius);
  gradient.addColorStop(0, '#ffe6ab');
  gradient.addColorStop(0.55, style);
  gradient.addColorStop(1, '#b87833');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 55, 20, 0.55)';
  ctx.lineWidth = Math.max(1, radius * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#7a4a1d';
  ctx.font = `700 ${Math.round(radius * 1.25)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', x, y + radius * 0.06);
  ctx.restore();
}

export function drawDrop(ctx, x, y, radius, color = '#7ee3d8') {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - radius * 1.5);
  ctx.bezierCurveTo(x + radius, y - radius * 0.2, x + radius * 0.9, y + radius * 0.75, x, y + radius);
  ctx.bezierCurveTo(x - radius * 0.9, y + radius * 0.75, x - radius, y - radius * 0.2, x, y - radius * 1.5);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function seededRandom(seed) {
  let value = seed >>> 0;
  return function nextRandom() {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

export function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let offsetY = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + offsetY);
      line = word;
      offsetY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y + offsetY);
  return offsetY + lineHeight;
}
