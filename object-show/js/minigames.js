/* =====================================================================
   minigames.js: the CHALLENGES you actually play, plus the little
   "engine" that runs them. The two 2D games where you move around and
   push people (King of the Platform and Obstacle Course) live in
   arena.js, which adds them to the same GAMES list.

   Every mini-game is an object in GAMES with:
     help         one line explaining the controls
     pads         which on-screen buttons a phone needs ('act', 'arrows',
                  'lr', 'type' or 'quiz')
     init(m)      set up (m.g holds the game's own state)
     start(m)     optional: called when the countdown ends
     tick(m, dt)  move time forward by dt seconds
     key(m, name, down)   a key went down or up: 'left' 'right' 'up'
                  'down' 'act' (Space/Enter) or 'n1'..'n4' (number keys)
     draw(m)      returns the HTML for the play area
     side(m)      optional: HTML for the panel beside it
   A game ends by calling mgEnd({ raw }) with the player's score out of
   100 (the other objects get simulated scores, or the ones the game
   already rolled in m.aiScores), or mgEnd({ ranking }) with every
   contestant's id from first place to last.
   ===================================================================== */

let MG = null;   // the mini-game being played right now, or null
const held = { left: false, right: false, up: false, down: false, act: false }; // keys held down
const GAMES = {};

function startMinigame(kind, ids, onDone) {
  const players = ids.map(byId);
  MG = {
    kind, def: GAMES[kind], ids, me: me(), others: players.filter(c => !c.isPlayer), players,
    onDone, t: 0, phase: 'count', count: 3, aiScores: {}, scores: null,
    // This episode's twist (see TWISTS below), if the challenge got one.
    twist: S && S.cur && S.cur.kind === kind ? S.cur.twist || null : null,
  };
  // Some games start with a choice (like picking a partner): they set
  // `pickFirst`, wait in the 'pick' phase, and start the countdown themselves.
  if (MG.def.pickFirst) MG.phase = 'pick';
  for (const k in held) held[k] = false;
  MG.def.init(MG);
  showMinigame();
  wakeLoop();
}

// Moves the mini-game forward (called every frame by main.js).
function mgUpdate(dt) {
  if (!MG) return;
  if (MG.phase === 'count') {
    MG.count -= dt;
    if (MG.count <= 0) {
      MG.phase = 'play';
      if (MG.def.start) MG.def.start(MG);
    }
  } else if (MG.phase === 'play') {
    if (MG.twist === 'speed') dt *= TWIST_SPEED; // Speed Round: time runs faster
    MG.t += dt;
    MG.def.tick(MG, dt);
  }
}

function mgKey(name, down) {
  if (!MG) return;
  // Mirror Mode: your left and right (and up and down) are swapped.
  if (MG.twist === 'mirror') name = { left: 'right', right: 'left', up: 'down', down: 'up' }[name] || name;
  held[name] = down;
  if ((MG.phase === 'play' || MG.phase === 'pick') && MG.def.key) MG.def.key(MG, name, down);
}

// Ends the game and works out everyone's score out of 100.
function mgEnd(result) {
  if (!MG || MG.phase === 'over') return;
  MG.phase = 'over';
  const scores = {};
  if (result.ranking) {
    // Placings become scores: 1st = 100, last = 0, evenly spread between.
    const n = result.ranking.length;
    result.ranking.forEach((id, i) => { scores[id] = n > 1 ? Math.round(100 * (1 - i / (n - 1))) : 100; });
    MG.place = result.ranking.indexOf(PLAYER) + 1;
  } else {
    MG.ids.forEach(id => {
      scores[id] = id === PLAYER ? Math.round(clamp(result.raw, 0, 100))
        : (MG.aiScores[id] !== undefined ? MG.aiScores[id] : simScore(byId(id), MG.kind));
    });
    MG.place = MG.ids.filter(id => scores[id] > scores[PLAYER]).length + 1;
  }
  MG.scores = scores;
  renderMinigame();
}

// Finishes a 2D game instantly once the player is out of it (the "Skip" button).
function mgSkip() {
  if (!MG || MG.phase !== 'play') return;
  for (let guard = 0; MG.phase === 'play' && guard < 6000; guard++) {
    MG.t += 0.05;
    MG.def.tick(MG, 0.05);
  }
}

// "Continue" after the game: hand the scores back to whoever started it.
function mgContinue() {
  const done = MG.onDone, scores = MG.scores;
  MG = null;
  done(scores);
}

// ---------------------------------------------------------------------
// TWISTS (on request: challenge variants): about TWIST_CHANCE of
// challenges come with a random twist that changes how they play. `fits`
// says which challenges a twist can go on.
// ---------------------------------------------------------------------

const TWISTS = {
  speed:    { name: 'SPEED ROUND',  desc: 'Everything runs faster!', fits: k => !KINDS[k].creative },
  mirror:   { name: 'MIRROR MODE',  desc: 'Your left and right (and up and down) are swapped!', fits: k => !KINDS[k].creative && ['arrows', 'lr', 'arrowsact'].includes(GAMES[k].pads) },
  blackout: { name: 'BLACKOUT',     desc: 'The lights are out: you can only see what\'s close to you.', fits: k => KINDS[k].field || KINDS[k].plat },
  lowgrav:  { name: 'LOW GRAVITY',  desc: 'Floaty, extra-high jumps!', fits: k => KINDS[k].plat },
  ice:      { name: 'ICE',          desc: 'Everything is slippery: hard to start, hard to stop!', fits: k => KINDS[k].plat },
  double:   { name: 'DOUBLE PRIZE', desc: 'The winner gets two tokens instead of one!', fits: () => true },
};
const TWIST_ORDER = Object.keys(TWISTS);

// Maybe a twist for this challenge (null most of the time).
function pickTwist(kind) {
  if (!chance(TWIST_CHANCE)) return null;
  const ok = TWIST_ORDER.filter(t => TWISTS[t].fits(kind));
  return ok.length ? pick(ok) : null;
}

// Blackout: blanks every cell of a grid farther than a few steps from (cx, cy).
// Row 0 is left alone when it's the game's header line.
function fogGrid(grid, cx, cy, keepTop = true) {
  for (let y = keepTop ? 1 : 0; y < grid.length; y++) for (let x = 0; x < grid[0].length; x++) {
    if (((x - cx) / 2) ** 2 + (y - cy) ** 2 > TWIST_SIGHT ** 2) grid[y][x] = { ch: ' ', cls: '' };
  }
}

// ---------------------------------------------------------------------
// Drawing helpers: a "grid" is a list of rows, each a list of cells
// { ch, cls } (a character and the CSS class that colors it).
// ---------------------------------------------------------------------

function newGrid(w, h, ch = ' ', cls = '') {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => ({ ch, cls })));
}
function gput(g, x, y, ch, cls = '') {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = { ch, cls };
}
function gtext(g, x, y, str, cls = '') {
  Array.from(str).forEach((ch, i) => gput(g, x + i, y, ch, cls));
}

// Symbols outside plain ASCII may come from a different font with a
// different width, so each one goes in its own span with the .sym class,
// which forces it to exactly one character wide. Box-drawing characters
// are in the main font, so they don't need it.
const needsSym = ch => ch.codePointAt(0) > 126 && !(ch.codePointAt(0) >= 0x2500 && ch.codePointAt(0) <= 0x259f);

// Turns a grid into HTML, joining neighbours of the same color into one span.
function gridHtml(g) {
  return g.map(row => {
    let html = '', run = '', runCls = null;
    const flush = () => { if (run) html += runCls ? `<span class="${runCls}">${run}</span>` : run; run = ''; };
    for (const cell of row) {
      if (needsSym(cell.ch)) {
        flush();
        html += `<span class="sym ${cell.cls}">${esc(cell.ch)}</span>`;
        runCls = null;
        continue;
      }
      if (cell.cls !== runCls) { flush(); runCls = cell.cls; }
      run += esc(cell.ch);
    }
    flush();
    return html;
  }).join('\n');
}

// The color class for a contestant drawn in a game: their team's color
// before the merge, their own color after it. The player also gets .me.
function entCls(c) {
  const color = teamsActive() && S.cur.type === 'ep' && c.team !== null ? S.teams[c.team].color : c.color;
  return `o-${color}${c.isPlayer ? ' me' : ''}`;
}

// A bar like [#####.....] for progress from 0 to 1.
function bar(frac, width) {
  const filled = Math.round(clamp(frac, 0, 1) * width);
  return '#'.repeat(filled) + '.'.repeat(width - filled);
}

// Short name for tight spaces.
const shortName = (c, n) => (c.isPlayer ? 'YOU' : c.name).slice(0, n);

// ---------------------------------------------------------------------
// Bullseye (timing, uses Luck)
// ---------------------------------------------------------------------

GAMES.timing = {
  help: 'Press SPACE (or tap GO) when the marker is inside the [=] zone. The middle scores most. 5 rounds.',
  pads: 'act',
  init(m) {
    const s = effStat(m.me, 'timing');
    // Lucky objects get a wider zone: 3 cells at Luck 1, 8 at Luck 10.
    m.g = { w: 41, zone: clamp(3 + Math.floor(s / 2), 2, 10), round: 0, total: 0, wait: 0, log: [] };
    bullseyeRound(m.g);
  },
  tick(m, dt) {
    const g = m.g;
    if (g.wait > 0) {
      g.wait -= dt;
      if (g.wait <= 0) {
        if (g.round >= 5) return mgEnd({ raw: g.total });
        bullseyeRound(g);
      }
      return;
    }
    g.pos += g.dir * (14 + g.round * 5) * dt;
    if (g.pos >= g.w - 1) { g.pos = g.w - 1; g.dir = -1; }
    if (g.pos <= 0) { g.pos = 0; g.dir = 1; }
    // Not pressing at all for 6 seconds counts as a miss, so the game can't stall.
    g.roundT = (g.roundT || 0) + dt;
    if (g.roundT > 6) { g.roundT = 0; g.last = 0; g.stopAt = Math.round(g.pos); g.log.push(0); g.wait = 0.9; }
  },
  key(m, name, down) {
    const g = m.g;
    if (!down || name !== 'act' || g.wait > 0) return;
    const stop = Math.round(g.pos);
    const d = Math.abs(stop - g.center);
    const half = (g.zone - 1) / 2;
    const pts = d <= half ? Math.round(20 - d * (6 / Math.max(half, 1))) : Math.max(0, Math.round(10 - (d - half) * 1.5));
    g.total += pts;
    g.last = pts;
    g.stopAt = stop;
    g.log.push(pts);
    g.wait = 0.9;
  },
  draw(m) {
    const g = m.g, grid = newGrid(g.w + 2, 8);
    gtext(grid, 0, 0, `ROUND ${g.round}/5`);
    gtext(grid, g.w - 9, 0, `SCORE ${String(g.total).padStart(3)}`, 'hl');
    const half = Math.floor(g.zone / 2);
    gput(grid, 0, 3, '[');
    gput(grid, g.w + 1, 3, ']');
    for (let x = 0; x < g.w; x++) {
      const inZone = Math.abs(x - g.center) <= half;
      gput(grid, x + 1, 3, x === g.center ? '+' : inZone ? '=' : '-', inZone ? 'zone' : 'dim');
    }
    const at = g.stopAt !== null ? g.stopAt : Math.round(g.pos);
    gput(grid, at + 1, 2, 'v', 'me-fg');
    gput(grid, at + 1, 4, '^', 'me-fg');
    if (g.last !== null) gtext(grid, 0, 6, g.last >= 16 ? `BULLSEYE! +${g.last}` : g.last >= 10 ? `Nice! +${g.last}` : g.last > 0 ? `Close... +${g.last}` : 'Missed! +0', g.last >= 10 ? 'good' : 'bad');
    gtext(grid, 0, 7, g.log.map(p => String(p).padStart(2)).join(' '), 'dim');
    return gridHtml(grid);
  },
};

function bullseyeRound(g) {
  g.round++;
  g.roundT = 0;
  const half = Math.ceil(g.zone / 2);
  g.center = randInt(half + 1, g.w - 2 - half);
  g.pos = chance(0.5) ? 0 : g.w - 1;
  g.dir = g.pos === 0 ? 1 : -1;
  g.last = null;
  g.stopAt = null;
}

// ---------------------------------------------------------------------
// Spelling Bee (typing, uses Speed)
// ---------------------------------------------------------------------

// How long a simulated object takes to type all five phrases, from its score.
const typingTime = score => 8 + (100 - score) * 0.3;

GAMES.typing = {
  help: 'Type each phrase in the box. When it matches, the next one appears. Capitals don\'t matter.',
  pads: 'type',
  init(m) {
    const s = effStat(m.me, 'typing');
    // Speed shaves time off your result: x1.08 at Speed 1, x0.9 at Speed 10.
    m.g = { phrases: shuffle(TYPE_PHRASES).slice(0, 5), idx: 0, typed: '', mult: clamp(1.1 - s * 0.02, 0.8, 1.15), limit: 30, rivals: shuffle(m.others).slice(0, 7) };
    m.others.forEach(c => { m.aiScores[c.id] = simScore(c, 'typing'); });
  },
  start() { const box = $('mgType'); box.value = ''; box.focus(); },
  tick(m) { if (m.t >= m.g.limit) typingDone(m); },
  input(m, text) {
    const g = m.g;
    g.typed = text.toLowerCase();
    if (g.typed.trim() === g.phrases[g.idx]) {
      g.idx++;
      g.typed = '';
      $('mgType').value = '';
      if (g.idx >= g.phrases.length) typingDone(m);
    }
  },
  draw(m) {
    const g = m.g;
    const phrase = g.phrases[Math.min(g.idx, g.phrases.length - 1)];
    // Color what's typed so far: green while it matches, red from the first mistake.
    let ok = 0;
    while (ok < g.typed.length && g.typed[ok] === phrase[ok]) ok++;
    const wrong = g.typed.length > ok;
    const word = `<span class="good">${esc(phrase.slice(0, ok))}</span>` +
      (wrong ? `<span class="bad">${esc(phrase.slice(ok, ok + 1) || ' ')}</span>${esc(phrase.slice(ok + 1))}` : `<span class="hl">${esc(phrase.slice(ok))}</span>`);
    const myFrac = (g.idx + (g.idx < g.phrases.length ? ok / phrase.length : 0)) / g.phrases.length;
    const rows = [`PHRASE ${Math.min(g.idx + 1, 5)}/5      TIME ${Math.max(0, g.limit - m.t).toFixed(1)}`, '', `   ${word}`, ''];
    rows.push(`<span class="${entCls(m.me)}"><span class="sym">${esc(m.me.sym)}</span>${esc(shortName(m.me, 10).padEnd(10))}</span> [${bar(myFrac, 24)}]`);
    for (const c of g.rivals) {
      const frac = m.t / typingTime(m.aiScores[c.id]);
      rows.push(`<span class="${entCls(c)}"><span class="sym">${esc(c.sym)}</span>${esc(shortName(c, 10).padEnd(10))}</span> [${bar(frac, 24)}]${frac >= 1 ? ' <span class="dim">done</span>' : ''}`);
    }
    return rows.join('\n');
  },
};

function typingDone(m) {
  const g = m.g;
  const raw = g.idx >= g.phrases.length ? 100 - (m.t * g.mult - 8) / 0.3 : (g.idx / g.phrases.length) * 25;
  $('mgType').blur();
  mgEnd({ raw });
}

// ---------------------------------------------------------------------
// Recall (memory, uses Smarts)
// ---------------------------------------------------------------------

const ARROW_SYM = { up: '▲', right: '►', down: '▼', left: '◄' };
const ARROW_NAMES = ['up', 'right', 'down', 'left'];

GAMES.memory = {
  help: 'Watch the arrows light up, then repeat them with the arrow keys or WASD. One mistake ends it.',
  pads: 'arrows',
  init(m) {
    const s = effStat(m.me, 'memory');
    // Smarter objects see each arrow for longer: 0.45 s at Smarts 1, 0.85 s at 10.
    m.g = { seq: [pick(ARROW_NAMES), pick(ARROW_NAMES), pick(ARROW_NAMES)], show: clamp(0.4 + s * 0.045, 0.3, 1.0), stage: 'show', i: 0, timer: 0.6, lit: null, best: 0, flash: null };
  },
  tick(m, dt) {
    const g = m.g;
    if (g.flash) { g.flash.t -= dt; if (g.flash.t <= 0) g.flash = null; }
    // 6 seconds without pressing anything while it's your turn ends the game.
    if (g.stage === 'input') { g.idle = (g.idle || 0) + dt; if (g.idle > 6) { g.stage = 'fail'; g.timer = 0.6; g.idle = 0; } }
    else g.idle = 0;
    g.timer -= dt;
    if (g.timer > 0) return;
    if (g.stage === 'show') {
      if (g.lit === null) {
        if (g.i >= g.seq.length) { g.stage = 'input'; g.i = 0; return; }
        g.lit = g.seq[g.i];
        g.timer = g.show;
      } else {
        g.lit = null;
        g.i++;
        g.timer = 0.18;
      }
    } else if (g.stage === 'between') {
      g.seq.push(pick(ARROW_NAMES));
      g.stage = 'show';
      g.i = 0;
      g.timer = 0.4;
    } else if (g.stage === 'fail') {
      mgEnd({ raw: (g.best - 2) * 10 });
    }
  },
  key(m, name, down) {
    const g = m.g;
    if (!down || g.stage !== 'input' || !ARROW_SYM[name]) return;
    const right = name === g.seq[g.i];
    g.flash = { key: name, t: 0.2, ok: right };
    g.idle = 0;
    if (right) {
      g.i++;
      if (g.i >= g.seq.length) {
        g.best = g.seq.length;
        if (g.best >= 12) return mgEnd({ raw: 100 });
        g.stage = 'between';
        g.timer = 0.7;
      }
    } else {
      g.stage = 'fail';
      g.timer = 1.1;
    }
  },
  draw(m) {
    const g = m.g, grid = newGrid(33, 13);
    const status = g.stage === 'show' ? 'WATCH...' : g.stage === 'input' ? `YOUR TURN  ${g.i}/${g.seq.length}` : g.stage === 'between' ? 'CORRECT! One more...' : 'WRONG!';
    gtext(grid, 0, 0, status, g.stage === 'fail' ? 'bad' : g.stage === 'between' ? 'good' : 'hl');
    gtext(grid, 22, 0, `LENGTH ${g.seq.length}`, 'dim');
    const spots = { up: [13, 2], left: [4, 6], right: [22, 6], down: [13, 9] };
    for (const name of ARROW_NAMES) {
      const [x, y] = spots[name];
      let cls = 'dim';
      if (g.lit === name) cls = 'lit';
      if (g.flash && g.flash.key === name) cls = g.flash.ok ? 'lit-ok' : 'lit-bad';
      gtext(grid, x, y, '+-----+', cls);
      gtext(grid, x, y + 1, '|     |', cls);
      gput(grid, x + 3, y + 1, ARROW_SYM[name], cls);
      gtext(grid, x, y + 2, '+-----+', cls);
    }
    gtext(grid, 0, 12, `Best so far: ${g.best}`, 'dim');
    return gridHtml(grid);
  },
};

// ---------------------------------------------------------------------
// Tower Climb (mash, uses Strength)
// ---------------------------------------------------------------------

GAMES.mash = {
  help: 'Mash SPACE (or tap GO) as fast as you can for 10 seconds to climb the tower.',
  pads: 'act',
  init(m) {
    const s = effStat(m.me, 'mash');
    // Each press climbs a bit more for strong objects.
    m.g = { presses: 0, mult: (0.85 + s * 0.03) * 1.1, len: 10, rivals: shuffle(m.others).slice(0, 7) };
    m.others.forEach(c => { m.aiScores[c.id] = simScore(c, 'mash'); });
  },
  tick(m) { if (m.t >= m.g.len) mgEnd({ raw: m.g.presses * m.g.mult }); },
  key(m, name, down) { if (down && name === 'act') m.g.presses++; },
  draw(m) {
    const g = m.g, cols = [m.me, ...g.rivals], H = 12;
    const grid = newGrid(cols.length * 6 + 1, H + 4);
    gtext(grid, 0, 0, `TIME ${Math.max(0, g.len - m.t).toFixed(1)}   PRESSES ${g.presses}`, 'hl');
    const frac = Math.min(1, m.t / g.len);
    cols.forEach((c, i) => {
      const x = i * 6 + 1;
      const height = c.isPlayer ? g.presses * g.mult : m.aiScores[c.id] * frac * (0.9 + 0.1 * Math.sin(m.t * 3 + i));
      const row = H - Math.round(clamp(height, 0, 100) / 100 * (H - 1));
      gtext(grid, x, 1, '~~~', 'zone');
      for (let y = 2; y <= H + 1; y++) { gput(grid, x, y, '|', 'dim'); gput(grid, x + 2, y, '|', 'dim'); if (y % 2 === 0) gput(grid, x + 1, y, '-', 'dim'); }
      gput(grid, x + 1, row + 1, c.sym, entCls(c));
      gtext(grid, x - 1, H + 2, shortName(c, 5), c.isPlayer ? 'hl' : 'dim');
    });
    return gridHtml(grid);
  },
};

// ---------------------------------------------------------------------
// Falling Junk (dodge, uses Speed)
// ---------------------------------------------------------------------

GAMES.dodge = {
  help: 'Move left and right (arrows or A/D) to dodge the junk. Survive 25 seconds. Three hits and you\'re out!',
  pads: 'lr',
  init(m) {
    const s = effStat(m.me, 'dodge');
    m.g = { w: 31, h: 14, x: 15, junk: [], spawn: 0.6, lives: 3, hits: 0, inv: 0, moveCd: 0, moveT: clamp(0.16 - s * 0.008, 0.05, 0.2), len: 25, outAt: {}, outs: [] };
    // Each rival is knocked out at a time that matches its simulated score.
    m.others.forEach(c => {
      const score = simScore(c, 'dodge');
      m.aiScores[c.id] = score;
      m.g.outAt[c.id] = score >= 92 ? Infinity : score / 92 * m.g.len;
    });
  },
  tick(m, dt) {
    const g = m.g;
    g.moveCd -= dt;
    const dir = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    if (dir && g.moveCd <= 0) { g.x = clamp(g.x + dir, 0, g.w - 1); g.moveCd = g.moveT; }
    g.spawn -= dt;
    if (g.spawn <= 0) {
      // Later on, some junk aims right at you.
      const x = m.t > 10 && chance(0.3) ? g.x : randInt(0, g.w - 1);
      g.junk.push({ x, y: 0, v: 5 + m.t * 0.28, ch: pick(['#', '@', '%', '&', '*', '$']) });
      g.spawn = Math.max(0.1, 0.5 - m.t * 0.016);
    }
    g.inv -= dt;
    for (const j of g.junk) {
      j.y += j.v * dt;
      if (!j.hit && Math.floor(j.y) === g.h - 1 && j.x === g.x && g.inv <= 0) {
        j.hit = true;
        g.hits++;
        g.lives--;
        g.inv = 0.9;
      }
    }
    g.junk = g.junk.filter(j => j.y < g.h && !j.hit);
    for (const c of m.others) if (!g.outs.includes(c.id) && m.t >= g.outAt[c.id]) g.outs.push(c.id);
    if (g.lives <= 0) return mgEnd({ raw: 85 * m.t / g.len });
    if (m.t >= g.len) return mgEnd({ raw: 100 - 5 * g.hits });
  },
  key(m, name, down) {
    const g = m.g;
    if (!down || (name !== 'left' && name !== 'right')) return;
    g.x = clamp(g.x + (name === 'right' ? 1 : -1), 0, g.w - 1);
    g.moveCd = g.moveT * 1.6; // a tap moves once; holding repeats after a short pause
  },
  draw(m) {
    const g = m.g, grid = newGrid(g.w + 2, g.h + 2);
    gtext(grid, 0, 0, `TIME ${Math.max(0, g.len - m.t).toFixed(1)}`, 'hl');
    gtext(grid, g.w - 10, 0, 'LIVES ' + '♥'.repeat(Math.max(0, g.lives)) + '·'.repeat(3 - Math.max(0, g.lives)), 'bad');
    for (let y = 1; y <= g.h; y++) { gput(grid, 0, y, '|', 'dim'); gput(grid, g.w + 1, y, '|', 'dim'); }
    for (const j of g.junk) gput(grid, j.x + 1, Math.floor(j.y) + 1, j.ch, 'junk');
    const blink = g.inv > 0 && Math.floor(g.inv * 10) % 2 === 0;
    if (!blink) gput(grid, g.x + 1, g.h, m.me.sym, entCls(m.me));
    gtext(grid, 0, g.h + 1, '+' + '-'.repeat(g.w) + '+', 'dim');
    if (m.twist === 'blackout') fogGrid(grid, g.x + 1, g.h); // Blackout twist
    return gridHtml(grid);
  },
  side(m) {
    const g = m.g;
    const still = m.others.length - g.outs.length;
    return `<div class="dim">Still dodging: ${still + (g.lives > 0 ? 1 : 0)}</div>` +
      g.outs.slice(-8).reverse().map(id => `<div>${nm(byId(id))} <span class="bad">OUT</span></div>`).join('');
  },
};

// ---------------------------------------------------------------------
// Pop Quiz (quiz, uses Smarts)
// ---------------------------------------------------------------------

// Each question maker returns { q, options: [4 HTML strings], answer: index } or null.
function quizQuestion(type) {
  const castPool = shuffle(S.cast);
  const four = (right, wrongs) => {
    const options = shuffle([right, ...wrongs.slice(0, 3)]);
    return { options, answer: options.indexOf(right) };
  };
  const numbers = (ans, spread) => {
    const set = new Set([ans]);
    while (set.size < 4) set.add(ans + randInt(-spread, spread));
    return four(String(ans), [...set].filter(v => v !== ans).map(String));
  };
  if (type === 'times') {
    const a = randInt(3, 12), b = randInt(3, 12);
    return Object.assign({ q: `What is ${a} × ${b}?` }, numbers(a * b, 12));
  }
  if (type === 'plus') {
    const a = randInt(10, 60), b = randInt(10, 60), c = randInt(1, 20);
    return Object.assign({ q: `What is ${a} + ${b} + ${c}?` }, numbers(a + b + c, 10));
  }
  if (type === 'symbol') {
    const [right, ...wrongs] = castPool;
    return Object.assign({ q: `Which contestant has the symbol <span class="sym o-${right.color}">${esc(right.sym)}</span> ?` }, four(esc(right.name), wrongs.map(c => esc(c.name))));
  }
  if (type === 'stat') {
    const stat = pick(STATS);
    const four4 = [];
    for (const c of shuffle(alive())) if (!four4.some(o => o.stats[stat.id] === c.stats[stat.id])) four4.push(c);
    if (four4.length < 4) return null;
    const opts = four4.slice(0, 4).sort((a, b) => b.stats[stat.id] - a.stats[stat.id]);
    return Object.assign({ q: `Who has the most ${stat.name}?` }, four(nm(opts[0]), opts.slice(1).map(nm)));
  }
  if (type === 'elim') {
    if (!S.history.length) return null;
    const h = pick(S.history);
    const right = byId(h.out);
    return Object.assign({ q: `Who was eliminated in Episode ${h.ep}?` }, four(nm(right), castPool.filter(c => c !== right).map(nm)));
  }
  if (type === 'trait') {
    const tag = pick(['paper', 'metal', 'food', 'electronic', 'musical', 'plant', 'sporty', 'toy', 'clothing']);
    const yes = shuffle(OBJECTS.filter(o => o.tags.includes(tag)));
    const no = shuffle(OBJECTS.filter(o => !o.tags.includes(tag)));
    return Object.assign({ q: `Which of these is ${TAGS[tag].label}?` }, four(esc(yes[0].name), no.map(o => esc(o.name))));
  }
  if (type === 'left') {
    return Object.assign({ q: 'How many contestants are still in the game?' }, numbers(alive().length, 3));
  }
  if (type === 'host') {
    return Object.assign({ q: 'What is the host of this show called?' }, four(HOST.name, ['Bullhorn', 'Whistle', 'Speaker Box']));
  }
  return null;
}

function makeQuiz(count) {
  const out = [];
  for (const type of shuffle(['times', 'plus', 'symbol', 'stat', 'elim', 'trait', 'left', 'host', 'trait', 'times'])) {
    if (out.length >= count) break;
    const q = quizQuestion(type);
    if (q && !out.some(o => o.q === q.q)) out.push(q);
  }
  while (out.length < count) out.push(quizQuestion('times'));
  return out;
}

GAMES.quiz = {
  help: 'Answer with the number keys 1-4, or tap an answer. Faster right answers score more.',
  pads: 'quiz',
  init(m) {
    const s = effStat(m.me, 'quiz');
    // Smarter objects get more time per question: 6.6 s at Smarts 1, 12 s at 10.
    m.g = { qs: makeQuiz(5), i: 0, limit: clamp(6 + s * 0.6, 4, 14), total: 0, shown: null };
    m.g.timer = m.g.limit;
  },
  tick(m, dt) {
    const g = m.g;
    if (g.shown) {
      g.shown.t -= dt;
      if (g.shown.t <= 0) {
        g.shown = null;
        g.i++;
        g.timer = g.limit;
        if (g.i >= g.qs.length) mgEnd({ raw: g.total });
      }
      return;
    }
    g.timer -= dt;
    if (g.timer <= 0) quizAnswer(m, -1);
  },
  key(m, name, down) {
    const n = { n1: 0, n2: 1, n3: 2, n4: 3 }[name];
    if (down && n !== undefined && !m.g.shown) quizAnswer(m, n);
  },
  draw(m) {
    const g = m.g, q = g.qs[Math.min(g.i, g.qs.length - 1)];
    let html = `QUESTION ${Math.min(g.i + 1, 5)}/5   <span class="hl">SCORE ${g.total}</span>\nTIME [${bar(g.timer / g.limit, 20)}]\n\n${q.q}\n\n`;
    q.options.forEach((opt, i) => {
      let cls = 'qopt';
      if (g.shown) {
        if (i === q.answer) cls += ' right';
        else if (i === g.shown.n) cls += ' wrong';
      }
      html += `<span class="${cls}" data-key="n${i + 1}">[${i + 1}] ${opt}</span>\n`;
    });
    if (g.shown) html += `\n${g.shown.ok ? `<span class="good">Correct! +${g.shown.pts}</span>` : g.shown.n < 0 ? '<span class="bad">Too slow!</span>' : '<span class="bad">Wrong!</span>'}`;
    return html;
  },
};

function quizAnswer(m, n) {
  const g = m.g, q = g.qs[g.i];
  const ok = n === q.answer;
  const pts = ok ? Math.round(12 + 8 * (g.timer / g.limit)) : 0;
  g.total += pts;
  g.shown = { n, ok, pts, t: 1.2 };
}

// ---------------------------------------------------------------------
// Talent Show (talent, uses Charm)
// ---------------------------------------------------------------------

const LANES = ['left', 'down', 'up', 'right'];

GAMES.talent = {
  help: 'Notes fall down four lanes. Press the matching arrow (or WASD) as each note reaches the line.',
  pads: 'arrows',
  init(m) {
    const s = effStat(m.me, 'talent');
    const notes = [];
    let t = 1.5;
    for (let i = 0; i < 24; i++) {
      notes.push({ t, lane: pick(LANES), hit: null });
      t += pick([0.45, 0.6, 0.6, 0.75, 0.9]);
    }
    // Charming objects get more forgiving timing: 0.10 s each way at Charm 1, 0.21 s at 10.
    m.g = { notes, win: clamp(0.09 + s * 0.012, 0.07, 0.25), travel: 1.8, h: 13, sum: 0, judge: null, combo: 0, flash: null, end: t + 0.6 };
  },
  tick(m, dt) {
    const g = m.g;
    for (const n of g.notes) {
      if (n.hit === null && m.t > n.t + g.win) { n.hit = 0; g.combo = 0; g.judge = { text: 'MISS', t: 0.5 }; }
    }
    if (g.judge) { g.judge.t -= dt; if (g.judge.t <= 0) g.judge = null; }
    if (g.flash) { g.flash.t -= dt; if (g.flash.t <= 0) g.flash = null; }
    if (m.t >= g.end) mgEnd({ raw: g.sum / g.notes.length * 100 });
  },
  key(m, name, down) {
    const g = m.g;
    if (!down || !LANES.includes(name)) return;
    g.flash = { lane: name, t: 0.12 };
    let best = null;
    for (const n of g.notes) {
      if (n.hit === null && n.lane === name && Math.abs(n.t - m.t) <= g.win && (!best || Math.abs(n.t - m.t) < Math.abs(best.t - m.t))) best = n;
    }
    if (!best) return;
    best.hit = Math.abs(best.t - m.t) <= g.win * 0.45 ? 1 : 0.6;
    g.sum += best.hit;
    g.combo++;
    g.judge = { text: best.hit === 1 ? 'PERFECT!' : 'GOOD', t: 0.5 };
  },
  draw(m) {
    const g = m.g, grid = newGrid(27, g.h + 2), hitRow = g.h - 1;
    gtext(grid, 0, 0, `SCORE ${Math.round(g.sum / g.notes.length * 100)}`, 'hl');
    gtext(grid, 16, 0, `COMBO ${g.combo}`, 'dim');
    LANES.forEach((lane, i) => {
      const x = 3 + i * 6;
      for (let y = 1; y < hitRow; y++) gput(grid, x, y, ':', 'dim');
      gput(grid, x, hitRow, ARROW_SYM[lane], g.flash && g.flash.lane === lane ? 'lit' : 'zone');
    });
    gtext(grid, 0, hitRow, '--', 'dim');
    gtext(grid, 25, hitRow, '--', 'dim');
    for (const n of g.notes) {
      if (n.hit !== null) continue;
      const row = Math.round((1 - (n.t - m.t) / g.travel) * (hitRow - 1)) + 1;
      if (row >= 1 && row <= hitRow) gput(grid, 3 + LANES.indexOf(n.lane) * 6, row, ARROW_SYM[n.lane], 'note');
    }
    if (g.judge) gtext(grid, 9, g.h + 1, g.judge.text, g.judge.text === 'MISS' ? 'bad' : 'good');
    return gridHtml(grid);
  },
};
