/* =====================================================================
   salvage.js: the SALVAGE part of the game (2026-12-02), after Night 5.

   Inspired by the fan game Five Nights at Frickbear's 3 (the owner's
   pick): "walk around the location and pick up guys". A salvage run:
     1. walk around a wrecked location, room by room, with a flashlight,
        and salvage at least the difficulty's quota of animatronics
        (Easy 1, Normal 2, Hard 3: the owner's numbers)
     2. survive a night with the band plus EVERYONE you've salvaged so
        far (they join your nights from then on)
     3. get paid their salvage prices, and spend the money on upgrades in
        the Mendo shop
   ...three times, once per location, in a random order. Then the end
   (for now: the owner has a secret ending planned).

   The run is saved in the browser (store key 'salvage'), so you can stop
   and carry on later. Dying on a night just means trying it again; you
   keep what you salvaged.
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
//   order     the three location ids, shuffled when the run starts
//   at        which of them you're on (0, 1, 2; 3 once they're all done)
//   phase     'walk' (at the location), 'night' (the night after it), 'shop' (the Mendo shop) or 'done'
//   salvaged  ids of everyone salvaged on this run, in order
//   fresh     the ones from the location you're on (paid for when you survive its night)
//   money     dollars
//   upgrades  ids of the Mendo shop upgrades bought
//   walk      at the location: { room, where: { roomId: characterId } } (who is lying in which room)
// }
// Older saves don't have it: then there's no run yet. Anything missing is filled in with a default.
let run = loadRun();
function loadRun() {
  const r = store.get('salvage', null);
  if (!r || !Array.isArray(r.order)) return null;
  return { at: 0, phase: 'walk', salvaged: [], fresh: [], money: 0, upgrades: [], walk: null, ...r };
}
const saveRun = () => store.set('salvage', run);
// How many runs you've finished, kept separately so a new run never wipes it.
let runsDone = Number(store.get('salvageRuns', 0)) || 0;

// Is the salvage part open? Once Night 5 is beaten.
const salvageOpen = () => storyNight > NIGHTS.length;
const runLocation = () => run && LOCATIONS.find(l => l.id === run.order[run.at]);

// Has the run got upgrade `id`, and is it a salvage night (the only nights upgrades work on)?
const hasUpgrade = id => mode === 'salvage' && !!run && run.upgrades.includes(id);

// Start a new run: a fresh shuffle of the locations. Only from the title, when there's no run or the
// last one is finished (an unfinished run is never thrown away).
function newRun() {
  run = { order: LOCATIONS.map(l => l.id).sort(() => Math.random() - 0.5), at: 0, phase: 'walk',
    salvaged: [], fresh: [], money: 0, upgrades: [], walk: null };
  saveRun();
}

// The title's salvage button: carry on wherever the run is.
function continueSalvage() {
  if (!salvageOpen()) return;
  if (!run || run.phase === 'done') newRun();
  sfx.init();
  if (run.phase === 'walk') enterLocation();
  else if (run.phase === 'night') startNight('salvage');
  else if (run.phase === 'shop') openMendo();
}

// ---------- tonight's levels on a salvage night ----------
// The band at Night 3's levels, and everyone salvaged so far at SALVAGE_LEVEL, a bit higher after each
// location (SALVAGE_RISE). All of it through the difficulty.
function salvageLevels() {
  const base = NIGHTS[2].levels.slice();
  const lvl = SALVAGE_LEVEL + SALVAGE_RISE * run.at;
  for (const id of run.salvaged) base[SETUP.indexOf(byId[id])] = lvl;
  return base.map(scaleLevel);
}

// ---------- surviving a salvage night ----------
// Called by win() in game.js. Pays for the new salvages and moves the run on.
function salvageNightWon() {
  const earned = run.fresh.reduce((sum, id) => sum + byId[id].price, 0);
  const loc = runLocation();
  run.money += earned;
  run.fresh = [];
  run.at++;
  run.walk = null;
  run.phase = run.at >= LOCATIONS.length ? 'done' : 'shop';
  if (run.phase === 'done') { runsDone++; store.set('salvageRuns', runsDone); }
  saveRun();
  $('winTitle').textContent = `${loc.name}: night survived`;
  $('winMsg').textContent = `You made it to morning with ${Math.max(0, Math.ceil(G.power))}% power left.`;
  $('winLevels').innerHTML = `<span>Paid for your salvage: <b>$${earned}</b> · You have <b>$${run.money}</b></span>`;
  if (run.phase === 'done') {
    $('winBest').innerHTML = `<b>Every location salvaged.</b> ${run.salvaged.length} animatronics, $${run.money} left over.<br>THE END... for now.`;
    $('btnAgainWin').innerHTML = 'Title <kbd>Enter</kbd>';
  } else {
    $('winBest').innerHTML = `Next: <b>${runLocation().name}</b>. First, the Mendo shop.`;
    $('btnAgainWin').innerHTML = 'Mendo shop <kbd>Enter</kbd>';
  }
  $('winBest').innerHTML += unlockLine();   // who just unlocked on the custom night (screens.js)
  $('btnLevelsWin').innerHTML = 'Title <kbd>C</kbd>';
  show('win');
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
  run.phase = 'night';
  saveRun();
  startNight('salvage');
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
  $('btnMendoNext').innerHTML = `Next: ${runLocation().name} <kbd>Enter</kbd>`;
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
function leaveMendo() {
  run.phase = 'walk';
  saveRun();
  enterLocation();
}
