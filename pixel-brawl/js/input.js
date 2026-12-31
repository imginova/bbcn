/* =====================================================================
   input.js: the keyboard and gamepad, turned into the player's controls.

   Keys are remembered in `keysDown` as they're pressed and released.
   Once per frame, readPlayerInput() turns them into the same shape of
   controls a CPU fills in (f.in: x, y, jump, attack, special, shield,
   grab, smash, run, taunt).

   Two keyboard layouts work at the same time:
     WASD + Space (jump), J (attack), K (special), L (shield), I (grab), U (smash)
     Arrows + C (jump), Z (attack), X (special), V (shield), B (grab), Shift (smash)
   Running: tap a direction twice quickly and keep holding it.
   Smash attacks: hold U or Shift, or press a direction and Attack together.
   ===================================================================== */

const keysDown = new Set();
// When each direction was last pressed (in game frames), for double taps and smash taps.
const tapTime = { left: -99, right: -99, up: -99, down: -99 };
let lastTapDir = null, runHeld = false;

const KEYMAP = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
  jump: ['Space', 'KeyC'], attack: ['KeyJ', 'KeyZ'], special: ['KeyK', 'KeyX'], shield: ['KeyL', 'KeyV'],
  grab: ['KeyI', 'KeyB'], smash: ['KeyU', 'ShiftLeft', 'ShiftRight'], taunt: ['KeyT'],
};
const held = name => KEYMAP[name].some(k => keysDown.has(k));
const GAME_KEYS = new Set(Object.values(KEYMAP).flat());

window.addEventListener('keydown', e => {
  sfx.unlock();
  if (e.repeat) { if (GAME_KEYS.has(e.code) && currentScreen === 'fight') e.preventDefault(); return; }
  // Taps of a direction (for running and smash attacks).
  for (const dir of ['left', 'right', 'up', 'down']) {
    if (KEYMAP[dir].includes(e.code)) {
      const now = G ? G.t : 0;
      if ((dir === 'left' || dir === 'right') && lastTapDir === dir && now - tapTime[dir] < 16) runHeld = true;
      tapTime[dir] = now;
      lastTapDir = dir;
    }
  }
  keysDown.add(e.code);
  if (currentScreen === 'fight') {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (e.code === 'KeyP' || e.code === 'Escape') { setPaused(!paused); e.preventDefault(); }
    if (e.code === 'KeyM') { sfx.setMuted(!sfx.muted); updateSoundButton(); }
  } else {
    menuKey(e);
  }
});
window.addEventListener('keyup', e => {
  keysDown.delete(e.code);
  if (KEYMAP.left.includes(e.code) || KEYMAP.right.includes(e.code)) {
    if (!held('left') && !held('right')) runHeld = false;
  }
});
// Letting go of the window (switching tabs) lets go of every key, so nothing gets stuck.
window.addEventListener('blur', () => { keysDown.clear(); runHeld = false; if (currentScreen === 'fight' && !paused && G && !G.over) setPaused(true); });

// Gamepad: the browser's Gamepad API. Standard layout: A=0 B=1 X=2 Y=3, LB=4 RB=5 LT=6 RT=7, start=9, d-pad 12-15.
function readPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) if (p && p.connected) return p;
  return null;
}
const padPrev = { cx: 0, cy: 0 };

// The player's controls for this frame.
function readPlayerInput(f) {
  const i = blankInput();
  let x = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
  let y = (held('down') ? 1 : 0) - (held('up') ? 1 : 0);
  i.jump = held('jump');
  i.attack = held('attack');
  i.special = held('special');
  i.shield = held('shield');
  i.grab = held('grab');
  i.taunt = held('taunt');
  // A smash: the smash key, or a direction pressed in the last 5 frames together with Attack.
  const recent = d => G.t - tapTime[d] <= 5;
  i.smash = held('smash') || (x > 0 && recent('right')) || (x < 0 && recent('left')) || (y < 0 && recent('up')) || (y > 0 && recent('down'));
  // Run: tap the direction twice (holding it just walks, so tilts stay easy to do).
  i.run = runHeld;

  const pad = readPad();
  if (pad) {
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    const dpx = (pad.buttons[15] && pad.buttons[15].pressed ? 1 : 0) - (pad.buttons[14] && pad.buttons[14].pressed ? 1 : 0);
    const dpy = (pad.buttons[13] && pad.buttons[13].pressed ? 1 : 0);
    const px = Math.abs(ax) > 0.25 ? ax : dpx, py = Math.abs(ay) > 0.25 ? ay : dpy;
    if (px || py) { x = px; y = py; }
    if (Math.abs(ax) > 0.85) i.run = true;
    const b = n => !!(pad.buttons[n] && pad.buttons[n].pressed);
    i.attack = i.attack || b(0);
    i.special = i.special || b(1);
    i.jump = i.jump || b(2) || b(3);
    i.shield = i.shield || b(4) || b(6) || b(7);
    i.grab = i.grab || b(5);
    i.taunt = i.taunt || b(12);
    // Right stick = smash attacks in that direction.
    const cx = pad.axes[2] || 0, cy = pad.axes[3] || 0;
    if (Math.hypot(cx, cy) > 0.6) {
      const fresh = Math.hypot(padPrev.cx, padPrev.cy) <= 0.6;
      if (Math.abs(cx) > Math.abs(cy)) { x = Math.sign(cx); y = 0; } else { y = Math.sign(cy); x = 0; }
      i.smash = true;
      i.attack = f.ground ? true : fresh || i.attack;
    }
    padPrev.cx = cx; padPrev.cy = cy;
    if (b(9) && !padPrev.start) setPaused(!paused);
    padPrev.start = b(9);
  }
  i.x = clamp(x, -1, 1);
  i.y = clamp(y, -1, 1);
  return i;
}

// Pauses on the gamepad's start button need checking even while paused.
function pollPadPause() {
  const pad = readPad();
  if (!pad) return;
  const s = !!(pad.buttons[9] && pad.buttons[9].pressed);
  if (s && !padPrev.start) setPaused(!paused);
  padPrev.start = s;
}

/* ----- Menu wiring (button clicks) ----- */

function wireMenus() {
  $('btnPlay').onclick = () => { sfx.unlock(); sfx.play('menu'); goSelect(); };
  $('btnHow').onclick = () => { sfx.unlock(); $('howto').hidden = false; };
  $('btnHowClose').onclick = () => { $('howto').hidden = true; };
  $('btnSound').onclick = () => { sfx.unlock(); sfx.setMuted(!sfx.muted); updateSoundButton(); };
  $('btnMusic').onclick = () => { sfx.unlock(); sfx.setMusicOff(!sfx.musicOff); if (!sfx.musicOff && G && currentScreen === 'fight' && !paused) music.play(G.stage.music); updateSoundButton(); };
  $('btnSelBack').onclick = () => { sfx.play('back'); show('title'); };
  $('btnSelNext').onclick = () => { sfx.play('menu'); goStage(); };
  $('btnStageBack').onclick = () => { sfx.play('back'); goSelect(); };
  $('btnResume').onclick = () => setPaused(false);
  $('btnQuit').onclick = () => { setPaused(false); endFight(); goSelect(); };
  $('btnAgain').onclick = () => { sfx.play('menu'); startFight(lastSetup); };
  $('btnResSelect').onclick = () => { sfx.play('back'); goSelect(); };
  $('ruleMode').onchange = () => { setup.rules.mode = $('ruleMode').value; saveSetup(); renderRules(); };
  $('ruleStocks').onchange = () => { setup.rules.stocks = Number($('ruleStocks').value); saveSetup(); };
  $('ruleTime').onchange = () => { setup.rules.time = Number($('ruleTime').value); saveSetup(); };
  $('ruleBall').onchange = () => { setup.rules.ball = $('ruleBall').checked; saveSetup(); };
  document.addEventListener('pointerdown', () => sfx.unlock(), { once: false });
}

// Keyboard shortcuts on the menus: Enter to go on, Escape to go back.
function menuKey(e) {
  if (!$('howto').hidden) { if (e.code === 'Escape' || e.code === 'Enter') $('howto').hidden = true; return; }
  if (currentScreen === 'title' && e.code === 'Enter') goSelect();
  else if (currentScreen === 'select' && e.code === 'Enter') goStage();
  else if (currentScreen === 'select' && e.code === 'Escape') show('title');
  else if (currentScreen === 'stage' && e.code === 'Escape') goSelect();
  else if (currentScreen === 'results' && e.code === 'Enter') startFight(lastSetup);
}
