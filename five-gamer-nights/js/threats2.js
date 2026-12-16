/* =====================================================================
   threats2.js: the RULES for the second three salvage locations
   (2026-12-14): Fazbear's Fright, Candy's Burgers and Fries and the
   Mega Pizzaplex. Each one's mechanic is the owner's design; the
   numbers are in config.js.

   Same pattern as threats.js: each has its own state in G (G.spr,
   G.cdy...), set up by newThreats2(), and its own update function, run
   by updateThreats2() every moment. A level of 0 switches it off.

   Some of these don't end the night. They JOLT you (a short jumpscare,
   jolt() below) and then switch something off for a while: that's a
   LOCK (lockFor() below). A locked door can't be shut, a locked monitor
   can't be raised, and so on: game.js and tools.js ask locked() first.
   ===================================================================== */

// ---------- locks and jolts ----------
// Is `thing` switched off for now? thing is 'L' / 'R' (a door), 'cam', 'flash', 'fan' or 'mask'.
const locked = thing => !!(G && G.locks && G.t < G.locks[thing]);
// Switch `thing` off for `seconds`, and turn it off right now if it's on.
function lockFor(thing, seconds) {
  G.locks[thing] = Math.max(G.locks[thing], G.t + seconds);
  if (thing === 'L' || thing === 'R') G.doors[thing] = false;
  if (thing === 'cam') G.cam = false;
  if (thing === 'fan') G.fan = false;
  if (thing === 'mask') G.mask = false;
  dirty = true;
}
// A short jumpscare by character `id` that DOESN'T end the night (render.js draws it for JOLT_TIME).
function jolt(id) {
  G.jolt = { id, until: G.t + JOLT_TIME };
  sfx.jolt();
  dirty = true;
}

// ---------- the cameras as a map ----------
// Which cameras are next to which (for Glamrock Chica's pizza and Security's switching). Both halls also
// lead to your office. CAM_DIST is how many rooms each camera is from your office.
const CAM_LINKS = {
  stage: ['dining', 'backstage'], dining: ['stage', 'cove', 'arcade', 'whall', 'ehall', 'backstage', 'kitchen', 'party'],
  cove: ['dining', 'whall'], arcade: ['dining', 'ehall', 'prize'], prize: ['arcade'], whall: ['dining', 'cove'],
  ehall: ['dining', 'arcade'], backstage: ['stage', 'dining'], kitchen: ['dining'], party: ['dining'],
};
const CAM_DIST = { whall: 1, ehall: 1, dining: 2, cove: 2, arcade: 2, stage: 3, prize: 3, backstage: 3, kitchen: 3, party: 3 };

// ---------- setting up a night ----------
// Called at the end of newThreats (threats.js). Nedd Bear is set up there, with the other vent crawlers.
function newThreats2() {
  const L = c => levelOf(c);
  Object.assign(G, {
    locks: { L: 0, R: 0, cam: 0, flash: 0, fan: 0, mask: 0 },   // switched off until these times
    jolt: null,                     // a short jumpscare on the screen: { id, until }
    pizza: null, pizzaCd: 0,        // Glamrock Chica's pizza lure: { room, until }, and its recharge
    // Fazbear's Fright
    spr: { level: L(SPRINGTRAP), step: 0, side: 'whall', timer: SPR_INTERVAL * rand(0.7, 1.3) },
    sfr: { level: L(SHADOW_FREDDY), timer: sfrWait(L(SHADOW_FREDDY)), here: false, dark: 0 },
    pch: { level: L(PHANTOM_CHICA), here: false, cups: [], deadline: 0 },
    jj: { level: L(JJ), timer: jjWait(L(JJ)), here: false, deadline: 0 },
    pfx: { level: L(PHANTOM_FOXY), timer: pfxWait(L(PHANTOM_FOXY)), phase: 'wait', side: 'L', runT: 0, doorT: 0, flashT: 0, stepT: 0 },
    // Candy's Burgers and Fries
    cdy: { level: L(CANDY), timer: cdyWait(L(CANDY)) },
    cnd: { level: L(CINDY), timer: cndWait(L(CINDY)), side: null, step: 0, stepT: 0, deadline: 0 },
    blk: { level: L(BLANK), ink: 0, marks: [], scrubT: 0 },   // his scribbles: see updateBlank
    chs: { level: L(CHESTER), step: 0, timer: CHS_INTERVAL * rand(0.7, 1.3), deadline: 0 },
    pen: { level: L(PENGUIN), use: { L: 0, R: 0, cam: 0, flash: 0, fan: 0, mask: 0 }, warned: {} },
    // The Mega Pizzaplex
    gfd: { level: L(GLAMROCK_FREDDY), timer: gfdWait(L(GLAMROCK_FREDDY)), room: null, until: 0, humT: 0 },
    mty: { level: L(MONTY), timer: mtyWait(L(MONTY)), at: false, deadline: 0, maskT: 0 },
    gch: { level: L(GLAMROCK_CHICA), room: pick(['kitchen', 'prize']), timer: gchStep(L(GLAMROCK_CHICA)) },
    rxy: { level: L(ROXY), room: 'party', prev: null, shuffled: false, prog: 0 },
    snm: { level: L(SUN_MOON), side: 'whall', stage: 0, timer: SNM_INTERVAL * rand(0.7, 1.3), flashT: 0 },
    sec: { level: L(SECURITY), timer: secWait(L(SECURITY)) },
  });
  newThreats3();   // Flipside, the secret friends and the Angel (threats3.js)
}

// ---------- each moment ----------
function updateThreats2(dt) {
  G.pizzaCd = Math.max(0, G.pizzaCd - dt);
  for (const step of [updateSpringtrap, updateShadowFreddy, updatePhantomChica, updateJJ, updatePhantomFoxy,
    updateCandy, updateCindy, updateBlank, updateChester, updatePenguin,
    updateGlamFreddy, updateMonty, updateGlamChica, updateRoxy, updateSunMoon, updateSecurity, updateThreats3]) {
    if (G.over || G.powerOut) return;
    step(dt);
  }
}

// ======================================================================
// Fazbear's Fright
// ======================================================================

// ---------- Springtrap ----------
// The owner: "will go towards office and you need to controlled shock to send him back one stage".
// He walks from backstage (step 0; it was the stage until the new cameras, 2026-12-15), the dining area
// (1), one of the halls (2), then into your office.
const sprRoom = S => ['backstage', 'dining', S.side][S.step];
function updateSpringtrap(dt) {
  const S = G.spr;
  if (!tick(S, dt, () => SPR_INTERVAL * rand(0.7, 1.3))) return;
  if (Math.random() >= moveChance(S.level)) return;
  const from = sprRoom(S);
  if (S.step === 1) S.side = pick(['whall', 'ehall']);   // leaving the dining area: which hall?
  S.step++;
  if (S.step > 2) { lose(SPRINGTRAP); return; }
  sfx.clank(S.step / 3);
  if (onCam(from) || onCam(sprRoom(S))) camStatic(0.4);
  dirty = true;
}

// ---------- Shadow Freddy ----------
// The owner: "darkness will start to cover the screen and you need to shine the light to stop the
// darkness". G.sfr.dark goes from 0 (none) to 1 (the whole screen is dark). Since 2026-12-16 (on
// request: "have shadow freddy not appear in the office, makes the screen darker, and shining the
// flashlight in general makes him go away") you never see him: the whole screen just gets darker
// (#sfrDark, render.js), and shining the flashlight ANYWHERE (office, doorways or cameras) pushes the
// dark back; once it's all gone, so is he. (Until then he slumped on the right of the office, the dark ate
// the office from the edges in, and only the light on him worked.)
const sfrLit = () => G.sfr.here && flashOn();
function updateShadowFreddy(dt) {
  const S = G.sfr;
  if (S.level === 0) return;
  if (!S.here) {
    // SP Shadow Freddy (data.js) doesn't wait: he's there from the start, all night.
    if (!spOn('sfr') && !tick(S, dt, () => sfrWait(S.level))) return;
    S.here = true;
    S.dark = 0.05;
    sfx.whisper();
    dirty = true;
    return;
  }
  if (sfrLit()) {
    S.dark -= SFR_PUSH * dt;
    if (S.dark <= 0 && spOn('sfr')) S.dark = 0;   // SP: the light holds the dark back, but he stays
    else if (S.dark <= 0) { S.here = false; S.dark = 0; S.timer = sfrWait(S.level); sfx.whoosh(); earn(); }
  } else {
    S.dark += sfrDark(S.level) * dt;
    if (S.dark >= 1) { lose(SHADOW_FREDDY); return; }
  }
  dirty = true;
}

// ---------- Phantom Chica ----------
// The owner: "will appear in your office every cam flip and you need to find 1-3 shadow cupcakes (based
// on ai level) and you need to click them or else she will jumpscare you and take 10% power and disable
// the fan for a bit". The owner chose "sometimes, more at higher AI" for how often she's there.
function onCamDown2() {
  const P = G.pch;
  if (!P || P.level === 0 || P.here || G.powerOut) return;
  if (Math.random() >= pchChance(P.level)) return;
  const n = pchCount(P.level);
  const free = CUPCAKE_SPOTS.filter(([r, c]) => !G.tch.cups.some(([tr, tc]) => tr === r && tc === c));
  P.cups = shuffle(free).slice(0, n);   // shuffle, then take n
  P.here = true;
  P.deadline = G.t + pchTime(P.level, n);
  sfx.whisper();
  dirty = true;
}
function updatePhantomChica() {
  const P = G.pch;
  if (!P.here || G.t < P.deadline) return;
  P.here = false;
  P.cups = [];
  jolt('pch');
  G.power -= PCH_POWER;
  lockFor('fan', PCH_FAN_LOCK);
  if (G.power <= 0) powerOutStart();
}

// ---------- JJ ----------
// The owner: "will sometimes hide under your desk and you need to click her or you will lose the ability
// to use doors for a bit". Her eyes peek out from under the desk.
function updateJJ(dt) {
  const J = G.jj;
  if (J.level === 0) return;
  if (!J.here) {
    if (!tick(J, dt, () => jjWait(J.level))) return;
    J.here = true;
    J.deadline = G.t + jjTime(J.level);
    sfx.giggle(0);
    dirty = true;
    return;
  }
  if (G.t < J.deadline) return;
  J.here = false;
  J.timer = jjWait(J.level);
  lockFor('L', JJ_LOCK);
  lockFor('R', JJ_LOCK);
  sfx.giggle(0);
  say('JJ', 'Hee hee! I jammed your doors!', 'jj');
}

// ---------- Phantom Foxy ----------
// The owner: "runs and can be seen rushing in the doorway ... closing the door doesn't stop him as he can
// just run through it, instead shine the door until he goes, getting jumpscared by phantom foxy disables
// cameras and takes 7% power", and he gets you "when the running sound stops". So: he runs (you hear it),
// then rushes in one doorway (still running) for pfxWindow seconds. PFX_FLASH of steady light into that
// doorway sends him off; if the running stops first, he jumps at you.
function updatePhantomFoxy(dt) {
  const P = G.pfx;
  if (P.level === 0) return;
  if (P.phase === 'wait') {
    if (!tick(P, dt, () => pfxWait(P.level))) return;
    P.phase = 'run';
    P.side = pick(['L', 'R']);
    P.runT = PFX_RUN;
    P.stepT = 0;
    dirty = true;
    return;
  }
  // The running sound: a step every 0.28 s, louder once he's in the doorway.
  P.stepT -= dt;
  if (P.stepT <= 0) { sfx.runStep(P.side, P.phase === 'door' ? 1 : 0.5); P.stepT = 0.28; }
  if (P.phase === 'run') {
    P.runT -= dt;
    if (P.runT <= 0) { P.phase = 'door'; P.doorT = pfxWindow(P.level); P.flashT = 0; dirty = true; }
    return;
  }
  // In the doorway: a shut door doesn't matter, only the light does.
  if (doorLit(P.side)) {
    P.flashT += dt;
    if (P.flashT >= PFX_FLASH) { P.phase = 'wait'; P.timer = pfxWait(P.level); sfx.whoosh(); earn(); dirty = true; return; }
  } else P.flashT = 0;
  P.doorT -= dt;
  if (P.doorT > 0) return;
  // The running stopped: he got you.
  P.phase = 'wait';
  P.timer = pfxWait(P.level);
  jolt('pfx');
  G.power -= PFX_POWER;
  lockFor('cam', PFX_CAM_LOCK);
  if (G.power <= 0) powerOutStart();
}

// ======================================================================
// Candy's Burgers and Fries
// ======================================================================

// ---------- Candy ----------
// The owner: "a timer will be in your office and when it reaches 0 your monitor must be down and mask off".
function updateCandy(dt) {
  const C = G.cdy;
  if (!tick(C, dt, () => cdyWait(C.level))) return;
  if (G.cam || G.mask) { lose(CANDY); return; }
  sfx.meow();
  earn();
  dirty = true;
}

// ---------- Cindy ----------
// The owner: "will go to either door in the entrance with a decently loud stepping sound and you need to
// close the door on her". Three loud steps from her side, then she's in that doorway.
function updateCindy(dt) {
  const C = G.cnd;
  if (C.level === 0) return;
  if (!C.side) {
    if (!tick(C, dt, () => cndWait(C.level))) return;
    C.side = pick(['L', 'R']);
    C.step = 1;
    C.stepT = cndStep(C.level);
    sfx.stomp(C.side, 1);
    dirty = true;
    return;
  }
  if (C.step === 4) {
    // In the doorway: shut it in time.
    if (G.doors[C.side]) { sfx.bonk(C.side); earn(); C.side = null; C.step = 0; C.timer = cndWait(C.level); dirty = true; }
    else if (G.t >= C.deadline) lose(CINDY, C.side);
    return;
  }
  C.stepT -= dt;
  if (C.stepT > 0) return;
  C.stepT = cndStep(C.level);
  C.step++;
  if (C.step === 4) { C.deadline = G.t + reactWindow(C.level); sfx.arrive(C.side, 140); }
  else sfx.stomp(C.side, C.step);
  dirty = true;
}

// ---------- Blank ----------
// The owner: "will slowly color on himself and you have to wash him off, if he scribbles on himself too
// much you die". Since the turn-around (2026-12-15, on request "the only one there right now should be
// blank, blank should also have a mini to wash him off") he stands BEHIND you, at the back of the office,
// not on CAM 2. He draws one scribble at a time (G.blk.marks: { r, c, ink }, a row and column on his
// drawing, and how much of it there is, up to BLK_MARK). Turn around and rub each one off with the
// mouse held down (rubBlank, called by input.js). G.blk.ink is all of them added up; 100 = he gets you.
// BLK_SPOTS: every place a 3-wide scribble fits on him (three cells of his drawing in a row, none blank).
const BLK_SPOTS = SPRITES.blk.body.flatMap((line, r) => Array.from(line).map((ch, c) => [r, c])
  .filter(([, c]) => line.slice(c, c + 3).length === 3 && !line.slice(c, c + 3).includes(' ')));
// Is that spot free? Two scribbles on the same row may not overlap.
const blkFree = (r, c) => !G.blk.marks.some(m => m.r === r && Math.abs(m.c - c) < 4);
function updateBlank(dt) {
  const B = G.blk;
  if (B.level === 0) return;
  // He keeps drawing his newest scribble until it's finished, then starts another somewhere else.
  let m = B.marks.find(x => x.drawing);
  if (!m) {
    const spots = BLK_SPOTS.filter(([r, c]) => blkFree(r, c));
    const [r, c] = spots.length ? pick(spots) : pick(BLK_SPOTS);
    m = { r, c, ink: 0, drawing: true, crayon: Math.floor(Math.random() * 4) };
    B.marks.push(m);
  }
  m.ink += blkInk(B.level) * dt;
  if (m.ink >= BLK_MARK) { m.ink = BLK_MARK; m.drawing = false; }
  B.ink = B.marks.reduce((sum, x) => sum + x.ink, 0);
  if (B.ink >= 100 - 1e-9) { lose(BLANK); return; }
  B.scrubT -= dt;
  dirty = true;
}
// The pointer, held down, moved `moved` characters and is now at row r, column c of the back of the
// office. Every scribble it's over loses BLK_RUB for each character moved; a scribble rubbed down to
// nothing is gone (and if it was the one he was drawing, he starts a new one).
function rubBlank(r, c, moved) {
  const B = G.blk;
  if (!ready() || !G.back || B.level === 0 || G.powerOut) return;
  const [r0, c0] = BLK_SPOT;
  let hit = false;
  for (const m of B.marks) {
    // "Over it" is a little generous: the row above or below, or a column either side, still counts.
    if (Math.abs(r - (r0 + m.r)) > 1 || c < c0 + m.c - 1.5 || c > c0 + m.c + 3.5) continue;
    m.ink -= BLK_RUB * Math.min(moved, 3);   // at most 3 per move, so a jump across the screen isn't a scrub
    hit = true;
  }
  if (!hit) return;
  B.marks = B.marks.filter(m => m.ink > 0);
  B.ink = B.marks.reduce((sum, x) => sum + x.ink, 0);
  if (B.scrubT <= 0) { sfx.scrub(); B.scrubT = 0.35; }
  dirty = true;
}

// ---------- Chester ----------
// The owner: "moves quickly to the right door but is stopped by looking at him, when he gets to the door
// close it on him". He walks from the kitchen (the stage until 2026-12-15), the dining area and the east
// hall, then stands in the right doorway.
const CHS_ROUTE = ['kitchen', 'dining', 'ehall', 'R'];
function updateChester(dt) {
  const C = G.chs;
  if (C.level === 0) return;
  if (C.step === 3) {
    if (G.doors.R) { sfx.bonk('R'); earn(); C.step = 0; C.timer = CHS_INTERVAL * rand(0.7, 1.3); dirty = true; }
    else if (G.t >= C.deadline) lose(CHESTER, 'R');
    return;
  }
  if (onCam(CHS_ROUTE[C.step])) return;   // you're watching him: he can't move
  if (!tick(C, dt, () => CHS_INTERVAL * rand(0.7, 1.3))) return;
  if (Math.random() >= moveChance(C.level)) return;
  C.step++;
  if (C.step === 3) { C.deadline = G.t + reactWindow(C.level); sfx.arrive('R', 200); }
  else sfx.banjo(C.step / 3);
  dirty = true;
}

// ---------- the Penguin ----------
// The owner: "jumpscares you if you're using one of your things for too long uninterrupted (each door, cams,
// flashlight, fan, or mask) unless in times where you have to keep it on for a long time ... and disables
// it for a bit but not killing you". Each thing has its own count of seconds in use (G.pen.use); turning
// it off starts that count over. Times you have no choice don't count (penExempt).
// Is someone at door `side` right now (so it has to stay shut)?
function doorBusy(side) {
  const at = W => W.level > 0 && atDoor(W) && doorOf(W) === side;
  return freddyAtDoor(side) || at(G.bon) || at(G.chi) || G.wfr.side === side || G.bal.side === side ||
    (G.ffr.attack && G.ffr.attack.door === side) || (G.end.step === 4 && G.end.side === side) ||
    (G.cnd.step === 4 && G.cnd.side === side) || (side === 'R' && G.chs.step === 3) ||
    (side === 'L' && G.fox.phase === 'run');
}
// Does someone in your office (or your vent, or the window) need the mask right now?
const maskNeeded = () => G.fre.inside || G.wbo.inside || G.gfr.inside || G.mty.at ||
  Object.keys(VENT_CRAWLERS).some(id => G[id].out);
// Is the light doing something useful right now?
const lightNeeded = () => foxyLit() || sfrLit() || snmLit() || (G.pfx.phase === 'door' && doorLit(G.pfx.side));
// Is the monitor doing something you have to keep watching?
const camNeeded = () => onCam(CHS_ROUTE[G.chs.step]) && G.chs.level > 0 ||
  (G.rxy.level > 0 && onCam(rxyRoom(G.rxy))) || (G.camRoom === 'arcade' && G.arc && G.arc.game);
function penExempt(thing) {
  if (thing === 'L' || thing === 'R') return doorBusy(thing);
  if (thing === 'mask') return maskNeeded();
  if (thing === 'flash') return lightNeeded();
  if (thing === 'cam') return camNeeded();
  return false;   // the fan never has to stay on
}
function updatePenguin(dt) {
  const P = G.pen;
  if (P.level === 0) return;
  const inUse = { L: G.doors.L, R: G.doors.R, cam: G.cam, flash: flashOn(), fan: G.fan, mask: G.mask };
  const limit = penLimit(P.level);
  for (const thing of Object.keys(P.use)) {
    if (!inUse[thing]) { P.use[thing] = 0; P.warned[thing] = false; continue; }
    if (penExempt(thing)) continue;   // no choice: the count waits
    P.use[thing] += dt;
    if (!P.warned[thing] && P.use[thing] >= limit * PEN_WARN) { P.warned[thing] = true; sfx.penguin(); }
    if (P.use[thing] >= limit) {
      P.use[thing] = 0;
      P.warned[thing] = false;
      jolt('pen');
      lockFor(thing, PEN_LOCK);
      return;
    }
  }
}

// ======================================================================
// The Mega Pizzaplex
// ======================================================================

// ---------- Glamrock Freddy ----------
// The owner: "he will sometimes try to charge and that will take power from the building which is bad for
// the run, administer controlled shock". While he charges (in a random room), he counts as GFD_UNITS more
// things using power (powerUnits in game.js). Shock his camera to unplug him.
function updateGlamFreddy(dt) {
  const F = G.gfd;
  if (F.level === 0) return;
  if (!F.room) {
    if (!tick(F, dt, () => gfdWait(F.level))) return;
    F.room = pick(CAM_ORDER);
    F.until = G.t + GFD_CHARGE;
    F.humT = 0;
    sfx.charge();
    dirty = true;
    return;
  }
  F.humT -= dt;
  if (F.humT <= 0) { sfx.chargeHum(); F.humT = 3; }
  if (G.t >= F.until) { F.room = null; F.timer = gfdWait(F.level); dirty = true; }   // he's full
}

// ---------- Monty ----------
// The owner: "will go up to the window and you need to put on the mask". The window is on the left wall
// of the office (render.js draws it on nights with Monty).
function updateMonty(dt) {
  const M = G.mty;
  if (M.level === 0) return;
  if (M.at) {
    const result = maskHold(M, MTY_HOLD, reactWindow(M.level), dt);
    if (result === 'gone') { M.at = false; M.timer = mtyWait(M.level); sfx.whoosh(); earn(); dirty = true; }
    else if (result === 'fail') lose(MONTY);
    return;
  }
  if (!tick(M, dt, () => mtyWait(M.level))) return;
  M.at = true;
  M.maskT = 0;
  M.deadline = G.t + reactWindow(M.level) + (G.cam ? 1 : 0);
  sfx.glassTap();
  dirty = true;
}

// ---------- Glamrock Chica ----------
// The owner: "will go towards the office and can't be doored, lure her to an adjacent cam with pizza".
// Each step she goes a room closer to your office (CAM_DIST); from a hall, the next step is your office.
// The Pizza button puts a slice on the camera you're watching: if that camera is NEXT TO hers, she goes
// there for it (even if it's further from you), and stays a while to eat.
function updateGlamChica(dt) {
  const C = G.gch;
  if (!tick(C, dt, () => gchStep(C.level))) return;
  if (Math.random() >= moveChance(C.level)) return;
  if (CAM_DIST[C.room] === 1) { lose(GLAMROCK_CHICA); return; }
  const from = C.room;
  C.room = pick(CAM_LINKS[C.room].filter(r => CAM_DIST[r] === CAM_DIST[from] - 1));
  if (onCam(from) || onCam(C.room)) camStatic(0.3);
  sfx.cluck();
  dirty = true;
}
function placePizza() {
  if (!ready()) return;
  if (!G.cam || G.tab !== 'cams' || G.pizzaCd > 0 || locked('cam')) { sfx.deny(); return; }
  const C = G.gch, room = G.camRoom;
  G.pizzaCd = PIZZA_COOLDOWN;
  G.pizza = { room, until: G.t + 3 };
  sfx.pizza();
  if (C.level > 0 && CAM_LINKS[C.room].includes(room)) {
    if (onCam(C.room)) camStatic(0.3);
    C.room = room;
    C.timer = gchStep(C.level) * 1.5;   // she stops to eat
    earn();
  }
  dirty = true;
}

// ---------- Roxy ----------
// The owner: "moves towards your office when not looking at her slowly, when she progresses she can't go
// backward". Every rxyStep seconds she isn't watched, she makes a move. She starts in the party room and wanders
// (on request, "a meandering path"): a move can be just a shuffle to another spot in the same room
// (RXY_LINGER, at most once per room, so leaving a camera sometimes takes 2 moves), a step sideways to a
// room that's just as far from you (RXY_WANDER, never back the way she came), or a step a room closer.
// "Can't go backward" still holds: she never goes further from your office (CAM_DIST). From a hall, her
// next real move is into your office. G.rxy.prog is how far she is toward her next move (0 to 1),
// `shuffled` says she already shuffled in this room, and `prev` is the room she came from.
const rxyRoom = R => R.room;
function updateRoxy(dt) {
  const R = G.rxy;
  if (R.level === 0 || onCam(rxyRoom(R))) return;   // watched: she waits
  R.prog += dt / rxyStep(R.level);
  if (R.prog < 1) return;
  R.prog = 0;
  dirty = true;
  if (!R.shuffled && Math.random() < RXY_LINGER) { R.shuffled = true; sfx.riff(0.2); return; }   // same room
  const here = R.room, dist = CAM_DIST[here];
  if (dist === 1) { lose(ROXY); return; }
  const sideways = CAM_LINKS[here].filter(r => CAM_DIST[r] === dist && r !== R.prev);
  const closer = CAM_LINKS[here].filter(r => CAM_DIST[r] === dist - 1);
  R.room = pick(sideways.length && Math.random() < RXY_WANDER ? sideways : closer);
  R.prev = here;
  R.shuffled = false;
  sfx.riff(1 - (CAM_DIST[R.room] - 1) / 3);
}

// ---------- Sun & Moon ----------
// The owner: "moon will wander the halls towards your office, shine the camera light to make them go".
// Like Circus Baby: one of the halls, three steps (far, halfway, close), then into your office. Steady
// light on him (the flashlight over the camera picture) for SNM_FLASH sends him back to the daycare.
const snmLit = () => G.snm.stage > 0 && onCam(G.snm.side) && flashOn() && aim.where === 'feed';
function updateSunMoon(dt) {
  const S = G.snm;
  if (S.level === 0) return;
  if (snmLit()) {
    S.flashT += dt;
    if (S.flashT >= SNM_FLASH) { S.stage = 0; S.flashT = 0; S.timer = SNM_INTERVAL * rand(0.7, 1.3); sfx.sunBack(); earn(); dirty = true; }
    return;
  }
  S.flashT = 0;
  if (!tick(S, dt, () => SNM_INTERVAL * rand(0.7, 1.3))) return;
  if (Math.random() >= moveChance(S.level)) return;
  if (S.stage === 0) S.side = pick(['whall', 'ehall']);
  S.stage++;
  if (S.stage > SNM_STAGES) { lose(SUN_MOON, S.side === 'whall' ? 'L' : 'R'); return; }
  sfx.lullaby(S.stage);
  if (onCam(S.side)) camStatic(0.3);
  dirty = true;
}

// ---------- Security ----------
// The owner: "will sometimes switch the camera to an adjacent one". Never deadly, just annoying.
function updateSecurity(dt) {
  const S = G.sec;
  if (!tick(S, dt, () => secWait(S.level))) return;
  if (!G.cam || G.tab !== 'cams') return;
  G.camRoom = pick(CAM_LINKS[G.camRoom]);
  camStatic(0.4);
  sfx.glitch();
  say('Security', 'Camera switched. You\'re welcome!', 'sec');
}

// ======================================================================
// The tools, on these characters
// ======================================================================

// The controlled shock hit camera `room` (tools.js): Springtrap goes back a room, the Rat runs off,
// Glamrock Freddy gets unplugged.
function shockThreats2(room) {
  shockThreats3(room);   // Toy Foxy and the Angel's timeline cracks (threats3.js)
  const S = G.spr;
  if (S.level > 0 && S.step > 0 && sprRoom(S) === room) { S.step--; S.timer = SPR_INTERVAL * rand(0.7, 1.3); sfx.clank(0); earn(); }
  if (G.gfd.room === room) { sendAway('gfd'); earn(); }
}

// A click on the office picture: Phantom Chica's shadow cupcakes, and JJ under the desk. Returns true if
// it hit one of them.
function clickOfficeThreats2(r, c) {
  const P = G.pch;
  const cup = P.here ? P.cups.findIndex(([cr, cc]) => Math.abs(r - cr) <= 1 && c >= cc - 1 && c <= cc + 3) : -1;
  if (cup >= 0) {
    P.cups.splice(cup, 1);
    sfx.pop();
    if (!P.cups.length) { P.here = false; sfx.whoosh(); earn(); }
    dirty = true;
    return true;
  }
  const J = G.jj;
  if (J.here && r >= JJ_SPOT[0] - 1 && r <= JJ_SPOT[0] + 2 && c >= JJ_SPOT[1] - 1 && c <= JJ_SPOT[1] + 10) {
    J.here = false;
    J.timer = jjWait(J.level);
    sfx.boop();
    earn();
    dirty = true;
    return true;
  }
  return false;
}

// Send one of these back where it came from (sendAway in threats.js calls this for their ids).
function sendAway2(id) {
  const S = G[id];
  switch (id) {
    case 'spr': S.step = 0; S.timer = SPR_INTERVAL; break;
    case 'sfr': S.here = false; S.dark = 0; S.timer = sfrWait(S.level); break;
    case 'pch': S.here = false; S.cups = []; break;
    case 'jj': S.here = false; S.timer = jjWait(S.level); break;
    case 'pfx': S.phase = 'wait'; S.timer = pfxWait(S.level); break;
    case 'cdy': S.timer = cdyWait(S.level); break;
    case 'cnd': S.side = null; S.step = 0; S.timer = cndWait(S.level); break;
    case 'blk': S.ink = 0; S.marks = []; break;
    case 'chs': S.step = 0; S.timer = CHS_INTERVAL; break;
    case 'pen': for (const k of Object.keys(S.use)) S.use[k] = 0; break;
    case 'gfd': S.room = null; S.timer = gfdWait(S.level); break;
    case 'mty': S.at = false; S.timer = mtyWait(S.level); break;
    case 'gch': S.room = pick(['kitchen', 'prize']); S.timer = gchStep(S.level); break;
    case 'rxy': Object.assign(S, { room: 'party', prev: null, shuffled: false, prog: 0 }); break;
    case 'snm': S.stage = 0; S.flashT = 0; S.timer = SNM_INTERVAL; break;
    case 'sec': S.timer = secWait(S.level); break;
    default: sendAway3(id);   // Flipside, the secret friends and the Angel (threats3.js)
  }
}

// The power ran out: the ones in your office, the window or a doorway back off (Freddy comes instead).
function threats2PowerOut() {
  for (const id of ['sfr', 'pch', 'jj', 'pfx', 'mty', 'gfd']) sendAway(id);
  threats3PowerOut();   // threats3.js
  G.jolt = null;
}
