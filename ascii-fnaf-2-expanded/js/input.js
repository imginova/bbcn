/* =====================================================================
   input.js: mouse and keyboard CONTROLS.

   Nothing here decides what happens in the game. It only listens for
   clicks, key presses and mouse movement, and calls the right function
   from game.js or screens.js.

   addEventListener('click', fn) means "whenever this is clicked, run fn".
   ===================================================================== */

// ---------- buttons ----------
// onClick(id, fn): run fn when the button with that id is clicked.
// The blur() at the end takes keyboard focus off a button you CLICKED, so pressing
// Space afterwards raises the monitor instead of clicking that button again.
// (e.detail counts mouse clicks; it is 0 when the "click" came from the keyboard.)
const onClick = (id, fn) => $(id).addEventListener('click', e => {
  sfx.init();
  fn(e);
  if (e.detail) e.currentTarget.blur();
});

onClick('btnMute', toggleMute);
onClick('btnHowTitle', openHowto);
onClick('btnHowSetup', openHowto);
onClick('btnHowPause', openHowto);
onClick('btnHowClose', closeHowto);
onClick('btnStart', startCustom);
onClick('btnBack', () => show('title'));
onClick('btnAll0', () => setAllLevels(0));
onClick('btnAll20', () => setAllLevels(MAX_LEVEL));
onClick('btnFm', () => toggleMask('freddy'));
onClick('btnBm', () => toggleMask('bonnie'));
onClick('btnCam', toggleCam);
onClick('btnCL', () => setCover('L'));
onClick('btnCR', () => setCover('R'));
onClick('btnLure', playLure);
onClick('btnResume', () => setPaused(false));
onClick('btnQuit', () => { showPause(false); goBack(); });
onClick('btnAgainWin', winNext);
onClick('btnLevelsWin', goBack);
onClick('btnRetry', () => startNight(lastNight));
onClick('btnLevelsLose', goBack);

// The buttons that only work while HELD (the lights and Wind). "pointer" events cover mouse, touch and
// pen alike; setPointerCapture keeps the button held even if the pointer slides off it.
function holdButton(id, set) {
  const b = $(id);
  b.addEventListener('pointerdown', e => {
    sfx.init();
    set(true);
    b.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => set(false));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
holdButton('btnHall', v => { hallButton = v; });
holdButton('btnVL', v => { ventButton.L = v; });
holdButton('btnVR', v => { ventButton.R = v; });
holdButton('btnWind', v => { windButton = v; });

// The list of nights on the title. Its buttons are rebuilt each time the title shows, so one listener
// on the whole list catches them: closest() finds which button was clicked.
$('nightList').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  sfx.init();
  if (b.id === 'btnCustom') openCustom();
  else playNight(Number(b.dataset.night));
});

// One listener for the whole camera map. Its data-room="..." attribute (in index.html) says which room it is.
$('map').addEventListener('click', e => {
  const b = e.target.closest('button[data-room]');
  if (!b) return;
  setCam(b.dataset.room);
  if (e.detail) b.blur();
});

// Shadow BB's out-of-place thing: click it on the camera. The picture is redrawn many times a second,
// so we react the moment the button goes DOWN.
$('feed').addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.target.closest('.sbb-hit')) return;
  sfx.init();
  tapSbb();
  e.preventDefault();
});

// ---------- aiming the flashlight ----------
// Whenever the pointer moves over the view, work out what it's pointing at (the office picture or one
// of the vents) and which row and column of characters in it.
// getBoundingClientRect() gives an element's position and size on the screen in pixels.
const view = $('viewport');
const AIM_AREAS = [['office', 'officeArt', OFFICE_W, OFFICE_H], ['ventL', 'ventL', VENT_W, VENT_H], ['ventR', 'ventR', VENT_W, VENT_H]];
function updateAim(e) {
  const box = view.getBoundingClientRect();
  aim.x = e.clientX - box.left;
  aim.y = e.clientY - box.top;
  aim.where = null;
  for (const [where, id, cols, rows] of AIM_AREAS) {
    const r = $(id).getBoundingClientRect();
    if (!r.width) continue;   // a hidden picture has no size
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue;
    aim.where = where;
    // How far across and down the picture the pointer is (0 to 1), times its size in characters.
    aim.c = (e.clientX - r.left) / r.width * cols - 0.5;
    aim.r = (e.clientY - r.top) / r.height * rows - 0.5;
  }
  // The light still shows over the rest of the view, it just doesn't hit anything.
  if (!aim.where && e.clientX >= box.left && e.clientX <= box.right) aim.where = 'view';
}
view.addEventListener('pointermove', updateAim);
view.addEventListener('pointerdown', updateAim);   // on a phone there's no "move" before a tap
view.addEventListener('pointerleave', () => { aim.where = null; });
// The flashlight shines while the RIGHT mouse button is held down over the view (or G).
view.addEventListener('mousedown', e => { if (e.button === 2) { sfx.init(); beamMouse = true; e.preventDefault(); } });
window.addEventListener('mouseup', e => { if (e.button === 2) beamMouse = false; });
view.addEventListener('contextmenu', e => e.preventDefault());   // no right-click menu over the game

// ---------- custom night cards ----------
// The − and + buttons change a level; clicking anywhere else on a card selects it.
$('rows').addEventListener('click', e => {
  const step = e.target.closest('.step');
  if (step) {
    // A mouse or finger already changed the level on pointerdown (see the hold-to-repeat code below).
    // e.detail is 0 when the "click" came from the keyboard (Enter/Space on a focused button).
    if (e.detail) step.blur();
    else changeLevel(Number(step.dataset.i), Number(step.dataset.d));
    return;
  }
  const row = e.target.closest('.lvrow');
  if (row) { sel = Number(row.dataset.i); renderSetup(); }
});

// Pointing at a card shows how that character works in the info box; moving off the grid goes back
// to the selected card. "pointerover" fires each time the pointer moves onto a new element.
$('rows').addEventListener('pointerover', e => {
  const row = e.target.closest('.lvrow');
  const i = row ? Number(row.dataset.i) : -1;
  if (i !== hoverCard) { hoverCard = i; renderWho(); }
});
$('rows').addEventListener('pointerleave', () => { hoverCard = -1; renderWho(); });

// The same on the pause panel's cards (it has no "selected" card, so leaving shows the hint again).
$('pauseRoster').addEventListener('pointerover', e => {
  const card = e.target.closest('.mini-card');
  if (card) $('pauseInfo').innerHTML = whoHtml(Number(card.dataset.i));
});

// Holding − or + keeps changing the level, like holding down a key: one step straight away,
// then after a short pause (400 ms) one step every 70 ms until you let go or it hits 0 / 20.
let holdTimer = 0;
function stopHold() { clearTimeout(holdTimer); holdTimer = 0; }
function startHold(i, d) {
  stopHold();
  changeLevel(i, d);
  const repeat = delay => {
    holdTimer = setTimeout(() => {
      const before = levels[i];
      changeLevel(i, d);
      if (levels[i] !== before) repeat(70);   // stop repeating once it can't go any further
    }, delay);
  };
  repeat(400);
}
$('rows').addEventListener('pointerdown', e => {
  const step = e.target.closest('.step');
  if (!step || e.button !== 0) return;   // e.button 0 = the main mouse button (or a finger)
  sfx.init();
  startHold(Number(step.dataset.i), Number(step.dataset.d));
});
// Letting go anywhere, sliding off the button, or leaving the window stops the repeat.
for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, stopHold);
$('rows').addEventListener('pointerout', e => { if (e.target.closest('.step')) stopHold(); });
$('rows').addEventListener('contextmenu', e => { if (e.target.closest('.step')) e.preventDefault(); });   // no long-press menu on phones

// The challenge buttons under the cards. data-preset="2" means PRESETS[2].
$('presets').addEventListener('click', e => {
  const b = e.target.closest('[data-preset]');
  if (!b) return;
  sfx.init();
  applyPreset(PRESETS[Number(b.dataset.preset)]);
  if (e.detail) b.blur();
});

// Clicking the dark area around the How to play panel closes it.
$('howto').addEventListener('click', e => { if (e.target.id === 'howto') closeHowto(); });

// ---------- keyboard ----------
// One listener for every key press. What a key does depends on which screen is showing.
// e.key is the key's name: 'a', 'Enter', ' ' (Space), 'ArrowUp', ...
// e.preventDefault() stops the browser's own reaction (like Space scrolling the page).
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;   // leave shortcuts like Ctrl+R alone
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;   // 'A' and 'a' do the same thing
  // Let a focused button handle its own Space/Enter.
  if ((k === ' ' || k === 'Enter') && e.target instanceof HTMLButtonElement) return;
  sfx.init();

  // RWQFSFASXC is here: every letter types his name instead of doing its usual job (only P pauses and
  // M mutes, since neither is in his name).
  if (currentScreen === 'game' && G && !G.over && !G.paused && G.rwq.active && /^[a-z]$/.test(k) && k !== 'p' && k !== 'm') {
    if (!e.repeat) typeRwq(k.toUpperCase());
    return;
  }
  if (k === 'm') { toggleMute(); return; }

  // The How to play panel is open: only Esc / Enter (close it) do anything.
  if (!$('howto').hidden) {
    if (k === 'Escape' || k === 'Enter') { e.preventDefault(); closeHowto(); }
    return;
  }

  // Game over is showing (but not during the jumpscare itself).
  if (!$('scare').hidden) {
    if ($('scareMsg').hidden) return;
    if (k === 'Enter' || k === 'r') { e.preventDefault(); startNight(lastNight); }
    else if (k === 'c' || k === 'Escape') goBack();
    return;
  }

  if (currentScreen === 'title') {
    if (k === 'Enter') { e.preventDefault(); playNight(nextNight()); }
    else if (/^[1-6]$/.test(k)) playNight(Number(k));
    else if (k === 'c') openCustom();
    else if (k === 'h') openHowto();

  } else if (currentScreen === 'setup') {
    // % SETUP.length wraps around: going down from the last card lands on the first.
    if (k === 'ArrowUp' || k === 'w') { e.preventDefault(); sel = (sel + SETUP.length - 1) % SETUP.length; renderSetup(); }
    else if (k === 'ArrowDown' || k === 's') { e.preventDefault(); sel = (sel + 1) % SETUP.length; renderSetup(); }
    else if (k === 'ArrowLeft' || k === 'a') { e.preventDefault(); changeLevel(sel, -1); }
    else if (k === 'ArrowRight' || k === 'd') { e.preventDefault(); changeLevel(sel, 1); }
    else if (k === 'Enter') { e.preventDefault(); startCustom(); }
    else if (k === 'Escape') show('title');
    else if (k === 'h') openHowto();

  } else if (currentScreen === 'game' && G && !G.over) {
    if (k === 'p' || k === 'Escape') { setPaused(!G.paused); return; }
    if (G.paused) return;
    // The lights and Wind work while their key is HELD (released in keyup below).
    if (k === 'f') { hallKey = true; return; }
    if (k === 'a') { ventKey.L = true; return; }
    if (k === 'd') { ventKey.R = true; return; }
    if (k === 'g') { beamKey = true; return; }
    // W does two jobs: on the monitor it winds the music box (held, on CAM 11); in the office it puts
    // the Freddy mask on or off. That works because masks can't be worn with the monitor up.
    if (k === 'w' && G.cam) { windKey = true; return; }
    // e.repeat is true for the extra presses a held-down key sends; we ignore those, so holding a key
    // doesn't flip a mask on and off over and over.
    if (e.repeat) { if (k === ' ') e.preventDefault(); return; }
    if (k === 'w') toggleMask('freddy');
    else if (k === 's') toggleMask('bonnie');
    else if (k === ' ') { e.preventDefault(); toggleCam(); }
    else if (k === 'q') setCover('L');
    else if (k === 'e') setCover('R');
    else if (k === 'l') playLure();
    // 1 to 9, 0, - and = pick a camera (KEY_ROOM in data.js says which).
    else if (k in KEY_ROOM) setCam(KEY_ROOM[k]);
    else if (k === 'h') openHowto();

  } else if (currentScreen === 'win') {
    if (k === 'Enter' || k === 'r') { e.preventDefault(); winNext(); }
    else if (k === 'c' || k === 'Escape') goBack();
  }
});

// Letting go of a held key switches its light (or Wind) off.
document.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (k === 'f') hallKey = false;
  else if (k === 'a') ventKey.L = false;
  else if (k === 'd') ventKey.R = false;
  else if (k === 'g') beamKey = false;
  else if (k === 'w') windKey = false;
});

// If the window loses focus (you clicked another window or alt-tabbed away), pause the night so
// nothing gets you while you're not looking. A key held down at that moment would never be seen being
// released, so every held light lets go too (setPaused does that).
window.addEventListener('blur', () => {
  if (currentScreen === 'game' && G && !G.over && !G.paused) setPaused(true);
});

// Switching to another tab pauses the game and puts the sound engine to sleep, so a copy of the
// game left open in the background uses (almost) no computer power. Coming back wakes the sound;
// the game itself stays paused until you unpause it.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (currentScreen === 'game' && G && !G.over && !G.paused) setPaused(true);
    sfx.sleep();
  } else {
    sfx.wake();
  }
});
