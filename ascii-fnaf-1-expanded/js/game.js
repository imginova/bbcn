/* =====================================================================
   game.js: the RULES. How the night plays out, moment to moment.

   Everything about one night lives in a single object called G
   (time, power, heat, doors, camera, where every character is...).
   The rules change G; render.js then draws whatever G says.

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

// How many times each character has got you, by its id: { bon: 3, chi: 1, ... }. Saved in the browser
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
// outdated(key) is true for a key like "Pets v1" when Pets is now on a higher version.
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

// A custom night's score: every level added up. The most is 13 x 20 = 260.
const nightScore = () => levels.reduce((total, lv) => total + lv, 0);
const MAX_SCORE = SETUP.length * MAX_LEVEL;

// ---------- the current night ----------
let G = null;        // all the state of the night in progress (built by newGame)
let dirty = true;    // "something changed, redraw now" (render.js also redraws 15x a second anyway)

// Is there power to use things right now? Not after a power-out.
const powered = () => !G.powerOut;
// Are you looking at camera `room` right now (monitor up, no static)?
const onCam = room => G.cam && G.camRoom === room;
const seeing = room => onCam(room) && performance.now() >= G.staticUntil;

// Turn seconds into the clock: with 30-second hours, 0-29s is 12 AM, 30-59s is 1 AM, and so on.
// The clock shows the minute, like "2:07 AM". With 30-second hours, an in-game minute is half a real second.
function clockLabel(t) {
  const minutes = Math.min(NIGHT_HOURS * 60, Math.floor(t / HOUR_SECONDS * 60));
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${h === 0 ? 12 : h}:${String(m).padStart(2, '0')} AM`;
}

// The level of character c tonight (c is one of the descriptions in data.js, like BONNIE).
const levelOf = c => G.levels[SETUP.indexOf(c)];

// Build a fresh night. `night` is 1 to 6 for a story night, or 0 for the custom night.
function newGame(night) {
  G = { levels: night ? NIGHTS[night - 1].levels.slice() : levels.slice() };
  Object.assign(G, {
    night,
    t: 0,                          // seconds since 12 AM
    introUntil: performance.now() + (night ? 3200 : 1600),   // the "NIGHT 3" card; the clock waits for it
    power: 100,                    // percent
    heat: HEAT_START,              // degrees
    fan: false,                    // is the fan on?
    doors: { L: false, R: false }, // true = closed
    cam: false,                    // is the monitor raised?
    camRoom: 'stage',              // which camera you are looking at
    powerOut: false, outTimer: 0,
    over: false, paused: false,
    staticUntil: 0,                // camera shows static until this time (milliseconds)
    shockReady: 0,                 // when the next shock is allowed (G.t)
    zapUntil: 0,                   // the shock's flash on the kitchen camera shows until this time (ms)
    scareUntil: 0, scareWho: null, // a jumpscare that doesn't end the night (Hallucination Bonnie, Purple Freddy)
    hotT: 0, ambientT: rand(6, 14),

    // Bonnie and Chica: the room they're in ('door' once they're in your doorway).
    bon: { level: levelOf(BONNIE), room: 'stage', timer: BONNIE_INTERVAL * rand(0.7, 1.3), deadline: 0 },
    chi: { level: levelOf(CHICA), room: 'stage', timer: CHICA_INTERVAL * rand(0.7, 1.3), deadline: 0 },
    // Phone Guy: 'wait', 'ring' or 'call'. The first call of the night comes early.
    phg: { level: levelOf(PHONE), state: 'wait', t: rand(3, 6), ringT: 0, lineT: 0, lines: [], calls: 0, caption: '' },
    // Freddy: how far along his route he is (0 = stage ... 3 = East Hall corner, 4 = your doorway).
    fre: { level: levelOf(FREDDY), step: 0, tick: 1, deadline: 0 },
    // Hallucination Bonnie: are the hallucinations flashing, and how long has the fan been on since.
    hbn: { level: levelOf(HBONNIE), active: false, deadline: 0, fanT: 0, glitchT: 0, timer: hbWait(levelOf(HBONNIE)) },
    // Foxy: 'cove' (stage 0 behind the curtain, 1 peeking, 2 half out) or 'run' (on his way to the left door).
    fox: { level: levelOf(FOXY), phase: 'cove', stage: 0, timer: FOXY_INTERVAL * rand(0.7, 1.3), calmT: 0, runT: 0 },
    // Endo-01: which doorway he's in, if any.
    end: { level: levelOf(ENDO), present: false, side: 'L', deadline: 0, timer: endoWait(levelOf(ENDO)) },
    // Cupcake: which of CUP_SPOTS he's hiding at.
    cup: { level: levelOf(CUPCAKE), active: false, spot: 0, deadline: 0, chirpT: 0, timer: cupWait(levelOf(CUPCAKE)) },
    // Dark Foxy: is he the one in the cove right now, how angry is he, or is he running?
    dfx: { level: levelOf(DFOXY), present: false, phase: 'away', anger: 0, stayT: 0, runT: 0, growlT: 0, timer: darkWait(levelOf(DFOXY)) },
    // Sugar: the room Sugar is in.
    sug: { level: levelOf(SUGAR), room: 'backstage', timer: SUGAR_INTERVAL * rand(0.7, 1.3) },
    // Golden Freddy: in your office right now? `last` remembers that he came on the last flip down, so
    // he can't come on the next one too (owner: never on back-to-back flips).
    gol: { level: levelOf(GOLDEN), present: false, last: false, deadline: 0 },
    // Purple Freddy: his room, and how long you've been watching it in a row.
    pfr: { level: levelOf(PFREDDY), room: 'dining', stare: 0, stareT: 0, timer: pfMove(levelOf(PFREDDY)) },
    // Sparky: is he banging around in the kitchen?
    spk: { level: levelOf(SPARKY), active: false, deadline: 0, bangT: 0, timer: sparkyWait(levelOf(SPARKY)) },
  });
}

// Is the "NIGHT 3" card still showing? Nothing moves until it's gone.
const introShowing = () => performance.now() < G.introUntil;

// ---------- the main rule loop ----------
function update(dt) {
  if (introShowing()) return;
  G.t += dt;
  if (G.t >= HOUR_SECONDS * NIGHT_HOURS) return win();   // made it to 6 AM

  if (G.powerOut) {
    // Power is out: nothing to do but wait in the dark.
    G.outTimer -= dt;
    if (G.outTimer <= 0) lose(FREDDY, null, true);
    return;
  }

  updatePower(dt);
  updateHeat(dt);
  G.ambientT -= dt;
  if (G.ambientT <= 0) { sfx.ambient(); G.ambientT = rand(8, 18); }
  // Each character in turn. `for...of` runs the function for each one; we stop as soon as one ends the night.
  for (const step of [updateBonnie, updateChica, updatePhone, updateFreddy, updateHallucination, updateFoxy,
    updateEndo, updateCupcake, updateDarkFoxy, updateSugar, updateGolden, updatePurple, updateSparky]) {
    if (G.over || G.powerOut) return;
    step(dt);
  }
}

// How many things are using power right now (0 to 4): the monitor, each closed door and the fan.
// true counts as 1 and false as 0 when you add them up.
const powerUnits = () => G.cam + G.doors.L + G.doors.R + G.fan;

function updatePower(dt) {
  G.power -= UNIT_DRAIN * powerUnits() * dt;
  if (G.power <= 0) powerOutStart();
}

// The office warms up all night by itself; the fan cools it down (owner: heat caps out at 120).
function updateHeat(dt) {
  G.heat += HEAT_RISE * dt;
  if (G.fan) G.heat -= FAN_COOL * dt;
  G.heat = Math.max(HEAT_MIN, Math.min(HEAT_MAX, G.heat));
  // Too hot: the thermostat beeps every few seconds (only on nights with Freddy, who cares about it).
  if (G.heat >= HEAT_HOT && G.fre.level > 0) {
    G.hotT -= dt;
    if (G.hotT <= 0) { sfx.hot(); G.hotT = 5; }
  } else G.hotT = 0;
}

// ---------- Bonnie and Chica ----------
// They walk a room at a time (picking at random where their path splits); the last step is your
// doorway. Shut that door and they go straight back to the stage (owner). W is their state (G.bon or
// G.chi) and who is BONNIE or CHICA.
function updateWalker(W, who, interval, dt) {
  if (W.level === 0) return;
  if (W.room === 'door') {
    if (G.doors[who.side]) walkerHome(W, who, interval);
    else if (G.t >= W.deadline) lose(who, who.side);
    return;
  }
  W.timer -= dt;
  if (W.timer > 0) return;
  W.timer = interval * rand(0.7, 1.3);
  if (Math.random() >= moveChance(W.level)) return;
  const from = W.room;
  W.room = pick(who.next[from]);
  if (onCam(from) || onCam(W.room)) camStatic(0.5);   // static when they leave or enter the room you're watching
  if (W.room === 'door') {
    sfx.arrive(who.side, who.pitch);
    if (G.doors[who.side]) walkerHome(W, who, interval);   // already shut: gives up at once
    else W.deadline = G.t + reactWindow(W.level);
  } else {
    // A footstep each move (owner), louder the closer they get.
    sfx.step(1 - (DIST[W.room].office - 1) / 3, who.side, who.pitch);
  }
  dirty = true;
}
// Shut out: a bonk, and back to the stage.
function walkerHome(W, who, interval) {
  sfx.bonk(who.side);
  W.room = 'stage';
  W.timer = interval * rand(0.7, 1.3);
  dirty = true;
}
const updateBonnie = dt => updateWalker(G.bon, BONNIE, BONNIE_INTERVAL, dt);
const updateChica = dt => updateWalker(G.chi, CHICA, CHICA_INTERVAL, dt);

// ---------- Phone Guy ----------
// Works like ASCII Custom Night: Expanded's (on request). Every so often the phone rings for
// PHONE_RING seconds; then, unless you've raised the monitor and pressed MUTE, his call plays: a line
// every PHONE_LINE seconds as a caption, with every other sound turned way down until it ends.
function updatePhone(dt) {
  const P = G.phg;
  if (P.level === 0) return;
  if (P.state === 'wait') {
    P.t -= dt;
    if (P.t <= 0) { P.state = 'ring'; P.t = PHONE_RING; P.ringT = 0; dirty = true; }
    return;
  }
  if (P.state === 'ring') {
    P.t -= dt;
    P.ringT -= dt;
    if (P.ringT <= 0) { P.ringT = 1; sfx.ring(); }
    if (P.t <= 0) startCall();
    return;
  }
  // The call: a line every few seconds, while every other sound is turned down.
  P.lineT -= dt;
  if (P.lineT <= 0) {
    if (!P.lines.length) { hangUp(); return; }
    P.caption = P.lines.shift();
    P.lineT = PHONE_LINE;
    sfx.talk();
    dirty = true;
  }
}
// The call starts. The first one of a story night explains who is new tonight (FIRST_CALLS).
function startCall() {
  const P = G.phg;
  P.state = 'call';
  P.lines = [...(P.calls === 0 ? (G.night ? FIRST_CALLS[G.night] : CUSTOM_CALL) : pick(OTHER_CALLS))];
  P.calls++;
  P.lineT = 0;
  sfx.duck(true);
  dirty = true;
}
// The call ends (or you muted it): every sound comes back, and the next call is a while away.
function hangUp() {
  const P = G.phg;
  if (P.state === 'call') sfx.duck(false);
  if (P.state !== 'wait') sfx.hangUp();
  P.state = 'wait';
  P.t = phoneWait(P.level);
  P.lines = [];
  P.caption = '';
  dirty = true;
}
// The MUTE button (or N): only with the monitor up, while the phone rings or he talks.
function mutePhone() {
  if (!ready()) return;
  const P = G.phg;
  if (P.state === 'wait' || !G.cam) { sfx.deny(); return; }
  sfx.click();
  hangUp();
}

// ---------- Freddy ----------
// He only moves while the office is warm (owner): once a second he rolls freddyChance (level/300 from
// 75 degrees, level/100 from 100). He walks FREDDY.route (stage, dining area, East Hall, its corner) and
// never goes back. From the corner, his next move is into your right doorway; if the right door is
// shut then, he bonks and stays in the corner. In the doorway you get the usual reaction window to shut
// it, and he goes back to the corner.
function updateFreddy(dt) {
  const F = G.fre;
  if (F.level === 0) return;
  if (F.step === 4) {
    if (G.doors.R) { sfx.bonk('R'); F.step = 3; dirty = true; }
    else if (G.t >= F.deadline) lose(FREDDY, 'R');
    return;
  }
  F.tick -= dt;
  if (F.tick > 0) return;
  F.tick = 1;
  if (Math.random() >= freddyChance(F.level, G.heat)) return;
  if (F.step === 3 && G.doors.R) { sfx.bonk('R'); return; }   // the door is shut: he stays put
  const from = FREDDY.route[F.step];
  F.step++;
  if (onCam(from) || onCam(FREDDY.route[F.step])) camStatic(0.5);
  sfx.laugh(F.step);
  if (F.step === 4) F.deadline = G.t + reactWindow(F.level);
  dirty = true;
}

// ---------- Hallucination Bonnie ----------
// The hallucinations flash over everything (the office and the monitor). Have the fan on for HB_FAN
// seconds and they clear. Too slow, and he jumpscares you: the monitor drops and it gets hotter.
function updateHallucination(dt) {
  const H = G.hbn;
  if (H.level === 0) return;
  if (!H.active) {
    H.timer -= dt;
    if (H.timer > 0) return;
    H.active = true;
    H.fanT = 0;
    H.deadline = G.t + hbTime(H.level);
    dirty = true;
    return;
  }
  H.glitchT -= dt;
  if (H.glitchT <= 0) { sfx.glitch(); H.glitchT = 0.7; }
  H.fanT = G.fan ? H.fanT + dt : 0;
  if (H.fanT >= HB_FAN) {
    H.active = false;
    H.timer = hbWait(H.level);
    sfx.clear();
    dirty = true;
  } else if (G.t >= H.deadline) {
    H.active = false;
    H.timer = hbWait(H.level);
    miniScare('hbn');
  }
}

// A jumpscare that doesn't end the night (Hallucination Bonnie, Purple Freddy): it knocks the monitor
// down and makes the office HEAT_SCARE degrees hotter (owner).
function miniScare(id) {
  G.scareUntil = performance.now() + 900;   // render.js shows the face until then
  G.scareWho = id;
  G.cam = false;
  G.heat = Math.min(HEAT_MAX, G.heat + HEAT_SCARE);
  sfx.miniScream();
  dirty = true;
}

// ---------- Foxy ----------
// He gets ready in Pirate Cove one stage at a time, but only while nobody is watching the cove (owner:
// "if his cam isn't watched enough"). Watching it for FOXY_CALM seconds pushes him back one stage.
// After his last stage he runs to the left door: shut, he bangs on it and that costs FOXY_COST power
// (owner: 5%); open, he gets you. While Dark Foxy is the one in the cove, Foxy is hidden behind him:
// watching then doesn't calm Foxy (but he can't get ready either, the cove is being watched).
function updateFoxy(dt) {
  const X = G.fox;
  if (X.level === 0) return;
  if (X.phase === 'run') {
    X.runT -= dt;
    if (X.runT <= 0) foxyHitsDoor(FOXY, X);
    return;
  }
  if (seeing('cove')) {
    X.timer = Math.max(X.timer, 1);   // watching holds him still
    if (G.dfx.present || X.stage === 0) { X.calmT = 0; return; }
    X.calmT += dt;
    if (X.calmT >= FOXY_CALM) {
      X.stage--;
      X.calmT = 0;   // the next stage needs its own FOXY_CALM of watching
      sfx.foxyBack();
      dirty = true;
    }
    return;
  }
  X.calmT = 0;
  X.timer -= dt;
  if (X.timer > 0) return;
  X.timer = FOXY_INTERVAL * rand(0.7, 1.3);
  if (Math.random() >= moveChance(X.level)) return;
  X.stage++;
  if (X.stage >= FOXY_STAGES) { X.phase = 'run'; X.runT = FOXY_RUN; sfx.run(); }
  dirty = true;
}
// Foxy or Dark Foxy reaching the left door at the end of his run.
function foxyHitsDoor(who, X) {
  if (!G.doors.L) { lose(who, 'L'); return; }
  sfx.bang();
  sfx.bonk('L');
  G.power -= FOXY_COST;
  if (who === FOXY) { X.phase = 'cove'; X.stage = 0; X.timer = FOXY_INTERVAL * rand(0.7, 1.3); }
  else { X.phase = 'away'; X.timer = darkWait(X.level); }
  if (G.power <= 0) powerOutStart();
  dirty = true;
}

// ---------- Dark Foxy ----------
// Now and then he's the one in Pirate Cove (he looks a lot like Foxy, owner), for darkStay seconds.
// Watching him fills his anger; at darkStare seconds he charges the left door like Foxy. Looking away
// lets the anger cool.
function updateDarkFoxy(dt) {
  const D = G.dfx;
  if (D.level === 0) return;
  if (D.phase === 'run') {
    D.runT -= dt;
    if (D.runT <= 0) foxyHitsDoor(DFOXY, D);
    return;
  }
  if (!D.present) {
    D.timer -= dt;
    if (D.timer > 0 || G.fox.phase === 'run') return;
    D.present = true;
    D.anger = 0;
    D.stayT = darkStay(D.level);
    if (onCam('cove')) camStatic(0.4);
    dirty = true;
    return;
  }
  const limit = darkStare(D.level);
  if (seeing('cove')) {
    D.anger += dt;
    D.growlT -= dt;
    if (D.growlT <= 0) { sfx.growl(Math.min(1, D.anger / limit)); D.growlT = 0.35; }
    if (D.anger >= limit) {
      D.present = false;
      D.phase = 'run';
      D.runT = FOXY_RUN;
      sfx.run();
      dirty = true;
      return;
    }
  } else {
    D.anger = Math.max(0, D.anger - DARK_COOL * dt);
  }
  D.stayT -= dt;
  if (D.stayT <= 0) {
    D.present = false;
    D.timer = darkWait(D.level);
    if (onCam('cove')) camStatic(0.4);
    dirty = true;
  }
}

// ---------- Endo-01 ----------
// Turns up in one of your doorways with static (owner). Shut that door in time and he leaves; if it's
// already shut when he comes, he leaves at once (so shutting both works too, owner).
function updateEndo(dt) {
  const E = G.end;
  if (E.level === 0) return;
  if (!E.present) {
    E.timer -= dt;
    if (E.timer > 0) return;
    E.side = pick(['L', 'R']);
    E.timer = endoWait(E.level);
    sfx.endoIn(E.side);
    if (G.doors[E.side]) { sfx.bonk(E.side); return; }
    E.present = true;
    E.deadline = G.t + endoWindow(E.level);
    dirty = true;
    return;
  }
  if (G.doors[E.side]) {
    E.present = false;
    sfx.bonk(E.side);
    sfx.endoOut(E.side);
    dirty = true;
  } else if (G.t >= E.deadline) lose(ENDO, E.side);
}

// ---------- Cupcake ----------
// Shows up with a noise at one of CUP_SPOTS (in the office or on a camera), camera up or down (owner).
// Find him and click him within cupTime seconds.
function updateCupcake(dt) {
  const C = G.cup;
  if (C.level === 0) return;
  if (!C.active) {
    C.timer -= dt;
    if (C.timer > 0) return;
    C.active = true;
    C.spot = Math.floor(Math.random() * CUP_SPOTS.length);
    C.deadline = G.t + cupTime(C.level);
    C.chirpT = CUP_BEEP;
    sfx.cupIn();
    dirty = true;
    return;
  }
  C.chirpT -= dt;
  if (C.chirpT <= 0) { sfx.cupChirp(); C.chirpT = CUP_BEEP; }
  if (G.t >= C.deadline) lose(CUPCAKE);
}
// Is Cupcake showing in this picture right now? `where` is 'office' or a camera room.
const cupIn = where => G.cup.active && CUP_SPOTS[G.cup.spot].where === where;
// Clicking him (input.js), in the office or on the camera he's on.
function tapCupcake() {
  const C = G && G.cup;
  if (!C || !ready() || !C.active) return;
  C.active = false;
  C.timer = cupWait(C.level);
  sfx.pop();
  dirty = true;
}

// ---------- Sugar ----------
// Sugar hates the cameras (owner): with the monitor up, each move goes AWAY from the camera you're
// looking at (to the next room that's furthest from it, never into your office); with the monitor down,
// Sugar heads for your office, either side. Doors don't stop Sugar. A meow from that side means Sugar
// is in a hall corner, one move away.
// Running away is quick (on request): with the monitor up, Sugar moves every SUGAR_FLEE seconds without
// the level chance, and a longer wait left over from walking is cut down to SUGAR_FLEE.
function updateSugar(dt) {
  const S = G.sug;
  if (S.level === 0) return;
  if (G.cam) S.timer = Math.min(S.timer, SUGAR_FLEE);
  S.timer -= dt;
  if (S.timer > 0) return;
  if (G.cam) S.timer = SUGAR_FLEE;
  else {
    S.timer = SUGAR_INTERVAL * rand(0.7, 1.3);
    if (Math.random() >= moveChance(S.level)) return;
  }
  const options = neighbors(S.room);
  let next;
  if (G.cam) {
    // The room furthest from the camera (ties picked at random). Staying put counts too, when that's
    // already the furthest Sugar can get.
    const away = options.filter(r => r !== 'office');
    const far = Math.max(...away.map(r => DIST[G.camRoom][r]));
    if (far <= DIST[G.camRoom][S.room]) return;
    next = pick(away.filter(r => DIST[G.camRoom][r] === far));
  } else {
    const near = Math.min(...options.map(r => DIST[r].office));
    next = pick(options.filter(r => DIST[r].office === near));
  }
  if (next === 'office') { lose(SUGAR); return; }
  const from = S.room;
  S.room = next;
  if (onCam(from) || onCam(next)) camStatic(0.3);
  if (CORNER_SIDE[next]) sfx.meow(CORNER_SIDE[next]);
  else sfx.paw();
  dirty = true;
}

// ---------- Golden Freddy (turns up when you flip the monitor down) ----------
// Each flip down there's a goldenChance he's sitting in your office, but never two flips in a row
// (owner). Flip the monitor back up within goldenWindow seconds and he's gone.
function lookedBack() {
  const Go = G.gol;
  if (Go.level === 0) return;
  if (Go.last) { Go.last = false; return; }   // he came last time: not this time
  if (Math.random() >= goldenChance(Go.level)) return;
  Go.present = true;
  Go.last = true;
  Go.deadline = G.t + goldenWindow(Go.level);
  sfx.goldenIn();
}
function updateGolden() {
  const Go = G.gol;
  if (!Go.present) return;
  if (G.cam) { Go.present = false; sfx.goldenOut(); dirty = true; }
  else if (G.t >= Go.deadline) lose(GOLDEN);
}

// ---------- Purple Freddy ----------
// Wanders from room to room on the cameras (never the kitchen, whose camera is broken). Watching his
// camera for pfStare seconds in a row is a jumpscare (owner: like Hallucination Bonnie's). Looking away
// resets the count. After he scares you he moves on.
const PF_ROOMS = CAM_ORDER.filter(r => r !== 'kitchen');
function updatePurple(dt) {
  const P = G.pfr;
  if (P.level === 0) return;
  if (seeing(P.room)) {
    P.stare += dt;
    P.stareT -= dt;
    if (P.stareT <= 0) { sfx.stare(Math.min(1, P.stare / pfStare(P.level))); P.stareT = 0.5; }
    if (P.stare >= pfStare(P.level)) { P.stare = 0; miniScare('pfr'); movePurple(); return; }
  } else {
    P.stare = 0;
    P.stareT = 0;
  }
  P.timer -= dt;
  if (P.timer <= 0) movePurple();
}
function movePurple() {
  const P = G.pfr;
  P.timer = pfMove(P.level);
  const from = P.room;
  P.room = pick(neighbors(P.room).filter(r => PF_ROOMS.includes(r)));
  if (onCam(from) || onCam(P.room)) camStatic(0.4);
  P.stare = 0;
  dirty = true;
}

// ---------- Sparky ----------
// Bangs around in the kitchen (owner). Go to the kitchen camera (CAM 10, sound only) and shock him
// before sparkyTime runs out.
function updateSparky(dt) {
  const K = G.spk;
  if (K.level === 0) return;
  if (!K.active) {
    K.timer -= dt;
    if (K.timer > 0) return;
    K.active = true;
    K.deadline = G.t + sparkyTime(K.level);
    K.bangT = 0;
    dirty = true;
    return;
  }
  K.bangT -= dt;
  if (K.bangT <= 0) { sfx.clang(); K.bangT = SPARKY_BANG * rand(0.7, 1.3); }
  if (G.t >= K.deadline) lose(SPARKY);
}
// The controlled shock (X or the button on the kitchen camera). It costs a little power and has a
// short cooldown; it only does anything to Sparky.
function shockKitchen() {
  if (!ready()) return;
  if (!powered() || !onCam('kitchen') || G.t < G.shockReady) { sfx.deny(); return; }
  G.shockReady = G.t + SHOCK_COOLDOWN;
  G.power -= SHOCK_COST;
  G.zapUntil = performance.now() + 250;
  sfx.shock();
  const K = G.spk;
  if (K.active) {
    K.active = false;
    K.timer = sparkyWait(K.level);
    sfx.yelp();
  }
  if (G.power <= 0) powerOutStart();
  dirty = true;
}

// ---------- power-out ----------
// Power hit 0%: doors open, the monitor and fan die, everyone else gives up, and Freddy comes for you in
// the dark with his tune.
function powerOutStart() {
  G.power = 0;
  G.powerOut = true;
  G.doors.L = G.doors.R = false;
  G.cam = false;
  G.fan = false;
  G.outTimer = rand(...POWER_OUT_WAIT);   // ...POWER_OUT_WAIT spreads the [lowest, highest] pair into rand(lowest, highest)
  G.end.present = false;
  G.gol.present = false;
  G.cup.active = false;
  G.hbn.active = false;
  G.spk.active = false;
  if (G.phg.state !== 'wait') hangUp();
  sfx.fanOff();
  sfx.humOff();
  sfx.powerDown();
  sfx.powerTune();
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
  if (!powered()) { sfx.deny(); return; }
  G.doors[side] = !G.doors[side];   // flip: open becomes closed, closed becomes open
  sfx.door(side);
  dirty = true;
}

function toggleFan() {
  if (!ready()) return;
  if (!powered()) { sfx.deny(); return; }
  G.fan = !G.fan;
  if (G.fan) sfx.fanOn(); else sfx.fanOff();
  dirty = true;
}

// Raise or lower the monitor. Lowering it is when Golden Freddy can be waiting.
function toggleCam() {
  if (!ready()) return;
  if (!powered()) { sfx.deny(); return; }
  G.cam = !G.cam;
  sfx.cam();
  if (G.cam) camStatic(0.2);
  else lookedBack();
  dirty = true;
}

// Jump to a camera (raising the monitor first if needed).
function setCam(room) {
  if (!ready()) return;
  if (!powered()) { sfx.deny(); return; }
  G.cam = true;
  G.camRoom = room;
  sfx.cam();
  camStatic(0.22);
  dirty = true;
}

function setPaused(p) {
  if (!G || G.over) return;
  G.paused = p;
  showPause(p);
  if (p) { sfx.humOff(); sfx.fanOff(); sfx.duck(false); }
  else {
    if (!G.powerOut) sfx.humOn();
    if (G.fan) sfx.fanOn();
    if (G.phg.state === 'call') sfx.duck(true);
    G.introUntil = 0;   // coming back from a pause skips what was left of the night card
  }
  if (!p) wakeLoop();   // the loop stops while paused (main.js), so start it again
}

// Start a night: 1 to 6 for a story night, 0 for the custom night.
function startNight(night) {
  sfx.init();
  sfx.quiet();
  if (!night) store.set('levels', levels);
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

// Character c (from data.js) got you. `side` is 'L' or 'R' when it came through a door, or null when
// it got you some other way. `dark` is true when the power had run out.
function lose(c, side = null, dark = false) {
  G.over = true;
  sfx.quiet();
  sfx.scream();
  const when = clockLabel(G.t);
  const who = `<b class="c-${c.id}">${c.name}</b>`;
  let message;
  if (dark) message = `The power ran out. ${who} found you in the dark at ${when}.`;
  else if (side) message = `${who} came through the ${side === 'L' ? 'LEFT' : 'RIGHT'} door at ${when}.`;
  else message = `${who} ${c.how} at ${when}.`;
  message += countKill(c.id, c.name);   // a power-out death counts for Freddy, who came in the dark
  // The jumpscare: the character's big drawing, shaking (see showScare in screens.js).
  const big = SPRITES[c.id].scare;
  const g = blank(Math.max(...big.map(l => l.length)), big.length);
  sprite(g, 0, 0, big, 'c-' + c.id);
  showScare(message, toHtml(g));
}
