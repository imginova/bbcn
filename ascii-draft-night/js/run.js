/* =====================================================================
   run.js: the RUN. Draft Night is a "roguelite": you play a run made of
   several nights in a row, and the run carries over from night to night.

   How a run works:
     1. The pick screen shows OFFER_SIZE (5) characters. Take as many as
        you like (or none); they join your LINEUP for the rest of the run.
     2. You play a night against everyone in your lineup.
     3. Survive it, and if your lineup is worth the run's goal or more
        (100, 150, 250 or 400 points, by the difficulty in DIFFICULTIES),
        you've won the run. If not, it's back to the pick screen for the
        next night.
     4. Get caught, and you lose a life and replay the same night. At 0
        lives the run is over.

   The run is saved in the browser after every step, so closing the page
   never loses it. (Closing it in the middle of a night just means that
   night starts again from 12 AM next time.)
   ===================================================================== */

// ---------- saved in the browser ----------
// The run in progress, or null when there isn't one:
//   night   which night you're on (1, 2, 3...)
//   lives   lives left
//   lineup  the ids of everyone in your lineup, like ['fre', 'chi']
//   offer   the ids of the characters on the pick screen (empty once you've started the night)
//   picked  the ids you've taken from the offer so far (they join the lineup when the night starts)
//   diff    the run's difficulty, like 'hard' (runs saved before difficulties existed don't have one)
let run = store.get('run', null);

// The difficulty the NEXT new run will use, picked on the title screen. A run in progress keeps its own.
let difficulty = store.get('difficulty', DEFAULT_DIFF);
if (!DIFFICULTIES[difficulty]) difficulty = DEFAULT_DIFF;   // only in memory: the saved value is left alone

// A run's difficulty, and how many points it needs to win. A run without one (or with one this
// version doesn't know) counts as Normal, the goal every run had before difficulties.
const diffOf = r => r && DIFFICULTIES[r.diff] ? r.diff : DEFAULT_DIFF;
const goalOf = r => DIFFICULTIES[diffOf(r)].goal;

// Your records over every run. RULE: saved things are only ever added to, never thrown away.
//   runs       runs started
//   wins       runs won (every difficulty)
//   bestNight  the most nights survived in one run
//   bestPoints the most points a lineup was worth on a night you survived
//   fastestWin the fewest nights a won run took (0 until you win one; every difficulty)
//   diffs      wins and fastestWin for each difficulty, like { hard: { wins: 1, fastestWin: 6 } }
const records = Object.assign({ runs: 0, wins: 0, bestNight: 0, bestPoints: 0, fastestWin: 0 }, store.get('records', {}) || {});
// Records saved before difficulties existed have no `diffs`. Every run back then was Normal, so the
// wins so far become Normal's. (Nothing is removed: wins and fastestWin stay as they were.)
if (!records.diffs) records.diffs = records.wins ? { normal: { wins: records.wins, fastestWin: records.fastestWin } } : {};
// The records of one difficulty (made empty the first time it's needed).
const diffRecord = d => records.diffs[d] || (records.diffs[d] = { wins: 0, fastestWin: 0 });

// The completion emblems (on request, 2026-11-25): for each character id, the difficulties you've WON a
// run on with that character in your lineup, like { fre: ['easy', 'hard'] }. RULE: only ever added to;
// an id or a difficulty this version doesn't know stays saved. (Runs won before emblems existed can't
// give any: the old records never saved which lineup won.)
const emblems = store.get('emblems', {}) || {};
const hasEmblem = (id, d) => (emblems[id] || []).includes(d);
// How many emblems you have, out of how many there are (every character, every difficulty).
const emblemCount = () => ROSTER.reduce((n, c) => n + DIFF_ORDER.filter(d => hasEmblem(c.id, d)).length, 0);
const EMBLEM_TOTAL = ROSTER.length * DIFF_ORDER.length;
// Give everyone in a winning lineup that difficulty's emblem. Returns the new ones, as [{ id, diff }],
// so the 6 AM screen can show them.
function earnEmblems(ids, d) {
  const fresh = [];
  for (const id of ids) {
    if (hasEmblem(id, d)) continue;
    emblems[id] = [...(emblems[id] || []), d];
    fresh.push({ id, diff: d });
  }
  store.set('emblems', emblems);
  return fresh;
}

const saveRun = () => store.set('run', run);
const saveRecords = () => store.set('records', records);

// Pick the difficulty for the next new run (the title screen's buttons and the D key).
function setDifficulty(d) {
  if (!DIFFICULTIES[d]) return;
  difficulty = d;
  store.set('difficulty', d);
  sfx.pickCard(true);
  renderTitle();
}

// The night length (an index into NIGHT_LENGTHS in config.js), picked with the slider on the title screen.
// It's used by every night, in a run or a custom night. A saved value this version doesn't know is left
// saved but not used.
let nightLength = store.get('nightLength', DEFAULT_LENGTH);
if (!NIGHT_LENGTHS[nightLength]) nightLength = DEFAULT_LENGTH;
function setNightLength(i) {
  if (!NIGHT_LENGTHS[i] || i === nightLength) return;
  nightLength = i;
  store.set('nightLength', i);
  sfx.pickCard(true);
  renderTitle();
}

// ---------- the custom night (on request, 2026-11-27) ----------
// A single practice night against anyone you like: no run, no lives, no emblems. `custom` is the custom
// night being played ({ ids }), or null when it's a run's night (or nothing). `customPick` is who's
// switched on in the custom night menu, saved so it's there next time (ids this version doesn't know stay
// saved). records.customBest (below) is the most points you've survived in one.
let custom = null;
let customPick = store.get('customPick', []) || [];
// SP characters (on request, 2026-12-13): which of the picks play their SP version (SP_VERSIONS in
// data.js), saved in store key `customSP` (a key of its own, so saves from before SP load as they were).
let customSP = store.get('customSP', []) || [];
// The picks that are switched on, and the ones of those in SP (ids this version doesn't know left out).
const customOn = () => customPick.filter(byId);
const customSPOn = () => customSP.filter(id => hasSP(id) && customPick.includes(id));
// A click on a character steps it along: off → on → SP (if it has an SP version) → off.
function toggleCustom(id) {
  const on = customPick.includes(id), sp = customSP.includes(id);
  if (!on) customPick = [...customPick, id];
  else if (hasSP(id) && !sp) customSP = [...customSP, id];
  else { customPick = customPick.filter(x => x !== id); customSP = customSP.filter(x => x !== id); }
  store.set('customPick', customPick);
  store.set('customSP', customSP);
  sfx.pickCard(customPick.includes(id));
  renderCustom();
}
// Switch everyone on (all = true) or off, none of them in SP. Ids this version doesn't know are kept.
function customAll(all) {
  const known = ROSTER.map(c => c.id);
  customPick = [...customPick.filter(id => !known.includes(id)), ...(all ? known : [])];
  customSP = customSP.filter(id => !known.includes(id));
  store.set('customPick', customPick);
  store.set('customSP', customSP);
  sfx.pickCard(all);
  renderCustom();
}
// `extra` is who Lolbit's SP version has switched on so far tonight (newGame empties it).
function startCustom() {
  const ch = matchingChallenge();
  custom = { ids: customOn(), sp: customSPOn(), extra: [], challenge: ch ? ch.id : null };
  startNight();
}
// Does character `id` play its SP version tonight? (Only ever on a custom night.)
const isSP = id => !!custom && custom.sp.includes(id);
// A custom night's points: SP characters count SP_POINTS times theirs.
const customPoints = (ids, sp) => charsOf(ids).reduce((total, c) => total + pointsOf(c) * (sp.includes(c.id) ? SP_POINTS : 1), 0);
// The custom night reached 6 AM (nightSurvived passes it here): keep the best, and tick a challenge.
function customSurvived() {
  const points = customPoints(custom.ids, custom.sp);
  const best = points > (records.customBest || 0);
  if (best) { records.customBest = points; saveRecords(); }
  const ch = custom.challenge && CHALLENGES.find(x => x.id === custom.challenge);
  const firstClear = !!ch && !beaten.includes(ch.id);
  if (firstClear) { beaten.push(ch.id); store.set('challenges', beaten); }
  return { result: 'custom', points, best, challenge: ch || null, firstClear };
}

// ---------- the custom night challenges (on request, 2026-11-29) ----------
// CHALLENGES (data.js) are set lineups with a set night length. Clicking one in the custom night menu
// switches on exactly its characters; while the picks match a challenge exactly, the night is that
// challenge (at its own length), and surviving it ticks it. `beaten` holds the ids of the ones you've
// beaten. RULE: only ever added to (an id this version doesn't know stays saved).
const beaten = store.get('challenges', []) || [];
// The challenge whose lineup is exactly who's switched on, or undefined. (Ids this version doesn't know are
// left out of the comparison, so an old unknown pick doesn't stop a match.)
// The SP characters have to match too (a challenge's `sp`, or none).
const sameIds = (a, b) => a.length === b.length && a.every(id => b.includes(id));
function matchingChallenge() {
  const on = customOn(), sp = customSPOn();
  return CHALLENGES.find(ch => sameIds(ch.ids, on) && sameIds(ch.sp || [], sp));
}
// Click a challenge: switch on its lineup, with its SP characters (the unknown ids in your picks are kept).
function pickChallenge(id) {
  const ch = CHALLENGES.find(x => x.id === id);
  if (!ch) return;
  const known = ROSTER.map(c => c.id);
  customPick = [...customPick.filter(x => !known.includes(x)), ...ch.ids];
  customSP = [...customSP.filter(x => !known.includes(x)), ...(ch.sp || [])];
  store.set('customPick', customPick);
  store.set('customSP', customSP);
  sfx.pickCard(true);
  renderCustom();
}
// Tonight's night length (an index into NIGHT_LENGTHS): a challenge's own, or the slider's.
function tonightLength() {
  const ch = custom && custom.challenge && CHALLENGES.find(x => x.id === custom.challenge);
  return ch ? ch.length : nightLength;
}

// ---------- the between-night shop (on request, 2026-11-29) ----------
// A run keeps a wallet of Paychecks ($, saved as run.coins), filled each night you survive (see nightSurvived) and spent in
// the SHOP on the pick screen (RUN_SHOP in config.js). Runs saved before the shop have none of these
// fields, so each one is read with a fallback:
//   coins     the wallet
//   upgrades  the upgrades bought this run, like ['saver']
//   head      the head starts for the next night, like { pocket: true } (kept until that night is survived)
//   bought    the `once` items bought on this pick screen
//   rerolls   how many times the cards were rerolled on this pick screen
const wallet = () => (run && run.coins) || 0;
const hasUpgrade = key => !!run && !custom && (run.upgrades || []).includes(key);
const headStart = key => !!run && !custom && !!(run.head || {})[key];
// What an item costs right now, in Paychecks ($). A reroll costs REROLL_STEP more each time on the same pick
// screen, and with Free reroll the first one on each pick screen costs nothing. Bargain hunter takes
// BARGAIN_PRICE off everything else (rounded up, so nothing becomes free).
function runPrice(key) {
  if (key === 'reroll' && hasUpgrade('freeroll') && !(run.rerolls || 0)) return 0;
  let price = RUN_SHOP[key].price;
  if (key === 'reroll') price += REROLL_STEP * ((run.rerolls || 0) - (hasUpgrade('freeroll') ? 1 : 0));
  if (key !== 'bargain' && hasUpgrade('bargain')) price = Math.ceil(price * BARGAIN_PRICE);
  return price;
}
// Why an item can't be bought right now ('' if it can): already bought, lives full, or not enough money.
function cantBuy(key) {
  const item = RUN_SHOP[key];
  if (item.upgrade && (run.upgrades || []).includes(key)) return 'Owned';
  if (item.once && (run.bought || []).includes(key)) return 'Bought';
  if (key === 'life' && run.lives >= MAX_LIVES) return 'Lives full';
  if (key === 'reroll' && !run.offer.length) return 'No cards';
  if (wallet() < runPrice(key)) return 'Not enough';
  return '';
}
function buyRun(key) {
  if (!run || !RUN_SHOP[key] || cantBuy(key)) { sfx.deny(); return; }
  run.coins = wallet() - runPrice(key);
  const item = RUN_SHOP[key];
  if (item.once) run.bought = [...(run.bought || []), key];
  if (item.upgrade) run.upgrades = [...(run.upgrades || []), key];
  if (key === 'life') run.lives++;
  if (key === 'pocket' || key === 'freedc') run.head = { ...(run.head || {}), [key]: true };
  if (key === 'reroll') {
    run.rerolls = (run.rerolls || 0) + 1;
    run.picked = [];                          // the cards you'd taken go back with the rest
    run.offer = makeOffer(run.lineup);
  }
  // Sixth card: one more card right away, from the characters not in the lineup or already on offer.
  if (key === 'sixth' && run.offer.length) {
    run.offer = sortOffer([...run.offer, ...makeOffer([...run.lineup, ...run.offer], 1)]);
  }
  sfx.buy();
  saveRun();
  renderPick();
}

// The characters in a list of ids. An id this version of the game doesn't know (from a newer or
// older version) is skipped here, but it stays in the saved run, so nothing is lost.
const charsOf = ids => ids.map(byId).filter(Boolean);
// How many points a list of ids is worth.
const pointsOfIds = ids => charsOf(ids).reduce((total, c) => total + pointsOf(c), 0);

// Everyone who'll be on tonight: a custom night's picks, or the run's lineup plus the cards picked on this
// pick screen. nightLineup is the same without the cards still being picked (the office's paint, the pause list).
// (On a custom night with Lolbit's SP version, the ones he has brought along tonight count too.)
const tonightIds = () => custom ? [...custom.ids, ...(custom.extra || [])] : run ? [...run.lineup, ...run.picked] : [];
const nightLineup = () => custom ? custom.ids : run ? run.lineup : [];
// Is character c on tonight? (game.js asks this for every character.)
const isOn = c => tonightIds().includes(c.id);

// ---------- the pick screen's cards ----------
// Deal up to OFFER_SIZE cards from the characters you don't have yet. Each card first rolls a rarity
// (common most often, legendary least, by each rarity's `weight` in data.js), then picks a random
// character of that rarity. Only rarities with someone left to offer can be rolled. When fewer than
// OFFER_SIZE characters are left, you get them all. (One more with the between-night shop's Sixth card;
// `size` can also be given, for that one extra card.)
function makeOffer(owned, size = OFFER_SIZE + (hasUpgrade('sixth') ? 1 : 0)) {
  let left = ROSTER.filter(c => !owned.includes(c.id));
  const offer = [];
  while (offer.length < size && left.length) {
    const rarities = RARITY_ORDER.filter(r => left.some(c => c.rarity === r));
    const total = rarities.reduce((sum, r) => sum + RARITIES[r].weight, 0);
    // Roll a number from 0 up to the total weight and see which rarity's slice it lands in.
    let roll = Math.random() * total, rarity = rarities[rarities.length - 1];
    for (const r of rarities) {
      if (roll < RARITIES[r].weight) { rarity = r; break; }
      roll -= RARITIES[r].weight;
    }
    const c = pick(left.filter(x => x.rarity === rarity));
    offer.push(c.id);
    left = left.filter(x => x !== c);
  }
  return sortOffer(offer);
}
// Show the cards from most common to rarest.
const sortOffer = offer => offer.sort((a, b) => RARITY_ORDER.indexOf(byId(a).rarity) - RARITY_ORDER.indexOf(byId(b).rarity));

// ---------- the steps of a run ----------
// Start a brand new run (throwing away the one in progress, if any).
function newRun() {
  custom = null;
  // (OFFER_SIZE given on purpose: `run` is still the old run here, and its upgrades mustn't count.)
  run = { night: 1, lives: LIVES, lineup: [], offer: makeOffer([], OFFER_SIZE), picked: [], diff: difficulty,
    coins: 0, upgrades: [], head: {}, bought: [], rerolls: 0 };   // the between-night shop's (see above)
  records.runs++;
  saveRecords();
  saveRun();
  showPick();
}

// Take a card from the offer, or put it back.
function togglePick(id) {
  if (!run || !run.offer.includes(id)) return;
  const taking = !run.picked.includes(id);
  run.picked = taking ? [...run.picked, id] : run.picked.filter(x => x !== id);
  sfx.pickCard(taking);
  saveRun();
  renderPick();
}

// "Start night": the picked cards join the lineup for good, and the night begins.
function beginNight() {
  custom = null;
  if (!run) return;
  run.lineup = [...run.lineup, ...run.picked];
  run.picked = [];
  run.offer = [];
  saveRun();
  startNight();
}

// You made it to 6 AM (called by win() in game.js, with the Fazcoins and power you had left). Returns what
// happened, for the win screen: 'won' (the whole run), or 'next' (on to the next pick screen).
function nightSurvived(coinsLeft = 0, powerLeft = 0) {
  if (custom) return customSurvived();   // a custom night isn't part of a run
  const points = pointsOfIds(run.lineup);
  records.bestNight = Math.max(records.bestNight, run.night);
  records.bestPoints = Math.max(records.bestPoints, points);
  if (points >= goalOf(run)) {
    const fastest = old => old ? Math.min(old, run.night) : run.night;
    records.wins++;
    records.fastestWin = fastest(records.fastestWin);
    const mine = diffRecord(diffOf(run));   // this difficulty's own records
    mine.wins++;
    mine.fastestWin = fastest(mine.fastestWin);
    saveRecords();
    const fresh = earnEmblems(run.lineup, diffOf(run));   // everyone in the lineup earns this difficulty's emblem
    const done = run;
    run = null;   // the run is over: it's won
    saveRun();
    return { result: 'won', run: done, points, emblems: fresh };
  }
  saveRecords();
  // The wallet: leftover Fazcoins, a night's pay and a power bonus (numbers in config.js).
  const pay = { left: coinsLeft, pay: PAY_BASE + Math.floor(points / PAY_POINTS), power: Math.floor(powerLeft / POWER_PER_COIN) };
  pay.total = pay.left + pay.pay + pay.power;
  run.coins = wallet() + pay.total;
  run.night++;
  run.offer = makeOffer(run.lineup);
  run.picked = [];
  run.bought = [];      // a new pick screen: the once-a-screen items are back in stock
  run.rerolls = 0;
  run.head = {};        // the head starts were for the night just survived
  saveRun();
  return { result: 'next', run, points, pay };
}

// You got caught (called by the lose functions in game.js). One life gone; at 0 the run is over.
// Returns the run as it was (for the game over screen) and whether it's over.
function nightLost() {
  if (custom) return { over: false, custom: true };   // no lives on a custom night: just try again
  run.lives--;
  if (run.lives > 0) { saveRun(); return { over: false, run }; }
  const done = run;
  run = null;
  saveRun();
  return { over: true, run: done };
}
