/* =====================================================================
   run.js: DRAFT NIGHT, the roguelite mode (on request, 2026-12-24).

   A run is several nights in a row. Before each night you see 5 cards
   and take as many as you like; whoever you take stays in your lineup
   for the rest of the run. Each character has a rarity (RARITY_OF
   below) that says how many points it's worth (RARITIES in config.js).
   Survive a night with a lineup worth the difficulty's goal and the
   run is won. You have 3 lives: getting caught costs one and you play
   that night again; at 0 the run is over. The difficulty also sets the
   level everyone in your lineup plays at (RUN_DIFFS).

   Survived nights pay Paychecks ($) to spend in the shop between
   nights (RUN_SHOP): lives, rerolls, head starts and upgrades.

   This file is the rules. The draft screen is drawn by renderDraft in
   screens.js, and its clicks and keys are in input.js.

   Saved in the browser (`store`, so with the 'asciiucn:' prefix):
     draftRun      the run in progress (null when there's none)
     draftDiff     the difficulty picked for the next new run
     draftRecords  { runs, wins, bestNight, diffs: { easy: { wins }, ... } }
   These are new keys: nothing the custom night saves is touched. Like
   everything else, they are only ever added to: a saved run whose
   lineup has an id this version doesn't know keeps it.
   ===================================================================== */

// ---------- who is how rare ----------
// Sorted by how hard each one is to handle (and the test bot's results), with more Epics and
// Legendaries than a careful sort would have, as the owner likes. Change them here.
const RARITY_OF = {
  // Common: simple, or they never kill
  fre: 'common', pho: 'common', tbo: 'common', tch: 'common', bb: 'common', jj: 'common',
  pup: 'common', rfr: 'common', fch: 'common', lol: 'common',
  // Uncommon
  bon: 'uncommon', chi: 'uncommon', gol: 'uncommon', wbn: 'uncommon', wfr: 'uncommon', pfr: 'uncommon',
  sbn: 'uncommon', cry: 'uncommon', b8b: 'uncommon', hlp: 'uncommon', rsb: 'uncommon',
  // Rare
  fox: 'rare', en1: 'rare', tfr: 'rare', man: 'rare', spr: 'rare', pfx: 'rare', ppu: 'rare', nfr: 'rare',
  joc: 'rare', fen: 'rare', gfr: 'rare', orv: 'rare', lem: 'rare', fru: 'rare', cad: 'rare',
  bid: 'rare', rfx: 'rare',
  // Epic
  pch: 'epic', sfr: 'epic', nfx: 'epic', job: 'epic', nbb: 'epic', frg: 'epic', mus: 'epic', mol: 'epic',
  cbb: 'epic', bal: 'epic', ffx: 'epic', jac: 'epic',
  nma: 'epic', ned: 'epic', van: 'epic',
  // Legendary: the hardest of all
  bnt: 'legendary', ffr: 'legendary', sun: 'legendary', mim: 'legendary', rlf: 'legendary',
};
// A character's rarity (anyone missing from the list counts as Rare) and points.
const rarityOf = id => RARITIES[RARITY_OF[id]] ? RARITY_OF[id] : 'rare';
const pointsOf = id => RARITIES[rarityOf(id)].points;

// ---------- the run ----------
let draftRun = store.get('draftRun', null);   // the run in progress, or null (see newDraftRun)
let draftDiff = RUN_DIFFS[store.get('draftDiff', 'normal')] ? store.get('draftDiff', 'normal') : 'normal';
let draftRecords = store.get('draftRecords', {});
// `draft` is set while a Draft night is being played (so the rest of the game knows to hand the ending to
// this file): { result } after it ends ('won', 'next', 'retry' or 'over').
let draft = null;
// While a Draft night plays, the custom night's own levels and SP switches are put aside here, so the
// night can use the run's (and the custom night screen gets its own back afterwards).
let setupAside = null;

const saveDraft = () => store.set('draftRun', draftRun);
// Only ids this version knows play (a saved id it doesn't know stays in the saved list).
const lineupChars = () => (draftRun ? draftRun.lineup : []).filter(id => CHAR[id]);
const lineupPoints = () => lineupChars().reduce((sum, id) => sum + pointsOf(id), 0);
const runGoal = () => RUN_DIFFS[draftRun.diff].goal;
const runLevel = () => RUN_DIFFS[draftRun.diff].level;
const hasUpgrade = key => !!draft && !!draftRun && (draftRun.upgrades || []).includes(key);

function newDraftRun() {
  draftRun = {
    diff: draftDiff, night: 1, lives: START_LIVES,
    lineup: [], offer: [], picked: [],
    coins: 0,            // Paychecks ($) for the shop between nights
    upgrades: [],        // shop upgrades bought (they last the whole run)
    head: {},            // head starts for the next night: { pocket: true, freeDeath: true }
    bought: [],          // `once` items bought on this pick screen
    rerolls: 0,          // rerolls on this pick screen (each one costs more)
  };
  draftRecords.runs = (draftRecords.runs || 0) + 1;
  store.set('draftRecords', draftRecords);
  dealOffer();
}
function setDraftDiff(d) {
  if (!RUN_DIFFS[d] || draftRun) return;
  draftDiff = d;
  store.set('draftDiff', d);
}
// Deal OFFER_SIZE cards: each one rolls a rarity (by RARITIES' weights, among rarities that still have
// someone left to offer), then someone of that rarity who isn't in the lineup or already dealt.
function dealOffer() {
  const taken = new Set(draftRun.lineup);
  const offer = [];
  for (let k = 0; k < OFFER_SIZE; k++) {
    const left = r => CHARS.some(c => rarityOf(c.id) === r && !taken.has(c.id));
    const rs = RARITY_ORDER.filter(left);
    if (!rs.length) break;
    let roll = Math.random() * rs.reduce((sum, r) => sum + RARITIES[r].weight, 0);
    const r = rs.find(x => (roll -= RARITIES[x].weight) < 0) || rs[rs.length - 1];
    const c = pick(CHARS.filter(ch => rarityOf(ch.id) === r && !taken.has(ch.id)));
    offer.push(c.id);
    taken.add(c.id);
  }
  // Commons first, Legendaries last.
  draftRun.offer = offer.sort((a, b) => RARITY_ORDER.indexOf(rarityOf(a)) - RARITY_ORDER.indexOf(rarityOf(b)));
  draftRun.picked = [];
  saveDraft();
}
// Take a card, or put it back.
function togglePick(id) {
  if (!draftRun || !draftRun.offer.includes(id)) return;
  const p = draftRun.picked;
  if (p.includes(id)) p.splice(p.indexOf(id), 1); else p.push(id);
  sfx.click();
  saveDraft();
}

// ---------- playing a night ----------
// "Start night": the picks join the lineup for good, and the night starts.
function beginDraftNight() {
  if (!draftRun) return;
  for (const id of draftRun.picked) if (!draftRun.lineup.includes(id)) draftRun.lineup.push(id);
  draftRun.picked = [];
  draftRun.offer = [];
  saveDraft();
  playDraftNight();
}
// Play (or replay) the current night with the lineup.
function playDraftNight() {
  if (!draftRun) return;
  draft = { result: null };
  if (!setupAside) setupAside = { levels, spPicked };
  levels = {};
  for (const c of CHARS) levels[c.id] = draftRun.lineup.includes(c.id) ? runLevel() : 0;
  spPicked = {};
  startNight();
}
// Called by startNight (game.js) once the night is set up: the head starts and upgrades.
function draftNightSetup() {
  const head = draftRun.head || {};
  if (head.pocket) G.coins += POCKET_COINS;
  G.freeDeath = !!head.freeDeath;
  G.powerMul = hasUpgrade('saver') ? SAVER_DRAIN : 1;
  G.heatMul = hasUpgrade('coolFan') ? COOL_HEAT : 1;
  G.coinMul = hasUpgrade('finder') ? FINDER_WAIT : 1;
  G.backup = hasUpgrade('backup');
}
// Give the custom night its own levels and SP switches back.
function restoreSetup() {
  if (!setupAside) return;
  levels = setupAside.levels;
  spPicked = setupAside.spPicked;
  setupAside = null;
}
// 6 AM on a Draft night (win() in game.js hands it here). Returns what the 6 AM screen should say.
function draftNightWon() {
  const pay = G.coins + PAY_BASE + Math.floor(lineupPoints() / PAY_POINTS) + Math.floor(Math.max(0, G.power) / POWER_PER_COIN);
  const night = draftRun.night, points = lineupPoints(), d = draftRun.diff;
  draftRecords.bestNight = Math.max(draftRecords.bestNight || 0, night);
  restoreSetup();
  if (points >= runGoal()) {
    // The run is won.
    draftRecords.wins = (draftRecords.wins || 0) + 1;
    draftRecords.diffs = draftRecords.diffs || {};
    draftRecords.diffs[d] = draftRecords.diffs[d] || {};
    draftRecords.diffs[d].wins = (draftRecords.diffs[d].wins || 0) + 1;
    store.set('draftRecords', draftRecords);
    draft.result = 'won';
    const done = { night, points, goal: runGoal(), diff: d, lineup: [...draftRun.lineup], pay: 0 };
    draftRun = null;
    saveDraft();
    return done;
  }
  store.set('draftRecords', draftRecords);
  draftRun.coins += pay;
  draftRun.night++;
  draftRun.head = {};
  draftRun.bought = [];
  draftRun.rerolls = 0;
  dealOffer();
  draft.result = 'next';
  return { night, points, goal: runGoal(), diff: d, lineup: [...draftRun.lineup], pay };
}
// Caught on a Draft night (lose() and passOut() in game.js call this after the jumpscare). Returns the
// lives left (0 = the run is over).
function draftNightLost() {
  restoreSetup();
  draftRun.lives--;
  if (draftRun.lives > 0) { draft.result = 'retry'; saveDraft(); return draftRun.lives; }
  draft.result = 'over';
  draftRecords.bestNight = Math.max(draftRecords.bestNight || 0, draftRun.night);
  store.set('draftRecords', draftRecords);
  draftRun = null;
  saveDraft();
  return 0;
}
// Quitting a Draft night from the pause menu: no life lost, the night starts over next time.
function quitDraftNight() {
  restoreSetup();
  draft = null;
  showDraft();   // (showDraft in screens.js stops the night first)
}
// The two buttons (and Enter / C) on the 6 AM and caught screens, on a Draft night: play the night again
// after being caught, otherwise back to the draft screen (or the title).
function draftAgain() {
  const r = draft && draft.result;
  draft = null;
  if (r === 'retry') playDraftNight();
  else showDraft();
}
function draftLeave() {
  draft = null;
  leaveNight();
  show('title');
}
// Give up on the run (asked twice: the first press only arms it).
let abandonArmed = false;
function abandonDraftRun() {
  if (!draftRun) return;
  if (!abandonArmed) { abandonArmed = true; return; }
  abandonArmed = false;
  draftRecords.bestNight = Math.max(draftRecords.bestNight || 0, draftRun.night - 1);
  store.set('draftRecords', draftRecords);
  draftRun = null;
  saveDraft();
}

// ---------- the shop between nights ----------
// An item's price right now ('reroll' gets dearer each time on the same pick screen).
const runPrice = key => RUN_SHOP[key].price + (key === 'reroll' ? draftRun.rerolls * RUN_SHOP.reroll.step : 0);
// Why an item can't be bought now ('' if it can).
function cantBuy(key) {
  const it = RUN_SHOP[key];
  if (it.upgrade && draftRun.upgrades.includes(key)) return 'owned';
  if (it.once && (draftRun.bought.includes(key) || draftRun.head[key])) return 'bought';
  if (key === 'life' && draftRun.lives >= MAX_LIVES) return 'full';
  if (draftRun.coins < runPrice(key)) return 'too dear';
  return '';
}
function buyRun(key) {
  if (!draftRun || !RUN_SHOP[key] || cantBuy(key)) { sfx.deny(); return; }
  draftRun.coins -= runPrice(key);
  if (key === 'life') draftRun.lives++;
  if (key === 'reroll') { draftRun.rerolls++; dealOffer(); }
  if (key === 'pocket' || key === 'freeDeath') draftRun.head[key] = true;
  if (RUN_SHOP[key].once) draftRun.bought.push(key);
  if (RUN_SHOP[key].upgrade) draftRun.upgrades.push(key);
  sfx.buy();
  saveDraft();
}
