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
