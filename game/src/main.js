// The Night Greenhouse: one locked glasshouse, three locks, one dawn.
// Puzzle chain: count blooms -> dial -> iron key -> cage -> crank ->
// roof shutter -> moonlight digits on leaves -> keypad -> escape.
import { PAL, VIEW_W, VIEW_H, SCALE, HITSTOP_MS, FINISHER_MS, HINT_STALL_MS, rect, outline, text } from './palette.js';
import { HOTSPOTS, drawRoom, drawItemIcon, drawPadlock } from './room.js';
import { panelButtons, drawPanel } from './panels.js';
import { ensureAudio, sfx } from './audio.js';

const DIAL_CODE = [4, 1, 7]; // ember, snow, violet bloom counts
const DOOR_CODE = '6293'; // digits the moonlight writes on the leaves

const canvas = document.getElementById('game');
canvas.width = VIEW_W * SCALE;
canvas.height = VIEW_H * SCALE;
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

function freshState() {
  return {
    locks: { cabinet: false, cage: false, door: false },
    shutterOpen: false,
    codeSeen: false,
    chartRead: false,
    items: [],
    dial: [0, 0, 0],
    keypad: '',
    panel: null,
    panelMsg: '',
    panelHot: null,
    hoverId: null,
    focusIdx: 1,
    focusId: HOTSPOTS[1].id,
    message: 'Locked in the glasshouse. The chart on the wall might help.',
    messageUntil: 0,
    startedAt: performance.now(),
    lastProgressAt: performance.now(),
    hintLevel: 0,
    particles: [],
    floaters: [],
    freezeUntil: 0,
    shakeUntil: 0,
    finalTime: '',
    won: false,
  };
}

let state = freshState();

function lockCount() {
  return Object.values(state.locks).filter(Boolean).length;
}

function objective() {
  if (state.won) return 'Out. Dawn, birds, wet grass.';
  if (!state.locks.cabinet) return state.chartRead
    ? 'Count the blooms: ember, snow, violet. Set the dial.'
    : 'Read the watering chart.';
  if (!state.locks.cage) return 'The iron key fits the tool cage padlock.';
  if (!state.shutterOpen) return 'Fit the crank to the roof winch and turn it.';
  if (!state.codeSeen) return 'Moonlight is writing on the moonflower leaves.';
  return 'Tell the keypad what the leaves showed: left to right.';
}

function say(msg, now) {
  state.message = msg;
  state.messageUntil = now + 5200;
}

function progress(now) {
  state.lastProgressAt = now;
  state.hintLevel = 0;
}

function burst(x, y, colours, n = 26, speed = 1) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
    const v = (0.4 + Math.random() * 1.1) * speed;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 0.7,
      life: 46 + Math.random() * 30,
      colour: colours[i % colours.length],
      size: Math.random() > 0.6 ? 3 : 2,
    });
  }
}

function floater(x, y, str, colour = PAL.brassHi) {
  state.floaters.push({ x, y, str, colour, life: 80 });
}

function unlock(which, x, y, now, finisher = false) {
  state.locks[which] = true;
  state.freezeUntil = now + (finisher ? FINISHER_MS : HITSTOP_MS);
  burst(x, y, [PAL.brassHi, PAL.glow, PAL.white, PAL.leafHi], finisher ? 60 : 34, finisher ? 1.5 : 1);
  floater(x, y - 26, finisher ? 'ESCAPED!' : 'UNLOCKED', PAL.glow);
  progress(now);
}

function give(item, x, y, now) {
  if (!state.items.includes(item)) state.items.push(item);
  floater(x, y - 14, item === 'key' ? '+ IRON KEY' : '+ CRANK HANDLE', PAL.moon);
  sfx.pickup();
  progress(now);
}

function tryDial(now) {
  if (state.dial.every((d, i) => d === DIAL_CODE[i])) {
    state.panel = null;
    state.panelMsg = '';
    sfx.unlock();
    unlock('cabinet', 98, 230, now);
    give('key', 98, 210, now);
    say('The dial clicks home. Inside: seed packets and an iron key.', now);
  } else {
    sfx.denied();
    state.shakeUntil = now + 220;
    state.panelMsg = 'The dial resists. Count again: ember, snow, violet.';
  }
}

function tryKeypad(now) {
  if (state.keypad === DOOR_CODE) {
    state.panel = 'win';
    state.won = true;
    const secs = Math.floor((now - state.startedAt) / 1000);
    state.finalTime = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    sfx.escape();
    unlock('door', 592, 200, now, true);
    say('The keypad sings. Dawn pours through the glass door.', now);
  } else {
    sfx.denied();
    state.shakeUntil = now + 220;
    state.panelMsg = state.codeSeen
      ? 'Wrong. The leaves said it left to right.'
      : 'Wrong. Four digits, and the room has not shown them yet.';
    state.keypad = '';
  }
}

function activate(id, now) {
  ensureAudio();
  if (state.won && state.panel !== 'win') return;
  if (id === 'flowers') {
    sfx.click();
    say('Ember blooms: four. Snow: one. Violet: seven. In that order...', now);
    burst(98, 92, [PAL.redHi, PAL.white, PAL.violetHi], 14, 0.6);
  } else if (id === 'chart') {
    sfx.click();
    state.chartRead = true;
    state.panel = 'note';
    progress(now);
  } else if (id === 'cabinet') {
    if (state.locks.cabinet) {
      sfx.click();
      say('Seed packets, twine, and an empty hook. The key is yours.', now);
    } else {
      sfx.click();
      state.panel = 'dial';
      state.panelMsg = '';
    }
  } else if (id === 'bench') {
    sfx.click();
    if (state.shutterOpen) {
      state.codeSeen = true;
      sfx.shimmer();
      say('Glowing on the leaves, left to right: 6 - 2 - 9 - 3.', now);
      progress(now);
    } else {
      say('The great moonflower, asleep. It wants moonlight, badly.', now);
    }
  } else if (id === 'cage') {
    if (state.locks.cage) {
      say('Shears, a fork, and the empty crank hook.', now);
    } else if (state.items.includes('key')) {
      sfx.unlock();
      unlock('cage', 426, 230, now);
      give('crank', 426, 205, now);
      say('The padlock drops. The crank handle is yours.', now);
    } else {
      sfx.denied();
      state.shakeUntil = now + 180;
      say('Padlocked. Something small and iron would open it.', now);
    }
  } else if (id === 'winch') {
    if (state.shutterOpen) {
      say('The shutter stands open. Moonlight does the rest.', now);
    } else if (state.items.includes('crank')) {
      sfx.crank();
      state.shutterOpen = true;
      state.codeSeen = true;
      state.freezeUntil = now + HITSTOP_MS;
      burst(320, 70, [PAL.moon, PAL.glow, PAL.white], 40, 1.1);
      floater(320, 86, 'MOONLIGHT!', PAL.moon);
      setTimeout(() => sfx.shimmer(), 650);
      say('The shutter grinds open. Light writes on the moonflower: 6-2-9-3.', now);
      progress(now);
    } else {
      sfx.denied();
      state.shakeUntil = now + 180;
      say('A winch with no handle. The socket is crank-shaped.', now);
    }
  } else if (id === 'door') {
    if (state.locks.door) {
      state.panel = 'win';
    } else {
      sfx.click();
      state.panel = 'keypad';
      state.keypad = '';
      state.panelMsg = '';
    }
  }
}

function panelAction(id, now) {
  ensureAudio();
  if (id === 'close') {
    state.panel = null;
    sfx.click();
    return;
  }
  if (id === 'again') {
    state = freshState();
    sfx.click();
    return;
  }
  if (id.startsWith('dial-up-') || id.startsWith('dial-down-')) {
    const i = Number(id.slice(-1));
    const dir = id.startsWith('dial-up-') ? 1 : 9;
    state.dial[i] = (state.dial[i] + dir) % 10;
    state.panelMsg = '';
    sfx.dialTick();
    return;
  }
  if (id === 'dial-try') { tryDial(now); return; }
  if (id.startsWith('key-')) {
    const k = id.slice(4);
    if (k === 'C') {
      state.keypad = '';
      sfx.click();
    } else if (k === 'OK') {
      if (state.keypad.length === 4) tryKeypad(now);
      else { sfx.denied(); state.panelMsg = 'Four digits first.'; }
    } else if (state.keypad.length < 4) {
      state.keypad += k;
      state.panelMsg = '';
      sfx.keyBeep();
      if (state.keypad.length === 4) tryKeypad(now);
    }
  }
}

const HINTS = [
  'Hint: the chart names an order - ember, snow, violet.',
  'Hint: count each pot\'s blooms and set the cabinet dial.',
  'Hint: the iron key opens the cage; the crank opens the roof.',
  'Hint: after the shutter opens, read the glowing leaves.',
  'Hint: the keypad wants the leaf digits, left to right.',
];

function askHint(now) {
  ensureAudio();
  if (now - state.lastProgressAt < HINT_STALL_MS && state.hintLevel === 0) {
    say('The room is still talking. Keep looking a moment.', now);
    sfx.click();
    return;
  }
  const stage = !state.locks.cabinet ? Math.min(1 + state.hintLevel, 1)
    : !state.locks.cage || !state.shutterOpen ? 2
    : !state.codeSeen ? 3 : 4;
  say(HINTS[Math.min(stage, HINTS.length - 1)], now);
  state.hintLevel += 1;
  sfx.shimmer();
}

// ---- input -------------------------------------------------------------
function toLogical(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) / r.width * VIEW_W,
    y: (ev.clientY - r.top) / r.height * VIEW_H,
  };
}

canvas.addEventListener('pointermove', (ev) => {
  const p = toLogical(ev);
  if (state.panel) {
    const b = panelButtons(state).find((bb) => p.x >= bb.x && p.x < bb.x + bb.w && p.y >= bb.y && p.y < bb.y + bb.h);
    state.panelHot = b ? b.id : null;
    canvas.style.cursor = b ? 'pointer' : 'default';
    return;
  }
  const h = HOTSPOTS.find((hh) => p.x >= hh.x && p.x < hh.x + hh.w && p.y >= hh.y && p.y < hh.y + hh.h);
  const next = h ? h.id : null;
  if (next && next !== state.hoverId) sfx.hover();
  state.hoverId = next;
  canvas.style.cursor = h ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (ev) => {
  const now = performance.now();
  const p = toLogical(ev);
  ensureAudio();
  if (state.panel) {
    if (state.panel === 'note') { state.panel = null; sfx.click(); return; }
    const b = panelButtons(state).find((bb) => p.x >= bb.x && p.x < bb.x + bb.w && p.y >= bb.y && p.y < bb.y + bb.h);
    if (b) panelAction(b.id, now);
    return;
  }
  if (p.y >= 330 && p.x >= 556) { askHint(now); return; } // hint button
  const h = HOTSPOTS.find((hh) => p.x >= hh.x && p.x < hh.x + hh.w && p.y >= hh.y && p.y < hh.y + hh.h);
  if (h) {
    state.focusId = h.id;
    state.focusIdx = HOTSPOTS.indexOf(h);
    activate(h.id, now);
  }
});

window.addEventListener('keydown', (ev) => {
  const now = performance.now();
  const key = ev.key;
  if (['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(key)) ev.preventDefault();
  ensureAudio();
  if (state.panel) {
    if (key === 'Escape' || key === 'x' || key === 'X') { state.panel = null; return; }
    if (state.panel === 'note') { state.panel = null; return; }
    if (state.panel === 'win' && (key === 'Enter' || key === ' ')) { panelAction('again', now); return; }
    if (state.panel === 'dial') {
      if (key >= '0' && key <= '9') {
        // Type digits straight into the three wheels, left to right.
        const slot = state.dialTyped || 0;
        state.dial[slot] = Number(key);
        state.dialTyped = (slot + 1) % 3;
        sfx.dialTick();
      } else if (key === 'Enter') tryDial(now);
      else if (key === 'ArrowUp') panelAction('dial-up-0', now);
      else if (key === 'ArrowDown') panelAction('dial-down-0', now);
      return;
    }
    if (state.panel === 'keypad') {
      if (key >= '0' && key <= '9') panelAction(`key-${key}`, now);
      else if (key === 'Backspace' || key === 'c' || key === 'C') panelAction('key-C', now);
      else if (key === 'Enter') panelAction('key-OK', now);
      return;
    }
    return;
  }
  if (key === 'Tab' || key === 'ArrowRight' || key === 'ArrowDown') {
    state.focusIdx = (state.focusIdx + 1) % HOTSPOTS.length;
  } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
    state.focusIdx = (state.focusIdx + HOTSPOTS.length - 1) % HOTSPOTS.length;
  } else if (key === 'Enter' || key === 'e' || key === 'E' || key === ' ') {
    activate(HOTSPOTS[state.focusIdx].id, now);
    return;
  } else if (key === 'h' || key === 'H') {
    askHint(now);
    return;
  } else {
    return;
  }
  state.focusId = HOTSPOTS[state.focusIdx].id;
  state.hoverId = null;
  sfx.hover();
});

// ---- HUD + inventory ---------------------------------------------------
function drawHud(now) {
  rect(ctx, 0, 0, VIEW_W, 30, PAL.hudBg);
  rect(ctx, 0, 29, VIEW_W, 1, PAL.hudLine);
  text(ctx, 'THE NIGHT GREENHOUSE', 10, 6, PAL.moon, 11);
  text(ctx, objective(), 10, 19, PAL.textDim, 8);
  const secs = Math.floor(((state.won ? state.startedAt + 0 : now) - state.startedAt) / 1000);
  const clock = state.won ? state.finalTime
    : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  text(ctx, clock, 470, 8, PAL.text, 13, 'center');
  text(ctx, 'TIME', 470, 21, PAL.textDim, 7, 'center');
  // Three lock pips, readable in the cover shot.
  const names = ['DIAL', 'CAGE', 'DOOR'];
  const keys = ['cabinet', 'cage', 'door'];
  keys.forEach((k, i) => {
    const x = 524 + i * 40;
    drawPadlock(ctx, x + 6, 6, state.locks[k], 0.85);
    text(ctx, names[i], x + 13, 21, state.locks[k] ? PAL.glow : PAL.textDim, 7, 'center');
  });
}

function drawInventory(now) {
  rect(ctx, 0, 330, VIEW_W, 30, PAL.hudBg);
  rect(ctx, 0, 330, VIEW_W, 1, PAL.hudLine);
  text(ctx, 'FOUND', 10, 341, PAL.textDim, 8);
  const slots = ['key', 'crank', 'note'];
  slots.forEach((item, i) => {
    const x = 52 + i * 46;
    rect(ctx, x, 334, 40, 22, PAL.night1);
    outline(ctx, x, 334, 40, 22, state.items.includes(item) ? PAL.brassLo : PAL.hudLine);
    if (state.items.includes(item) || (item === 'note' && state.chartRead)) {
      drawItemIcon(ctx, item, x + 5, 337);
    } else {
      text(ctx, '?', x + 20, 339, PAL.hudLine, 11, 'center');
    }
  });
  // Message line: the room answers every action at once.
  const rawMsg = now < state.messageUntil || state.won ? state.message : objective();
  const msg = rawMsg.length > 60 ? rawMsg.slice(0, 59) + '…' : rawMsg;
  text(ctx, msg, 200, 341, PAL.text, 9);
  // Hint button glows only once the room has stalled.
  const stalled = now - state.lastProgressAt >= HINT_STALL_MS && !state.won;
  rect(ctx, 560, 334, 72, 22, stalled ? PAL.brassLo : PAL.night2);
  outline(ctx, 560, 334, 72, 22, stalled ? PAL.brassHi : PAL.hudLine);
  text(ctx, 'HINT [H]', 596, 341, stalled ? PAL.ink : PAL.textDim, 9, 'center');
}

function drawFx() {
  for (const p of state.particles) {
    rect(ctx, p.x, p.y, p.size, p.size, p.colour);
  }
  for (const f of state.floaters) {
    text(ctx, f.str, f.x, f.y, f.colour, 11, 'center');
  }
}

function stepFx() {
  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.03;
    p.life -= 1;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) {
    f.y -= 0.45;
    f.life -= 1;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}

// Screenshot presets: real states of the same game, for the cover set.
// ?shot=1 cover (beam lit, two locks open), 2 dial, 3 keypad, 4 dawn.
function applyShotPreset() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return;
  const now = performance.now();
  state.chartRead = true;
  state.focusId = null;
  state.hoverId = null;
  state.startedAt = now - 154000;
  state.lastProgressAt = now;
  if (shot === '1') {
    state.locks.cabinet = true;
    state.locks.cage = true;
    state.items = ['key', 'crank'];
    state.dial = [...DIAL_CODE];
    state.shutterOpen = true;
    state.codeSeen = true;
    say('Moonlight writes on the leaves: 6 - 2 - 9 - 3.', now + 60000);
    burst(278, 190, [PAL.glow, PAL.moon, PAL.brassHi], 22, 0.7);
  } else if (shot === '2') {
    state.dial = [4, 1, 0];
    state.panel = 'dial';
    say('Count the blooms: ember, snow, violet.', now + 60000);
  } else if (shot === '3') {
    state.locks.cabinet = true;
    state.locks.cage = true;
    state.items = ['key', 'crank'];
    state.dial = [...DIAL_CODE];
    state.shutterOpen = true;
    state.codeSeen = true;
    state.keypad = '62';
    state.panel = 'keypad';
    say('Tell the keypad what the leaves showed.', now + 60000);
  } else if (shot === '4') {
    state.locks = { cabinet: true, cage: true, door: true };
    state.items = ['key', 'crank'];
    state.dial = [...DIAL_CODE];
    state.shutterOpen = true;
    state.codeSeen = true;
    state.won = true;
    state.finalTime = '2:34';
    state.panel = 'win';
    say('The keypad sings. Dawn pours through the glass door.', now + 60000);
    burst(592, 180, [PAL.brassHi, PAL.glow, PAL.white], 36, 1.1);
  }
}
applyShotPreset();

function frame(now) {
  const frozen = now < state.freezeUntil;
  ctx.save();
  ctx.scale(SCALE, SCALE);
  if (now < state.shakeUntil) {
    ctx.translate(Math.round(Math.sin(now / 18) * 2), 0);
  }
  drawRoom(ctx, state, frozen ? state.freezeUntil : now);
  drawHud(now);
  drawInventory(now);
  drawFx();
  drawPanel(ctx, state);
  ctx.restore();
  if (!frozen) stepFx();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
