/* =====================================================================
   input.js: mouse and keyboard CONTROLS.

   Nothing here decides what happens in the game. It only listens for
   clicks, key presses and mouse movement, and calls the right function
   from game.js, screens.js or a character.

   addEventListener('click', fn) means "whenever this is clicked, run fn".
   ===================================================================== */

// ---------- buttons ----------
// onClick(id, fn): run fn when the button with that id is clicked. The blur() takes keyboard focus off
// a button you CLICKED, so pressing Space afterwards raises the monitor instead of clicking it again.
// (e.detail counts mouse clicks; it is 0 when the "click" came from the keyboard.)
const onClick = (id, fn) => $(id).addEventListener('click', e => {
  sfx.init();
  fn(e);
  if (e.detail) e.currentTarget.blur();
});

onClick('btnMute', toggleMute);
onClick('btnCC', toggleCaptions);
onClick('btnPlay', () => show('setup'));
onClick('btnHowTitle', openHowto);
onClick('btnHowSetup', openHowto);
onClick('btnHowPause', openHowto);
onClick('btnHowClose', closeHowto);
onClick('btnStart', startNight);
onClick('btnBack', () => show('title'));
onClick('btnAll0', () => setAllLevels(0));
onClick('btnAll20', () => setAllLevels(MAX_LEVEL));
onClick('btnL', () => toggleDoor('L'));
onClick('btnR', () => toggleDoor('R'));
onClick('btnV', toggleVentDoor);
onClick('btnVentDoor', toggleVentDoor);
onClick('btnCam', toggleCam);
onClick('btnMask', toggleMask);
onClick('btnFan', toggleFan);
onClick('btnResume', () => setPaused(false));
// On a Draft night (run.js) these buttons go to the run instead: `draft` is set while one is on.
const endAgain = () => draft ? draftAgain() : startNight();
const endLeave = () => draft ? draftLeave() : goSetup();
onClick('btnQuit', () => { showPause(false); if (draft) quitDraftNight(); else goSetup(); });
onClick('btnAgainWin', endAgain);
onClick('btnLevelsWin', endLeave);
onClick('btnRetry', endAgain);
onClick('btnLevelsLose', endLeave);

// ---------- Draft night ----------
onClick('btnDraft', showDraft);
onClick('btnDraftStart', () => { if (draftRun) beginDraftNight(); else { newDraftRun(); renderDraft(); } });
onClick('btnDraftAbandon', () => { abandonDraftRun(); renderDraft(); });
onClick('btnDraftBack', () => show('title'));
$('draftDiffs').addEventListener('click', e => {
  const b = e.target.closest('[data-diff]');
  if (!b) return;
  setDraftDiff(b.dataset.diff);
  sfx.click();
  renderDraft();
});
// Cards, lineup faces and shop items react on pointerdown (they're redrawn after every change).
$('draftRunBox').addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const card = e.target.closest('[data-card]'), item = e.target.closest('[data-runshop]');
  if (card) togglePick(card.dataset.card);
  else if (item && !item.disabled) buyRun(item.dataset.runshop);
  else return;
  sfx.init();
  renderDraft();
  e.preventDefault();
});
$('draftRunBox').addEventListener('pointerover', e => {
  const el = e.target.closest('[data-card], [data-who]');
  const id = el ? el.dataset.card || el.dataset.who : null;
  if (id && id !== draftHover) { draftHover = id; renderDraft(); }
});

// Clicking the doors themselves works too.
$('doorL').addEventListener('click', () => toggleDoor('L'));
$('doorR').addEventListener('click', () => toggleDoor('R'));

// One listener for the whole camera map: data-room="..." (in index.html) says which room.
$('map').addEventListener('click', e => {
  const b = e.target.closest('button[data-room]');
  if (!b) return;
  setCam(b.dataset.room);
  if (e.detail) b.blur();
});
// The monitor's tabs.
$('tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  setTab(b.dataset.tab);
  if (e.detail) b.blur();
});

// ---------- aiming the flashlight ----------
// Whenever the pointer moves over the view, work out what it's pointing at: which picture (a doorway,
// the office or the camera picture) and which row and column of characters in it.
// getBoundingClientRect() gives an element's position and size on the screen in pixels.
const view = $('viewport');
const AIM_AREAS = [['L', 'doorL', 12, 16], ['office', 'officeArt', 36, 16], ['R', 'doorR', 12, 16]];   // [name, element id, columns, rows]
function updateAim(e) {
  const box = view.getBoundingClientRect();
  aim.x = e.clientX - box.left;
  aim.y = e.clientY - box.top;
  if (G && G.cam) {
    // On the monitor, only the camera picture can be lit.
    const r = $('feed').getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    aim.where = inside ? 'feed' : null;
    if (inside) {
      aim.c = (e.clientX - r.left) / r.width * 40 - 0.5;
      aim.r = (e.clientY - r.top) / r.height * 11 - 0.5;
    }
    return;
  }
  // In the office, only the left-right position picks the picture, so moving the mouse straight down
  // from something toward the Flashlight button keeps the light on it.
  for (const [where, id, cols, rows] of AIM_AREAS) {
    const r = $(id).getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right) continue;
    aim.where = where;
    aim.c = (e.clientX - r.left) / r.width * cols - 0.5;
    aim.r = clamp((e.clientY - r.top) / r.height * rows - 0.5, 0, rows - 1);
  }
}
view.addEventListener('pointermove', updateAim);
view.addEventListener('pointerdown', updateAim);   // on a phone there's no "move" before a tap

// The flashlight shines while the RIGHT mouse button is held down over the view (or F, or the
// Flashlight button). mousedown/mouseup are used here, not pointer events: a second mouse button
// pressed while one is already down doesn't send a new "pointerdown", and the left button has to stay
// free for clicking things while the light is on.
view.addEventListener('mousedown', e => { if (e.button === 2) { sfx.init(); flashMouse = true; e.preventDefault(); } });
window.addEventListener('mouseup', e => { if (e.button === 2) flashMouse = false; });
view.addEventListener('contextmenu', e => e.preventDefault());   // no right-click menu over the game
const btnFlash = $('btnFlash');
btnFlash.addEventListener('pointerdown', e => {
  sfx.init();
  flashButton = true;
  btnFlash.setPointerCapture?.(e.pointerId);   // keep getting events even if the pointer slides off
  e.preventDefault();
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btnFlash.addEventListener(ev, () => { flashButton = false; });
btnFlash.addEventListener('contextmenu', e => e.preventDefault());
// The heater is HELD too (like Five Nights at Frickbear's 3): the Heater button in the office and the
// one under the duct map both work while held down.
for (const id of ['btnHeater', 'btnDuctHeater']) {
  const b = $(id);
  b.addEventListener('pointerdown', e => {
    sfx.init();
    if (heaterDenied()) return;
    heaterButton = true;
    b.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { heaterButton = false; });
  b.addEventListener('contextmenu', e => e.preventDefault());
}
// The vent map's two tools: a click on a room places a snare there, or a controlled shock.
$('ventTools').addEventListener('click', e => {
  const b = e.target.closest('button[data-tool]');
  if (!b) return;
  sfx.init();
  setVentTool(b.dataset.tool);
  if (e.detail) b.blur();
});

// ---------- clicking things in the pictures ----------
// The office, doorways and camera picture are redrawn many times a second, and a "click" only counts if
// the button goes down AND up on the same element. So these react the moment the button goes DOWN
// (mousedown for the left mouse button, pointerdown for fingers and pens).
// A character's clickable parts carry the class "h-<instance number>-<name>" (see hit() in game.js).
function pressHit(el) {
  const name = [...el.classList].find(n => /^h-\d+-/.test(n));
  if (!name || !G || G.over || G.paused) return false;
  const [, uid, tagName] = name.match(/^h-(\d+)-(.+)$/);
  const me = G.insts.find(m => m.uid === Number(uid));
  if (me && me.def.press && !me.done) me.def.press(me, tagName);
  dirty = true;
  return true;
}
function picturePress(e) {
  const el = e.target.closest('.hit, .coin-hit, .tap, .vroom');
  if (!el) return;
  sfx.init();
  if (el.classList.contains('hit')) pressHit(el);
  else if (el.classList.contains('coin-hit')) collectCoin(Number([...el.classList].find(n => /^coin-\d+$/.test(n)).slice(5)));
  else if (el.classList.contains('tap')) startPour([...el.classList].find(n => n.startsWith('tap-')).slice(4));
  else if (el.classList.contains('vroom')) {
    const [, sys, room] = [...el.classList].find(n => n.startsWith('vr-')).split('-');   // "vr-vent-v5"
    if (sys === 'duct') playLure(room);
    else if (G && G.ventTool === 'snare') placeSnare(room);
    else placeVentShock(room);
  }
  e.preventDefault();
}
for (const id of ['officeArt', 'doorL', 'doorR', 'feed', 'ventMap', 'ductMap']) {
  $(id).addEventListener('mousedown', e => { if (e.button === 0) picturePress(e); });
  $(id).addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') picturePress(e); });
}
// Letting go anywhere stops pouring a drink.
window.addEventListener('pointerup', stopPour);
window.addEventListener('mouseup', e => { if (e.button === 0) stopPour(); });

// Things a character shows over the view (cards, buttons...) carry data-uid and data-tag.
function overlayPress(e) {
  const b = e.target.closest('[data-uid]');
  if (!b || !G || G.over || G.paused) return;
  sfx.init();
  const me = G.insts.find(m => m.uid === Number(b.dataset.uid));
  if (me && me.def.press && !me.done) me.def.press(me, b.dataset.tag);
  dirty = true;
  e.preventDefault();
}
for (const id of ['overlay', 'camBtns', 'statusBar']) {
  $(id).addEventListener('mousedown', e => { if (e.button === 0) overlayPress(e); });
  $(id).addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') overlayPress(e); });
}
// The shock and reboot buttons under the camera picture.
$('camBtns').addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.dataset.act === 'shock') camShock();
  if (b.dataset.act === 'reboot') rebootSound();
  if (b.dataset.act === 'pourout' && G && !G.over) { emptyCup(); sfx.click(); }
  if (e.detail) b.blur();
});

// The SHOP tab: data-shop says which item, data-death who a death coin is used on.
function shopPress(e) {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  sfx.init();
  if (b.dataset.death) useDeathCoin(b.dataset.death);
  else if (b.dataset.shop === 'cancel') { G.picking = false; dirty = true; }
  else if (b.dataset.shop) buy(b.dataset.shop);
  e.preventDefault();
}
$('shopItems').addEventListener('mousedown', e => { if (e.button === 0) shopPress(e); });
$('shopItems').addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') shopPress(e); });

// The GAMES tab (minigames.js). Like the shop, these react the moment the button goes down, and
// preventDefault() stops the button taking keyboard focus (a focused button would swallow Enter, which
// is the games' action key).
//   the list:     data-mg="flappy" starts that game
//   the buttons:  data-mgact="stop", "left" or "right"
//   the picture:  a press is the game's action (in Motorist, the left or right half steers)
function gamesPress(e) {
  if (!G || G.over || G.paused) return;
  sfx.init();
  const b = e.target.closest('button');
  if (b && b.dataset.mg) startMinigame(b.dataset.mg);
  else if (b && b.dataset.mgact === 'stop') stopMinigame(false);
  else if (b && b.dataset.mgact) minigameAct(b.dataset.mgact);
  else if (e.currentTarget.id === 'mgArt') {
    const r = e.currentTarget.getBoundingClientRect();
    minigameClick((e.clientX - r.left) / r.width);
  } else return;
  e.preventDefault();
}
for (const id of ['mgList', 'mgBtns', 'mgArt']) {
  $(id).addEventListener('mousedown', e => { if (e.button === 0) gamesPress(e); });
  $(id).addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') gamesPress(e); });
}

// ---------- custom night grid ----------
// The − and + buttons change a level, SP switches the SP version, and clicking anywhere else on a card
// selects it.
$('rows').addEventListener('click', e => {
  const sp = e.target.closest('.sp');
  if (sp) { toggleSp(sp.dataset.sp); if (e.detail) sp.blur(); return; }
  const step = e.target.closest('.step');
  if (step) {
    // A mouse or finger already changed the level on pointerdown (see hold-to-repeat below).
    if (e.detail) step.blur();
    else changeLevel(Number(step.dataset.i), Number(step.dataset.d));
    return;
  }
  const card = e.target.closest('.card');
  if (card) { sel = Number(card.dataset.i); renderSetup(); }
});
// Hovering over a card shows how that character works in the info box.
$('rows').addEventListener('pointerover', e => {
  const card = e.target.closest('.card');
  if (card) setHover(Number(card.dataset.i));
});
$('rows').addEventListener('pointerleave', () => setHover(null));
window.addEventListener('resize', () => { if (currentScreen === 'setup') fitInfo(); });

// The pause screen's list of who's on.
for (const ev of ['pointerover', 'click']) $('pauseWho').addEventListener(ev, e => {
  const card = e.target.closest('.card');
  if (card) showPauseInfo(Number(card.dataset.i));
});

// Holding − or + keeps changing the level: one step straight away, then after 400 ms one step every
// 70 ms until you let go or it can't go any further.
let holdTimer = 0;
function stopHold() { clearTimeout(holdTimer); holdTimer = 0; }
function startHold(i, d) {
  stopHold();
  changeLevel(i, d);
  const repeat = delay => {
    holdTimer = setTimeout(() => {
      const before = levels[CHARS[i].id];
      changeLevel(i, d);
      if (levels[CHARS[i].id] !== before) repeat(70);
    }, delay);
  };
  repeat(400);
}
$('rows').addEventListener('pointerdown', e => {
  const step = e.target.closest('.step');
  if (!step || e.button !== 0) return;
  sfx.init();
  startHold(Number(step.dataset.i), Number(step.dataset.d));
});
for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, stopHold);
$('rows').addEventListener('pointerout', e => { if (e.target.closest('.step')) stopHold(); });
$('rows').addEventListener('contextmenu', e => { if (e.target.closest('.step')) e.preventDefault(); });

// The challenge buttons under the grid. data-preset="2" means PRESETS[2].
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
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;   // leave shortcuts like Ctrl+R alone
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if ((k === ' ' || k === 'Enter') && e.target instanceof HTMLButtonElement) return;
  sfx.init();
  if (k === 'm') { toggleMute(); return; }

  if (!$('howto').hidden) {
    if (k === 'Escape' || k === 'Enter') { e.preventDefault(); closeHowto(); }
    return;
  }
  if (!$('scare').hidden) {
    if ($('scareMsg').hidden) return;
    if (k === 'Enter' || k === 'r') { e.preventDefault(); endAgain(); }
    else if (k === 'c' || k === 'Escape') endLeave();
    return;
  }

  if (currentScreen === 'title') {
    if (k === 'Enter') { e.preventDefault(); show('setup'); }
    else if (k === 'h') openHowto();
    else if (k === 'd') showDraft();

  } else if (currentScreen === 'draft') {
    // Enter starts (a new run, or the night); 1 to 5 take a card (or pick a difficulty with no run).
    if (k === 'Enter') { e.preventDefault(); $('btnDraftStart').click(); }
    else if (k === 'Escape') show('title');
    else if (k === 'h') openHowto();
    else if (k === 'x' && draftRun) { abandonDraftRun(); renderDraft(); }
    else if (/^[1-5]$/.test(k)) {
      const i = Number(k) - 1;
      if (draftRun && draftRun.offer[i]) togglePick(draftRun.offer[i]);
      else if (!draftRun && RUN_DIFF_ORDER[i]) { setDraftDiff(RUN_DIFF_ORDER[i]); sfx.click(); }
      renderDraft();
    }

  } else if (currentScreen === 'setup') {
    if (k === 'ArrowUp' || k === 'w') { e.preventDefault(); moveSel(0, -1); }
    else if (k === 'ArrowDown' || k === 's') { e.preventDefault(); moveSel(0, 1); }
    else if (k === 'ArrowLeft' || k === 'a') { e.preventDefault(); moveSel(-1, 0); }
    else if (k === 'ArrowRight' || k === 'd') { e.preventDefault(); moveSel(1, 0); }
    else if (k === '-' || k === '_' || k === '[') { e.preventDefault(); changeLevel(sel, -1); }
    else if (k === '+' || k === '=' || k === ']') { e.preventDefault(); changeLevel(sel, 1); }
    else if (k === 'Enter') { e.preventDefault(); startNight(); }
    else if (k === 'Escape') show('title');
    else if (k === 'h') openHowto();

  } else if (currentScreen === 'game' && G && !G.over) {
    if (k === 'p' || k === 'Escape') { setPaused(!G.paused); return; }
    if (G.paused) return;
    if (k === 'f') { flashKey = true; return; }          // held: released in keyup below
    if (k === 'q') { if (!e.repeat && !heaterDenied()) heaterKey = true; return; }   // held, like F
    // On the GAMES tab, the keys its games use (Enter, the arrows, Backspace: MINIGAME_KEYS in minigames.js)
    // belong to the game, so they do nothing else (preventDefault also stops the arrows scrolling the page).
    // A key held down repeats; those repeats are ignored, so one press is one flap. Every other key (the
    // doors, Space...) still works as usual.
    if (onGamesTab() && MINIGAME_KEYS[k]) { e.preventDefault(); if (!e.repeat) minigameKey(k); return; }
    if (e.repeat) { if (k === ' ') e.preventDefault(); return; }
    // Characters get the first look at a key (Lolbit wants L and O, Phone Guy N...).
    for (const me of live()) if (me.def.key && me.def.key(me, k)) return;
    if (k === 'a') toggleDoor('L');
    else if (k === 'd') toggleDoor('R');
    else if (k === 'r') toggleVentDoor();
    else if (k === ' ' || k === 's') { e.preventDefault(); toggleCam(); }
    // W does two jobs: on the cameras it winds a music box; in the office it puts the mask on or takes
    // it off. That works because the mask can't be worn with the monitor up.
    else if (k === 'w') { if (G.cam) windHere(); else toggleMask(); }
    else if (k === 'e') toggleFan();
    else if (k === 'x') camShock();
    else if (k === 't') rebootSound();
    else if (k === 'c') setTab('cams');
    else if (k === 'v') setTab('vents');
    else if (k === 'b') setTab('shop');
    else if (k === 'g') setTab('games');
    else if (CAM_ORDER.some(room => ROOMS[room].key === k)) { e.preventDefault(); setCam(CAM_ORDER.find(room => ROOMS[room].key === k)); }
    else if (k === 'h') openHowto();

  } else if (currentScreen === 'win') {
    if (k === 'Enter' || k === 'r') { e.preventDefault(); endAgain(); }
    else if (k === 'c' || k === 'Escape') endLeave();
  }
});
document.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (k === 'f') flashKey = false;
  if (k === 'q') heaterKey = false;
});
// If the window loses focus while a key is held, we would never see it being released, so let go.
window.addEventListener('blur', () => { flashKey = flashMouse = flashButton = heaterKey = heaterButton = false; stopPour(); });

// Switching to another tab pauses the game and puts the sound engine to sleep.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (currentScreen === 'game' && G && !G.over && !G.paused) setPaused(true);
    sfx.sleep();
  } else {
    sfx.wake();
  }
});

// The Simple / Stats switch above the info boxes (custom night and pause).
document.querySelectorAll('.info-mode').forEach(group => group.addEventListener('click', e => {
  const b = e.target.closest('button[data-mode]');
  if (!b) return;
  sfx.init();
  setInfoMode(b.dataset.mode);
  if (e.detail) b.blur();
}));
