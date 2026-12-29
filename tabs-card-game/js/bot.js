/* =====================================================================
   bot.js: the computer opponent.

   The bot uses the same rules as you (rules.js), one step at a time:
   botPlanStep and botBattleStep each make ONE move and return true, or
   return false when the bot wants to end its turn. The screen calls
   them with a short pause in between (BOT_STEP_MS) so you can watch.

   It isn't clever, on purpose: it grabs free money first, buys the
   priciest thing it can afford, puts ranged units at the back and
   melee units at the front, and in battle hits whatever it can kill.
   ===================================================================== */

// ---------- planning ----------

// How much the bot wants to play a card right now (0 = not at all).
function botWant(S, pi, id) {
  const p = S.players[pi], foe = S.players[other(pi)], c = CARDS[id];
  switch (id) {
    case 'bank_heist': return 100;
    case 'bank_robbers': return 95;
    case 'pillage': return foe.coins > 0 ? 90 : 0;
    case 'harvest': return 80;
    case 'quick_draw': return p.coins >= 160 ? 70 : 0;
    case 'pocket_chicken_man': return p.planTurns <= 3 ? 60 : 0;
    case 'chickenification': return botChickenTarget(S, pi) ? 85 : 0;
    case 'social_pressure': return 0;   // too fiddly for the bot; it never plays it
  }
  if (c.type === 'battle') return 40 + c.cost / 20;
  if (c.type === 'unit') return 30 + c.cost / 20 + (c.rarity === 'legendary' ? 20 : 0);
  return 10;
}

// Chickenification is only worth it on something expensive.
function botChickenTarget(S, pi) {
  return unitsOf(S, other(pi)).filter(u => CARDS[u.id].cost >= 500)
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
  if (best.id === 'chickenification') target = { uid: botChickenTarget(S, pi).uid };
  return playCard(S, pi, best.i, target);
}

// ---------- battle ----------

// The best spot to aim a battle card: the one that hits the most enemies
// (a kill counts extra). Returns null if it isn't worth it yet.
function botAim(S, pi, id) {
  const dmg = { arrow_volley: 10, fireball: 15, chicken_bomb: 5 }[id];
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
    if (targets.length) {
      const dmg = attackPower(S, u);
      const t = targets.slice().sort((a, b) => (a.hp <= dmg ? -100 : 0) + a.hp - ((b.hp <= dmg ? -100 : 0) + b.hp))[0];
      return attack(S, u.uid, t.uid);
    }
    if (u.moveLeft > 0 && u.atk > 0) {
      const to = botMove(S, u);
      if (to) return moveUnit(S, u.uid, to.x, to.y);
    }
    u.botDone = true;   // nothing more for this unit this turn
  }
  for (const u of unitsOf(S, pi)) delete u.botDone;
  return false;
}
