/* =====================================================================
   game.js: the RULES. How the night plays out, moment to moment.

   Everything about one night lives in a single object called G
   (time, power, doors, camera, where every character is...). The rules
   change G; render.js then draws whatever G says.

   The heart is update(dt), which main.js calls about 60 times a second.
   `dt` ("delta time") is how many seconds passed since the last call,
   for example 0.016. Multiplying every speed by dt keeps the game
   running at the same pace on fast and slow computers:
       power -= drainPerSecond * dt
   ===================================================================== */

// ---------- saved between nights ----------
// The custom night levels, one for each character in SETUP. Loaded from the browser; missing ones are 0.
let levels = (store.get('levels', []) || []).slice(0, SETUP.length);
while (levels.length < SETUP.length) levels.push(0);
levels = levels.map(clampLevel);
if (levels.every(l => l === 0)) levels = PRESETS[0].levels.slice();   // first visit: start on Warm-up

let best = store.get('best', null);   // hardest custom night survived: { sum, levels } or null

// The story: the furthest night reached, 1 to 5 (6 means the whole week is done). Never goes back down.
// It moves on when a night of the run is won (runNightWon in salvage.js); replays don't move it.
let storyNight = Math.max(1, Math.min(NIGHTS.length + 1, Math.round(Number(store.get('night', 1)) || 1)));

// How many times each character has got you, by its id: { fre: 3, bon: 1, ... }. Saved in the browser
// and shown on the game over and custom night screens.
let kills = store.get('kills', {}) || {};
// Add one to `id`'s tally, save it, and return a line for the game over screen like
// "Bonnie has got you 3 times." (`name` is what the line calls it.)
function countKill(id, name) {
  kills[id] = (kills[id] || 0) + 1;
  store.set('kills', kills);
  const n = kills[id];
  return `<br><span class="dim">${name} has got you ${n === 1 ? 'once' : n + ' times'}.</span>`;
}

// The challenges (from PRESETS) you've survived, saved by clearKey (name plus version, see data.js).
// RULE: the only saved ✓s ever deleted are those of challenges that got harder, which shows as their
// version going up. Everything else stays saved, even a ✓ this version of the game doesn't recognise.
// So there are two lists:
//   savedTicks: everything saved, minus outdated versions; this is the one written back;
//   cleared:    the ones that count today (a ✓ is shown only for these).
// outdated(key) is true for a key like "Warm-up v1" when Warm-up is now on a higher version.
const outdated = key => {
  const m = /^(.*) v(\d+)$/.exec(key);   // m[1] is the name, m[2] the version number
  const p = m && PRESETS.find(p => p.name === m[1]);
  return !!p && (p.v || 1) > Number(m[2]);
};
const savedTicks = [...new Set(store.get('cleared', []) || [])].filter(key => !outdated(key));
store.set('cleared', savedTicks);
let cleared = savedTicks.filter(key => PRESETS.some(p => clearKey(p) === key));

// Who you can pick on the custom night (on request, 2026-12-02: "have a character only unlock in the
// custom night tab after beating a night with them"). Saved as 'unlocked', a list of ids; it only ever
// grows (unlockTonight, when a night is won).
const unlocked = new Set(store.get('unlocked', []) || []);
const isUnlocked = c => unlocked.has(c.id);

// Which SP versions are picked on the custom night (SP in data.js), saved as 'sp': { bb: true, ... }.
// spOn('bb') says SP BB is in play right now: a custom night, picked, and BB above level 0.
let spPicked = store.get('sp', {}) || {};
const spOn = id => mode === 'custom' && !!spPicked[id] && !!G && !!G[id] && G[id].level > 0;
// Saves from before this rule have no list, so at start-up (boot, main.js) everyone that save must
// already have beaten a night with is unlocked:
//   - beating Night 1 means all five of the band (by the end of it they're all awake);
//   - everyone in a challenge with a ✓, or in the best custom night survived;
//   - everyone salvaged on the run whose night after was survived (not the ones you've just salvaged).
// It only adds to the list, never takes anything away.
function migrateUnlocks() {
  const add = id => unlocked.add(id);
  if (storyNight > 1) BAND.forEach(c => add(c.id));
  for (const p of PRESETS) if (cleared.includes(clearKey(p))) p.levels.forEach((lv, i) => lv && add(SETUP[i].id));
  if (best) (best.levels || []).forEach((lv, i) => lv && SETUP[i] && add(SETUP[i].id));
  if (run) run.salvaged.filter(id => !run.fresh.includes(id)).forEach(add);
  // Anyone who has seen the secret ending won Night 5 with all four secret friends on it (2026-12-15).
  if (Number(store.get('secretEndings', 0)) > 0) SECRETS.forEach(c => add(c.id));
  store.set('unlocked', [...unlocked]);
  // Locked ones can't be set on the custom night, so their saved level counts as 0.
  levels = levels.map((lv, i) => isUnlocked(SETUP[i]) ? lv : 0);
}
// A night was won: everyone who was on (above level 0) at the end of it is unlocked. Returns the ones
// that are new, for the 6 AM screen.
function unlockTonight() {
  const fresh = SETUP.filter(c => G[c.id] && G[c.id].level > 0 && !unlocked.has(c.id));
  fresh.forEach(c => unlocked.add(c.id));
  if (fresh.length) store.set('unlocked', [...unlocked]);
  return fresh;
}

// Which challenge matches the custom night levels EXACTLY, or null if none does.
// (Picking a challenge and then changing a level doesn't count.)
const matchingPreset = () => PRESETS.find(p => p.levels.every((lv, i) => lv === levels[i])) || null;

// A custom night's score: every level added up. The most is 5 x 20 = 100.
const nightScore = () => levels.reduce((total, lv) => total + lv, 0);
const MAX_SCORE = SETUP.length * MAX_LEVEL;

// ---------- the current night ----------
let G = null;        // all the state of the night in progress (built by newGame)
let dirty = true;    // "something changed, redraw now" (render.js also redraws 15x a second anyway)
// What kind of night is being played: 'run' (the next night of the run through the story, with the
// salvaged animatronics: salvage.js), 'story' (replaying a night you've beaten, just the band) or
// 'custom'. `nightNo` is the story night's number, and `tonight` holds tonight's levels at 12 AM.
// `tonightWake` is a story night's level changes by hour (`wake` in NIGHTS); custom nights have none.
let mode = 'custom', nightNo = 0, tonight = levels, tonightWake = {};
// The secret route's hidden friends you've found (salvage.js), with tonight's level for each: on a run
// they're never salvaged, so `tonight` has no level for them. Only a night of a run sets it (startNight).
let tonightSecrets = {};
// On a custom night they come from the custom night levels instead, like everyone else (they're at the
// end of SETUP since 2026-12-15).
const secretLevel = id => tonightSecrets[id] || (mode === 'custom' ? levelOf(byId[id]) || 0 : 0);

// The flashlight shines while F, the right mouse button or the Flashlight button is held down.
let flashKey = false, flashMouse = false, flashButton = false;
// Where the mouse pointer is aiming, worked out by input.js:
//   where  'office' (over the office picture), 'feed' (over the camera picture), 'doorL' / 'doorR'
//          (over a doorway), 'view' (anywhere else over the view) or null
//   r, c   the row and column of the character under the pointer, in that picture
//   x, y   the pointer's position in pixels inside the view (for drawing the light)
const aim = { where: null, r: 0, c: 0, x: 0, y: 0 };

// Is there power to use things right now? Not after a power-out.
const powered = () => !G.powerOut;
// Is the flashlight on? It needs power, BB may have run off with it (G.flashGoneUntil, threats.js), and
// the Penguin may have switched it off for a bit (locked, threats2.js). It works on the office AND the cameras.
const flashOn = () => (flashKey || flashMouse || flashButton) && powered() && G.t >= G.flashGoneUntil && !locked('flash') && !spOn('bb');
// Is the light's oval around the pointer on row r, column c? (dx / BEAM_COLS)² + (dy / BEAM_ROWS)² <= 1
// is the maths for "inside that oval".
const inBeam = (r, c) => {
  const dx = (aim.c - c) / BEAM_COLS, dy = (aim.r - r) / BEAM_ROWS;
  return dx * dx + dy * dy <= 1;
};
// Is the flashlight shining on row r, column c of the office? (Not while turned around: then the
// picture is the back of the office, G.back.)
const beamOn = (r, c) => flashOn() && !G.cam && !G.back && aim.where === 'office' && inBeam(r, c);
// Is the flashlight shining into doorway `side` ('L' or 'R')? Anywhere over the doorway counts.
const doorLit = side => flashOn() && !G.cam && !G.back && aim.where === 'door' + side;
// Are you looking at camera `room` right now?
const onCam = room => G.cam && G.camRoom === room;

// Turn seconds into the clock: with 30-second hours, 0-29s is 12 AM, 30-59s is 1 AM, and so on.
// The clock shows the minute, like "2:07 AM". With 30-second hours, an in-game minute is half a real
// second. padStart(2, '0') turns 7 into "07".
function clockLabel(t) {
  const minutes = Math.min(NIGHT_HOURS * 60, Math.floor(t / HOUR_SECONDS * 60));
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h === 0 ? 12 : h}:${String(m).padStart(2, '0')} AM`;
}

// The level of character c tonight (c is one of the descriptions in data.js, like BONNIE).
const levelOf = c => tonight[SETUP.indexOf(c)];

// A fresh walk for Bonnie or Chica: back on the stage, with a new route for Chica (maybe a fake-out).
const chicaRoute = () => Math.random() < CHICA_FAKE ? CHICA.routes.L : CHICA.routes.R;

// Build a fresh night.
function newGame() {
  G = {
    t: 0,                          // seconds since 12 AM
    power: 100,                    // percent
    doors: { L: false, R: false }, // true = closed
    cam: false,                    // is the monitor raised?
    camRoom: 'stage',              // which camera you are looking at
    mask: false,                   // are you wearing the mask?
    back: false,                   // turned around to face the back of the office? (toggleTurn)
    powerOut: false, outTimer: 0,
    over: false, paused: false,
    staticUntil: 0,                // camera shows static until this time (milliseconds)
    hour: 0,                       // the hour on the clock (0 = 12 AM), to spot when a new one starts

    // Freddy: `step` counts his laughs on this trip and `side` is the door he's heading for. At the
    // door, `push` is how far he's got pushing through it; `inside` means he's in your office, where
    // `maskT` counts how long the mask has been on.
    fre: { level: levelOf(FREDDY), side: 'L', step: 0, timer: FREDDY_INTERVAL * rand(0.7, 1.3), push: 0,
      rattleT: 0, inside: false, maskT: 0, deadline: 0 },
    // Bonnie and Chica: their route and how far along it they are (the last step is a doorway).
    // Bonnie also counts how long the door has been shut on him (`holdT`).
    bon: { level: levelOf(BONNIE), route: BONNIE.route, step: 0, timer: BONNIE_INTERVAL * rand(0.7, 1.3),
      deadline: 0, holdT: 0, knockT: 0 },
    chi: { level: levelOf(CHICA), route: chicaRoute(), step: 0, timer: CHICA_INTERVAL * rand(0.7, 1.3), deadline: 0 },
    // Foxy: 'cove' (stage 0 curtain shut, 1 peeking, 2 half out) or 'run' (on his way to the left door).
    fox: { level: levelOf(FOXY), phase: 'cove', stage: 0, timer: FOXY_INTERVAL * rand(0.7, 1.3), runT: 0, flashT: 0, stepT: 0 },
    // The Puppet's music box: how wound it is (percent), and the countdown once it's empty.
    pup: { level: levelOf(PUPPET), wind: 100, out: false, outTimer: 0, warnT: 0 },
    // How Freddy, Bonnie and Chica are posed on camera: { bon: { room: 'stage', i: 1 }, ... }.
    poses: {},
    caption: null,                 // a line of text at the top of the screen (say() in threats.js)
  };
  G.power = maxPower();            // 110 with the Large battery upgrade (tools.js)
  newTools();                      // tokens, the shop, vents, heat, shock (tools.js)
  newThreats();                    // the salvage locations' animatronics (threats.js)
  newArcade();                     // Toy Freddy's arcade games (arcade.js)
  updatePoses();
}

// ---------- camera poses (only for looks) ----------
// Each time Freddy, Bonnie or Chica walks into a room, they pick one of their poses for that room at
// random (POSES in art.js) and keep it until they leave, so the camera picture doesn't flicker
// between poses. This never changes what anyone does: it's only how they look on camera.
// (At a door their "room" is 'L' or 'R', which has no poses, so they pick again when they come back.)
function updatePoses() {
  for (const [id, room] of [['fre', freddyRoom()], ['bon', G.bon.route[G.bon.step]], ['chi', G.chi.route[G.chi.step]]]) {
    const p = G.poses[id];
    if (p && p.room === room) continue;
    const list = POSES[id][room] || [];
    G.poses[id] = { room, i: Math.floor(Math.random() * list.length) };
  }
}
// The pose someone is in on camera `room` (the first one if they haven't picked yet).
const poseOf = (id, room) => {
  const p = G.poses[id];
  return POSES[id][room][p && p.room === room ? p.i : 0];
};

// ---------- the main rule loop ----------
function update(dt) {
  G.t += dt;
  // Made it to 6 AM. (Not on Night 6, which ends when its timeline meter is full: threats3.js.)
  if (G.t >= HOUR_SECONDS * NIGHT_HOURS && !G.night6) return win();
  // A new hour on the clock: on story nights, some characters wake up or get busier (see wakeUp).
  const hour = Math.floor(G.t / HOUR_SECONDS);
  if (hour !== G.hour) { G.hour = hour; wakeUp(hour); spSummon(); }   // spSummon: SP Lolbit (threats.js)

  // With the Head start upgrade (salvage.js), nobody moves for the first HEAD_START seconds.
  const quiet = hasUpgrade('headstart') && G.t < HEAD_START;
  if (!quiet) updatePuppet(dt);   // the music box keeps unwinding even in a power-out
  if (G.over) return;

  if (G.powerOut) {
    // Power is out: nothing to do but wait in the dark.
    G.outTimer -= dt;
    if (G.outTimer <= 0) lose(FREDDY, null, true);
    return;
  }

  updatePower(dt);
  updateTools(dt);    // coins, the temperature (tools.js)
  updateArcade(dt);   // Toy Freddy's games, if one is on (arcade.js)
  if (quiet) return;
  // Each character in turn. `for...of` runs the function for each one; we stop as soon as one ends the night.
  for (const step of [updateFreddy, updateBonnie, updateChica, updateFoxy, updateThreats]) {
    if (G.over || G.powerOut) return;
    step(dt);
  }
  updatePoses();   // anyone who just walked into a room picks how they're posed there
}

// At the start of hour `hour`, change the levels the night's `wake` list says to, like { fox: 1 }:
// someone at level 0 starts moving from then on, and anyone already moving gets busier. A level is just
// a number in G (G.fox.level...), so each character's own update picks the new one up straight away.
// Object.entries turns { fox: 1, fre: 2 } into [['fox', 1], ['fre', 2]].
function wakeUp(hour) {
  for (const [id, level] of Object.entries(tonightWake[hour] || {})) {
    if (G.gone.includes(id)) continue;   // removed with a death coin (tools.js): stays off
    G[id].level = scaleLevel(level);     // through the difficulty (salvage.js)
  }
  dirty = true;
}

// How many things are using power right now: the monitor, each closed door, the flashlight, and the
// fan (tools.js), plus GFD_UNITS more while Glamrock Freddy is charging (threats2.js). The heater is
// free since 2026-12-16 (on request), but heats the office up faster (HEATER_HEAT in config.js).
// true counts as 1 and false as 0 when you add them up.
const powerUnits = () => G.cam + G.doors.L + G.doors.R + flashOn() + G.fan + (G.gfd && G.gfd.room ? GFD_UNITS : 0);

function updatePower(dt) {
  // The Night mode upgrade (salvage.js) makes the monitor cheaper to run.
  const monitor = G.cam * (hasUpgrade('nightmode') ? NIGHT_MODE_MUL : 1);
  G.power -= UNIT_DRAIN * (powerUnits() - G.cam + monitor) * dt;
  if (G.power <= 0) powerOutStart();
}

// ---------- the mask ----------
// Used for Freddy once he's in your office. V is his state; it needs maskT (seconds the mask has been
// on) and deadline. Returns 'gone' once the mask has been on for `hold` seconds, 'fail' when you didn't
// put it on in time, otherwise null. Taking the mask off early starts the count again, with a fresh
// chance to react.
function maskCheck(V, hold, dt) {
  if (G.mask) {
    V.maskT += dt;
    return V.maskT >= hold ? 'gone' : null;
  }
  if (V.maskT > 0) { V.maskT = 0; V.deadline = G.t + reactWindow(V.level); }
  return G.t >= V.deadline ? 'fail' : null;
}

// ---------- Freddy ----------
// Every so often he may move, and each move is a laugh from the side he's heading to (it gets louder
// as he gets closer). He walks FREDDY.routes (stage, dining area, then the hall on that side), so you can
// follow him on the cameras. After the third laugh he's at that door, and the door only SLOWS him down
// (on request): he pushes at it, three times slower while it's shut, and then he's in your office.
// There, the mask is what sends him back to the stage.
// The room he's in now, or null while he's at the door or in your office.
const freddyRoom = () => G.fre.step < FREDDY_STEPS ? FREDDY.routes[G.fre.side][G.fre.step] : null;
const freddyAtDoor = side => G.fre.step === FREDDY_STEPS && !G.fre.inside && G.fre.side === side;
function updateFreddy(dt) {
  const F = G.fre;
  if (F.level === 0) return;
  if (F.inside) {
    const result = maskCheck(F, MASK_HOLD, dt);
    if (result === 'gone') freddyHome();
    else if (result === 'fail') lose(FREDDY);
    return;
  }
  if (F.step === FREDDY_STEPS) {
    // At the door: pushing his way in. A shut door makes it go FREDDY_SHUT_SLOW times as fast, and
    // rattles while he works at it, so you know he's there.
    const shut = G.doors[F.side];
    F.push += dt * (shut ? FREDDY_SHUT_SLOW : 1);
    if (shut) {
      F.rattleT -= dt;
      if (F.rattleT <= 0) { sfx.rattle(F.side); F.rattleT = 1.3; }
    }
    if (F.push >= freddyPush(F.level)) {
      F.inside = true;
      F.maskT = 0;
      // A second extra if the monitor is up: you have to put it down before the mask goes on.
      F.deadline = G.t + reactWindow(F.level) + (G.cam ? 1 : 0);
      sfx.freddyIn(shut);
      dirty = true;
    }
    return;
  }
  F.timer -= dt;
  if (F.timer > 0) return;
  F.timer = FREDDY_INTERVAL * rand(0.7, 1.3);
  if (Math.random() >= moveChance(F.level)) return;   // this time he stays put
  if (F.step === 0) F.side = pick(['L', 'R']);   // a new trip: which door this time?
  const from = freddyRoom();
  F.step++;
  if (onCam(from) || onCam(freddyRoom())) camStatic(0.5);   // static when he leaves or enters the room you're watching
  if (F.step === FREDDY_STEPS) { F.push = 0; F.rattleT = 0.4; }
  dirty = true;
  sfx.laugh(F.step, F.side);
}
// The mask fooled him: he grumbles and goes back to the stage.
function freddyHome() {
  const F = G.fre;
  F.inside = false;
  F.step = 0;
  F.timer = FREDDY_INTERVAL * rand(0.7, 1.3);
  sfx.freddyOut();
  earn();   // a token for sending him off (tools.js)
  dirty = true;
}

// ---------- Bonnie and Chica ----------
// They walk their route a room at a time; the last step is a doorway ('L' or 'R'). Shut that door and
// they go back to the stage. W is their state (G.bon or G.chi), who is BONNIE or CHICA.
const atDoor = W => W.step === W.route.length - 1;
const doorOf = W => W.route[W.route.length - 1];
// Which speaker their footsteps come from: the west hall and the left door are on the left. Chica
// sounds like she's on the right until she actually crosses over (the fake-out).
const stepSide = W => {
  const room = W.route[W.step];
  if (room === 'whall' || room === 'L') return 'L';
  if (room === 'ehall' || room === 'R') return 'R';
  return W === G.bon ? 'L' : 'R';
};
function updateWalker(W, who, interval, pitch, dt) {
  if (W.level === 0) return;
  const side = doorOf(W);
  if (atDoor(W)) {
    if (G.doors[side]) {
      // Shut out. Chica gives up at once; Bonnie only after the door has stayed shut bonnieHold
      // seconds (on request: "needs the door shut a little longer"), knocking while he waits.
      if (who !== BONNIE) { walkerHome(W, who, interval); return; }
      W.holdT += dt;
      W.knockT -= dt;
      if (W.knockT <= 0) { sfx.knock(side); W.knockT = 0.9; }
      if (W.holdT >= bonnieHold(W.level)) walkerHome(W, who, interval);
    } else {
      // Open. If Bonnie was being kept out and you opened up too soon, he's still right there:
      // a fresh reaction window to shut it again, and his waiting starts over.
      if (W.holdT > 0) { W.holdT = 0; W.deadline = G.t + reactWindow(W.level); }
      if (G.t >= W.deadline) lose(who, side);
    }
    return;
  }
  W.timer -= dt;
  if (W.timer > 0) return;
  W.timer = interval * rand(0.7, 1.3);
  if (Math.random() >= moveChance(W.level)) return;
  W.step++;
  if (onCam(W.route[W.step - 1]) || onCam(W.route[W.step])) camStatic(0.5);   // static when they leave or enter the room you're watching
  if (atDoor(W)) {
    sfx.arrive(side, pitch);
    W.holdT = 0;
    W.knockT = 0.5;
    W.deadline = G.t + reactWindow(W.level);
  } else {
    sfx.step(W.step / (W.route.length - 1), stepSide(W), pitch);
  }
  dirty = true;
}
// Shut out: a bonk, and back to the stage (Chica picks her next route, maybe a fake-out).
function walkerHome(W, who, interval) {
  sfx.bonk(doorOf(W));
  W.step = 0;
  W.holdT = 0;
  W.timer = interval * rand(0.7, 1.3);
  if (who === CHICA) W.route = chicaRoute();
  earn();   // a token for sending them off (tools.js)
  dirty = true;
}
const updateBonnie = dt => updateWalker(G.bon, BONNIE, BONNIE_INTERVAL, 120, dt);
const updateChica = dt => updateWalker(G.chi, CHICA, CHICA_INTERVAL, 160, dt);

// ---------- Foxy ----------
// He gets ready in Pirate Cove one stage at a time. Shining the flashlight on the cove (CAM 3, the
// pointer over the picture) pushes him back the same way, one stage for every FOXY_FLASH seconds of
// steady light, so from half out it takes two pushes to get him behind the curtain. He can't step
// forward while the light is on him. After his last stage he runs to the left door: if it's shut, he
// bangs on it and that costs power; if not, he gets you.
// On request (2026-12-14), he's seen RUSHING in the left doorway for the last part of his run, and the
// running sound lasts the whole run: when it stops, he's there. (It used to be one burst of steps.)
const foxyLit = () => onCam('cove') && flashOn() && aim.where === 'feed';
const foxyRushing = () => G.fox.level > 0 && G.fox.phase === 'run' && G.fox.runT < FOXY_RUN / 3;
function updateFoxy(dt) {
  const X = G.fox;
  if (X.level === 0) return;
  if (X.phase === 'run') {
    X.runT -= dt;
    // His footsteps, a step every 0.28 s, louder as he gets closer.
    X.stepT -= dt;
    if (X.runT > 0 && X.stepT <= 0) { sfx.runStep('L', 0.4 + 0.6 * (1 - X.runT / FOXY_RUN)); X.stepT = 0.28; }
    if (foxyRushing()) dirty = true;
    if (X.runT > 0) return;
    if (!G.doors.L) { lose(FOXY, 'L'); return; }
    sfx.bang();
    sfx.bonk('L');   // and the bonk, like everyone else who runs into a shut door
    earn();
    G.power -= FOXY_COST;
    X.phase = 'cove';
    X.stage = 0;
    X.timer = FOXY_INTERVAL * rand(0.7, 1.3);
    if (G.power <= 0) powerOutStart();
    dirty = true;
    return;
  }
  // In the cove: the light pushes him back one stage at a time, and holds him still meanwhile.
  if (foxyLit() && X.stage > 0) {
    X.flashT += dt;
    if (X.flashT >= FOXY_FLASH) {
      X.stage--;
      X.flashT = 0;   // the next stage needs its own FOXY_FLASH of light
      X.timer = FOXY_INTERVAL * rand(0.7, 1.3);
      sfx.foxyBack();
      dirty = true;
    }
    return;
  }
  X.flashT = 0;
  X.timer -= dt;
  if (X.timer > 0) return;
  X.timer = FOXY_INTERVAL * rand(0.7, 1.3);
  if (Math.random() >= moveChance(X.level)) return;
  X.stage++;
  if (onCam('cove')) camStatic(0.4);
  if (X.stage >= FOXY_STAGES) {
    X.phase = 'run';
    X.runT = FOXY_RUN;
    X.stepT = 0;   // the running starts right away
  }
  dirty = true;
}

// ---------- the Puppet's music box ----------
function updatePuppet(dt) {
  const P = G.pup;
  if (P.level === 0) return;
  if (P.out) {
    P.outTimer -= dt;
    if (P.outTimer <= 0) lose(PUPPET);
    return;
  }
  P.wind -= boxDrain(P.level) * dt;
  if (P.wind < BOX_LOW) {
    P.warnT -= dt;
    if (P.warnT <= 0) { sfx.boxWarn(); P.warnT = 4; }
  }
  if (P.wind <= 0) {
    P.wind = 0;
    P.out = true;
    P.outTimer = PUPPET_DELAY;
    sfx.boxTune();
    dirty = true;
  }
}

// One tap of Wind (the button, or W while you're on CAM 7) winds the box all the way up.
// Only works while you're watching the box.
function windBox() {
  const P = G && G.pup;
  if (!P || G.over || G.paused) return;
  if (!onCam('prize') || P.out || P.level === 0) { sfx.deny(); return; }
  P.wind = 100;
  P.warnT = 0;
  sfx.windUp();
  dirty = true;
}

// ---------- power-out ----------
// Power hit 0%: doors open, the monitor and the flashlight die, everyone else gives up, and Freddy
// comes for you in the dark. (The music box keeps unwinding, though.)
function powerOutStart() {
  G.power = 0;
  G.powerOut = true;
  G.doors.L = G.doors.R = false;
  G.cam = false;
  G.mask = false;
  G.back = false;   // facing the front again, to see what comes in the dark
  G.outTimer = rand(...POWER_OUT_WAIT);   // ...POWER_OUT_WAIT spreads the [lowest, highest] pair into rand(lowest, highest)
  G.fre.inside = false;
  G.heater = G.fan = false;
  threatsPowerOut();   // anyone in your office or vent backs off too (threats.js)
  sfx.humOff();
  sfx.powerDown();
  dirty = true;
}

// Show static on the camera for `sec` seconds.
// performance.now() is the time in milliseconds since the page opened.
function camStatic(sec) {
  G.staticUntil = performance.now() + sec * 1000;
  if (G.cam) sfx.stat();
}

// ---------- things the player does (called from input.js) ----------
// `ready()` is true when the night is running and not paused.
const ready = () => G && !G.over && !G.paused;

function toggleDoor(side) {
  if (!ready()) return;
  if (!powered() || locked(side)) { sfx.deny(); return; }   // locked: jammed by JJ or the Penguin (threats2.js)
  G.doors[side] = !G.doors[side];   // flip: open becomes closed, closed becomes open
  sfx.door(side);
  dirty = true;
}

// Raise or lower the monitor.
function toggleCam() {
  if (!ready()) return;
  // No monitor without power, with the mask on, turned around, or while it's knocked out (locked, threats2.js).
  if (!powered() || G.mask || G.back || (!G.cam && locked('cam'))) { sfx.deny(); return; }
  G.cam = !G.cam;
  sfx.cam();
  if (G.cam) { camStatic(0.2); malhareDelay(); }   // Mal-hare slows the picture down (threats3.js)
  else onCamDown();   // Golden Freddy might be sitting there now (threats.js)
  dirty = true;
}

// Jump to a camera (raising the monitor first if needed).
function setCam(room) {
  if (!ready()) return;
  if (!powered() || G.mask || G.back || locked('cam')) { sfx.deny(); return; }
  G.cam = true;
  G.camRoom = room;
  G.tab = 'cams';   // picking a camera always shows the CAMS tab (tools.js)
  sfx.cam();
  camStatic(0.22);
  malhareDelay();   // Mal-hare slows the picture down (threats3.js)
  dirty = true;
}

// Put the mask on or take it off. It can't be worn with the monitor up, and with it on the
// monitor can't be raised. It needs no power.
function toggleMask() {
  if (!ready()) return;
  if (G.cam || (!G.mask && locked('mask'))) { sfx.deny(); return; }
  G.mask = !G.mask;
  sfx.mask(G.mask);
  dirty = true;
}

// Turn around to face the back of the office, or turn back to the front (G.back). On request
// (2026-12-15, "add turning around like fb3 and draft night"): Shift or the Turn button. Not with the
// monitor up or in a power-out. Turned around, the doors, the mask and the flashlight still work, but
// the monitor can't go up and you can't see (or click, or shine the light on) the front of the office.
function toggleTurn() {
  if (!ready()) return;
  if (G.cam || G.powerOut) { sfx.deny(); return; }
  G.back = !G.back;
  sfx.turn();
  dirty = true;
}

function setPaused(p) {
  if (!G || G.over) return;
  G.paused = p;
  showPause(p);
  if (p) sfx.humOff();
  else if (!G.powerOut) sfx.humOn();
  if (!p) wakeLoop();   // the loop stops while paused (main.js), so start it again
}

// Start a night. `which` is 'run' (the run's next night, with everyone salvaged so far: salvage.js),
// 'custom' (the custom night levels) or a story night's number (1 to 5) to replay it with just the band.
// With nothing given, it's the same night again.
function startNight(which = mode === 'story' ? nightNo : mode) {
  sfx.init();
  if (which === 'custom') {
    mode = 'custom';
    tonight = levels;
    tonightWake = {};
    tonightSecrets = {};
    store.set('levels', levels);
  } else if (which === 'run') {
    mode = 'run';
    nightNo = run.night;
    tonight = runLevels();
    tonightWake = (NIGHTS[run.night - 1] || {}).wake || {};   // Night 6 (a secret route's last) has none
    tonightSecrets = runSecretLevels();   // the secret friends found so far (salvage.js)
  } else {
    mode = 'story';
    nightNo = which;
    tonight = NIGHTS[which - 1].levels.map(scaleLevel);   // through the difficulty (salvage.js)
    tonightWake = NIGHTS[which - 1].wake || {};
    tonightSecrets = {};
  }
  flashKey = flashMouse = flashButton = false;
  newGame();
  // SP characters (custom night only, data.js): SP Ballora silences the whole night, and SP BB says
  // he's taken the flashlight. (show() brings the sound back as soon as you leave the night.)
  sfx.silence(spOn('bal'));
  if (spOn('bb')) say('BB', 'Hi! I\'ll hold onto your flashlight tonight. Ha ha!', 'bb');
  hideScare();
  showPause(false);
  show('game');
  sfx.humOn();
  dirty = true;
  wakeLoop();   // start the game loop (main.js); it stops by itself when the night ends
}

// ---------- how a night ends ----------
let newlyUnlocked = [];   // who the night just won unlocked on the custom night (shown on the 6 AM screen)
function win() {
  G.over = true;
  sfx.humOff();
  sfx.chime();
  newlyUnlocked = unlockTonight();   // everyone on tonight is now on the custom night (screens.js says so)
  if (mode === 'run') { runNightWon(); return; }   // the run moves on (salvage.js)
  if (mode === 'story') { showStoryWin(nightNo); return; }   // a replay: the story moves on only in the run
  const sum = nightScore();
  const isBest = !best || sum > best.sum;
  if (isBest) {
    best = { sum, levels: levels.slice() };
    store.set('best', best);
  }
  // Was tonight one of the challenges? Then it earns its ✓ (if it didn't have one already).
  const challenge = matchingPreset();
  const firstTime = !!challenge && !cleared.includes(clearKey(challenge));
  if (firstTime) {
    cleared.push(clearKey(challenge));
    savedTicks.push(clearKey(challenge));
    store.set('cleared', savedTicks);   // the full list, so nothing saved earlier is lost
  }
  showWin(sum, isBest, challenge, firstTime);
}

// Character c (from data.js) got you. `side` is 'L' or 'R' when it came through a door, or null when
// it got you some other way. `dark` is true when the power had run out.
function lose(c, side = null, dark = false) {
  if (beartrap(c, dark)) return;   // a beartrap caught them instead (tools.js)
  G.over = true;
  sfx.humOff();
  sfx.scream();
  const when = clockLabel(G.t);
  const who = `<b class="c-${c.id}">${c.name}</b>`;
  let message;
  if (dark) message = `The power ran out. ${who} found you in the dark at ${when}.`;
  else if (side) message = `${who} came through the ${side === 'L' ? 'LEFT' : 'RIGHT'} door at ${when}.`;
  else message = `${who} ${c.how} at ${when}.`;
  message += countKill(c.id, c.name);   // a power-out death counts for Freddy, who came in the dark
  // The jumpscare: the character's big drawing, shaking (see showScare in screens.js). Then the game
  // over screen, where they say one of their death lines (if any are recorded).
  const big = SPRITES[c.id].scare;
  const g = blank(Math.max(...big.map(l => l.length)), big.length);
  sprite(g, 0, 0, big, 'c-' + c.id);
  showScare(message, toHtml(g), c.id);
}
