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
     'likes'   LIKES & DISLIKES (like BFDIA): viewers like or dislike
               everyone who's up. Most dislikes is eliminated, and the
               most-liked one wins a PRIZE: a random token (tokens.js).

   Tokens can change a vote (tokens.js): a Shield cuts the votes against
   you, a Double Vote counts twice, and a Swap Vote trades your votes
   with another nominee's.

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
  likes:   { name: 'Likes & dislikes',      short: 'LIKES',   desc: 'Viewers like or dislike each one (BFDIA style). Most dislikes goes home; most likes wins a prize token!' },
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
  let likes = null;    // likes per object, in the likes & dislikes vote
  let pickMost = true; // true: the most votes "wins" the result; false: the fewest does
  const shielded = id => tokenActive(byId(id), 'shield');

  if (mode === 'contest') {
    for (const v of voterIds) {
      if (v === PLAYER && ballot) continue;
      const choices = options.filter(o => o !== v);
      if (!choices.length) continue;
      const t = purpose === 'out' ? aiVoteOut(v, choices) : aiVoteFor(v, choices, purpose);
      ballots.push([v, t]);
    }
    if (ballot) ballots.push(ballot);
    // A Double Vote token makes that voter's ballot count twice.
    ballots.forEach(([v, t]) => { counts[t] += tokenActive(byId(v), 'double') ? 2 : 1; });
    if (purpose === 'out') options.forEach(id => { if (shielded(id)) counts[id] = Math.floor(counts[id] * 2 / 3); });
  } else if (mode === 'likes') {
    // Every viewer either likes or dislikes each one: likes come from love,
    // dislikes from hate. Out: most dislikes. Back / win: most likes.
    likes = {};
    options.forEach(id => { likes[id] = fanVotes(byId(id)); });
    if (purpose === 'out') {
      options.forEach(id => { counts[id] = Math.round(haterVotes(byId(id)) * (shielded(id) ? 2 / 3 : 1)); });
    } else options.forEach(id => { counts[id] = likes[id]; });
  } else if (purpose === 'out' && mode === 'save') {
    options.forEach(id => { counts[id] = Math.round(fanVotes(byId(id)) * (shielded(id) ? 1.5 : 1)); });
    pickMost = false;
  } else if (purpose === 'out') {
    options.forEach(id => { counts[id] = Math.round(haterVotes(byId(id)) * (shielded(id) ? 2 / 3 : 1)); });
  } else {
    // Rejoin or finale with viewers: they vote for the one they like.
    options.forEach(id => { counts[id] = Math.max(1, fanVotes(byId(id)) - Math.round(viewerView(byId(id)).hate * 3)); });
  }

  // A Swap Vote token: two nominees trade their vote counts before the reveal.
  const swap = purpose === 'out' && S.cur && S.cur.swapVote;
  if (swap && options.includes(swap[0]) && options.includes(swap[1])) {
    [counts[swap[0]], counts[swap[1]]] = [counts[swap[1]], counts[swap[0]]];
    if (likes) [likes[swap[0]], likes[swap[1]]] = [likes[swap[1]], likes[swap[0]]];
  }

  // Find the result. Ties are broken by the viewers: fewest fans (or likes)
  // goes home, most comes back or wins.
  const value = id => counts[id];
  const extreme = pickMost ? Math.max(...options.map(value)) : Math.min(...options.map(value));
  const tied = options.filter(id => value(id) === extreme);
  const tieFans = id => likes ? likes[id] : byId(id).fans;
  const result = tied.length === 1 ? tied[0]
    : tied.sort((a, b) => purpose === 'out' ? tieFans(a) - tieFans(b) : tieFans(b) - tieFans(a))[0];

  // Reveal order: the most clear-cut first, the result last.
  const order = options.filter(id => id !== result)
    .sort((a, b) => pickMost ? value(a) - value(b) : value(b) - value(a));
  order.push(result);

  // Likes & dislikes: the most-liked one (not the one going home) wins a prize.
  let prize = null;
  if (likes && purpose === 'out') {
    const keep = options.filter(id => id !== result);
    if (keep.length) prize = keep.sort((a, b) => likes[b] - likes[a])[0];
  }

  if (purpose === 'out') afterOutVote(mode, options, ballots, counts, result);
  return { purpose, mode, counts, likes, prize, ballots, order, result, tie: tied.length > 1, swapped: swap || null };
}

// Votes have consequences: anyone who survives a contestant vote remembers
// who voted against them, and voting out your own ally is a betrayal.
function afterOutVote(mode, options, ballots, counts, result) {
  options.forEach(id => { byId(id).votesGot += counts[id] && mode !== 'save' && mode !== 'likes' ? counts[id] : 0; });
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
