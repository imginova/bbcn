/* =====================================================================
   rules.js: the rules of a match. No drawing here.

   This file never touches the page. It only changes the match "state"
   (an object called S), so the bot and test scripts can use the exact
   same rules as the screen does. render.js draws S; input.js and bot.js
   call the functions below to make moves.

   The match state S:
     S.round, S.score[0/1]   which round, and round wins (0 = you, 1 = the bot)
     S.phase                 'planning', 'battle', 'roundOver' or 'matchOver'
     S.turn                  whose turn it is (0 or 1)
     S.players[0/1]          coins, deck, hand, battle cards, actions left...
     S.units                 every unit on the board
     S.fires                 burning areas left by Fireball
     S.noDamage              turns in a row with no damage (15 = a draw)
     S.battleTurns           turns played in this battle (60 = a draw)
     S.log                   the lines shown in the battle log
     S.fx                    hits to flash on screen, each { x, y, w, text, kind }
                             (render.js shows them and empties the list)
     S.played[0/1]           how often each player played each card this match
     S.feats[0/1]            what each player pulled off this match, for the
                             achievements (achievements.js reads them)

   A unit on the board (made by spawn):
     uid, id, owner, x, y, w, h, hp, maxHp, atk, spd, range, dmg,
     shield (true/false), shieldHp (only for a breakable shield),
     moveLeft (tiles it may still move this turn), attacked, cool
     (turns until an every-other-turn unit may attack again), age (its
     own turns so far), fly (moves over other units).
   ===================================================================== */

// ---------- small tools ----------

const other = pi => 1 - pi;
const zoneLeft = pi => pi === 0 ? 0 : BOARD_W - ZONE_W;   // first column of a player's zone
const facing = pi => pi === 0 ? 1 : -1;                   // you face right (+1), the bot faces left (-1)

function log(S, text, who) {
  S.log.push({ text, who });
  if (S.log.length > 80) S.log.shift();
}

// The unit covering tile (x, y), if any.
function unitAt(S, x, y) {
  return S.units.find(u => x >= u.x && x < u.x + u.w && y >= u.y && y < u.y + u.h);
}

// Does a w × h unit fit with its top-left corner at (x, y)? `ignore` is a
// unit that may overlap (the one being moved). `zone` limits it to that
// player's set-up columns.
function fits(S, x, y, w, h, ignore, zone) {
  if (x < 0 || y < 0 || x + w > BOARD_W || y + h > BOARD_H) return false;
  if (zone != null && (x < zoneLeft(zone) || x + w > zoneLeft(zone) + ZONE_W)) return false;
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
    const u = unitAt(S, x + i, y + j);
    if (u && u !== ignore) return false;
    if (wallAt(S, x + i, y + j)) return false;
  }
  return true;
}

// The Wall card's wall on tile (x, y), if any. Walls aren't units: they
// can't be attacked and never break.
const wallAt = (S, x, y) => (S.walls || []).find(w => x >= w.x && x < w.x + w.w && y >= w.y && y < w.y + w.h);

// Is there a wall on the straight line between two units? Arrows and
// bullets can't go through walls.
function wallBetween(S, a, b) {
  if (!S.walls || !S.walls.length) return false;
  const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
  const steps = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 4);
  for (let k = 1; k < steps; k++) {
    if (wallAt(S, Math.floor(ax + (bx - ax) * k / steps), Math.floor(ay + (by - ay) * k / steps))) return true;
  }
  return false;
}

// Is unit t inside the 3×3 around one of its own side's Dark Peasants?
const guarded = (S, t) => unitsOf(S, t.owner).some(d => d.id === 'dark_peasant' && gap(d, t) <= ab('dark_peasant').reach);

// The distance between two units, counting diagonal steps as 1
// (so "range 1" means any of the 8 tiles around it). For big units it
// measures between their closest tiles.
function gap(a, b) {
  const dx = Math.max(0, a.x - (b.x + b.w - 1), b.x - (a.x + a.w - 1));
  const dy = Math.max(0, a.y - (b.y + b.h - 1), b.y - (a.y + a.h - 1));
  return Math.max(dx, dy);
}

// How many tiles a unit may move on this turn. A speed of 1.5 gives
// 1, 2, 1, 2...; a speed of 0.5 gives 0, 1, 0, 1...
const stepsFor = u => Math.floor(u.spd * (u.age + 1)) - Math.floor(u.spd * u.age);

const unitsOf = (S, pi) => S.units.filter(u => u.owner === pi);

// ---------- starting a match and a round ----------

function makePlayer(name, deckList, isBot) {
  return { name, deckList: deckList.slice(), deck: [], hand: [], coins: 0, done: false, actions: 0,
           battleCards: [], battleUsed: 0, pocket: 0, planTurns: 0, spent: 0, placed: [], isBot };
}

function newMatch(deck0, deck1) {
  const S = {
    round: 0, score: [0, 0], phase: 'planning', turn: 0, starter: Math.random() < 0.5 ? 0 : 1,
    players: [makePlayer('You', deck0, false), makePlayer('Bot', deck1, true)],
    units: [], fires: [], nextId: 1, noDamage: 0, battleTurns: 0, damaged: false, log: [], fx: [],
    roundWinner: null, winner: null, roundWhy: '',
    played: [{}, {}],   // how many times each player played each card (the bot remembers yours)
    // For the achievements: the most of your Chickens on the board at once,
    // the most Poacher kills in one turn, Ice Giants defeated, whether you
    // were ever 0-2 down, and rounds won cheaply or with only Peasants.
    feats: [0, 1].map(() => ({ chickens: 0, poacherKills: 0, giants: 0, wasDown: false, pinch: false, peasantsOnly: false })),
  };
  startRound(S);
  return S;
}

// Every round is a fresh start (owner's choice): the whole deck is shuffled
// back together, both players get 1000 coins and draw a new hand of 5.
// Who plans first switches each round (default).
function startRound(S) {
  S.round++;
  if (S.round > 1) S.starter = other(S.starter);
  S.phase = 'planning';
  S.units = [];
  S.fires = [];
  S.walls = [];          // built by the Wall card
  S.fate = [false, false];   // Hands of Fate played: that side's units all get shields
  S.curse = [0, 0];      // Cursed Sword: turns left at half damage, per side
  S.noDamage = 0;
  S.roundWinner = null;
  S.roundWhy = '';
  for (const p of S.players) {
    Object.assign(p, { deck: shuffle(p.deckList.slice()), hand: [], coins: START_COINS, done: false,
                       battleCards: [], pocket: 0, planTurns: 0, actions: 0, spent: 0, placed: [] });
    draw(p, START_HAND);
  }
  log(S, `Round ${S.round}. ${S.players[S.starter].name} plan${S.starter === 0 ? '' : 's'} first.`);
  S.turn = S.starter;
  beginPlanningTurn(S);
}

function draw(p, n) {
  for (let i = 0; i < n && p.deck.length; i++) p.hand.push(p.deck.pop());
}

// =====================================================================
// PLANNING
// =====================================================================

function beginPlanningTurn(S) {
  const pi = S.turn, p = S.players[pi];
  p.planTurns++;
  p.actions = ACTIONS;
  draw(p, 1);
  for (let i = 0; i < p.pocket; i++) p.hand.push('chicken');   // Pocket Chicken Man
  // The turn limit: after 12 planning turns you're done (owner's rule).
  if (p.planTurns > PLAN_TURN_CAP) {
    finishPlanning(S, pi, `used all ${PLAN_TURN_CAP} planning turns`);
    endPlanningTurn(S);
    return;
  }
  // "No available moves": nothing in hand can be played and the deck is empty.
  if (!p.hand.some((_, i) => canPlay(S, pi, i)) && p.deck.length === 0) {
    finishPlanning(S, pi, 'has no moves left');
    endPlanningTurn(S);
  }
}

// Quick Draw is the one card that doesn't use an action.
const usesAction = id => id !== 'quick_draw';

// Where a planning card can go. A list of targets:
//   units:            tiles {x, y} for the top-left corner, in your zone
//   Chickenification: enemy units {uid}
//   everything else:  [{}] (no target needed)
function planTargets(S, pi, id) {
  const c = CARDS[id];
  if (c.type === 'unit') {
    const spots = [];
    for (let x = 0; x < BOARD_W; x++) for (let y = 0; y < BOARD_H; y++) {
      if (fits(S, x, y, c.w, c.h, null, pi)) spots.push({ x, y });
    }
    return spots;
  }
  if (id === 'pillage' && S.players[other(pi)].coins <= 0) return [];
  // Time Dilation needs something in the opponent's hand to throw away.
  if (id === 'time_dilation' && !S.players[other(pi)].hand.length) return [];
  // Wall: any free spot between the two zones (owner's choice).
  if (c.place) {
    const spots = [];
    for (let x = ZONE_W; x + c.place.w <= BOARD_W - ZONE_W; x++) for (let y = 0; y + c.place.h <= BOARD_H; y++) {
      if (fits(S, x, y, c.place.w, c.place.h)) spots.push({ x, y });
    }
    return spots;
  }
  // Transmutation needs at least one of your Peasants on the board.
  if (id === 'transmutation' && !unitsOf(S, pi).some(u => u.id === 'peasant')) return [];
  return [{}];
}

// Can player pi play the card at hand position i right now?
function canPlay(S, pi, i) {
  const p = S.players[pi], id = p.hand[i];
  if (S.phase !== 'planning' || p.done || id == null) return false;
  // Quick Draw can also be played on the opponent's turn (owner's buff);
  // every other card only on your own.
  if (S.turn !== pi && id !== 'quick_draw') return false;
  const c = CARDS[id];
  if (c.cost > p.coins) return false;
  if (usesAction(id) && p.actions <= 0) return false;
  return planTargets(S, pi, id).length > 0;
}

// Play the card at hand position i. `target` is one of planTargets.
// `discards` is only for Social Pressure: hand positions to throw away.
function playCard(S, pi, i, target = {}, discards = []) {
  if (!canPlay(S, pi, i)) return false;
  const p = S.players[pi], foe = S.players[other(pi)], id = p.hand[i], c = CARDS[id];
  const who = p.name;
  if (c.type === 'unit' && !fits(S, target.x, target.y, c.w, c.h, null, pi)) return false;

  // Take it out of the hand (Social Pressure also throws away the chosen cards).
  const drop = new Set([i, ...discards]);
  const thrown = discards.filter(k => k !== i && p.hand[k] != null).map(k => p.hand[k]);
  p.hand = p.hand.filter((_, k) => !drop.has(k));
  p.coins -= c.cost;
  p.spent += c.cost;          // for the Penny Pincher achievement
  S.played[pi][id] = (S.played[pi][id] || 0) + 1;
  if (usesAction(id)) p.actions--;

  if (c.type === 'unit') {
    const u = spawn(S, id, pi, target.x, target.y);
    p.placed.push(id);        // for the Peasant Power achievement
    // King Chicken brings Chickens with it, so it has someone to knight.
    if (ab(id).chicks) summon(S, 'chicken', pi, u, ab(id).chicks);
    log(S, `${who} placed ${c.name}.`, pi);
    if (id === 'bank_robbers') { p.coins += ab(id).gain; log(S, `${who} gained ${ab(id).gain} coins from the Bank Robbers.`, pi); }
  } else if (c.type === 'battle') {
    p.battleCards.push(id);
    log(S, pi === 0 ? `You bought ${c.name} for the battle.` : 'Bot bought a battle action card.', pi);
  } else if (id === 'harvest') {
    draw(p, ab(id).draw); log(S, `${who} played Harvest: drew ${ab(id).draw}.`, pi);
  } else if (id === 'bank_heist') {
    p.coins += ab(id).gain; log(S, `${who} played Bank Heist: +${ab(id).gain} coins.`, pi);
  } else if (id === 'quick_draw') {
    draw(p, ab(id).draw); log(S, `${who} played Quick Draw: drew ${ab(id).draw}.`, pi);
  } else if (id === 'pillage') {
    const took = Math.min(ab(id).steal, foe.coins);
    foe.coins -= took; p.coins += took;
    log(S, `${who} pillaged ${took} coins.`, pi);
    if (foe.coins <= 0 && !foe.done) finishPlanning(S, other(pi), 'ran out of coins');
  } else if (id === 'social_pressure') {
    const n = Math.min(thrown.length, foe.hand.length);
    for (let k = 0; k < n; k++) foe.hand.splice(Math.floor(Math.random() * foe.hand.length), 1);
    log(S, `${who} played Social Pressure: both discard ${n}.`, pi);
  } else if (id === 'time_dilation') {
    let lost = 0;
    while (lost < ab(id).discard && foe.hand.length) { foe.hand.splice(Math.floor(Math.random() * foe.hand.length), 1); lost++; }
    log(S, `${who} played Time Dilation: ${foe.name} threw away ${lost} card${lost === 1 ? '' : 's'}.`, pi);
  } else if (id === 'pocket_chicken_man') {
    p.pocket++;
    log(S, `${who} played Pocket Chicken Man.`, pi);
  } else if (c.place) {
    S.walls.push({ x: target.x, y: target.y, w: c.place.w, h: c.place.h, owner: pi });
    log(S, `${who} built a ${c.name}.`, pi);
  } else if (id === 'head_count') {
    const gain = S.units.length * ab(id).per;
    p.coins += gain;
    log(S, `${who} played Head Count: ${S.units.length} units, +${gain} coins.`, pi);
  } else if (id === 'transmutation') {
    // Each of your Peasants becomes a random Rare-or-better 1-tile unit.
    const pool = SET_CARDS.filter(k => CARDS[k].type === 'unit' && CARDS[k].w === 1 && CARDS[k].h === 1 &&
      RARITIES.indexOf(CARDS[k].rarity) >= RARITIES.indexOf('rare'));
    const peasants = unitsOf(S, pi).filter(u => u.id === 'peasant');
    const made = peasants.map(u => replaceUnit(S, u, pick(pool)));
    log(S, `${who} transmuted ${made.length} Peasant${made.length === 1 ? '' : 's'}: ${made.map(u => CARDS[u.id].name).join(', ')}!`, pi);
  }

  // Planning ends for you the moment you reach 0 coins (owner's rule).
  if (p.coins <= 0) { p.coins = 0; finishPlanning(S, pi, 'ran out of coins'); }
  return true;
}

function finishPlanning(S, pi, why) {
  const p = S.players[pi];
  if (p.done) return;
  p.done = true;
  log(S, `${p.name} ${why}: done planning.`, pi);
}

// Pass: you're done planning for this round.
function passPlanning(S, pi) {
  if (S.phase !== 'planning' || S.turn !== pi) return;
  finishPlanning(S, pi, 'passed');
  endPlanningTurn(S);
}

// True when the current player can't do anything else this turn.
function planningTurnStuck(S) {
  const pi = S.turn, p = S.players[pi];
  return p.done || !p.hand.some((_, i) => canPlay(S, pi, i));
}

// End the current planning turn. The other player goes next, unless
// they are done; when both are done, the battle starts.
function endPlanningTurn(S) {
  if (S.phase !== 'planning') return;
  const [a, b] = S.players;
  if (a.done && b.done) { startBattle(S); return; }
  const next = S.players[other(S.turn)].done ? S.turn : other(S.turn);
  S.turn = next;
  beginPlanningTurn(S);
}

// =====================================================================
// UNITS
// =====================================================================

function spawn(S, id, owner, x, y) {
  const c = CARDS[id];
  const u = {
    uid: S.nextId++, id, owner, x, y, w: c.w, h: c.h,
    hp: c.hp, maxHp: c.hp, atk: c.atk, spd: c.spd, range: c.range, dmg: c.dmg,
    shield: !!c.shield, shieldHp: typeof c.shield === 'number' ? c.shield : null,
    age: 0, moveLeft: 0, attacked: false, cool: 0, fly: !!c.fly, form: null, frozen: 0,
  };
  // Hands of Fate: every unit on that side has a shield, even new ones.
  if (S.fate && S.fate[owner]) { u.shield = true; u.shieldHp = null; }
  // A unit that appears during its owner's battle turn can act straight away.
  if (S.phase === 'battle' && S.turn === owner) u.moveLeft = stepsFor(u);
  S.units.push(u);
  // Count this player's Chickens, for the Chicken Army achievement.
  if (id === 'chicken' || id === 'chicken_knight') {
    const f = S.feats[owner];
    f.chickens = Math.max(f.chickens, unitsOf(S, owner).filter(v => v.id === 'chicken' || v.id === 'chicken_knight').length);
  }
  return u;
}

// Swap a unit for a different one in the same spot (Chickenification, King Chicken).
function replaceUnit(S, u, id) {
  S.units = S.units.filter(v => v !== u);
  const n = spawn(S, id, u.owner, u.x, u.y);
  n.moveLeft = u.moveLeft > 0 ? stepsFor(n) : 0;
  return n;
}

// Find up to n free tiles near a unit (or an area), closest first.
function freeTilesNear(S, a, n) {
  const out = [];
  for (let r = 1; r <= 3 && out.length < n; r++) {
    const ring = [];
    for (let x = a.x - r; x < a.x + a.w + r; x++) for (let y = a.y - r; y < a.y + a.h + r; y++) {
      const d = gap({ x, y, w: 1, h: 1 }, a);
      if (d === r && fits(S, x, y, 1, 1)) ring.push({ x, y });
    }
    out.push(...shuffle(ring).slice(0, n - out.length));
  }
  return out;
}

// Summon n units of type id next to `near`. Units only appear where
// there's space (owner's rule).
function summon(S, id, owner, near, n) {
  let made = 0;
  for (const t of freeTilesNear(S, near, n)) { spawn(S, id, owner, t.x, t.y); made++; }
  return made;
}

// =====================================================================
// BATTLE
// =====================================================================

function startBattle(S) {
  S.phase = 'battle';
  // Whoever planned second moves first in battle (default).
  S.turn = other(S.starter);
  S.noDamage = 0;
  S.battleTurns = 0;
  log(S, `Battle! ${S.players[S.turn].name} move${S.turn === 0 ? '' : 's'} first.`);
  // Shadow Walkers: teleport next to a random enemy and strike before anyone moves.
  for (const u of shuffle(S.units.filter(v => v.id === 'shadow_walker'))) {
    if (!S.units.includes(u)) continue;
    const foes = unitsOf(S, other(u.owner));
    if (!foes.length) break;
    const e = pick(foes), spot = freeTilesNear(S, e, 1)[0];
    if (!spot) continue;
    u.x = spot.x; u.y = spot.y;
    log(S, `${S.players[u.owner].name === 'You' ? 'Your' : "Bot's"} Shadow Walker strikes the ${CARDS[e.id].name} from the shadows!`, u.owner);
    dealDamage(S, u, e, ab('shadow_walker').strike, 'above');   // 'above': shields don't stop it
  }
  if (!checkRoundEnd(S)) beginBattleTurn(S);
}

// The Flag Bearer's bonus for unit u: +1 attack or speed for each of your
// Flag Bearers within 2 tiles (not counting itself).
const flagBonus = (S, u, what) =>
  ab('flag_bearer')[what] * unitsOf(S, u.owner).filter(f => f.id === 'flag_bearer' && f !== u && gap(f, u) <= ab('flag_bearer').reach).length;

function beginBattleTurn(S) {
  const pi = S.turn, p = S.players[pi];
  S.damaged = false;
  p.battleUsed = 0;
  for (const u of unitsOf(S, pi)) {
    u.moveLeft = stepsFor(u) + flagBonus(S, u, 'spd');
    // Chrono Mancer: a frozen unit can't move this turn (it can still attack).
    u.held = u.frozen > 0;
    if (u.held) { u.moveLeft = 0; u.frozen--; }
    u.attacked = false;
    u.turnKills = 0;          // kills this turn (for the Poacher Spree achievement)
    u.charge = false;
    if (u.cool > 0) u.cool--;
  }

  // Fire left by this player's Fireballs burns enemies inside it.
  for (const f of S.fires.filter(f => f.owner === pi)) {
    for (const u of unitsOf(S, other(pi)).filter(u => gap(u, f) === 0)) dealDamage(S, null, u, f.burn, 'above', pi);
    f.turnsLeft--;
  }
  S.fires = S.fires.filter(f => f.turnsLeft > 0);

  // Start-of-turn abilities.
  for (const u of unitsOf(S, pi)) {
    if (u.id === 'chicken_man') {
      const n = summon(S, 'chicken', pi, u, randInt(ab('chicken_man').min, ab('chicken_man').max));
      if (n) log(S, `Chicken Man spawned ${n} Chicken${n > 1 ? 's' : ''}.`, pi);
    }
    if (u.id === 'chicken_man_man' && u.age % ab('chicken_man_man').every === 0 && summon(S, 'chicken_man', pi, u, 1)) {
      log(S, 'Chicken Man Man summoned a Chicken Man.', pi);
    }
    if (u.id === 'healer') {
      // Heals the most hurt allies within reach (up to `targets` of them).
      const hurt = unitsOf(S, pi).filter(v => v !== u && v.hp < v.maxHp && gap(u, v) <= ab('healer').reach)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, ab('healer').targets || 1);
      for (const h of hurt) {
        const heal = Math.min(ab('healer').heal, h.maxHp - h.hp);
        h.hp += heal;
        S.fx.push({ x: h.x, y: h.y, w: h.w, text: '+' + heal, kind: 'heal' });
      }
    }
  }
  checkRoundEnd(S);
}

// The tiles a unit can move to this turn, as a Map from "x,y" to steps.
// Moves are up, down, left and right only (default). A unit can't walk
// through others, except a flying one (it still has to land on a free spot).
function moveTargets(S, u) {
  const out = new Map();
  if (S.phase !== 'battle' || S.turn !== u.owner || u.moveLeft <= 0) return out;
  const seen = new Map([[u.x + ',' + u.y, 0]]);
  let edge = [[u.x, u.y]];
  for (let step = 1; step <= u.moveLeft; step++) {
    const next = [];
    for (const [x, y] of edge) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, key = nx + ',' + ny;
      if (seen.has(key)) continue;
      const free = fits(S, nx, ny, u.w, u.h, u);
      const inside = nx >= 0 && ny >= 0 && nx + u.w <= BOARD_W && ny + u.h <= BOARD_H;
      if (!free && !(u.fly && inside)) continue;
      seen.set(key, step);
      next.push([nx, ny]);
      if (free) out.set(key, step);
    }
    edge = next;
  }
  return out;
}

// For big units (Bank Robbers, Raptor, Ice Giant...): the move whose new
// position covers tile (cx, cy), fewest steps first. Clicking the empty
// tile just below Bank Robbers then moves it down one, even though its
// new top-left corner is the tile it's standing on. Returns { x, y } or null.
function moveCovering(S, u, cx, cy) {
  let best = null;
  for (const [key, steps] of moveTargets(S, u)) {
    const [x, y] = key.split(',').map(Number);
    if (cx < x || cx >= x + u.w || cy < y || cy >= y + u.h) continue;
    if (!best || steps < best.steps) best = { x, y, steps };
  }
  return best;
}

function moveUnit(S, uid, x, y) {
  const u = S.units.find(v => v.uid === uid);
  if (!u) return false;
  const steps = moveTargets(S, u).get(x + ',' + y);
  if (steps == null) return false;
  // Wheelbarrow's charge: 3+ tiles in a straight line, with nothing in the way.
  if (u.id === 'wheelbarrow' && (x === u.x || y === u.y) && Math.abs(x - u.x) + Math.abs(y - u.y) >= 3) {
    const sx = Math.sign(x - u.x), sy = Math.sign(y - u.y);
    let clear = true;
    for (let k = 1; k <= Math.abs(x - u.x) + Math.abs(y - u.y); k++) {
      if (!fits(S, u.x + sx * k, u.y + sy * k, u.w, u.h, u)) clear = false;
    }
    if (clear) u.charge = true;
  }
  u.x = x; u.y = y;
  u.moveLeft = 0;
  // King Chicken: after each move, 3 random allied Chickens become Chicken Knights.
  if (u.id === 'king_chicken') {
    const hens = shuffle(unitsOf(S, u.owner).filter(v => v.id === 'chicken')).slice(0, ab('king_chicken').knights);
    for (const h of hens) replaceUnit(S, h, 'chicken_knight');
    if (hens.length) log(S, `King Chicken knighted ${hens.length} Chicken${hens.length > 1 ? 's' : ''}.`, u.owner);
  }
  return true;
}

// The enemies a unit can attack right now.
function attackTargets(S, u) {
  if (S.phase !== 'battle' || S.turn !== u.owner || u.attacked || u.atk <= 0 || u.cool > 0) return [];
  // Arrows and bullets can't go through a wall.
  const shot = u.range > 1 && (u.dmg === 'arrow' || u.dmg === 'bullet');
  return unitsOf(S, other(u.owner)).filter(e => gap(u, e) <= u.range && !(shot && wallBetween(S, u, e)));
}

// A unit's attack damage, counting Bards next to it and a Wheelbarrow charge.
function attackPower(S, u) {
  let dmg = u.atk + ab('bard').boost * unitsOf(S, u.owner).filter(b => b.id === 'bard' && b !== u && gap(b, u) <= 1).length;
  if (u.charge) dmg *= ab('wheelbarrow').charge;
  dmg += flagBonus(S, u, 'atk');
  // Cursed Sword: half damage (rounded down) while the curse lasts.
  if (S.curse && S.curse[u.owner] > 0) dmg = Math.floor(dmg / 2);
  return dmg;
}

// Enemies inside an area (a box with x, y, w, h).
const enemiesIn = (S, pi, box) => unitsOf(S, other(pi)).filter(e => gap(e, box) === 0);

function attack(S, uid, tid) {
  const u = S.units.find(v => v.uid === uid);
  const t = u && S.units.find(v => v.uid === tid);
  if (!t || !attackTargets(S, u).includes(t)) return false;
  const dmg = attackPower(S, u), type = u.dmg;
  const name = CARDS[u.id].name;
  let kills = 0;

  if (u.id === 'bank_robbers') {
    // One big hit on a 3×3 area around the target, then they split up.
    for (const e of enemiesIn(S, u.owner, { x: t.x - 1, y: t.y - 1, w: 3, h: 3 })) kills += dealDamage(S, u, e, dmg, type) ? 1 : 0;
    log(S, 'The Bank Robbers smashed the area and split into 2 Peasants.', u.owner);
    S.units = S.units.filter(v => v !== u);
    for (let k = 0; k < u.h; k++) {
      const p = spawn(S, 'peasant', u.owner, u.x, u.y + k);
      p.moveLeft = 0; p.attacked = true;
    }
    checkRoundEnd(S);
    return true;
  }
  if (u.id === 'harvester') {
    for (const e of unitsOf(S, other(u.owner)).filter(e => gap(u, e) <= 1)) kills += dealDamage(S, u, e, dmg, type) ? 1 : 0;
  } else if (u.id === 'ice_giant') {
    const bx = Math.min(t.x, BOARD_W - 2), by = Math.min(t.y, BOARD_H - 2);
    for (const e of enemiesIn(S, u.owner, { x: bx, y: by, w: 2, h: 2 })) kills += dealDamage(S, u, e, dmg, type) ? 1 : 0;
  } else {
    const tx = t.x, ty = t.y;
    kills += dealDamage(S, u, t, dmg, type) ? 1 : 0;
    if (u.id === 'snake_archer') summon(S, 'snake', u.owner, { x: tx, y: ty, w: t.w, h: t.h }, ab('snake_archer').snakes);
    // Chrono Mancer: whatever it hits (and doesn't kill) can't move next turn.
    if (u.id === 'chrono_mancer' && S.units.includes(t)) {
      t.frozen = ab('chrono_mancer').freeze;
      log(S, `The Chrono Mancer froze the ${CARDS[t.id].name} in time.`, u.owner);
    }
  }

  u.attacked = true;
  u.moveLeft = 0;
  u.charge = false;
  if (ab(u.id).reload) u.cool = ab(u.id).reload;   // Ice Giant and Catapult: every other turn
  // Poacher: a kill lets it attack again (owner's rule). Each new kill
  // gives one more attack, so it can chain through weak enemies in range.
  if (u.id === 'poacher' && kills > 0) { u.attacked = false; log(S, 'Poacher got a kill and can attack again.', u.owner); }
  if (u.id === 'poacher') {
    u.turnKills = (u.turnKills || 0) + kills;
    S.feats[u.owner].poacherKills = Math.max(S.feats[u.owner].poacherKills, u.turnKills);
  }
  if (kills === 0) log(S, `${name} attacked.`, u.owner);
  checkRoundEnd(S);
  return true;
}

// Does a hit land on the FRONT of target's shield? Units face the enemy's
// side of the board (default). A hit from a unit counts as the front only
// if the attacker stands fully in front of the target; a hit from a battle
// card always comes from the enemy's side.
function hitsFront(target, src, fromOwner) {
  if (!src) return fromOwner !== target.owner;
  return facing(target.owner) > 0 ? src.x > target.x + target.w - 1 : src.x + src.w - 1 < target.x;
}

// Deal damage to a unit. Returns true if it died.
function dealDamage(S, src, t, amount, type, fromOwner = src && src.owner) {
  if (!S.units.includes(t)) return false;
  // Dark Peasant: hits from outside its 3×3 (ranged attacks, battle cards,
  // fire) do nothing to the units it protects.
  if (amount > 0 && guarded(S, t) && (!src || gap(src, t) >= 2)) {
    S.fx.push({ x: t.x, y: t.y, w: t.w, text: 'stopped', kind: 'block' });
    return false;
  }
  let dmg = amount, blocked = 0;
  if (t.shield && type !== 'above' && hitsFront(t, src, fromOwner)) {
    blocked = Math.floor(dmg * SHIELD_BLOCK[type]);
    if (t.shieldHp != null) {
      blocked = Math.min(blocked, t.shieldHp);
      t.shieldHp -= blocked;
      if (t.shieldHp <= 0) { t.shield = false; log(S, `${CARDS[t.id].name}'s shield broke!`, t.owner); }
    }
    dmg -= blocked;
  }
  if (dmg > 0 || (blocked > 0 && t.shieldHp != null)) S.damaged = true;
  t.hp -= dmg;
  S.fx.push({ x: t.x, y: t.y, w: t.w, text: dmg > 0 ? '-' + dmg : 'blocked', kind: dmg > 0 ? 'hit' : 'block' });
  if (t.hp > 0) return false;

  // Super Peasant: the first time it would die, it powers up instead.
  if (t.id === 'super_peasant' && !t.form) {
    const sp = ab('super_peasant');
    Object.assign(t, { form: 'super', hp: sp.hp, maxHp: sp.hp, atk: sp.atk, spd: sp.spd, fly: true, dmg: 'above' });
    log(S, 'That was no Peasant. SUPER PEASANT!', t.owner);
    return false;
  }
  S.units = S.units.filter(v => v !== t);
  if (t.id === 'ice_giant') S.feats[other(t.owner)].giants++;   // for Giant Slayer
  log(S, `${S.players[t.owner].name === 'You' ? 'Your' : "Bot's"} ${CARDS[t.id].name} fell.`, other(t.owner));
  return true;
}

// ---------- battle action cards ----------

// The tiles a battle card hits when aimed at (x, y).
function cardArea(id, x, y) {
  if (CARDS[id].aim === false) return [];   // Hands of Fate, Cursed Sword: no aiming
  if (id === 'chickenification') return [[x, y]];   // one unit
  const tiles = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) tiles.push([x + i, y + j]);
  if (id === 'chicken_bomb') tiles.push([x, y - 2], [x, y + 2], [x - 2, y], [x + 2, y]);
  return tiles.filter(([a, b]) => a >= 0 && b >= 0 && a < BOARD_W && b < BOARD_H);
}

const canPlayBattle = (S, pi) =>
  S.phase === 'battle' && S.turn === pi && S.players[pi].battleUsed < BATTLE_CARDS_PER_TURN && S.players[pi].battleCards.length > 0;

function playBattleCard(S, pi, i, x, y) {
  const p = S.players[pi], id = p.battleCards[i];
  if (!canPlayBattle(S, pi) || id == null) return false;
  // Chickenification has to be aimed at an enemy unit.
  const victim = id === 'chickenification' ? unitAt(S, x, y) : null;
  if (id === 'chickenification' && (!victim || victim.owner === pi)) return false;
  p.battleCards.splice(i, 1);
  p.battleUsed++;
  log(S, `${p.name} played ${CARDS[id].name}!`, pi);
  const foe = other(pi);

  if (id === 'chickenification') {
    log(S, `${p.name === 'You' ? 'You' : 'The bot'} turned ${CARDS[victim.id].name} into a Chicken!`, pi);
    replaceUnit(S, victim, 'chicken');
  }
  // Cards that aren't aimed.
  if (id === 'hands_of_fate') {
    S.fate[pi] = true;
    for (const u of unitsOf(S, pi)) { u.shield = true; u.shieldHp = null; }
    log(S, `Hands of Fate: every one of ${p.name === 'You' ? 'your' : "the bot's"} units has a shield for the rest of the battle.`, pi);
  }
  if (id === 'cursed_sword') {
    S.curse[foe] = ab(id).turns;
    log(S, `Cursed Sword: ${S.players[foe].name === 'You' ? 'your' : "the bot's"} units do half damage for ${ab(id).turns} turns.`, pi);
  }

  // Holy Light heals your own units in the area.
  if (id === 'holy_light') {
    for (const u of new Set(cardArea(id, x, y).map(([a, b]) => unitAt(S, a, b)).filter(u => u && u.owner === pi))) {
      const heal = Math.min(ab(id).heal, u.maxHp - u.hp);
      if (heal > 0) { u.hp += heal; S.fx.push({ x: u.x, y: u.y, w: u.w, text: '+' + heal, kind: 'heal' }); }
    }
  }

  // Damage cards hit enemies in the area.
  if (ab(id).dmg) {
    const hit = new Set();
    let hens = 0;
    // A Dark Peasant's 3×3 gets no Chickens from an enemy's Chicken Bomb.
    const darkZone = (a, b) => unitsOf(S, foe).some(d => d.id === 'dark_peasant' && gap(d, { x: a, y: b, w: 1, h: 1 }) <= ab('dark_peasant').reach);
    for (const [a, b] of cardArea(id, x, y)) {
      const u = unitAt(S, a, b);
      if (u && u.owner !== pi) hit.add(u);
      else if (!u && id === 'chicken_bomb' && hens < ab(id).chickens && fits(S, a, b, 1, 1) && !darkZone(a, b)) { spawn(S, 'chicken', pi, a, b); hens++; }
    }
    const type = id === 'arrow_volley' ? 'arrow' : 'above';
    for (const u of hit) dealDamage(S, null, u, ab(id).dmg, type, pi);
    if (id === 'fireball') S.fires.push({ owner: pi, x: x - 1, y: y - 1, w: 3, h: 3, turnsLeft: ab(id).turns, burn: ab(id).burn });
  }
  checkRoundEnd(S);
  return true;
}

// ---------- ending turns, rounds and the match ----------

function endBattleTurn(S) {
  if (S.phase !== 'battle') return;
  for (const u of unitsOf(S, S.turn)) u.age++;
  S.noDamage = S.damaged ? 0 : S.noDamage + 1;
  // Cursed Sword: one of the cursed side's turns is over.
  if (S.curse && S.curse[S.turn] > 0) S.curse[S.turn]--;
  if (S.noDamage >= NO_DAMAGE_LIMIT) { endRound(S, null, `No damage for ${NO_DAMAGE_LIMIT} turns.`); return; }
  // The turn limit, so a battle can't go on forever (default).
  S.battleTurns++;
  if (S.battleTurns >= BATTLE_TURN_LIMIT) { endRound(S, null, `The battle reached ${BATTLE_TURN_LIMIT} turns.`); return; }
  S.turn = other(S.turn);
  beginBattleTurn(S);
}

// Last player with units standing wins the round. Returns true if it ended.
function checkRoundEnd(S) {
  if (S.phase !== 'battle') return false;
  const mine = unitsOf(S, 0).length, theirs = unitsOf(S, 1).length;
  if (!mine && !theirs) endRound(S, null, 'Both armies were wiped out.');
  else if (!mine) endRound(S, 1, 'Your army was wiped out.');
  else if (!theirs) endRound(S, 0, "The bot's army was wiped out.");
  else return false;
  return true;
}

// A draw gives nobody a point (owner's rule).
function endRound(S, winner, why) {
  S.phase = 'roundOver';
  S.roundWinner = winner;
  S.roundWhy = why;
  if (winner != null) S.score[winner]++;
  // Achievements: a round won spending 500 coins or less, or with only
  // Peasants placed; and being 0-2 down (for Comeback).
  if (winner != null) {
    const p = S.players[winner], f = S.feats[winner];
    if (p.spent <= 500) f.pinch = true;
    if (p.placed.length && p.placed.every(id => id === 'peasant')) f.peasantsOnly = true;
  }
  for (const pi of [0, 1]) if (S.score[pi] === 0 && S.score[other(pi)] === 2) S.feats[pi].wasDown = true;
  log(S, `${why} ${winner == null ? 'Draw: no point.' : S.players[winner].name + ' win' + (winner === 0 ? '' : 's') + ' the round.'}`);
  if (winner != null && S.score[winner] >= WINS_NEEDED) {
    S.phase = 'matchOver';
    S.winner = winner;
  }
}
