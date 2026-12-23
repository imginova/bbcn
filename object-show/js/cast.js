/* =====================================================================
   cast.js: making CONTESTANTS (the objects in a season), working out
   their strengths and weaknesses, how much they like each other at the
   start, and how well the computer plays a mini-game for them.

   A contestant is a plain object like:
     { id, name, object, sym, color, tags, stats: { str, spd, smt, cha, lck },
       pers, good: [kinds], bad: [kinds], quirk, catch, bio, isPlayer,
       alive, team, fans, haters, wins, timesUp, votesGot, elimEp, place, returned }
   The player is always contestant 0.
   ===================================================================== */

// Which mini-games an object is good and bad at, worked out from its traits
// (TAGS in data.js). Each trait adds +1 or -1 to some mini-games; the two
// highest totals above 0 are its strengths, the two lowest below 0 its weaknesses.
function kindsFor(tags) {
  const total = {};
  for (const tag of tags) {
    const kinds = TAGS[tag] ? TAGS[tag].kinds : {};
    for (const kind in kinds) total[kind] = (total[kind] || 0) + kinds[kind];
  }
  const score = kind => total[kind] || 0;
  const best = KIND_ORDER.slice().sort((a, b) => score(b) - score(a));
  return {
    good: best.filter(k => score(k) > 0).slice(0, 2),
    bad: best.slice().reverse().filter(k => score(k) < 0).slice(0, 2),
  };
}

// The numbers every contestant starts a season with (and gets back if the
// player starts a new season with the same design).
function freshShowStats(stats) {
  return {
    alive: true, team: null,
    fans: FANS_START + stats.cha * 4 + randInt(-5, 5),
    haters: HATERS_START + randInt(-4, 4),
    wins: 0, timesUp: 0, votesGot: 0, elimEp: null, place: null, returned: false,
  };
}

// A computer contestant made from one catalogue object. Its stats wobble by
// up to 1 each season, and it gets a random personality and catchphrase.
function makeContestant(obj, id) {
  const stats = {};
  for (const s of STATS) stats[s.id] = clamp(obj.stats[s.id] + randInt(-1, 1), STAT_MIN, STAT_MAX);
  const pers = pick(PERSONALITY_ORDER);
  const { good, bad } = kindsFor(obj.tags);
  return Object.assign({
    id, name: obj.name, object: obj.name, sym: obj.sym, color: obj.color, tags: obj.tags.slice(),
    stats, pers, good, bad, quirk: obj.quirk, catch: pick(CATCHPHRASES[pers]), bio: '', isPlayer: false,
  }, freshShowStats(stats));
}

// Makes a set of stats fit the point budget (STAT_BUDGET): while they add up
// to too much, the highest stat loses a point. Used for designs saved before
// the budget existed, so an old all-10s object still loads, just weaker.
function fitBudget(stats) {
  const out = {};
  for (const s of STATS) out[s.id] = clamp(Number(stats[s.id]) || 5, STAT_MIN, STAT_MAX);
  let total = STATS.reduce((sum, s) => sum + out[s.id], 0);
  while (total > STAT_BUDGET) {
    const top = STATS.reduce((a, b) => out[b.id] > out[a.id] ? b : a);
    out[top.id]--;
    total--;
  }
  return out;
}

// The player's contestant, from the design on the "Your object" screen (ME
// in screens.js). Unlike computer objects, the player picks their own
// strength and weakness instead of getting them from traits.
function playerContestant(me) {
  const stats = fitBudget(me.stats);
  return Object.assign({
    id: 0, name: me.name.trim() || 'You', object: me.object.trim() || 'Object', sym: firstChar(me.sym) || '★',
    color: me.color, tags: me.tags.slice(), stats, pers: me.pers,
    good: me.good ? [me.good] : [], bad: me.bad && me.bad !== me.good ? [me.bad] : [],
    quirk: '', catch: me.catch.trim(), bio: me.bio.trim(), isPlayer: true,
  }, freshShowStats(stats));
}

// Picks `count` different catalogue objects for a new cast, skipping any
// that share the player's name or symbol (so nobody gets confused).
function randomCastNames(count, me) {
  const sym = firstChar(me.sym);
  const name = me.name.trim().toLowerCase();
  return shuffle(OBJECTS.filter(o => o.sym !== sym && o.name.toLowerCase() !== name))
    .slice(0, count).map(o => o.name);
}

// One catalogue object that isn't already in the cast (for "swap" on setup).
function swapCastName(names, me) {
  const used = new Set(names);
  const sym = firstChar(me.sym);
  const free = OBJECTS.filter(o => !used.has(o.name) && o.sym !== sym && o.name.toLowerCase() !== me.name.trim().toLowerCase());
  return free.length ? pick(free).name : null;
}

// How much contestant `a` likes contestant `b` when the season starts,
// from -100 (enemies) to 100 (best friends). It is one-way: b can feel
// differently about a. Built from:
//   - shared traits (+6 each, up to +18)
//   - traits that clash or click (TAG_FEUDS)
//   - famous pairs like Lock and Key (PAIRS)
//   - personality (friendly objects like everyone a bit more)
//   - a random wobble
function startingRelation(a, b) {
  let v = gauss() * 10;
  const shared = a.tags.filter(t => b.tags.includes(t)).length;
  v += Math.min(18, shared * 6);
  for (const [t1, t2, amount] of TAG_FEUDS) {
    if ((a.tags.includes(t1) && b.tags.includes(t2)) || (a.tags.includes(t2) && b.tags.includes(t1))) v += amount;
  }
  for (const [n1, n2, amount] of PAIRS) {
    if ((a.object === n1 && b.object === n2) || (a.object === n2 && b.object === n1)) v += amount;
  }
  if (a.pers === 'friendly') v += 10;
  if (a.pers === 'hothead') v -= 5;
  if (a.pers === 'knowall' && b.pers === 'knowall') v -= 15;
  if (a.pers === 'dramatic' && b.pers === 'dramatic') v -= 10;
  return Math.round(clamp(v, -100, 100));
}

// Words for a relationship number (shown on cards and in the cast list).
function relLabel(v) {
  if (v >= 60) return 'Best friends';
  if (v >= 30) return 'Friends';
  if (v >= 10) return 'Friendly';
  if (v > -10) return 'Neutral';
  if (v > -30) return 'Not a fan';
  if (v > -60) return 'Dislikes';
  return 'Enemies';
}
// The CSS class that colors that label: green, plain or red.
const relClass = v => v >= 10 ? 'rel-good' : v > -10 ? 'rel-ok' : 'rel-bad';

// The stat a contestant really plays a mini-game with: the stat that game
// uses (the average, for a game that uses two), plus 2 if it's their
// strength, minus 2 if it's their weakness, minus HURT if one of those stats
// got hurt this episode, plus PRACTICE if they practiced for it (both from
// drama.js, and both only count in the episode they happened).
function effStat(c, kind) {
  const stats = KINDS[kind].stats;
  const now = S ? S.ep : -1;
  const base = stats.reduce((sum, id) => sum + c.stats[id], 0) / stats.length;
  return Math.round((base
    + (c.good.includes(kind) ? GOOD_BONUS : 0)
    - (c.bad.includes(kind) ? BAD_PENALTY : 0)
    - (c.hurt && c.hurt.ep === now && stats.includes(c.hurt.stat) ? HURT : 0)
    + (c.boost && c.boost.ep === now && stats.includes(c.boost.stat) ? PRACTICE : 0)) * 10) / 10;
}

// How much everyone else still in the game likes `c`, on average (-100 to 100).
function popularity(c) {
  const others = S ? alive().filter(o => o !== c) : [];
  return others.length ? others.reduce((sum, o) => sum + S.rel[o.id][c.id], 0) / others.length : 0;
}

// A score out of 100 for a contestant the computer plays for (see the
// SIM_ numbers in config.js). Luck nudges the random part up or down. In
// challenges where contestants deal with each other (`social` in KINDS),
// being liked helps (others go easy on you) and being disliked hurts.
function simScore(c, kind) {
  const luck = (c.stats.lck - 5) * 0.8;
  const liked = KINDS[kind].social ? popularity(c) * SOCIAL_SIM : 0;
  return Math.round(clamp(SIM_BASE + effStat(c, kind) * SIM_PER_STAT + gauss() * SIM_NOISE + luck + liked, 0, 100));
}

// All five stats added up: a rough "how strong is this object" number.
const statTotal = c => STATS.reduce((sum, s) => sum + c.stats[s.id], 0);

// How dangerous a contestant looks to the others (used when computer
// objects vote strategically late in the game): strong stats and many wins.
const threat = c => (statTotal(c) - 25) / 25 + c.wins * 0.2;
