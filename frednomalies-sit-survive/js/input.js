/* =====================================================================
   input.js: everything the player DOES: keys, clicks and taps, and
   which key does what (the keybinds, changed on the Controls screen).

   Each listener just calls a function from game.js or screens.js.
   ===================================================================== */

// A shortcut: run `fn` when the element with this id is clicked. The () => fn() stops the click event
// itself being passed into fn by accident.
const onClick = (id, fn) => $(id).addEventListener('click', () => fn());

// ---------- keybinds ----------
// Which key does what (on request: "add the ability to change keybinds"). Each key is stored as its
// e.code: the name of the physical key, like "KeyA", "Space" or "ArrowLeft", so it works on any
// keyboard layout. The Controls screen changes them, and they're saved as `keys`.
//   [action, what the Controls screen calls it, its default key]
const KEY_ACTIONS = [
  ['doorL', 'Left door', 'KeyA'],
  ['doorR', 'Right door', 'KeyD'],
  ['shockL', 'Shock the left doorway', 'KeyQ'],
  ['shockR', 'Shock the right doorway', 'KeyE'],
  ['goggles', 'Goggles', 'KeyG'],
  ['monitor', 'Cameras up / down', 'Space'],
  ['report', 'Report (on a camera)', 'KeyR'],
  ['infrared', 'Infrared (on a camera)', 'KeyI'],
  ['pa', 'PA: clear the area (on a camera)', 'KeyX'],
  ['tab', 'Switch report tab', 'Tab'],
  ['pause', 'Pause', 'KeyP'],
  ['mute', 'Sound on / off', 'KeyM'],
];
const DEFAULT_KEYS = Object.fromEntries(KEY_ACTIONS.map(([id, , code]) => [id, code]));
// Keys that always do the same thing, so they can't be picked: Escape (closes things and pauses), Enter
// (starts a day) and the number keys (pick a camera, or a choice on the report panel).
const FIXED_KEYS = ['Escape', 'Enter', 'NumpadEnter', ...Array.from({ length: 10 }, (_, i) => 'Digit' + i)];
// The saved keybinds, on top of the defaults: an action that isn't saved (or was saved as something it
// can't be) keeps its default.
function loadKeys() {
  const saved = store.get('keys', {}), out = { ...DEFAULT_KEYS };
  for (const id of Object.keys(out)) if (saved && typeof saved[id] === 'string' && !FIXED_KEYS.includes(saved[id])) out[id] = saved[id];
  return out;
}
let keys = loadKeys();
let rebinding = null;          // the action waiting for its new key on the Controls screen (or null)

// A key's name as the player sees it: "KeyA" is A, "ArrowLeft" is Left... Plain letters only, so it fits
// in the ASCII pictures too.
const KEY_NAMES = {
  Space: 'Space', Tab: 'Tab', ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down',
  ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift', ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'L-Alt', AltRight: 'R-Alt',
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
  Semicolon: ';', Quote: '\'', Comma: ',', Period: '.', Slash: '/', Backspace: 'Backspace', CapsLock: 'Caps Lock',
};
function keyLabel(code) {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  return KEY_NAMES[code] || code;
}
// The name of the key for an action right now, like keyName('doorL') is "A" until you change it.
const keyName = id => keyLabel(keys[id]);

// Pick a new key for the action waiting on the Controls screen. If another action already had that key,
// the two swap, so no key ever does two things.
function finishRebind(code) {
  if (code === 'Escape') { rebinding = null; return renderKeysPanel(); }
  if (FIXED_KEYS.includes(code)) return renderKeysPanel('That key is always used for something else. Pick another one.');
  const other = Object.keys(keys).find(id => id !== rebinding && keys[id] === code);
  if (other) keys[other] = keys[rebinding];
  keys[rebinding] = code;
  rebinding = null;
  store.set('keys', keys);
  renderKeysPanel(other ? `Swapped: ${KEY_ACTIONS.find(a => a[0] === other)[1]} is now ${keyName(other)}.` : '');
  renderKeyLabels();
}
function resetKeys() {
  keys = { ...DEFAULT_KEYS };
  rebinding = null;
  store.set('keys', keys);
  renderKeysPanel('Back to the default keys.');
  renderKeyLabels();
}

// ---------- title, shift notes, endings ----------
$('week').addEventListener('click', e => {
  const b = e.target.closest('button[data-day]');
  if (b && !b.disabled) { sfx.init(); openMemo(+b.dataset.day); }
});
onClick('btnClockIn', () => startDay(memoDay));
onClick('btnMemoBack', goTitle);
onClick('btnRetry', () => startDay(G.day));
onClick('btnScareTitle', goTitle);
onClick('btnNextDay', () => openMemo(G.day + 1));
onClick('btnWinTitle', goTitle);
onClick('btnResume', () => setPaused(false));
onClick('btnQuit', goTitle);
onClick('btnHowto', () => setHowto(true));
onClick('btnHowtoClose', () => setHowto(false));
onClick('btnMute', () => { sfx.init(); sfx.setMuted(!sfx.muted); renderMute(); });
// The Controls screen: click an action, then press its new key.
onClick('btnKeys', () => setKeysPanel(true));
onClick('btnKeysClose', () => setKeysPanel(false));
onClick('btnKeysReset', resetKeys);
$('keysList').addEventListener('click', e => {
  const b = e.target.closest('button[data-bind]');
  if (!b) return;
  rebinding = rebinding === b.dataset.bind ? null : b.dataset.bind;
  renderKeysPanel();
});

// ---------- the shift's buttons ----------
onClick('btnDoorL', () => toggleDoor('L'));
onClick('btnDoorR', () => toggleDoor('R'));
onClick('btnShockL', () => shock('L'));
onClick('btnShockR', () => shock('R'));
onClick('btnGoggles', toggleGoggles);
onClick('btnMonitor', toggleMonitor);
onClick('btnReport', openReport);
onClick('btnInfrared', toggleInfrared);
onClick('btnPA', usePA);
onClick('btnPause', () => setPaused(true));
$('camButtons').addEventListener('click', e => {
  const b = e.target.closest('button[data-cam]');
  if (b) setCam(b.dataset.cam);
});
$('reportPanel').addEventListener('click', e => {
  const kind = e.target.closest('button[data-kind]'), major = e.target.closest('button[data-major]');
  if (kind) report(kind.dataset.kind);
  if (major) reportMajor(major.dataset.major);
  if (e.target.closest('#tabAnomaly')) setReportTab('anomaly');
  if (e.target.closest('#tabMajor')) setReportTab('major');
  if (e.target.closest('#btnReportCancel')) G.reporting = false;
});

// ---------- keys ----------
document.addEventListener('keydown', e => {
  sfx.init();
  // Waiting for a new key on the Controls screen: this press IS the new key.
  if (rebinding) { e.preventDefault(); if (!e.repeat) finishRebind(e.code); return; }
  if (!$('keysPanel').hidden) { if (e.code === 'Escape') setKeysPanel(false); return; }
  // `is('doorL')`: is this the key for that action?
  const is = id => e.code === keys[id];
  if (is('mute')) { if (!e.repeat) { sfx.setMuted(!sfx.muted); renderMute(); } return; }
  if (!$('howto').hidden) { if (e.code === 'Escape') setHowto(false); return; }
  if (currentScreen === 'memo' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); return startDay(memoDay); }
  if (currentScreen !== 'game' || !G) return;
  if (G.over) { if (e.code === 'Enter' && !$('scareText').hidden) startDay(G.day); return; }
  // Any key that does something in the shift shouldn't also scroll the page or move the focus.
  if (Object.values(keys).includes(e.code)) e.preventDefault();
  if (is('pause') || e.code === 'Escape') {
    if (e.repeat) return;
    if (e.code === 'Escape' && G.reporting) { G.reporting = false; return; }
    return setPaused(!G.paused);
  }
  if (G.paused || e.repeat) return;   // holding a key repeats it; every action here only wants the first press
  const n = e.code.startsWith('Digit') ? +e.code.slice(5) : 0;
  // The report panel: the tab key switches between ANOMALY and MAJOR, the numbers pick.
  if (G.reporting) {
    if (is('tab')) return setReportTab(G.reportTab === 'anomaly' ? 'major' : 'anomaly');
    if (n) return G.reportTab === 'anomaly' ? report(KIND_IDS[n - 1]) : reportMajor(G.D.majors[n - 1]);
  }
  if (is('doorL')) return toggleDoor('L');
  if (is('doorR')) return toggleDoor('R');
  if (is('shockL')) return shock('L');
  if (is('shockR')) return shock('R');
  if (is('goggles')) return toggleGoggles();
  if (is('report')) return openReport();
  if (is('infrared')) return toggleInfrared();
  if (is('pa')) return usePA();
  if (is('monitor')) return toggleMonitor();
  if (n && G.monitor) return setCam(camRooms()[n - 1]);
});

// Switching to another tab or window pauses the shift.
window.addEventListener('blur', () => { if (currentScreen === 'game') setPaused(true); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (currentScreen === 'game') setPaused(true); sfx.sleep(); } else sfx.wake();
});
