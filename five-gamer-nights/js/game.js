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

// The story: the next night to play, 1 to 5. 6 means the whole week is done. Never goes back down.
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

// Which challenge matches the custom night levels EXACTLY, or null if none does.
// (Picking a challenge and then changing a level doesn't count.)
const matchingPreset = () => PRESETS.find(p => p.levels.every((lv, i) => lv === levels[i])) || null;

// A custom night's score: every level added up. The most is 5 x 20 = 100.
const nightScore = () => levels.reduce((total, lv) => total + lv, 0);
const MAX_SCORE = SETUP.length * MAX_LEVEL;

// ---------- the current night ----------
let G = null;        // all the state of the night in progress (built by newGame)
let dirty = true;    // "something changed, redraw now" (render.js also redraws 15x a second anyway)
// What kind of night is being played: 'story' (Nights 1 to 5) or 'custom'. `nightNo` is the story
// night's number, and `tonight` holds tonight's levels (a story night's, or the custom ones).
let mode = 'custom', nightNo = 0, tonight = levels;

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
// Is the flashlight on? It needs power. It works on the office AND the cameras.
const flashOn = () => (flashKey || flashMouse || flashButton) && powered();
// Is the light's oval around the pointer on row r, column c? (dx / BEAM_COLS)² + (dy / BEAM_ROWS)² <= 1
// is the maths for "inside that oval".
const inBeam = (r, c) => {
  const dx = (aim.c - c) / BEAM_COLS, dy = (aim.r - r) / BEAM_ROWS;
  return dx * dx + dy * dy <= 1;
};
// Is the flashlight shining on row r, column c of the office?
const beamOn = (r, c) => flashOn() && !G.cam && aim.where === 'office' && inBeam(r, c);
// Is the flashlight shining into doorway `side` ('L' or 'R')? Anywhere over the doorway counts.
const doorLit = side => flashOn() && !G.cam && aim.where === 'door' + side;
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
    powerOut: false, outTimer: 0,
    over: false, paused: false,
    staticUntil: 0,                // camera shows static until this time (milliseconds)
    call: null,                    // the phone call playing at the start of a story night (see startCall)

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
    fox: { level: levelOf(FOXY), phase: 'cove', stage: 0, timer: FOXY_INTERVAL * rand(0.7, 1.3), runT: 0, flashT: 0 },
    // The Puppet's music box: how wound it is (percent), and the countdown once it's empty.
    pup: { level: levelOf(PUPPET), wind: 100, out: false, outTimer: 0, warnT: 0 },
  };
}

// ---------- the main rule loop ----------
function update(dt) {
  G.t += dt;
  updateCall();
  if (G.t >= HOUR_SECONDS * NIGHT_HOURS) return win();   // made it to 6 AM

  updatePuppet(dt);   // the music box keeps unwinding even in a power-out
  if (G.over) return;

  if (G.powerOut) {
    // Power is out: nothing to do but wait in the dark.
    G.outTimer -= dt;
    if (G.outTimer <= 0) lose(FREDDY, null, true);
    return;
  }

  updatePower(dt);
  // Each character in turn. `for...of` runs the function for each one; we stop as soon as one ends the night.
  for (const step of [updateFreddy, updateBonnie, updateChica, updateFoxy]) {
    if (G.over || G.powerOut) return;
    step(dt);
  }
}

// How many things are using power right now (0 to 4): the monitor, each closed door and the flashlight.
// true counts as 1 and false as 0 when you add them up.
const powerUnits = () => G.cam + G.doors.L + G.doors.R + flashOn();

function updatePower(dt) {
  G.power -= UNIT_DRAIN * powerUnits() * dt;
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
  if (room === 'whall' || room === 'L' || room === 'arcade') return 'L';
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
const foxyLit = () => onCam('cove') && flashOn() && aim.where === 'feed';
function updateFoxy(dt) {
  const X = G.fox;
  if (X.level === 0) return;
  if (X.phase === 'run') {
    X.runT -= dt;
    if (X.runT > 0) return;
    if (!G.doors.L) { lose(FOXY, 'L'); return; }
    sfx.bang();
    sfx.bonk('L');   // and the bonk, like everyone else who runs into a shut door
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
    sfx.run();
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

// ---------- the phone call ----------
// A story night starts with a call (CALLS in data.js). Its lines show one at a time as subtitles,
// timed by the night's clock (so pausing pauses them too). If the call has a recording, it plays
// through the phone-line filter, and the lines are spread over the recording's length: a longer line
// gets a longer share. Without a recording, each line gets enough time to read it.
const readTime = line => Math.max(2.5, line.split(' ').length * 0.36 + 1);
function startCall(n) {
  const lines = CALLS[n - 1];
  if (!lines) return;
  G.call = { name: 'call_night' + n, lines, start: G.t, ends: [], voice: null };
  callTimes();
  playCall();
}
// Work out when each line ends (seconds after the call started), from the recording's length if it
// has one. `ends` is a running total: [3.1, 7.4, 10.2, ...].
function callTimes() {
  const C = G.call;
  const length = sfx.voiceLength(C.name, VOICE_STYLE.call);
  const weights = C.lines.map(line => length ? line.length : readTime(line));
  const scale = length ? length / weights.reduce((a, b) => a + b, 0) : 1;
  let total = 0;
  C.ends = weights.map(w => (total += w * scale));
}
// Start (or restart, after a pause) the recording from where the call has got to.
function playCall() {
  const C = G.call;
  if (!C || C.voice) return;
  C.voice = sfx.voice(C.name, { style: VOICE_STYLE.call, offset: G.t - C.start });
}
function updateCall() {
  const C = G.call;
  if (!C) return;
  const elapsed = G.t - C.start;
  // The recording may still have been unpacking when the call began (sound.js does that in the
  // background). If it turns up within the first second, start it after all.
  if (!C.voice && elapsed < 1 && sfx.voiceLength(C.name)) { callTimes(); playCall(); }
  const line = C.ends.findIndex(end => elapsed < end);   // -1 once every line is over
  if (line < 0) { endCall(); return; }
  if (line !== C.line) { C.line = line; dirty = true; }
}
// Hang up: the call is over, or you pressed Mute call.
function endCall() {
  if (!G || !G.call) return;
  if (G.call.voice) G.call.voice.stop();
  G.call = null;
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
  G.outTimer = rand(...POWER_OUT_WAIT);   // ...POWER_OUT_WAIT spreads the [lowest, highest] pair into rand(lowest, highest)
  G.fre.inside = false;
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
  if (!powered()) { sfx.deny(); return; }
  G.doors[side] = !G.doors[side];   // flip: open becomes closed, closed becomes open
  sfx.door(side);
  dirty = true;
}

// Raise or lower the monitor.
function toggleCam() {
  if (!ready()) return;
  if (!powered() || G.mask) { sfx.deny(); return; }   // no monitor without power, or with the mask on
  G.cam = !G.cam;
  sfx.cam();
  if (G.cam) camStatic(0.2);
  dirty = true;
}

// Jump to a camera (raising the monitor first if needed).
function setCam(room) {
  if (!ready()) return;
  if (!powered() || G.mask) { sfx.deny(); return; }
  G.cam = true;
  G.camRoom = room;
  sfx.cam();
  camStatic(0.22);
  dirty = true;
}

// Put the mask on or take it off. It can't be worn with the monitor up, and with it on the
// monitor can't be raised. It needs no power.
function toggleMask() {
  if (!ready()) return;
  if (G.cam) { sfx.deny(); return; }
  G.mask = !G.mask;
  sfx.mask(G.mask);
  dirty = true;
}

function setPaused(p) {
  if (!G || G.over) return;
  G.paused = p;
  showPause(p);
  if (p) {
    sfx.humOff();
    // The call's recording stops, and picks up where it left off when you unpause.
    if (G.call && G.call.voice) { G.call.voice.stop(); G.call.voice = null; }
  } else {
    if (!G.powerOut) sfx.humOn();
    playCall();
  }
  if (!p) wakeLoop();   // the loop stops while paused (main.js), so start it again
}

// Start a night. `which` is 'custom' (the custom night levels) or a story night's number (1 to 5).
function startNight(which = mode === 'story' ? nightNo : 'custom') {
  sfx.init();
  if (which === 'custom') {
    mode = 'custom';
    tonight = levels;
    store.set('levels', levels);
  } else {
    mode = 'story';
    nightNo = which;
    tonight = NIGHTS[which - 1];
  }
  flashKey = flashMouse = flashButton = false;
  newGame();
  hideScare();
  showPause(false);
  show('game');
  sfx.humOn();
  if (mode === 'story') startCall(nightNo);
  dirty = true;
  wakeLoop();   // start the game loop (main.js); it stops by itself when the night ends
}

// ---------- how a night ends ----------
function win() {
  G.over = true;
  endCall();
  sfx.humOff();
  sfx.chime();
  if (mode === 'story') {
    // The next night is unlocked (it never goes back down, even if you replay an old night).
    storyNight = Math.max(storyNight, Math.min(NIGHTS.length + 1, nightNo + 1));
    store.set('night', storyNight);
    showStoryWin(nightNo);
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
  showWin(sum, isBest, challenge, firstTime);
}

// Character c (from data.js) got you. `side` is 'L' or 'R' when it came through a door, or null when
// it got you some other way. `dark` is true when the power had run out.
function lose(c, side = null, dark = false) {
  G.over = true;
  endCall();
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
