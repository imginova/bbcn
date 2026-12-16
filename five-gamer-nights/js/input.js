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
onClick('btnVoices', toggleVoices);
onClick('btnReset', resetProgress);
onClick('btnNewRun', newRunClick);   // start the run over (screens.js)
onClick('btnContinue', titleContinue);
onClick('btnPlay', () => { mode = 'custom'; show('setup'); });
onClick('btnHowTitle', openHowto);
onClick('btnHowSetup', openHowto);
onClick('btnHowPause', openHowto);
onClick('btnHowClose', closeHowto);
onClick('btnStart', () => startNight('custom'));
onClick('btnBack', () => show('title'));
onClick('btnAll0', () => setAllLevels(0));
onClick('btnAll20', () => setAllLevels(MAX_LEVEL));
onClick('btnL', () => toggleDoor('L'));
onClick('btnR', () => toggleDoor('R'));
onClick('btnCam', toggleCam);
onClick('btnMask', toggleMask);
onClick('btnWind', windBox);
onClick('btnResume', () => setPaused(false));
onClick('btnQuit', () => { showPause(false); leaveNight(); });
onClick('btnAgainWin', winNext);
onClick('btnLevelsWin', leaveNight);
onClick('btnRetry', () => startNight());   // the same night again (startNight remembers which)
onClick('btnLevelsLose', leaveNight);

// The story night buttons on the title. data-night="3" means Night 3.
$('nightPicker').addEventListener('click', e => {
  const b = e.target.closest('button[data-night]');
  if (!b || b.disabled) return;
  sfx.init();
  startNight(Number(b.dataset.night));
});

// The difficulty buttons on the title (salvage.js). data-diff="hard" means Hard.
$('diffPicker').addEventListener('click', e => {
  const b = e.target.closest('button[data-diff]');
  if (b) { sfx.init(); setDifficulty(b.dataset.diff); }
});

// ---------- the salvage locations' tools (tools.js) ----------
onClick('btnShock', shockCamera);
onClick('btnHeater', toggleHeater);
onClick('btnFan', toggleFan);
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]');
  if (b) { setTab(b.dataset.tab); if (e.detail) b.blur(); }
});
$('shopList').addEventListener('click', e => {
  const b = e.target.closest('button[data-buy]');
  if (b) { buyItem(b.dataset.buy); if (e.detail) b.blur(); }
  const pick = e.target.closest('button[data-banish]');   // using a death coin on someone
  if (pick) useDeathCoin(pick.dataset.banish);
});
// Lolbit's box catches clicks, so nothing under it can be clicked (on request: "disabling interacting
// under it until you type lol"). stopPropagation keeps the click from reaching the view behind it.
$('lolbit').addEventListener('pointerdown', e => { e.stopPropagation(); sfx.deny(); });

// ---------- the salvage walk screen and the Mendo shop (salvage.js) ----------
// The moves that walk while their key is held (their keys are in keys.js, with the same names), and the
// same as on-screen buttons for the mouse or a phone. walkMove(k) is the move key k does, or null.
const WALK_MOVES = ['fwd', 'back', 'left', 'right', 'sideL', 'sideR'];
const walkMove = k => { const id = keyAction(k, 'walk'); return WALK_MOVES.includes(id) ? id : null; };
onClick('btnMendo', talkToMendo);
onClick('btnLeave', leaveLocation);
onClick('btnWalkTitle', () => { stopWalking(); show('title'); });
onClick('btnWalkLight', toggleWalkLight);   // a switch here, not held (see salvage.js)
// The Salvage button works while HELD.
function holdButton(id, set) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { sfx.init(); set(true); b.setPointerCapture?.(e.pointerId); e.preventDefault(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => set(false));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
holdButton('btnSalvageHold', setSalvageHeld);
// Glamrock Chica's Pizza button, on the monitor (threats2.js), and the Turn around button (game.js).
onClick('btnPizza', placePizza);
onClick('btnTurn', toggleTurn);
// The 2026-12-15 update (threats3.js): the White Rabbit's timer, the Angel's halo, Old Man Consequences' reel.
onClick('rabbit', feedRabbit);
onClick('btnReel', reelFish);
$('halo').addEventListener('pointerdown', e => { e.stopPropagation(); clickHalo(); });
// Forward, back and turning, while held.
holdButton('go-up', on => setWalkHeld('fwd', on));
holdButton('go-down', on => setWalkHeld('back', on));
holdButton('go-left', on => setWalkHeld('left', on));
holdButton('go-right', on => setWalkHeld('right', on));
// The right mouse button over the room is the flashlight there too.
$('walkView').addEventListener('mousedown', e => { if (e.button === 2) { sfx.init(); flashMouse = true; startWalkLoop(); e.preventDefault(); } });
$('walkView').addEventListener('contextmenu', e => e.preventDefault());
$('mendoList').addEventListener('click', e => {
  const b = e.target.closest('button[data-up]');
  if (b) buyUpgrade(b.dataset.up);
});
onClick('btnMendoNext', leaveMendo);
// Mendo's quiz (the secret route, salvage.js).
onClick('btnQuiz', startQuiz);
$('quizA').addEventListener('click', e => { const b = e.target.closest('button[data-answer]'); if (b) answerQuiz(Number(b.dataset.answer)); });
onClick('btnMendoTitle', () => show('title'));

// Clicking the doors themselves works too.
$('doorL').addEventListener('click', () => toggleDoor('L'));
$('doorR').addEventListener('click', () => toggleDoor('R'));

// One listener for the whole camera map. closest() finds which camera button was clicked;
// its data-room="..." attribute (in index.html) says which room it is.
$('map').addEventListener('click', e => {
  const b = e.target.closest('button[data-room]');
  if (!b) return;
  setCam(b.dataset.room);
  if (e.detail) b.blur();
});

// ---------- aiming the flashlight ----------
// Whenever the pointer moves over the view, work out what it's pointing at: the office picture, the
// camera picture or a doorway, and which row and column of characters in it.
// getBoundingClientRect() gives an element's position and size on the screen in pixels.
const view = $('viewport');
const AIM_AREAS = [['office', 'officeArt', 36, 16], ['feed', 'feed', CAM_W, CAM_H],   // [name, element id, columns, rows]
  ['doorL', 'doorL', 12, 16], ['doorR', 'doorR', 12, 16]];                       // the doorways (doorLit in game.js)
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
    // The - 0.5 makes "column 3" mean the middle of the 4th character, like the cells it's compared with.
    aim.c = (e.clientX - r.left) / r.width * cols - 0.5;
    aim.r = (e.clientY - r.top) / r.height * rows - 0.5;
  }
  // The light still shows over the rest of the view (the map, the edges), it just doesn't hit anything.
  if (!aim.where && e.clientX >= box.left && e.clientX <= box.right) aim.where = 'view';
}
view.addEventListener('pointermove', updateAim);
view.addEventListener('pointerdown', updateAim);   // on a phone there's no "move" before a tap
view.addEventListener('pointerleave', () => { aim.where = null; });
// A left click (or a tap) on the pictures: coins, vents and the arcade on the monitor; Toy Chica's
// cupcakes and Bonnet's nose in the office (tools.js). It runs after updateAim above, so `aim` is fresh.
// Turned around (G.back), the office picture is the back of the office, so clicks there aren't for the front.
view.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const r = Math.round(aim.r), c = Math.round(aim.c);
  if (aim.where === 'feed') clickFeed(r, c);
  else if (aim.where === 'office' && !(G && G.back)) clickOffice(r, c);
});

// Rubbing Blank's scribbles off at the back of the office (threats2.js): while the left mouse button
// (or a finger) is held down, every move over the picture counts, by how many characters it travelled.
// e.buttons is a set of bits for the buttons held right now; & 1 picks out the left one.
let rubFrom = null;   // where the last move was, as { r, c }, or null when not rubbing
view.addEventListener('pointermove', e => {
  if (!(e.buttons & 1) || aim.where !== 'office' || !G || !G.back) { rubFrom = null; return; }
  if (rubFrom) rubBlank(aim.r, aim.c, Math.hypot(aim.r - rubFrom.r, (aim.c - rubFrom.c) / 2));   // a character is about twice as tall as it is wide
  rubFrom = { r: aim.r, c: aim.c };
});

// The flashlight shines while the RIGHT mouse button is held down over the view (or F, or the
// Flashlight button). We use mousedown/mouseup here, not pointer events: a second mouse button pressed
// while one is already down doesn't send a new "pointerdown".
view.addEventListener('mousedown', e => { if (e.button === 2) { sfx.init(); flashMouse = true; e.preventDefault(); } });
window.addEventListener('mouseup', e => { if (e.button === 2) flashMouse = false; });
view.addEventListener('contextmenu', e => e.preventDefault());   // no right-click menu over the game

// The Flashlight button shines only while it is HELD. "pointer" events cover mouse, touch and pen alike.
const btnFlash = $('btnFlash');
btnFlash.addEventListener('pointerdown', e => {
  sfx.init();
  flashButton = true;
  btnFlash.setPointerCapture?.(e.pointerId);   // keep getting events even if the pointer slides off
  e.preventDefault();
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btnFlash.addEventListener(ev, () => { flashButton = false; });
btnFlash.addEventListener('contextmenu', e => e.preventDefault());

// ---------- custom night cards ----------
// The − and + buttons change a level; clicking anywhere else on a card selects it.
$('rows').addEventListener('click', e => {
  // The SP switch on a card (screens.js) picks that character's SP version.
  const spb = e.target.closest('.sp');
  if (spb) { toggleSp(spb.dataset.sp); if (e.detail) spb.blur(); return; }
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
  if (card) $('pauseInfo').innerHTML = whoHtml(card.dataset.id);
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

// ---------- the Controls panel (keys.js) ----------
onClick('btnKeysTitle', openKeys);
onClick('btnKeysPause', openKeys);
onClick('btnKeysClose', closeKeys);
onClick('btnKeysReset', resetKeys);
// One listener for every key button in the list: data-bind="doorL" says which action it is.
$('keysList').addEventListener('click', e => {
  const b = e.target.closest('button[data-bind]');
  if (b) { sfx.init(); startBinding(b.dataset.bind); }
});
$('keysPanel').addEventListener('click', e => { if (e.target.id === 'keysPanel') closeKeys(); });

// ---------- keyboard ----------
// One listener for every key press. What a key does depends on which screen is showing.
// e.key is the key's name: 'a', 'Enter', ' ' (Space), 'ArrowUp', ...
// e.preventDefault() stops the browser's own reaction (like Space scrolling the page).
// Which key does what during a night and on the walk screen can be changed in Controls, so those keys
// are looked up in keys.js (keyAction) instead of written here. Menus keep their fixed keys.
// What each night action does (the names are KEY_ACTIONS' ids in keys.js):
const NIGHT_KEYS = {
  doorL: () => toggleDoor('L'), doorR: () => toggleDoor('R'), cam: toggleCam,
  turn: toggleTurn,   // turn around to the back of the office, or back to the front
  // The mask key does two jobs: on the monitor it winds the music box (on CAM 7); in the office it puts
  // the mask on or takes it off. That works because the mask can't be worn with the monitor up.
  mask: () => { if (G.cam) windBox(); else toggleMask(); },
  // The salvage locations' tools (tools.js): the monitor's tabs, the shock, the heater and the fan.
  tabCams: () => setTab('cams'), tabVents: () => setTab('vents'), tabShop: () => setTab('shop'),
  shock: shockCamera, pizza: placePizza,   // Glamrock Chica's pizza lure (threats2.js)
  heater: toggleHeater, fan: toggleFan,
};
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;   // leave shortcuts like Ctrl+R alone
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;   // 'A' and 'a' do the same thing
  // The Controls panel is waiting for a new key: this press is it, whatever it is (keys.js).
  if (bindingFor) { e.preventDefault(); if (!e.repeat) keyForBinding(k); return; }
  // Let a focused button handle its own Space/Enter.
  if ((k === ' ' || k === 'Enter') && e.target instanceof HTMLButtonElement) return;
  sfx.init();
  if (keyAction(k, 'all') === 'mute') { toggleMute(); return; }

  // The Controls panel is open: Esc closes it.
  if (!$('keysPanel').hidden) {
    if (k === 'Escape') { e.preventDefault(); closeKeys(); }
    return;
  }
  // The How to play panel is open: only Esc / Enter (close it) do anything.
  if (!$('howto').hidden) {
    if (k === 'Escape' || k === 'Enter') { e.preventDefault(); closeHowto(); }
    return;
  }

  // Game over is showing (but not during the jumpscare itself).
  if (!$('scare').hidden) {
    if ($('scareMsg').hidden) return;
    if (k === 'Enter' || k === 'r') { e.preventDefault(); startNight(); }
    else if (k === 'c' || k === 'Escape') leaveNight();
    return;
  }

  if (currentScreen === 'title') {
    if (k === 'Enter') { e.preventDefault(); titleContinue(); }
    else if (k === 'h') openHowto();

  } else if (currentScreen === 'walk') {
    // Walking around a salvage location in first person (salvage.js): movement keys count while held.
    const move = walkMove(k), act = keyAction(k, 'walk');
    if (move) { e.preventDefault(); setWalkHeld(move, true); }
    else if (act === 'walkLight') { if (!e.repeat) toggleWalkLight(); }
    else if (act === 'salvage') { if (!e.repeat) setSalvageHeld(true); }
    else if (act === 'mendo' || k === 'Enter') { e.preventDefault(); talkToMendo(); }
    else if (act === 'leave') leaveLocation();
    else if (k === 'Escape') { stopWalking(); show('title'); }
    else if (k === 'h') { stopWalking(); openHowto(); }

  } else if (currentScreen === 'mendo') {
    if (k === 'Enter') { e.preventDefault(); leaveMendo(); }
    else if (k === 'Escape') show('title');

  } else if (currentScreen === 'setup') {
    // % SETUP.length wraps around: going down from the last card lands on the first.
    if (k === 'ArrowUp' || k === 'w') { e.preventDefault(); sel = (sel + SETUP.length - 1) % SETUP.length; renderSetup(); }
    else if (k === 'ArrowDown' || k === 's') { e.preventDefault(); sel = (sel + 1) % SETUP.length; renderSetup(); }
    else if (k === 'ArrowLeft' || k === 'a') { e.preventDefault(); changeLevel(sel, -1); }
    else if (k === 'ArrowRight' || k === 'd') { e.preventDefault(); changeLevel(sel, 1); }
    else if (k === 'Enter') { e.preventDefault(); startNight('custom'); }
    else if (k === 'Escape') show('title');
    else if (k === 'h') openHowto();

  } else if (currentScreen === 'game' && G && !G.over) {
    const act = keyAction(k, 'night');
    if (act === 'pause' || k === 'Escape') { setPaused(!G.paused); return; }
    if (G.paused) return;
    // Playing one of Toy Freddy's games (arcade.js): the arrows, Enter and Backspace go to the game.
    if (arcadeKey(k)) { e.preventDefault(); return; }
    // Old Man Consequences' fishing game: the Catch fish key (Enter unless changed) reels (threats3.js).
    if (act === 'reel' && reelFish()) { e.preventDefault(); return; }
    // Lolbit's box is up: L and O are for typing LOL (threats.js).
    if ((k === 'l' || k === 'o') && G.lol.up) { if (!e.repeat) typeLol(k); return; }
    if (act) e.preventDefault();   // a key with a job here does only that (Space doesn't scroll the page)
    if (act === 'flash') { flashKey = true; return; }   // held: released in keyup below
    // e.repeat is true for the extra presses a held-down key sends; most keys ignore those, so
    // holding the door key doesn't slam the door open and shut over and over.
    if (e.repeat) return;
    if (NIGHT_KEYS[act]) NIGHT_KEYS[act]();
    // 1 to 9 pick a camera, and 0 is CAM 10. /^[0-9]$/ means "exactly one digit".
    else if (/^[0-9]$/.test(k)) setCam(CAM_ORDER[k === '0' ? 9 : Number(k) - 1]);
    else if (k === 'h') openHowto();

  } else if (currentScreen === 'win') {
    if (k === 'Enter' || k === 'r') { e.preventDefault(); winNext(); }
    else if (k === 'c' || k === 'Escape') leaveNight();
  }
});

// Letting go of the flashlight key switches it off; letting go of the salvage key stops salvaging, and
// of a movement key stops that movement (on the walk screen).
document.addEventListener('keyup', e => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (isKey(k, 'flash')) flashKey = false;
  if (isKey(k, 'salvage')) setSalvageHeld(false);
  const move = walkMove(k);
  if (move) setWalkHeld(move, false);
});

// If the window loses focus (you clicked another window or alt-tabbed away), pause the night so
// nothing gets you while you're not looking. Also, a key held down at that moment would never be
// seen being released, so let go of the flashlight.
window.addEventListener('blur', () => {
  flashKey = flashMouse = flashButton = false;
  stopWalking();   // keys held on the walk screen would never be seen being released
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
