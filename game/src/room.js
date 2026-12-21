// The room itself: one glasshouse frame, drawn procedurally on the
// 640x360 grid. Moonlight always falls from the upper left, so lit
// faces are top/left and shadow faces are bottom/right in every sprite.
import { PAL, STARS, VIEW_W, rect, outline, text } from './palette.js';

export const HOTSPOTS = [
  { id: 'flowers', x: 24, y: 84, w: 148, h: 52, label: 'Moonflower pots' },
  { id: 'cabinet', x: 28, y: 168, w: 140, h: 134, label: 'Seed cabinet - dial lock' },
  { id: 'chart', x: 224, y: 56, w: 112, h: 88, label: 'Watering chart' },
  { id: 'bench', x: 196, y: 196, w: 164, h: 106, label: 'Potting bench' },
  { id: 'cage', x: 378, y: 148, w: 96, h: 154, label: 'Tool cage - padlock' },
  { id: 'winch', x: 484, y: 150, w: 52, h: 64, label: 'Roof winch' },
  { id: 'door', x: 552, y: 62, w: 76, h: 240, label: 'Glass door - keypad' },
];

function drawSky(ctx, t) {
  rect(ctx, 0, 30, VIEW_W, 272, PAL.night0);
  for (const s of STARS) {
    const tw = ((t / 900 + s.x) % 2) < 1.4;
    rect(ctx, s.x, s.y, s.s, s.s, tw ? PAL.star : PAL.glass1);
  }
  // Moon, upper left: the one light source for the whole room.
  const mx = 196, my = 72;
  ctx.fillStyle = PAL.moonDim;
  ctx.beginPath(); ctx.arc(mx, my, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.moon;
  ctx.beginPath(); ctx.arc(mx - 3, my - 3, 18, 0, Math.PI * 2); ctx.fill();
  rect(ctx, mx - 10, my + 2, 6, 4, PAL.moonDim);
  rect(ctx, mx + 4, my - 10, 5, 4, PAL.moonDim);
  rect(ctx, mx + 1, my + 8, 7, 4, PAL.moonDim);
  // Distant rooftops and a water tower behind the glass.
  rect(ctx, 0, 252, 150, 50, PAL.night1);
  rect(ctx, 430, 262, 210, 40, PAL.night1);
  rect(ctx, 452, 196, 34, 66, PAL.night1);
  rect(ctx, 446, 186, 46, 12, PAL.night2);
  for (let i = 0; i < 14; i++) rect(ctx, 20 + i * 44, 266 + (i % 3) * 9, 5, 6, i % 4 ? PAL.brassLo : PAL.brassHi);
}

function drawGlasshouse(ctx, state) {
  // Glass panes with a diagonal sheen from the moon side.
  for (let x = 16; x < 624; x += 76) {
    rect(ctx, x, 38, 72, 264, 'rgba(34,53,92,0.52)');
    ctx.fillStyle = 'rgba(127,166,201,0.10)';
    ctx.beginPath();
    ctx.moveTo(x + 8, 302); ctx.lineTo(x + 44, 38); ctx.lineTo(x + 60, 38); ctx.lineTo(x + 24, 302);
    ctx.closePath(); ctx.fill();
  }
  for (let x = 12; x <= 628; x += 76) rect(ctx, x, 34, 5, 272, PAL.frame);
  rect(ctx, 12, 34, 616, 6, PAL.frame);
  rect(ctx, 12, 140, 616, 4, PAL.frameLo);
  rect(ctx, 12, 300, 616, 6, PAL.frame);
  // Roof shutter: slats slide away once the winch is cranked.
  const open = state.shutterOpen ? 1 : 0;
  const slide = Math.round(open * 132);
  rect(ctx, 236, 40, 168, 20, PAL.night2);
  for (let i = 0; i < 7; i++) {
    const sx = 240 + i * 24 - slide;
    if (sx > 228) rect(ctx, sx, 42, 18, 16, PAL.frameHi);
  }
  outline(ctx, 236, 40, 168, 20, PAL.ink);
}

function drawMoonbeam(ctx, state, t) {
  if (!state.shutterOpen) return;
  const sway = Math.round(Math.sin(t / 1600) * 3);
  ctx.fillStyle = 'rgba(244,234,208,0.24)';
  ctx.beginPath();
  ctx.moveTo(258 + sway, 58); ctx.lineTo(382 + sway, 58);
  ctx.lineTo(344 + sway, 252); ctx.lineTo(216 + sway, 252);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(244,234,208,0.15)';
  ctx.beginPath();
  ctx.moveTo(286 + sway, 58); ctx.lineTo(354 + sway, 58);
  ctx.lineTo(326 + sway, 252); ctx.lineTo(242 + sway, 252);
  ctx.closePath(); ctx.fill();
  // Dust motes drifting down the beam, integer pixels only.
  for (let i = 0; i < 16; i++) {
    const yy = 66 + ((i * 37 + Math.floor(t / 60)) % 180);
    const xx = 252 + ((i * 53) % 110) - Math.floor((yy - 58) / 6) + sway;
    rect(ctx, xx, yy, 2, 2, PAL.moon);
  }
}

function drawFloor(ctx) {
  rect(ctx, 0, 302, VIEW_W, 28, PAL.floor0);
  for (let x = 0; x < VIEW_W; x += 40) {
    rect(ctx, x, 302, 38, 12, PAL.floor1);
    rect(ctx, x + 20, 316, 38, 12, PAL.floor1);
  }
  rect(ctx, 0, 302, VIEW_W, 2, PAL.floorLine);
  // Puddle catching the moon, lower left.
  rect(ctx, 96, 318, 64, 5, PAL.glass1);
  rect(ctx, 112, 320, 30, 2, PAL.glassHi);
}

function drawPot(ctx, x, y, blooms, colour, hi, label) {
  // Leaves first, then the exact bloom count: this is the dial clue.
  for (let i = 0; i < 7; i++) {
    const lx = x + 4 + (i * 5) % 30;
    const ly = y - 16 - (i % 3) * 5;
    rect(ctx, lx, ly, 7, 5, i % 2 ? PAL.leaf1 : PAL.leaf0);
    rect(ctx, lx, ly, 7, 2, PAL.leaf2);
  }
  const spots = [[6, -26], [18, -32], [29, -24], [12, -20], [24, -36], [3, -34], [33, -32]];
  for (let i = 0; i < blooms; i++) {
    const [bx, by] = spots[i];
    rect(ctx, x + bx, y + by, 7, 7, colour);
    rect(ctx, x + bx + 1, y + by + 1, 3, 3, hi);
    rect(ctx, x + bx + 3, y + by + 3, 2, 2, PAL.brassHi);
  }
  rect(ctx, x + 2, y, 36, 6, PAL.potHi);
  rect(ctx, x + 5, y + 6, 30, 16, PAL.pot1);
  rect(ctx, x + 5, y + 6, 8, 16, PAL.potHi); // lit left face
  rect(ctx, x + 28, y + 6, 7, 16, PAL.pot0); // shadow right face
  outline(ctx, x + 2, y, 36, 22, PAL.ink);
  text(ctx, label, x + 20, y + 25, PAL.textDim, 7, 'center');
}

function drawFlowerShelf(ctx) {
  rect(ctx, 20, 136, 156, 6, PAL.frameHi);
  rect(ctx, 20, 136, 156, 2, PAL.brassLo);
  drawPot(ctx, 28, 112, 4, PAL.red, PAL.redHi, 'EMBER');
  drawPot(ctx, 78, 112, 1, PAL.white, PAL.moon, 'SNOW');
  drawPot(ctx, 128, 112, 7, PAL.violet, PAL.violetHi, 'VIOLET');
}

export function drawPadlock(ctx, x, y, open, scale = 1) {
  const w = 16 * scale, h = 13 * scale;
  ctx.strokeStyle = open ? PAL.leaf2 : PAL.ironHi;
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  if (open) ctx.arc(x + w / 2, y, w / 3, Math.PI * 1.05, Math.PI * 2.15);
  else ctx.arc(x + w / 2, y, w / 3, Math.PI, Math.PI * 2);
  ctx.stroke();
  rect(ctx, x, y, w, h, open ? PAL.leaf1 : PAL.brass);
  rect(ctx, x, y, w, 3 * scale, open ? PAL.leafHi : PAL.brassHi);
  outline(ctx, x, y, w, h, PAL.ink);
  rect(ctx, x + w / 2 - 1.5 * scale, y + 4 * scale, 3 * scale, 5 * scale, PAL.ink);
}

function drawCabinet(ctx, state) {
  const x = 28, y = 168, w = 140, h = 134;
  rect(ctx, x + 6, y + 8, w, h, 'rgba(0,0,0,0.35)'); // cast shadow, lower right
  rect(ctx, x, y, w, h, PAL.frame);
  rect(ctx, x, y, 10, h, PAL.frameHi);
  rect(ctx, x + w - 10, y, 10, h, PAL.frameLo);
  rect(ctx, x, y, w, 8, PAL.frameHi);
  // Two doors; the left one swings open after the dial is solved.
  const open = state.locks.cabinet;
  rect(ctx, x + 12, y + 16, 54, 104, open ? PAL.ink : PAL.frameLo);
  rect(ctx, x + 74, y + 16, 54, 104, PAL.frameLo);
  outline(ctx, x + 12, y + 16, 54, 104, PAL.ink);
  outline(ctx, x + 74, y + 16, 54, 104, PAL.ink);
  if (open) {
    // Seed packets inside, and the empty hook where the key hung.
    for (let i = 0; i < 3; i++) {
      rect(ctx, x + 18 + i * 16, y + 34, 12, 18, [PAL.paper, PAL.leaf2, PAL.violet][i]);
      rect(ctx, x + 18 + i * 16, y + 34, 12, 4, PAL.paperLo);
    }
    rect(ctx, x + 16, y + 66, 44, 3, PAL.frameHi);
    text(ctx, 'SEEDS', x + 39, y + 88, PAL.textDim, 7, 'center');
  } else {
    for (let i = 0; i < 3; i++) rect(ctx, x + 20 + i * 14, y + 30, 8, 26, PAL.glass0);
    text(ctx, 'SEED', x + 39, y + 88, PAL.textDim, 8, 'center');
    text(ctx, 'CABINET', x + 39, y + 99, PAL.textDim, 8, 'center');
  }
  // Three dial wheels on the right door: the lock you can read at a glance.
  for (let i = 0; i < 3; i++) {
    const dx = x + 82 + i * 16;
    rect(ctx, dx, y + 44, 13, 20, PAL.ironLo);
    rect(ctx, dx, y + 44, 13, 3, PAL.ironHi);
    outline(ctx, dx, y + 44, 13, 20, PAL.ink);
    text(ctx, String(state.dial[i]), dx + 6, y + 49, open ? PAL.glow : PAL.moon, 11, 'center');
  }
  drawPadlock(ctx, x + 92, y + 78, open);
  text(ctx, open ? 'OPEN' : 'DIAL LOCK', x + 100, y + 98, open ? PAL.glow : PAL.brassHi, 7, 'center');
}

function drawChart(ctx, state) {
  const x = 224, y = 56, w = 112, h = 88;
  rect(ctx, x + 4, y + 5, w, h, 'rgba(0,0,0,0.35)');
  rect(ctx, x, y, w, h, PAL.paper);
  rect(ctx, x, y, w, 5, PAL.paperLo);
  outline(ctx, x, y, w, h, PAL.ink);
  text(ctx, 'WATERING CHART', x + w / 2, y + 8, PAL.frameLo, 8, 'center');
  rect(ctx, x + 10, y + 20, w - 20, 1, PAL.paperLo);
  // Moon phases across the top.
  for (let i = 0; i < 5; i++) {
    const cx = x + 18 + i * 20, cy = y + 34;
    ctx.fillStyle = PAL.frameLo;
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
    if (i > 0) {
      ctx.fillStyle = PAL.paper;
      ctx.beginPath(); ctx.arc(cx - 7 + i * 3, cy, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  text(ctx, 'count the blooms', x + w / 2, y + 48, PAL.frameLo, 8, 'center');
  text(ctx, 'ember - snow - violet', x + w / 2, y + 59, PAL.frameLo, 8, 'center');
  text(ctx, state.locks.cabinet ? 'dial: solved' : 'the dial remembers', x + w / 2, y + 72, PAL.pot0, 7, 'center');
}

function drawBench(ctx, state, t) {
  const x = 196, y = 252;
  rect(ctx, x + 6, y + 8, 164, 42, 'rgba(0,0,0,0.35)');
  rect(ctx, x, y, 164, 10, PAL.frameHi);
  rect(ctx, x, y, 164, 3, PAL.brassLo);
  rect(ctx, x + 8, y + 10, 10, 40, PAL.frame);
  rect(ctx, x + 146, y + 10, 10, 40, PAL.frameLo);
  rect(ctx, x + 8, y + 34, 148, 6, PAL.frameLo);
  // Tools and a watering can on the bench.
  rect(ctx, x + 14, y - 14, 22, 14, PAL.iron);
  rect(ctx, x + 14, y - 14, 22, 4, PAL.ironHi);
  rect(ctx, x + 34, y - 10, 14, 3, PAL.ironLo);
  rect(ctx, x + 118, y - 8, 26, 8, PAL.pot1);
  rect(ctx, x + 122, y - 16, 4, 9, PAL.leaf1);
  rect(ctx, x + 132, y - 20, 4, 13, PAL.leaf2);
  // The great moonflower: broad leaves that catch the beam.
  const cx = 278, baseY = 252;
  rect(ctx, cx - 22, baseY - 18, 44, 18, PAL.pot1);
  rect(ctx, cx - 22, baseY - 18, 12, 18, PAL.potHi);
  outline(ctx, cx - 22, baseY - 18, 44, 18, PAL.ink);
  const sway = Math.round(Math.sin(t / 1400) * 2);
  const leaves = [[-46, -58], [-24, -76], [2, -84], [28, -70], [44, -48], [-8, -58]];
  leaves.forEach(([dx, dy], i) => {
    const lx = cx + dx + sway, ly = baseY + dy;
    ctx.strokeStyle = PAL.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 16);
    ctx.lineTo(lx + 15, ly + 14);
    ctx.stroke();
    rect(ctx, lx + 4, ly, 22, 16, i % 2 ? PAL.leaf1 : PAL.leaf0);
    rect(ctx, lx, ly + 4, 30, 9, i % 2 ? PAL.leaf1 : PAL.leaf0);
    rect(ctx, lx + 4, ly, 22, 5, state.shutterOpen ? PAL.leafHi : PAL.leaf2);
    rect(ctx, lx + 3, ly + 8, 24, 2, PAL.stem);
  });
  // One white bloom opens toward the moon.
  rect(ctx, cx - 6 + sway, baseY - 102, 14, 14, PAL.white);
  rect(ctx, cx - 2 + sway, baseY - 98, 6, 6, PAL.brassHi);
  if (state.shutterOpen) {
    // Phosphorescent digits bloom on four leaves, left to right.
    const digits = ['6', '2', '9', '3'];
    const spots = [[-40, -56], [-16, -74], [10, -82], [34, -66]];
    digits.forEach((d, i) => {
      const gx = cx + spots[i][0] + sway, gy = baseY + spots[i][1];
      rect(ctx, gx - 3, gy - 3, 18, 20, 'rgba(184,240,200,0.20)');
      text(ctx, d, gx + 6, gy, PAL.glow, 15, 'center');
    });
  }
}

function drawCage(ctx, state) {
  const x = 378, y = 148, w = 96, h = 154;
  rect(ctx, x + 6, y + 8, w, h, 'rgba(0,0,0,0.35)');
  rect(ctx, x, y, w, h, PAL.night1);
  // Tools silhouetted inside: shears, fork, and the crank on its hook.
  rect(ctx, x + 14, y + 34, 5, 52, PAL.ironLo);
  rect(ctx, x + 24, y + 34, 5, 52, PAL.ironLo);
  rect(ctx, x + 44, y + 30, 4, 58, PAL.frameHi);
  rect(ctx, x + 38, y + 26, 16, 6, PAL.iron);
  if (!state.locks.cage) {
    rect(ctx, x + 66, y + 44, 6, 26, PAL.brass);
    rect(ctx, x + 66, y + 64, 18, 6, PAL.brass);
    rect(ctx, x + 80, y + 64, 6, 14, PAL.frameHi);
    text(ctx, 'CRANK', x + 74, y + 86, PAL.brassHi, 7, 'center');
  }
  for (let bx = x + 6; bx < x + w - 4; bx += 12) rect(ctx, bx, y + 6, 4, h - 12, PAL.ironLo);
  for (let by = y + 18; by < y + h - 8; by += 34) rect(ctx, x + 4, by, w - 8, 3, PAL.ironLo);
  rect(ctx, x, y, w, 8, PAL.iron);
  rect(ctx, x, y, w, 3, PAL.ironHi);
  outline(ctx, x, y, w, h, PAL.ink);
  if (state.locks.cage) rect(ctx, x + w - 14, y + 10, 12, h - 20, 'rgba(20,26,46,0.55)');
  drawPadlock(ctx, x + w / 2 - 8, y + 104, state.locks.cage);
  text(ctx, state.locks.cage ? 'OPEN' : 'PADLOCK', x + w / 2, y + 126, state.locks.cage ? PAL.glow : PAL.brassHi, 7, 'center');
  text(ctx, 'TOOL CAGE', x + w / 2, y - 12, PAL.textDim, 7, 'center');
}

function drawWinch(ctx, state, t) {
  const x = 484, y = 150;
  rect(ctx, x, y, 52, 64, PAL.frame);
  rect(ctx, x, y, 52, 6, PAL.frameHi);
  outline(ctx, x, y, 52, 64, PAL.ink);
  const cx = x + 26, cy = y + 30;
  ctx.strokeStyle = PAL.ironHi;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.stroke();
  const ang = state.shutterOpen ? t / 900 : 0.6;
  for (let i = 0; i < 4; i++) {
    const a = ang + i * Math.PI / 2;
    rect(ctx, cx + Math.cos(a) * 13 - 2, cy + Math.sin(a) * 13 - 2, 5, 5, PAL.brass);
  }
  rect(ctx, cx - 3, cy - 3, 7, 7, PAL.brassHi);
  text(ctx, state.shutterOpen ? 'TURNED' : 'WINCH', cx, y + 50, state.shutterOpen ? PAL.glow : PAL.textDim, 7, 'center');
  // Telescope leaning beside the winch, aimed at the shutter.
  ctx.strokeStyle = PAL.brassLo;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(492, 262); ctx.lineTo(528, 216); ctx.stroke();
  ctx.strokeStyle = PAL.brassHi;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(492, 260); ctx.lineTo(526, 216); ctx.stroke();
  rect(ctx, 524, 208, 12, 10, PAL.brass);
  rect(ctx, 486, 262, 5, 40, PAL.frameLo);
  rect(ctx, 502, 262, 5, 40, PAL.frameLo);
}

function drawDoor(ctx, state, t) {
  const x = 556, y = 62, w = 72, h = 240;
  const open = state.locks.door;
  rect(ctx, x - 4, y - 6, w + 8, 8, PAL.frameHi);
  if (open) {
    // Dawn beyond the glass: the way out.
    rect(ctx, x, y, w, h, '#e8b06a');
    rect(ctx, x, y + 60, w, 60, '#d98a52');
    rect(ctx, x, y + 150, w, h - 150, '#7a9a52');
    ctx.fillStyle = '#fff3c8';
    ctx.beginPath(); ctx.arc(x + 36, y + 92, 17, 0, Math.PI * 2); ctx.fill();
    rect(ctx, x + w - 10, y, 10, h, PAL.glass1); // swung-open leaf edge
  } else {
    rect(ctx, x, y, w, h, PAL.glass0);
    ctx.fillStyle = 'rgba(127,166,201,0.14)';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h); ctx.lineTo(x + 40, y); ctx.lineTo(x + 54, y); ctx.lineTo(x + 22, y + h);
    ctx.closePath(); ctx.fill();
    rect(ctx, x + w / 2 - 2, y, 4, h, PAL.frame);
    rect(ctx, x, y + 78, w, 4, PAL.frame);
    rect(ctx, x, y + 158, w, 4, PAL.frame);
    // Condensation handprint, long forgotten.
    rect(ctx, x + 14, y + 96, 10, 12, 'rgba(223,233,255,0.20)');
    for (let i = 0; i < 4; i++) rect(ctx, x + 12 + i * 4, y + 88, 3, 9, 'rgba(223,233,255,0.20)');
  }
  outline(ctx, x, y, w, h, PAL.ink);
  // Keypad on the frame, readable even in the cover shot.
  const kx = 564, ky = 150;
  rect(ctx, kx, ky, 20, 42, PAL.ironLo);
  rect(ctx, kx, ky, 20, 4, PAL.ironHi);
  outline(ctx, kx, ky, 20, 42, PAL.ink);
  rect(ctx, kx + 3, ky + 6, 14, 7, open ? PAL.glow : PAL.night2);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const lit = !open && ((Math.floor(t / 700) + r * 3 + c) % 9 === 0);
      rect(ctx, kx + 3 + c * 5, ky + 16 + r * 7, 4, 5, lit ? PAL.brassHi : PAL.ironHi);
    }
  }
  drawPadlock(ctx, x + w / 2 - 8, y + 196, open);
  text(ctx, open ? 'ESCAPED' : 'KEYPAD DOOR', x + w / 2, y + 218, open ? PAL.ink : PAL.brassHi, 7, 'center');
}

function drawVines(ctx, t) {
  // Hanging vines frame the room and sell the depth layers.
  for (const vx of [18, 348, 470, 618]) {
    const sway = Math.round(Math.sin(t / 1800 + vx) * 2);
    for (let i = 0; i < 9; i++) {
      const yy = 40 + i * 13;
      rect(ctx, vx + sway + (i % 2) * 3, yy, 3, 13, PAL.stem);
      rect(ctx, vx + sway - 5 + (i % 2) * 8, yy + 5, 9, 6, i % 2 ? PAL.leaf1 : PAL.leaf2);
    }
  }
}

export function drawRoom(ctx, state, t) {
  drawSky(ctx, t);
  drawGlasshouse(ctx, state);
  drawMoonbeam(ctx, state, t);
  drawFloor(ctx);
  drawFlowerShelf(ctx);
  drawCabinet(ctx, state);
  drawChart(ctx, state);
  drawBench(ctx, state, t);
  drawCage(ctx, state);
  drawWinch(ctx, state, t);
  drawDoor(ctx, state, t);
  drawVines(ctx, t);
  // Hover / keyboard-focus frame: what matters catches the eye second.
  const active = HOTSPOTS.find((h) => h.id === (state.hoverId || state.focusId));
  if (active && !state.panel) {
    ctx.strokeStyle = PAL.brassHi;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(active.x + 0.5, active.y + 0.5, active.w - 1, active.h - 1);
    ctx.setLineDash([]);
    const labelW = active.label.length * 5 + 12;
    const lx = Math.min(Math.max(active.x, 8), VIEW_W - labelW - 8);
    rect(ctx, lx, Math.max(34, active.y - 18), labelW, 15, PAL.hudBg);
    outline(ctx, lx, Math.max(34, active.y - 18), labelW, 15, PAL.brassLo);
    text(ctx, active.label, lx + 6, Math.max(34, active.y - 18) + 4, PAL.text, 8);
  }
}

export function drawItemIcon(ctx, item, x, y) {
  if (item === 'key') {
    ctx.strokeStyle = PAL.brassHi;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x + 7, y + 9, 5, 0, Math.PI * 2); ctx.stroke();
    rect(ctx, x + 11, y + 8, 14, 3, PAL.brass);
    rect(ctx, x + 19, y + 11, 3, 5, PAL.brass);
    rect(ctx, x + 24, y + 11, 3, 4, PAL.brass);
  } else if (item === 'crank') {
    rect(ctx, x + 4, y + 8, 14, 4, PAL.brass);
    rect(ctx, x + 16, y + 8, 4, 10, PAL.brass);
    rect(ctx, x + 16, y + 16, 11, 5, PAL.frameHi);
    rect(ctx, x + 2, y + 6, 6, 8, PAL.ironHi);
  } else if (item === 'note') {
    rect(ctx, x + 5, y + 3, 18, 15, PAL.paper);
    outline(ctx, x + 5, y + 3, 18, 15, PAL.ink);
    rect(ctx, x + 8, y + 7, 12, 2, PAL.paperLo);
    rect(ctx, x + 8, y + 11, 9, 2, PAL.paperLo);
  }
}
