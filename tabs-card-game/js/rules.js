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
     S.log                   the lines shown in the battle log
     S.fx                    hits to flash on screen, each { x, y, w, text, kind }
                             (render.js shows them and empties the list)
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
  }
  return true;
}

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
    units: [], fires: [], nextId: 1, noDamage: 0, damaged: false, log: [], fx: [],
    roundWinner: null, winner: null, roundWhy: '',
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
  if (id === 'chickenification') return unitsOf(S, other(pi)).map(u => ({ uid: u.uid }));
  if (id === 'pillage' && S.players[other(pi)].coins <= 0) return [];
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
  if (usesAction(id)) p.actions--;

  if (c.type === 'unit') {
    spawn(S, id, pi, target.x, target.y);
    p.placed.push(id);        // for the Peasant Power achievement
    log(S, `${who} placed ${c.name}.`, pi);
    if (id === 'bank_robbers') { p.coins += 1000; log(S, `${who} gained 1000 coins from the Bank Robbers.`, pi); }
  } else if (c.type === 'battle') {
    p.battleCards.push(id);
    log(S, pi === 0 ? `You bought ${c.name} for the battle.` : 'Bot bought a battle action card.', pi);
  } else if (id === 'harvest') {
    draw(p, 2); log(S, `${who} played Harvest: drew 2.`, pi);
  } else if (id === 'bank_heist') {
    p.coins += 250; log(S, `${who} played Bank Heist: +250 coins.`, pi);
  } else if (id === 'quick_draw') {
    draw(p, 3); log(S, `${who} played Quick Draw: drew 3.`, pi);
  } else if (id === 'pillage') {
    const took = Math.min(100, foe.coins);
    foe.coins -= took; p.coins += took;
    log(S, `${who} pillaged ${took} coins.`, pi);
    if (foe.coins <= 0 && !foe.done) finishPlanning(S, other(pi), 'ran out of coins');
  } else if (id === 'social_pressure') {
    const n = Math.min(thrown.length, foe.hand.length);
    for (let k = 0; k < n; k++) foe.hand.splice(Math.floor(Math.random() * foe.hand.length), 1);
    log(S, `${who} played Social Pressure: both discard ${n}.`, pi);
  } else if (id === 'chickenification') {
    const u = S.units.find(v => v.uid === target.uid);
    log(S, `${who} turned ${CARDS[u.id].name} into a Chicken!`, pi);
    replaceUnit(S, u, 'chicken');
  } else if (id === 'pocket_chicken_man') {
    p.pocket++;
    log(S, `${who} played Pocket Chicken Man.`, pi);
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
    age: 0, moveLeft: 0, attacked: false, cool: 0, fly: false, form: null,
  };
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
  log(S, `Battle! ${S.players[S.turn].name} move${S.turn === 0 ? '' : 's'} first.`);
  if (!checkRoundEnd(S)) beginBattleTurn(S);
}

function beginBattleTurn(S) {
  const pi = S.turn, p = S.players[pi];
  S.damaged = false;
  p.battleUsed = 0;
  for (const u of unitsOf(S, pi)) {
    u.moveLeft = stepsFor(u);
    u.attacked = false;
    u.turnKills = 0;          // kills this turn (for the Poacher Spree achievement)
    u.charge = false;
    if (u.cool > 0) u.cool--;
  }

  // Fire left by this player's Fireballs burns enemies inside it.
  for (const f of S.fires.filter(f => f.owner === pi)) {
    for (const u of unitsOf(S, other(pi)).filter(u => gap(u, f) === 0)) dealDamage(S, null, u, 3, 'above', pi);
    f.turnsLeft--;
  }
  S.fires = S.fires.filter(f => f.turnsLeft > 0);

  // Start-of-turn abilities.
  for (const u of unitsOf(S, pi)) {
    if (u.id === 'chicken_man') {
      const n = summon(S, 'chicken', pi, u, randInt(1, 3));
      if (n) log(S, `Chicken Man spawned ${n} Chicken${n > 1 ? 's' : ''}.`, pi);
    }
    if (u.id === 'chicken_man_man' && u.age % 2 === 0 && summon(S, 'chicken_man', pi, u, 1)) {
      log(S, 'Chicken Man Man summoned a Chicken Man.', pi);
    }
    if (u.id === 'healer') {
      const hurt = unitsOf(S, pi).filter(v => v !== u && v.hp < v.maxHp && gap(u, v) <= 3)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) {
        const heal = Math.min(3, hurt.maxHp - hurt.hp);
        hurt.hp += heal;
        S.fx.push({ x: hurt.x, y: hurt.y, w: hurt.w, text: '+' + heal, kind: 'heal' });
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
    const hens = shuffle(unitsOf(S, u.owner).filter(v => v.id === 'chicken')).slice(0, 3);
    for (const h of hens) replaceUnit(S, h, 'chicken_knight');
    if (hens.length) log(S, `King Chicken knighted ${hens.length} Chicken${hens.length > 1 ? 's' : ''}.`, u.owner);
  }
  return true;
}

// The enemies a unit can attack right now.
function attackTargets(S, u) {
  if (S.phase !== 'battle' || S.turn !== u.owner || u.attacked || u.atk <= 0 || u.cool > 0) return [];
  return unitsOf(S, other(u.owner)).filter(e => gap(u, e) <= u.range);
}

// A unit's attack damage, counting Bards next to it and a Wheelbarrow charge.
function attackPower(S, u) {
  let dmg = u.atk + unitsOf(S, u.owner).filter(b => b.id === 'bard' && b !== u && gap(b, u) <= 1).length;
  if (u.charge) dmg *= 2;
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
    if (u.id === 'snake_archer') summon(S, 'snake', u.owner, { x: tx, y: ty, w: t.w, h: t.h }, 1);
  }

  u.attacked = true;
  u.moveLeft = 0;
  u.charge = false;
  if (u.id === 'ice_giant' || u.id === 'catapult') u.cool = 2;   // every other turn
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
    Object.assign(t, { form: 'super', hp: 60, maxHp: 60, atk: 20, spd: 4, fly: true, dmg: 'above' });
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
  p.battleCards.splice(i, 1);
  p.battleUsed++;
  log(S, `${p.name} played ${CARDS[id].name}!`, pi);
  const tiles = cardArea(id, x, y);
  const hit = new Set();
  for (const [a, b] of tiles) {
    const u = unitAt(S, a, b);
    if (u && u.owner !== pi) hit.add(u);
    else if (!u && id === 'chicken_bomb') spawn(S, 'chicken', pi, a, b);
  }
  const amount = { arrow_volley: 10, fireball: 15, chicken_bomb: 5 }[id];
  const type = id === 'arrow_volley' ? 'arrow' : 'above';
  for (const u of hit) dealDamage(S, null, u, amount, type, pi);
  if (id === 'fireball') S.fires.push({ owner: pi, x: x - 1, y: y - 1, w: 3, h: 3, turnsLeft: 3 });
  checkRoundEnd(S);
  return true;
}

// ---------- ending turns, rounds and the match ----------

function endBattleTurn(S) {
  if (S.phase !== 'battle') return;
  for (const u of unitsOf(S, S.turn)) u.age++;
  S.noDamage = S.damaged ? 0 : S.noDamage + 1;
  if (S.noDamage >= NO_DAMAGE_LIMIT) { endRound(S, null, `No damage for ${NO_DAMAGE_LIMIT} turns.`); return; }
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
