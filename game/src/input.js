// Moonwell Garden — keyboard and mouse plumbing.
// The canvas is a fixed 1280x720 surface, so pointer coordinates map by a single ratio.

export function attachPointerTracking(canvas, handlers) {
  const toCanvas = (event) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * canvas.width,
      y: ((event.clientY - box.top) / box.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(event);
    handlers.onMove?.(point.x, point.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const point = toCanvas(event);
    handlers.onDown?.(point.x, point.y, event);
  });

  canvas.addEventListener('pointerleave', () => {
    handlers.onLeave?.();
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return { toCanvas };
}

export function attachKeyboardControls(onKey) {
  const names = new Set(['1', '2', '3', ' ', 'Enter', 'r', 'R', 'f', 'F', 'm', 'M', 'Escape']);
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (names.has(key)) {
      // Enter and Space would otherwise scroll the page or re-press a focused button.
      event.preventDefault();
    }
    onKey(key, event);
  });
}

export function pointerIsInside(region, x, y) {
  return Boolean(region) && x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h;
}

export function findRegionAt(regions, x, y) {
  for (let index = regions.length - 1; index >= 0; index -= 1) {
    if (pointerIsInside(regions[index], x, y)) return regions[index];
  }
  return null;
}
