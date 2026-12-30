/* =====================================================================
   game.js: the RULES. How the night plays out, moment to moment.

   Everything about one night lives in a single object called G
   (time, battery, masks, camera, where every character is...).
   The rules change G; render.js then draws whatever G says.

   The heart is update(dt), which main.js calls about 60 times a second.
   `dt` ("delta time") is how many seconds passed since the last call,
   for example 0.016. Multiplying every speed by dt keeps the game
   running at the same pace on fast and slow computers:
       battery -= drainPerSecond * dt
   ===================================================================== */

// ---------- saved between nights ----------
// The custom night's level for each character in SETUP. Loaded from the browser; missing ones default to 0.
let levels = (store.get('levels', []) || []).slice(0, SETUP.length);
while (levels.length < SETUP.length) levels.push(0);
levels = levels.map(clampLevel);
if (levels.every(l => l === 0)) levels = PRESETS[0].levels.slice();   // first visit: start on the first challenge

// The story nights you've beaten: the highest night number (0 = none yet). Night n+1 unlocks when
// night n is beaten, and the custom night after Night 6.
let nightsBeaten = Number(store.get('nightsBeaten', 0)) || 0;
const customUnlocked = () => nightsBeaten >= NIGHTS.length;

let best = store.get('best', null);   // hardest custom night survived: { sum, levels } or null

// How many times each character has got you, by its id: { tfr: 3, wfx: 1, ... }. Saved in the browser
// and shown on the game over and custom night screens.
let kills = store.get('kills', {}) || {};
// Add one to `id`'s tally, save it, and return a line for the game over screen like
// "Mangle has got you 3 times." (`name` is what the line calls it.)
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
// outdated(key) is true for a key like "Toy box v1" when Toy box is now on a higher version.
const outdated = key => {
  const m = /^(.*) v(\d+)$/.exec(key);   // m[1] is the name, m[2] the version number
  const p = m && PRESETS.find(p => p.name === m[1]);
  return !!p && (p.v || 1) > Number(m[2]);
};
const savedTicks = [...new Set(store.get('cleared', []) || [])].filter(key => !outdated(key));
store.set('cleared', savedTicks);
let cleared = savedTicks.filter(key => PRESETS.some(p => clearKey(p) === key));

// Which challenge matches the custom night's levels EXACTLY, or null if none does.
const matchingPreset = () => PRESETS.find(p => p.levels.every((lv, i) => lv === levels[i])) || null;

// A custom night's score: every level added up. The most is 18 x 20 = 360.
const nightScore = () => levels.reduce((total, lv) => total + lv, 0);
const MAX_SCORE = SETUP.length * MAX_LEVEL;

// ---------- the current night ----------
let G = null;        // all the state of the night in progress (built by newGame)
let dirty = true;    // "something changed, redraw now" (render.js also redraws 15x a second anyway)

// The lights you're holding on right now (input.js sets these):
//   hallKey / hallButton    F or the Hallway button: the light down the hallway
//   ventKey / ventButton    A / D or the vent buttons: the light at that vent's opening
//   beamMouse / beamKey     the right mouse button or G: the flashlight, wherever the mouse points
let hallKey = false, hallButton = false, beamMouse = false, beamKey = false;
const ventKey = { L: false, R: false }, ventButton = { L: false, R: false };
// Holding Wind on the prize corner camera (W or the Wind button).
let windKey = false, windButton = false;
// Where the mouse pointer is aiming, worked out by input.js:
//   where  'office', 'ventL', 'ventR' (over one of those pictures) or 'view' (elsewhere over the view)
//   r, c   the row and column of the character under the pointer, in that picture
//   x, y   the pointer's position in pixels inside the view (for drawing the light)
const aim = { where: null, r: 0, c: 0, x: 0, y: 0 };

// Can the lights be used right now? Not with the camera up or a mask on, not with an empty battery,
// and not while Balloon Boy has the flashlight.
const lightsWork = () => !G.cam && !G.mask && G.battery > 0 && G.t >= G.lightStolenUntil;
const beamHeld = () => (beamMouse || beamKey) && lightsWork();
// Is the flashlight's oval around the pointer on row r, column c? (dx / BEAM_COLS)² + (dy / BEAM_ROWS)² <= 1
// is the maths for "inside that oval".
const inBeam = (r, c) => {
  const dx = (aim.c - c) / BEAM_COLS, dy = (aim.r - r) / BEAM_ROWS;
  return dx * dx + dy * dy <= 1;
};
// Is the flashlight shining on row r, column c of the office picture?
const beamOn = (r, c) => beamHeld() && aim.where === 'office' && inBeam(r, c);
// Is the hallway lit? (the Hallway light, or the flashlight pointed down the hallway)
const hallLit = () => lightsWork() && (hallKey || hallButton ||
  (beamHeld() && aim.where === 'office' && aim.r >= HALL_BOX[0] && aim.r <= HALL_BOX[2] && aim.c >= HALL_BOX[1] && aim.c <= HALL_BOX[3]));
// Is vent `side`'s opening lit? (its vent light, or the flashlight pointed at it)
const ventLit = side => lightsWork() && (ventKey[side] || ventButton[side] || (beamHeld() && aim.where === 'vent' + side));
// Is the space under the desk lit? (only the flashlight reaches it)
const deskLit = () => beamOn(DESK_SPOT[0] + 1, DESK_SPOT[1] + 3);
// Is any light on (and using up the battery)?
const lightOn = () => lightsWork() && (hallKey || hallButton || beamMouse || beamKey || ventKey.L || ventKey.R || ventButton.L || ventButton.R);

// Are you looking at camera `room` right now (monitor up, no static)?
const onCam = room => G.cam && G.camRoom === room;
const seeing = room => onCam(room) && performance.now() >= G.staticUntil;
// Can you wear masks right now? Not while JJ has them.
const masksGone = () => G.t < G.masksStolenUntil;

// Turn seconds into the clock, like "2:07 AM". With 30-second hours, an in-game minute is half a real second.
function clockLabel(t) {
  const minutes = Math.min(NIGHT_HOURS * 60, Math.floor(t / HOUR_SECONDS * 60));
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h === 0 ? 12 : h}:${String(m).padStart(2, '0')} AM`;
}

// The level of character c tonight (c is one of the descriptions in data.js, like TFREDDY).
const levelOf = c => G.levels[SETUP.indexOf(c)];

// A vent crawler's state: which vent it's in (null = not in the vents) and which section (0 = far end,
// VENT_STEPS - 1 = the opening into your office).
const crawler = (c, interval) => ({ level: levelOf(c), vent: null, step: -1, timer: interval * rand(0.7, 1.3), deadline: 0 });

// Build a fresh night. `night` is 1 to 6 for a story night, or 0 for the custom night.
function newGame(night) {
  G = { levels: night ? NIGHTS[night - 1].levels.slice() : levels.slice() };
  Object.assign(G, {
    night,
    t: 0,                          // seconds since 12 AM
    introUntil: performance.now() + (night ? 3600 : 1600),   // the "NIGHT 3" card; the clock waits for it
    battery: 100,                  // the flashlight's battery, percent
    cam: false,                    // is the monitor raised?
    camRoom: 'stage',              // which camera you are looking at
    mask: null,                    // null, 'freddy' or 'bonnie'
    maskTaken: { freddy: false, bonnie: false },   // masks Withered Bonnie took for the rest of the night
    masksStolenUntil: 0,           // JJ has both masks until this time (G.t)
    lightStolenUntil: 0,           // Balloon Boy has the flashlight until this time (G.t)
    cover: null,                   // the vent cover: over 'L', 'R' or neither (null)
    over: false, paused: false,
    staticUntil: 0,                // camera shows static until this time (milliseconds)
    lure: null, lureReady: 0,      // the audio lure playing now ({ room, until }), and when the next one is allowed
    scareUntil: 0,                 // a quick flash of someone taking your things (milliseconds)
    scareWho: null,
    ambientT: rand(6, 14),

    // Toy Freddy and Toy Bonnie: their timers, and which of them (if either) is in the hallway now.
    tfr: { level: levelOf(TFREDDY), timer: toyWait(levelOf(TFREDDY)) },
    tbn: { level: levelOf(TBONNIE), timer: toyWait(levelOf(TBONNIE)) },
    hallToy: null, hallDeadline: 0, hallMaskT: 0,
    // The Puppet's music box: how wound it is (percent), and the countdown once it's empty.
    pup: { level: levelOf(PUPPET), wind: 100, out: false, outTimer: 0, warnT: 0 },
    // The vent crawlers (see crawler() above). Toy Chica also remembers if her vent was lit and how long
    // the right mask has been on; Mangle how long the light has been on them, and when they'll leave.
    tch: { ...crawler(TCHICA, TC_INTERVAL), lit: false, maskT: 0, chirpT: 0 },
    mng: { ...crawler(MANGLE, MANGLE_INTERVAL), litT: 0, leaveAt: 0, inside: false, killAt: 0, radioT: 0 },
    en2: { ...crawler(ENDO, ENDO_INTERVAL), vent: pick(['L', 'R']), step: 0 },
    // Balloon Boy and JJ under the desk.
    bb: { level: levelOf(BB), active: false, deadline: 0, maskT: 0, timer: bbWait(levelOf(BB)) },
    jj: { level: levelOf(JJ), active: false, deadline: 0, shineT: 0, timer: jjWait(levelOf(JJ)) },
    // The withered ones who walk: the room they're in, and until when the audio lure holds them.
    wfr: { level: levelOf(WFREDDY), room: 'parts', timer: WFREDDY_INTERVAL * rand(0.7, 1.3), heldUntil: 0 },
    wch: { level: levelOf(WCHICA), room: 'parts', timer: WCHICA_INTERVAL * rand(0.7, 1.3), heldUntil: 0 },
    // Withered Foxy: his stage in the hallway (0 = not there, 1 far ... FOXY_STAGES close).
    wfx: { level: levelOf(WFOXY), stage: 0, stepT: 0, pushT: 0, timer: foxyWait(levelOf(WFOXY)) },
    // Golden Toy Freddy and Withered Golden Freddy: in your office right now? `last` remembers he came
    // last time, so he can't come twice in a row.
    gtf: { level: levelOf(GTFREDDY), present: false, last: false, deadline: 0 },
    wgf: { level: levelOf(WGFREDDY), present: false, last: false, deadline: 0, maskT: 0 },
    // Withered Bonnie in your office.
    wbn: { level: levelOf(WBONNIE), present: false, until: 0, timer: wbWait(levelOf(WBONNIE)) },
    // Shadow Freddy: which of SHADOW_SPOTS he's at, and how long the light has been on him.
    sfr: { level: levelOf(SFREDDY), present: false, spot: 0, deadline: 0, shineT: 0, timer: sfrWait(levelOf(SFREDDY)) },
    // Mini Music Man: is he following you around the cameras?
    mmm: { level: levelOf(MMM), following: false, timer: mmmWait(levelOf(MMM)) },
    // Shadow BB: which of SBB_THINGS is out of place, if any.
    sbb: { level: levelOf(SBB), active: false, thing: 0, deadline: 0, timer: sbbWait(levelOf(SBB)) },
    // RWQFSFASXC: how many letters of his name you've typed so far.
    rwq: { level: levelOf(RWQ), active: false, typed: 0, deadline: 0, timer: rwqWait(levelOf(RWQ)) },
  });
}

// Is the "NIGHT 3" card still showing? Nothing moves until it's gone.
const introShowing = () => performance.now() < G.introUntil;

// ---------- the main rule loop ----------
function update(dt) {
  if (introShowing()) return;
  G.t += dt;
  if (G.t >= HOUR_SECONDS * NIGHT_HOURS) return win();   // made it to 6 AM

  if (lightOn()) G.battery = Math.max(0, G.battery - BATTERY_DRAIN * dt);
  if (G.lure && G.t >= G.lure.until) { G.lure = null; dirty = true; }
  G.ambientT -= dt;
  if (G.ambientT <= 0) { sfx.ambient(); G.ambientT = rand(8, 18); }
  // Each character in turn. `for...of` runs the function for each one; we stop as soon as one ends the night.
  for (const step of [updateToys, updatePuppet, updateToyChica, updateBB, updateWithered, updateMangle,
    updateFoxy, updateGoldens, updateEndo, updateJJ, updateWBonnie, updateShadowFreddy, updateMusicMan,
    updateShadowBB, updateRwq]) {
    if (G.over) return;
    step(dt);
  }
}

// ---------- masks ----------
// Shared by everyone who leaves once the right mask has been on long enough. Returns 'gone' once the
// mask has been on for `hold` seconds, 'fail' when time ran out, otherwise null. Taking the mask off
// (or wearing the wrong one) starts the count again, with a fresh chance to react.
function maskCheck(S, ok, hold, dt, react) {
  if (ok) {
    S.maskT += dt;
    return S.maskT >= hold ? 'gone' : null;
  }
  if (S.maskT > 0) { S.maskT = 0; S.deadline = G.t + react; }
  return G.t >= S.deadline ? 'fail' : null;
}

// ---------- Toy Freddy and Toy Bonnie ----------
// Each leaves the stage and turns up in the hallway after its timer (one of them at a time). The right
// mask (Freddy for Toy Freddy, Bonnie for Toy Bonnie: owner) for MASK_HOLD seconds sends him back.
function updateToys(dt) {
  if (!G.hallToy) {
    for (const [c, kind] of [[TFREDDY, 'tfr'], [TBONNIE, 'tbn']]) {
      const T = G[kind];
      if (T.level === 0) continue;
      T.timer -= dt;
      if (T.timer > 0 || G.hallToy) continue;
      G.hallToy = kind;
      G.hallMaskT = 0;
      G.hallDeadline = G.t + reactWindow(T.level) + 2;
      if (onCam('stage')) camStatic(0.4);
      sfx.hallSteps();
      dirty = true;
    }
    return;
  }
  const kind = G.hallToy, T = G[kind];
  const S = { maskT: G.hallMaskT, deadline: G.hallDeadline };
  const result = maskCheck(S, G.mask === (kind === 'tfr' ? 'freddy' : 'bonnie'), MASK_HOLD, dt, reactWindow(T.level) + 2);
  G.hallMaskT = S.maskT;
  G.hallDeadline = S.deadline;
  if (result === 'gone') {
    G.hallToy = null;
    T.timer = toyWait(T.level);
    sfx.fooled();
    dirty = true;
  } else if (result === 'fail') lose(kind === 'tfr' ? TFREDDY : TBONNIE);
}

// ---------- the Puppet's music box ----------
// It unwinds all night (slowly: owner). Hold Wind on CAM 11 to wind it back up.
const windHeld = () => (windKey || windButton) && seeing('prize');
function updatePuppet(dt) {
  const P = G.pup;
  if (P.level === 0) return;
  if (P.out) {
    P.outTimer -= dt;
    if (P.outTimer <= 0) lose(PUPPET);
    return;
  }
  if (windHeld()) P.wind = Math.min(100, P.wind + WIND_RATE * dt);
  else P.wind -= boxDrain(P.level) * dt;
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
const boxLow = () => G.pup.level > 0 && !G.pup.out && G.pup.wind < BOX_LOW;

// ---------- the vents ----------
// Is section `step` of vent `side` empty? Nobody can pass anyone else in a vent (owner).
const VENTERS = ['tch', 'mng', 'en2'];
const ventFree = (side, step) => !VENTERS.some(id => G[id].level > 0 && G[id].vent === side && G[id].step === step);
const atOpening = V => V.vent && V.step === VENT_STEPS - 1;
// Try to move crawler V one section closer (or into the far end of `side`). Returns true if it moved.
// `sound` is the noise it makes: the shared metal clank, unless the crawler has its own (Toy Chica).
function crawl(V, side, sound = sfx.ventMove) {
  if (!V.vent) {
    if (!ventFree(side, 0)) return false;
    V.vent = side;
    V.step = 0;
  } else {
    if (!ventFree(V.vent, V.step + 1)) return false;
    V.step++;
  }
  if (onCam(VENT_CAM[V.vent])) camStatic(0.2);
  sound(V.step / (VENT_STEPS - 1), V.vent);
  dirty = true;
  return true;
}
// Out of the vents, back home.
function leaveVent(V) {
  V.vent = null;
  V.step = -1;
  dirty = true;
}

// ---------- Toy Chica ----------
// Crawls down one of the vents. At the opening: shine that vent (owner: "you do have to flash the vent")
// and wear the right mask (left vent: Freddy, right vent: Bonnie, owner) for MASK_HOLD seconds.
// She has her own sounds (on request): a squeaky crawl, a "ding-ding-DING" at the opening, a chirp every
// TC_CHIRP seconds while she waits there, and a falling chirp when she's fooled. All come from her side.
function updateToyChica(dt) {
  const V = G.tch;
  if (V.level === 0) return;
  if (atOpening(V)) {
    if (ventLit(V.vent)) V.lit = true;
    V.chirpT -= dt;
    if (V.chirpT <= 0) { sfx.tchWait(V.vent); V.chirpT = TC_CHIRP; }
    const right = V.vent === 'L' ? 'freddy' : 'bonnie';
    const result = maskCheck(V, V.lit && G.mask === right, MASK_HOLD, dt, reactWindow(V.level) + 2.5);
    if (result === 'gone') {
      sfx.tchLeave(V.vent);
      leaveVent(V);
      V.timer = TC_INTERVAL * 3;
    } else if (result === 'fail') lose(TCHICA);
    return;
  }
  V.timer -= dt;
  if (V.timer > 0) return;
  V.timer = TC_INTERVAL * rand(0.7, 1.3);
  if (Math.random() >= moveChance(V.level)) return;
  if (!V.vent && onCam('stage')) camStatic(0.3);
  if (crawl(V, V.vent || pick(['L', 'R']), sfx.tchMove) && atOpening(V)) {
    sfx.tchArrive(V.vent);
    V.chirpT = TC_CHIRP + 0.5;   // the first chirp waits until the arrival sound is over
    V.lit = false;
    V.maskT = 0;
    V.deadline = G.t + reactWindow(V.level) + 2.5;
  }
}

// ---------- Mangle ----------
// Crawls down one vent (never switches). At the opening, shining that vent for MANGLE_FLASH seconds in a
// row brings them into your office (owner); left alone, they crawl away after mangleStay seconds with a
// clatter (owner: a sound cue for leaving). In your office they hang from the ceiling, their radio
// crackling, and get you after mangleKill seconds, unless 6 AM comes first.
function updateMangle(dt) {
  const M = G.mng;
  if (M.level === 0) return;
  if (M.inside) {
    M.radioT -= dt;
    if (M.radioT <= 0) { sfx.mangleRadio(); M.radioT = 1.4; }
    if (G.t >= M.killAt) lose(MANGLE);
    return;
  }
  if (atOpening(M)) {
    M.litT = ventLit(M.vent) ? M.litT + dt : 0;
    if (M.litT >= MANGLE_FLASH) {
      leaveVent(M);
      M.inside = true;
      M.killAt = G.t + mangleKill(M.level);
      sfx.mangleIn();
    } else if (G.t >= M.leaveAt) {
      sfx.mangleLeave(M.vent);
      leaveVent(M);
      M.timer = MANGLE_INTERVAL * 3;
    }
    return;
  }
  M.timer -= dt;
  if (M.timer > 0) return;
  M.timer = MANGLE_INTERVAL * rand(0.7, 1.3);
  if (Math.random() >= moveChance(M.level)) return;
  if (!M.vent && onCam('kids')) camStatic(0.3);
  if (crawl(M, M.vent || pick(['L', 'R'])) && atOpening(M)) {
    M.litT = 0;
    M.leaveAt = G.t + mangleStay(M.level);
  }
}

// ---------- Endo-02 ----------
// Always in the vents (owner) and the only one who can switch vents (from the far end). At an opening,
// the vent cover must be over that vent within the reaction time; then they go back to a far end.
function updateEndo(dt) {
  const E = G.en2;
  if (E.level === 0) return;
  if (atOpening(E)) {
    if (G.cover === E.vent) endoBack();
    else if (G.t >= E.deadline) lose(ENDO);
    return;
  }
  E.timer -= dt;
  if (E.timer > 0) return;
  E.timer = ENDO_INTERVAL * rand(0.7, 1.3);
  if (Math.random() >= moveChance(E.level)) return;
  const other = E.vent === 'L' ? 'R' : 'L';
  if (E.step === 0 && Math.random() < ENDO_SWITCH && ventFree(other, 0)) {
    E.vent = other;   // through the ducts to the other vent's far end
    sfx.ventMove(0, other);
    dirty = true;
    return;
  }
  if (crawl(E, E.vent) && atOpening(E)) {
    E.deadline = G.t + reactWindow(E.level) + ENDO_EXTRA;
    if (G.cover === E.vent) endoBack();   // already covered: gives up at once
  }
}
// Blocked by the cover: a bonk, and back to the far end of a vent that has room.
function endoBack() {
  const E = G.en2;
  sfx.bonk(E.vent);
  const side = pick(['L', 'R'].filter(s => ventFree(s, 0))) || E.vent;
  E.vent = side;
  E.step = ventFree(side, 0) ? 0 : E.step;
  E.timer = ENDO_INTERVAL * rand(1, 1.5);
  dirty = true;
}

// ---------- Balloon Boy and JJ (under the desk) ----------
// BB: either mask for BB_HOLD seconds sends him away. Too slow: he takes the flashlight for STEAL_TIME.
function updateBB(dt) {
  const B = G.bb;
  if (B.level === 0) return;
  if (!B.active) {
    B.timer -= dt;
    if (B.timer > 0) return;
    B.active = true;
    B.maskT = 0;
    B.deadline = G.t + deskWindow(B.level);
    sfx.bbHi();
    dirty = true;
    return;
  }
  const result = maskCheck(B, !!G.mask, BB_HOLD, dt, deskWindow(B.level));
  if (result === 'gone') { B.active = false; B.timer = bbWait(B.level); sfx.fooled(); dirty = true; }
  else if (result === 'fail') {
    B.active = false;
    B.timer = bbWait(B.level);
    G.lightStolenUntil = G.t + STEAL_TIME;
    quickScare('bb');
    sfx.bbSteal();
  }
}
// JJ: shine the flashlight under the desk for JJ_SHINE seconds. Too slow: she takes both masks for STEAL_TIME.
function updateJJ(dt) {
  const J = G.jj;
  if (J.level === 0) return;
  if (!J.active) {
    J.timer -= dt;
    if (J.timer > 0) return;
    J.active = true;
    J.shineT = 0;
    J.deadline = G.t + deskWindow(J.level);
    sfx.jjHi();
    dirty = true;
    return;
  }
  J.shineT = deskLit() ? J.shineT + dt : 0;
  if (J.shineT >= JJ_SHINE) { J.active = false; J.timer = jjWait(J.level); sfx.fooled(); dirty = true; }
  else if (G.t >= J.deadline) {
    J.active = false;
    J.timer = jjWait(J.level);
    G.masksStolenUntil = G.t + STEAL_TIME;
    if (G.mask) G.mask = null;
    quickScare('jj');
    sfx.bbSteal();
  }
}
// A quick flash of a face when something is taken (it doesn't end the night).
function quickScare(id) {
  G.scareUntil = performance.now() + 800;
  G.scareWho = id;
  sfx.miniScream();
  dirty = true;
}

// ---------- Withered Freddy and Withered Chica ----------
// They walk to your office one room at a time (Freddy slow, Chica fast: owner), always taking a room
// that's closer. The audio lure pulls them back (see playLure). Reaching your office gets you: only the
// lure stops them (owner's choice).
function updateWithered(dt) {
  for (const [c, W, interval] of [[WFREDDY, G.wfr, WFREDDY_INTERVAL], [WCHICA, G.wch, WCHICA_INTERVAL]]) {
    if (G.over) return;
    if (W.level === 0) continue;
    W.timer -= dt;
    if (W.timer > 0) continue;
    W.timer = interval * rand(0.7, 1.3);
    if (G.t < W.heldUntil) continue;   // listening to the lure
    if (Math.random() >= moveChance(W.level)) continue;
    const options = neighbors(W.room);
    const near = Math.min(...options.map(r => DIST[r].office));
    const next = pick(options.filter(r => DIST[r].office === near));
    if (next === 'office') { lose(c); return; }
    const from = W.room;
    W.room = next;
    if (onCam(from) || onCam(next)) camStatic(0.4);
    sfx.heavyStep(1 - DIST[next].office / 5);
    dirty = true;
  }
}
// The audio lure: a voice from the speaker in the room you're watching. Free, but LURE_COOLDOWN apart.
// It pulls each withered walker in that room or a room next to it (the hallway counts) into that room,
// and holds them there: Withered Freddy for a short time, Withered Chica for a long one (owner).
function playLure() {
  if (!ready()) return;
  if (!G.cam || isVentCam(G.camRoom) || G.t < G.lureReady) { sfx.deny(); return; }
  const room = G.camRoom;
  G.lure = { room, until: G.t + LURE_SHOW };
  G.lureReady = G.t + LURE_COOLDOWN;
  sfx.lure();
  for (const [id, W] of [['wfr', G.wfr], ['wch', G.wch]]) {
    if (W.level === 0 || (W.room !== room && !neighbors(room).includes(W.room))) continue;
    W.room = room;
    W.heldUntil = G.t + LURE_HOLD[id];
  }
  dirty = true;
}

// ---------- Withered Foxy ----------
// Appears at the far end of the hallway and comes a stage closer every foxyStep seconds. Steady light
// down the hallway for FOXY_PUSH seconds pushes him back a stage (and holds him still meanwhile);
// pushed back from the far end, he's gone. One step past the closest stage, he gets you.
function updateFoxy(dt) {
  const X = G.wfx;
  if (X.level === 0) return;
  if (X.stage === 0) {
    X.timer -= dt;
    if (X.timer > 0) return;
    X.stage = 1;
    X.stepT = foxyStep(X.level);
    X.pushT = 0;
    sfx.foxyIn();
    dirty = true;
    return;
  }
  if (hallLit()) {
    X.pushT += dt;
    if (X.pushT >= FOXY_PUSH) {
      X.stage--;
      X.pushT = 0;
      X.stepT = foxyStep(X.level);
      if (X.stage === 0) X.timer = foxyWait(X.level);
      sfx.foxyBack();
      dirty = true;
    }
    return;
  }
  X.pushT = 0;
  X.stepT -= dt;
  if (X.stepT > 0) return;
  X.stepT = foxyStep(X.level);
  X.stage++;
  if (X.stage > FOXY_STAGES) { lose(WFOXY); return; }
  sfx.foxyStep(X.stage / FOXY_STAGES);
  dirty = true;
}

// ---------- Golden Toy Freddy and Withered Golden Freddy ----------
// Golden Toy Freddy may be sitting in your office when you take a mask OFF: flip the camera up in time.
// Withered Golden Freddy may be there when you flip the camera DOWN: put on a mask for WGF_HOLD seconds.
// Neither comes twice in a row (like FNAF 1: Expanded's Golden Freddy).
function goldenChanceRoll(Go, chance) {
  if (Go.level === 0 || Go.present) return false;
  if (Go.last) { Go.last = false; return false; }
  if (Math.random() >= chance(Go.level)) return false;
  Go.present = true;
  Go.last = true;
  Go.deadline = G.t + goldenWindow(Go.level);
  sfx.goldenIn();
  dirty = true;
  return true;
}
function updateGoldens(dt) {
  const T = G.gtf;
  if (T.present) {
    if (G.cam) { T.present = false; sfx.goldenOut(); dirty = true; }
    else if (G.t >= T.deadline) { lose(GTFREDDY); return; }
  }
  const W = G.wgf;
  if (W.present) {
    W.maskT = G.mask ? W.maskT + dt : 0;
    if (W.maskT >= WGF_HOLD) { W.present = false; W.maskT = 0; sfx.goldenOut(); dirty = true; }
    else if (G.t >= W.deadline) lose(WGFREDDY);
  }
}

// ---------- Withered Bonnie ----------
// Stands in your office for WB_STAY seconds. Putting a mask on while he's there: he takes it for the
// rest of the night (owner; see toggleMask).
function updateWBonnie(dt) {
  const B = G.wbn;
  if (B.level === 0) return;
  if (!B.present) {
    B.timer -= dt;
    if (B.timer > 0) return;
    B.present = true;
    B.until = G.t + WB_STAY;
    sfx.wbIn();
    dirty = true;
    return;
  }
  if (G.t >= B.until) { B.present = false; B.timer = wbWait(B.level); sfx.wbOut(); dirty = true; }
}

// ---------- Shadow Freddy ----------
// Appears at one of SHADOW_SPOTS in your office: keep the flashlight on him for SFR_SHINE seconds.
function updateShadowFreddy(dt) {
  const S = G.sfr;
  if (S.level === 0) return;
  if (!S.present) {
    S.timer -= dt;
    if (S.timer > 0) return;
    S.present = true;
    S.spot = Math.floor(Math.random() * SHADOW_SPOTS.length);
    S.deadline = G.t + sfrTime(S.level);
    S.shineT = 0;
    sfx.shadowIn();
    dirty = true;
    return;
  }
  const [r, c] = SHADOW_SPOTS[S.spot];
  S.shineT = beamOn(r + 2, c + 4) ? S.shineT + dt : 0;
  if (S.shineT >= SFR_SHINE) { S.present = false; S.timer = sfrWait(S.level); sfx.shadowOut(); dirty = true; }
  else if (G.t >= S.deadline) lose(SFREDDY);
}

// ---------- Mini Music Man ----------
// Now and then, while you're on the cameras, he starts following you from camera to camera (a little
// tune). While he follows, switching to a vent camera or the main hall gets you (owner); switching to the
// prize corner sends him back (see setCam).
function updateMusicMan(dt) {
  const M = G.mmm;
  if (M.level === 0 || M.following) return;
  M.timer -= dt;
  if (M.timer > 0 || !G.cam || isVentCam(G.camRoom) || G.camRoom === 'main' || G.camRoom === 'prize') return;
  M.following = true;
  sfx.mmmTune();
  dirty = true;
}

// ---------- Shadow BB ----------
// Leaves something out of place in one of the rooms (SBB_THINGS). Find it on the cameras and click it.
function updateShadowBB(dt) {
  const S = G.sbb;
  if (S.level === 0) return;
  if (!S.active) {
    S.timer -= dt;
    if (S.timer > 0) return;
    S.active = true;
    S.thing = Math.floor(Math.random() * SBB_THINGS.length);
    S.deadline = G.t + sbbTime(S.level);
    sfx.sbbIn();
    dirty = true;
    return;
  }
  if (G.t >= S.deadline) lose(SBB);
}
// Clicking the out-of-place thing (input.js).
function tapSbb() {
  const S = G && G.sbb;
  if (!S || !ready() || !S.active) return;
  S.active = false;
  S.timer = sbbWait(S.level);
  sfx.pop();
  dirty = true;
}

// ---------- RWQFSFASXC (Shadow Bonnie's official name, owner) ----------
// Appears: type his whole name (owner) before time runs out. A wrong letter starts over (an R starts a
// new try straight away). While he's here, letter keys type his name instead of their usual job.
function updateRwq(dt) {
  const R = G.rwq;
  if (R.level === 0) return;
  if (!R.active) {
    R.timer -= dt;
    if (R.timer > 0) return;
    R.active = true;
    R.typed = 0;
    R.deadline = G.t + rwqTime(R.level);
    sfx.rwqIn();
    dirty = true;
    return;
  }
  if (G.t >= R.deadline) lose(RWQ);
}
function typeRwq(letter) {
  const R = G.rwq;
  if (!ready() || !R.active) return;
  if (letter === RWQ_NAME[R.typed]) {
    R.typed++;
    sfx.key();
    if (R.typed === RWQ_NAME.length) { R.active = false; R.timer = rwqWait(R.level); sfx.rwqOut(); }
  } else {
    R.typed = letter === RWQ_NAME[0] ? 1 : 0;
    sfx.deny();
  }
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

// Put on a mask (`kind` is 'freddy' or 'bonnie'), switch to the other one, or take it off. Not with the
// camera up, and not a mask Withered Bonnie or JJ has. Putting one on while Withered Bonnie is here: he
// takes it for the rest of the night. Taking one off may bring Golden Toy Freddy.
function toggleMask(kind) {
  if (!ready()) return;
  if (G.mask === kind) {
    G.mask = null;
    sfx.mask(false);
    goldenChanceRoll(G.gtf, gtfChance);
    dirty = true;
    return;
  }
  if (G.cam || G.maskTaken[kind] || masksGone()) { sfx.deny(); return; }
  if (G.wbn.present) {
    G.maskTaken[kind] = true;
    G.mask = null;
    G.wbn.present = false;
    G.wbn.timer = wbWait(G.wbn.level);
    quickScare('wbn');
    sfx.wbTake();
    return;
  }
  G.mask = kind;
  sfx.mask(true);
  dirty = true;
}

// Raise or lower the monitor. Not with a mask on. Lowering it may bring Withered Golden Freddy, but
// never while Withered Bonnie is in the office (a default: the mask he needs would be taken).
function toggleCam() {
  if (!ready()) return;
  if (G.mask) { sfx.deny(); return; }
  G.cam = !G.cam;
  sfx.cam();
  if (G.cam) { camStatic(0.2); followCheck(G.camRoom); }
  else if (!G.wbn.present) goldenChanceRoll(G.wgf, wgfChance);
  dirty = true;
}

// Jump to a camera (raising the monitor first if needed).
function setCam(room) {
  if (!ready()) return;
  if (G.mask) { sfx.deny(); return; }
  if (!G.cam) G.cam = true;
  G.camRoom = room;
  sfx.cam();
  camStatic(0.22);
  followCheck(room);
  dirty = true;
}
// Mini Music Man, if he's following: a vent camera or the main hall brings him in; the prize corner
// sends him back.
function followCheck(room) {
  const M = G.mmm;
  if (!M.following || G.over) return;
  if (isVentCam(room) || room === 'main') lose(MMM);
  else if (room === 'prize') { M.following = false; M.timer = mmmWait(M.level); sfx.mmmBack(); }
}

// Slide the vent cover over the left or right vent (or pull it back off). It only fits one vent at a time.
function setCover(side) {
  if (!ready()) return;
  if (G.cam) { sfx.deny(); return; }
  G.cover = G.cover === side ? null : side;
  sfx.cover();
  dirty = true;
}

function setPaused(p) {
  if (!G || G.over) return;
  G.paused = p;
  showPause(p);
  hallKey = hallButton = beamMouse = beamKey = windKey = windButton = false;
  ventKey.L = ventKey.R = ventButton.L = ventButton.R = false;
  if (p) sfx.humOff();
  else {
    sfx.humOn();
    G.introUntil = 0;   // coming back from a pause skips what was left of the night card
  }
  if (!p) wakeLoop();   // the loop stops while paused (main.js), so start it again
}

// Start a night: 1 to 6 for a story night, 0 for the custom night.
function startNight(night) {
  sfx.init();
  sfx.humOff();
  if (!night) store.set('levels', levels);
  hallKey = hallButton = beamMouse = beamKey = windKey = windButton = false;
  ventKey.L = ventKey.R = ventButton.L = ventButton.R = false;
  newGame(night);
  hideScare();
  showPause(false);
  show('game');
  sfx.humOn();
  dirty = true;
  wakeLoop();   // start the game loop (main.js); it stops by itself when the night ends
}

// ---------- how a night ends ----------
function win() {
  G.over = true;
  sfx.humOff();
  sfx.chime();
  if (G.night) {
    // A story night: unlock the next one (never lowering what you had).
    const firstTime = G.night > nightsBeaten;
    nightsBeaten = Math.max(nightsBeaten, G.night);
    store.set('nightsBeaten', nightsBeaten);
    showWin({ night: G.night, firstTime });
    return;
  }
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
  showWin({ night: 0, sum, isBest, challenge, firstTime });
}

// Character c (from data.js) got you.
function lose(c) {
  G.over = true;
  sfx.humOff();
  sfx.scream();
  const when = clockLabel(G.t);
  const who = `<b class="c-${c.id}">${c.name}</b>`;
  const message = `${who} ${c.how} at ${when}.` + countKill(c.id, c.name);
  // The jumpscare: the character's big drawing, shaking (see showScare in screens.js).
  const big = SPRITES[c.id].scare;
  const g = blank(Math.max(...big.map(l => l.length)), big.length);
  sprite(g, 0, 0, big, 'c-' + c.id);
  showScare(message, toHtml(g));
}
