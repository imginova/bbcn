/* =====================================================================
   threats3.js: the rules for the update of 2026-12-15, all the owner's
   design (the numbers are in config.js, and are Claude's first guesses):
     - Flipside's six animatronics (the 7th salvage location)
     - the secret route's four hidden friends, on the nights after you
       find them (salvage.js has the finding)
     - Night 6: the Angel and the timeline meter, at the end of a secret
       route, and the secret ending

   Like threats2.js, it plugs into threats.js: newThreats3() sets up the
   night, updateThreats3() runs every moment, and the other functions are
   called from their twins in threats2.js (shocks, clicks, sending
   someone away, the power going out). render.js draws it all.
   ===================================================================== */

// ---------- setting up a night ----------
// Called at the end of newThreats2. Flipside's six get their level like everyone else (levelOf); the
// secret friends and the Angel come from tonight's secret levels (secretLevel in game.js), which only a
// run where you found them (or Night 6) has.
function newThreats3() {
  const L = c => levelOf(c);
  Object.assign(G, {
    rwq: { level: L(RWQ), timer: rwqWait(L(RWQ)), darkUntil: 0 },
    tfx: { level: L(TOY_FOXY), timer: tfxWait(L(TOY_FOXY)), room: null, shocks: 0, deadline: 0 },
    wmc: { level: L(WATERMELON_CHICA), timer: wmcWait(L(WATERMELON_CHICA)), side: null, closes: 0, deadline: 0 },
    vfr: { level: L(VIRTUA_FREDDY), timer: vfrWait(L(VIRTUA_FREDDY)), room: null, r: 0, c: 0, deadline: 0 },
    cmr: { level: L(MAGIC_RAINBOW), timer: cmrWait(L(MAGIC_RAINBOW)), on: false, x: 0, y: 0, until: 0 },
    mhr: { level: L(MALHARE) },
    wrb: { level: secretLevel('wrb'), time: 0 },
    nmr: { level: secretLevel('nmr'), room: pick(CAM_ORDER), stage: 0, watch: 0, moveT: NMR_MOVE },
    omc: { level: secretLevel('omc'), timer: 0, up: false, until: 0, caught: 0, fishX: 0.5, fishDir: 1 },
    night6: mode === 'run' && nightNo === 6,
    tl: 0,   // Night 6's timeline meter, 0 to 100
    ang: { level: mode === 'run' && nightNo === 6 ? 20 : 0, timer: 8, attack: null },
  });
  G.wrb.time = wrbCap(G.wrb.level);
  G.omc.timer = omcWait(G.omc.level);
}

// ---------- every moment ----------
function updateThreats3(dt) {
  for (const f of [updateRwq, updateToyFoxy, updateWatermelon, updateVirtua, updateRainbow,
    updateRabbit, updateNightmarionette, updateOldMan, updateAngel]) {
    f(dt);
    if (G.over) return;
  }
}

// ======================================================================
// Flipside
// ======================================================================

// ---------- RWQFSFASXC ----------
// The owner: "will make the screen go dark for a bit, use flashlight to see". While G.rwq.darkUntil is
// ahead, render.js covers the whole view in black, except a hole where the flashlight shines.
const rwqDarkNow = () => G.rwq.level > 0 && G.t < G.rwq.darkUntil;
function updateRwq(dt) {
  const R = G.rwq;
  if (rwqDarkNow()) return;
  if (!tick(R, dt, () => rwqWait(R.level))) return;
  R.darkUntil = G.t + rwqDark(R.level);
  sfx.glitch();
  dirty = true;
}

// ---------- Toy Foxy ----------
// The owner: "will go to a camera adjacent to your office, shock it, they will move to a random camera,
// shock her again, do that one more time for him to leave". She starts in a hall (next to your office);
// each shock sends her to another camera with a fresh deadline; TFX_SHOCKS of them and she's gone.
function updateToyFoxy(dt) {
  const T = G.tfx;
  if (T.level === 0) return;
  if (!T.room) {
    if (!tick(T, dt, () => tfxWait(T.level))) return;
    T.room = pick(['whall', 'ehall']);
    T.shocks = 0;
    T.deadline = G.t + tfxTime(T.level);
    sfx.squeak();
    dirty = true;
    return;
  }
  if (G.t >= T.deadline) lose(TOY_FOXY);
}
function shockToyFoxy(room) {
  const T = G.tfx;
  if (T.level === 0 || T.room !== room) return;
  T.shocks++;
  sfx.squeak();
  if (T.shocks >= TFX_SHOCKS) { T.room = null; T.timer = tfxWait(T.level); earn(); return; }
  T.room = pick(CAM_ORDER.filter(r => r !== room));
  T.deadline = G.t + tfxTime(T.level);
}

// ---------- Watermelon Chica ----------
// The owner: "will appear in a doorway and you need to close the door but it will be blocked by her and
// bounce up, close the door 3 times". Every time you shut that door it springs back open; WMC_CLOSES
// shuts and she leaves. Each one needs to come within her reaction window.
function updateWatermelon(dt) {
  const W = G.wmc;
  if (W.level === 0) return;
  if (!W.side) {
    if (!tick(W, dt, () => wmcWait(W.level))) return;
    W.side = pick(['L', 'R']);
    W.closes = 0;
    W.deadline = G.t + reactWindow(W.level) + 1;
    if (G.doors[W.side]) { G.doors[W.side] = false; sfx.door(W.side); }   // she pushes it right back up
    sfx.arrive(W.side, 140);
    dirty = true;
    return;
  }
  if (G.doors[W.side]) {
    // Shut on her: it bounces back open (she's in the way), and that counts.
    W.closes++;
    G.doors[W.side] = false;
    sfx.bonk(W.side);
    dirty = true;
    if (W.closes >= WMC_CLOSES) { W.side = null; W.timer = wmcWait(W.level); earn(); return; }
    W.deadline = G.t + reactWindow(W.level) + 1;
    return;
  }
  if (G.t >= W.deadline) lose(WATERMELON_CHICA, W.side);
}

// ---------- Virtua Freddy ----------
// The owner: "something in one of the cams will look off, click on it to get it to disappear, neglecting
// it for long enough will cause him to get you". A small glitched shape appears somewhere on one camera.
function updateVirtua(dt) {
  const V = G.vfr;
  if (V.level === 0) return;
  if (!V.room) {
    if (!tick(V, dt, () => vfrWait(V.level))) return;
    V.room = pick(CAM_ORDER);
    V.r = 3 + Math.floor(Math.random() * 8);
    V.c = 4 + Math.floor(Math.random() * 48);
    V.deadline = G.t + vfrTime(V.level);
    dirty = true;
    return;
  }
  if (G.t >= V.deadline) lose(VIRTUA_FREDDY);
}
// A click on the camera picture (tools.js): did it land on Virtua Freddy's glitch?
function clickFeed3(r, c) {
  const V = G.vfr;
  if (V.level === 0 || !V.room || G.camRoom !== V.room) return false;
  if (Math.abs(r - (V.r + 1)) > 1.5 || c < V.c - 1 || c > V.c + 6) return false;
  V.room = null;
  V.timer = vfrWait(V.level);
  sfx.glitch();
  earn();
  dirty = true;
  return true;
}

// ---------- Chica's Magic Rainbow ----------
// The owner: "will sometimes appear (doesn't matter cams or office) and starts chasing you a little bit
// slower than mouse movement, and if she catches you you die". She chases the pointer across the view
// (aim.x, aim.y, in pixels inside it, input.js) and gives up after CMR_STAY seconds.
function updateRainbow(dt) {
  const C = G.cmr;
  if (C.level === 0) return;
  if (!C.on) {
    if (!tick(C, dt, () => cmrWait(C.level))) return;
    const box = $('viewport').getBoundingClientRect();
    C.on = true;
    C.x = Math.random() < 0.5 ? 10 : box.width - 10;   // in from the left or right edge
    C.y = Math.random() * box.height;
    C.until = G.t + CMR_STAY;
    sfx.sparkle();
    dirty = true;
    return;
  }
  if (G.t >= C.until) { C.on = false; C.timer = cmrWait(C.level); earn(); dirty = true; return; }
  const dx = aim.x - C.x, dy = aim.y - C.y, d = Math.hypot(dx, dy);
  if (d < CMR_CATCH && aim.where) { lose(MAGIC_RAINBOW); return; }
  const step = Math.min(d, cmrSpeed(C.level) * dt);
  if (d > 0) { C.x += dx / d * step; C.y += dy / d * step; }
}

// ---------- Mal-hare ----------
// The owner: "will add a slight delay to the cameras". Called by toggleCam and setCam (game.js) every
// time a camera picture comes up: it stays static a moment longer.
function malhareDelay() {
  if (G && G.mhr && G.mhr.level > 0) camStatic(mhrDelay(G.mhr.level));
}

// ======================================================================
// The secret route's hidden friends, on your nights
// ======================================================================

// ---------- The White Rabbit ----------
// The owner: "a timer will appear on your overlay with 30-50 seconds on it depending on ai level with the
// amount at the starting time also being the cap. If the timer reaches 0 you die. Every coin you deposit
// into the time (done by just clicking on it) increases the timer by 5 seconds". Coins are your tokens.
// (Since 2026-12-15 a token adds WRB_ADD, 15 seconds, to make him easier: see config.js.)
function updateRabbit(dt) {
  const W = G.wrb;
  if (W.level === 0) return;
  W.time -= dt;
  if (W.time <= 0) lose(WHITE_RABBIT);
}
function feedRabbit() {
  const W = G && G.wrb;
  if (!W || W.level === 0 || !ready()) return;
  if (G.tokens < WRB_COST) { sfx.deny(); return; }
  G.tokens -= WRB_COST;
  W.time = Math.min(wrbCap(W.level), W.time + WRB_ADD);
  sfx.blip();
  dirty = true;
}

// ---------- Nightmarionette ----------
// The owner: "being on the same camera for a few seconds without switching will cause them to advance a
// stage, they have 5 stages before killing you and if you get off the same camera before an increase in
// stage nothing happens". Staying on HIS camera counts; he moves to another camera every NMR_MOVE
// seconds (and after each stage), so he can't just be avoided.
function updateNightmarionette(dt) {
  const N = G.nmr;
  if (N.level === 0) return;
  N.moveT -= dt;
  if (N.moveT <= 0) { N.room = pick(CAM_ORDER.filter(r => r !== N.room)); N.moveT = NMR_MOVE; N.watch = 0; dirty = true; }
  if (!onCam(N.room)) { N.watch = 0; return; }
  N.watch += dt;
  if (N.watch < nmrHold(N.level)) return;
  N.stage++;
  N.watch = 0;
  sfx.groan();
  if (N.stage >= NMR_STAGES) { lose(NIGHTMARIONETTE); return; }
  N.room = pick(CAM_ORDER.filter(r => r !== N.room));
  N.moveT = NMR_MOVE;
  camStatic(0.4);
  dirty = true;
}

// ---------- Old Man Consequences ----------
// The owner: "the fishing minigame will appear sometime over ui and you need to catch fish or everything
// will be disabled". A fish swims back and forth along a line; press REEL (or Enter) while it's in the
// middle zone to catch it. OMC_FISH fish in OMC_TIME seconds, or everything switches off for OMC_LOCK.
const OMC_ZONE = [0.4, 0.6];   // the catch zone, as a part of the line
function updateOldMan(dt) {
  const O = G.omc;
  if (O.level === 0) return;
  if (!O.up) {
    if (!tick(O, dt, () => omcWait(O.level))) return;
    Object.assign(O, { up: true, until: G.t + OMC_TIME, caught: 0, fishX: Math.random(), fishDir: pick([1, -1]) });
    sfx.splash();
    dirty = true;
    return;
  }
  // The fish swims faster with each one you catch.
  O.fishX += O.fishDir * (0.55 + 0.25 * O.caught) * dt;
  if (O.fishX < 0) { O.fishX = 0; O.fishDir = 1; }
  if (O.fishX > 1) { O.fishX = 1; O.fishDir = -1; }
  if (G.t >= O.until) {
    // Didn't catch enough: everything you have switches off for a while.
    O.up = false;
    O.timer = omcWait(O.level);
    for (const thing of ['L', 'R', 'cam', 'flash', 'fan', 'mask']) lockFor(thing, OMC_LOCK);
    jolt('omc');
    say('Old Man Consequences', 'The fish got away. Everything else goes with it, for a bit.', 'omc');
  }
  dirty = true;
}
function reelFish() {
  const O = G && G.omc;
  if (!O || !O.up || !ready()) return false;
  if (O.fishX >= OMC_ZONE[0] && O.fishX <= OMC_ZONE[1]) {
    O.caught++;
    sfx.splash();
    if (O.caught >= OMC_FISH) { O.up = false; O.timer = omcWait(O.level); earn(); }
  } else sfx.deny();
  dirty = true;
  return true;
}

// ======================================================================
// Night 6: the Angel and the timeline meter
// ======================================================================
// The owner: the last night of a secret route, with "everyone" (your run's cast) here as well as the
// Angel, who "has many attacks". Your goal is a new timeline without Freddy's: fill the timeline meter
// (G.tl). It fills by itself, plus a bit for every animatronic you fend off (earn, tools.js). There's no
// 6 AM tonight (update in game.js skips it): the meter is how the night ends.
const ANGEL_ATTACKS = ['charge', 'swoop', 'glare', 'halo', 'crack'];
function updateAngel(dt) {
  if (!G.night6) return;
  G.tl = Math.min(100, G.tl + TL_RATE * dt);
  if (G.tl >= 100) { secretEnding(); return; }
  const A = G.ang;
  if (!A.attack) {
    A.timer -= dt;
    if (A.timer > 0) return;
    startAngelAttack(pick(ANGEL_ATTACKS));
    return;
  }
  const K = A.attack;
  if (K.type === 'charge') {
    // Double door charge: both doors must be shut when the time runs out.
    if (G.t < K.until) return;
    if (G.doors.L && G.doors.R) { sfx.bonk('L'); sfx.bonk('R'); endAngelAttack(true); }
    else lose(ANGEL, !G.doors.L ? 'L' : 'R');
  } else if (K.type === 'swoop') {
    // Office swoop: the mask, quickly, and hold it.
    const result = maskHold(K, ANG_SWOOP_HOLD, ANG_SWOOP, dt);
    if (result === 'gone') endAngelAttack(true);
    else if (result === 'fail') lose(ANGEL);
  } else if (K.type === 'glare') {
    // Doorway glare: shine the flashlight on her in that doorway for ANG_GLARE_LIGHT seconds in all.
    if (doorLit(K.side)) K.lit += dt;
    if (K.lit >= ANG_GLARE_LIGHT) endAngelAttack(true);
    else if (G.t >= K.until) lose(ANGEL, K.side);
  } else if (K.type === 'halo') {
    // Halo throw: it flies toward the middle of the view; click it before it gets there.
    if (G.t >= K.until) lose(ANGEL);
  } else if (K.type === 'crack') {
    // Timeline crack: shock the cracked camera in time, or the meter drops.
    if (G.t >= K.until) { G.tl = Math.max(0, G.tl - TL_CRACK); sfx.glitch(); endAngelAttack(false); }
  }
}
function startAngelAttack(type) {
  const A = G.ang;
  const side = pick(['L', 'R']);
  const until = G.t + { charge: ANG_CHARGE, swoop: ANG_SWOOP, glare: ANG_GLARE, halo: ANG_HALO, crack: ANG_CRACK }[type];
  A.attack = { type, until, side, lit: 0, maskT: 0, deadline: G.t + ANG_SWOOP, room: pick(CAM_ORDER), from: Math.random() < 0.5 ? 'L' : 'R' };
  const lines = {
    charge: 'Spreads her wings at BOTH doors! Shut them both!',
    swoop: 'Swoops down into your office! Mask on!',
    glare: `Glares in the ${side === 'L' ? 'LEFT' : 'RIGHT'} doorway! Light her up!`,
    halo: 'Throws her halo at you! Click it!',
    crack: `Cracks the timeline on CAM ${ROOMS[A.attack.room].cam}! Shock it!`,
  };
  say('The Angel', lines[type], 'ang');
  sfx.angel();
  dirty = true;
}
function endAngelAttack(fended) {
  const A = G.ang;
  A.attack = null;
  A.timer = angWait(G.tl / 100);
  if (fended) earn();
  dirty = true;
}
function clickHalo() {
  const K = G && G.ang && G.ang.attack;
  if (!K || K.type !== 'halo' || !ready()) return;
  sfx.boop();
  endAngelAttack(true);
}
// How far the halo has flown, 0 (at the edge) to 1 (the middle): render.js places it.
const haloProgress = () => { const K = G.ang.attack; return 1 - (K.until - G.t) / ANG_HALO; };

// ---------- the secret ending ----------
// The meter is full: the new timeline begins. The run is over, the secret ending is counted (saved, it
// changes How to play), and the ending's text shows. The owner chose text over phone calls; the words
// here are Claude's first go, to be rewritten in the owner's words.
const SECRET_ENDING_TEXT = [
  'The meter fills. The Angel stops mid-swing, and for the first time all night, everything goes quiet.',
  'Somewhere, a different 1983 begins. A family opens a small diner. Nobody builds a stage. Nobody orders a single animatronic.',
  'The White Rabbit closes his pocket watch. The Old Man reels in his line. The strings go slack.',
  'There never was a Freddy Fazbear\'s. There never was a night shift.',
  'You wake up somewhere ordinary, with nowhere to be at midnight.',
];
function secretEnding() {
  G.over = true;
  sfx.humOff();
  sfx.chime();
  secretEndings++;
  store.set('secretEndings', secretEndings);
  if (difficulty.id === 'hard') store.set('hardSecret', true);
  run.night = 7;
  run.phase = 'done';
  runsDone++;
  store.set('salvageRuns', runsDone);
  saveRun();
  $('winTitle').textContent = 'A new timeline';
  $('winMsg').textContent = 'You made it.';
  $('winLevels').innerHTML = SECRET_ENDING_TEXT.map(line => `<span>${line}</span>`).join('');
  $('winBest').innerHTML = '<b>THE SECRET ENDING.</b> Thanks for playing.';
  $('btnAgainWin').innerHTML = 'Title <kbd>Enter</kbd>';
  $('btnLevelsWin').innerHTML = 'Title <kbd>C</kbd>';
  show('win');
}

// ---------- the hooks threats2.js calls ----------
// The controlled shock on camera `room`: Toy Foxy, and a timeline crack on Night 6.
function shockThreats3(room) {
  shockToyFoxy(room);
  const K = G.ang && G.ang.attack;
  if (K && K.type === 'crack' && K.room === room) { sfx.zap(); endAngelAttack(true); }
}
// Send character `id` back where it came from (the beartrap, a death coin, SP Lolbit's fresh start).
function sendAway3(id) {
  const S = G[id];
  switch (id) {
    case 'rwq': S.darkUntil = 0; S.timer = rwqWait(S.level); break;
    case 'tfx': S.room = null; S.timer = tfxWait(S.level); break;
    case 'wmc': S.side = null; S.timer = wmcWait(S.level); break;
    case 'vfr': S.room = null; S.timer = vfrWait(S.level); break;
    case 'cmr': S.on = false; S.timer = cmrWait(S.level); break;
    case 'wrb': S.time = wrbCap(S.level); break;
    case 'nmr': S.stage = 0; S.watch = 0; break;
    case 'omc': S.up = false; S.timer = omcWait(S.level); break;
    case 'ang': S.attack = null; S.timer = angWait(G.tl / 100); break;
  }
}
// The power just went out: the ones who need you to act stop (Freddy comes in the dark anyway).
function threats3PowerOut() {
  G.rwq.darkUntil = 0;
  G.wmc.side = null;
  G.cmr.on = false;
  G.omc.up = false;
  if (G.ang.attack) G.ang.attack = null;
}
