/* =====================================================================
   keys.js: CHANGEABLE KEYBINDS (on request 2026-12-15, "add changing
   keybinds").

   Every action you can do with a key is in KEY_ACTIONS, with the
   key(s) it starts with. The Controls panel (title screen or pause
   menu) lets you swap any of them for another key. Your choices are
   saved in the browser (store key 'keys'), and only the ones you
   changed: an action you never touched keeps its default, even if a
   later update changes that default.

   input.js asks keyAction(k, 'night') "which action is this key?"
   instead of checking letters itself.

   A key is written the way input.js sees it: one lowercase letter or
   symbol ('a', '/'), ' ' for Space, or the browser's name for the key
   ('Shift', 'ArrowUp', 'Tab'...).
   ===================================================================== */

// group: 'night' (during a night), 'walk' (walking a salvage location) or 'all' (anywhere).
// Two actions in the same group can't share a key; 'night' and 'walk' never happen at the same time,
// so they can (W walks forward on the walk screen and puts the mask on at night).
const KEY_ACTIONS = [
  { id: 'doorL', name: 'Left door', group: 'night', keys: ['a'] },
  { id: 'doorR', name: 'Right door', group: 'night', keys: ['d'] },
  { id: 'cam', name: 'Monitor up / down', group: 'night', keys: [' ', 's'] },
  { id: 'flash', name: 'Flashlight (hold)', group: 'night', keys: ['f'] },
  { id: 'mask', name: 'Mask (wind the box on CAM 7)', group: 'night', keys: ['w'] },
  { id: 'turn', name: 'Turn around', group: 'night', keys: ['Shift'] },
  { id: 'heater', name: 'Heater', group: 'night', keys: ['r'] },
  { id: 'fan', name: 'Fan', group: 'night', keys: ['e'] },
  { id: 'shock', name: 'Controlled shock', group: 'night', keys: ['x'] },
  { id: 'pizza', name: 'Pizza (Glamrock Chica)', group: 'night', keys: ['z'] },
  { id: 'tabCams', name: 'CAMS tab', group: 'night', keys: ['c'] },
  { id: 'tabVents', name: 'VENTS tab', group: 'night', keys: ['v'] },
  { id: 'tabShop', name: 'SHOP tab', group: 'night', keys: ['b'] },
  { id: 'pause', name: 'Pause (Esc works too)', group: 'night', keys: ['p'] },
  // Old Man Consequences' fishing game (threats3.js). Added on request (2026-12-16, "add catch fish to the
  // keybinds"). Its default is Enter, the one locked key an action starts with: you can move it to another
  // key, but nothing else can be given Enter.
  { id: 'reel', name: 'Catch fish (Old Man)', group: 'night', keys: ['Enter'] },
  { id: 'fwd', name: 'Walk forward', group: 'walk', keys: ['w', 'ArrowUp'] },
  { id: 'back', name: 'Walk back', group: 'walk', keys: ['s', 'ArrowDown'] },
  { id: 'left', name: 'Turn left', group: 'walk', keys: ['a', 'ArrowLeft'] },
  { id: 'right', name: 'Turn right', group: 'walk', keys: ['d', 'ArrowRight'] },
  { id: 'sideL', name: 'Step left', group: 'walk', keys: ['q'] },
  { id: 'sideR', name: 'Step right', group: 'walk', keys: ['e'] },
  { id: 'walkLight', name: 'Flashlight on / off', group: 'walk', keys: ['f'] },
  { id: 'salvage', name: 'Salvage (hold)', group: 'walk', keys: ['g'] },
  { id: 'mendo', name: 'Mendo\'s shop', group: 'walk', keys: ['t'] },
  { id: 'leave', name: 'Leave the location', group: 'walk', keys: ['l'] },
  { id: 'mute', name: 'Sound on / off', group: 'all', keys: ['m'] },
];
const KEY_GROUPS = [['night', 'During a night'], ['walk', 'Walking a location'], ['all', 'Anywhere']];
// Keys that always keep their own job, so they can't be picked: the number keys pick cameras, Enter
// and Esc work every menu, H opens How to play, and the Windows / Command keys belong to the computer.
const KEY_LOCKED = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'Enter', 'Escape', 'h', 'Meta', 'OS', 'Tab'];

// The keys in use right now: { doorL: ['a'], ... }. The saved ones replace the defaults, but only if
// they look right (a list of words), so an odd old save can't break the controls.
const DEFAULT_KEYS = Object.fromEntries(KEY_ACTIONS.map(a => [a.id, a.keys]));
const savedKeys = store.get('keys', {}) || {};
const keyMap = Object.fromEntries(KEY_ACTIONS.map(a => {
  const s = savedKeys[a.id];
  return [a.id, Array.isArray(s) && s.every(k => typeof k === 'string') ? s : [...a.keys]];   // [] = no key (see bindKey)
}));
const keysOf = id => keyMap[id] || [];
const actionById = id => KEY_ACTIONS.find(a => a.id === id);
// Can actions a and b both be pressed on the same screen (so they mustn't share a key)?
const keysClash = (a, b) => a.group === b.group || a.group === 'all' || b.group === 'all';

// Which action does key k do on this screen (group 'night' or 'walk')? null if none.
function keyAction(k, group) {
  const a = KEY_ACTIONS.find(x => (x.group === group || x.group === 'all') && keyMap[x.id].includes(k));
  return a ? a.id : null;
}
// Is key k (one of) action id's key(s)?
const isKey = (k, id) => keysOf(id).includes(k);

// How a key is shown on screen: 'a' -> 'A', ' ' -> 'Space', 'ArrowUp' -> '↑'.
const KEY_NAMES = { ' ': 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Control: 'Ctrl', Backspace: 'Bksp', CapsLock: 'Caps' };
const keyName = k => KEY_NAMES[k] || (k.length === 1 ? k.toUpperCase() : k);
const keysText = id => keysOf(id).map(keyName).join(' / ');

// Fill in every key label on the page: any element with data-key="doorL" shows that action's key(s).
// Called at start-up and after every change.
function labelKeys() {
  for (const el of document.querySelectorAll('[data-key]')) el.textContent = keysText(el.dataset.key) || '-';
}

// Save only the actions that differ from their defaults (see the header). A saved entry for an action
// this version doesn't know is kept as it was, never thrown away.
function saveKeys() {
  for (const a of KEY_ACTIONS) {
    if (keyMap[a.id].join('\n') === DEFAULT_KEYS[a.id].join('\n')) delete savedKeys[a.id];
    else savedKeys[a.id] = keyMap[a.id];
  }
  store.set('keys', savedKeys);
}

// Give action `id` the key k (instead of its old key or keys). If another action on the same screen
// was using k, it gets this action's old first key in exchange (a swap), as long as nothing else that
// can be pressed alongside it uses that key. If something does (Sound on / off is pressed on every
// screen, so it clashes with both the night and the walk keys), it's left with no key for you to pick.
function bindKey(id, k) {
  const a = actionById(id), old = keysOf(id)[0];
  keyMap[id] = [k];
  let note = '';
  for (const b of KEY_ACTIONS) {
    if (b === a || !keysClash(a, b) || !keyMap[b.id].includes(k)) continue;
    keyMap[b.id] = keyMap[b.id].filter(x => x !== k);
    const taken = KEY_ACTIONS.some(c => c !== b && keysClash(b, c) && keyMap[c.id].includes(old));
    // (A locked key, like Catch fish's Enter, is never handed on to another action.)
    if (!keyMap[b.id].length && old && !taken && !KEY_LOCKED.includes(old)) keyMap[b.id] = [old];
    note = ` ${b.name} is now ${keysText(b.id) || 'without a key: pick one'}.`;
  }
  saveKeys();
  labelKeys();
  return `${a.name} is now ${keyName(k)}.${note}`;
}

// ---------- the Controls panel ----------
let bindingFor = null;   // the action waiting for its new key, or null

function renderKeys() {
  $('keysList').innerHTML = KEY_GROUPS.map(([group, title]) =>
    `<p class="eyebrow">${title}</p><div class="key-rows">` +
    KEY_ACTIONS.filter(a => a.group === group).map(a =>
      `<div class="key-row"><span>${a.name}</span><button type="button" data-bind="${a.id}"${bindingFor === a.id ? ' class="on"' : ''}>` +
      `${bindingFor === a.id ? 'press a key...' : keysText(a.id) || 'none'}</button></div>`).join('') +
    '</div>').join('');
}
function openKeys() {
  if (currentScreen === 'game' && G && !G.over && !G.paused) setPaused(true);   // don't die while choosing
  bindingFor = null;
  $('keysMsg').textContent = '';
  renderKeys();
  $('keysPanel').hidden = false;
  $('btnKeysClose').focus({ preventScroll: true });
}
function closeKeys() { bindingFor = null; $('keysPanel').hidden = true; }
// A key button was clicked: wait for the next key press.
function startBinding(id) {
  bindingFor = bindingFor === id ? null : id;
  $('keysMsg').textContent = bindingFor ? `Press the new key for ${actionById(id).name}.` : '';
  renderKeys();
}
// The key press while waiting (input.js sends it here first). Esc cancels; a locked key is refused.
function keyForBinding(k) {
  if (k === 'Escape') { bindingFor = null; $('keysMsg').textContent = 'Cancelled.'; renderKeys(); return; }
  if (KEY_LOCKED.includes(k)) { sfx.deny(); $('keysMsg').textContent = `${keyName(k)} always keeps its own job. Pick another key.`; return; }
  $('keysMsg').textContent = bindKey(bindingFor, k);
  bindingFor = null;
  sfx.click();
  renderKeys();
}
function resetKeys() {
  for (const a of KEY_ACTIONS) keyMap[a.id] = [...a.keys];
  saveKeys();
  labelKeys();
  bindingFor = null;
  $('keysMsg').textContent = 'All keys are back to the defaults.';
  renderKeys();
}
