// Fixed pixel rules for The Night Greenhouse (GeekNews 38818 discipline):
// one logical grid, integer upscale, a locked palette, one light source.
export const VIEW_W = 640;
export const VIEW_H = 360;
export const SCALE = 2; // canvas backing store is exactly 1280x720
export const LIGHT_X = 90; // moonlight enters from the upper left, always
export const LIGHT_Y = 20;
export const HITSTOP_MS = 65; // medium unlock freeze
export const FINISHER_MS = 110; // final door freeze
export const HINT_STALL_MS = 25000; // hints only after the room stalls

// 38 colours, locked. Every sprite in the game is drawn from this table.
export const PAL = {
  ink: '#10131f',
  night0: '#141a2e',
  night1: '#1d2745',
  night2: '#2a3a63',
  glass0: '#22355c',
  glass1: '#33507f',
  glassHi: '#7fa6c9',
  moon: '#f4ead0',
  moonDim: '#cdbf9a',
  star: '#dfe9ff',
  frame: '#3a2c22',
  frameHi: '#5d4630',
  frameLo: '#241a12',
  floor0: '#2e2a33',
  floor1: '#3d3844',
  floorLine: '#232029',
  leaf0: '#1e4d33',
  leaf1: '#2e7048',
  leaf2: '#46a05e',
  leafHi: '#8fd47e',
  stem: '#173d28',
  pot0: '#8a4a2e',
  pot1: '#b06a3e',
  potHi: '#d08a52',
  soil: '#33241a',
  red: '#d94f5c',
  redHi: '#ff8a7a',
  white: '#f2ecdc',
  violet: '#9a6fd0',
  violetHi: '#c4a3ec',
  brass: '#c9a24a',
  brassHi: '#f0d27a',
  brassLo: '#8a6d2a',
  iron: '#6b7280',
  ironHi: '#a8b0bc',
  ironLo: '#3c4149',
  paper: '#e8dcb8',
  paperLo: '#c9b98a',
  glow: '#b8f0c8',
  warn: '#e05a4e',
  hudBg: '#141824',
  hudLine: '#3d4a6b',
  text: '#eef2e4',
  textDim: '#9fb0a8',
};

// Deterministic star field so every run renders the same sky.
export const STARS = (() => {
  const out = [];
  let seed = 4176293;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 90; i++) {
    out.push({ x: Math.floor(next() * VIEW_W), y: 34 + Math.floor(next() * 210), s: next() > 0.85 ? 2 : 1 });
  }
  return out;
})();

export function rect(ctx, x, y, w, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function outline(ctx, x, y, w, h, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
}

export function text(ctx, str, x, y, colour, size = 8, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillText(str, Math.round(x), Math.round(y));
}
