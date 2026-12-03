/* =====================================================================
   salvage.js: the RUN through the story, with the salvage locations
   between the nights (2026-12-02/03).

   Inspired by the fan game Five Nights at Frickbear's 3 (the owner's
   pick): "walk around the location and pick up guys". On request, the
   locations come BETWEEN the nights ("between the nights", 2026-12-03;
   at first they all came after Night 5):

     Night 1 -> a location -> Night 2 -> a location -> Night 3
             -> a location -> Night 4 -> Night 5 -> the end (for now)

   At a location you walk room to room with a flashlight and salvage at
   least the difficulty's quota of animatronics (Easy 1, Normal 2, Hard 3:
   the owner's numbers). Everyone you salvage joins every night after.
   Surviving the night after a location pays their salvage prices, and
   the money buys upgrades in the Mendo shop. The three locations come in
   a random order.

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
//   order     the three location ids, shuffled when the run starts
//   at        how many locations are done (0 to 3); the next one is order[at]
//   phase     'night' (play `night` next), 'walk' (at the location), 'shop' (the Mendo shop) or 'done'
//   salvaged  ids of everyone salvaged on this run, in order
//   fresh     the ones from the last location (paid for when you survive the night after it)
//   money     dollars
//   upgrades  ids of the Mendo shop upgrades bought
//   walk      at the location: { room, where: { roomId: characterId } } (who is lying in which room)
// }
// A brand-new run: Night 1 next, a fresh shuffle of the locations.
const newRunState = () => ({ night: 1, order: LOCATIONS.map(l => l.id).sort(() => Math.random() - 0.5), at: 0,
  phase: 'night', salvaged: [], fresh: [], money: 0, upgrades: [], walk: null });
// Does run r visit a location before its next night? Before Nights 2, 3 and 4, while there are
// locations left (Night 1 comes first, and there's none between Night 4 and Night 5).
const locationBefore = r => r.at < LOCATIONS.length && r.night >= 2 && r.night <= 4;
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
    if (loaded.phase === 'done' || loaded.at >= LOCATIONS.length) { loaded.night = NIGHTS.length + 1; loaded.phase = 'done'; }
    else {
      loaded.night = loaded.at + 2;
      // Back then `at` only moved on after the night; now it moves on when you leave the location.
      if (loaded.phase === 'night') loaded.at++;
    }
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
  else if (run.phase === 'shop') openMendo();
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
// Called by win() in game.js. Pays for the last location's salvages and moves the run on: to the next
// location (after the Mendo shop, if there was money to spend), the next night, or the end.
function runNightWon() {
  const n = run.night;
  const earned = run.fresh.reduce((sum, id) => sum + byId[id].price, 0);
  run.money += earned;
  run.fresh = [];
  run.night = n + 1;
  storyNight = Math.max(storyNight, n + 1);   // the story's progress (game.js), which only goes up
  store.set('night', storyNight);
  if (n >= NIGHTS.length) {
    run.phase = 'done';
    runsDone++;
    store.set('salvageRuns', runsDone);
  } else run.phase = earned > 0 ? 'shop' : locationBefore(run) ? 'walk' : 'night';
  saveRun();
  $('winTitle').textContent = `Night ${n} complete`;
  $('winMsg').textContent = `You made it to morning with ${Math.max(0, Math.ceil(G.power))}% power left.`;
  $('winLevels').innerHTML = earned ? `<span>Paid for your salvage: <b>$${earned}</b> · You have <b>$${run.money}</b></span>` : '';
  if (run.phase === 'done') {
    $('winBest').innerHTML = `<b>You survived the whole week</b>, with ${run.salvaged.length} animatronics salvaged and $${run.money} left over. The custom night is open.<br>THE END... for now.`;
    $('btnAgainWin').innerHTML = 'Title <kbd>Enter</kbd>';
  } else {
    $('winBest').innerHTML = `Next: <b>${nextStepName()}</b>.`;
    $('btnAgainWin').innerHTML = `${run.phase === 'shop' ? 'Mendo shop' : run.phase === 'walk' ? runLocation().name : 'Night ' + run.night} <kbd>Enter</kbd>`;
  }
  $('winBest').innerHTML += unlockLine();   // who just unlocked on the custom night (screens.js)
  $('btnLevelsWin').innerHTML = 'Title <kbd>C</kbd>';
  show('win');
}
// What comes next on the run, in words (the win screen, the title's button and the Mendo shop).
function nextStepName() {
  if (!run || run.phase === 'done') return 'Night 1';
  const after = locationBefore(run) ? runLocation().name : `Night ${run.night}`;
  if (run.phase === 'shop') return `the Mendo shop, then ${after}`;
  return run.phase === 'walk' ? runLocation().name : `Night ${run.night}`;
}
// ======================================================================
// Walking around a location
// ======================================================================
// Every location has the same shape of 7 rooms (WALK_MAP in art-salvage.js), with its own room names:
//     [0][1][2]
//     [3][4][5]
//        [6]      6 is the entrance, where you come in and leave
// The arrow keys (or the buttons) take you to the room next door in that direction.

// The flashlight here is a SWITCH (F or the button turns it on and off), not held like at night: with
// a mouse you can't hold the Flashlight button and the Salvage button at the same time (the owner
// reported salvaging "doesn't work"). Holding the right mouse button over the room lights it too.
let walkLight = false;
let salvageHeld = false;    // G or the Salvage button is held
let salvageT = 0;           // how long it's been held on the current animatronic
let walkLooping = false;
const walkLit = () => walkLight || flashMouse;
function toggleWalkLight() {
  if (currentScreen !== 'walk') return;
  walkLight = !walkLight;
  sfx.toggle(walkLight);
  renderWalk();
}

// Arrive at the run's current location (or carry on where you were).
function enterLocation() {
  const loc = runLocation();
  if (!run.walk) {
    // Lay the animatronics not yet salvaged in random rooms (never the entrance).
    const rooms = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
    const where = {};
    loc.members.filter(c => !run.salvaged.includes(c.id)).forEach((c, i) => { where[rooms[i]] = c.id; });
    run.walk = { room: WALK_ENTRANCE, where };
    saveRun();
  }
  walkLight = false;   // every location starts in the dark
  walkMessage(`You're at ${loc.name}. Find and salvage at least ${difficulty.quota} (F turns the flashlight on).`);
  show('walk');
  renderWalk();
}

// Who is lying in the room you're in (an id or undefined).
const walkWho = () => run.walk.where[run.walk.room];

// Move to the room next door in direction dir ('up', 'down', 'left', 'right').
function walkMove(dir) {
  if (currentScreen !== 'walk') return;
  const next = walkNeighbor(run.walk.room, dir);
  if (next < 0) { sfx.deny(); return; }
  run.walk.room = next;
  salvageT = 0;
  saveRun();
  sfx.footstep();
  setTimeout(sfx.footstep, 220);
  if (Math.random() < 0.15) sfx.creak();   // the building settling... probably
  walkMessage('');
  renderWalk();
}

// Hold to salvage: progress builds while the light is on the animatronic and the button is held.
function walkTick(dt) {
  const who = walkWho();
  if (salvageHeld && who && walkLit()) {
    salvageT += dt;
    if (salvageT >= SALVAGE_HOLD) {
      delete run.walk.where[run.walk.room];
      run.salvaged.push(who);
      run.fresh.push(who);
      saveRun();
      salvageT = 0;
      salvageHeld = false;
      sfx.salvaged();
      walkMessage(`Salvaged ${byId[who].name} ($${byId[who].price}). They'll join your nights from now on.`);
    }
  } else salvageT = 0;
}
// A little loop that runs only while something on the walk screen is being held (Salvage, or the right
// mouse button for light), so the screen updates; it stops itself the rest of the time.
function startWalkLoop() {
  if (walkLooping) return;
  walkLooping = true;
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    walkTick(dt);
    renderWalk();
    if (currentScreen === 'walk' && (salvageHeld || flashMouse)) requestAnimationFrame(frame);
    else { walkLooping = false; renderWalk(); }
  };
  requestAnimationFrame(frame);
}
function setSalvageHeld(on) {
  salvageHeld = on;
  if (on) startWalkLoop();
}

// Leave the location (only from the entrance, once the quota is met): on to the night.
function leaveLocation() {
  if (currentScreen !== 'walk') return;
  if (run.walk.room !== WALK_ENTRANCE) { walkMessage('The way out is at the entrance.'); sfx.deny(); renderWalk(); return; }
  const need = Math.min(difficulty.quota, run.fresh.length + Object.keys(run.walk.where).length);
  if (run.fresh.length < need) { walkMessage(`You need to salvage at least ${need} here before you leave.`); sfx.deny(); renderWalk(); return; }
  run.at++;          // this location is done; the next one comes after the next night
  run.walk = null;
  run.phase = 'night';
  saveRun();
  startNight('run');
}

let walkMsgText = '';
function walkMessage(text) { walkMsgText = text; }

// Draw the walk screen: the room, the map and the buttons.
function renderWalk() {
  if (!run || !run.walk) return;
  const loc = runLocation(), room = run.walk.room, who = walkWho(), lit = walkLit();
  $('walkLoc').textContent = loc.name.toUpperCase();
  $('walkRoom').textContent = WALK_NAMES[loc.id][room];
  $('walkQuota').textContent = `Salvaged here: ${run.fresh.length} / ${difficulty.quota}`;
  $('walkMoney').textContent = `$${run.money}`;
  setHtml($('walkArt'), toHtml(walkGrid(loc.id, room, lit ? who : null, !lit && !!who)));
  setHtml($('walkMap'), walkMapHtml(loc.id, room, run.walk.where));
  for (const dir of ['up', 'down', 'left', 'right']) $('go-' + dir).disabled = walkNeighbor(room, dir) < 0;
  const canSalvage = !!who && lit;
  $('btnSalvageHold').disabled = !who;
  $('stSalvage').textContent = !who ? 'NOBODY HERE' : !lit ? 'TOO DARK' : salvageT > 0
    ? bar(Math.round(salvageT / SALVAGE_HOLD * 10), 10) : `${byId[who].name} · $${byId[who].price}`;
  $('btnSalvageHold').classList.toggle('on', canSalvage && salvageHeld);
  $('btnWalkLight').classList.toggle('on', lit);
  $('stWalkLight').textContent = lit ? 'ON' : 'OFF';
  $('btnLeave').disabled = room !== WALK_ENTRANCE;
  $('walkMsg').textContent = walkMsgText;
  // The salvage text (SALVAGE_TEXT in data.js) of whoever the flashlight is on.
  $('walkNote').innerHTML = canSalvage
    ? `<b class="c-${who}">${byId[who].name.toUpperCase()}</b> <span class="dim">· worth $${byId[who].price}</span><br>${SALVAGE_TEXT[who]}`
    : who ? '<span class="dim">Something is lying here in the dark. Turn the flashlight on.</span>'
      : '<span class="dim">Nobody here.</span>';
}

// ======================================================================
// The Mendo shop
// ======================================================================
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
  $('btnMendoNext').innerHTML = `Next: ${locationBefore(run) ? runLocation().name : 'Night ' + run.night} <kbd>Enter</kbd>`;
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
// Leave the shop: on to the next location, or straight to the next night if there isn't one before it.
function leaveMendo() {
  run.phase = locationBefore(run) ? 'walk' : 'night';
  saveRun();
  if (run.phase === 'walk') enterLocation();
  else startNight('run');
}
