/* =====================================================================
   game.js: the RULES of the night that everyone shares: the clock,
   power, heat, doors, the vent door, the monitor, the mask, the
   flashlight, the fan and heater, the vents and ducts, the controlled
   shocks, the drink station, Fazcoins and the shop, captions, and
   winning and losing.

   The characters' own rules are in the chars-...js files. Each one
   calls defChar({...}) once to join the roster. Here is everything a
   character can have (all optional except id, name, game and icon):

     id, name, game     a short id ('fre'), its name, which FNAF game
     color              its main color, like '#c98a4b'
     icon, iconAccent   its 3-line menu face (see art.js)
     where, desc        for the custom night's info box
     scare              its big jumpscare drawing
     line               what it says on the game over screen
     mimic: false       the Mimic can't copy it
     sp                 the text for its SP (supercharged) version
     noCoins: true      fending it off gives no Fazcoin

   ...and functions the game calls, each getting `me`, one INSTANCE of
   the character (its own state for tonight: me.lv is its level after
   effLevel, me.mimic is true for a Mimic copy, me.sp for SP):

     init(me)                     set up its state at the start of the night
     update(me, dt)               every frame (dt = seconds since the last one)
     office(me, g, now)           draw itself into the office grid
     door(me, side, g, now)       draw itself into a doorway grid
     cam(me, room, g, now)        draw itself into a camera picture
     overlay(me, now)             HTML to show over the view (cards, buttons...)
     bar(me, now)                 HTML for the strip under the view, for things up all night that
                                  mustn't cover the picture (8-bit Baby's badge)
     press(me, tag)               something of its own was clicked
     camUp(me), camDown(me)       the monitor went up / down
     maskOn(me)                   the mask went on
     shocked(me, room)            the SHOCK button zapped this camera
     wind(me, room)               the Wind button was pressed on this camera
     key(me, k)                   a key it might want (return true if it used it)
     buttons(me)                  buttons to show under the camera picture: [{ label, tag }]
                                  (pressing one calls press(me, tag))
     removed(me)                  a death coin just took it out
     nightStart(me)               once, after everyone has been set up
     copyEnd(me)                  an SP Mimic copy (me.mimic) is being sent away before its attack
                                  ended: undo anything it changed for everyone (see the Mimic)

   `layer` (a number, 0 if missing) sets who is drawn on top: higher is later.

   Vent and duct crawlers also set sys ('vent' or 'duct'), every (seconds
   between move chances), letter (on the map) and lure / heat / shock (how
   the audio lure, the heater and the vent shock affect them), and use
   crawl() below to move.
   ===================================================================== */

// ---------- the roster ----------
const CHARS = [];   // every character, in game order (this is the custom night grid's order)
const CHAR = {};    // the same characters by id: CHAR.fre is Freddy
function defChar(def) {
  if (def.mimic === undefined) def.mimic = true;
  CHARS.push(def);
  CHAR[def.id] = def;
  return def;
}

// ---------- saved progress ----------
// Filled in by loadProgress() once every chars-...js file has added its characters (main.js calls it).
let levels = {};      // { fre: 5, bon: 0, ... } the level picked for each character (30 = X)
let spPicked = {};    // { bnt: true } which characters are switched to their SP version
let best = null;      // the hardest night survived: { sum, levels }
let cleared = [];     // beaten challenges, as clearKey(): "Name v1"
let savedTicks = [];  // everything saved in `cleared`, including challenges this version doesn't know
let kills = {};       // how many times each character has got you: { fre: 3 }
// The two MARKS a challenge can earn on top of its ✓ (on request, 2026-12-23): `coin` for beating it
// without using a death coin, `fast` for beating it without Time faster. Each is a list of clearKey()s,
// saved as 'marks' (a new key, so nothing saved before changes, and challenges beaten before this
// version have no marks until they're beaten again that way). Like the ✓s, nothing in it is ever
// removed, even keys this version doesn't know.
// A third mark, `both` (a purple dual check, on request, 2026-12-24), is for doing both in ONE night:
// having the other two from different nights doesn't give it.
let marks = { coin: [], fast: [], both: [] };
const MARK_INFO = {
  coin: { sym: '☠', text: 'Beaten without a death coin', name: 'No death coin' },
  fast: { sym: '1×', text: 'Beaten without Time faster', name: 'No speed up' },
  both: { sym: '✓✓', text: 'Beaten without either, in one night', name: 'No death coin and no speed up' },
};
// (A mark saved under one of the challenge's old keys counts too: presetKeys in challenges.js.)
const hasMark = (kind, p) => presetKeys(p).some(k => marks[kind].includes(k)) && cleared.includes(clearKey(p));
let captionsOn = true;

function loadProgress() {
  const saved = store.get('levels', null);
  for (const c of CHARS) levels[c.id] = clampLevel((saved || {})[c.id] ?? 0);
  // First visit: start on the first challenge, so Start night has someone in it.
  if (!saved) for (const c of CHARS) levels[c.id] = PRESETS[0].levels[c.id] || 0;
  spPicked = store.get('sp', {});
  best = store.get('best', null);
  savedTicks = store.get('cleared', []);
  // The ✓s that count today: each challenge whose key (or an old key in its `was`) is saved.
  cleared = PRESETS.filter(p => presetKeys(p).some(k => savedTicks.includes(k))).map(clearKey);
  kills = store.get('kills', {});
  const savedMarks = store.get('marks', {});
  for (const kind in MARK_INFO) marks[kind] = Array.isArray(savedMarks[kind]) ? savedMarks[kind] : [];
  captionsOn = store.get('captions', true);
}
const saveLevels = () => { store.set('levels', levels); store.set('sp', spPicked); };

// Is the SP version of character id picked (and the character on)?
const spOn = id => !!spPicked[id] && levels[id] > 0 && !!CHAR[id].sp;

// Tonight's score: the levels added up (X counts as 30). SP versions add nothing.
const nightScore = () => CHARS.reduce((sum, c) => sum + levels[c.id], 0);
const MAX_SCORE = () => CHARS.length * MAX_LEVEL;

// ---------- tonight ----------
let G = null;        // everything about the night being played
let dirty = false;   // true = redraw the screen straight away (main.js)
let uidNext = 1;     // every instance gets its own number (used to tell clicks apart)

// The keyboard, mouse and Flashlight button can each hold the flashlight on (input.js sets these).
let flashKey = false, flashMouse = false, flashButton = false;
// The heater is HELD (like Frickbears): the Q key, or either Heater button. input.js sets these.
let heaterKey = false, heaterButton = false;
// Where the pointer is aiming (filled in by input.js):
//   where   'L' or 'R' (a doorway), 'office', 'feed' (the camera picture) or null
//   r, c    the row and column of characters it's over in that picture
//   x, y    pixels from the view's top left (for the circle of light)
const aim = { where: null, r: 0, c: 0, x: 0, y: 0 };
// The flashlight's circle, in characters (half its width and half its height).
const BEAM_C = 5, BEAM_R = 2.5;

// Start a fresh night with the current levels.
function newGame() {
  G = {
    t: 0,                 // game clock: seconds since 12 AM (runs faster with the Time faster item)
    real: 0,              // real seconds since the night started (for timers and captions)
    timeMult: 1,
    power: 100, powerOut: false, outT: 0,
    heat: 0, hotWarned: 0, fanMult: 1,
    coins: 0, lives: 0,
    doors: { L: false, R: false }, ventDoor: false,
    cam: false, tab: 'cams', camRoom: 'stage', staticUntil: 0,
    mask: false, fan: false, heater: false,
    broken: {},           // { fan: 12.5 } a system is broken until that `real` time
    baby: null,           // which system 8-bit Baby is sitting on
    soundOff: false,      // Phantom Chica switched the sound system off
    rebootT: 0,           // the sound system is rebooting (seconds left)
    insts: [],            // every character instance in play tonight
    captions: [], note: '', noteUntil: 0,
    camCoins: [], coinT: COIN_EVERY,
    lure: null, lureT: 0, lureTick: false,   // the audio lure: { room } while it plays
    heaterT: 0, heaterTick: false,
    vshock: null, vshockCool: 0,
    snare: null, ventTool: 'snare',   // the vent snare's room (or null), and which tool a vent click uses
    shockCool: 0, shockFlash: 0,
    cup: { liquid: null, fill: 0 }, pouring: null,
    removed: [],          // ids taken out with a death coin
    mini: null,           // a jumpscare that doesn't kill, while it shows: { id, lines, until }
    dark: false,          // Shadow Bonnie's darkness is over everything
    bought: { death: 0, battery: 0, beartrap: 0, faster: 0, mimic: 0 },
    lastBought: null,     // the last shop item bought (what the Mimic Ball copies)
    picking: false,       // choosing who to use a death coin on
    over: false, paused: false, pace: 1,
  };
  for (const c of CHARS) if (levels[c.id] > 0) spawn(c, levels[c.id], { sp: spOn(c.id) });
  G.pace = crowdPace(G.insts.length);
  for (const c of CHARS) if (levels[c.id] > 0 && c.nightStart) c.nightStart(G.insts.find(me => me.def === c));
}

// Put one character into the night. The Mimic uses this too, to make a copy (opts.mimic).
function spawn(def, level, opts = {}) {
  const me = { uid: uidNext++, def, id: def.id, level, lv: effLevel(level), mimic: !!opts.mimic, sp: !!opts.sp, done: false };
  G.insts.push(me);
  if (def.init) def.init(me);
  return me;
}
// Start a character over from scratch (after a beartrap caught it).
function resetInst(me) {
  for (const k of Object.keys(me)) if (!['uid', 'def', 'id', 'level', 'lv', 'mimic', 'sp', 'done'].includes(k)) delete me[k];
  if (me.def.init) me.def.init(me);
}
// The main (non-Mimic) instance of a character tonight, or undefined.
const inst = id => G.insts.find(me => me.id === id && !me.mimic);
// Is character id on tonight (and not taken out with a death coin)?
const isOn = id => !!G && G.insts.some(me => me.id === id && !me.mimic && !G.removed.includes(id));
// Every instance still in play.
const live = () => G.insts.filter(me => !me.done && !G.removed.includes(me.id));

// ---------- small helpers for the characters ----------
// A chance that works L times in 20 (always at level 20 and up, before effLevel).
const chance = (me, mult = 1) => Math.random() < me.lv / 20 * mult;
// How long to wait before the next attack. A Mimic copy only does one attack, so it starts soon.
const waitFor = (me, lo, hi) => me.mimic ? rand(1.5, 3) : rand(lo, hi);
// The CSS class for a character's color: the Mimic's own when it's a copy (it only copies the rules,
// never the look).
const charCls = me => 'c-' + (me.mimic ? 'mim' : me.id);
const nameOf = me => me.mimic ? `The Mimic (as ${me.def.name})` : me.def.name;
// What a character looks like: its own drawing, or the Mimic's when it's a copy (and Endo-01's on the
// cameras when SP Endo-01 is on).
function look(me, lines, where) {
  if (where === 'cam' && isOn('en1') && inst('en1').sp && CHAR.en1.art) return CHAR.en1.art.cam;
  if (!me.mimic) return lines;
  const opts = CHAR.mim.art.sizes;
  return opts.reduce((bestFit, o) => o.length <= lines.length && o.length > bestFit.length ? o : bestFit, opts[0]);
}
// The class that makes part of a picture clickable for this instance (see press() above).
const hit = (me, tagName) => `hit h-${me.uid}-${tagName}`;

// One attack is over. A Mimic copy disappears after one; the real character carries on.
function endCycle(me) { if (me.mimic) me.done = true; }
// The player clearly fended it off: a Fazcoin (unless it gives none), and the attack is over.
function fended(me) {
  if (!me.def.noCoins) earnCoin();
  endCycle(me);
}
function earnCoin(n = 1) { G.coins += n; sfx.coin(); dirty = true; }

// Show a caption: what someone says, with their name (see the top of index.html's #captions).
function say(who, text, pitch = 500) {
  const name = typeof who === 'string' ? who : who.def ? (who.mimic ? 'The Mimic' : who.def.name) : who.name;
  const cls = typeof who === 'string' ? '' : who.def ? charCls(who) : 'c-' + who.id;
  G.captions.push({ name, cls, text, until: G.real + CAPTION_TIME });
  if (G.captions.length > 3) G.captions.shift();
  sfx.speak(pitch);
  dirty = true;
}
// A short message at the top of the view.
function note(text, secs = 2.5) { G.note = text; G.noteUntil = G.real + secs; dirty = true; }
// A jumpscare that doesn't end the night (Phantom Freddy, Phantom Chica, Helpy, BB, JJ...): the
// character's big drawing over the view for a second, with a shorter scream.
function miniScare(me, secs = 1) {
  const who = me.mimic ? CHAR.mim : me.def;
  G.mini = { id: who.id, lines: who.scare, until: G.real + secs };
  sfx.miniScream();
  dirty = true;
}
// Use some power right away (Foxy hitting the door, Glamrock Freddy charging...).
function drain(amount) { G.power -= amount; }
// Add heat right away (the Flamethrower endo, the heater).
function heatUp(amount) { G.heat = clamp(G.heat + amount, 0, 100); }

// ---------- systems ----------
// A system is off while the power is out, while 8-bit Baby sits on it, while something has broken it,
// or (the sound system) after Phantom Chica switched it off.
function sysOff(name) {
  if (!G || G.powerOut) return true;
  if (G.baby === name) return true;
  if ((G.broken[name] || 0) > G.real) return true;
  if (name === 'sound' && (G.soundOff || G.rebootT > 0)) return true;
  return false;
}
// Break a system for `secs` seconds. Doors fly open, the flashlight goes out, and so on.
function breakSys(name, secs) {
  G.broken[name] = Math.max(G.broken[name] || 0, G.real + secs);
  switchOff(name);
}
// Switch off whatever uses a system that just stopped working.
function switchOff(name) {
  if (name === 'doors') G.doors = { L: false, R: false };
  if (name === 'vents') G.ventDoor = false;
  if (name === 'cams' && G.cam) lowerCam();
  if (name === 'fan') G.fan = false;
  if (name === 'heater') G.heater = false;
  if (name === 'sound') G.lure = null;
  dirty = true;
}
const doorShut = side => G.doors[side];
// Are you watching this camera right now (monitor up, on the CAMS tab, on that room)?
const viewing = room => G.cam && G.tab === 'cams' && G.camRoom === room && !sysOff('cams');
const onCams = () => G.cam && G.tab === 'cams' && !sysOff('cams');
// The flashlight is on: held, not broken or taken, not with the mask on.
const flashOn = () => !!G && (flashKey || flashMouse || flashButton) && !sysOff('light') && !G.mask;
// Is the light on a spot? `where` is 'office', 'feed', 'L' or 'R'; r and c are in characters.
function lit(where, r, c, rx = BEAM_C, ry = BEAM_R) {
  if (!flashOn() || aim.where !== where) return false;
  if (where === 'feed' && !onCams()) return false;
  if ((where === 'office' || where === 'L' || where === 'R') && G.cam) return false;
  return ((aim.r - r) / ry) ** 2 + ((aim.c - c) / rx) ** 2 <= 1;
}
// Is the light in a doorway at all? (A shut door blocks it.)
const litDoor = side => flashOn() && !G.cam && aim.where === side && !doorShut(side);
// Which tabs the monitor has tonight. (GAMES, the minigames in minigames.js, is there every night.)
const tabsOn = () => ['cams', ...(crawlersOn('vent') || crawlersOn('duct') ? ['vents'] : []), 'shop', 'games'];
// Is anyone crawling in the vents (or the ducts) tonight? The Mimic can copy a crawler, so it counts too.
const crawlersOn = sys => !!G && G.insts.some(me => (me.def.sys === sys && !me.mimic) || (me.id === 'mim' && CHARS.some(c => c.sys === sys && c.mimic && isOn(c.id))));

// ---------- the clock ----------
const hourOf = t => Math.min(NIGHT_HOURS, Math.floor(t / HOUR_SECONDS));
const hourLabel = h => h === 0 ? '12 AM' : h + ' AM';
// The clock at the top, to the minute (on request): "12:37 AM". Each in-game hour is HOUR_SECONDS real
// seconds, so one in-game minute is HOUR_SECONDS / 60 of them (0.75 s). padStart(2, '0') turns 7 into 07.
function clockLabel(t) {
  const h = hourOf(t);
  const m = h >= NIGHT_HOURS ? 0 : Math.floor((t % HOUR_SECONDS) / HOUR_SECONDS * 60);
  return `${h === 0 ? 12 : h}:${String(m).padStart(2, '0')} AM`;
}

// ---------- the update (called every frame by main.js) ----------
function update(dt) {
  if (!G || G.over || G.paused) return;
  G.real += dt;
  G.t += dt * G.timeMult;
  if (G.t >= NIGHT_LENGTH) { win(); return; }

  // Ticks shared by every crawler this frame (the lure's tug and the heater's push).
  G.lureTick = false;
  if (G.lure) {
    G.lureT -= dt;
    if (G.lureT <= 0) { G.lureT = LURE_TICK; G.lureTick = true; }
    if (sysOff('sound')) G.lure = null;   // (the lure itself never runs out: see playLure)
  }
  // The heater runs only while it's held (Q or a Heater button). The first push comes HEATER_STEP after
  // you start holding it.
  const held = (heaterKey || heaterButton) && !sysOff('heater');
  if (held !== G.heater) { G.heater = held; G.heaterT = HEATER_STEP; sfx.heater(held); dirty = true; }
  G.heaterTick = false;
  if (G.heater) {
    G.heaterT -= dt;
    if (G.heaterT <= 0) { G.heaterT = HEATER_STEP; G.heaterTick = true; }
  }
  updateVentShock(dt);
  G.shockCool = Math.max(0, G.shockCool - dt);
  if (G.rebootT > 0) { G.rebootT -= dt; if (G.rebootT <= 0) { G.soundOff = false; note('SOUND SYSTEM BACK ON'); } }
  if (G.pouring && onCams() && G.camRoom === 'kitchen') pourDrink(dt);

  // Everyone's own rules. (fanMult is reset first: the Flamethrower endo lowers it while he's there.)
  G.fanMult = 1;
  for (const me of live()) {
    if (me.def.update) me.def.update(me, dt);
    if (G.over) return;
  }
  // Mimic copies that finished their one attack leave the night.
  G.insts = G.insts.filter(me => !(me.mimic && me.done));

  updatePower(dt);
  if (G.over) return;
  updateHeat(dt);
  if (G.over) return;
  updateCoins(dt);
  updateMinigame(dt);   // the GAMES tab (minigames.js): a game being played moves on, or stops if you left it
  G.captions = G.captions.filter(c => c.until > G.real);
}

// ---------- power ----------
// How many things are using power right now (the USAGE meter).
function powerUnits() {
  if (G.powerOut) return 0;
  return (G.doors.L ? 1 : 0) + (G.doors.R ? 1 : 0) + (G.ventDoor ? 1 : 0) + (G.cam ? 1 : 0) +
    (flashOn() ? 1 : 0) + (G.fan ? 1 : 0) + (G.heater ? 1 : 0);
}
function updatePower(dt) {
  if (G.powerOut) {
    // In the dark: Freddy comes in a few seconds later (whether he's on tonight or not).
    G.outT -= dt;
    if (G.outT <= 0) lose({ def: CHAR.fre, id: 'fre', mimic: false }, { dark: true });
    return;
  }
  G.power -= powerUnits() * UNIT_DRAIN * (G.powerMul || 1) * dt;   // (powerMul: Draft night's Power saver)
  if (G.power <= 0) powerOutStart();
}
function powerOutStart() {
  // Draft night's Backup generator: the first power-out of a night puts the power back instead.
  if (G.backup && !G.backupUsed) {
    G.backupUsed = true;
    G.power = BACKUP_POWER;
    sfx.tone(110, 0.6, { type: 'sawtooth', vol: 0.15, slide: 160 });
    note('BACKUP GENERATOR: POWER BACK TO ' + BACKUP_POWER + '%', 3);
    return;
  }
  G.power = 0;
  G.powerOut = true;
  G.outT = rand(...POWER_OUT_DELAY);
  G.doors = { L: false, R: false };
  G.ventDoor = false;
  G.fan = false;
  G.heater = false;
  if (G.cam) lowerCam();
  G.lure = null;
  sfx.powerDown();
  sfx.humOff();
  dirty = true;
}

// ---------- heat ----------
function updateHeat(dt) {
  let rate = AMBIENT_HEAT * (G.heatMul || 1);   // (heatMul: Draft night's Cool fan)
  if (G.heater && !sysOff('heater')) rate += HEATER_HEAT;
  if (G.fan && !sysOff('fan')) rate -= FAN_COOL * G.fanMult;
  G.heat = clamp(G.heat + rate * dt, 0, 100);
  // A heavy breath at each warning mark (70%, 85%); cooling down below a mark lets it warn again.
  if (G.hotWarned < HOT_WARN.length && G.heat >= HOT_WARN[G.hotWarned]) { G.hotWarned++; sfx.hot(); }
  while (G.hotWarned > 0 && G.heat < HOT_WARN[G.hotWarned - 1] - 10) G.hotWarned--;
  if (G.heat >= 100) passOut();
}
// How hot it is, from 0 (cold) to 1 (as hot as it gets): Bonnie and Jack-O Bonnie speed up with it.
const heatFrac = () => G.heat / 100;

// ---------- Fazcoins on the cameras ----------
function updateCoins(dt) {
  G.camCoins = G.camCoins.filter(k => k.until > G.real);
  G.coinT -= dt;
  if (G.coinT > 0) return;
  G.coinT = COIN_EVERY * (G.coinMul || 1) * rand(0.7, 1.3);   // (coinMul: Draft night's Coin finder)
  if (G.camCoins.length >= COINS_ON_CAMS) return;
  const room = pick(CAM_ORDER);
  // In the Kitchen, coins stay above the drink taps (rows 3 to 7), so they never cover a tap.
  const r = room === 'kitchen' ? pick([1, 2, 8, 9]) : Math.floor(rand(2, 9));
  G.camCoins.push({ room, r, c: Math.floor(rand(3, 35)), until: G.real + COIN_STAY });
}
function collectCoin(i) {
  if (!G.camCoins[i]) return;
  G.camCoins.splice(i, 1);
  earnCoin();
}

// ---------- the player's controls ----------
function toggleDoor(side) {
  if (!G || G.over || G.paused) return;
  if (sysOff('doors')) { sfx.deny(); return; }
  G.doors[side] = !G.doors[side];
  sfx.door(side);
  dirty = true;
}
function toggleVentDoor() {
  if (!G || G.over || G.paused || !crawlersOn('vent')) return;
  if (sysOff('vents')) { sfx.deny(); return; }
  G.ventDoor = !G.ventDoor;
  sfx.ventDoor();
  dirty = true;
}
function toggleCam() {
  if (!G || G.over || G.paused) return;
  if (G.cam) { lowerCam(); return; }
  if (G.mask || sysOff('cams')) { sfx.deny(); return; }
  G.cam = true;
  sfx.cam();
  G.staticUntil = G.real + 0.2;
  for (const me of live()) if (me.def.camUp) me.def.camUp(me);
  dirty = true;
}
function lowerCam() {
  if (!G.cam) return;
  G.cam = false;
  G.pouring = null;
  sfx.cam();
  for (const me of live()) if (me.def.camDown) me.def.camDown(me);
  dirty = true;
}
function setCam(room) {
  if (!G || G.over || G.paused || !ROOMS[room]) return;
  if (!G.cam) toggleCam();
  if (!G.cam) return;
  G.tab = 'cams';
  if (G.camRoom !== room) { G.camRoom = room; G.staticUntil = G.real + 0.25; sfx.stat(); }
  G.pouring = null;
  dirty = true;
}
function setTab(tab) {
  if (!G || G.over || G.paused || !tabsOn().includes(tab)) return;
  if (!G.cam) toggleCam();
  if (!G.cam) return;
  G.tab = tab;
  if (G.picking !== 'free') G.picking = false;   // (a Mimic Ball's free death coin waits until it's used)
  sfx.click();
  dirty = true;
}
function toggleMask() {
  if (!G || G.over || G.paused) return;
  if (G.cam) { sfx.deny(); return; }
  G.mask = !G.mask;
  sfx.mask(G.mask);
  if (G.mask) for (const me of live()) if (me.def.maskOn) me.def.maskOn(me);
  dirty = true;
}
function toggleFan() {
  if (!G || G.over || G.paused) return;
  if (sysOff('fan')) { sfx.deny(); return; }
  G.fan = !G.fan;
  sfx.fan(G.fan);
  dirty = true;
}
// The heater is held, not switched (like Frickbears): see heaterKey / heaterButton, and the top of update().
// Pressing it while it can't work (8-bit Baby, broken, no power) gives the "can't do that" sound.
function heaterDenied() {
  if (!G || G.over || G.paused || !sysOff('heater')) return false;
  sfx.deny();
  return true;
}
// The Wind button (or W on a camera): whoever has a music box on this camera gets wound.
function windHere() {
  if (!G || G.over || G.paused || !onCams()) return;
  if (sysOff('sound')) { sfx.deny(); note('THE SOUND SYSTEM IS OFF'); return; }
  let used = false;
  for (const me of live()) if (me.def.wind && me.def.wind(me, G.camRoom)) used = true;
  if (!used) sfx.deny();
  dirty = true;
}
// The SHOCK button: zaps the camera you're looking at.
function camShock() {
  if (!G || G.over || G.paused || !onCams()) return;
  if (G.shockCool > 0) { sfx.deny(); return; }
  G.shockCool = SHOCK_COOL;
  G.shockFlash = G.real + 0.25;
  sfx.shock();
  for (const me of live()) if (me.def.shocked) me.def.shocked(me, G.camRoom);
  dirty = true;
}
// Phantom Chica's jumpscare switched the sound system off: REBOOT SOUND brings it back after a moment.
function rebootSound() {
  if (!G || !G.soundOff || G.rebootT > 0) return;
  G.rebootT = 2;
  sfx.click();
  note('REBOOTING SOUND...');
}

// ---------- the ducts: the audio lure ----------
// The audio lure (like Frickbears 3's): it keeps playing in its room until you move it to another room,
// or click its own room again to stop it. Only one plays at a time.
function playLure(room) {
  if (!G || G.over || G.paused) return;
  if (sysOff('sound')) { sfx.deny(); note('THE SOUND SYSTEM IS OFF'); return; }
  if (G.lure && G.lure.room === room) { G.lure = null; sfx.click(); dirty = true; return; }
  G.lure = { room };
  G.lureT = 0;
  sfx.lure();
  dirty = true;
}

// ---------- the vents: the controlled shock ----------
function placeVentShock(room) {
  if (!G || G.over || G.paused) return;
  if (sysOff('vents') || G.vshock || G.vshockCool > 0) { sfx.deny(); return; }
  G.vshock = { room, t: VSHOCK_WINDUP, tickT: 0 };
  dirty = true;
}
function updateVentShock(dt) {
  G.vshockCool = Math.max(0, G.vshockCool - dt);
  const S = G.vshock;
  if (!S) return;
  if (sysOff('vents')) { G.vshock = null; return; }
  S.t -= dt;
  S.tickT -= dt;
  if (S.tickT <= 0) { S.tickT = 0.3; sfx.shockWind(1 - S.t / VSHOCK_WINDUP); }
  if (S.t > 0) return;
  // ZAP: everyone in that room goes back to the start of the vent.
  sfx.ventZap();
  for (const me of live()) {
    if (me.def.sys === 'vent' && me.room === S.room) { crawlBack(me); fended(me); }
  }
  G.vshock = null;
  G.vshockCool = VSHOCK_COOL;
  dirty = true;
}

// ---------- the vents: the vent snare (like UCN) ----------
// One snare at a time, on one of the three rooms around the end of the right vent (MAPS.vent.snares).
// A crawler with `snare: true` (Mangle) that steps into it is caught and sent back to the start (a coin);
// the others crawl straight through. Clicking the snare's room again takes it away.
function placeSnare(room) {
  if (!G || G.over || G.paused) return;
  if (sysOff('vents') || !MAPS.vent.snares.includes(room)) { sfx.deny(); return; }
  G.snare = G.snare === room ? null : room;
  sfx.tone(G.snare ? 520 : 300, 0.1, { type: 'square', vol: 0.1, pan: 0.6 });
  dirty = true;
}
// Which tool a click on the vent map uses: 'snare' or 'shock' (the two buttons over the map).
function setVentTool(tool) { if (G) { G.ventTool = tool; sfx.click(); dirty = true; } }

// ---------- crawling through the vents and ducts ----------
// Start a crawler at the beginning of its map (one of its start rooms).
function crawlStart(me) {
  me.sys = me.def.sys;
  me.room = startRoom(me.sys);
  me.moveT = me.def.every;
  me.endT = 0;
  me.waitT = 0;
  me.movedAt = G.real;
}
function crawlBack(me) {
  me.room = startRoom(me.sys);
  me.moveT = me.def.every;
  me.endT = 0;
  me.waitT = 0;
  me.movedAt = G.real;
  dirty = true;
}
// Move a crawler along. Returns 'arrived' on the frame it reaches an end of its map.
// The lure, the heater, the vent snare and the vent shock's wind-up all work on it here, each as
// strongly as the character's own `lure`, `heat`, `snare` and `shock` say.
function crawl(me, dt) {
  const d = me.def, m = MAPS[me.sys], before = me.room;
  if (me.sys === 'duct' && !isEnd('duct', me.room)) {
    // (Like Frickbears, a crawler already at an office vent ignores both the lure and the heater.)
    if (G.lure && G.lureTick && me.room !== G.lure.room && Math.random() < Math.abs(d.lure) * LURE_PULL) {
      me.room = d.lure < 0 ? stepAway('duct', me.room, G.lure.room) : stepToward('duct', me.room, G.lure.room);
    }
    if (G.heaterTick && d.heat && !m.starts.includes(me.room)) me.room = stepRoom('duct', me.room, true);
  }
  let rate = 1;
  if (me.sys === 'vent' && G.vshock) {
    const apart = roomsApart('vent', me.room, G.vshock.room);
    if (apart <= VSHOCK_SLOW_RANGE) rate = clamp(1 - (1 - VSHOCK_SLOW) * d.shock, 0.1, 1);
    if (apart === 1 && Math.random() < VSHOCK_PULL * d.shock * dt) me.room = G.vshock.room;
  }
  if (me.room !== before) {
    sfx.ventMove(m.rooms[me.room].dist, me.sys === 'vent' ? 0.6 : -0.6);
    me.endT = 0; me.movedAt = G.real; dirty = true;
    if (snared(me)) return null;
  }
  if (isEnd(me.sys, me.room)) return null;
  me.moveT -= dt * G.pace * rate;
  if (me.moveT > 0) return null;
  me.moveT = d.every;
  if (!chance(me)) return null;
  // Like Five Nights at Frickbear's 3, a lure playing in a crawler's OWN room holds it in place: each
  // move it would make is skipped with a chance of its `lure` times LURE_HOLD (config.js).
  if (me.sys === 'duct' && G.lure && G.lure.room === me.room && d.lure > 0 && Math.random() < d.lure * LURE_HOLD) return null;
  me.room = stepRoom(me.sys, me.room);
  me.movedAt = G.real;
  dirty = true;
  if (snared(me)) return null;
  if (isEnd(me.sys, me.room)) { sfx.ventBang(me.sys === 'vent' ? 0.6 : -0.6); return 'arrived'; }
  sfx.ventMove(m.rooms[me.room].dist, me.sys === 'vent' ? 0.6 : -0.6);
  return null;
}
// Did a snare-able crawler just step into the vent snare? Then it's caught: back to the start.
function snared(me) {
  if (me.sys !== 'vent' || !me.def.snare || !G.snare || me.room !== G.snare || sysOff('vents')) return false;
  sfx.noise(0.2, { vol: 0.4, freq: 1200, pan: 0.6 });
  sfx.tone(180, 0.3, { type: 'square', vol: 0.15, slide: -100, pan: 0.6 });
  crawlBack(me);
  fended(me);
  return true;
}
// The usual rules at the end of the RIGHT vent: a shut vent door sends the crawler back (a bang and a
// coin); an open one gives you `window` seconds to shut it, or it gets you. A crawler with `waits: true`
// (Mangle, like in UCN) doesn't give up at a shut door: it waits behind it (the door keeps costing power)
// and climbs in once it's opened, unless it gives up after VENT_GIVE_UP seconds (no coin).
function ventEnd(me, dt, arrived, window = reactWindow(me.lv)) {
  if (!isEnd('vent', me.room)) return;
  if (G.ventDoor) {
    if (!me.def.waits) { sfx.bang('R'); crawlBack(me); fended(me); return; }
    me.endT = 0;
    me.waitT += dt;
    if (me.waitT > VENT_GIVE_UP) { crawlBack(me); endCycle(me); }
    return;
  }
  me.endT += dt;
  if (me.endT > window) lose(me);
}
// The usual rules at the end of the LEFT ducts: there's no door, so it climbs in after ductWindow
// (and at an office vent neither the lure nor the heater can stop it any more).
function ductEnd(me, dt) {
  if (!isEnd('duct', me.room)) return;
  me.endT += dt;
  if (me.endT > ductWindow(me.lv)) lose(me);
}

// ---------- the drink station (the clowns) ----------
// Hold a tap on CAM 10 (Kitchen) to fill the cup. Pouring a different drink into a cup that already
// has one spoils it ("mixed").
function startPour(liquid) {
  if (!G || G.over || G.paused || !onCams() || G.camRoom !== 'kitchen') return;
  G.pouring = liquid;
}
function stopPour() { if (G) G.pouring = null; }
function pourDrink(dt) {
  const cup = G.cup;
  if (cup.fill > 0 && cup.liquid !== G.pouring) cup.liquid = 'mixed';
  else if (!cup.liquid) cup.liquid = G.pouring;
  cup.fill = Math.min(120, cup.fill + 45 * dt);
  dirty = true;
}
function emptyCup() { G.cup = { liquid: null, fill: 0 }; dirty = true; }

// ---------- the shop ----------
// What an item costs right now: its price (SHOP in config.js), times Funtime Chica's markup while she's
// running the shop (chars-ps.js), rounded up.
const shopMarkup = () => G && live().some(me => me.id === 'fch' && me.shop) ? fchMarkup() : 1;
// The MIMIC BALL (on request, 2026-12-23: "works like FB3", from the Five Nights at Frickbear's 3 wiki):
// a copy of the last item you bought (G.lastBought), for MIMIC_BALL_MARKUP times that item's price. The
// copy ignores the item's stock (that's the point), and it's used straight away, like the item would be
// (a copied death coin lets you pick someone, already paid for). Rockstar Bonnie's guitar can't be copied.
const lastItemBase = () => G && G.lastBought ? SHOP[G.lastBought].cost * MIMIC_BALL_MARKUP : 0;
const priceOf = item => Math.ceil((item === 'guitar' ? guitarBase() : item === 'mimic' ? lastItemBase() : SHOP[item].cost) * shopMarkup());
// (Draft night's "Free death coin" head start makes the night's first death coin cost nothing: G.freeDeath.)
const deathCost = () => G && G.freeDeath ? 0 : priceOf('death');
const guitarBase = () => isOn('rsb') ? Math.round(byLevel(levels.rsb === LEVEL_X ? 30 : levels.rsb, ...GUITAR_PRICE)) : 0;
const guitarCost = () => priceOf('guitar');
// What an item does (for buying it, and for a Mimic Ball copy of it).
function useItem(item) {
  if (item === 'battery') G.power = Math.min(100, G.power + SHOP.battery.power);
  if (item === 'beartrap') G.lives++;
  if (item === 'faster') G.timeMult += SHOP.faster.boost;
}
function buy(item) {
  if (!G || G.over || G.paused) return;
  const left = n => SHOP[item].stock - G.bought[item];
  const cost = item === 'death' ? deathCost() : priceOf(item);
  if (G.coins < cost) { sfx.deny(); return; }
  if (item === 'guitar') {
    const R = inst('rsb');
    if (!R || R.paid) { sfx.deny(); return; }
    R.paid = true;
    sfx.buy();
    note('ROCKSTAR BONNIE HAS HIS GUITAR BACK');
  } else if (item === 'mimic') {
    if (left() <= 0 || !G.lastBought) { sfx.deny(); return; }
    G.bought.mimic++;
    sfx.buy();
    note(`MIMIC BALL: ANOTHER ${SHOP_NAMES[G.lastBought].toUpperCase()}`);
    if (G.lastBought === 'death') { G.coins -= cost; G.picking = 'free'; dirty = true; return; }   // pick who (already paid)
    useItem(G.lastBought);
  } else {
    if (left() <= 0) { sfx.deny(); return; }
    if (item === 'death') { G.picking = true; sfx.click(); dirty = true; return; }   // pick who first
    G.bought[item]++;
    G.lastBought = item;
    useItem(item);
    sfx.buy();
  }
  G.coins -= cost;
  dirty = true;
}
// A death coin, used on character id: gone for the rest of the night (its Mimic copies too).
// (G.picking is 'free' for a Mimic Ball copy: already paid, and it doesn't count against the stock.)
function useDeathCoin(id) {
  const free = G && G.picking === 'free';
  if (!G || !G.picking || (!free && (G.coins < deathCost() || G.bought.death >= SHOP.death.stock))) return;
  if (!isOn(id)) return;
  if (!free) { G.coins -= deathCost(); G.bought.death++; G.lastBought = 'death'; G.freeDeath = false; }
  G.removed.push(id);
  for (const me of G.insts) if (me.id === id) { me.done = true; if (me.def.removed) me.def.removed(me); }
  G.picking = false;
  sfx.buy();
  note(`${CHAR[id].name.toUpperCase()} IS GONE FOR TONIGHT`);
  dirty = true;
}

// ---------- winning and losing ----------
function win() {
  G.over = true;
  sfx.humOff();
  sfx.silence(false);
  sfx.duck(false);
  sfx.chime();
  // A Draft night: run.js decides what happens next, and no best score, ✓ or mark is touched.
  if (draft) { showDraftWin(draftNightWon()); return; }
  const sum = nightScore();
  const isBest = !best || sum > best.sum;
  if (isBest) { best = { sum, levels: { ...levels } }; store.set('best', best); }
  const challenge = matchingPreset();
  let firstTime = false;
  const earned = {}, newMarks = [];
  if (challenge) {
    const key = clearKey(challenge), keys = presetKeys(challenge);
    // (An old key in `was` counts as already beaten; the new key is saved either way.)
    firstTime = !keys.some(k => savedTicks.includes(k));
    if (!savedTicks.includes(key)) { savedTicks.push(key); store.set('cleared', savedTicks); }
    if (!cleared.includes(key)) cleared.push(key);
    // The marks: no death coin used tonight (G.removed lists everyone one took out, a Mimic Ball copy
    // too), and no Time faster (G.timeMult only goes above 1 when one is bought or copied).
    earned.coin = G.removed.length === 0;
    earned.fast = G.timeMult === 1;
    earned.both = earned.coin && earned.fast;
    for (const kind in MARK_INFO) {
      if (!earned[kind] || marks[kind].includes(key)) continue;
      marks[kind].push(key);
      if (!keys.some(k => marks[kind].includes(k) && k !== key)) newMarks.push(kind);   // (not new if an old key had it)
    }
    store.set('marks', marks);
  }
  showWin(sum, isBest, challenge, firstTime, earned, newMarks);
}

// Something got you. `me` is the instance (or a stand-in like the power-out Freddy).
//   opts.dark  it came in the dark (the power ran out)
//   opts.what  who to name instead ("Chica's cupcake")
function lose(me, opts = {}) {
  if (G.over) return;
  // A beartrap from the shop catches it instead, once.
  if (G.lives > 0 && !opts.dark) {
    G.lives--;
    sfx.beartrap();
    note(`BEARTRAP! IT CAUGHT ${nameOf(me).toUpperCase()}`, 3);
    if (me.mimic) me.done = true;
    else if (me.uid) resetInst(me);
    return;
  }
  G.over = true;
  sfx.humOff();
  sfx.duck(false);
  sfx.silence(false);
  sfx.scream();
  const who = me.mimic ? CHAR.mim : me.def;
  countKill(who.id);
  // A character can give the Mimic its own jumpscare for when it copies them (Jackie does).
  const special = me.mimic && me.def.mimicScare;
  const big = special || who.scare || CHAR.fre.scare;
  const g = blank(artW(big), big.length);
  sprite(g, 0, 0, big, 'c-' + who.id);
  const killer = me.mimic ? `The Mimic got you, pretending to be ${me.def.name}.`
    : opts.what ? `${opts.what} got you.` : `${who.name} got you${opts.dark ? ' in the dark' : ''}.`;
  const times = kills[who.id];
  showScare(`${killer}<br><span class="quote ${'c-' + who.id}">"${who.line || '...'}"</span>` +
    `<br><span class="dim">${who.name} has got you ${times === 1 ? 'once' : times + ' times'}.</span>`, toHtml(g), true, special ? 'lunge' : '');
  if (draft) draftCaught();
}
// Passing out from the heat: not a character, so no jumpscare (a woozy face instead).
const PASSED_OUT = art(String.raw`
    ~   ~   ~   ~   ~
  ~    .-------.    ~
     /  x     x  \
 ~  |      o      |  ~
     \   _____   /
  ~    '-------'    ~
    ~   ~ z Z ~   ~`);
function passOut() {
  if (G.over) return;
  if (G.lives > 0) { G.lives--; G.heat = 60; sfx.beartrap(); note('BEARTRAP! YOU CAME TO JUST IN TIME', 3); return; }
  G.over = true;
  sfx.humOff();
  sfx.duck(false);
  sfx.silence(false);
  sfx.faint();
  countKill('heat');
  const g = blank(artW(PASSED_OUT), PASSED_OUT.length);
  sprite(g, 0, 0, PASSED_OUT, 'c-fire');
  showScare('You passed out from the heat. Use the fan!', toHtml(g), false);
  if (draft) draftCaught();
}
// The kill tally (saved): one more for whoever got you. Unknown ids in the saved tally are kept.
function countKill(id) {
  kills = store.get('kills', kills);
  kills[id] = (kills[id] || 0) + 1;
  store.set('kills', kills);
}

// ---------- pausing and starting ----------
function setPaused(p) {
  if (!G || G.over || currentScreen !== 'game') return;
  G.paused = p;
  flashKey = flashMouse = flashButton = heaterKey = heaterButton = false;
  stopPour();
  showPause(p);
  if (p) sfx.humOff(); else { if (!G.powerOut) sfx.humOn(); wakeLoop(); }
}
function startNight() {
  sfx.init();
  hideScare();
  newGame();
  if (draft) draftNightSetup();   // Draft night's head starts and upgrades (run.js)
  sfx.silence(G.insts.some(me => me.id === 'bal' && me.sp));   // SP Ballora: a silent night
  sfx.duck(false);
  show('game');
  sfx.humOn();
  dirty = true;
  wakeLoop();
}
