// Close-up panels: the dial, the keypad, the chart, and the dawn.
// Each panel exposes its buttons so mouse and keyboard share one path.
import { PAL, rect, outline, text } from './palette.js';
import { drawPadlock } from './room.js';

export const PANEL = { x: 168, y: 64, w: 304, h: 232 };

function frame(ctx, title) {
  rect(ctx, 0, 30, 640, 300, 'rgba(10,13,24,0.62)');
  rect(ctx, PANEL.x + 6, PANEL.y + 8, PANEL.w, PANEL.h, 'rgba(0,0,0,0.45)');
  rect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, PAL.hudBg);
  rect(ctx, PANEL.x, PANEL.y, PANEL.w, 26, PAL.night2);
  rect(ctx, PANEL.x, PANEL.y, PANEL.w, 3, PAL.brassLo);
  outline(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, PAL.brassLo);
  text(ctx, title, PANEL.x + 14, PANEL.y + 8, PAL.moon, 11);
  text(ctx, 'ESC / X  close', PANEL.x + PANEL.w - 10, PANEL.y + 9, PAL.textDim, 8, 'right');
}

function button(ctx, b, label, hot) {
  rect(ctx, b.x, b.y, b.w, b.h, hot ? PAL.brassLo : PAL.night2);
  rect(ctx, b.x, b.y, b.w, 3, hot ? PAL.brassHi : PAL.hudLine);
  outline(ctx, b.x, b.y, b.w, b.h, PAL.ink);
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 - 6, hot ? PAL.ink : PAL.text, 12, 'center');
}

export function panelButtons(state) {
  const { x, y } = PANEL;
  const out = [{ id: 'close', x: x + PANEL.w - 34, y: y + 2, w: 30, h: 22 }];
  if (state.panel === 'dial') {
    for (let i = 0; i < 3; i++) {
      const wx = x + 62 + i * 68;
      out.push({ id: `dial-up-${i}`, x: wx, y: y + 62, w: 48, h: 26 });
      out.push({ id: `dial-down-${i}`, x: wx, y: y + 146, w: 48, h: 26 });
    }
    out.push({ id: 'dial-try', x: x + 92, y: y + 188, w: 120, h: 30 });
  } else if (state.panel === 'keypad') {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'];
    keys.forEach((k, i) => {
      out.push({
        id: `key-${k}`,
        x: x + 82 + (i % 3) * 50,
        y: y + 104 + Math.floor(i / 3) * 34,
        w: 42, h: 28,
      });
    });
  } else if (state.panel === 'win') {
    out.push({ id: 'again', x: x + 92, y: y + 184, w: 120, h: 32 });
  }
  return out;
}

function drawDial(ctx, state) {
  frame(ctx, 'SEED CABINET - THREE DIALS');
  const { x, y } = PANEL;
  text(ctx, 'The chart said: count the blooms.', x + PANEL.w / 2, y + 38, PAL.textDim, 9, 'center');
  for (let i = 0; i < 3; i++) {
    const wx = x + 62 + i * 68;
    const names = ['EMBER', 'SNOW', 'VIOLET'];
    const cols = [PAL.red, PAL.white, PAL.violet];
    rect(ctx, wx + 14, y + 52, 20, 8, cols[i]);
    text(ctx, names[i], wx + 24, y + 180 - 6, PAL.textDim, 7, 'center');
    button(ctx, { x: wx, y: y + 62, w: 48, h: 26 }, '+', state.panelHot === `dial-up-${i}`);
    rect(ctx, wx, y + 92, 48, 50, PAL.ironLo);
    rect(ctx, wx, y + 92, 48, 6, PAL.ironHi);
    outline(ctx, wx, y + 92, 48, 50, PAL.ink);
    text(ctx, String((state.dial[i] + 9) % 10), wx + 24, y + 96, PAL.textDim, 10, 'center');
    text(ctx, String(state.dial[i]), wx + 24, y + 108, PAL.moon, 22, 'center');
    text(ctx, String((state.dial[i] + 1) % 10), wx + 24, y + 130, PAL.textDim, 10, 'center');
    button(ctx, { x: wx, y: y + 146, w: 48, h: 26 }, '-', state.panelHot === `dial-down-${i}`);
  }
  button(ctx, { x: x + 92, y: y + 188, w: 120, h: 30 }, 'TRY THE DIAL', state.panelHot === 'dial-try');
  if (state.panelMsg) text(ctx, state.panelMsg, x + PANEL.w / 2, y + 222 - 8, PAL.warn, 8, 'center');
}

function drawKeypad(ctx, state) {
  frame(ctx, 'GLASS DOOR - KEYPAD');
  const { x, y } = PANEL;
  text(ctx, state.codeSeen
    ? 'Moonlight wrote four digits on the leaves.'
    : 'Four digits. The room must know them.', x + PANEL.w / 2, y + 38, PAL.textDim, 9, 'center');
  // Entry display: filled slots glow, empty slots wait.
  for (let i = 0; i < 4; i++) {
    const sx = x + 96 + i * 30;
    rect(ctx, sx, y + 58, 24, 32, PAL.ink);
    outline(ctx, sx, y + 58, 24, 32, PAL.hudLine);
    const ch = state.keypad[i];
    text(ctx, ch === undefined ? '-' : ch, sx + 12, y + 65, ch === undefined ? PAL.textDim : PAL.glow, 18, 'center');
  }
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'];
  keys.forEach((k, i) => {
    button(ctx, {
      x: x + 82 + (i % 3) * 50,
      y: y + 104 + Math.floor(i / 3) * 34,
      w: 42, h: 28,
    }, k, state.panelHot === `key-${k}`);
  });
  drawPadlock(ctx, x + 30, y + 120, false, 1.4);
  drawPadlock(ctx, x + PANEL.w - 54, y + 120, false, 1.4);
  if (state.panelMsg) text(ctx, state.panelMsg, x + PANEL.w / 2, y + 222 - 8, PAL.warn, 8, 'center');
}

function drawNote(ctx, state) {
  frame(ctx, 'WATERING CHART');
  const { x, y } = PANEL;
  rect(ctx, x + 34, y + 40, PANEL.w - 68, 150, PAL.paper);
  outline(ctx, x + 34, y + 40, PANEL.w - 68, 150, PAL.ink);
  const lines = [
    'Keeper, if the door locks you in again:',
    '',
    '1. Count the blooms, ember-snow-violet.',
    '   The seed cabinet dial remembers.',
    '2. The cage key sleeps with the seeds.',
    '3. Crank the roof open. Moonlight',
    '   writes on the great moonflower.',
    '4. Read the leaves, left to right,',
    '   and tell the door what you saw.',
    '',
    'Water everything before you leave.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, x + 48, y + 50 + i * 13, PAL.frameLo, 9);
  });
  text(ctx, 'click anywhere to put it back', x + PANEL.w / 2, y + 204, PAL.textDim, 8, 'center');
}

function drawWin(ctx, state) {
  frame(ctx, 'DAWN - YOU ARE OUT');
  const { x, y } = PANEL;
  // Sunrise strip across the panel.
  rect(ctx, x + 24, y + 44, PANEL.w - 48, 84, '#d98a52');
  rect(ctx, x + 24, y + 44, PANEL.w - 48, 30, '#e8b06a');
  ctx.fillStyle = '#fff3c8';
  ctx.beginPath(); ctx.arc(x + PANEL.w / 2, y + 104, 24, 0, Math.PI * 2); ctx.fill();
  rect(ctx, x + 24, y + 112, PANEL.w - 48, 16, '#7a9a52');
  for (let i = 0; i < 9; i++) rect(ctx, x + 36 + i * 28, y + 104 - (i % 3) * 4, 6, 10, PAL.leaf1);
  outline(ctx, x + 24, y + 44, PANEL.w - 48, 84, PAL.ink);
  text(ctx, 'The glasshouse exhales. Birds, somewhere.', x + PANEL.w / 2, y + 140, PAL.text, 10, 'center');
  text(ctx, `Escaped in ${state.finalTime}  -  locks 3/3`, x + PANEL.w / 2, y + 158, PAL.brassHi, 11, 'center');
  button(ctx, { x: x + 92, y: y + 184, w: 120, h: 32 }, 'PLAY AGAIN', state.panelHot === 'again');
}

export function drawPanel(ctx, state) {
  if (!state.panel) return;
  if (state.panel === 'dial') drawDial(ctx, state);
  else if (state.panel === 'keypad') drawKeypad(ctx, state);
  else if (state.panel === 'note') drawNote(ctx, state);
  else if (state.panel === 'win') drawWin(ctx, state);
}
