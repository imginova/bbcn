/* =====================================================================
   threats.js: the RULES for the first three salvage locations' 18
   animatronics (2026-12-02). The second three are in threats2.js. Each one's mechanic is the owner's design; the numbers
   are in config.js.

   The pattern is the same as the band's in game.js: each has its own
   state in G (G.tfr, G.mng...), set up by newThreats(), and its own
   update function, run by updateThreats() every moment. A level of 0
   switches it off. Three more things each can have:
     sendAway(id)   send it back where it came from (the beartrap and the
                    power-out use this)
     shockThreats   what the controlled shock does on a camera
     clicks         what clicking the office does (cupcakes, Bonnet)
   ===================================================================== */

// ---------- setting up a night ----------
function newThreats() {
  const L = c => levelOf(c);
  const crawler = c => ({ level: L(c), room: 0, timer: 0, out: false, deadline: 0, maskT: 0 });
  Object.assign(G, {
    // New Freddy Fazbear's
    tfr: { level: L(TOY_FREDDY), beaten: false, warned: 0 },
    tbo: crawler(TOY_BONNIE),
    tch: { level: L(TOY_CHICA), timer: 0, cups: [], deadline: 0 },
    cpt: { level: L(CUPCAKE_TOY), timer: 0, talkUntil: 0 },
    bb: crawler(BB),
    mng: { level: L(MANGLE), timer: 0, room: null, path: [], stepT: 0 },
    // Circus Baby's
    bab: { level: L(CIRCUS_BABY), stage: 0, timer: BABY_INTERVAL * rand(0.7, 1.3) },
    ffr: { level: L(FUNTIME_FREDDY), side: pick(['L', 'R']), timer: 0, attack: null, line: null },
    bal: { level: L(BALLORA), timer: 0, side: null, step: 0, stepT: 0, musicT: 0 },
    ffx: { level: L(FUNTIME_FOXY), timer: 0 },
    lol: { level: L(LOLBIT), timer: 0, up: false, typed: '', x: 0, y: 0 },
    bnt: { level: L(BONNET), timer: 0, walking: false, x: 0, dir: 1, row: 12, dodgeT: 0 },
    // Freddy Fazbear's Pizza
    wfr: { level: L(WITHERED_FREDDY), timer: 0, side: null, lingerT: 0 },
    wbo: { level: L(WITHERED_BONNIE), timer: 0, inside: false, deadline: 0, maskT: 0 },
    wch: { level: L(WITHERED_CHICA), timer: 0, stuck: -1 },
    wfx: crawler(WITHERED_FOXY),
    end: { level: L(ENDO), step: 0, side: 'L', timer: 0 },
    gfr: { level: L(GOLDEN_FREDDY), inside: false, deadline: 0, maskT: 0 },
    // Nedd Bear (Fazbear's Fright) crawls the vents too, so he's set up here with the other crawlers.
    ned: crawler(NEDD_BEAR),
    rat: crawler(THE_RAT),         // a vent crawler since 2026-12-15 (VENT_CRAWLERS in config.js)
    sct: { ...crawler(SCRAP_TRAP), level: secretLevel('sct') },   // the secret route (threats3.js); secretLevel in game.js
  });
  // Start everyone's countdowns.
  for (const id of Object.keys(VENT_CRAWLERS)) G[id].timer = crawlWait(id);
  G.tch.timer = tchWait(G.tch.level);
  G.cpt.timer = cptWait(G.cpt.level) * 0.4;   // the first clip comes a bit sooner
  G.mng.timer = mngWait(G.mng.level);
  G.ffr.timer = ffrWait(G.ffr.level);
  G.bal.timer = balWait(G.bal.level);
  G.ffx.timer = ffxWait(G.ffx.level);
  G.lol.timer = lolWait(G.lol.level);
  G.bnt.timer = bntWait(G.bnt.level);
  G.wfr.timer = wfrWait(G.wfr.level);
  G.wbo.timer = rand(...wboWait(G.wbo.level));
  G.wch.timer = wchWait(G.wch.level);
  G.end.timer = endStep(G.end.level);
  newThreats2();   // the second three locations (threats2.js)
}

// ---------- each moment ----------
function updateThreats(dt) {
  for (const step of [updateToyFreddy, updateCrawlers, updateToyChica, updateCupcakeToy, updateMangle,
    updateBaby, updateFunFreddy, updateBallora, updateFunFoxy, updateLolbit, updateBonnet,
    updateWFreddy, updateWBonnie, updateWChica, updateEndo, updateGolden, updateThreats2]) {
    if (G.over || G.powerOut) return;
    step(dt);
  }
}

// A countdown that only runs for characters that are on. Returns true when it hits 0 (and restarts it
// with `next()`). Most characters below act like this.
function tick(S, dt, next) {
  if (S.level === 0) return false;
  S.timer -= dt;
  if (S.timer > 0) return false;
  S.timer = next();
  return true;
}

// The mask, for anyone in your office or your vent: like maskCheck in game.js, with its own hold time.
function maskHold(S, hold, windowLength, dt) {
  if (G.mask) { S.maskT += dt; return S.maskT >= hold ? 'gone' : null; }
  if (S.maskT > 0) { S.maskT = 0; S.deadline = G.t + windowLength; }
  return G.t >= S.deadline ? 'fail' : null;
}

// ======================================================================
// New Freddy Fazbear's
// ======================================================================

// ---------- Toy Freddy ----------
// The owner's rule: beat his high score on at least one arcade game (arcade.js) before the end of the
// night. A jingle reminds you at 3 AM and 5 AM; at 5:59 he gets you if you haven't.
function updateToyFreddy() {
  const T = G.tfr;
  if (T.level === 0 || T.beaten) return;
  const hour = Math.floor(G.t / HOUR_SECONDS);
  if ((hour === 3 || hour === 5) && T.warned < hour) {
    T.warned = hour;
    sfx.jingle();
    say('Toy Freddy', 'Still haven\'t beaten my high score? The arcade\'s open!', 'tfr');
  }
  if (G.t >= HOUR_SECONDS * NIGHT_HOURS - 0.5) lose(TOY_FREDDY);
}
// His high score on game `id` tonight: higher at higher levels.
const tfrScore = id => Math.round(byLevel(G.tfr.level, ...TFR_SCORES[id]));

// ---------- the vent crawlers: Toy Bonnie, BB, Withered Foxy ----------
// Seconds until crawler `id` next has a chance to move.
const crawlWait = id => byLevel(G[id].level, ...VENT_CRAWLERS[id].every) * rand(0.8, 1.2);
function updateCrawlers(dt) {
  for (const id of Object.keys(VENT_CRAWLERS)) {
    const V = G[id];
    if (V.level === 0) continue;
    if (V.out) {
      // In your office vent: the mask, now.
      const result = maskHold(V, VENT_MASK_HOLD, ventWindow(V.level), dt);
      if (result === 'gone') {
        if (id === 'wfx') sfx.growl(); else sfx.whoosh();
        backToStart(id);
        earn();
      } else if (result === 'fail') {
        if (id === 'bb' && Math.random() < BB_STEAL) {
          // BB: "or just take the flashlight for a few hours" (the owner).
          G.flashGoneUntil = G.t + BB_STEAL_TIME;
          sfx.giggle();
          say('BB', 'Hi! Hello! (BB ran off with your flashlight!)', 'bb');
          backToStart(id);
        } else lose(byId[id]);
      }
      if (G.over) return;
      continue;
    }
    // With the heater on they crawl a room BACK every HEATER_PUSH seconds (further from your vent, if they
    // can), whatever their level, and don't come forward at all; back at the start they just stay put. Their
    // own countdown waits until the heater goes off. (Not the Rat: `noHeat`.)
    if (G.heater && !VENT_CRAWLERS[id].noHeat) {
      V.pushT = (V.pushT || 0) + dt;
      if (V.pushT < HEATER_PUSH) continue;
      V.pushT -= HEATER_PUSH;
      const back = ventNeighbours(V.room).filter(n => ventSteps(n, VENT_END) > ventSteps(V.room, VENT_END));
      if (back.length) { V.room = pick(back); sfx.ventMove(0.2); dirty = true; }
      continue;
    }
    V.pushT = 0;
    V.timer -= dt;
    if (V.timer > 0) continue;
    V.timer = crawlWait(id);
    if (Math.random() >= moveChance(V.level)) continue;
    if (V.room === VENT_END) {
      // Out of the vent and into your office. The mask does nothing against Nedd Bear (`noMask`).
      if (VENT_CRAWLERS[id].noMask) { lose(byId[id]); return; }
      V.out = true;
      V.maskT = 0;
      V.deadline = G.t + ventWindow(V.level) + (G.cam ? 1 : 0);
      if (id === 'wfx') sfx.screech(); else sfx.ventIn();
      if (id === 'bb') sfx.giggle(0.3);
    } else {
      V.room = closerVent(V.room);
      sfx.ventMove(1 - ventSteps(V.room, VENT_END) / ventSteps(0, VENT_END));
    }
    dirty = true;
  }
}
function backToStart(id) {
  const V = G[id];
  V.out = false;
  V.room = 0;
  V.maskT = 0;
  V.timer = crawlWait(id);
  dirty = true;
}

// ---------- Toy Chica ----------
// Her toy cupcakes pop up around the office (CUPCAKE_SPOTS in art-salvage.js). Click every one before
// the time runs out, or she comes looking for them.
function updateToyChica(dt) {
  const T = G.tch;
  if (T.level === 0) return;
  if (T.cups.length) {
    if (G.t >= T.deadline) lose(TOY_CHICA);
    return;
  }
  if (!tick(T, dt, () => tchWait(T.level))) return;
  const n = tchCount(T.level);
  T.cups = shuffle(CUPCAKE_SPOTS).slice(0, n);   // shuffle, then take n
  T.deadline = G.t + tchTime(T.level, n);
  sfx.cupcakes();
  dirty = true;
}

// ---------- Cupcake.toy ----------
// The owner: "just have my voice clips play throughout the night". It sits on the desk; while a clip
// plays it gets a speech bubble.
function updateCupcakeToy(dt) {
  const T = G.cpt;
  if (!tick(T, dt, () => cptWait(T.level))) return;
  const clip = sfx.cupcakeTalk();
  T.talkUntil = G.t + (clip ? clip.length : 2.5);
  dirty = true;
}

// ---------- Mangle ----------
// Turns up on one of the cameras at the back of the building, then heads for your office fast:
// MANGLE_PATHS (art-salvage.js) lists the rooms she crosses. Shock the camera she's on to send her off.
const MANGLE_STARTS = ['stage', 'cove', 'prize', 'arcade'];
function updateMangle(dt) {
  const M = G.mng;
  if (M.level === 0) return;
  if (!M.room) {
    if (!tick(M, dt, () => mngWait(M.level))) return;
    M.room = pick(MANGLE_STARTS);
    M.path = ['dining', pick(['whall', 'ehall']), 'office'];
    M.stepT = mngStep(M.level);
    if (onCam(M.room)) { camStatic(0.3); sfx.radio(); }
    dirty = true;
    return;
  }
  M.stepT -= dt;
  if (M.stepT > 0) return;
  M.stepT = mngStep(M.level);
  const from = M.room;
  M.room = M.path.shift();
  if (M.room === 'office') { lose(MANGLE); return; }
  if (onCam(from) || onCam(M.room)) camStatic(0.3);
  sfx.radio();
  dirty = true;
}

// ======================================================================
// Circus Baby's Entertainment and Rentals
// ======================================================================

// ---------- Circus Baby ----------
// The owner: "will go toward the office from the left in 3 stages down the hall and you use the
// controlled shock to send her back one stage". She's on CAM 4 (the west hall), closer each stage.
function updateBaby(dt) {
  const B = G.bab;
  if (!tick(B, dt, () => BABY_INTERVAL * rand(0.7, 1.3))) return;
  if (Math.random() >= moveChance(B.level)) return;
  B.stage++;
  if (B.stage > BABY_STAGES) { lose(CIRCUS_BABY, 'L'); return; }
  sfx.babyBeep(B.stage);
  if (onCam('whall')) camStatic(0.3);
  dirty = true;
}

// ---------- Funtime Freddy ----------
// Moves between the two halls (CAM 4 and 5) and talks; his words show at the top of the screen (on
// request, captions instead of a voice for now). Two of his lines send Bon-Bon to a door:
//   "Bon-Bon, go get 'em!"       the door on Funtime Freddy's side
//   "Let's give 'em a surprise!" the other door
// The rest mean nothing. While Bon-Bon is out, his hand on the camera is empty.
const FFR_FILLER = ['Hey, hey! Ready for the show?', 'Bon-Bon, say hi to our new friend!', 'Who wants a balloon?',
  'Is it showtime yet? Is it? Is it?', 'Hahaha! Ohh, you\'re so funny.', 'Stay tuned, folks!',
  'Bon-Bon thinks you look tired.', 'Lights, camera... nothing yet!'];
function updateFunFreddy(dt) {
  const F = G.ffr;
  if (F.level === 0) return;
  if (F.attack) {
    if (G.t < F.attack.at) return;
    const door = F.attack.door;
    F.attack = null;
    if (G.doors[door]) { sfx.bonk(door); earn(); }
    else { lose(FUNTIME_FREDDY, door); return; }
    dirty = true;
    return;
  }
  if (!tick(F, dt, () => ffrWait(F.level))) return;
  if (Math.random() < 0.3) { F.side = F.side === 'L' ? 'R' : 'L'; sfx.heavyStep(F.side); }   // he crosses over
  const other = F.side === 'L' ? 'R' : 'L';
  if (Math.random() < ffrAttack(F.level)) {
    const same = Math.random() < 0.5;
    say('Funtime Freddy', same ? 'Bon-Bon, go get \'em!' : 'Let\'s give \'em a surprise!', 'ffr');
    F.attack = { door: same ? F.side : other, at: G.t + ffrRun(F.level) };
    sfx.bonbon(F.attack.door);
  } else {
    say('Funtime Freddy', pick(FFR_FILLER), 'ffr');
  }
  sfx.honk(F.side);
  dirty = true;
}

// ---------- Ballora ----------
// The owner: "directional audio with a music box song, the music will get louder as she gets closer".
// She picks a door, then comes BALLORA_STEPS steps closer; her song plays from that side the whole way.
// When she gets there, the door had better be shut. (A few music notes in that doorway show the same
// thing, for anyone playing without sound.)
function updateBallora(dt) {
  const B = G.bal;
  if (B.level === 0) return;
  if (!B.side) {
    if (!tick(B, dt, () => balWait(B.level))) return;
    B.side = pick(['L', 'R']);
    B.step = 1;
    B.stepT = balStep(B.level);
    B.musicT = 0;
    dirty = true;
    return;
  }
  B.musicT -= dt;
  if (B.musicT <= 0) { sfx.ballora(B.step, B.side); B.musicT = BALLORA_MUSIC; }
  B.stepT -= dt;
  if (B.stepT > 0) return;
  B.stepT = balStep(B.level);
  if (B.step < BALLORA_STEPS) { B.step++; dirty = true; return; }
  // She's at the door.
  if (G.doors[B.side]) { sfx.bonk(B.side); earn(); }
  else { lose(BALLORA, B.side); return; }
  B.side = null;
  B.step = 0;
  dirty = true;
}

// ---------- Funtime Foxy ----------
// The owner: "a timer in your office and when it gets to 0 your left door better be closed, there is
// no dashing cue". The SHOWTIME countdown is on your desk.
function updateFunFoxy(dt) {
  const F = G.ffx;
  if (!tick(F, dt, () => ffxWait(F.level))) return;
  sfx.showtime();
  if (G.doors.L) { sfx.bonk('L'); earn(); }
  else lose(FUNTIME_FOXY, 'L');
  dirty = true;
}

// SP Lolbit (data.js), on every new hour (game.js): three random characters who were switched off for
// tonight (level 0, and not removed with a death coin) switch on, at Lolbit's level. Like Frickbears 3's
// SP LolzHax summoning characters.
function spSummon() {
  if (!spOn('lol') || G.hour < 1) return;   // from 1 AM on, never at the start of the night
  const picked = shuffle(SETUP.filter(c => c.id !== 'lol' && G[c.id] && G[c.id].level === 0 && !G.gone.includes(c.id))).slice(0, 3);
  if (!picked.length) return;
  for (const c of picked) {
    G[c.id].level = G.lol.level;
    // A fresh start, as if they'd just been sent home: they were set up as "off" when the night began, so
    // their timers were at 0 and they would all act the very moment they arrive. (Not Toy Freddy: being
    // sent home lets him off for the night. Withered Chica isn't covered by sendAway, so she's done here.)
    if (c.id === 'wch') G.wch.timer = wchWait(G.wch.level);
    else if (c.id !== 'tfr') sendAway(c.id);
  }
  say('Lolbit', `LOL! Look who's here: ${picked.map(c => c.name).join(', ')}!`, 'lol');
  sfx.giggle(0);
  dirty = true;
}

// ---------- Lolbit ----------
// Pops up over the whole view (#lolbit; it used to cover only part of it) and blocks clicks under it
// until you type L, O, L (typeLol, from input.js).
function updateLolbit(dt) {
  const L = G.lol;
  if (L.up) return;
  if (!tick(L, dt, () => lolWait(L.level))) return;
  L.up = true;
  L.typed = '';
  sfx.lolbit();
  dirty = true;
}
function typeLol(letter) {
  const L = G && G.lol;
  if (!L || !L.up || !ready()) return;
  const next = L.typed + letter;
  L.typed = 'lol'.startsWith(next) ? next : (letter === 'l' ? 'l' : '');   // a wrong letter starts the word again
  sfx.blip();
  if (L.typed === 'lol') { L.up = false; L.timer = lolWait(L.level); sfx.whoosh(); earn(); }
  dirty = true;
}

// ---------- Bonnet ----------
// The owner: walks across the whole office; if she gets to the other side, she gets you. Boop her nose
// to send her back, but she dodges the mouse (a little slower than most people can follow).
// x goes from 0 to 1 across the office; `dir` is 1 (left to right) or -1; `row` is the row she's on.
const BNT_ROWS = [11, 13];   // the lowest and highest row she walks on (in front of the desk)
const bonnetCol = B => Math.round((B.dir > 0 ? B.x : 1 - B.x) * (OFFICE_W - 6));
function updateBonnet(dt) {
  const B = G.bnt;
  if (B.level === 0) return;
  if (!B.walking) {
    if (!tick(B, dt, () => bntWait(B.level))) return;
    B.walking = true;
    B.x = 0;
    B.dir = pick([1, -1]);
    B.row = pick(BNT_ROWS);
    B.dodgeT = 0;
    sfx.giggle(B.dir > 0 ? -0.6 : 0.6);
    dirty = true;
    return;
  }
  B.x += dt / bntCross(B.level);
  if (B.x >= 1) { lose(BONNET); return; }
  // Dodging: if the pointer is close, she hops to the other row (not more often than every BNT_DODGE).
  B.dodgeT -= dt;
  const col = bonnetCol(B);
  if (B.dodgeT <= 0 && aim.where === 'office' && !G.cam && !G.back && Math.abs(aim.c - (col + 2)) < 4 && Math.abs(aim.r - B.row) < 2) {
    B.row = B.row === BNT_ROWS[0] ? BNT_ROWS[1] : BNT_ROWS[0];
    B.dodgeT = BNT_DODGE;
  }
  dirty = true;
}

// ======================================================================
// Freddy Fazbear's Pizza
// ======================================================================

// ---------- Withered Freddy ----------
// The owner: walks between the doors ("no audio cue other than a walking sound"); when he tries to get
// in, the door on his side must be shut. You can see him in that doorway (glowing eyes in the dark).
function updateWFreddy(dt) {
  const W = G.wfr;
  if (W.level === 0) return;
  if (W.side) {
    W.lingerT -= dt;
    if (W.lingerT > 0) return;
    if (G.doors[W.side]) { sfx.heavyStep(W.side); earn(); }
    else { lose(WITHERED_FREDDY, W.side); return; }
    W.side = null;
    W.timer = wfrWait(W.level);
    dirty = true;
    return;
  }
  if (!tick(W, dt, () => wfrWait(W.level))) return;
  W.side = pick(['L', 'R']);
  W.lingerT = rand(...WFR_LINGER) + reactWindow(W.level) * 0.5;
  sfx.heavyStep(W.side);
  setTimeout(() => sfx.heavyStep(W.side || 'L'), 450);   // a second step, right behind the first
  dirty = true;
}

// ---------- Withered Bonnie ----------
// The owner: "will appear on a timer that is randomly decided from a range ... having the cameras up
// will not slow or stop it but stops the timer from reaching 0 until the cams are flipped down".
// He's then in your office: mask on until he leaves.
function updateWBonnie(dt) {
  const W = G.wbo;
  if (W.level === 0) return;
  if (W.inside) {
    const result = maskHold(W, WBO_MASK_HOLD, reactWindow(W.level), dt);
    if (result === 'gone') { W.inside = false; W.timer = rand(...wboWait(W.level)); sfx.whoosh(); earn(); dirty = true; }
    else if (result === 'fail') lose(WITHERED_BONNIE);
    return;
  }
  W.timer = Math.max(G.cam ? 0.01 : 0, W.timer - dt);   // with the monitor up it stops just short of 0
  if (W.timer > 0) return;
  W.inside = true;
  W.maskT = 0;
  W.deadline = G.t + reactWindow(W.level);
  sfx.groan();
  dirty = true;
}

// ---------- Withered Chica ----------
// The owner: "will try to crawl through the vents but is too fat causing the fan not to work, so you
// have to click on her vent icon to set her free". She never attacks.
function updateWChica(dt) {
  const W = G.wch;
  if (W.stuck >= 0) return;
  if (!tick(W, dt, () => wchWait(W.level))) return;
  W.stuck = Math.floor(Math.random() * VENT_END);   // any vent room but the office's
  if (G.fan) { G.fan = false; sfx.fanJam(); }
  sfx.stuck();
  dirty = true;
}
function freeWChica() {
  const W = G.wch;
  W.stuck = -1;
  W.timer = wchWait(W.level);
  sfx.whoosh();
  earn();
  dirty = true;
}

// ---------- Endo-01 ----------
// The owner: "will kinda walk to your office going faster if seen, close the door when you see him in
// the window". He walks from backstage (the stage until 2026-12-15), the dining area and a hall, then
// stands in that doorway.
const endoRoom = E => [null, 'backstage', 'dining', E.side === 'L' ? 'whall' : 'ehall'][E.step] || null;
function updateEndo(dt) {
  const E = G.end;
  if (E.level === 0) return;
  if (E.step === 4) {
    // In the doorway: shut the door in time.
    E.timer -= dt;
    if (G.doors[E.side]) { sfx.bonk(E.side); earn(); E.step = 0; E.timer = endStep(E.level); dirty = true; return; }
    if (E.timer <= 0) lose(ENDO, E.side);
    return;
  }
  const room = endoRoom(E);
  E.timer -= dt * (room && onCam(room) ? END_WATCHED : 1);
  if (E.timer > 0) return;
  E.timer = endStep(E.level);
  if (E.step === 0) E.side = pick(['L', 'R']);
  E.step++;
  // His metal feet clank louder each step, and from the hall on they come from his side, so you can
  // tell which door he's heading for. Reaching the doorway is a big CLANG from that side (on request,
  // "make endo easier by making cues more obvious").
  if (E.step === 4) sfx.endoArrive(E.side);
  else sfx.clank(E.step / 4, E.step === 3 ? E.side : null);
  if (onCam(room) || onCam(endoRoom(E))) camStatic(0.3);
  if (E.step === 4) E.timer = reactWindow(E.level);   // now he's at the door
  dirty = true;
}

// ---------- Golden Freddy ----------
// The owner: "can appear on camera flip down, put on mask quickly". onCamDown is called by toggleCam
// (game.js) each time you put the monitor down.
function onCamDown() {
  onCamDown2();   // Phantom Chica (threats2.js)
  const Gf = G.gfr;
  if (!Gf || Gf.level === 0 || Gf.inside || G.powerOut) return;
  if (Math.random() >= gfrChance(Gf.level)) return;
  Gf.inside = true;
  Gf.maskT = 0;
  Gf.deadline = G.t + gfrWindow(Gf.level);
  sfx.whisper();
  dirty = true;
}
function updateGolden(dt) {
  const Gf = G.gfr;
  if (!Gf.inside) return;
  const result = maskHold(Gf, GFR_MASK_HOLD, gfrWindow(Gf.level), dt);
  if (result === 'gone') { Gf.inside = false; sfx.whoosh(); earn(); dirty = true; }
  else if (result === 'fail') lose(GOLDEN_FREDDY);
}

// ======================================================================
// The tools, on these characters
// ======================================================================

// The controlled shock hit camera `room` (tools.js): Mangle there is sent away; Circus Baby on CAM 4
// goes back a step.
function shockThreats(room) {
  const M = G.mng;
  if (M.room === room) { sendAway('mng'); earn(); }
  const B = G.bab;
  if (room === 'whall' && B.stage > 0) { B.stage--; B.timer = BABY_INTERVAL * rand(0.7, 1.3); sfx.babyBeep(0); earn(); }
  shockThreats2(room);   // Springtrap, the Rat, Glamrock Freddy (threats2.js)
}

// A click on the office picture (tools.js): Toy Chica's cupcakes and Bonnet's nose.
function clickOfficeThreats(r, c) {
  if (clickOfficeThreats2(r, c)) return;   // Phantom Chica's shadow cupcakes and JJ (threats2.js)
  const T = G.tch;
  const cup = T.cups.findIndex(([cr, cc]) => Math.abs(r - cr) <= 1 && c >= cc - 1 && c <= cc + 3);
  if (cup >= 0) {
    T.cups.splice(cup, 1);
    sfx.pop();
    if (!T.cups.length) { T.timer = tchWait(T.level); earn(); }
    dirty = true;
    return;
  }
  const B = G.bnt;
  if (B.walking) {
    const col = bonnetCol(B);
    if (Math.abs(r - B.row) <= 1 && c >= col && c <= col + 5) {
      sfx.boop();
      earn();
      dirty = true;
      if (spOn('bnt')) {
        // SP Bonnet (data.js): no rest. She starts straight back across, from the side she was heading to.
        B.x = 0;
        B.dir = -B.dir;
        B.row = pick(BNT_ROWS);
        B.dodgeT = 0;
        sfx.giggle(B.dir > 0 ? -0.6 : 0.6);
        return;
      }
      B.walking = false;
      B.timer = bntWait(B.level);
    }
  }
}

// Send character `id` back where it came from, as if it had been fended off. Used by the beartrap
// (tools.js) and the power-out. Covers the band too.
function sendAway(id) {
  const S = G[id];
  if (!S) return;
  switch (id) {
    case 'fre': freddyHome(); break;
    case 'bon': walkerHome(G.bon, BONNIE, BONNIE_INTERVAL); break;
    case 'chi': walkerHome(G.chi, CHICA, CHICA_INTERVAL); break;
    case 'fox': Object.assign(S, { phase: 'cove', stage: 0, timer: FOXY_INTERVAL }); break;
    case 'pup': Object.assign(S, { wind: 100, out: false, warnT: 0 }); break;
    case 'tfr': S.beaten = true; break;   // caught in the trap: he'll let you off tonight
    case 'tbo': case 'bb': case 'wfx': case 'ned': case 'rat': case 'sct': backToStart(id); break;
    case 'tch': S.cups = []; S.timer = tchWait(S.level); break;
    case 'mng': S.room = null; S.path = []; S.timer = mngWait(S.level); break;
    case 'bab': S.stage = 0; S.timer = BABY_INTERVAL; break;
    case 'ffr': S.attack = null; S.timer = ffrWait(S.level); break;
    case 'bal': S.side = null; S.step = 0; S.timer = balWait(S.level); break;
    case 'ffx': S.timer = ffxWait(S.level); break;
    case 'bnt': S.walking = false; S.timer = bntWait(S.level); break;
    case 'wfr': S.side = null; S.timer = wfrWait(S.level); break;
    case 'wbo': S.inside = false; S.timer = rand(...wboWait(S.level)); break;
    case 'end': S.step = 0; S.timer = endStep(S.level); break;
    case 'gfr': S.inside = false; break;
    default: sendAway2(id);   // the second three locations (threats2.js)
  }
  dirty = true;
}

// The power ran out: everyone in your office or vent backs off (Freddy comes in the dark instead).
function threatsPowerOut() {
  for (const id of ['tbo', 'bb', 'wfx', 'wbo', 'gfr', 'tch', 'bnt', 'lol']) {
    if (id === 'lol') { G.lol.up = false; continue; }
    sendAway(id);
  }
  threats2PowerOut();   // and the second three locations' (threats2.js)
}

// ---------- captions ----------
// A line of text at the top of the screen for a few seconds: Funtime Freddy's words (the owner wants
// captions for him for now), Toy Freddy's reminders, BB's theft. `id` colors the name.
function say(name, text, id) {
  G.caption = { name, text, id, until: G.t + FFR_SUB_SHOW };
  dirty = true;
}
