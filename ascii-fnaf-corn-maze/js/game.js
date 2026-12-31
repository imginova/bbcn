/* =====================================================================
   game.js: the RULES. How the night plays out, moment to moment.

   Everything about one night lives in a single object called G
   (time, power, heat, doors, which way you face, where every character
   is...). The rules change G; render.js then draws whatever G says.

   The heart is update(dt), which main.js calls about 60 times a second.
   `dt` ("delta time") is how many seconds passed since the last call,
   for example 0.016. Multiplying every speed by dt keeps the game
   running at the same pace on fast and slow computers:
       power -= drainPerSecond * dt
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

// How many times each character has got you, by its id: { grf: 3, drb: 1, ... }. Saved in the browser
// and shown on the game over and custom night screens.
let kills = store.get('kills', {}) || {};
// Add one to `id`'s tally, save it, and return a line for the game over screen like
// "Dreadbear has got you 3 times." (`name` is what the line calls it.)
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
// outdated(key) is true for a key like "Door duty v1" when Door duty is now on a higher version.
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

// A custom night's score: every level added up. The most is 16 x 20 = 320.
const nightScore = () => levels.reduce((total, lv) => total + lv, 0);
const MAX_SCORE = SETUP.length * MAX_LEVEL;

// ---------- the current night ----------
let G = null;        // all the state of the night in progress (built by newGame)
let dirty = true;    // "something changed, redraw now" (render.js also redraws 15x a second anyway)

// What you're holding down right now (input.js sets these):
//   lightKey / lightButton / lightMouse   F, the Light button, or the right mouse button: the flashlight
//   windKey / windButton                  W or the Wind button: winding the Jack in the Box
//   panKey / panButton / panMouse         looking left (-1) or right (+1): the arrow keys, the Look
//                                         buttons, or the mouse near the edge of the view
let lightKey = false, lightButton = false, lightMouse = false;
let windKey = false, windButton = false;
let panKey = 0, panButton = 0, panMouse = 0;
// Let go of everything (when pausing or starting a night, a key held at that moment would stay "held").
function releaseAll() { lightKey = lightButton = lightMouse = windKey = windButton = false; panKey = panButton = panMouse = 0; }
// Where the mouse pointer is, worked out by input.js:
//   where  'office' (over the office picture), 'view' (elsewhere over the view) or null
//   r, c   the row and column of the character under the pointer, in the part of the picture you see
//   x, y   the pointer's position in pixels inside the view (for drawing the light)
const aim = { where: null, r: 0, c: 0, x: 0, y: 0 };

// Is there power to use things right now? Not after a power-out.
const powered = () => !G.powerOut;
// Is the flashlight on? On the monitor it lights the camera you're watching; in the office it lights the
// spot you point at with the mouse (on request: "aim with the mouse").
const lightOn = () => powered() && (lightKey || lightButton || lightMouse);
// Which of the spots the light can reach (LIGHT_SPOTS in art.js: a window, a doorway, the desk, under it,
// or the back corner) the pointer is on right now, or null. The pointer's column is counted in the part of
// the room you can see, so G.pan is added to find it in the whole wide office.
function aimedSpot() {
  if (G.cam || aim.where !== 'office') return null;
  if (G.view === 'back') return spotAt(BACK_LIGHT_SPOTS, aim.r, aim.c);
  return spotAt(LIGHT_SPOTS, aim.r, aim.c + Math.round(G.pan));
}
// Is the flashlight on and pointed at spot `id`?
const litSpot = id => lightOn() && aimedSpot() === id;
// Are you looking at camera `room` right now (monitor up, no static)? And shining the light on it?
const onCam = room => G.cam && G.camRoom === room;
const seeing = room => onCam(room) && performance.now() >= G.staticUntil;
const litCam = room => lightOn() && seeing(room);
// Winding the Jack in the Box: holding Wind while facing the back, with the monitor down.
const windHeld = () => (windKey || windButton) && !G.cam && G.view === 'back' && G.jib.level > 0 && !G.jib.out;

// How many things are using power right now: the monitor, each closed door, the fan and the flashlight.
// (In JavaScript true counts as 1 and false as 0 when you add them up.)
const powerUnits = () => G.cam + G.doors.L + G.doors.R + G.fan + lightOn();
// How much noise you're making: the same things, plus winding the box. noiseFrac() turns it into a
// number from 0 (silent) to 1 (a full meter, NOISE_FULL things or more).
const noiseUnits = () => powerUnits() + windHeld();
const noiseFrac = () => Math.min(1, noiseUnits() / NOISE_FULL);
// Has Glitchtrap Handpuppet used up your camera flips? Then the cameras are locked for the night.
const camsLocked = () => G.ghp.level > 0 && G.ghp.in && G.ghp.left <= 0;

// Turn seconds into the clock, like "2:07 AM". With 30-second hours, an in-game minute is half a real second.
function clockLabel(t) {
  const minutes = Math.min(NIGHT_HOURS * 60, Math.floor(t / HOUR_SECONDS * 60));
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h === 0 ? 12 : h}:${String(m).padStart(2, '0')} AM`;
}

// The level of character c tonight (c is one of the descriptions in data.js, like GRF).
const levelOf = c => G.levels[SETUP.indexOf(c)];

// Build a fresh night. `night` is 1 to 6 for a story night, or 0 for the custom night.
function newGame(night) {
  G = { levels: night ? NIGHTS[night - 1].levels.slice() : levels.slice() };
  // Every character's state starts with its level and whether it's in yet (the ones who start inside
  // are; everyone else comes in through the entrance, see enter() below).
  const st = (c, extra) => ({ level: levelOf(c), in: !!c.inside, ...extra });
  Object.assign(G, {
    night,
    t: 0,                          // seconds since 12 AM
    introUntil: performance.now() + (night ? 3600 : 1600),   // the "NIGHT 3" card; the clock waits for it
    power: 100,                    // percent
    heat: HEAT_START,              // degrees
    fan: false,                    // is the fan on?
    doors: { L: false, R: false }, // is each door closed?
    view: 'office',                // 'office' (the wide room in front of you) or 'back' (turned around)
    pan: SECTION.front,            // how far right you're looking in the wide office (0 = all the way left)
    cam: false,                    // is the monitor raised?
    camRoom: 'gate',               // which camera you are looking at
    over: false, paused: false,
    powerOut: false, outTimer: 0,
    staticUntil: 0,                // camera shows static until this time (milliseconds)
    glitchUntil: 0,                // Hard Mode Glitchtrap's face flashes on the camera until then (milliseconds)
    hotT: 0, ambientT: rand(6, 14),

    // Devil Freddy's schedule: who comes in through the entrance tonight, and when (filled in below).
    schedule: [],

    // The Jack in the Box: how wound his box is (percent), and the countdown once he's out.
    jib: st(JIB, { wind: 100, warnT: 0, crankT: 0, out: false, outT: 0 }),
    // Grimm Foxy: how far along GRF_ROUTE he is (-1 = not in yet).
    grf: st(GRF, { step: -1, timer: 0, deadline: 0 }),
    // The Plush Babies: which of PLB_SPOTS one is at (-1 = none), and how long it's been lit.
    plb: st(PLB, { spot: -1, deadline: 0, shineT: 0, timer: 0 }),
    // The walkers (Jack-O Bonnie, Dreadbear, Catrina): the maze spot they're on, and the door spot
    // they're heading for (Catrina just wanders).
    job: st(JOB, { room: null, goal: null, timer: 0, crackleT: 0 }),
    drb: st(DRB, { room: null, goal: null, timer: 0, deadline: 0 }),
    ctc: st(CTC, { room: null, timer: 0, listenUntil: 0, loudT: 0 }),
    // Vampire Helpy: which of POSTERS he's on (-1 = none).
    vhp: st(VHP, { poster: -1, deadline: 0, timer: 0 }),
    // Pumpkin Bonnie's pumpkin: which edge camera it's on, and how far it has "grown" (100 = he's out).
    pkb: st(PKB, { room: pick(EDGE_CAMS), grow: 0, moveT: PUMPKIN_MOVE, warnT: 0, out: false, outT: 0 }),
    // The Scrap Plushbabies piled at each door.
    spb: st(SPB, { pile: { L: 0, R: 0 }, timer: 0 }),
    // Drawkill Freddy: the side he's charging on (null = not charging), and when he'll charge.
    dkf: st(DKF, { side: null, chargeUntil: 0, buzzT: 0, timer: 0 }),
    // The Masked Plush Babies: the camera where one is glowing (null = none).
    mpb: st(MPB, { room: null, which: 0, deadline: 0, shineT: 0, rattleT: 0, timer: 0 }),
    // Golden Ignited Freddy: the window he's at (null = neither).
    gif: st(GIF, { side: null, deadline: 0, shineT: 0, timer: 0 }),
    // Purple Grimm Foxy: the window he's at now (null = away), and the one he'll come to next.
    pgf: st(PGF, { side: null, next: pick(['L', 'R']), until: 0, timer: 0 }),
    hgt: st(HGT, { timer: 0 }),
    // Glitchtrap Handpuppet: how many more times you can flip the cameras up.
    ghp: st(GHP, { left: 0 }),
    // 8-bit Grimm Foxy: is he charging at the screen, since when, and until when.
    bit: st(BIT, { active: false, start: 0, until: 0, timer: 0 }),
  });
  // The ones who start inside get their first timers now.
  G.mpb.timer = mpbWait(G.mpb.level);
  // Everyone else is on Devil Freddy's schedule, earliest first.
  G.schedule = SETUP.filter(c => !c.inside && levelOf(c) > 0)
    .map(c => ({ id: c.id, at: entryTime(levelOf(c)), entered: false }))
    .sort((a, b) => a.at - b.at);
}

// Is the "NIGHT 3" card still showing? Nothing moves until it's gone.
const introShowing = () => performance.now() < G.introUntil;

// ---------- the main rule loop ----------
function update(dt) {
  updatePan(dt);   // you can look around even while the night card is up
  if (introShowing()) return;
  G.t += dt;
  if (G.t >= HOUR_SECONDS * NIGHT_HOURS) return win();   // made it to 6 AM
  if (G.powerOut) {
    G.outTimer -= dt;
    if (G.outTimer <= 0) lose(GRF, true);
    return;
  }
  updatePower(dt);
  if (G.over || G.powerOut) return;
  updateHeat(dt);
  if (G.over) return;
  updateSchedule();
  G.ambientT -= dt;
  if (G.ambientT <= 0) { sfx.ambient(); G.ambientT = rand(8, 18); }
  // Each character in turn. `for...of` runs the function for each one; we stop as soon as one ends the night.
  for (const step of [updateJack, updateGrimmFoxy, updatePlush, updateJacko, updateHelpy, updatePumpkin,
    updateDreadbear, updateScrap, updateDrawkill, updateCatrina, updateMasked, updateGolden, updatePurple,
    updateGlitch, updateBit]) {
    if (G.over) return;
    step(dt);
  }
}

// ---------- power and heat ----------
function updatePower(dt) {
  G.power -= UNIT_DRAIN * powerUnits() * dt;
  if (G.power <= 0) powerOutStart();
}

// The office warms up by itself, and the fan cools it (owner). At HEAT_MAX you pass out.
function updateHeat(dt) {
  G.heat += HEAT_RISE * dt;
  if (G.fan) G.heat -= FAN_COOL * dt;
  G.heat = Math.max(HEAT_MIN, Math.min(HEAT_MAX, G.heat));
  if (G.heat >= HEAT_HOT) {
    G.hotT -= dt;
    if (G.hotT <= 0) { sfx.hot(); G.hotT = 5; }
  }
  // Passing out counts for Jack-O Bonnie if he's standing in an open doorway heating the place up.
  if (G.heat >= HEAT_MAX) lose(sideOf(G.job.room) && G.job.in ? JOB : HEATSTROKE);
}

// ---------- the entrance (Devil Freddy's schedule) ----------
// When someone's time on the schedule comes, they come into the maze with a whistle (owner).
function updateSchedule() {
  for (const e of G.schedule) {
    if (e.entered || G.t < e.at) continue;
    e.entered = true;
    enter(e.id);
  }
}
// Character `id` comes in: the walkers start at the entrance, everyone else starts their timer.
function enter(id) {
  const S = G[id];
  S.in = true;
  sfx.whistle();
  if (onCam('gate')) camStatic(0.3);
  if (id === 'grf') { S.step = 0; S.timer = GRF_INTERVAL; }
  else if (id === 'job') { S.room = 'gate'; S.goal = pick(['lout', 'rout']); S.timer = JOB_INTERVAL; }
  else if (id === 'drb') { S.room = 'gate'; S.goal = pick(['lout', 'rout']); S.timer = DRB_INTERVAL; }
  else if (id === 'ctc') { S.room = 'gate'; S.timer = CTC_INTERVAL; }
  else if (id === 'plb') S.timer = plbWait(S.level);
  else if (id === 'vhp') S.timer = vhpWait(S.level);
  else if (id === 'spb') S.timer = spbEvery(S.level);
  else if (id === 'dkf') S.timer = dkfWait(S.level);
  else if (id === 'gif') S.timer = gifWait(S.level);
  else if (id === 'pgf') S.timer = pgfGap(S.level);
  else if (id === 'hgt') S.timer = hgtWait(S.level);
  else if (id === 'ghp') S.left = ghpFlips(S.level);
  else if (id === 'bit') S.timer = bitWait(S.level);
  dirty = true;
}
// Is character `id` on tonight and in the maze yet?
const active = id => G[id].level > 0 && G[id].in;

// ---------- walking through the maze ----------
// The next spot from `from` toward `goal`: one of the neighbours that's closer (a random one if two are).
const stepToward = (from, goal) => pick(neighbors(from).filter(n => DIST[n][goal] < DIST[from][goal]));
// Is someone already standing in the doorway at door spot `spot`? Only one fits at a time.
const doorBusy = spot => ['job', 'drb'].some(id => active(id) && G[id].room === spot) ||
  (spot === 'rout' && active('grf') && G.grf.step === GRF_ROUTE.length - 1);
// Move a walker to spot `to`, with static if you're watching where they left or arrived.
function moveWalker(S, to) {
  const from = S.room;
  S.room = to;
  if (onCam(from) || onCam(to)) camStatic(0.3);
  dirty = true;
}

// ---------- the Jack in the Box ----------
// His box unwinds all night. Turn around and hold Wind to wind it back up (owner).
function updateJack(dt) {
  const J = G.jib;
  if (J.level === 0) return;
  if (J.out) {
    J.outT -= dt;
    if (J.outT <= 0) lose(JIB);
    return;
  }
  if (windHeld()) {
    J.wind = Math.min(100, J.wind + WIND_RATE * dt);
    J.crankT -= dt;
    if (J.crankT <= 0) { sfx.crank(); J.crankT = 0.25; }
  } else J.wind -= boxDrain(J.level) * dt;
  if (J.wind < BOX_LOW) {
    J.warnT -= dt;
    if (J.warnT <= 0) { sfx.jibWarn(); J.warnT = 4; }
  }
  if (J.wind <= 0) {
    J.wind = 0;
    J.out = true;
    J.outT = POP_DELAY;
    sfx.jibTune();
    dirty = true;
  }
}
const boxLow = () => G.jib.level > 0 && !G.jib.out && G.jib.wind < BOX_LOW;

// ---------- Grimm Foxy ----------
// Takes the long way round (GRF_ROUTE) to the right door, faster while you don't watch him (owner). At
// the door he runs in: shut it in time and he bangs on it and goes back to the entrance.
function updateGrimmFoxy(dt) {
  const F = G.grf;
  if (!active('grf')) return;
  const last = GRF_ROUTE.length - 1;
  if (F.step === last) {
    if (G.doors.R) { sfx.bang('R'); F.step = 0; F.timer = GRF_INTERVAL * 2; dirty = true; }
    else if (G.t >= F.deadline) lose(GRF);
    return;
  }
  const here = GRF_ROUTE[F.step];
  F.timer -= dt * (seeing(here) ? 1 : GRF_UNSEEN);
  if (F.timer > 0) return;
  F.timer = GRF_INTERVAL * rand(0.8, 1.2);
  if (Math.random() >= moveChance(F.level)) return;
  const next = GRF_ROUTE[F.step + 1];
  if (next === 'rout' && doorBusy('rout')) return;   // someone else is in that doorway: wait
  if (onCam(here) || onCam(next)) camStatic(0.3);
  F.step++;
  if (F.step === last) { F.deadline = G.t + reactWindow(F.level) + GRF_EXTRA; sfx.foxyRun('R'); }
  else sfx.foxyStep(F.step / last);
  dirty = true;
}

// ---------- the Plush Babies ----------
// One pops up at one of PLB_SPOTS with a giggle from that way. Face it and shine the light on it.
function updatePlush(dt) {
  const P = G.plb;
  if (!active('plb')) return;
  if (P.spot < 0) {
    P.timer -= dt;
    if (P.timer > 0) return;
    P.spot = Math.floor(Math.random() * PLB_SPOTS.length);
    P.deadline = G.t + plbTime(P.level);
    P.shineT = 0;
    sfx.giggle(PLB_SPOTS[P.spot].pan);
    dirty = true;
    return;
  }
  P.shineT = litSpot(PLB_SPOTS[P.spot].id) ? P.shineT + dt : 0;
  if (P.shineT >= PLB_SHINE) { P.spot = -1; P.timer = plbWait(P.level); sfx.poof(); dirty = true; }
  else if (G.t >= P.deadline) lose(PLB);
}

// ---------- Jack-O Bonnie ----------
// Walks to a door. While that door is open, the office heats up faster; close it and he goes (owner).
function updateJacko(dt) {
  const J = G.job;
  if (!active('job')) return;
  const side = sideOf(J.room);
  if (side) {
    if (G.doors[side]) { jackoAway(side); return; }
    G.heat = Math.min(HEAT_MAX, G.heat + JACKO_HEAT * dt);
    J.crackleT -= dt;
    if (J.crackleT <= 0) { sfx.crackle(side); J.crackleT = 2; }
    return;
  }
  J.timer -= dt;
  if (J.timer > 0) return;
  J.timer = JOB_INTERVAL * rand(0.8, 1.2);
  if (Math.random() >= moveChance(J.level)) return;
  const next = stepToward(J.room, J.goal);
  if (sideOf(next) && doorBusy(next)) return;
  moveWalker(J, next);
  if (sideOf(next)) { sfx.jackoArrive(sideOf(next)); J.crackleT = 2; }
  else sfx.step(0.3, 0);
}
// The door shut on him: a knock, and back to the entrance to try again (maybe the other door).
function jackoAway(side) {
  const J = G.job;
  sfx.knock(side);
  J.room = 'gate';
  J.goal = pick(['lout', 'rout']);
  J.timer = JOB_INTERVAL * 2;
  dirty = true;
}

// ---------- Vampire Helpy ----------
// Turns up on one of POSTERS with a squeak from that way. Click him (tapHelpy) before time runs out.
function updateHelpy(dt) {
  const V = G.vhp;
  if (!active('vhp')) return;
  if (V.poster < 0) {
    V.timer -= dt;
    if (V.timer > 0) return;
    V.poster = Math.floor(Math.random() * POSTERS.length);
    V.deadline = G.t + vhpTime(V.level);
    sfx.squeak(POSTERS[V.poster].pan);
    dirty = true;
    return;
  }
  if (G.t >= V.deadline) lose(VHP);
}
function tapHelpy() {
  const V = G && G.vhp;
  if (!V || !ready() || V.poster < 0) return;
  V.poster = -1;
  V.timer = vhpWait(V.level);
  sfx.poof();
  dirty = true;
}

// ---------- Pumpkin Bonnie ----------
// His pumpkin sits on one of the edge cameras and slowly "grows"; shining the light on it there pulls it
// back. It moves to another edge camera now and then (owner). Full: he bursts out.
function updatePumpkin(dt) {
  const P = G.pkb;
  if (P.level === 0) return;
  if (P.out) {
    P.outT -= dt;
    if (P.outT <= 0) lose(PKB);
    return;
  }
  P.moveT -= dt;
  if (P.moveT <= 0) {
    const from = P.room;
    P.room = pick(EDGE_CAMS.filter(r => r !== from));
    P.moveT = PUMPKIN_MOVE * rand(0.8, 1.2);
    if (onCam(from) || onCam(P.room)) camStatic(0.4);
    sfx.rustle();
    dirty = true;
  }
  if (litCam(P.room)) P.grow = Math.max(0, P.grow - PKB_SHINE * dt);
  else P.grow += pkbGrow(P.level) * dt;
  if (P.grow >= PKB_WARN) {
    P.warnT -= dt;
    if (P.warnT <= 0) { sfx.boneGuitar(); P.warnT = 4; }
  }
  if (P.grow >= 100) {
    P.grow = 100;
    P.out = true;
    P.outT = POP_DELAY;
    sfx.pumpkinBurst();
    dirty = true;
  }
}

// ---------- Dreadbear ----------
// Stomps toward one of the doors, faster the noisier you are (owner). Shut that door when he's there.
function updateDreadbear(dt) {
  const D = G.drb;
  if (!active('drb')) return;
  const side = sideOf(D.room);
  if (side) {
    if (G.doors[side]) {
      sfx.bang(side);
      D.room = 'gate';
      D.goal = pick(['lout', 'rout']);
      D.timer = DRB_INTERVAL * 2;
      dirty = true;
    } else if (G.t >= D.deadline) lose(DRB);
    return;
  }
  D.timer -= dt * (1 + 2 * noiseFrac());
  if (D.timer > 0) return;
  D.timer = DRB_INTERVAL * rand(0.8, 1.2);
  if (Math.random() >= moveChance(D.level)) return;
  const next = stepToward(D.room, D.goal);
  if (sideOf(next) && doorBusy(next)) return;
  moveWalker(D, next);
  if (sideOf(next)) { D.deadline = G.t + reactWindow(D.level) + 1; sfx.drbArrive(sideOf(next)); }
  else sfx.stomp(1 - DIST[next][D.goal] / 6);
}

// ---------- the Scrap Plushbabies ----------
// One more arrives at an open door every so often (a squeak from that side). SPB_MAX at one door and
// they get in. Closing the door clears the pile, for SCRAP_COST power (see toggleDoor).
function updateScrap(dt) {
  const S = G.spb;
  if (!active('spb')) return;
  S.timer -= dt;
  if (S.timer > 0) return;
  S.timer = spbEvery(S.level) * rand(0.8, 1.2);
  const open = ['L', 'R'].filter(s => !G.doors[s]);
  if (!open.length) return;
  const side = pick(open);
  S.pile[side]++;
  sfx.scrapSqueak(side, S.pile[side] / SPB_MAX);
  dirty = true;
  if (S.pile[side] >= SPB_MAX) lose(SPB);
}

// ---------- Drawkill Freddy ----------
// Charges up on one side (a buzz that rises), then charges in: that door must be shut (owner).
function updateDrawkill(dt) {
  const K = G.dkf;
  if (!active('dkf')) return;
  if (!K.side) {
    K.timer -= dt;
    if (K.timer > 0) return;
    K.side = pick(['L', 'R']);
    K.chargeUntil = G.t + dkfCharge(K.level);
    K.buzzT = 0;
    dirty = true;
    return;
  }
  K.buzzT -= dt;
  if (K.buzzT <= 0) {
    const total = dkfCharge(K.level);
    sfx.chargeBuzz(K.side, 1 - (K.chargeUntil - G.t) / total);
    K.buzzT = 0.45;
  }
  if (G.t < K.chargeUntil) return;
  if (G.doors[K.side]) { sfx.crash(K.side); K.side = null; K.timer = dkfWait(K.level); dirty = true; }
  else lose(DKF);
}

// ---------- Catrina Toy Chica ----------
// Wanders the maze. Each move, the noisier you are, the likelier she heads for the nearest door instead
// of a random spot (owner: "going towards sound"). Right outside a door she listens for CTC_LISTEN
// seconds: too much noise and she comes in, doors or not (owner).
function updateCatrina(dt) {
  const C = G.ctc;
  if (!active('ctc')) return;
  const side = sideOf(C.room);
  if (side) {
    C.loudT = noiseUnits() >= CTC_LOUD ? C.loudT + dt : 0;
    if (C.loudT >= CTC_HEAR) { lose(CTC); return; }
    if (G.t >= C.listenUntil) {
      moveWalker(C, pick(neighbors(C.room).filter(n => !sideOf(n))));
      C.timer = CTC_INTERVAL * 2;
      sfx.ctcLeave(side);
    }
    return;
  }
  C.timer -= dt;
  if (C.timer > 0) return;
  C.timer = CTC_INTERVAL * rand(0.8, 1.2);
  if (Math.random() >= moveChance(C.level)) return;
  let next;
  if (Math.random() < noiseFrac()) {
    const l = DIST[C.room].lout, r = DIST[C.room].rout;
    next = stepToward(C.room, l < r ? 'lout' : r < l ? 'rout' : pick(['lout', 'rout']));
  } else next = pick(neighbors(C.room).filter(n => !sideOf(n)));
  moveWalker(C, next);
  const at = sideOf(next);
  if (at) { C.listenUntil = G.t + CTC_LISTEN; C.loudT = 0; sfx.ctcStrum(at); }
  else sfx.maraca();
}

// ---------- the Masked Plush Babies ----------
// One of them on a camera starts glowing and shaking (a rattle, repeated). Shine the light on it there.
function updateMasked(dt) {
  const M = G.mpb;
  if (M.level === 0) return;
  if (!M.room) {
    M.timer -= dt;
    if (M.timer > 0) return;
    M.room = pick(MASK_CAMS);
    M.which = Math.floor(Math.random() * MASK_SPOTS[M.room].length);   // which of the babies there
    M.deadline = G.t + mpbTime(M.level);
    M.shineT = 0;
    M.rattleT = 0;
    dirty = true;
    return;
  }
  M.rattleT -= dt;
  if (M.rattleT <= 0) { sfx.rattle(); M.rattleT = 2.5; }
  M.shineT = litCam(M.room) ? M.shineT + dt : 0;
  if (M.shineT >= MPB_SHINE) { M.room = null; M.timer = mpbWait(M.level); sfx.poof(); dirty = true; }
  else if (G.t >= M.deadline) lose(MPB);
}

// ---------- Golden Ignited Freddy ----------
// Appears at a window with a hum from that side. Turn to him and flash the light.
function updateGolden(dt) {
  const F = G.gif;
  if (!active('gif')) return;
  if (!F.side) {
    F.timer -= dt;
    if (F.timer > 0) return;
    F.side = pick(['L', 'R']);
    F.deadline = G.t + gifTime(F.level);
    F.shineT = 0;
    sfx.gifIn(F.side);
    dirty = true;
    return;
  }
  F.shineT = litSpot('win' + F.side) ? F.shineT + dt : 0;
  if (F.shineT >= GIF_SHINE) { sfx.gifOut(F.side); F.side = null; F.timer = gifWait(F.level); dirty = true; }
  else if (G.t >= F.deadline) lose(GIF);
}

// ---------- Purple Grimm Foxy ----------
// Comes to one window (a soft step from that side), waits pgfStay seconds, then lunges at that door. Shut:
// he bangs on it and goes round to the other window (owner: "goes between either door").
function updatePurple(dt) {
  const P = G.pgf;
  if (!active('pgf')) return;
  if (!P.side) {
    P.timer -= dt;
    if (P.timer > 0) return;
    P.side = P.next;
    P.until = G.t + pgfStay(P.level);
    sfx.pgfStep(P.side);
    dirty = true;
    return;
  }
  if (G.t < P.until) return;
  if (G.doors[P.side]) {
    sfx.bang(P.side);
    P.next = P.side === 'L' ? 'R' : 'L';
    P.side = null;
    P.timer = pgfGap(P.level);
    dirty = true;
  } else lose(PGF);
}

// ---------- Hard Mode Glitchtrap ----------
// Now and then, while the monitor is up, he switches it to another camera (owner). He never attacks.
function updateGlitch(dt) {
  const H = G.hgt;
  if (!active('hgt')) return;
  H.timer -= dt;
  if (H.timer > 0 || !G.cam) return;   // he waits until you're on the cameras
  G.camRoom = pick(CAM_ORDER.filter(r => r !== G.camRoom));
  G.glitchUntil = performance.now() + 700;
  camStatic(0.5);
  sfx.glitch();
  H.timer = hgtWait(H.level);
  dirty = true;
}

// ---------- 8-bit Grimm Foxy ----------
// Now and then he charges at the screen; flash the light (on the office or the cameras) to make him go.
// A noisy office brings him sooner (owner).
function updateBit(dt) {
  const B = G.bit;
  if (!active('bit')) return;
  if (!B.active) {
    B.timer -= dt * (1 + noiseFrac());
    if (B.timer > 0) return;
    B.active = true;
    B.start = G.t;
    B.until = G.t + bitTime(B.level);
    sfx.bitRun();
    dirty = true;
    return;
  }
  if (lightOn()) { B.active = false; B.timer = bitWait(B.level); sfx.bitBye(); dirty = true; }
  else if (G.t >= B.until) lose(BIT);
}

// Show static on the camera for `sec` seconds.
// performance.now() is the time in milliseconds since the page opened.
function camStatic(sec) {
  G.staticUntil = performance.now() + sec * 1000;
  if (G.cam) sfx.stat();
}

// ---------- power-out ----------
// Power hit 0%: the doors open, the monitor and fan die, everyone else stops, and Grimm Foxy comes for
// you in the dark a few seconds later (even if he's off tonight: a default, like FNAF 1's Freddy).
function powerOutStart() {
  G.power = 0;
  G.powerOut = true;
  G.doors.L = G.doors.R = false;
  G.cam = false;
  G.view = 'office';   // the dark turns you back round to face the office
  G.fan = false;
  sfx.fanOff();
  sfx.humOff();
  sfx.powerDown();
  G.outTimer = rand(...POWER_OUT_WAIT);
  dirty = true;
}

// ---------- things the player does (called from input.js) ----------
// `ready()` is true when the night is running and not paused.
const ready = () => G && !G.over && !G.paused;

// Close or open a door. Doors work whichever way you face, even with the monitor up. Closing one on a
// pile of Scrap Plushbabies clears them, but costs SCRAP_COST power however many there were (owner).
function toggleDoor(side) {
  if (!ready()) return;
  if (G.powerOut) { sfx.deny(); return; }
  G.doors[side] = !G.doors[side];
  sfx.door(side);
  const S = G.spb;
  if (G.doors[side] && S.pile[side] > 0) {
    S.pile[side] = 0;
    G.power -= SCRAP_COST;
    sfx.scrapCrush(side);
    if (G.power <= 0) powerOutStart();
  }
  dirty = true;
}

function toggleFan() {
  if (!ready()) return;
  if (G.powerOut) { sfx.deny(); return; }
  G.fan = !G.fan;
  if (G.fan) sfx.fanOn(); else sfx.fanOff();
  dirty = true;
}

// Turn around to the back wall, or back to the office (Shift, on request). Turning puts the monitor down.
function toggleTurn() {
  if (!ready()) return;
  G.cam = false;
  G.view = G.view === 'back' ? 'office' : 'back';
  sfx.turn();
  dirty = true;
}

// Looking left and right in the wide office: while the mouse is near an edge of the view (or an arrow
// key or Look button is held), the view slides PAN_SPEED columns a second that way.
function updatePan(dt) {
  const dir = panKey || panButton || panMouse;
  if (!dir || G.view !== 'office' || G.cam) return;
  const before = G.pan;
  G.pan = Math.max(0, Math.min(PAN_MAX, G.pan + dir * PAN_SPEED * dt));
  if (G.pan !== before) dirty = true;
}

// Flipping the monitor up uses one of Glitchtrap Handpuppet's flips, if he's in. Returns false (and the
// monitor stays down) once they're all used up: the cameras are locked for the rest of the night (owner).
function flipUp() {
  const H = G.ghp;
  if (!active('ghp')) return true;
  if (H.left <= 0) { sfx.deny(); sfx.puppetLaugh(); return false; }
  H.left--;
  if (H.left === 0) sfx.puppetLaugh();
  else if (H.left <= 5) sfx.lastFlips();
  return true;
}

// Raise or lower the monitor. Raising it turns you back round to the office if you were facing the back.
function toggleCam() {
  if (!ready()) return;
  if (G.cam) { G.cam = false; sfx.cam(); dirty = true; return; }
  if (G.powerOut) { sfx.deny(); return; }
  if (!flipUp()) return;
  G.cam = true;
  G.view = 'office';
  sfx.cam();
  camStatic(0.2);
  dirty = true;
}

// Jump to a camera (raising the monitor first if needed).
function setCam(room) {
  if (!ready()) return;
  if (!G.cam) {
    if (G.powerOut) { sfx.deny(); return; }
    if (!flipUp()) return;
    G.cam = true;
    G.view = 'office';
  }
  G.camRoom = room;
  sfx.cam();
  camStatic(0.22);
  dirty = true;
}

function setPaused(p) {
  if (!G || G.over) return;
  G.paused = p;
  showPause(p);
  releaseAll();
  if (p) { sfx.humOff(); sfx.fanOff(); }
  else {
    if (!G.powerOut) sfx.humOn();
    if (G.fan) sfx.fanOn();
    G.introUntil = 0;   // coming back from a pause skips what was left of the night card
  }
  if (!p) wakeLoop();   // the loop stops while paused (main.js), so start it again
}

// Start a night: 1 to 6 for a story night, 0 for the custom night.
function startNight(night) {
  sfx.init();
  sfx.quiet();
  if (!night) store.set('levels', levels);
  releaseAll();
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
  sfx.quiet();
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

// Character c (from data.js) got you. `dark` is true when the power had run out.
function lose(c, dark) {
  G.over = true;
  sfx.quiet();
  sfx.scream();
  const when = clockLabel(G.t);
  const who = `<b class="c-${c.id}">${c.name}</b>`;
  let message = dark ? `The power ran out. ${who} found you in the dark at ${when}.` : `${who} ${c.how} at ${when}.`;
  message += countKill(c.id, c.name);
  // The jumpscare: the character's big drawing, shaking (see showScare in screens.js).
  const big = SPRITES[c.id].scare;
  const g = blank(Math.max(...big.map(l => l.length)), big.length);
  sprite(g, 0, 0, big, 'c-' + c.id);
  showScare(message, toHtml(g));
}
