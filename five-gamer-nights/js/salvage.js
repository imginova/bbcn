/* =====================================================================
   salvage.js: the RUN through the story, with the salvage locations
   between the nights (2026-12-02/03).

   Inspired by the fan game Five Nights at Frickbear's 3 (the owner's
   pick): "walk around the location and pick up guys". On request, the
   locations come BETWEEN the nights ("between the nights", 2026-12-03;
   at first they all came after Night 5):

     Night 1 -> a location -> Night 2 -> a location -> Night 3
             -> a location -> Night 4 -> a location -> Night 5 -> the end

   There are six locations (three more on 2026-12-14); each run visits
   RUN_LOCATIONS (4) of them, picked at random, so Night 5 gets one too.

   At a location you walk around in first person with a flashlight and salvage the
   difficulty's quota of animatronics, no more and no less (Easy 1,
   Normal 2, Hard 3: the owner's numbers). Everyone you salvage joins every night after.
   Each one is paid for the moment you salvage it, and the money buys
   upgrades in the Mendo shop.

   The run is saved in the browser (store key 'salvage'), so you can stop
   and carry on later. Dying on a night just means trying it again; you
   keep what you salvaged. The title's Night 1 to 5 buttons are separate:
   plain replays of nights you've beaten, with just the band.
   ===================================================================== */

// ---------- difficulty ----------
// Picked on the title screen, saved as 'difficulty'. See DIFFICULTIES in data.js.
let difficulty = DIFFICULTIES.find(d => d.id === store.get('difficulty', 'normal')) || DIFFICULTIES[1];
function setDifficulty(id) {
  difficulty = DIFFICULTIES.find(d => d.id === id) || difficulty;
  store.set('difficulty', difficulty.id);
  sfx.click();
  renderTitle();
}
// A level after the difficulty: 0 stays 0 (off), anything else is at least 1 and at most 20.
const scaleLevel = level => level ? clampLevel(Math.max(1, Math.round(level * difficulty.mul))) : 0;

// ---------- the run ----------
// run = {
//   night     the next story night to play on this run (1 to 5; 6 once Night 5 is beaten)
//   order     every location id, shuffled when the run starts (the run visits the first RUN_LOCATIONS)
//   at        how many locations are done (0 to 4); the next one is order[at]
//   phase     'night' (play `night` next), 'walk' (at the location) or 'done'
//   salvaged  ids of everyone salvaged on this run, in order
//   fresh     the ones from the last location (they count toward the quota there)
//   owed      salvages not paid for yet: only in saves made before salvaging paid at once
//   money     dollars
//   upgrades  ids of the Mendo shop upgrades bought
//   walk      at the location: { room, where: { roomId: characterId } } (who is lying in which room)
// }
// A brand-new run: Night 1 next, a fresh shuffle of the locations.
const newRunState = () => ({ night: 1, order: shuffle(LOCATIONS.map(l => l.id)), at: 0,
  phase: 'night', salvaged: [], fresh: [], owed: [], money: 0, upgrades: [], walk: null });
// Does run r visit a location before its next night? Before Nights 2, 3, 4 and 5, while it has
// locations left (Night 1 comes first). Until 2026-12-14 there were only three locations, so there was
// none between Night 4 and Night 5.
const locationBefore = r => r.at < RUN_LOCATIONS && r.night >= 2 && r.night <= 5;
const OLD_LOCATION_COUNT = 3;   // how many locations there were before 2026-12-14 (for converting old saves)
// (These two come first because loadRun, just below, uses them straight away.)
let run = loadRun();
function loadRun() {
  const r = store.get('salvage', null);
  if (!r || !Array.isArray(r.order)) {
    // No run saved. A save from before runs that is part-way through the story (Night 2 to 5 next)
    // carries on from that night, with the locations still to come: nothing beaten is lost.
    if (storyNight >= 2 && storyNight <= NIGHTS.length) {
      const fresh = newRunState();
      fresh.night = storyNight;
      fresh.phase = locationBefore(fresh) ? 'walk' : 'night';
      return fresh;
    }
    return null;
  }
  const loaded = { at: 0, phase: 'walk', salvaged: [], fresh: [], money: 0, upgrades: [], walk: null, ...r };
  if (r.night == null) {
    // A run saved before the locations moved between the nights (they all came after Night 5): it
    // keeps everything it salvaged, its money and upgrades, and carries on in the new order. Location
    // k now comes before Night k + 2, so a run at location k goes on from there.
    if (loaded.phase === 'done' || loaded.at >= OLD_LOCATION_COUNT) { loaded.night = NIGHTS.length + 1; loaded.phase = 'done'; }
    else {
      loaded.night = loaded.at + 2;
      // Back then `at` only moved on after the night; now it moves on when you leave the location.
      if (loaded.phase === 'night') loaded.at++;
    }
  }
  // A run saved waiting at the Mendo shop, from when the shop came between nights: the shop is at the
  // locations now, so it goes straight on (its money is kept, to spend with Mendo at the next one).
  if (loaded.phase === 'shop') loaded.phase = locationBefore(loaded) ? 'walk' : 'night';
  // Salvages used to be paid for after the night that followed; now they pay at once (on request,
  // 2026-12-03). A run saved before that hasn't been paid for its last location yet, so it's owed
  // that money, and the next night it wins pays it, as promised back then.
  if (!Array.isArray(r.owed)) loaded.owed = [...loaded.fresh];
  // A run from before the second three locations (2026-12-14) only has the first three in its order:
  // the new ones are added after them, shuffled. Such a run waiting to play Night 5 had no location left
  // before it back then; now there's one, so it goes there first (and keeps everything else).
  const missing = shuffle(LOCATIONS.map(l => l.id).filter(id => !loaded.order.includes(id)));
  if (missing.length) {
    loaded.order = [...loaded.order, ...missing];
    if (loaded.phase === 'night' && loaded.night === 5 && loaded.at === OLD_LOCATION_COUNT) loaded.phase = 'walk';
  }
  return loaded;
}
const saveRun = () => store.set('salvage', run);
// How many runs you've finished, kept separately so a new run never wipes it.
let runsDone = Number(store.get('salvageRuns', 0)) || 0;

const runLocation = () => run && LOCATIONS.find(l => l.id === run.order[run.at]);

// Has the run got upgrade `id`, and is this a night of the run (the only nights upgrades work on)?
const hasUpgrade = id => mode === 'run' && !!run && run.upgrades.includes(id);

// Start a new run. Only when there's no run or the last one is finished (an unfinished run is never
// thrown away).
function newRun() {
  run = newRunState();
  saveRun();
}

// The title's big button (and the 6 AM screen's): carry on wherever the run is.
function continueRun() {
  if (!run || run.phase === 'done') newRun();
  sfx.init();
  if (run.phase === 'walk') enterLocation();
  else startNight('run');
}

// ---------- tonight's levels on a night of the run ----------
// The story night's own levels (and its wake-ups, game.js), plus everyone salvaged so far at
// SALVAGE_LEVEL, a bit higher each night after Night 2 (SALVAGE_RISE). All through the difficulty.
function runLevels() {
  const base = NIGHTS[run.night - 1].levels.slice();
  const lvl = SALVAGE_LEVEL + SALVAGE_RISE * Math.max(0, run.night - 2);
  for (const id of run.salvaged) base[SETUP.indexOf(byId[id])] = lvl;
  return base.map(scaleLevel);
}

// ---------- surviving a night of the run ----------
// Called by win() in game.js. Pays anything an old save is still owed and moves the run on: to the
// next location, the next night, or the end.
function runNightWon() {
  const n = run.night;
  const earned = run.owed.reduce((sum, id) => sum + byId[id].price, 0);
  // Tonight's pay: what's left of your tokens and your power (nightPay in config.js).
  const tokensLeft = Math.floor(G.tokens), powerLeft = Math.max(0, Math.ceil(G.power));
  const pay = nightPay(tokensLeft, powerLeft), paid = pay.tokens + pay.power;
  run.money += earned + paid;
  run.owed = [];
  run.fresh = [];
  run.night = n + 1;
  storyNight = Math.max(storyNight, n + 1);   // the story's progress (game.js), which only goes up
  store.set('night', storyNight);
  if (n >= NIGHTS.length) {
    run.phase = 'done';
    runsDone++;
    store.set('salvageRuns', runsDone);
  } else run.phase = locationBefore(run) ? 'walk' : 'night';   // the Mendo shop is at the location now
  saveRun();
  $('winTitle').textContent = `Night ${n} complete`;
  $('winMsg').textContent = `You made it to morning with ${powerLeft}% power left.`;
  $('winLevels').innerHTML = `<span>Night pay: <b>$${paid}</b> ($${pay.tokens} for ${tokensLeft} tokens left,`
    + ` $${pay.power} for ${powerLeft}% power left)</span>`
    + (earned ? `<span>Paid for your salvage: <b>$${earned}</b></span>` : '')
    + `<span>You have <b>$${run.money}</b> to spend with Mendo</span>`;
  if (run.phase === 'done') {
    $('winBest').innerHTML = `<b>You survived the whole week</b>, with ${run.salvaged.length} animatronics salvaged and $${run.money} left over. The custom night is open.<br>THE END... for now.`;
    $('btnAgainWin').innerHTML = 'Title <kbd>Enter</kbd>';
  } else {
    $('winBest').innerHTML = `Next: <b>${nextStepName()}</b>.` + (run.phase === 'walk' ? ' Mendo\'s shop is there.' : '');
    $('btnAgainWin').innerHTML = `${run.phase === 'walk' ? runLocation().name : 'Night ' + run.night} <kbd>Enter</kbd>`;
  }
  $('winBest').innerHTML += unlockLine();   // who just unlocked on the custom night (screens.js)
  $('btnLevelsWin').innerHTML = 'Title <kbd>C</kbd>';
  show('win');
}
// What comes next on the run, in words (the win screen, the title's button and the Mendo shop).
function nextStepName() {
  if (!run || run.phase === 'done') return 'Night 1';
  return run.phase === 'walk' ? runLocation().name : `Night ${run.night}`;
}
// ======================================================================
// Walking around a location (first person)
// ======================================================================
// On request (2026-12-03, "make the salvage areas first person roamable"), you walk around freely in
// first person: W / S or the up and down arrows walk forward and back, A / D or the left and right
// arrows turn, Q / E step sideways. art-places.js draws the view (walkView3d). The animatronics not yet
// salvaged stand in the middle of their rooms; Mendo stands in a corner of one room (his shop); the exit
// door is at the back of the entrance.

// The flashlight here is a SWITCH (F or the button turns it on and off), not held like at night: with
// a mouse you can't hold the Flashlight button and the Salvage button at the same time (the owner
// reported salvaging "doesn't work"). Holding the right mouse button over the view lights it too.
let walkLight = false;
let salvageHeld = false;    // G or the Salvage button is held
let salvageT = 0;           // how long it's been held on the current animatronic
let walkLooping = false;
const walkLit = () => walkLight || flashMouse;
function toggleWalkLight() {
  if (currentScreen !== 'walk') return;
  walkLight = !walkLight;
  sfx.toggle(walkLight);
}
// Which movement keys or buttons are held: forward, back, turn left, turn right, step left, step right.
const walkHeld = { fwd: false, back: false, left: false, right: false, sideL: false, sideR: false };
const WALK_SPEED = 2.6;     // tiles per second
const TURN_SPEED = 2.4;     // radians per second (a full turn in about 2.6 s)
const REACH = 1.7;          // how close you must be to salvage someone, talk to Mendo or use the exit
let stepT = 0;              // time until the next footstep sound

// Arrive at the run's current location (or carry on where you were).
function enterLocation() {
  const loc = runLocation();
  if (!run.walk || run.walk.x == null) {
    // A fresh visit (or one saved before the walking was first person): the animatronics not yet
    // salvaged stand in random rooms (never the entrance), Mendo in another random room, and you start
    // at the entrance facing in. A visit saved before keeps who is where.
    const where = (run.walk && run.walk.where) || {};
    if (!run.walk) {
      const rooms = shuffle([0, 1, 2, 3, 4, 5]);
      loc.members.filter(c => !run.salvaged.includes(c.id)).forEach((c, i) => { where[rooms[i]] = c.id; });
    }
    const [x, y, floor] = startSpot();
    run.walk = { where, x, y, floor, a: -Math.PI / 2, mendo: Math.floor(Math.random() * 6) };
    saveRun();
  }
  // Rubble is picked once per visit (pickRubble in art-places.js). A visit saved before each location got
  // its own map (2026-12-15) gets its rubble now, and starts at the entrance if where it stood is now a wall.
  const W = run.walk;
  if (!W.rubble) W.rubble = pickRubble(walkLayout());
  if (W.floor == null) W.floor = 0;
  if (isWall(W.x, W.y)) { [W.x, W.y, W.floor] = startSpot(); W.a = -Math.PI / 2; }
  W.onStairs = 'UD'.includes(tileAt(W.x, W.y));   // standing on stairs: step off before they work
  saveRun();
  walkLight = false;   // every location starts in the dark
  walkMessage(`You're at ${loc.name}. Find and salvage ${difficulty.quota}. F turns the flashlight on; Mendo's shop is in the room marked $.`);
  show('walk');
  startWalkLoop();
}

// Everyone you can see on the walk: the animatronics in their rooms, Mendo, the exit door, and each
// room's furniture. Each has a position, a drawing (or one per distance), a color and an id or kind.
function walkPeople() {
  const W = run.walk, locId = runLocation().id, people = [];
  for (const [room, id] of Object.entries(W.where)) {
    const [x, y, floor] = roomSpot(Number(room));
    people.push({ x, y, floor, id, look: lookAtDistance(id), cls: 'c-' + id, eyes: true });
  }
  const [mx, my, mf] = roomSpot(W.mendo, -1.5, -1.5);
  people.push({ x: mx, y: my, floor: mf, kind: 'mendo', look: d => d < 4 ? SPRITES.mendo.body : accentIcon('mendo'), cls: 'c-end', eyes: true });
  const [ex, ey, ef] = exitSpot();
  people.push({ x: ex, y: ey, floor: ef, kind: 'exit', look: EXIT_ART, cls: 'exit' });
  walkLayout().rooms.forEach((_, room) => {
    const prop = WALK_PROPS[locId][room];
    if (prop && prop.length) { const [x, y, floor] = roomSpot(room, 1.6, -1.6); people.push({ x, y, floor, kind: 'prop', look: prop, cls: 'room' }); }
  });
  // The ball pits' balls and the stair signs (art-places.js): only on your floor, and only nearby ones,
  // so a big pit doesn't slow the drawing down.
  walkLayout().floors[W.floor || 0].forEach((row, y) => Array.from(row).forEach((ch, x) => {
    const near = Math.hypot(x + 0.5 - W.x, y + 0.5 - W.y) < 9;
    if (ch === 'o' && near) people.push({ x: x + 0.5, y: y + 0.5, floor: W.floor || 0, kind: 'prop', look: pitArt(x * 7 + y * 3), cls: 'room' });
    // One sign per staircase: on the stairs tile with no stairs to its left.
    if ((ch === 'U' || ch === 'D') && row[x - 1] !== ch) {
      people.push({ x: x + 1.5, y: y + 0.5, floor: W.floor || 0, kind: 'prop', look: ch === 'U' ? STAIRS_UP_ART : STAIRS_DOWN_ART, cls: 'exit' });
    }
  }));
  return people;
}
// Who (or what) is right in front of you, close enough to reach: { kind, id } or null.
function walkTarget() {
  const W = run.walk;
  let best = null;
  for (const p of walkPeople()) {
    if (p.kind === 'prop' || (p.floor || 0) !== (W.floor || 0)) continue;
    const dx = p.x - W.x, dy = p.y - W.y, dist = Math.hypot(dx, dy);
    let ang = Math.atan2(dy, dx) - W.a;
    while (ang < -Math.PI) ang += 2 * Math.PI;
    while (ang > Math.PI) ang -= 2 * Math.PI;
    if (dist < REACH && Math.abs(ang) < 0.45 && (!best || dist < best.dist)) best = { ...p, dist };
  }
  return best;
}
// The animatronic you're facing, if any (an id or undefined).
const walkWho = () => { const t = walkTarget(); return t && t.id; };

// One moment of walking: turning, moving (without going through walls) and footsteps.
function walkStep(dt) {
  const W = run.walk, h = walkHeld;
  W.a += ((h.right ? 1 : 0) - (h.left ? 1 : 0)) * TURN_SPEED * dt;
  const forward = (h.fwd ? 1 : 0) - (h.back ? 1 : 0), sideways = (h.sideR ? 1 : 0) - (h.sideL ? 1 : 0);
  if (!forward && !sideways) return;
  // Wading through a ball pit or crawling through a vent is slower (art-places.js).
  const under = tileAt(W.x, W.y), speed = WALK_SPEED * (under === 'o' ? PIT_SPEED : under === 'v' ? VENT_SPEED : 1);
  const dx = (Math.cos(W.a) * forward - Math.sin(W.a) * sideways) * speed * dt;
  const dy = (Math.sin(W.a) * forward + Math.cos(W.a) * sideways) * speed * dt;
  // Move across and down separately, so you slide along a wall instead of sticking to it. You keep a
  // little gap (0.25 of a tile) from walls.
  const gap = 0.25;
  if (!isWall(W.x + dx + Math.sign(dx) * gap, W.y)) W.x += dx;
  if (!isWall(W.x, W.y + dy + Math.sign(dy) * gap)) W.y += dy;
  // Stairs: stepping onto them takes you up or down a floor, to the same spot. You have to step off
  // them before they work again, so you don't bounce straight back.
  const now = tileAt(W.x, W.y);
  if (now === 'U' || now === 'D') {
    if (!W.onStairs) {
      W.floor += now === 'U' ? 1 : -1;
      W.onStairs = true;
      sfx.stairs();
      walkMessage(`Floor ${W.floor + 1}.`);
    }
  } else W.onStairs = false;
  stepT -= dt;
  if (stepT <= 0) {
    if (now === 'o') sfx.ballPit(); else if (now === 'v') sfx.ventCrawl(); else sfx.footstep();
    stepT = 0.42;
    if (Math.random() < 0.03) sfx.creak();
  }
}

// Has the quota been met here? Then no more can be salvaged at this location (on request, 2026-12-03:
// "prevent from going above quota"); the rest stay where they are.
const quotaMet = () => run.fresh.length >= difficulty.quota;

// Hold to salvage: progress builds while the light is on, you're facing an animatronic close up, and the
// button is held.
function walkTick(dt) {
  walkStep(dt);
  const who = walkWho();
  if (salvageHeld && who && walkLit() && quotaMet()) {
    salvageHeld = false;
    walkMessage(`That's your quota of ${difficulty.quota} for here. Head back to the exit and leave.`);
    sfx.deny();
    return;
  }
  if (salvageHeld && who && walkLit()) {
    salvageT += dt;
    if (salvageT >= SALVAGE_HOLD) {
      const room = Object.keys(run.walk.where).find(r => run.walk.where[r] === who);
      delete run.walk.where[room];
      run.salvaged.push(who);
      run.fresh.push(who);
      run.money += byId[who].price;   // paid on the spot (on request), so Mendo can take it right away
      saveRun();
      salvageT = 0;
      salvageHeld = false;
      sfx.salvaged();
      walkMessage(`Salvaged ${byId[who].name}: +$${byId[who].price}. They'll join your nights from now on.` +
        (quotaMet() ? ' Quota met: head back to the exit and leave.' : ''));
    }
  } else salvageT = 0;
}
// The walk screen's loop: walks, salvages and redraws about 30 times a second. It only runs while the
// walk screen is showing, and stops by itself as soon as it isn't.
function startWalkLoop() {
  if (walkLooping) return;
  walkLooping = true;
  let last = performance.now(), sinceDraw = 1, sinceSave = 0;
  const frame = now => {
    if (currentScreen !== 'walk') { walkLooping = false; saveRun(); return; }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    walkTick(dt);
    sinceSave += dt;
    if (sinceSave > 2) { saveRun(); sinceSave = 0; }   // where you are is saved now and then
    sinceDraw += dt;
    if (sinceDraw > 1 / 30) { renderWalk(); sinceDraw = 0; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
function setSalvageHeld(on) { salvageHeld = on; }
function setWalkHeld(key, on) { if (key in walkHeld) walkHeld[key] = on; }
function stopWalking() { for (const k in walkHeld) walkHeld[k] = false; salvageHeld = false; }

// Talk to Mendo: when you're facing him close up, his shop opens.
function talkToMendo() {
  const t = walkTarget();
  if (currentScreen !== 'walk' || !t || t.kind !== 'mendo') { walkMessage('Walk up to Mendo (the room marked $ on the map) to shop.'); sfx.deny(); return; }
  stopWalking();
  openMendo();
}

// Leave the location (at the exit door, once the quota is met): on to the night.
function leaveLocation() {
  if (currentScreen !== 'walk') return;
  const t = walkTarget();
  if (!t || t.kind !== 'exit') { walkMessage('The way out is the EXIT door at the back of the entrance.'); sfx.deny(); return; }
  const need = Math.min(difficulty.quota, run.fresh.length + Object.keys(run.walk.where).length);
  if (run.fresh.length < need) { walkMessage(`You need to salvage ${need} here before you leave.`); sfx.deny(); return; }
  stopWalking();
  run.at++;          // this location is done; the next one comes after the next night
  run.walk = null;
  run.phase = 'night';
  saveRun();
  startNight('run');
}

let walkMsgText = '';
function walkMessage(text) { walkMsgText = text; }

// Draw the walk screen: the view, the map and the buttons.
function renderWalk() {
  if (!run || !run.walk || run.walk.x == null) return;
  const W = run.walk, loc = runLocation(), lit = walkLit(), target = walkTarget();
  const who = target && target.id, under = tileAt(W.x, W.y);
  $('walkLoc').textContent = loc.name.toUpperCase();
  $('walkRoom').textContent = placeName(loc.id, W.x, W.y);
  $('walkQuota').textContent = `Salvaged here: ${run.fresh.length} / ${difficulty.quota}`;
  $('walkMoney').textContent = `$${run.money}`;
  setHtml($('walkArt'), toHtml(walkView3d({ x: W.x, y: W.y, a: W.a, floor: W.floor || 0, lit,
    vent: under === 'v', pit: under === 'o', people: walkPeople() })));
  setHtml($('walkMap'), walkMapHtml(loc.id, W.mendo));
  const canSalvage = !!who && lit;
  $('btnSalvageHold').disabled = !who || quotaMet();
  $('stSalvage').textContent = quotaMet() ? 'QUOTA MET' : !who ? 'GET CLOSE' : !lit ? 'TOO DARK' : salvageT > 0
    ? bar(Math.round(salvageT / SALVAGE_HOLD * 10), 10) : `${byId[who].name} · $${byId[who].price}`;
  $('btnSalvageHold').classList.toggle('on', canSalvage && salvageHeld);
  $('btnWalkLight').classList.toggle('on', lit);
  $('stWalkLight').textContent = lit ? 'ON' : 'OFF';
  $('btnMendo').disabled = !(target && target.kind === 'mendo');
  $('btnLeave').disabled = !(target && target.kind === 'exit');
  $('walkMsg').textContent = walkMsgText;
  // The salvage text (SALVAGE_TEXT in data.js) of whoever the flashlight is on, or what's in front of you.
  $('walkNote').innerHTML = canSalvage
    ? `<b class="c-${who}">${byId[who].name.toUpperCase()}</b> <span class="dim">· worth $${byId[who].price}</span><br>${SALVAGE_TEXT[who]}`
    : who ? '<span class="dim">Something is standing right in front of you in the dark. Turn the flashlight on.</span>'
    : target && target.kind === 'mendo' ? '<b class="c-end">MENDO</b> <span class="dim">· "Parts! Upgrades! Fair prices, mostly!"</span> Press T or the Mendo button to shop.'
    : target && target.kind === 'exit' ? '<span class="dim">The way out. Press L or the Leave button once you\'ve met the quota.</span>'
    : '<span class="dim">Walk around and look for animatronics. Get close to one to salvage it.</span>';
}

// ======================================================================
// The Mendo shop
// ======================================================================
// Since 2026-12-03 it's inside the locations: Mendo stands in one room of each (on request, "add mendo
// to them as well", as "a shopkeeper in a room"). Talking to him opens this screen; leaving it takes you
// back to where you were standing.
function openMendo() {
  show('mendo');
  renderMendo();
}
function renderMendo() {
  $('mendoMoney').textContent = `$${run.money}`;
  $('mendoList').innerHTML = UPGRADES.map(u => {
    const owned = run.upgrades.includes(u.id), poor = run.money < u.price;
    return `<button type="button" class="shop-item${owned ? ' owned' : ''}" data-up="${u.id}"${owned || poor ? ' disabled' : ''}>
      <b>${u.name}</b><span class="dim">${u.desc}</span><span class="price">${owned ? 'Owned' : '$' + u.price}</span></button>`;
  }).join('');
  $('btnMendoNext').innerHTML = `Back to ${runLocation().name} <kbd>Enter</kbd>`;
}
function buyUpgrade(id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || run.upgrades.includes(id) || run.money < u.price) { sfx.deny(); return; }
  run.money -= u.price;
  run.upgrades.push(id);
  saveRun();
  sfx.buy();
  renderMendo();
}
// Leave the shop: back to the location, where you were standing.
function leaveMendo() {
  show('walk');
  startWalkLoop();
}
