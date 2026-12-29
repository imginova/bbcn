// ai.js: how the other side picks its moves. Trainers work like Pokemon Run & Bun's AI:
// every move gets a score against every possible target, the highest score is used,
// and ties are picked at random. The numbers below copy that style; they aren't
// Run & Bun's exact values, which aren't published in full.
// Early trainers are dumber on purpose: "random" ones pick any move that does something,
// "sloppy" ones think but make mistakes, and "average" ones make small mistakes. Who gets
// which is set by `ai` in maps.js or, if that's left out, by AI_BY_BADGES in rules.js.
// Wild Pokemon just pick a random move.

// Does `a` move before `b` when `a` uses this move? (priority first, then Speed; Trick Room flips Speed)
function movesFirst(B, a, b, move) {
  const pa = (MOVES[move].priority || 0) + (abilityOf(a) === "Prankster" && MOVES[move].category === "Status" ? 1 : 0);
  if (pa > 0) return true;
  const sa = stat(B, a, "spe"), sb = stat(B, b, "spe");
  return B.field.trickRoom ? sa < sb : sa > sb;
}
function usableMoves(mon) {
  let list = mon.moves.filter(m => m.pp > 0 && MOVES[m.name]);
  if (mon.b.choice) list = list.filter(m => m.name === mon.b.choice);
  if (mon.b.encore > 0 && mon.b.encoreMove) list = list.filter(m => m.name === mon.b.encoreMove);
  if (mon.b.taunt > 0) list = list.filter(m => MOVES[m.name].category !== "Status");
  return list.length ? list : mon.moves.filter(m => MOVES[m.name]).slice(0, 1);
}
// The best damage any of `attacker`'s moves can do to `defender` (as a share of its HP).
function bestDamageShare(B, attacker, defender) {
  let best = 0;
  for (const mv of attacker.moves) {
    if (!MOVES[mv.name] || MOVES[mv.name].category === "Status") continue;
    const d = calcDamage(B, attacker, defender, mv.name, { ai: true, roll: 15 }).dmg;
    best = Math.max(best, d / Math.max(1, defender.hp));
  }
  return best;
}

function aiChoices(B) {
  const out = [];
  const side = B.sides[1];
  for (let k = 0; k < side.slots; k++) {
    const mon = slotMon(B, 1, k);
    if (!mon || mon.hp <= 0) { out.push(null); continue; }
    out.push(B.kind === "wild" ? wildChoice(B, mon, k) : trainerChoice(B, mon, k));
  }
  return out;
}
function wildChoice(B, mon, k) {
  const moves = usableMoves(mon);
  const mv = moves[rnd(moves.length)].name;
  const foes = allActive(B).filter(a => a.side === 0);
  const t = foes[rnd(foes.length)];
  return { type: "move", move: mv, target: t ? { side: 0, slot: t.slot } : null };
}

// How smart this trainer is, from dumbest to smartest: "random", "sloppy", "average" or "smart"
// (set with `ai` in maps.js).
function trainerSmarts(B) { return (B.trainer && B.trainer.ai) || "smart"; }

function trainerChoice(B, mon, k) {
  const pos = { side: 1, slot: k };
  const foes = allActive(B).filter(a => a.side === 0);
  const allyPos = allActive(B).find(a => a.side === 1 && a.slot !== k);
  const ally = allyPos ? allyPos.mon : null;
  const cands = [];
  for (const mv of usableMoves(mon)) {
    const name = mv.name, M = MOVES[name], m = meta(name);
    const tgtType = M.target;
    const single = !["all-opponents", "all-other-pokemon", "user", "users-field", "user-and-allies", "entire-field", "opponents-field", "ally", "all-allies", "user-or-ally"].includes(tgtType);
    const targets = single ? foes : [null];
    for (const t of targets) {
      let score, dmgMap = null;
      if (M.category !== "Status") {
        score = scoreDamaging(B, mon, name, t ? [t] : (tgtType === "all-other-pokemon" ? allActive(B).filter(a => !(a.side === 1 && a.slot === k)) : foes), foes);
        dmgMap = scoreDamaging.last;
      } else score = scoreStatus(B, mon, name, m, t, foes, ally);
      cands.push({ move: name, target: t ? { side: t.side, slot: t.slot } : null, score, _dmg: dmgMap });
    }
  }
  const smarts = trainerSmarts(B);
  // "random" trainers (the first ones you meet) pick any move that does something.
  if (smarts === "random") {
    const pool = cands.some(c => c.score > -10) ? cands.filter(c => c.score > -10) : cands;
    const pick = pool[rnd(pool.length)];
    return { type: "move", move: pick.move, target: pick.target, mega: false };
  }
  // "sloppy" trainers think, but a random 0-7 is added to every score, so they often pick a
  // worse move, and they only notice their strongest move half the time.
  if (smarts === "sloppy") cands.forEach(c => { c.score += rnd(8); });
  // "average" trainers (the middle level) only add a random 0-3, so they make smaller,
  // rarer mistakes, and they always notice their strongest move.
  if (smarts === "average") cands.forEach(c => { c.score += rnd(4); });
  // Highest-damage bonus: +6 (80% of the time) or +8 for the strongest move against each target.
  for (const f of foes) {
    if (smarts === "sloppy" && Math.random() < 0.5) continue;
    const dmgOf = c => c._dmg && c._dmg.get(f.mon) || 0;
    const mine = cands.filter(c => MOVES[c.move].category !== "Status" && (!c.target || (c.target.side === f.side && c.target.slot === f.slot)));
    const best = Math.max(0, ...mine.map(dmgOf));
    if (best > 0) mine.filter(c => dmgOf(c) === best).forEach(c => { c.score += Math.random() < 0.8 ? 6 : 8; });
  }
  let top = -Infinity, picks = [];
  for (const c of cands) {
    if (c.score > top) { top = c.score; picks = [c]; } else if (c.score === top) picks.push(c);
  }
  const pick = picks[rnd(picks.length)] || { move: usableMoves(mon)[0].name, target: foes[0] ? { side: 0, slot: foes[0].slot } : null };
  const canMega = !B.sides[1].megaUsed && MEGA[itemOf(mon)] && MEGA[itemOf(mon)].base === mon.slug;
  return { type: "move", move: pick.move, target: pick.target, mega: canMega };
}

// Damaging moves: kill bonuses, and penalties for hurting the partner or useless moves.
function scoreDamaging(B, mon, name, targets, foes) {
  let score = 0;
  const dmgMap = new Map();
  let anyFoe = false;
  for (const t of targets) {
    const spread = targets.length > 1;
    const { dmg, eff } = calcDamage(B, mon, t.mon, name, { ai: true, roll: rnd(16), spread });
    if (t.side === 1) { if (eff > 0 && dmg > 0 && !absorbsQuiet(t.mon, MOVES[name].type)) score -= 6; continue; }
    anyFoe = true;
    if (eff === 0 || absorbsQuiet(t.mon, moveType(B, mon, name))) { score -= 10; continue; }
    dmgMap.set(t.mon, dmg);
    if (dmg >= t.mon.hp) score += movesFirst(B, mon, t.mon, name) ? 6 : 3;
  }
  if (!anyFoe) score -= 20;
  if ((name === "Fake Out" || name === "First Impression")) score += mon.b.turns === 0 ? 9 : -20;
  if (RECHARGE.has(name) && ![...dmgMap].some(([m, d]) => d >= m.hp)) score -= 4;
  if (name === "Explosion" || name === "Self-Destruct" || name === "Memento") score += mon.hp < maxHp(mon) / 3 ? 2 : -10;
  if (name === "Sucker Punch" && mon.b.lastMove === "Sucker Punch") score -= 3;
  // Upper Hand fails unless the foe uses a priority attack, so only try it on foes that have one.
  const hasPriorityAttack = m => m.moves.some(x => MOVES[x.name].priority > 0 && MOVES[x.name].category !== "Status");
  if (name === "Upper Hand" && !targets.some(t => t.side === 0 && hasPriorityAttack(t.mon))) score -= 20;
  // Remember the damage so the highest-damage bonus can be given afterwards.
  const res = score;
  scoreDamaging.last = dmgMap;
  return res;
}
function absorbsQuiet(mon, type) {
  const ab = abilityOf(mon);
  return (type === "Water" && ab === "Water Absorb") || (type === "Electric" && (ab === "Volt Absorb" || ab === "Lightning Rod")) ||
    (type === "Fire" && ab === "Flash Fire") || (type === "Ground" && ab === "Levitate");
}

function scoreStatus(B, mon, name, m, t, foes, ally) {
  const hpShare = mon.hp / maxHp(mon);
  const side = B.sides[1];
  const threatened = foes.some(f => bestDamageShare(B, f.mon, mon) >= 1);
  const slowerThanFoes = foes.filter(f => stat(B, f.mon, "spe") > stat(B, mon, "spe")).length;
  if (PROTECT_MOVES.has(name)) {
    if (mon.b.protect > 0) return -20;
    let s = Math.random() < 0.3 ? 6 : 0;
    if (mon.status === "psn" || mon.status === "tox" || mon.b.seeded) s -= 2;
    if (B.kind !== "wild" && ally && foes.some(f => f.mon.b.turns === 0)) s += 1;
    return s;
  }
  switch (name) {
    case "Tailwind": return side.tailwind || !slowerThanFoes ? -20 : 9;
    case "Trick Room": return B.field.trickRoom || slowerThanFoes < foes.length ? -20 : 10;
    case "Follow Me": case "Rage Powder": return !ally || B.kind === "wild" ? -20 : (Math.random() < 0.5 ? 6 : 4);
    case "Helping Hand": return ally ? 5 : -20;
    case "Reflect": return side.reflect ? -20 : 7;
    case "Light Screen": return side.screen ? -20 : 7;
    case "Aurora Veil": return side.veil || B.field.weather !== "snow" ? -20 : 8;
    case "Wide Guard": return foes.some(f => f.mon.moves.some(x => MOVES[x.name] && ["all-opponents", "all-other-pokemon"].includes(MOVES[x.name].target) && MOVES[x.name].category !== "Status")) ? 6 : -5;
    case "Rain Dance": return B.field.weather === "rain" ? -20 : 6;
    case "Sunny Day": return B.field.weather === "sun" ? -20 : 6;
    case "Sandstorm": return B.field.weather === "sand" ? -20 : 5;
    case "Snowscape": return B.field.weather === "snow" ? -20 : 5;
    case "Electric Terrain": case "Grassy Terrain": case "Misty Terrain": case "Psychic Terrain": return B.field.terrain ? -20 : 6;
    case "Taunt": return t && !t.mon.b.taunt ? (t.mon.moves.some(x => MOVES[x.name] && MOVES[x.name].category === "Status") ? 6 : 2) : -20;
    case "Encore": return t && t.mon.b.lastMove && MOVES[t.mon.b.lastMove] && MOVES[t.mon.b.lastMove].category === "Status" ? 7 : -20;
    case "Haze": return foes.some(f => Object.values(f.mon.b.st).some(v => v > 0)) ? 7 : -20;
    case "Substitute": return mon.b.sub || hpShare < 0.5 ? -20 : 3;
    case "Belly Drum": return hpShare > 0.8 && !threatened ? 8 : -20;
    case "Revival Blessing": return side.party.some(p => p.hp <= 0) ? 9 : -20;
    case "Parting Shot": return 4;
    case "Healing Wish": case "Memento": return hpShare < 0.3 ? 5 : -20;
    case "Strength Sap": return hpShare < 0.6 ? 7 : -5;
    case "Heal Pulse": return ally && ally.hp / maxHp(ally) < 0.5 ? 7 : -20;
    case "Coaching": return ally ? 5 : -20;
  }
  if (m.cat === "heal") return hpShare < 0.5 ? 8 : hpShare < 0.7 ? 5 : -20;
  // Setup moves: good when healthy and not about to be knocked out.
  const selfBoost = m.stats && m.stats.length && m.stats.every(s => s[1] > 0) &&
    ["user", "users-field", "user-and-allies", "all-allies"].includes(MOVES[name].target);
  if (selfBoost) {
    const key = STAGE_NAME[m.stats[0][0]];
    if (mon.b.st[key] >= 2) return -20;
    return hpShare > 0.7 && !threatened ? 7 : 2;
  }
  // Status conditions
  if (m.cat === "ailment" && t) {
    const code = AILMENT_CODE[m.ail] || (name === "Toxic" ? "tox" : null);
    if (code && !canStatus(B, t.mon, code, mon)) return -20;
    if (abilityOf(mon) === "Prankster" && typesOf(t.mon).includes("Dark")) return -20;
    if (hasAbility(t.mon, "Good as Gold", mon)) return -20;
    if (name === "Thunder Wave") return effectiveness(B, mon, t.mon, name, "Electric") === 0 ? -20 : (stat(B, t.mon, "spe") > stat(B, mon, "spe") ? 7 : 5);
    if (name === "Will-O-Wisp") return rawStats(t.mon)[1] > rawStats(t.mon)[3] ? 7 : 4;
    if (code === "slp") return t.mon.b.yawn ? -20 : 8;
    if (code === "tox" || code === "psn") return 6;
    if (m.ail === "confusion") return t.mon.b.confused ? -20 : 4;
    if (m.ail === "leech-seed") return t.mon.b.seeded || typesOf(t.mon).includes("Grass") ? -20 : 5;
    if (m.ail === "yawn") return t.mon.status || t.mon.b.yawn ? -20 : 6;
    return 4;
  }
  // Lowering a foe's stats
  if (m.stats && m.stats.length && m.stats.every(s => s[1] < 0) && (t || foes.length)) return B.turn <= 2 ? 4 : 2;
  return 1;
}

// After a faint, which Pokemon comes in (Run & Bun style):
// one that moves first and can knock something out > one that can knock something out >
// one that moves first and hits hardest > the one that hits hardest.
function aiPickReplacement(B, s, bench) {
  const side = B.sides[s];
  if (B.kind === "wild" || !bench.length) return bench[0];
  // Random and sloppy trainers send the next one in line; average and smart ones pick the best.
  if (s === 1 && ["random", "sloppy"].includes(trainerSmarts(B))) return bench[0];
  const foes = allActive(B).filter(a => a.side !== s);
  let best = bench[0], bestScore = -1;
  for (const i of bench) {
    const mon = side.party[i];
    if (!mon.b) resetVolatile(mon);
    let sc = 0;
    for (const f of foes) {
      const share = bestDamageShare(B, mon, f.mon);
      const faster = stat(B, mon, "spe") > stat(B, f.mon, "spe");
      sc = Math.max(sc, share >= 1 ? (faster ? 5 : 4) : faster ? 3 + share / 10 : 2 + share / 10);
    }
    if (sc > bestScore || (sc === bestScore && Math.random() < 0.5)) { bestScore = sc; best = i; }
  }
  return best;
}
