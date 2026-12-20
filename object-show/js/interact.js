/* =====================================================================
   interact.js: the challenges where contestants deal with each other
   DIRECTLY, and where what they think of each other matters:

     Hot Potato (Speed + Luck): pass the potato before it blows up.
       Objects pass it to whoever they dislike and spare their friends.
     Tug of War (Strength + Smarts): three 1-on-1 duels. An opponent who
       likes you goes easy; one who can't stand you pulls harder.
     Dodgeball (Strength + Speed): a 2D game of throwing and dodging.
       Objects aim at enemies and never throw at friends or teammates.
     Three-Legged Race (Speed + Charm): pick a partner and step in time
       together. The more you two like each other, the easier it is.

   Each challenge uses two stats (their average, see effStat in cast.js).
   They're added to the same GAMES list as the others.
   ===================================================================== */

// Would `a` never act against `b`? (They're friends, or teammates.)
const spares = (a, b) => S.rel[a.id][b.id] >= FRIEND || sameTeam(a, b);
// How well two objects get along, both ways averaged (-100 to 100).
const bondOf = (a, b) => (S.rel[a.id][b.id] + S.rel[b.id][a.id]) / 2;

// A clickable name, for games where you pick someone (the click sends 'pick:ID').
function pickable(c, text, cls) {
  return `<span class="pick-name ${cls || ''}" data-key="pick:${c.id}">${text}</span>`;
}

// ---------------------------------------------------------------------
// Hot Potato
// ---------------------------------------------------------------------

// After catching the potato you need a moment before you can throw it on:
// 0.84 s at Speed+Luck 1, 0.3 s at 10.
const catchTime = c => clamp(0.9 - effStat(c, 'potato') * 0.06, 0.15, 0.9);
// How long a computer object hangs on to it (a bit more than its catch time).
const potatoHold = c => catchTime(c) + rand(0.2, 1.0) * clamp(1.4 - effStat(c, 'potato') * 0.07, 0.4, 1.4);

function newPotato(holder) {
  // The fuse is secret: somewhere between 2.5 and 5.5 seconds.
  return { holder, from: null, fuse: rand(2.5, 5.5), wait: catchTime(holder.c), hold: potatoHold(holder.c) };
}

GAMES.potato = {
  help: 'When you have the potato (*), pass it on: click a name, or pick one with the arrow keys and press SPACE. If it blows up in your hands, you\'re out!',
  pads: 'arrowsact',
  init(m) {
    const g = { ents: shuffle(m.players).map(c => ({ c, out: false })), outs: [], log: [], pots: [], sel: 0, playerOut: false, len: 120 };
    m.g = g;
    // One potato per 8 players, so big casts don't take forever.
    const count = clamp(Math.ceil(g.ents.length / 8), 1, Math.max(1, g.ents.length - 1));
    shuffle(g.ents).slice(0, count).forEach(e => g.pots.push(newPotato(e)));
  },
  tick(m, dt) {
    const g = m.g;
    for (const p of g.pots.slice()) {
      p.fuse -= dt;
      p.wait -= dt;
      if (!p.holder.c.isPlayer) {
        p.hold -= dt;
        if (p.hold <= 0 && p.wait <= 0) {
          const to = potatoTarget(g, p.holder, p.from);
          if (to) passPotato(g, p, to);
        }
      }
      if (p.fuse <= 0) potatoBoom(m, p);
    }
    const live = g.ents.filter(e => !e.out);
    const sides = new Set(live.map(e => sameTeam(e.c, e.c) ? 'team' + e.c.team : 'id' + e.c.id)).size;
    if (live.length <= 1 || sides <= 1 || !g.pots.length || m.t >= g.len) {
      mgEnd({ ranking: shuffle(live).map(e => e.c.id).concat(g.outs.slice().reverse()) });
    }
  },
  key(m, name, down) {
    const g = m.g;
    if (!down) return;
    const me = g.ents.find(e => e.c.isPlayer);
    const options = potatoOptions(g, me);
    if (!options.length) return;
    if (['left', 'up'].includes(name)) g.sel = (g.sel - 1 + options.length) % options.length;
    if (['right', 'down'].includes(name)) g.sel = (g.sel + 1) % options.length;
    const p = g.pots.find(x => x.holder === me);
    if (!p || p.wait > 0) return;
    if (name === 'act') passPotato(g, p, options[g.sel % options.length]);
    if (name.startsWith('pick:')) {
      const to = options.find(e => e.c.id === Number(name.slice(5)));
      if (to) passPotato(g, p, to);
    }
  },
  draw(m) {
    const g = m.g, me = g.ents.find(e => e.c.isPlayer);
    const mine = g.pots.find(p => p.holder === me);
    const options = potatoOptions(g, me);
    const sel = options.length ? options[g.sel % options.length] : null;
    let h = `STILL IN ${g.ents.filter(e => !e.out).length}/${g.ents.length}   POTATOES ${g.pots.length}\n`;
    h += mine ? (mine.wait > 0 ? '<span class="bad">YOU CAUGHT THE POTATO!</span>\n\n' : '<span class="bad">YOU HAVE THE POTATO! PASS IT!</span>\n\n')
      : me.out ? '<span class="dim">You blew up. Watching...</span>\n\n' : '<span class="dim">Stay ready...</span>\n\n';
    const cells = g.ents.map(e => {
      const hot = g.pots.some(p => p.holder === e);
      const mark = e.out ? 'x' : hot ? '*' : ' ';
      const label = `[${mark}] ${esc(e.c.sym)} ${esc(shortName(e.c, 9).padEnd(9))}`;
      let cls = e.out ? 'dim gone-name' : hot ? 'hot' : '';
      if (e.c.isPlayer) cls += ' me-fg';
      if (sel === e && mine) cls += ' sel';
      return !e.out && !e.c.isPlayer && mine ? pickable(e.c, label, cls) : `<span class="${cls}">${label}</span>`;
    });
    for (let i = 0; i < cells.length; i += 3) h += cells.slice(i, i + 3).join('  ') + '\n';
    return h;
  },
  side(m) { return sideLog(m.g.log, m.g.playerOut ? 'You blew up! Watch, or skip to the results.' : ''); },
};

// Who can be passed the potato: anyone still in who isn't already holding one.
function potatoOptions(g, from) {
  return g.ents.filter(e => e !== from && !e.out && !g.pots.some(p => p.holder === e));
}

// A computer object picks who gets the potato: the one it dislikes most,
// a bit randomly, never a friend or teammate if anyone else is left.
// (Passing it straight back to whoever threw it is tempting, too.)
function potatoTarget(g, holder, from) {
  const options = potatoOptions(g, holder);
  if (!options.length) return null;
  const p = PERSONALITIES[holder.c.pers];
  let best = null, bestScore = -Infinity;
  for (const e of options) {
    let s = -S.rel[holder.c.id][e.c.id] * p.heart + gauss() * 15 * p.chaos;
    if (e === from) s += 8;
    if (spares(holder.c, e.c)) s -= sameTeam(holder.c, e.c) ? 300 : 60;
    if (s > bestScore) { bestScore = s; best = e; }
  }
  return best;
}

function passPotato(g, p, to) {
  const from = p.holder;
  p.from = from;
  p.holder = to;
  p.wait = catchTime(to.c);
  p.hold = potatoHold(to.c);
  if (to.c.isPlayer) g.log.push(`${nm(from.c)} passed the potato to <b class="hl">YOU</b>!`);
  // Getting the potato from someone stings a little.
  if (!to.c.isPlayer) bump(to.c.id, from.c.id, -2);
}

function potatoBoom(m, p) {
  const g = m.g, e = p.holder;
  // Lucky objects sometimes get a dud: the fuse fizzles and restarts.
  if (chance(e.c.stats.lck * 0.02)) {
    p.fuse = rand(2.5, 5.5);
    g.log.push(`${nm(e.c)}'s potato fizzled! <span class="dim">(lucky!)</span>`);
    return;
  }
  e.out = true;
  g.outs.push(e.c.id);
  if (e.c.isPlayer) g.playerOut = true;
  const left = g.ents.filter(o => !o.out);
  g.log.push(`<span class="bad">BOOM!</span> ${nm(e.c)} is out. <span class="dim">(${left.length} left)</span>`);
  // Fewer players need fewer potatoes; otherwise a new one appears.
  const need = Math.min(Math.ceil(left.length / 8), left.length - 1);
  const free = potatoOptions(g, null);
  if (g.pots.length > need || !free.length) g.pots = g.pots.filter(x => x !== p);
  else Object.assign(p, newPotato(pick(free)));
}

// ---------------------------------------------------------------------
// Tug of War
// ---------------------------------------------------------------------

// How an opponent pulls depending on what they think of you.
function tugAttitude(o) {
  const r = S.rel[o.id][PLAYER];
  if (r >= FRIEND) return { mult: 0.8, text: 'likes you, so they\'re going easy', cls: 'good' };
  if (r <= -30) return { mult: 1.2, text: 'can\'t stand you, so they\'re pulling harder!', cls: 'bad' };
  return { mult: 1, text: 'just wants to win', cls: 'dim' };
}

GAMES.tug = {
  help: 'Three 1-on-1 duels. Mash SPACE (or GO) to pull the flag to your side. Pull it all the way, or be ahead when time runs out.',
  pads: 'act',
  init(m) {
    let foes = m.others.filter(o => !sameTeam(m.me, o));
    if (!foes.length) foes = m.others;
    // Each press pulls a bit more with more Strength + Smarts (good technique).
    m.g = { opp: shuffle(foes).slice(0, 3), duel: 0, pos: 0, t: 0, len: 7, results: [], wait: 0.8, pull: 0.5 * (0.7 + effStat(m.me, 'tug') * 0.06) };
    m.others.forEach(c => { m.aiScores[c.id] = simScore(c, 'tug'); });
  },
  tick(m, dt) {
    const g = m.g;
    if (!g.opp.length) return mgEnd({ raw: 50 });
    if (g.wait > 0) {
      g.wait -= dt;
      if (g.wait <= 0 && g.duel >= g.opp.length) tugDone(m);
      return;
    }
    const o = g.opp[g.duel];
    g.t += dt;
    g.pos -= (1.4 + effStat(o, 'tug') * 0.3) * tugAttitude(o).mult * rand(0.85, 1.15) * dt;
    if (Math.abs(g.pos) >= 10 || g.t >= g.len) {
      const won = g.pos > 0;
      g.results.push({ o, won, margin: g.pos });
      // The loser remembers it.
      if (won) bump(o.id, PLAYER, -4);
      g.duel++;
      g.pos = 0;
      g.t = 0;
      g.wait = 1.4;
    }
  },
  key(m, name, down) {
    const g = m.g;
    if (down && name === 'act' && g.wait <= 0 && g.duel < g.opp.length) g.pos += g.pull;
  },
  draw(m) {
    const g = m.g;
    if (!g.opp.length) return 'Nobody to pull against!';
    const o = g.opp[Math.min(g.duel, g.opp.length - 1)];
    const att = tugAttitude(o);
    const grid = newGrid(43, 9);
    gtext(grid, 0, 0, `DUEL ${Math.min(g.duel + 1, g.opp.length)}/${g.opp.length}`, 'hl');
    gtext(grid, 22, 0, g.wait > 0 ? 'GET READY...' : `TIME ${Math.max(0, g.len - g.t).toFixed(1)}`, 'dim');
    gtext(grid, 0, 2, 'YOU', 'me-fg');
    gtext(grid, 43 - Math.min(10, o.name.length), 2, o.name.slice(0, 10), `o-${o.color}`);
    // The rope: your side is on the left. The flag moves toward whoever is winning.
    for (let x = 0; x < 43; x++) gput(grid, x, 4, x === 21 ? '|' : '=', x === 21 ? 'zone' : 'dim');
    gput(grid, 0, 4, m.me.sym, entCls(m.me));
    gput(grid, 42, 4, o.sym, `o-${o.color}`);
    gput(grid, clamp(21 - Math.round(g.pos * 2), 1, 41), 4, '▲', 'bad');
    gtext(grid, 0, 6, g.results.map(r => r.won ? 'WON ' : 'LOST').join(' '), 'hl');
    return gridHtml(grid) + `\n<span class="${att.cls}">${nm(o)} ${att.text}</span>`;
  },
};

function tugDone(m) {
  const g = m.g;
  // A win is worth 30-33 points (more for a big win), a loss up to 12 for a close one.
  let raw = 0;
  for (const r of g.results) raw += r.won ? 30 + clamp(r.margin, 0, 10) * 0.33 : clamp((r.margin + 10) / 20 * 12, 0, 12);
  mgEnd({ raw: raw * 3 / g.results.length });
}

// ---------------------------------------------------------------------
// Dodgeball
// ---------------------------------------------------------------------

GAMES.dodgeball = {
  help: 'Move with the arrow keys or WASD. SPACE (or GO) throws a ball the way you last moved. Get hit and you\'re out. Last one standing wins!',
  pads: 'arrowsact',
  cols: 47,
  init(m) {
    const W = 47, H = 17;
    const g = { W, H, ents: [], balls: [], outs: [], log: [], len: 70, playerOut: false };
    const cells = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) cells.push({ x, y });
    shuffle(cells).slice(0, m.players.length).forEach((cell, i) => {
      g.ents.push({ c: m.players[i], x: cell.x, y: cell.y, cd: rand(0.3, 0.8), reload: rand(0.8, 2), face: pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), out: false, hits: 0 });
    });
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g;
    for (const e of g.ents) { e.cd -= dt; e.reload -= dt; }
    for (const e of g.ents) {
      if (e.out || e.cd > 0) continue;
      if (e.c.isPlayer) {
        const dx = (held.right ? 1 : 0) - (held.left ? 1 : 0), dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (!dx && !dy) continue;
        dodgeMove(g, e, dx, dx ? 0 : dy);
        e.cd = stepTime(moveSpeed(e.c));
      } else {
        dodgeballAI(m, e);
        e.cd = stepTime(moveSpeed(e.c)) * rand(1.0, 1.2);
      }
    }
    // Balls fly one cell at a time so they can't skip over anyone.
    for (const b of g.balls.slice()) {
      b.prog += b.speed * dt;
      while (b.prog >= 1 && g.balls.includes(b)) {
        b.prog -= 1;
        b.x += b.dx; b.y += b.dy; b.left--;
        if (b.x < 1 || b.y < 1 || b.x > g.W - 2 || b.y > g.H - 2 || b.left <= 0) { g.balls = g.balls.filter(o => o !== b); break; }
        const t = g.ents.find(e => !e.out && e.x === b.x && e.y === b.y && e !== b.owner);
        if (t && !sameTeam(b.owner.c, t.c)) { dodgeHit(m, b.owner, t); g.balls = g.balls.filter(o => o !== b); }
      }
    }
    const live = g.ents.filter(e => !e.out);
    const sides = new Set(live.map(e => sameTeam(e.c, e.c) ? 'team' + e.c.team : 'id' + e.c.id)).size;
    if (live.length <= 1 || sides <= 1 || m.t >= g.len) {
      mgEnd({ ranking: live.sort((a, b) => b.hits - a.hits).map(e => e.c.id).concat(g.outs.slice().reverse()) });
    }
  },
  key(m, name, down) {
    const g = m.g, e = g.ents.find(o => o.c.isPlayer);
    if (!down || e.out) return;
    if (name === 'act') return dodgeThrow(g, e);
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name];
    if (!dir || e.cd > 0) return;
    dodgeMove(g, e, dir[0], dir[1]);
    e.cd = stepTime(moveSpeed(e.c));
  },
  draw(m) {
    const g = m.g, grid = newGrid(g.W, g.H + 1);
    const me = g.ents.find(e => e.c.isPlayer);
    gtext(grid, 0, 0, `STANDING ${g.ents.filter(e => !e.out).length}/${g.ents.length}`, 'hl');
    gtext(grid, 20, 0, me.out ? 'OUT' : me.reload > 0 ? 'BALL: reloading' : 'BALL: READY', me.reload > 0 ? 'dim' : 'good');
    gtext(grid, g.W - 8, 0, `TIME ${Math.max(0, g.len - m.t).toFixed(0)}`.padStart(8), 'dim');
    for (let x = 0; x < g.W; x++) { gput(grid, x, 1, '-', 'dim'); gput(grid, x, g.H, '-', 'dim'); }
    for (let y = 1; y <= g.H; y++) { gput(grid, 0, y, '|', 'dim'); gput(grid, g.W - 1, y, '|', 'dim'); }
    for (const b of g.balls) gput(grid, b.x, b.y + 1, 'o', 'junk');
    for (const e of g.ents) if (!e.out) gput(grid, e.x, e.y + 1, e.c.sym, entCls(e.c));
    { const p = g.ents.find(e => e.c.isPlayer); if (m.twist === 'blackout' && p) fogGrid(grid, p.x, p.y + 1); } // Blackout twist
    return gridHtml(grid);
  },
  side(m) { return sideLog(m.g.log, m.g.playerOut ? 'You got hit! Watch, or skip to the results.' : ''); },
};

function dodgeMove(g, e, dx, dy) {
  e.face = [dx, dy];
  const nx = e.x + dx, ny = e.y + dy;
  if (nx < 1 || ny < 1 || nx > g.W - 2 || ny > g.H - 2 || entAt(g, nx, ny)) return false;
  e.x = nx; e.y = ny;
  return true;
}

// Stronger throwers throw faster and further, and reload sooner.
function dodgeThrow(g, e) {
  if (e.reload > 0) return;
  const power = effStat(e.c, 'dodgeball');
  g.balls.push({ x: e.x, y: e.y, dx: e.face[0], dy: e.face[1], owner: e, prog: 0, speed: 14 + e.c.stats.str * 1.2, left: 9 + Math.round(power) });
  e.reload = clamp(1.7 - power * 0.07, 0.6, 1.8);
}

function dodgeHit(m, by, t) {
  const g = m.g;
  t.out = true;
  by.hits++;
  g.outs.push(t.c.id);
  bump(t.c.id, by.c.id, -8); // nobody likes getting hit
  if (t.c.isPlayer) g.playerOut = true;
  g.log.push(`${nm(by.c)} hit ${nm(t.c)}! <span class="dim">(${g.ents.filter(e => !e.out).length} left)</span>`);
}

// A computer player: dodge a ball heading its way (quick, smart objects
// notice more often), throw when lined up with a target, otherwise move to
// line up. Targets are enemies first; friends and teammates are left alone.
function dodgeballAI(m, e) {
  const g = m.g, c = e.c;
  const incoming = g.balls.find(b => !sameTeam(b.owner.c, c) && b.owner !== e && (
    (b.dy === 0 && b.y === e.y && Math.sign(e.x - b.x) === b.dx && Math.abs(e.x - b.x) <= 7) ||
    (b.dx === 0 && b.x === e.x && Math.sign(e.y - b.y) === b.dy && Math.abs(e.y - b.y) <= 4)));
  if (incoming && chance(0.35 + c.stats.spd * 0.03 + c.stats.smt * 0.02)) {
    const side = incoming.dy === 0 ? shuffle([[0, 1], [0, -1]]) : shuffle([[1, 0], [-1, 0]]);
    for (const [dx, dy] of side) if (dodgeMove(g, e, dx, dy)) return;
  }
  let targets = g.ents.filter(o => o !== e && !o.out && !spares(c, o.c));
  if (!targets.length) targets = g.ents.filter(o => o !== e && !o.out && !sameTeam(c, o.c));
  if (!targets.length) return;
  const score = o => Math.abs(o.x - e.x) / 2 + Math.abs(o.y - e.y) + S.rel[c.id][o.c.id] / 15;
  const t = targets.sort((a, b) => score(a) - score(b))[0];
  const dx = t.x - e.x, dy = t.y - e.y;
  const range = 9 + effStat(c, 'dodgeball');
  if (e.reload <= 0 && ((dy === 0 && Math.abs(dx) <= range) || (dx === 0 && Math.abs(dy) <= range / 2)) && chance(0.8)) {
    e.face = dy === 0 ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    return dodgeThrow(g, e);
  }
  if (Math.abs(dx) + Math.abs(dy) < 3 && chance(0.5)) { // too close: back off a step
    dodgeMove(g, e, -Math.sign(dx) || pick([1, -1]), 0);
    return;
  }
  if (chance(0.1)) { const [rx, ry] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); dodgeMove(g, e, rx, ry); return; }
  // Line up on whichever axis is closer.
  if (Math.abs(dy) <= Math.abs(dx) / 2 && dy !== 0) dodgeMove(g, e, 0, Math.sign(dy));
  else if (dx !== 0) dodgeMove(g, e, Math.sign(dx), 0);
  else dodgeMove(g, e, 0, Math.sign(dy));
}

// ---------------------------------------------------------------------
// Three-Legged Race
// ---------------------------------------------------------------------

GAMES.legs = {
  help: 'First pick a partner. Then press LEFT and RIGHT, taking turns, as each beat reaches the line. The more you two like each other, the easier it is to stay in sync.',
  pads: 'lr',
  pickFirst: true,
  init(m) {
    // Before the merge you can only pair up with a teammate.
    let pool = m.others.filter(o => sameTeam(m.me, o));
    if (!teamsActive() || S.cur.type !== 'ep' || !pool.length) pool = m.others;
    m.g = { stage: 'pick', choices: pool.slice().sort((a, b) => S.rel[b.id][PLAYER] - S.rel[a.id][PLAYER]), sel: 0, partner: null, note: '' };
    if (!m.g.choices.length) startLegs(m, null);
  },
  tick(m) {
    const g = m.g;
    if (g.stage !== 'race') return;
    for (let i = 0; i < g.times.length; i++) {
      if (!g.judged[i] && m.t > g.times[i] + g.win) { g.judged[i] = 'miss'; g.feedback = { text: 'Missed a step!', cls: 'bad', t: m.t }; }
    }
    if (m.t > g.times[g.times.length - 1] + g.win + 0.4) {
      const raw = g.steps / g.times.length * 100;
      if (g.partner) m.aiScores[g.partner.id] = Math.round(raw); // your partner shares your score
      mgEnd({ raw });
    }
  },
  key(m, name, down) {
    const g = m.g;
    if (!down) return;
    if (g.stage === 'pick') {
      if (['up', 'left'].includes(name)) g.sel = (g.sel - 1 + g.choices.length) % g.choices.length;
      if (['down', 'right'].includes(name)) g.sel = (g.sel + 1) % g.choices.length;
      if (name === 'act') choosePartner(m, g.choices[g.sel]);
      if (name.startsWith('pick:')) choosePartner(m, byId(Number(name.slice(5))));
      return;
    }
    if (m.phase === 'play' && (name === 'left' || name === 'right')) legsStep(m, name);
  },
  draw(m) {
    const g = m.g;
    if (g.stage === 'pick') {
      let h = '<span class="hl">PICK A PARTNER</span>  <span class="dim">(click one, or arrows + SPACE)</span>\n\n';
      g.choices.forEach((c, i) => {
        const r = S.rel[c.id][PLAYER];
        const label = `${i === g.sel ? '>' : ' '} ${esc(c.sym)} ${esc(c.name.padEnd(14))} <span class="${relClass(r)}">${relLabel(r)}</span>`;
        h += pickable(c, label, i === g.sel ? 'sel' : '') + '\n';
      });
      return h;
    }
    const grid = newGrid(42, 5);
    gtext(grid, 0, 0, `STEPS ${g.steps}/${g.times.length}`, 'hl');
    // The beats come in from the right toward the line. L = press LEFT, R = press RIGHT.
    gput(grid, 4, 2, '|', 'zone');
    gtext(grid, 0, 2, 'GO>', 'dim');
    for (let i = 0; i < g.times.length; i++) {
      if (g.judged[i]) continue;
      const x = 4 + Math.round((g.times[i] - m.t) / g.beat * 6);
      if (x >= 4 && x < 42) gput(grid, x, 2, i % 2 ? 'R' : 'L', i % 2 ? 'note' : 'zone');
    }
    let h = gridHtml(grid);
    h += `\n${nm(m.me)} + ${g.partner ? nm(g.partner) : '<span class="dim">nobody</span>'} <span class="dim">(${g.partner ? relLabel(Math.round(g.bond)).toLowerCase() : 'racing alone is hard'})</span>`;
    if (g.note) h += `\n${g.note}`;
    if (g.feedback && m.t - g.feedback.t < 0.6) h += `\n<span class="${g.feedback.cls}">${g.feedback.text}</span>`;
    h += '\n\n';
    const total = g.times[g.times.length - 1];
    h += `${esc('YOU'.padEnd(12))} [${bar(g.steps / g.times.length, 20)}]\n`;
    for (const r of g.rivals) h += `${esc((r.names).slice(0, 12).padEnd(12))} [${bar(r.score / 100 * Math.min(1, m.t / total), 20)}]\n`;
    return h;
  },
};

function choosePartner(m, c) {
  const g = m.g;
  if (!c || g.stage !== 'pick') return;
  let partner = c;
  // Someone who really doesn't like you says no; you get whoever likes you most instead.
  if (S.rel[c.id][PLAYER] < -20) {
    const others = g.choices.filter(o => o !== c);
    partner = others.length ? others[0] : c;
    g.note = partner === c ? `${nm(c)} grumbles, but agrees.` : `<span class="bad">${nm(c)} refused!</span> You're paired with ${nm(partner)} instead.`;
  } else g.note = `${nm(c)} said yes!`;
  startLegs(m, partner);
}

function startLegs(m, partner) {
  const g = m.g;
  g.partner = partner;
  g.bond = partner ? bondOf(m.me, partner) : -30;
  // Your timing window: wider with more Speed + Charm and a better bond.
  g.win = clamp(0.08 + effStat(m.me, 'legs') * 0.008 + g.bond * 0.0012, 0.06, 0.24);
  // Your partner sometimes trips on their own: less often if you get along.
  g.trip = partner ? clamp(0.22 - g.bond * 0.002 - partner.stats.spd * 0.01, 0.02, 0.4) : 0.3;
  g.beat = 0.55;
  g.times = Array.from({ length: 28 }, (_, i) => 0.8 + i * g.beat);
  g.judged = [];
  g.steps = 0;
  g.feedback = null;

  // The computer pairs up everyone else, best friends first (teammates
  // only, before the merge). A pair's score comes from both objects'
  // stats plus how well they get along; both share it.
  const left = m.others.filter(o => o !== partner);
  const pairs = [];
  while (left.length > 1) {
    let best = null, bestBond = -Infinity;
    for (let i = 0; i < left.length; i++) for (let j = i + 1; j < left.length; j++) {
      if (teamsActive() && S.cur.type === 'ep' && left[i].team !== left[j].team) continue;
      const b = bondOf(left[i], left[j]);
      if (b > bestBond) { bestBond = b; best = [left[i], left[j]]; }
    }
    if (!best) break;
    pairs.push(best);
    best.forEach(o => left.splice(left.indexOf(o), 1));
  }
  g.rivals = [];
  for (const [a, b] of pairs) {
    const score = Math.round(clamp(SIM_BASE + (effStat(a, 'legs') + effStat(b, 'legs')) / 2 * SIM_PER_STAT + bondOf(a, b) * 0.12 + gauss() * 10, 0, 100));
    m.aiScores[a.id] = score;
    m.aiScores[b.id] = score;
    g.rivals.push({ names: `${a.name}+${b.name}`, score });
  }
  // Anyone left without a partner races alone, which is hard.
  left.forEach(o => { m.aiScores[o.id] = Math.round(simScore(o, 'legs') * 0.8); });
  g.rivals = shuffle(g.rivals).slice(0, 4);
  g.stage = 'race';
  m.phase = 'count';
  m.count = 3;
}

function legsStep(m, key) {
  const g = m.g;
  // The earliest beat that's close enough to the line.
  const i = g.times.findIndex((t, n) => !g.judged[n] && Math.abs(t - m.t) <= g.win);
  if (i < 0) return;
  const want = i % 2 ? 'right' : 'left';
  if (key !== want) { g.judged[i] = 'wrong'; g.feedback = { text: 'Wrong foot!', cls: 'bad', t: m.t }; return; }
  if (chance(g.trip)) { g.judged[i] = 'trip'; g.feedback = { text: `${g.partner ? esc(g.partner.name) : 'You'} tripped!`, cls: 'bad', t: m.t }; return; }
  g.judged[i] = 'ok';
  g.steps++;
  g.feedback = { text: 'In sync!', cls: 'good', t: m.t };
}
