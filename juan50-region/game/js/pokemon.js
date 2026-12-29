// pokemon.js: what a single Pokemon is. Builds the species list from dex.js and data.js
// (with this region's stat and ability changes), works out stats at a level, EXP,
// which moves it can learn, and when it evolves.

const SPECIES = {};
const MEGA = {};        // keyed by Mega Stone name
const SPECIES_ORDER = [];
for (const [slug, name, dex, prev, min, learn, tm, megas] of DEX_ROWS) {
  const raw = RAW[RAW_SLUG[slug] || slug];
  const s = {
    slug, name, dex, prev, min, learn,
    tmKeys: tm.split("|"),
    types: TYPE_FIX[slug] || raw.types,
    stats: STAT_FIX[slug] ? STAT_FIX[slug](raw.stats) : raw.stats,
    abilities: ABILITY_FIX[slug]
      ? ABILITY_FIX[slug].map(a => ({ name: a.replace("*", ""), hidden: a.endsWith("*") }))
      : raw.abilities,
    megas: megas ? megas.split("|").map(m => { const [ms, item] = m.split(":"); return { slug: ms, item }; }) : [],
    meta: (typeof SPECIES_META !== "undefined" && SPECIES_META[RAW_SLUG[slug] || slug]) || {},
  };
  SPECIES[slug] = s;
  SPECIES_ORDER.push(slug);
  for (const m of s.megas) {
    const r = RAW[m.slug];
    MEGA[m.item] = {
      slug: m.slug, base: slug,
      name: "Mega " + name + (m.slug.endsWith("-x") ? " X" : m.slug.endsWith("-y") ? " Y" : m.slug.endsWith("-z") ? " Z" : ""),
      types: TYPE_FIX[m.slug] || r.types,
      stats: STAT_FIX[m.slug] ? STAT_FIX[m.slug](r.stats) : r.stats,
      ability: ABILITY_FIX[m.slug] ? ABILITY_FIX[m.slug][0] : r.abilities[0].name,
    };
  }
}

function ancestorsOf(slug) {
  const out = [];
  for (let s = slug; s; s = SPECIES[s].prev) out.push(s);
  return out;
}

// Level-up lists, parsed once (same format as the teambuilder: see learn.js).
const LEARNSETS = {};
for (const [id, text] of Object.entries(LEARN)) {
  LEARNSETS[id] = text.split(";").map(e => e.trim()).filter(Boolean).map(e => {
    let only = null, evo = null, level;
    const om = e.match(/^\[([^\]]+)\]/);
    if (om) { only = om[1].split(","); e = e.slice(om[0].length); }
    const head = e.match(/^(\S+)\s+(.*)$/);
    if (head[1].startsWith("@")) { evo = head[1].slice(1).split(","); level = Math.min(...evo.map(t => SPECIES[t].min)); }
    else level = parseInt(head[1], 10);
    return { level, only, evo, moves: head[2].split(",").map(m => m.trim()) };
  });
}

// Moves learned exactly when reaching `level` (or on evolving into `slug` when evolved is true).
function movesLearnedAt(slug, level, evolved) {
  const out = [];
  const anc = ancestorsOf(slug);
  for (const e of LEARNSETS[SPECIES[slug].learn]) {
    if (e.only && !e.only.includes(slug)) continue;
    if (e.evo) { if (evolved && e.evo.includes(slug)) out.push(...e.moves); continue; }
    if (e.level === level) out.push(...e.moves);
  }
  return out.filter(m => MOVES[m]);
}
// Every level-up move this species could know by `level` (for wild and trainer movesets).
function levelMovesUpTo(slug, level) {
  const anc = ancestorsOf(slug);
  const out = [];
  for (const e of LEARNSETS[SPECIES[slug].learn]) {
    if (e.only && !e.only.includes(slug)) continue;
    if (e.evo && !e.evo.some(t => anc.includes(t))) continue;
    if (!e.evo && e.level > level) continue;
    for (const m of e.moves) if (MOVES[m] && !out.includes(m)) out.push(m);
  }
  return out;
}
function canLearnTM(slug, move) {
  const sp = SPECIES[slug];
  return TMS.some(([, mv, who]) => mv === move && (who === "Every" || sp.tmKeys.some(k => who.includes(k))));
}
// Move tutors teach only the lines listed in TUTORS (maps.js), named by their last evolution
// the same way TMs are, so earlier evolutions can learn it too.
function canLearnTutor(slug, move) {
  const t = TUTORS[move];
  return !!t && SPECIES[slug].tmKeys.some(k => t.learners.includes(k));
}
// A TM's number for showing, like "TM050".
function tmLabel(move) {
  const e = TMS.find(t => t[1] === move);
  return e ? "TM" + String(e[0]).padStart(3, "0") : "TM";
}

// ---------- stats and EXP ----------
function calcStat(base, level, i) {
  const core = Math.floor((2 * base + IV) * level / 100);
  return i === 0 ? core + level + 10 : core + 5;
}
function statsOf(slug, level, megaItem) {
  const mg = megaItem && MEGA[megaItem] && MEGA[megaItem].base === slug ? MEGA[megaItem] : null;
  const base = mg ? mg.stats : SPECIES[slug].stats;
  // A Mega keeps the HP of its regular form.
  return base.map((b, i) => calcStat(i === 0 ? SPECIES[slug].stats[0] : b, level, i));
}
// Total EXP needed to be at `level`, by growth rate.
function expForLevel(slug, level) {
  const n = level, rate = SPECIES[slug].meta.growthRate || "medium";
  if (n <= 1) return 0;
  switch (rate) {
    case "fast": return Math.floor(4 * n ** 3 / 5);
    case "slow": return Math.floor(5 * n ** 3 / 4);
    case "medium-slow": return Math.max(0, Math.floor(6 / 5 * n ** 3 - 15 * n * n + 100 * n - 140));
    default: return n ** 3;
  }
}
// EXP for beating a Pokemon (older games' formula). Trainers give 50% more.
function expYield(foe, isTrainer) {
  const b = SPECIES[foe.slug].meta.baseExp || Math.round(SPECIES[foe.slug].stats.reduce((a, c) => a + c, 0) / 5);
  return Math.max(1, Math.floor(b * foe.level / 7 * (isTrainer ? 1.5 : 1)));
}

// ---------- making a Pokemon ----------
let monCounter = 0;
function createMon(slug, level, opts = {}) {
  const sp = SPECIES[slug];
  const gr = sp.meta.genderRate;
  const gender = opts.gender || (gr === -1 || gr === undefined ? "" : Math.random() * 8 < gr ? "F" : "M");
  const normal = sp.abilities.filter(a => !a.hidden);
  const ability = opts.ability || (normal.length ? normal[Math.floor(Math.random() * normal.length)] : sp.abilities[0]).name;
  const moveNames = (opts.moves && opts.moves.length ? opts.moves : levelMovesUpTo(slug, level).slice(-4)).filter(m => MOVES[m]);
  const mon = {
    id: "m" + Date.now().toString(36) + (monCounter++),
    slug, nick: "", level, exp: expForLevel(slug, level), gender, ability,
    item: opts.item || "", moves: moveNames.map(n => ({ name: n, pp: MOVES[n].pp, max: MOVES[n].pp })),
    hp: 0, status: "", sleep: 0, friendship: 70, rageFists: 0, recoil: 0, steps: 0,
  };
  mon.hp = statsOf(slug, level)[0];
  return mon;
}
const monName = m => m.nick || SPECIES[m.slug].name;
const maxHp = m => statsOf(m.slug, m.level)[0];
function healMon(m) { m.hp = maxHp(m); m.status = ""; m.sleep = 0; m.moves.forEach(x => { x.pp = x.max; }); }

// Gives EXP and returns what happened: level-ups, new moves to learn, evolutions to do.
// `cap` stops it at the level cap.
function gainExp(mon, amount, cap) {
  const events = [];
  if (mon.level >= cap) { events.push({ kind: "capped" }); return events; }
  mon.exp += amount;
  const capExp = expForLevel(mon.slug, cap);
  if (mon.exp >= capExp) mon.exp = capExp;
  while (mon.level < 100 && mon.exp >= expForLevel(mon.slug, mon.level + 1)) {
    const before = maxHp(mon);
    mon.level++;
    mon.hp += maxHp(mon) - before;
    mon.friendship = Math.min(255, mon.friendship + 4);
    events.push({ kind: "level", level: mon.level });
    for (const mv of movesLearnedAt(mon.slug, mon.level)) events.push({ kind: "learn", move: mv });
  }
  if (mon.level >= cap) events.push({ kind: "capped" });
  return events;
}

// Which evolution (if any) happens now. trigger: "level" after leveling, or an item name used on it.
function evolutionFor(mon, trigger) {
  const list = EVOLUTIONS[mon.slug] || [];
  const stats = statsOf(mon.slug, mon.level);
  for (const e of list) {
    if (e.gender && mon.gender !== e.gender) continue;
    if (trigger === "level") {
      if (e.level && mon.level >= e.level) {
        if (e.stat === "atk" && !(stats[1] > stats[2])) continue;
        if (e.stat === "def" && !(stats[2] > stats[1])) continue;
        if (e.stat === "even" && stats[1] !== stats[2]) continue;
        if (e.time) { const h = new Date().getHours(); const day = h >= 6 && h < 18; if ((e.time === "day") !== day) continue; }
        return e.to;
      }
      if (e.knows && mon.moves.some(m => m.name === e.knows)) return e.to;
      if (e.hold && mon.item === e.hold) return e.to;
      if (e.friendship && mon.friendship >= e.friendship) return e.to;
      if (e.rageFist && (mon.rageUses || 0) >= e.rageFist) return e.to;
      if (e.recoil && mon.recoil >= e.recoil) return e.to;
      if (e.steps && mon.steps >= e.steps) return e.to;
    } else if (e.item && e.item === trigger) return e.to;
  }
  return null;
}
// Changes the species, keeping HP damage the same, and returns moves learned on evolving.
function evolveMon(mon, to) {
  const lost = maxHp(mon) - mon.hp;
  const oldName = SPECIES[mon.slug].name;
  if (EVOLUTIONS[mon.slug] && EVOLUTIONS[mon.slug].some(e => e.to === to && e.hold)) mon.item = "";
  mon.slug = to;
  mon.hp = Math.max(1, maxHp(mon) - lost);
  const sp = SPECIES[to];
  if (!sp.abilities.some(a => a.name === mon.ability)) mon.ability = sp.abilities[0].name;
  return { oldName, newMoves: movesLearnedAt(to, mon.level, true) };
}
