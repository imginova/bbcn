/* =====================================================================
   party.js: four party-game challenges.

     Musical Chairs (Speed + Strength): walk while the music plays; when it
       stops, grab a chair. Anyone left standing is out. Shoving allowed.
     Tag (Speed + Smarts): one object is IT and chases the others. Get
       tagged and you're IT. Least time spent being IT wins.
     Simon Says (Smarts + Charm): do what Simon says, and nothing when
       Simon didn't say it. Two mistakes and you're out.
     Guess the Number (Smarts + Luck): three duels against rivals, taking
       turns guessing a secret number from 1 to 100.

   Musical Chairs and Tag are top-down like King of the Platform, and use
   its helpers (entAt, shove, sameTeam, stepTime and moveSpeed in arena.js).
   ===================================================================== */

// A random free cell inside a w x h field (not a wall, nobody standing there).
function freeCell(g, isWall) {
  for (let tries = 0; tries < 500; tries++) {
    const x = randInt(1, g.W - 2), y = randInt(1, g.H - 2);
    if (!(isWall && isWall(x, y)) && !entAt(g, x, y)) return { x, y };
  }
  return { x: 1, y: 1 };
}

// One step for a top-down party game: blocked by walls, can shove others
// (computer objects never shove friends or teammates).
function partyStep(g, e, dx, dy, isWall) {
  const nx = e.x + dx, ny = e.y + dy;
  if (nx < 1 || ny < 1 || nx > g.W - 2 || ny > g.H - 2 || (isWall && isWall(nx, ny))) return false;
  const other = entAt(g, nx, ny);
  if (other) {
    if (other.seated || sameTeam(e.c, other.c) || (!e.c.isPlayer && S.rel[e.c.id][other.c.id] >= FRIEND)) return false;
    if (!shove(g, other, dx, dy, 1, (x, y) => x >= 1 && y >= 1 && x <= g.W - 2 && y <= g.H - 2 && !(isWall && isWall(x, y)) && !(g.chairAt && g.chairAt(x, y)))) return false;
  }
  e.x = nx; e.y = ny;
  return true;
}

// Moves a computer object one step toward (tx, ty) (or away, if `away`).
function partyToward(g, e, tx, ty, away, isWall) {
  let dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y);
  if (away) { dx = -dx || pick([1, -1]); dy = -dy || pick([1, -1]); }
  const tries = Math.abs(tx - e.x) / 2 > Math.abs(ty - e.y) ? [[dx, 0], [0, dy], [0, -dy]] : [[0, dy], [dx, 0], [-dx, 0]];
  for (const [ax, ay] of tries) if ((ax || ay) && partyStep(g, e, ax, ay, isWall)) return;
}

// ---------------------------------------------------------------------
// Musical Chairs
// ---------------------------------------------------------------------

GAMES.chairs = {
  help: 'While the music plays (♪), keep walking. When it STOPS, rush to an empty chair (h)! Anyone left standing is out. Walk into others to shove them out of the way.',
  pads: 'arrows',
  cols: 41,
  init(m) {
    const g = { W: 41, H: 15, ents: [], outs: [], log: [], round: 0, playerOut: false };
    const ringCells = [];
    for (let y = 1; y < g.H - 1; y++) for (let x = 1; x < g.W - 1; x++) {
      const d = ((x - 20) / 17) ** 2 + ((y - 7) / 6) ** 2;
      if (d > 0.55 && d <= 1) ringCells.push({ x, y });
    }
    shuffle(ringCells).slice(0, m.players.length).forEach((cell, i) => {
      g.ents.push({ c: m.players[i], x: cell.x, y: cell.y, cd: rand(0, 0.5), out: false, seated: false, react: 0 });
    });
    g.chairAt = (x, y) => g.chairs && g.chairs.some(ch => ch.x === x && ch.y === y);
    m.g = g;
    chairsRound(m);
  },
  tick(m, dt) {
    const g = m.g;
    g.timer -= dt;
    const live = g.ents.filter(e => !e.out);
    for (const e of live) { e.cd -= dt; e.react -= dt; }
    for (const e of live) {
      if (e.seated || e.cd > 0) continue;
      if (e.c.isPlayer) {
        const dx = (held.right ? 1 : 0) - (held.left ? 1 : 0), dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (!dx && !dy) continue;
        chairsStep(m, e, dx, dx ? 0 : dy);
      } else if (g.stage === 'music') {
        // Stroll around the ring of chairs.
        const ang = Math.atan2((e.y - 7) * 2.8, e.x - 20) + 0.5;
        partyToward(g, e, Math.round(20 + Math.cos(ang) * 14), Math.round(7 + Math.sin(ang) * 5), false, g.chairAt);
      } else if (g.stage === 'stop' && e.react <= 0) {
        const free = g.chairs.filter(ch => !ch.taken);
        const ch = free.sort((a, b) => (Math.abs(a.x - e.x) / 2 + Math.abs(a.y - e.y)) - (Math.abs(b.x - e.x) / 2 + Math.abs(b.y - e.y)))[0];
        if (ch) { if (!chairsSit(g, e, ch)) partyToward(g, e, ch.x, ch.y, false, null); }
      }
      e.cd = stepTime(moveSpeed(e.c)) * (e.c.isPlayer ? 1 : rand(1.0, 1.2));
    }
    if (g.stage === 'music' && g.timer <= 0) {
      g.stage = 'stop';
      g.timer = 7;
      // Everyone notices the music stopped after a moment (Smarts helps).
      for (const e of live) e.react = rand(0.15, 0.7) * (1.3 - e.c.stats.smt * 0.05);
    } else if (g.stage === 'stop' && (g.chairs.every(ch => ch.taken) || g.timer <= 0)) {
      for (const e of live) if (!e.seated) {
        e.out = true;
        g.outs.push(e.c.id);
        if (e.c.isPlayer) g.playerOut = true;
        g.log.push(`${nm(e.c)} is left standing! <span class="dim">(${g.ents.filter(o => !o.out).length} left)</span>`);
      }
      g.stage = 'pause';
      g.timer = 1.2;
    } else if (g.stage === 'pause' && g.timer <= 0) {
      if (g.ents.filter(e => !e.out).length <= 1) return mgEnd({ ranking: g.ents.filter(e => !e.out).map(e => e.c.id).concat(g.outs.slice().reverse()) });
      chairsRound(m);
    }
  },
  key(m, name, down) {
    const e = m.g.ents.find(o => o.c.isPlayer);
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name];
    if (!down || !dir || e.out || e.seated || e.cd > 0) return;
    chairsStep(m, e, dir[0], dir[1]);
    e.cd = stepTime(moveSpeed(e.c));
  },
  draw(m) {
    const g = m.g, grid = newGrid(g.W, g.H + 1);
    const status = g.stage === 'music' ? '♪ MUSIC PLAYING... keep walking' : g.stage === 'stop' ? 'THE MUSIC STOPPED! GRAB A CHAIR!' : 'Round over';
    gtext(grid, 0, 0, status.slice(0, 33), g.stage === 'stop' ? 'bad' : 'hl');
    gtext(grid, g.W - 7, 0, `LEFT ${g.ents.filter(e => !e.out).length}`.padStart(7), 'dim');
    for (let x = 0; x < g.W; x++) { gput(grid, x, 1, '-', 'dim'); gput(grid, x, g.H, '-', 'dim'); }
    for (const ch of g.chairs) gput(grid, ch.x, ch.y + 1, 'h', ch.taken ? 'dim' : 'zone');
    for (const e of g.ents) if (!e.out) gput(grid, e.x, e.y + 1, e.c.sym, entCls(e.c) + (e.seated ? ' seated' : ''));
    const me = g.ents.find(e => e.c.isPlayer);
    if (m.twist === 'blackout') fogGrid(grid, me.x, me.y + 1);
    return gridHtml(grid);
  },
  side(m) { return sideLog(m.g.log, m.g.playerOut ? 'You were left standing! Watch, or skip to the results.' : ''); },
};

// A new round: everyone stands up, and there are fewer chairs than players
// (about one fewer per 6, so big casts don't take forever).
function chairsRound(m) {
  const g = m.g, live = g.ents.filter(e => !e.out);
  live.forEach(e => { e.seated = false; });
  g.round++;
  const count = Math.max(1, live.length - Math.max(1, Math.round(live.length / 6)));
  g.chairs = [];
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2;
    const x = Math.round(20 + Math.cos(a) * Math.min(14, 3 + count)), y = Math.round(7 + Math.sin(a) * Math.min(5, 1 + count / 3));
    if (!g.chairs.some(ch => ch.x === x && ch.y === y)) g.chairs.push({ x, y, taken: false });
  }
  while (g.chairs.length < count) { const c = freeCell(g, (x, y) => g.chairAt(x, y)); g.chairs.push({ x: c.x, y: c.y, taken: false }); }
  // Nobody may stand on a chair while the music plays.
  for (const e of live) if (g.chairAt(e.x, e.y)) { const c = freeCell(g, (x, y) => g.chairAt(x, y)); e.x = c.x; e.y = c.y; }
  g.stage = 'music';
  g.timer = rand(3, 7);
}

function chairsSit(g, e, ch) {
  if (g.stage !== 'stop' || ch.taken || Math.abs(ch.x - e.x) + Math.abs(ch.y - e.y) !== 1) return false;
  ch.taken = true;
  e.seated = true;
  e.x = ch.x; e.y = ch.y;
  return true;
}

function chairsStep(m, e, dx, dy) {
  const g = m.g;
  const ch = g.chairs.find(c => c.x === e.x + dx && c.y === e.y + dy);
  if (ch) { chairsSit(g, e, ch); return; } // chairs only take a sitter when the music stops
  partyStep(g, e, dx, dy, g.chairAt);
}

// ---------------------------------------------------------------------
// Tag
// ---------------------------------------------------------------------

GAMES.tag = {
  help: 'One object is IT (shown in red with a !). IT tags someone by walking into them, and then they\'re IT. Spend as little time being IT as you can!',
  pads: 'arrows',
  cols: 41,
  init(m) {
    const g = { W: 41, H: 15, ents: [], walls: new Set(), log: [], len: 40 };
    // A few pillars to run around.
    for (let i = 0; i < 9; i++) { const x = randInt(5, 35), y = randInt(3, 11); g.walls.add(x + ',' + y); g.walls.add((x + 1) + ',' + y); }
    g.isWall = (x, y) => g.walls.has(x + ',' + y);
    m.players.forEach(c => { const cell = freeCell(g, g.isWall); g.ents.push({ c, x: cell.x, y: cell.y, cd: rand(0, 0.4), itTime: 0, frozen: 0 }); });
    g.it = pick(g.ents);
    g.it.frozen = 1.5;
    g.from = null;
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g;
    g.it.itTime += dt;
    for (const e of g.ents) { e.cd -= dt; e.frozen -= dt; }
    for (const e of g.ents) {
      if (e.cd > 0 || e.frozen > 0) continue;
      if (e.c.isPlayer) {
        const dx = (held.right ? 1 : 0) - (held.left ? 1 : 0), dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (!dx && !dy) continue;
        tagStep(m, e, dx, dx ? 0 : dy);
      } else tagAI(m, e);
      e.cd = stepTime(moveSpeed(e.c)) * (e.c.isPlayer ? 1 : rand(1.0, 1.25)) * (e === g.it ? 0.9 : 1);
    }
    if (m.t >= g.len) mgEnd({ ranking: g.ents.slice().sort((a, b) => a.itTime - b.itTime).map(e => e.c.id) });
  },
  key(m, name, down) {
    const e = m.g.ents.find(o => o.c.isPlayer);
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name];
    if (!down || !dir || e.cd > 0 || e.frozen > 0) return;
    tagStep(m, e, dir[0], dir[1]);
    e.cd = stepTime(moveSpeed(e.c));
  },
  draw(m) {
    const g = m.g, grid = newGrid(g.W, g.H + 1);
    const me = g.ents.find(e => e.c.isPlayer);
    gtext(grid, 0, 0, me === g.it ? 'YOU ARE IT! Tag someone!' : `IT: ${g.it.c.name}`.slice(0, 26), me === g.it ? 'bad' : 'hl');
    gtext(grid, 27, 0, `YOU ${me.itTime.toFixed(1)}s IT`, 'dim');
    for (let x = 0; x < g.W; x++) { gput(grid, x, 1, '-', 'dim'); gput(grid, x, g.H, '-', 'dim'); }
    for (const w of g.walls) { const [x, y] = w.split(',').map(Number); gput(grid, x, y + 1, '#', 'wall'); }
    for (const e of g.ents) gput(grid, e.x, e.y + 1, e === g.it ? '!' : e.c.sym, e === g.it ? 'it' : entCls(e.c));
    if (m.twist === 'blackout') fogGrid(grid, me.x, me.y + 1);
    return gridHtml(grid);
  },
  side(m) {
    const g = m.g;
    return '<div class="dim">MOST TIME AS IT</div>' + g.ents.slice().sort((a, b) => b.itTime - a.itTime).slice(0, 8).map(e => `<div>${nm(e.c)} <span class="bad">${e.itTime.toFixed(1)}s</span></div>`).join('') + sideLog(g.log.slice(-5), '');
  },
};

function tagStep(m, e, dx, dy) {
  const g = m.g, nx = e.x + dx, ny = e.y + dy;
  const other = g.ents.find(o => o !== e && o.x === nx && o.y === ny);
  if (other && e === g.it && other !== g.from && other.frozen <= 0) {
    // Tagged! They're IT now, frozen for a moment, and can't tag right back.
    g.from = e;
    g.it = other;
    other.frozen = 1.0;
    if (other.c.isPlayer || e.c.isPlayer || chance(0.2)) g.log.push(`${nm(e.c)} tagged ${nm(other.c)}!`);
    if (!other.c.isPlayer) bump(other.c.id, e.c.id, -2);
    return;
  }
  if (other || nx < 1 || ny < 1 || nx > g.W - 2 || ny > g.H - 2 || g.isWall(nx, ny)) return;
  e.x = nx; e.y = ny;
}

// IT chases the closest object (an enemy first, a friend last); everyone else
// runs from IT when it's close, and wanders when it isn't.
function tagAI(m, e) {
  const g = m.g, it = g.it;
  if (e === it) {
    const targets = g.ents.filter(o => o !== e && o !== g.from);
    const score = o => Math.abs(o.x - e.x) / 2 + Math.abs(o.y - e.y) + S.rel[e.c.id][o.c.id] / 20;
    const t = targets.sort((a, b) => score(a) - score(b))[0];
    if (!t) return;
    const dx = Math.sign(t.x - e.x), dy = Math.sign(t.y - e.y);
    const tries = Math.abs(t.x - e.x) > Math.abs(t.y - e.y) ? [[dx, 0], [0, dy], [0, -dy || 1]] : [[0, dy], [dx, 0], [-dx || 1, 0]];
    for (const [ax, ay] of tries) { if (!ax && !ay) continue; const before = e.x + ',' + e.y; tagStep(m, e, ax, ay); if (e.x + ',' + e.y !== before || g.it !== e) return; }
    return;
  }
  const d = Math.abs(it.x - e.x) / 2 + Math.abs(it.y - e.y);
  if (d < 7 && chance(0.55 + e.c.stats.smt * 0.04)) {
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([ax, ay]) => {
      const nx = e.x + ax, ny = e.y + ay;
      return nx >= 1 && ny >= 1 && nx <= g.W - 2 && ny <= g.H - 2 && !g.isWall(nx, ny) && !g.ents.some(o => o.x === nx && o.y === ny);
    }).sort((a, b) => (Math.abs(it.x - (e.x + b[0])) / 2 + Math.abs(it.y - (e.y + b[1]))) - (Math.abs(it.x - (e.x + a[0])) / 2 + Math.abs(it.y - (e.y + a[1]))));
    if (opts.length) tagStep(m, e, opts[0][0], opts[0][1]);
  } else if (chance(0.4)) {
    const [ax, ay] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    tagStep(m, e, ax, ay);
  }
}

// ---------------------------------------------------------------------
// Simon Says
// ---------------------------------------------------------------------

const SIMON_MOVES = {
  up: 'reach for the sky (UP)', down: 'touch your toes (DOWN)', left: 'step to the left (LEFT)',
  right: 'step to the right (RIGHT)', act: 'clap your hands (SPACE)',
};

GAMES.simon = {
  help: 'Do what Simon says! If the host says "Simon says...", press that key quickly. If Simon DIDN\'T say it, don\'t press anything. Two mistakes and you\'re out.',
  pads: 'arrowsact',
  cols: 44,
  init(m) {
    m.g = { round: 0, rounds: 16, lives: 2, passed: 0, stage: 'wait', timer: 1, cmd: null, feedback: null, outAt: {} };
    m.others.forEach(c => { const s = simScore(c, 'simon'); m.aiScores[c.id] = s; m.g.outAt[c.id] = s >= 95 ? 99 : Math.floor(s / 100 * 16); });
  },
  tick(m, dt) {
    const g = m.g;
    g.timer -= dt;
    if (g.timer > 0) return;
    if (g.stage === 'cmd') simonJudge(m, null);
    else if (g.stage === 'wait') {
      if (g.lives <= 0 || g.round >= g.rounds) return mgEnd({ raw: g.passed / g.rounds * 100 });
      g.round++;
      // Smarter (and more charming) objects get a bit longer to react; it gets faster every round.
      g.cmd = { key: pick(Object.keys(SIMON_MOVES)), simon: chance(0.65) };
      g.stage = 'cmd';
      g.timer = clamp(2.1 - g.round * 0.07 + effStat(m.me, 'simon') * 0.05, 0.8, 2.6);
      g.feedback = null;
    }
  },
  key(m, name, down) {
    if (!down || m.g.stage !== 'cmd' || !SIMON_MOVES[name]) return;
    simonJudge(m, name);
  },
  draw(m) {
    const g = m.g, c = g.cmd;
    const still = m.others.filter(o => g.outAt[o.id] >= g.round).length + (g.lives > 0 ? 1 : 0);
    let h = `ROUND ${g.round}/${g.rounds}   LIVES ${'♥'.repeat(Math.max(0, g.lives))}   <span class="dim">still in: ${still}</span>\n\n`;
    if (g.stage === 'cmd') h += `${hostSays(`"${c.simon ? 'Simon says ' : ''}${SIMON_MOVES[c.key]}!"`)}\n<span class="dim">[${bar(g.timer / 2.6, 20)}]</span>\n`;
    else h += '\n<span class="dim">Get ready...</span>\n';
    if (g.feedback) h += `\n<span class="${g.feedback.ok ? 'good' : 'bad'}">${g.feedback.text}</span>`;
    return h;
  },
};

function simonJudge(m, pressed) {
  const g = m.g, c = g.cmd;
  let ok, text;
  if (c.simon) { ok = pressed === c.key; text = ok ? 'Correct!' : pressed ? 'Wrong move!' : 'Too slow! Simon said it!'; }
  else { ok = !pressed; text = ok ? 'Good, Simon didn\'t say!' : 'Simon didn\'t say! You\'re caught!'; }
  if (ok) g.passed++; else g.lives--;
  g.feedback = { ok, text };
  g.stage = 'wait';
  g.timer = 0.8;
}

// ---------------------------------------------------------------------
// Guess the Number (duels)
// ---------------------------------------------------------------------

GAMES.guess = {
  help: 'Three duels: you and a rival take turns guessing a secret number from 1 to 100. Type a number and press ENTER; you\'ll hear "higher" or "lower". Whoever finds it first wins the duel.',
  pads: 'type',
  cols: 44,
  init(m) {
    let foes = m.others.filter(o => !sameTeam(m.me, o));
    if (!foes.length) foes = m.others;
    m.g = { opp: shuffle(foes).slice(0, 3), duel: -1, results: [], typed: '', lines: [], wait: 0 };
    m.others.forEach(c => { m.aiScores[c.id] = simScore(c, 'guess'); });
    guessNewDuel(m);
  },
  start() { const box = $('mgType'); box.value = ''; box.placeholder = 'a number from 1 to 100'; box.focus(); },
  tick(m, dt) {
    const g = m.g;
    if (g.wait > 0) {
      g.wait -= dt;
      if (g.wait <= 0) {
        if (g.d.over) guessNewDuel(m);
        else { guessRival(m); g.turn = GUESS_TURN; }
      }
    } else if (g.d && !g.d.over) {
      // Your turn has a time limit: too slow, and a random guess is made for you.
      g.turn -= dt;
      if (g.turn <= 0) {
        g.lines.push('<span class="bad">Too slow! A random guess is made for you.</span>');
        guessMine(m, randInt(g.d.lo, g.d.hi));
      }
    }
  },
  input(m, text) { m.g.typed = text; },
  key(m, name, down) {
    const g = m.g;
    if (!down || name !== 'submit' || g.wait > 0 || !g.d || g.d.over) return;
    const n = parseInt(g.typed, 10);
    $('mgType').value = '';
    g.typed = '';
    if (!(n >= 1 && n <= 100)) { g.lines.push('<span class="bad">Type a number from 1 to 100.</span>'); return; }
    guessMine(m, n);
  },
  draw(m) {
    const g = m.g;
    if (!g.d) return '';
    const o = g.opp[g.duel];
    let h = `DUEL ${g.duel + 1}/${g.opp.length} vs ${o ? nm(o) : 'nobody'}   ${g.results.map(r => r ? '<span class="good">WON</span>' : '<span class="bad">LOST</span>').join(' ')}\n`;
    h += `<span class="dim">Your hint: it's between ${g.d.lo} and ${g.d.hi}</span>\n\n`;
    h += g.lines.slice(-9).join('\n');
    if (!g.d.over && g.wait <= 0) h += `\n\n<span class="hl">Your turn: type a guess and press ENTER.</span> <span class="dim">(${Math.max(0, g.turn).toFixed(0)}s)</span>`;
    return h;
  },
};

// Your guess (typed, or made for you when time ran out).
function guessMine(m, n) {
  const g = m.g;
  g.d.mine++;
  if (n === g.d.secret) return guessWin(m, true);
  g.lines.push(`You guessed ${n}: <b>${n < g.d.secret ? 'HIGHER' : 'LOWER'}</b>`);
  if (n < g.d.secret) g.d.lo = Math.max(g.d.lo, n + 1); else g.d.hi = Math.min(g.d.hi, n - 1);
  g.wait = 0.7; // now the rival's turn
}

// Smarts + Luck give you a head start: you're told a smaller range to begin with.
function guessNewDuel(m) {
  const g = m.g;
  g.duel++;
  if (g.duel >= g.opp.length || !g.opp.length) {
    const wins = g.results.filter(Boolean).length;
    return mgEnd({ raw: g.opp.length ? wins / g.opp.length * 90 + (g.bonus || 0) : 50 });
  }
  const secret = randInt(1, 100);
  const width = clamp(Math.round(100 - effStat(m.me, 'guess') * 4), 30, 100);
  const lo = clamp(secret - randInt(0, width - 1), 1, 100), hi = clamp(lo + width - 1, 1, 100);
  const rival = g.opp[g.duel];
  const rw = clamp(Math.round(100 - effStat(rival, 'guess') * 4), 30, 100);
  const rlo = clamp(secret - randInt(0, rw - 1), 1, 100);
  g.d = { secret, lo, hi: Math.max(hi, secret), mine: 0, rlo, rhi: Math.max(clamp(rlo + rw - 1, 1, 100), secret), over: false };
  g.turn = GUESS_TURN;
  g.lines = [`New duel against ${nm(rival)}! You go first.`];
}

// The rival guesses near the middle of what it knows (sloppier with low Smarts).
function guessRival(m) {
  const g = m.g, d = g.d, o = g.opp[g.duel];
  const sloppy = Math.max(0, 10 - o.stats.smt) * 1.5;
  const n = clamp(Math.round((d.rlo + d.rhi) / 2 + gauss() * sloppy), d.rlo, d.rhi);
  if (n === d.secret) return guessWin(m, false, n);
  g.lines.push(`${nm(o)} guessed ${n}: ${n < d.secret ? 'higher' : 'lower'}`);
  if (n < d.secret) { d.rlo = n + 1; d.lo = Math.max(d.lo, n + 1); } else { d.rhi = n - 1; d.hi = Math.min(d.hi, n - 1); }
}

function guessWin(m, mine, n) {
  const g = m.g, o = g.opp[g.duel];
  g.d.over = true;
  g.results.push(mine);
  // A quick win is worth a bit extra.
  if (mine) g.bonus = Math.min(10, (g.bonus || 0) + Math.max(0, 5 - g.d.mine) * 1.5);
  g.lines.push(mine ? `<span class="good">It was ${g.d.secret}! You win the duel!</span>` : `<span class="bad">${nm(o)} guessed ${n}. They win the duel!</span>`);
  g.wait = 1.6;
}
