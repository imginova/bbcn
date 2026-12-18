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

// Everything the viewers think about one object right now.
function viewerView(c) {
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
  if (v.underdog) parts.push('<span class="good">underdog</span>');
  if (v.boring) parts.push('<span class="bad">forgettable lately</span>');
  return parts.join(' · ') || '<span class="dim">Viewers don\'t have strong feelings.</span>';
}
