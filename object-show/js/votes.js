/* =====================================================================
   votes.js: the three kinds of vote, and how every voter decides.

   Modes (picked on setup, and changeable before each vote):
     'save'    VOTE TO SAVE: viewers vote for who they want to keep.
               Fewest saves is eliminated. Only FANS count.
     'contest' CONTESTANT VOTE: the objects themselves vote someone out.
               Most votes is eliminated. Friendships, alliances and
               strategy decide it. You vote too.
     'viewer'  VIEWER VOTE TO ELIMINATE: viewers vote for who they want
               gone. Most votes is eliminated. Mostly HATERS count.

   The same modes also decide rejoins (who comes back) and the finale
   (who wins). For those, both viewer modes mean "viewers vote for the
   one they like"; a contestant vote means the objects decide (for the
   finale, the eliminated objects are the jury).

   runVote returns:
     { purpose, mode, counts: { id: votes }, ballots: [[voter, target]],
       order: [ids from least to most dramatic], result: id, tie }
   ===================================================================== */

const MODES = {
  save:    { name: 'Vote to save',          short: 'SAVE',    desc: 'Viewers vote to keep their favorites. Fewest saves goes home. Fans matter.' },
  contest: { name: 'Contestant vote',       short: 'CONTEST', desc: 'The objects vote someone out (you too). Friendships and alliances matter.' },
  viewer:  { name: 'Viewer vote to eliminate', short: 'VIEWER', desc: 'Viewers vote out who they can\'t stand. Most votes goes home. Haters matter.' },
};
const MODE_ORDER = Object.keys(MODES);

// Viewer votes FOR someone: grows with how much the viewers love them right
// now (fans plus recent moments, see viewers.js), with a random wobble.
function fanVotes(c) {
  return Math.max(1, Math.round(Math.pow(Math.max(1, viewerView(c).love), 1.15) * rand(0.75, 1.25) * VOTE_SCALE));
}
// Viewer votes AGAINST someone: mostly how much they're hated right now, plus
// a little for not being loved much.
function haterVotes(c) {
  const v = viewerView(c);
  const base = Math.pow(Math.max(1, v.hate), 1.15) + Math.max(0, 60 - v.love) * 0.6;
  return Math.max(1, Math.round(base * rand(0.75, 1.25) * VOTE_SCALE));
}

// How late in the season it is: 0 at the start, nearly 1 at the end. Strategic
// voters care more about threats later on.
const lateness = () => 1 - alive().length / S.settings.size;

// What one alliance plans to vote: the option its members like least,
// on average (never one of their own).
function allianceTarget(al, options) {
  const outsiders = options.filter(o => !al.members.includes(o));
  if (!outsiders.length) return null;
  const avg = id => al.members.reduce((sum, m) => sum + S.rel[m][id], 0) / al.members.length;
  return outsiders.sort((a, b) => avg(a) - avg(b))[0];
}

// One computer voter picks who to vote out. Each option gets a score and the
// highest score gets the vote:
//   - dislike (how much they DON'T like them), times their "heart"
//   - how big a threat they are, times their "brain", more so late in the game
//   - a big push toward their alliance's target, times their "loyalty"
//   - never their own alliance
//   - a random part, times their "chaos"
function aiVoteOut(v, options) {
  const p = PERSONALITIES[byId(v).pers];
  const al = allianceOf(v);
  const target = al ? allianceTarget(al, options) : null;
  let best = options[0], bestScore = -Infinity;
  const deal = S.pact && S.pact.ep === S.ep && S.pact.from === v ? S.pact : null;
  for (const t of options) {
    let s = -S.rel[v][t] * p.heart + threat(byId(t)) * p.brain * lateness() * 40 + gauss() * 12 * p.chaos;
    if (t === target) s += 35 * p.loyal;
    if (al && al.members.includes(t)) s -= 80;
    // A deal made with you (drama.js): they keep their word and go after their target.
    if (deal && t === PLAYER) s -= 100;
    if (deal && t === deal.target) s += 40;
    if (s > bestScore) { bestScore = s; best = t; }
  }
  return best;
}

// One computer voter picks who should come back (rejoin) or win (finale):
// mostly who they like, plus respect for wins.
function aiVoteFor(v, options, purpose) {
  const p = PERSONALITIES[byId(v).pers];
  const al = allianceOf(v);
  let best = options[0], bestScore = -Infinity;
  for (const t of options) {
    let s = S.rel[v][t] * p.heart + gauss() * 12 * p.chaos;
    if (purpose === 'win') s += byId(t).wins * 6;
    else s -= threat(byId(t)) * p.brain * 15; // a strategic voter would rather not bring back a threat
    if (al && al.members.includes(t)) s += 30 * p.loyal;
    if (s > bestScore) { bestScore = s; best = t; }
  }
  return best;
}

// purpose: 'out' (eliminate one), 'back' (one returns) or 'win' (crown one).
// options: the ids that can be picked. voterIds: who votes in a contestant
// vote. ballot: the player's own [PLAYER, target], or null.
function runVote(mode, purpose, options, voterIds, ballot) {
  const counts = {};
  options.forEach(id => { counts[id] = 0; });
  const ballots = [];
  let pickMost = true; // true: the most votes "wins" the result; false: the fewest does

  if (mode === 'contest') {
    for (const v of voterIds) {
      if (v === PLAYER && ballot) continue;
      const choices = options.filter(o => o !== v);
      if (!choices.length) continue;
      const t = purpose === 'out' ? aiVoteOut(v, choices) : aiVoteFor(v, choices, purpose);
      ballots.push([v, t]);
    }
    if (ballot) ballots.push(ballot);
    ballots.forEach(([, t]) => { counts[t]++; });
  } else if (purpose === 'out' && mode === 'save') {
    options.forEach(id => { counts[id] = fanVotes(byId(id)); });
    pickMost = false;
  } else if (purpose === 'out') {
    options.forEach(id => { counts[id] = haterVotes(byId(id)); });
  } else {
    // Rejoin or finale with viewers: they vote for the one they like.
    options.forEach(id => { counts[id] = Math.max(1, fanVotes(byId(id)) - Math.round(viewerView(byId(id)).hate * 3)); });
  }

  // Find the result. Ties are broken by the viewers: fewest fans goes home,
  // most fans comes back or wins.
  const value = id => counts[id];
  const extreme = pickMost ? Math.max(...options.map(value)) : Math.min(...options.map(value));
  const tied = options.filter(id => value(id) === extreme);
  const tieFans = id => byId(id).fans;
  const result = tied.length === 1 ? tied[0]
    : tied.sort((a, b) => purpose === 'out' ? tieFans(a) - tieFans(b) : tieFans(b) - tieFans(a))[0];

  // Reveal order: the most clear-cut first, the result last.
  const order = options.filter(id => id !== result)
    .sort((a, b) => pickMost ? value(a) - value(b) : value(b) - value(a));
  order.push(result);

  if (purpose === 'out') afterOutVote(mode, options, ballots, counts, result);
  return { purpose, mode, counts, ballots, order, result, tie: tied.length > 1 };
}

// Votes have consequences: anyone who survives a contestant vote remembers
// who voted against them, and voting out your own ally is a betrayal.
function afterOutVote(mode, options, ballots, counts, result) {
  options.forEach(id => { byId(id).votesGot += counts[id] && mode !== 'save' ? counts[id] : 0; });
  if (mode !== 'contest') return;
  for (const [v, t] of ballots) {
    if (t !== result) bump(t, v, -8);
    if (v === PLAYER) {
      const al = allianceOf(PLAYER);
      if (al && al.members.includes(t)) {
        bump(t, PLAYER, -30);
        al.members.forEach(m => { if (m !== t && m !== PLAYER) bump(m, PLAYER, -10); });
        recordMoment(me(), `voted against ally ${byId(t).name}`, 1, 7);
      }
      checkPact(t);
    }
  }
}
