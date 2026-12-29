/* =====================================================================
   bot.js: the computer opponent.

   The bot uses the same rules as you (rules.js), one step at a time:
   botPlanStep and botBattleStep each make ONE move and return true, or
   return false when the bot wants to end its turn. The screen calls
   them with a short pause in between (BOT_STEP_MS) so you can watch.

   How it plays: it grabs free money first, buys the priciest thing it can
   afford, puts ranged units at the back and melee units at the front, and
   in battle finishes off what it can kill, then hits the biggest threat.

   Countering you: each bot has a "counter" strength from 0 to 1 that
   grows with your wins (botStrength in collection.js). The stronger it
   is, the more it picks cards that beat what you play: during planning
   it looks at your units on the board, and when it builds its deck it
   uses its memory of the cards you played in earlier matches.
   It judges cards by what they DO (stats and TRAITS in cards.js), not
   by name, so new cards are countered without new bot code.
   ===================================================================== */

// ---------- countering ----------

// What a card is good at, from its stats and its TRAITS (cards.js).
function cardTraits(id) {
  const c = CARDS[id], t = new Set(TRAITS[id] || []);
  if (c.dmg === 'above') t.add('above');
  if (c.shield) t.add('shield');
  if (c.type === 'unit' && c.range >= 3) t.add('ranged');
  if (c.type === 'unit' && c.spd >= 2) t.add('fast');
  if (c.type === 'unit' && c.atk >= 10) t.add('hitter');
  return t;
}

// A summary of an army: what share of it is shielded, small, big, ranged
// or swarming. `list` is unit objects (from the board) or card ids with a
// weight (from the bot's memory): [{ id, w }].
function armyProfile(list) {
  const p = { n: 0, shield: 0, small: 0, big: 0, ranged: 0, swarm: 0 };
  for (const item of list) {
    const id = item.id, w = item.w || 1, c = CARDS[id];
    if (!c) continue;
    const t = cardTraits(id), hp = item.maxHp || c.hp || 0;
    p.n += w;
    if (c.type === 'unit') {
      if (t.has('shield')) p.shield += w;
      if (hp <= 6) p.small += w;
      if (hp >= 25 || c.cost >= 500) p.big += w;
      if (t.has('ranged')) p.ranged += w;
    }
    if (t.has('swarm')) p.swarm += w;
  }
  if (p.n) for (const k of ['shield', 'small', 'big', 'ranged', 'swarm']) p[k] /= p.n;
  return p;
}

// How good a card is against an army with this profile (about -20 to 40).
function counterScore(id, prof) {
  if (!prof || !prof.n) return 0;
  const c = CARDS[id], t = cardTraits(id);
  let s = 0;
  // Shields block the front: hit from above instead; arrows bounce off.
  if (t.has('above') || t.has('pierce')) s += 35 * prof.shield;
  else if (c.dmg === 'arrow' || id === 'arrow_volley') s -= 25 * prof.shield;
  // Lots of little units or a swarm: area damage.
  if (t.has('area')) s += 35 * Math.max(prof.small, prof.swarm);
  // Big, expensive units: removal or a heavy hitter.
  if (t.has('removal')) s += 45 * prof.big;
  else if (t.has('hitter')) s += 20 * prof.big;
  // Lots of ranged units: shields and fast units get to them.
  if (t.has('shield')) s += 20 * prof.ranged;
  if (t.has('fast')) s += 15 * prof.ranged;
  // Mostly melee: ranged units pick them off on the way in.
  if (t.has('ranged')) s += 12 * (1 - prof.ranged);
  return s;
}

// ---------- planning ----------

// How much the bot wants to play a card right now (0 = not at all).
function botWant(S, pi, id) {
  const p = S.players[pi], foe = S.players[other(pi)], c = CARDS[id];
  let w;
  switch (id) {
    case 'bank_heist': w = 100; break;
    case 'bank_robbers': w = 95; break;
    case 'pillage': w = foe.coins > 0 ? 90 : 0; break;
    case 'harvest': w = 80; break;
    case 'quick_draw': w = p.coins >= 160 ? 70 : 0; break;
    case 'pocket_chicken_man': w = p.planTurns <= 3 ? 60 : 0; break;
    // Time Dilation: worth it when the opponent is holding a few cards.
    case 'time_dilation': w = foe.hand.length >= 3 ? 55 : 0; break;
    // Chickenification: buy it when the opponent already has a big unit out.
    // (Only one at a time: a second copy rarely gets used.)
    case 'chickenification': w = !p.battleCards.includes(id) && unitsOf(S, other(pi)).some(u => CARDS[u.id].cost >= 400) ? 75 : 0; break;
    // Social Pressure: worth it to throw away 2+ cards it can't afford.
    case 'social_pressure': w = botJunk(S, pi, id).length >= 2 && foe.hand.length >= 2 ? 50 : 0; break;
    // Head Count: money, best once the board has filled up.
    case 'head_count': w = S.units.length * ab(id).per >= 50 ? 95 : 0; break;
    // Transmutation: only with at least 2 of its own Peasants out.
    case 'transmutation': w = unitsOf(S, pi).filter(u => u.id === 'peasant').length >= 2 ? 90 : 0; break;
    // Wall: worth it against lots of arrows and bullets.
    case 'wall': w = unitsOf(S, other(pi)).filter(u => u.range > 1 && (u.dmg === 'arrow' || u.dmg === 'bullet')).length >= 2 ? 45 : 0; break;
    default:
      if (c.type === 'battle') w = 40 + c.cost / 20;
      else if (c.type === 'unit') w = 30 + c.cost / 20 + (c.rarity === 'legendary' ? 20 : 0);
      // Peasants are worth more with a Transmutation in hand.
      if (id === 'peasant' && p.hand.includes('transmutation')) w += 30;
      else w = 10;
  }
  // Countering what's on your side of the board, as strong as the bot is.
  if (w > 0 && (c.type === 'unit' || c.type === 'battle') && p.counter) {
    w += p.counter * counterScore(id, armyProfile(unitsOf(S, other(pi))));
  }
  return Math.max(0, w);
}

// Hand positions of cards the bot can't afford this round, for Social
// Pressure to throw away (never the Social Pressure itself).
function botJunk(S, pi, skipId) {
  const p = S.players[pi], left = p.coins - (CARDS[skipId] ? CARDS[skipId].cost : 0);
  let skipped = false;
  return p.hand.map((id, i) => ({ id, i })).filter(({ id }) => {
    if (id === skipId && !skipped) { skipped = true; return false; }
    return CARDS[id] && CARDS[id].cost > left;
  }).map(x => x.i);
}

// Chickenification goes on the most expensive enemy unit. It's already
// paid for by the battle, so anything worth 300+ coins will do (less with
// a higher counter strength).
function botChickenTarget(S, pi) {
  const min = 300 - 150 * (S.players[pi].counter || 0);
  return unitsOf(S, other(pi)).filter(u => CARDS[u.id].cost >= min)
    .sort((a, b) => CARDS[b.id].cost - CARDS[a.id].cost)[0];
}

// Where to put a unit: ranged ones at the back of the zone, melee at the
// front, nearer the middle rows.
function botSpot(S, pi, id) {
  const c = CARDS[id], spots = planTargets(S, pi, id);
  const ranged = c.range >= 3 || c.atk === 0;
  const front = pi === 1 ? zoneLeft(pi) : zoneLeft(pi) + ZONE_W - c.w;
  const back = pi === 1 ? BOARD_W - c.w : 0;
  const want = ranged ? back : front;
  const score = s => Math.abs(s.x - want) * 10 + Math.abs(s.y + c.h / 2 - BOARD_H / 2) + Math.random() * 3;
  return spots.sort((a, b) => score(a) - score(b))[0];
}

function botPlanStep(S, pi) {
  const p = S.players[pi];
  if (S.phase !== 'planning' || S.turn !== pi || p.done) return false;
  let best = null;
  p.hand.forEach((id, i) => {
    if (!canPlay(S, pi, i)) return;
    const w = botWant(S, pi, id);
    if (w > 0 && (!best || w + Math.random() * 10 > best.w)) best = { i, id, w };
  });
  if (!best) {
    // Nothing to play: pass for the round if nothing will ever be playable.
    if (p.deck.length === 0 || p.coins < 20) passPlanning(S, pi);
    return false;
  }
  let target = {};
  if (CARDS[best.id].type === 'unit') target = botSpot(S, pi, best.id);
  // A Wall goes in the middle rows, on the bot's own side of the gap.
  if (CARDS[best.id].place) {
    const spots = planTargets(S, pi, best.id), mid = pi === 1 ? BOARD_W - ZONE_W - 1 : ZONE_W;
    target = spots.sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid) + (Math.abs(a.y + 1.5 - BOARD_H / 2) - Math.abs(b.y + 1.5 - BOARD_H / 2)) / 4)[0];
  }
  // Social Pressure throws away the cards it can't afford.
  const discards = best.id === 'social_pressure' ? botJunk(S, pi, best.id).filter(k => k !== best.i) : [];
  return playCard(S, pi, best.i, target, discards);
}

// Which enemy to hit: a kill first; otherwise the biggest threat (lots of
// attack, not much health left, expensive).
function botTarget(S, u, targets) {
  const dmg = attackPower(S, u);
  const score = t => (t.hp <= dmg ? 100 + CARDS[t.id].cost / 50 : 0) + 3 * t.atk - 0.5 * t.hp + CARDS[t.id].cost / 100;
  return targets.slice().sort((a, b) => score(b) - score(a))[0];
}

// ---------- battle ----------

// The best spot to aim a battle card: the one that hits the most enemies
// (a kill counts extra). Returns null if it isn't worth it yet.
function botAim(S, pi, id) {
  const foe = S.players[other(pi)], mine = unitsOf(S, pi), theirs = unitsOf(S, other(pi));
  // Cards that aren't aimed: decide whether it's the right moment.
  // Chickenification: the most expensive enemy unit worth turning into a Chicken.
  if (id === 'chickenification') { const t = botChickenTarget(S, pi); return t ? { x: t.x, y: t.y } : null; }
  if (id === 'hands_of_fate') return !S.fate[pi] && mine.length >= 4 ? { x: 0, y: 0 } : null;
  if (id === 'cursed_sword') return !S.curse[other(pi)] && theirs.reduce((s, u) => s + u.atk, 0) >= 25 ? { x: 0, y: 0 } : null;
  // Holy Light: the spot that heals the most.
  if (id === 'holy_light') {
    let best = null;
    for (let x = 0; x < BOARD_W; x++) for (let y = 0; y < BOARD_H; y++) {
      const healed = new Set(cardArea(id, x, y).map(([a, b]) => unitAt(S, a, b)).filter(u => u && u.owner === pi));
      let score = 0;
      for (const u of healed) score += Math.min(ab(id).heal, u.maxHp - u.hp);
      if (!best || score > best.score) best = { x, y, score };
    }
    return best && best.score >= 10 ? best : null;
  }
  const dmg = ab(id).dmg;
  let best = null;
  for (let x = 0; x < BOARD_W; x++) for (let y = 0; y < BOARD_H; y++) {
    const hit = new Set();
    let empty = 0;
    for (const [a, b] of cardArea(id, x, y)) {
      const u = unitAt(S, a, b);
      if (u && u.owner !== pi) hit.add(u);
      else if (!u) empty++;
    }
    let score = 0;
    for (const u of hit) {
      if (guarded(S, u)) continue;   // a Dark Peasant stops battle cards
      const shielded = u.shield && id === 'arrow_volley';
      score += shielded ? 0 : (u.hp <= dmg ? 2 : 1);
    }
    if (id === 'chicken_bomb') score += empty * 0.2;
    if (!best || score > best.score) best = { x, y, score };
  }
  return best && best.score >= 2.5 ? best : null;
}

// The tile a unit should move to: melee units close in on the nearest
// enemy; ranged units step until something is in range, staying back.
function botMove(S, u) {
  const foes = unitsOf(S, other(u.owner));
  if (!foes.length) return null;
  const nearest = pos => Math.min(...foes.map(e => gap({ ...u, ...pos }, e)));
  const now = nearest({ x: u.x, y: u.y });
  let best = null, bestScore = Infinity;
  for (const key of moveTargets(S, u).keys()) {
    const [x, y] = key.split(',').map(Number);
    const d = nearest({ x, y });
    // Ranged units like to be just inside their range; melee units want 1.
    const score = u.range > 1 ? (d <= u.range ? -d : d * 3) : d;
    if (score < bestScore) { bestScore = score; best = { x, y, d }; }
  }
  const nowScore = u.range > 1 ? (now <= u.range ? -now : now * 3) : now;
  return best && bestScore < nowScore ? best : null;
}

function botBattleStep(S, pi) {
  if (S.phase !== 'battle' || S.turn !== pi) return false;
  const p = S.players[pi];

  // A battle card, if one is worth playing.
  if (canPlayBattle(S, pi)) {
    for (let i = 0; i < p.battleCards.length; i++) {
      const aim = botAim(S, pi, p.battleCards[i]);
      if (aim) return playBattleCard(S, pi, i, aim.x, aim.y);
    }
  }

  // Ranged units first, so melee units don't walk into their way.
  const mine = unitsOf(S, pi).filter(u => !u.botDone).sort((a, b) => b.range - a.range);
  for (const u of mine) {
    const targets = attackTargets(S, u);
    if (targets.length) return attack(S, u.uid, botTarget(S, u, targets).uid);
    if (u.moveLeft > 0 && u.atk > 0) {
      const to = botMove(S, u);
      if (to) return moveUnit(S, u.uid, to.x, to.y);
    }
    u.botDone = true;   // nothing more for this unit this turn
  }
  for (const u of unitsOf(S, pi)) delete u.botDone;
  return false;
}
