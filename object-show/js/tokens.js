/* =====================================================================
   tokens.js: TOKENS, the prizes you can win.

   Whoever comes FIRST in a challenge gets a random token, and so does the
   most-liked object in a Likes & dislikes vote. Each token is used once.
   Computer objects get them too, and use them by themselves.

   `when` says when a token can be used:
     'social'  between challenges (the social screen)
     'up'      when you're up for elimination, before the vote
     'ballot'  when you cast a contestant vote
     'out'     while you're in the Recycle Bin
     'gone'    right when you're eliminated

   A token that changes one vote or challenge is switched on for this
   episode only: c.active[key] = the episode number (see tokenActive).
   ===================================================================== */

const TOKENS = {
  win:      { name: 'Win Token',      when: 'social', desc: 'Use before a challenge: you automatically come first (and can\'t be up for elimination).' },
  immunity: { name: 'Immunity Token', when: 'up',     desc: 'Use when you\'re up for elimination: you\'re safe this time.' },
  shield:   { name: 'Shield',         when: 'up',     desc: 'Use when you\'re up: a third fewer votes against you (or half again as many saves).' },
  swapvote: { name: 'Swap Vote',      when: 'up',     desc: 'Use when you\'re up: trade your votes with another object who\'s up.' },
  double:   { name: 'Double Vote',    when: 'ballot', desc: 'Your contestant vote counts twice.' },
  spy:      { name: 'Spy Glass',      when: 'social', desc: 'See who every object would vote out right now.' },
  swap:     { name: 'Swap Token',     when: 'social', desc: 'Before the merge: move yourself to any other team.' },
  disband:  { name: 'Disband Token',  when: 'social', desc: 'Break up any alliance.' },
  rejoin:   { name: 'Rejoin Token',   when: 'out',    desc: 'While you\'re in the Recycle Bin: climb straight back into the game.' },
  revenge:  { name: 'Revenge Token',  when: 'gone',   desc: 'When you\'re eliminated: pick someone who\'s automatically up for elimination next episode.' },
};
const TOKEN_ORDER = Object.keys(TOKENS);

const hasToken = (c, key) => (c.tokens || []).includes(key);
const tokenActive = (c, key) => !!(c && c.active && c.active[key] === S.ep);
const tokenName = key => `<b class="token">${TOKENS[key].name}</b>`;

// Gives a random token and returns which one.
function giveToken(c) {
  const key = pick(TOKEN_ORDER);
  c.tokens = (c.tokens || []).concat(key);
  return key;
}

// Uses up one token. `on` switches it on for this episode.
function spendToken(c, key, on) {
  const i = (c.tokens || []).indexOf(key);
  if (i < 0) return false;
  c.tokens.splice(i, 1);
  if (on) c.active = Object.assign(c.active || {}, { [key]: S.ep });
  return true;
}

// Things that happened with tokens this episode, for the screens to show.
function tokenNews(line) {
  if (S.cur) S.cur.tokenNews = (S.cur.tokenNews || []).concat(line);
}

// ---------------------------------------------------------------------
// The player's tokens (called from input.js; each returns a line or '')
// ---------------------------------------------------------------------

function useWin() {
  if (!spendToken(me(), 'win', true)) return '';
  return `You used your ${tokenName('win')}. You'll come first in today's challenge!`;
}

// The Spy Glass shows, for everyone still in, who they'd vote out right now.
function useSpy() {
  if (!spendToken(me(), 'spy')) return '';
  const live = alive();
  const plans = live.filter(o => !o.isPlayer).map(o => [o, byId(aiVoteOut(o.id, live.filter(x => x !== o).map(x => x.id)))]);
  const onYou = plans.filter(([, t]) => t.isPlayer).map(([o]) => nm(o));
  S.cur.spy = plans.map(([o, t]) => `${nm(o)} → ${t.isPlayer ? '<b class="bad">YOU</b>' : nm(t)}`);
  return `You looked through the ${tokenName('spy')}. ` + (onYou.length ? `<span class="bad">Planning to vote for you: ${onYou.join(', ')}</span>` : '<span class="good">Nobody is planning to vote for you right now.</span>');
}

function useSwapTeam(team) {
  const p = me();
  if (!teamsActive() || team === p.team || !S.teams[team] || !spendToken(p, 'swap')) return '';
  p.team = team;
  return `You used your ${tokenName('swap')} and joined <span class="o-${S.teams[team].color}">${esc(S.teams[team].name)}</span>!`;
}

function useDisband(index) {
  const al = S.alliances[index];
  if (!al || !spendToken(me(), 'disband')) return '';
  S.alliances.splice(index, 1);
  // Half the time, the members find out who did it.
  const caught = chance(0.5);
  if (caught) al.members.forEach(m => { if (m !== PLAYER) bump(m, PLAYER, -10); });
  recordMoment(me(), `broke up ${al.name}`, 2, 3);
  return `You used your ${tokenName('disband')}: <i>${esc(al.name)}</i> is no more!` + (caught ? ' <span class="bad">They know it was you.</span>' : ' <span class="dim">Nobody knows it was you.</span>');
}

function useImmunity() {
  const c = S.cur;
  if (!c.nominees.includes(PLAYER) || !spendToken(me(), 'immunity')) return '';
  makeSafe(PLAYER);
  return `You used your ${tokenName('immunity')}. You're safe!`;
}

function useShield() {
  if (!S.cur.nominees.includes(PLAYER) || !spendToken(me(), 'shield', true)) return '';
  return `You raised your ${tokenName('shield')}. A third fewer votes against you this time.`;
}

function useSwapVote(other) {
  const c = S.cur;
  if (!c.nominees.includes(PLAYER) || !c.nominees.includes(other) || other === PLAYER || !spendToken(me(), 'swapvote')) return '';
  c.swapVote = [PLAYER, other];
  return `You used your ${tokenName('swapvote')}: you and ${nm(byId(other))} trade votes after they're counted!`;
}

function useDouble() {
  if (!spendToken(me(), 'double', true)) return '';
  return `You used your ${tokenName('double')}. Your vote counts twice.`;
}

function useRejoin() {
  const p = me();
  if (p.alive || !spendToken(p, 'rejoin')) return '';
  returnToGame(p);
  return `You used your ${tokenName('rejoin')} and climbed out of ${BIN}!`;
}

// Revenge: pick who's automatically up next episode.
function useRevenge(target) {
  const p = me();
  // Usable as you're being eliminated (on the reveal screen) or after.
  const goingOut = S.phase === 'reveal' && S.cur.vote && S.cur.vote.purpose === 'out' && S.cur.vote.result === PLAYER;
  if ((p.alive && !goingOut) || target === PLAYER || !byId(target).alive || !spendToken(p, 'revenge')) return '';
  S.revenge = { from: PLAYER, target, ep: S.ep + 1 };
  return `You used your ${tokenName('revenge')}: ${nm(byId(target))} will be up for elimination next episode!`;
}

// ---------------------------------------------------------------------
// Shared effects
// ---------------------------------------------------------------------

// Takes someone off the nominee list (Immunity Token). If nobody would be
// left, the next-lowest scorer (on the losing team, before the merge) who
// isn't safe takes their place.
function makeSafe(id) {
  const c = S.cur;
  c.safe = (c.safe || []).concat(id);
  c.nominees = c.nominees.filter(n => n !== id);
  if (c.nominees.length) return;
  const pool = c.ranking.slice().reverse().filter(n => !c.safe.includes(n) && byId(n).alive
    && !tokenActive(byId(n), 'win') && (!c.teamScores || byId(n).team === c.loseTeam));
  if (pool.length) c.nominees.push(pool[0]);
}

// Back into the game from the bin (Rejoin Token).
function returnToGame(c) {
  c.alive = true;
  c.returned = true;
  c.elimEp = null;
  c.fans += 3;
  S.outOrder = (S.outOrder || []).filter(o => o !== c.id);
  if (teamsActive()) {
    const sizes = S.teams.map((t, i) => alive().filter(o => o.team === i && o !== c).length);
    c.team = sizes.indexOf(Math.min(...sizes));
  } else c.team = null;
  recordMoment(c, `used a Rejoin Token`, 4, 2);
}

// ---------------------------------------------------------------------
// Computer objects use their tokens by themselves
// ---------------------------------------------------------------------

// At the start of each episode: Win Tokens sometimes, Disband Tokens on an
// alliance with an enemy in it, Rejoin Tokens from the bin. Returns recap lines.
function aiTokensBeforeEpisode() {
  const lines = [];
  for (const c of S.cast) {
    if (c.isPlayer || !c.tokens || !c.tokens.length) continue;
    if (!c.alive) {
      if (hasToken(c, 'rejoin') && c.elimEp < S.ep && chance(0.6)) {
        spendToken(c, 'rejoin');
        returnToGame(c);
        lines.push(`${nm(c)} used a ${tokenName('rejoin')} and climbed out of ${BIN}!`);
      }
      continue;
    }
    if (hasToken(c, 'win') && chance(0.35)) {
      spendToken(c, 'win', true);
      lines.push(`${nm(c)} used a ${tokenName('win')}: they'll come first today.`);
    }
    if (hasToken(c, 'disband') && S.alliances.length && chance(0.5)) {
      const worst = S.alliances.map((al, i) => ({ i, al, grudge: Math.min(...al.members.map(m => S.rel[c.id][m])) }))
        .filter(x => !x.al.members.includes(c.id)).sort((a, b) => a.grudge - b.grudge)[0];
      if (worst && worst.grudge < 0) {
        spendToken(c, 'disband');
        S.alliances.splice(worst.i, 1);
        lines.push(`${nm(c)} used a ${tokenName('disband')}: <i>${esc(worst.al.name)}</i> is broken up!${worst.al.members.includes(PLAYER) ? ' <span class="bad">That was your alliance.</span>' : ''}`);
      }
    }
    // The Spy Glass and Swap Token are only for the player; computer objects
    // trade them in for fans.
    for (const key of ['spy', 'swap']) if (hasToken(c, key)) { spendToken(c, key); c.fans += 8; }
  }
  return lines;
}

// Right before a vote: nominees use Immunity, Shields and Swap Votes, and
// voters use Double Votes.
function aiTokensBeforeVote() {
  const c = S.cur;
  if (c.type !== 'ep') return;
  for (const id of c.nominees.slice()) {
    const o = byId(id);
    if (o.isPlayer || !o.tokens) continue;
    if (hasToken(o, 'immunity') && c.nominees.length > 1) {
      spendToken(o, 'immunity');
      makeSafe(id);
      tokenNews(`${nm(o)} used an ${tokenName('immunity')} and is safe!`);
      continue;
    }
    if (hasToken(o, 'shield')) { spendToken(o, 'shield', true); tokenNews(`${nm(o)} raised a ${tokenName('shield')}.`); }
    if (hasToken(o, 'swapvote') && !c.swapVote && c.nominees.length > 1 && chance(0.5)) {
      const other = pick(c.nominees.filter(n => n !== id));
      spendToken(o, 'swapvote');
      c.swapVote = [id, other];
      tokenNews(`${nm(o)} used a ${tokenName('swapvote')} on ${nm(byId(other))}!`);
    }
  }
  if (c.mode === 'contest') {
    for (const o of alive()) if (!o.isPlayer && hasToken(o, 'double')) { spendToken(o, 'double', true); tokenNews(`${nm(o)} used a ${tokenName('double')}.`); }
  }
}

// When a computer object is eliminated with a Revenge Token, it picks the
// one it dislikes most.
function aiRevenge(gone) {
  if (gone.isPlayer || !hasToken(gone, 'revenge')) return;
  const target = alive().filter(o => o !== gone).sort((a, b) => S.rel[gone.id][a.id] - S.rel[gone.id][b.id])[0];
  if (!target) return;
  spendToken(gone, 'revenge');
  S.revenge = { from: gone.id, target: target.id, ep: S.ep + 1 };
}
