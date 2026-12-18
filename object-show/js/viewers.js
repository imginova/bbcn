/* =====================================================================
   viewers.js: what the VIEWERS at home think, for the two viewer votes.

   Viewers vote mostly on PERSONALITY, not on challenge results: every
   personality starts with its own love and hate (VIEWER_APPEAL in
   data.js; dramatic objects are loved AND hated), and Charm adds love.
   Every object also has long-term FANS and HATERS (see config.js). On
   top of that, the viewers remember MOMENTS, mostly about how objects
   BEHAVE (a challenge win is only a small one): starting
   drama, getting pranked, getting hurt, breaking a deal, apologizing...
   Each moment has some "love" and some "hate" (a villain moment can
   have both!). Recent moments count most and fade a little every
   episode (MOMENT_FADE), so a big moment right before a vote matters a
   lot, and an old one is mostly forgotten.

   Two more things viewers notice:
     - BORING: an object with no moments for a while gets a few extra
       votes against it ("who even is that?").
     - UNDERDOG: an object that keeps being up for elimination without
       ever winning gets sympathy.

   viewerView(c) adds it all up; votes.js turns it into vote counts, and
   viewerReasons(c) explains it on the reveal screen.
   ===================================================================== */

// Remembers a moment for an object. `love` and `hate` are small numbers
// (about 1 to 8); only the newest MOMENT_KEEP moments are kept.
function recordMoment(c, what, love, hate) {
  if (!S || !c) return;
  c.moments = (c.moments || []).concat({ ep: S.ep, what, love, hate }).slice(-MOMENT_KEEP);
}

// How much a moment still counts: 1 this episode, then less each episode.
const momentFade = m => Math.pow(MOMENT_FADE, Math.max(0, S.ep - m.ep));

// Everything the viewers think about one object right now: what they think
// of it on its own (viewerBase), plus fans sent its way by popular friends
// (friendBoost).
function viewerView(c) {
  const v = viewerBase(c);
  const boost = friendBoost(c);
  v.love += boost.love;
  v.pals = boost.pals;
  return v;
}

// What the viewers think of an object on its own.
function viewerBase(c) {
  const moments = c.moments || [];
  // Personality first: who they ARE (VIEWER_APPEAL) and how charming they are.
  const appeal = VIEWER_APPEAL[c.pers] || [12, 8];
  let love = c.fans + appeal[0] + c.stats.cha * CHARM_LOVE, hate = c.haters + appeal[1];
  for (const m of moments) {
    love += m.love * momentFade(m) * MOMENT_WEIGHT;
    hate += m.hate * momentFade(m) * MOMENT_WEIGHT;
  }
  const boring = S.ep > 2 && !moments.some(m => S.ep - m.ep <= 2);
  if (boring) { love *= 0.85; hate += BORING_HATE; }
  const underdog = c.wins === 0 && c.timesUp >= 2;
  if (underdog) love += UNDERDOG_LOVE * c.timesUp;
  return { love, hate, boring, underdog };
}

// ---------------------------------------------------------------------
// Popular friends (on request): hang out with someone the viewers love,
// and some of their fans start rooting for you too.
// ---------------------------------------------------------------------

// The friendly moves that count as hanging out with someone.
const FRIENDLY_ACTS = ['talk', 'ally', 'say:smalltalk', 'say:compliment', 'say:joke', 'say:advice', 'say:strategy', 'say:apologize'];

// Everyone `c` was friendly with in the last few episodes who likes them
// back and is still in the game.
function palsOf(c) {
  const recent = (c.acts || []).filter(a => a.target !== null && S.ep - a.ep <= PAL_EPS && FRIENDLY_ACTS.includes(a.type));
  return [...new Set(recent.map(a => a.target))].map(byId)
    .filter(f => f && f.alive && f !== c && S.rel[f.id][c.id] >= PAL_LIKE);
}

// How much love an object gets from its popular pals: each pal shares
// PAL_SHARE of how much the viewers love THEM, the full share if they're
// not up for elimination themselves and less (PAL_UP) if they are, because
// their fans are busy saving them. Kept under PAL_MAX in all.
function friendBoost(c) {
  const up = S.cur && S.cur.type === 'ep' && S.cur.nominees ? S.cur.nominees : [];
  let love = 0;
  const pals = palsOf(c).map(f => {
    const share = viewerBase(f).love * PAL_SHARE * (up.includes(f.id) ? PAL_UP : 1);
    love += share;
    return { c: f, share, up: up.includes(f.id) };
  }).sort((a, b) => b.share - a.share);
  return { love: Math.min(love, PAL_MAX), pals };
}

// The viewers' favorites right now: the top quarter of everyone still in, by
// how much the viewers love them. Shown in the "With:" list so you know who
// to be seen with. Returns a Set of ids.
function fanFavorites() {
  const loves = alive().map(o => ({ id: o.id, love: viewerBase(o).love })).sort((a, b) => b.love - a.love);
  return new Set(loves.slice(0, Math.max(1, Math.floor(loves.length / 4))).map(x => x.id));
}

// ---------------------------------------------------------------------
// Doing the same thing over and over, and sticking to a small circle
// ---------------------------------------------------------------------

// How a repeated move reads in "keeps ___" (player moves are 'say:<line>').
const ACT_LABELS = {
  campaign: 'begging for votes', drama: 'starting drama', ally: 'asking for alliances', talk: 'chatting',
  'say:smalltalk': 'making small talk', 'say:compliment': 'handing out compliments', 'say:joke': 'telling jokes',
  'say:advice': 'asking for advice', 'say:strategy': 'talking strategy', 'say:gossip': 'gossiping',
  'say:apologize': 'apologizing', 'say:brag': 'bragging',
};

// Remembers a move (and who it was aimed at). If it's the same move as too
// many of the last few, viewers get bored: returns how many haters it earned.
function noteAction(c, type, targetId) {
  c.acts = (c.acts || []).concat({ ep: S.ep, type, target: targetId === undefined ? null : targetId }).slice(-ACTS_KEEP);
  // Small talk is just being friendly: it never bores the viewers. (It still
  // counts as hanging out with someone, for checkCircles below.)
  if (REPEAT_FREE.includes(type)) return 0;
  const same = c.acts.slice(-REPEAT_WINDOW).filter(a => a.type === type).length;
  if (same < REPEAT_LIMIT) return 0;
  const haters = REPEAT_HATERS * (same - REPEAT_LIMIT + 1);
  c.haters += haters;
  const what = `keeps ${ACT_LABELS[type] || 'doing the same thing'}`;
  if (!(c.moments || []).some(m => m.ep === S.ep && m.what === what)) recordMoment(c, what, 0, 3);
  return haters;
}

// At the start of each episode: anyone whose recent moves all went to the
// same one or two objects gets haters ("they only hang out with each other").
// Returns a recap line if it's you.
function checkCircles() {
  let line = null;
  for (const c of alive()) {
    const acts = (c.acts || []).filter(a => a.target !== null && S.ep - a.ep <= CLIQUE_EPS);
    if (acts.length < CLIQUE_MIN_ACTS) continue;
    const people = [...new Set(acts.map(a => a.target))].map(byId);
    if (people.length > CLIQUE_MAX_PEOPLE) continue;
    c.haters += CLIQUE_HATERS;
    const names = people.map(p => p.name).join(' and ');
    recordMoment(c, `only hangs out with ${names}`, 0, 3);
    if (c.isPlayer) line = `Viewers say <b class="hl">YOU</b> only ever hang out with ${people.map(nm).join(' and ')}. Talk to more people! <span class="down">+${CLIQUE_HATERS} haters</span>`;
  }
  return line;
}

// A short "why" for the reveal screen and the contestant card, like
// "Loved: won Bullseye · Hated: started drama with Rock".
function viewerReasons(c) {
  const moments = c.moments || [];
  const top = (key, n) => moments.filter(m => m[key] > 0)
    .sort((a, b) => b[key] * momentFade(b) - a[key] * momentFade(a))
    .filter(m => m[key] * momentFade(m) >= 2).slice(0, n).map(m => esc(m.what)); // skip tiny or faded ones
  const v = viewerView(c), parts = [];
  const appeal = VIEWER_APPEAL[c.pers];
  if (appeal) {
    const cls = appeal[0] - appeal[1] >= 8 ? 'good' : appeal[0] - appeal[1] <= -4 ? 'bad' : 'hl';
    parts.push(`<span class="${cls}">${PERSONALITIES[c.pers].name}:</span> ${esc(appeal[2])}`);
  }
  const loved = top('love', 2), hated = top('hate', 2);
  if (loved.length) parts.push(`<span class="good">Loved:</span> ${loved.join(', ')}`);
  if (hated.length) parts.push(`<span class="bad">Hated:</span> ${hated.join(', ')}`);
  const pals = (v.pals || []).filter(p => p.share >= 2).slice(0, 3);
  if (pals.length) parts.push(`<span class="good">Fans of friends:</span> ${pals.map(p => esc(p.c.name) + (p.up ? ' <span class="dim">(also up)</span>' : '')).join(', ')}`);
  if (v.underdog) parts.push('<span class="good">underdog</span>');
  if (v.boring) parts.push('<span class="bad">forgettable lately</span>');
  return parts.join(' · ') || '<span class="dim">Viewers don\'t have strong feelings.</span>';
}
