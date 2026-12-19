/* =====================================================================
   season.js: the RULES of a season. It holds the season state `S` and
   moves it from step to step: episode recap and social time, the
   challenge, its results, the elimination, rejoins, and the finale.
   It also runs the "background" simulation while the player is out
   (fast-forward), and saves the season after every step.

   It never draws anything: screens.js reads S and draws it.

   S.phase says which step the season is on:
     'social'   recap + your social actions        -> 'intro'
     'intro'    the host explains the challenge    -> (mini-game) -> 'results'
     'results'  challenge scores                   -> 'elim'
     'elim'     who's up + which kind of vote      -> 'ballot' or 'reveal'
     'ballot'   you cast your vote                 -> 'reveal'
     'reveal'   the votes are read out             -> next episode
     'ff'       you're out: episodes run by themselves
     'rejoin'   eliminated objects fight to come back
     'returned' someone climbed back out of the bin
     'finale'   the final two                      -> 'reveal' -> 'done'
     'done'     season over, final standings
   ===================================================================== */

let S = null;          // the season being played (null on the title screen)
const PLAYER = 0;      // the player is always contestant 0

// Short ways to read the season.
const me = () => S.cast[PLAYER];
const alive = () => S.cast.filter(c => c.alive);
const out = () => S.cast.filter(c => !c.alive);
const byId = id => S.cast[id];
const teamsActive = () => S.settings.format === 'teams' && !S.merged;
const allianceOf = id => S.alliances.find(a => a.members.includes(id)) || null;

// A contestant's name as colored HTML, used in every sentence the game writes.
// The player's own name is escaped because they typed it.
function nm(c) {
  return `<b class="o-${c.color}${c.isPlayer ? ' is-me' : ''}"><span class="nsym">${esc(c.sym)}</span>${esc(c.name)}</b>`;
}

// Changes how `a` feels about `b`, kept between -100 and 100.
function bump(a, b, amount) {
  S.rel[a][b] = Math.round(clamp(S.rel[a][b] + amount, -100, 100));
}

function save() { if (S) store.set('season', S); }

// ---------------------------------------------------------------------
// Starting a season
// ---------------------------------------------------------------------

// The alive-counts at which a rejoin episode happens: 1 rejoin halfway,
// 2 rejoins at about two thirds and one third of the cast.
function rejoinPoints(settings) {
  const n = settings.size;
  const raw = settings.rejoins === 2 ? [n * 0.66, n * 0.33] : settings.rejoins === 1 ? [n * 0.5] : [];
  return raw.map(v => Math.max(4, Math.round(v))).filter((v, i, list) => v < n && (i === 0 || v < list[i - 1]));
}

function newSeason(settings, design, castNames) {
  const cast = [playerContestant(design)];
  for (const name of castNames) cast.push(makeContestant(OBJECTS.find(o => o.name === name), cast.length));
  S = {
    v: 1, settings: Object.assign({}, settings, { size: cast.length }),
    cast, rel: cast.map(a => cast.map(b => a === b ? 0 : startingRelation(a, b))),
    ep: 0, phase: 'social', teams: [], merged: settings.format !== 'teams',
    alliances: [], history: [], usedTitles: [], rejoinAt: [], rejoinIdx: 0, outOrder: [],
    lastKind: null, invite: null, cur: null, winner: null,
  };
  S.rejoinAt = rejoinPoints(S.settings);
  if (settings.format === 'teams') {
    // Teams are formed by walking to a team base (teamform.js) before episode 1.
    // makeTeams names them and deals everyone out, in case that's skipped.
    makeTeams();
    S.cur = { type: 'teamform', title: 'Pick Your Team' };
    S.phase = 'teamform';
    save();
    return;
  }
  beginEpisode();
}

// Deals everyone into teams like cards (so team sizes differ by at most one)
// and gives each team a random silly name.
function makeTeams() {
  // 'auto' picks about one team per TEAM_AUTO_SIZE objects (see config.js).
  const size = S.cast.length;
  const want = S.settings.teamCount === 'auto' ? teamCountAuto(size) : Number(S.settings.teamCount) || TEAM_COUNT_MIN;
  const count = clamp(want, TEAM_COUNT_MIN, teamCountMax(size));
  const adj = shuffle(TEAM_ADJ), noun = shuffle(TEAM_NOUN);
  S.teams = [];
  for (let i = 0; i < count; i++) S.teams.push({ name: `Team ${adj[i]} ${noun[i]}`, color: TEAM_COLORS[i] });
  shuffle(S.cast).forEach((c, i) => { c.team = i % count; });
}

// How well a team gets along: the average of how every member feels about
// every other member, turned into a bonus or penalty of up to
// TEAM_SPIRIT_MAX points (see config.js).
function teamSpirit(members) {
  let sum = 0, n = 0;
  for (const a of members) for (const b of members) if (a !== b) { sum += S.rel[a.id][b.id]; n++; }
  return n ? Math.round(clamp(sum / n * TEAM_SPIRIT, -TEAM_SPIRIT_MAX, TEAM_SPIRIT_MAX)) : 0;
}

// ---------------------------------------------------------------------
// The flow from one step to the next
// ---------------------------------------------------------------------

// Called after every elimination or rejoin: decides what comes next.
function nextStep() {
  if (alive().length <= 2) return startFinale();
  if (rejoinDue()) return startRejoin();
  beginEpisode();
}

const rejoinDue = () => S.rejoinIdx < S.rejoinAt.length && alive().length <= S.rejoinAt[S.rejoinIdx] && out().length > 0;

// Starts a normal episode: picks its title and challenge, lets the
// computer objects be social, and writes the recap.
function beginEpisode() {
  S.ep++;
  // Lines saved from last episode's vote (a deal kept or broken) come first.
  const news = (S.carry || []).slice();
  S.carry = [];
  if (S.pact && S.pact.ep < S.ep) S.pact = null; // an old deal runs out
  checkMerge(news);
  shuffleTeams(news);
  // Computer objects use tokens (tokens.js), and a Revenge Token kicks in.
  news.unshift(...aiTokensBeforeEpisode());
  if (S.revenge && S.revenge.ep === S.ep && byId(S.revenge.target).alive) {
    news.unshift(`${nm(byId(S.revenge.from))} used a ${tokenName('revenge')}: ${byId(S.revenge.target).isPlayer ? '<b class="bad">YOU are</b>' : nm(byId(S.revenge.target)) + ' is'} automatically up for elimination this episode!`);
  }
  // Sticking to the same one or two objects gets noticed (viewers.js).
  const circle = checkCircles();
  if (circle) news.unshift(circle);
  aiSocial(news);
  const kind = nextKind();
  S.cur = { type: 'ep', title: pickTitle(), kind, news, actionsLeft: me().alive ? ACTIONS_PER_EP : 0, actionLog: [] };
  // The off-screen part of the episode (drama.js).
  S.cur.events = randomEvents();
  S.cur.confessionals = makeConfessionals();
  S.cur.encounter = me().alive ? makeEncounter() : null;
  S.phase = me().alive ? 'social' : 'ff';
  save();
}

// The next challenge, from a shuffled DECK of every challenge (on request: no
// repeats): a season plays each one once before any comes back. When the
// deck runs out it's reshuffled, never starting with the one just played.
// (Seasons saved before the deck existed get one on their next episode.)
function nextKind() {
  if (!S.deck || !S.deck.length) {
    S.deck = shuffle(KIND_ORDER);
    if (S.deck[0] === S.lastKind && S.deck.length > 1) S.deck.push(S.deck.shift());
  }
  const kind = S.deck.shift();
  S.lastKind = kind;
  return kind;
}

function pickTitle() {
  let free = EP_TITLES.filter(t => !S.usedTitles.includes(t));
  if (!free.length) { S.usedTitles = []; free = EP_TITLES; }
  const t = pick(free);
  S.usedTitles.push(t);
  return t;
}

// Sometimes (TEAM_SHUFFLE_CHANCE, from episode 3 on, before the merge) the
// host shuffles everyone into new teams (on request: "sometimes the teams
// will shuffle"). The teams keep their names and colors.
function shuffleTeams(news) {
  if (!teamsActive() || S.ep < 3 || !chance(TEAM_SHUFFLE_CHANCE)) return;
  shuffle(alive()).forEach((c, i) => { c.team = i % S.teams.length; });
  const t = me().alive ? S.teams[me().team] : null;
  news.unshift(`<b class="hl">TEAM SHUFFLE!</b> ${HOST.name} mixed up all the teams.${t ? ` You're now on <span class="o-${t.color}">${esc(t.name)}</span>.` : ''}`);
}

// When the team-forming walk is over (teamform.js): on to episode 1.
function finishTeamform() {
  beginEpisode();
}

// Teams merge when few enough objects are left, or when fewer than two
// teams still have anyone on them.
function checkMerge(news) {
  if (!teamsActive()) return;
  const live = alive();
  const teamsLeft = new Set(live.map(c => c.team)).size;
  if (live.length <= S.settings.mergeAt || teamsLeft < 2) {
    S.merged = true;
    live.forEach(c => { c.team = null; });
    news.unshift('<b class="hl">THE TEAMS HAVE MERGED!</b> From now on it\'s every object for itself.');
  }
}

// ----- After the challenge -----

// Called with everyone's scores ({ id: score }), whether the player played
// the mini-game or the computer made them up. Works out the ranking, who
// won and who is up for elimination.
function finishChallenge(scores) {
  const c = S.cur;
  // A Win Token (tokens.js) puts you in first place, whatever you scored.
  if (c.type === 'ep') {
    c.winTokens = alive().filter(o => tokenActive(o, 'win')).map(o => o.id);
    c.winTokens.forEach(id => { if (scores[id] !== undefined) scores[id] = 100; });
  }
  c.scores = scores;
  c.ranking = Object.keys(scores).map(Number).sort((a, b) => scores[b] - scores[a] || (c.winTokens || []).includes(b) - (c.winTokens || []).includes(a));
  if (c.type === 'rejoin') { S.phase = 'results'; save(); return; }

  const winner = byId(c.ranking[0]);
  winner.wins++;
  // Viewers barely care who wins challenges: they vote on personality (see
  // viewers.js). A win is only a small moment, and losing isn't one at all.
  winner.fans += 1;
  recordMoment(winner, `won ${KINDS[c.kind].name}`, CHALLENGE_LOVE, 0);
  // First place earns a random token (tokens.js).
  c.tokenWon = giveToken(winner);

  if (teamsActive()) {
    // Team score = the average of its members' scores, plus TEAM SPIRIT: a
    // team whose members like each other plays better together, and a team
    // full of enemies worse. The lowest team loses and everyone on it is up
    // for elimination.
    c.teamSpirit = S.teams.map((t, i) => teamSpirit(alive().filter(o => o.team === i)));
    c.teamScores = S.teams.map((t, i) => {
      const ids = c.ranking.filter(id => byId(id).team === i);
      return ids.length ? Math.round(ids.reduce((sum, id) => sum + scores[id], 0) / ids.length + c.teamSpirit[i]) : null;
    });
    const live = c.teamScores.map((s, i) => i).filter(i => c.teamScores[i] !== null);
    live.sort((a, b) => c.teamScores[b] - c.teamScores[a]);
    c.winTeam = live[0];
    c.loseTeam = live[live.length - 1];
    c.nominees = c.ranking.filter(id => byId(id).team === c.loseTeam);
  } else {
    const up = Math.min(S.settings.up, c.ranking.length - 1);
    c.nominees = c.ranking.slice(-up);
  }
  // Anyone who used a Win Token can't be up; a Revenge Token target always is.
  (c.winTokens || []).forEach(id => { if (c.nominees.includes(id)) makeSafe(id); });
  if (S.revenge && S.revenge.ep === S.ep) {
    const t = S.revenge.target;
    if (byId(t).alive && !c.nominees.includes(t) && scores[t] !== undefined) { c.nominees.push(t); c.revengeUp = t; }
    S.revenge = null;
  }
  c.nominees.forEach(id => { byId(id).timesUp++; });
  c.mode = S.settings.mode;
  S.phase = 'results';
  save();
}

// Who may vote in a contestant vote: before the merge only the losing team,
// after it everyone still in.
function voters() {
  const live = alive();
  return teamsActive() ? live.filter(c => c.team === S.cur.loseTeam).map(c => c.id) : live.map(c => c.id);
}

// Can the player vote in the current vote?
function playerVotes() {
  const c = S.cur, mode = c.mode;
  if (mode !== 'contest') return false;
  if (c.type === 'ep') return me().alive && voters().includes(PLAYER) && c.nominees.some(id => id !== PLAYER);
  if (c.type === 'rejoin') return me().alive;
  if (c.type === 'finale') return !me().alive;
  return false;
}

// Runs the vote for the current step (see votes.js), using the player's
// ballot if they cast one, and moves on to the reveal.
function runCurrentVote(ballot) {
  const c = S.cur;
  if (c.type === 'ep') {
    aiTokensBeforeVote(); // Immunity, Shields, Swap Votes, Double Votes (tokens.js)
    c.vote = c.nominees.length === 1
      ? { purpose: 'out', mode: c.mode, counts: {}, order: c.nominees.slice(), result: c.nominees[0], auto: true, ballots: [] }
      : runVote(c.mode, 'out', c.nominees, voters(), ballot);
  } else if (c.type === 'rejoin') {
    c.vote = runVote(c.mode, 'back', c.cands, alive().map(o => o.id), ballot);
  } else if (c.type === 'finale') {
    c.vote = runVote(c.mode, 'win', c.finalists, out().map(o => o.id), ballot);
  }
  // Likes & dislikes: the most-liked one wins a prize token.
  if (c.vote.prize !== null && c.vote.prize !== undefined) c.vote.prizeToken = giveToken(byId(c.vote.prize));
  c.revealed = 0;
  S.phase = 'reveal';
  save();
}

// Called when the reveal has finished and the player presses on.
function afterReveal() {
  const c = S.cur;
  if (c.type === 'ep') {
    eliminate(c.vote.result);
    aiRevenge(byId(c.vote.result));
    nextStep();
  } else if (c.type === 'rejoin') {
    bringBack(c.vote.result);
  } else if (c.type === 'finale') {
    crown(c.vote.result);
  }
}

// Sends an object to the Recycle Bin.
function eliminate(id) {
  const c = byId(id);
  c.alive = false;
  c.elimEp = S.ep;
  // The order objects went out in decides final places (see crown). A
  // rejoiner who goes out again moves to the end of this list.
  S.outOrder = (S.outOrder || []).filter(o => o !== id).concat(id);
  // Survivors of the vote get a little sympathy from the viewers.
  S.cur.nominees.filter(n => n !== id).forEach(n => { byId(n).fans += 2; recordMoment(byId(n), 'survived the vote', 3, 0); });
  // An alliance of one isn't an alliance.
  const al = allianceOf(id);
  if (al) {
    al.members = al.members.filter(m => m !== id);
    if (al.members.length < 2) S.alliances = S.alliances.filter(a => a !== al);
  }
  if (S.invite && S.invite.from === id) S.invite = null;
  S.history.push({ ep: S.ep, title: S.cur.title, kind: S.cur.kind, winner: S.cur.ranking[0], out: id, mode: S.cur.mode });
}

// ---------------------------------------------------------------------
// Rejoins
// ---------------------------------------------------------------------

function startRejoin() {
  S.rejoinIdx++;
  let how = S.settings.rejoinType;
  if (how === 'random') how = pick(['challenge', 'vote']);
  S.cur = { type: 'rejoin', title: 'Back From the Bin', how, kind: how === 'challenge' ? nextKind() : null, cands: out().map(c => c.id), mode: S.settings.mode };
  S.phase = 'rejoin';
  save();
}

// The rejoin challenge's winner comes back (called from the results screen).
function rejoinChallengeDone() {
  bringBack(S.cur.ranking[0]);
}

function bringBack(id) {
  const c = byId(id);
  c.alive = true;
  c.returned = true;
  c.elimEp = null;
  S.outOrder = (S.outOrder || []).filter(o => o !== id);
  c.fans += 5;
  recordMoment(c, `came back from ${BIN}`, 6, 1);
  if (teamsActive()) {
    // Join the smallest team.
    const sizes = S.teams.map((t, i) => alive().filter(o => o.team === i).length);
    c.team = sizes.indexOf(Math.min(...sizes));
  } else c.team = null;
  S.cur.returner = id;
  S.phase = 'returned';
  save();
}

// ---------------------------------------------------------------------
// The finale
// ---------------------------------------------------------------------

function startFinale() {
  S.cur = { type: 'finale', title: 'The Finale', finalists: alive().map(c => c.id), mode: S.settings.mode };
  S.phase = 'finale';
  save();
}

function crown(id) {
  S.winner = id;
  // Places: winner 1st, the other finalist 2nd, then whoever went out last
  // is 3rd, and so on back to the first one eliminated.
  byId(id).place = 1;
  S.cur.finalists.filter(f => f !== id).forEach(f => { byId(f).place = 2; });
  (S.outOrder || []).slice().reverse().forEach((o, i) => { byId(o).place = 3 + i; });
  S.phase = 'done';
  // Keep a small record of seasons played across visits.
  const rec = store.get('records', { seasons: 0, wins: 0, best: null });
  rec.seasons++;
  if (id === PLAYER) rec.wins++;
  if (rec.best === null || me().place < rec.best) rec.best = me().place;
  store.set('records', rec);
  save();
}

// ---------------------------------------------------------------------
// Fast-forward: the player is out, so whole episodes run by themselves
// ---------------------------------------------------------------------

// Plays the current episode with no player input and returns a one-line
// summary for the fast-forward log. Stops (returns null) at steps that need
// the player: a rejoin or the finale.
function autoEpisode() {
  if (S.phase !== 'ff') return null;
  const c = S.cur;
  const scores = {};
  alive().forEach(o => { scores[o.id] = simScore(o, c.kind); });
  finishChallenge(scores);
  runCurrentVote(null);
  const gone = byId(c.vote.result);
  let line = `<span class="ff-ep">EP ${S.ep}</span> ${esc(c.title)}: ${nm(byId(c.ranking[0]))} won ${KINDS[c.kind].name}`;
  if (c.loseTeam !== undefined && c.teamScores) line += `, ${esc(S.teams[c.loseTeam].name)} lost`;
  line += `. ${nm(gone)} was sent to ${BIN}.`;
  const news = c.news.slice(0, 2).concat(c.tokenNews || []);
  eliminate(gone.id);
  aiRevenge(gone);
  nextStep();
  return { line, news };
}

// ---------------------------------------------------------------------
// Social time: what the computer objects do between challenges
// ---------------------------------------------------------------------

// Picks one key from { key: weight }; bigger weights are picked more often.
function weighted(weights) {
  let total = 0;
  for (const k in weights) total += weights[k];
  let r = Math.random() * total;
  for (const k in weights) { r -= weights[k]; if (r <= 0) return k; }
  return Object.keys(weights)[0];
}

function aiSocial(news) {
  const live = alive();
  const mine = [], lines = [];
  for (const c of live) {
    if (c.isPlayer || !chance(AI_ACTION_CHANCE)) continue;
    const p = PERSONALITIES[c.pers];
    const act = weighted({ talk: p.talk, drama: p.drama, ally: allianceOf(c.id) ? p.ally * 0.4 : p.ally, campaign: p.campaign });
    const others = live.filter(o => o !== c);
    if (!others.length) break;
    let line = null, aboutMe = false;

    if (act === 'talk') {
      // Talk to someone they already like, usually.
      const t = pick(shuffle(others).slice(0, 4).sort((a, b) => S.rel[c.id][b.id] - S.rel[c.id][a.id]).slice(0, 2));
      const gain = Math.round(rand(5, 12) * p.talkGain);
      bump(c.id, t.id, gain); bump(t.id, c.id, gain);
      noteAction(c, 'talk', t.id);
      line = `${nm(c)} and ${nm(t)} bonded over ${pick(TALK_TOPICS)}.`;
      aboutMe = t.isPlayer;
    } else if (act === 'drama') {
      // Pick on whoever they like least out of a few.
      const t = shuffle(others).slice(0, 4).sort((a, b) => S.rel[c.id][a.id] - S.rel[c.id][b.id])[0];
      bump(t.id, c.id, -18); bump(c.id, t.id, -8);
      c.fans += 3; c.haters += 5;
      recordMoment(c, `started drama with ${t.name}`, 3, 6);
      recordMoment(t, `got picked on by ${c.name}`, 3, 0);
      noteAction(c, 'drama', t.id);
      line = `${nm(c)} started drama with ${t.isPlayer ? '<b class="hl">YOU</b>' : nm(t)}: ${esc(pick(INSULTS))}`;
      aboutMe = t.isPlayer;
    } else if (act === 'ally') {
      const r = aiAlly(c);
      if (r) { line = r.line; aboutMe = r.aboutMe; noteAction(c, 'ally', null); }
    } else {
      c.fans += randInt(3, 6) + Math.round(c.stats.cha * 0.5);
      recordMoment(c, 'begged for votes', 3, 1);
      noteAction(c, 'campaign', null);
      if (chance(0.4)) line = `${nm(c)} posted a "vote for me" video. It got a lot of views.`;
    }
    if (line) (aboutMe ? mine : lines).push(line);
  }
  news.push(...mine, ...shuffle(lines).slice(0, NEWS_SHOWN));
}

// A computer object tries to start or grow an alliance with its best friend.
// If that best friend is the player, the player gets an invitation instead.
function aiAlly(c) {
  const mineAl = allianceOf(c.id);
  const live = alive().filter(o => o !== c && !(mineAl && mineAl.members.includes(o.id)));
  const friend = live.sort((a, b) => S.rel[c.id][b.id] - S.rel[c.id][a.id])[0];
  if (!friend || S.rel[c.id][friend.id] < 25) return null;
  if (friend.isPlayer) {
    if (S.invite || (mineAl && allianceOf(PLAYER))) return null;
    S.invite = { from: c.id };
    return { line: `${nm(c)} wants to form an alliance with <b class="hl">YOU</b>.`, aboutMe: true };
  }
  if (S.rel[friend.id][c.id] < 10) return null;
  const theirAl = allianceOf(friend.id);
  if (mineAl) {
    if (theirAl || mineAl.members.length >= ALLIANCE_MAX) return null;
    mineAl.members.push(friend.id);
    return { line: `${nm(friend)} joined ${nm(c)}'s alliance, <i>${esc(mineAl.name)}</i>.`, aboutMe: false };
  }
  if (theirAl) {
    if (theirAl.members.length >= ALLIANCE_MAX || theirAl.members.includes(PLAYER)) return null;
    theirAl.members.push(c.id);
    return { line: `${nm(c)} joined <i>${esc(theirAl.name)}</i>.`, aboutMe: false };
  }
  const al = newAlliance([c.id, friend.id]);
  return { line: `${nm(c)} and ${nm(friend)} formed an alliance: <i>${esc(al.name)}</i>.`, aboutMe: false };
}

function newAlliance(members) {
  const used = S.alliances.map(a => a.name);
  const name = pick(ALLIANCE_NAMES.filter(n => !used.includes(n))) || `Alliance ${S.alliances.length + 1}`;
  const al = { name, members };
  S.alliances.push(al);
  return al;
}

// ---------------------------------------------------------------------
// Social time: the player's actions
// ---------------------------------------------------------------------
// Each returns one sentence (HTML) saying what happened.

// Saying something to someone (the dialogue choices, DIALOGUE in data.js).
// `key` is which kind of line; `about` is who you gossip about. How much they
// like you more depends on the line, their personality (REACTIONS), your
// Charm, and a bit of luck. Returns the little conversation as HTML.
function actSay(t, key, about) {
  const p = me(), d = DIALOGUE[key];
  const fill = text => text.replace('{topic}', pick(TALK_TOPICS)).replace('{object}', t.object.toLowerCase())
    .replace('{about}', about ? about.name : 'them');
  const said = key === 'joke' ? pick(JOKES) : fill(pick(d.you));
  const convo = reply => `You to ${nm(t)}: "${esc(said)}"<br>${nm(t)}: ${reply}`;
  const pts = n => n > 0 ? ` <span class="up">+${n}</span>` : n < 0 ? ` <span class="down">${n}</span>` : '';

  // Apologizing only does something if they're actually mad at you.
  if (key === 'apologize') {
    const r = S.rel[t.id][PLAYER];
    if (r >= 0) { bump(t.id, PLAYER, 1); return convo('"Apologize for what? We\'re good!"') + pts(1); }
    const gain = Math.round(12 + p.stats.cha * 1.2 + gauss() * 3);
    if (chance(0.55 + p.stats.cha * 0.04)) {
      bump(t.id, PLAYER, gain);
      recordMoment(p, `apologized to ${t.name}`, 3, 0);
      return convo('"...Okay. Apology accepted."') + pts(gain);
    }
    bump(t.id, PLAYER, -3);
    return convo('"Too little, too late."') + pts(-3);
  }

  // Gossip backfires if they like the one you're gossiping about.
  if (key === 'gossip' && about && S.rel[t.id][about.id] >= 30) {
    bump(t.id, PLAYER, -10);
    return convo(`"Hey! ${esc(about.name)} is my friend!"`) + pts(-10);
  }

  // Did it land at all? Charm and Luck help; a flop is just awkward.
  if (!chance(0.75 + (p.stats.cha - 5) * 0.03 + (p.stats.lck - 5) * 0.015)) {
    bump(t.id, PLAYER, -4);
    return convo(`${pick(REPLIES.meh)} <span class="dim">(it got awkward)</span>`) + pts(-4);
  }
  const mult = (REACTIONS[t.pers] || {})[key] ?? 1;
  let gain = Math.round(d.base * mult * (0.8 + p.stats.cha * 0.04) + gauss() * 2);
  if (mult < 0) gain = Math.min(-2, gain);
  else gain = Math.max(1, gain);
  if (key === 'gossip' && about && S.rel[t.id][about.id] <= -20) gain += 5; // they love hearing it
  bump(t.id, PLAYER, gain);
  const reply = pick(mult >= 1.4 ? REPLIES.love : mult >= 0.9 ? REPLIES.like : mult > 0 ? REPLIES.meh : REPLIES.hate);
  let extra = '';

  // Their close friends warm up to you a little too.
  if (gain > 0) alive().forEach(f => { if (!f.isPlayer && f !== t && S.rel[f.id][t.id] >= 40) bump(f.id, PLAYER, 2); });
  // The cameras are always rolling: how you treat people is what viewers remember most.
  if (key === 'joke' && mult >= 0.9) recordMoment(p, 'cracked everyone up', 3, 0);
  if (key === 'compliment') recordMoment(p, `was sweet to ${t.name}`, 2, 0);
  if (key === 'gossip' && about) recordMoment(p, `gossiped about ${about.name}`, 1, 3);
  if (key === 'strategy') {
    // They tell you who they'd vote out right now (the truth).
    const options = alive().filter(o => o !== t).map(o => o.id);
    const target = options.length ? byId(aiVoteOut(t.id, options)) : null;
    if (target) extra = `<br><span class="dim">${nm(t)} says they'd vote for</span> ${target.isPlayer ? '<b class="bad">YOU</b>' : nm(target)}.`;
  }
  if (key === 'gossip' && about && chance(0.25)) {
    bump(about.id, PLAYER, -12);
    extra = `<br><span class="bad">Uh oh: ${nm(about)} overheard you.</span> <span class="down">-12</span>`;
  }
  if (key === 'brag') {
    p.fans += 3;
    recordMoment(p, 'bragged on camera', 1, 2);
    extra = ' <span class="up">+3 fans</span>';
  }
  return convo(reply) + pts(gain) + extra;
}

function actAlly(t) {
  const p = me();
  const mine = allianceOf(PLAYER), theirs = allianceOf(t.id);
  if (mine && mine === theirs) return `${nm(t)} is already in your alliance.`;
  if (mine && mine.members.length >= ALLIANCE_MAX) return `Your alliance is full (${ALLIANCE_MAX} members).`;
  // Needs them to like you enough; Charm and Luck lower the bar, and pulling
  // them away from another alliance raises it.
  const need = 30 - p.stats.cha * 2 - (p.stats.lck - 5) + (theirs ? 20 : 0);
  if (S.rel[t.id][PLAYER] + gauss() * 8 < need) {
    bump(t.id, PLAYER, -5);
    return `${nm(t)} turned you down: "I need to think about it..." <span class="down">-5</span>`;
  }
  if (mine) {
    if (theirs) { theirs.members = theirs.members.filter(m => m !== t.id); if (theirs.members.length < 2) S.alliances = S.alliances.filter(a => a !== theirs); }
    mine.members.push(t.id);
    return `${nm(t)} joined your alliance, <i>${esc(mine.name)}</i>!`;
  }
  if (theirs && theirs.members.length < ALLIANCE_MAX) {
    theirs.members.push(PLAYER);
    return `${nm(t)} welcomed you into <i>${esc(theirs.name)}</i>!`;
  }
  if (theirs) { theirs.members = theirs.members.filter(m => m !== t.id); if (theirs.members.length < 2) S.alliances = S.alliances.filter(a => a !== theirs); }
  const al = newAlliance([PLAYER, t.id]);
  return `You and ${nm(t)} formed an alliance: <i>${esc(al.name)}</i>!`;
}

function actDrama(t) {
  const p = me();
  bump(t.id, PLAYER, -25);
  // Their friends take their side; their enemies take yours.
  alive().forEach(o => {
    if (o.isPlayer || o === t) return;
    if (S.rel[o.id][t.id] >= 40) bump(o.id, PLAYER, -6);
    else if (S.rel[o.id][t.id] <= -30) bump(o.id, PLAYER, 5);
  });
  const fans = Math.round(5 + p.stats.cha * 0.6);
  p.fans += fans;
  p.haters += 9;
  recordMoment(p, `started drama with ${t.name}`, 3, 6);
  recordMoment(t, `got picked on by ${p.name}`, 3, 0);
  return `You started drama with ${nm(t)}: ${esc(pick(INSULTS))} The viewers ate it up. <span class="up">+${fans} fans</span> <span class="down">+9 haters</span>`;
}

function actCampaign() {
  const p = me();
  const fans = Math.max(2, Math.round(6 + p.stats.cha * 1.2 + gauss() * 2));
  p.fans += fans;
  p.haters += 1;
  recordMoment(p, 'begged for votes', 3, 1);
  return `You posted a "vote for me" video. <span class="up">+${fans} fans</span> (and one new hater)`;
}

function actLeave() {
  const al = allianceOf(PLAYER);
  if (!al) return '';
  al.members = al.members.filter(m => m !== PLAYER);
  al.members.forEach(m => bump(m, PLAYER, -15));
  if (al.members.length < 2) S.alliances = S.alliances.filter(a => a !== al);
  recordMoment(me(), `walked out on ${al.name}`, 1, 3);
  return `You left <i>${esc(al.name)}</i>. Your old allies feel betrayed. <span class="down">-15</span>`;
}

function answerInvite(yes) {
  const from = byId(S.invite.from);
  S.invite = null;
  if (!from.alive) return '';
  if (!yes) { bump(from.id, PLAYER, -8); return `You turned down ${nm(from)}'s alliance. <span class="down">-8</span>`; }
  const mine = allianceOf(PLAYER), theirs = allianceOf(from.id);
  if (mine && mine.members.length < ALLIANCE_MAX && !theirs) { mine.members.push(from.id); return `${nm(from)} joined your alliance, <i>${esc(mine.name)}</i>!`; }
  if (!mine && theirs && theirs.members.length < ALLIANCE_MAX) { theirs.members.push(PLAYER); return `You joined ${nm(from)}'s alliance, <i>${esc(theirs.name)}</i>!`; }
  if (!mine && !theirs) { const al = newAlliance([PLAYER, from.id]); return `You and ${nm(from)} formed an alliance: <i>${esc(al.name)}</i>!`; }
  return `It didn't work out: one of your alliances is full.`;
}

// Runs one player action, uses up one of this episode's actions and saves.
// `extra` is the dialogue line's kind (for 'say') and who it's about.
function doAction(type, targetId, extra = {}) {
  const t = targetId === undefined ? null : byId(targetId);
  let line = '';
  if (type === 'say') line = actSay(t, extra.key, extra.about === undefined ? null : byId(extra.about));
  else if (type === 'ally') line = actAlly(t);
  else if (type === 'drama') line = actDrama(t);
  else if (type === 'campaign') line = actCampaign();
  if (!line) return;
  // Doing the same thing too often bores the viewers (viewers.js).
  const bored = noteAction(me(), type === 'say' ? 'say:' + extra.key : type, targetId);
  if (bored) line += `<br><span class="bad">The viewers are getting tired of this. +${bored} haters</span>`;
  S.cur.actionLog.push(line);
  S.cur.actionsLeft--;
  save();
}

// Free actions (they don't use up a turn).
function doFreeAction(type) {
  const line = type === 'leave' ? actLeave() : answerInvite(type === 'accept');
  if (line) S.cur.actionLog.push(line);
  save();
}
