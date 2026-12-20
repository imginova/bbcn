/* =====================================================================
   platform.js: the PLATFORMER challenges, seen from the side. Run with
   the arrow keys (or A/D) and jump with SPACE (or up/W).

     Platform Race (Speed + Strength): race right over gaps and blocks to
       the flag. Fall in a pit and you're put back a little way behind.
     Climb the Tower (Strength + Speed): jump up a tall tower of ledges.
       Whoever is highest when time runs out wins.
     Lava Rising (Speed + Smarts): the lava keeps rising. Touch it and
       you're out. Last one standing wins.
     Coin Grab (Speed + Luck): grab the coins that keep popping up.
       Bump into someone hard enough and they drop one.

   How the "physics" works: everyone is a box one cell big that has a
   speed across (vx) and up/down (vy). Gravity pulls vy down every
   moment. The level is a grid of tiles:
     '#'  solid ground or wall
     '='  a ledge: you can jump up through it and land on top
     '~'  lava or a pit (only drawn; falling off the map is what hurts)
   Speed makes you run faster; Strength makes you jump higher and bump
   harder. Everyone, computer objects included, plays by the same rules.
   ===================================================================== */

const PLAT = {
  gravity: 42,                         // cells per second per second
  runSpeed: s => 4.5 + s * 0.55,       // top running speed (cells/s): 5 at Speed 1, 10 at Speed 10
  jumpHeight: s => 3.4 + s * 0.09,     // how high a jump goes (cells): ledges are 3 apart
  accel: 45, friction: 35,             // how quickly you speed up and slow down
};

// ---------------------------------------------------------------------
// The shared engine
// ---------------------------------------------------------------------

function platTile(lv, x, y) {
  const row = lv.tiles[Math.floor(y)];
  return row ? row[Math.floor(x)] || ' ' : ' ';
}
const platSolid = (lv, x, y) => platTile(lv, x, y) === '#' || (x < 0 || x >= lv.W);

function platEnt(c, x, y) {
  return { c, x, y, vx: 0, vy: 0, ground: false, out: false, done: false, coins: 0, stun: 0, best: y, think: 0, want: 0, jumpReq: false, stuckT: 0, lastX: x };
}

// One small physics step for one object: run, fall, land, bump heads.
function platMove(m, lv, e, dt) {
  const tw = m.twist;
  const g = PLAT.gravity * (tw === 'lowgrav' ? 0.55 : 1);
  const top = PLAT.runSpeed(moveSpeed(e.c));
  const fric = PLAT.friction * (tw === 'ice' ? 0.15 : 1);
  if (e.stun > 0) { e.stun -= dt; e.want = 0; }
  // Running: speed up toward where you want to go, slow down when you let go.
  if (e.want) e.vx = clamp(e.vx + e.want * PLAT.accel * (tw === 'ice' ? 0.35 : 1) * dt, -top, top);
  else e.vx = Math.sign(e.vx) * Math.max(0, Math.abs(e.vx) - fric * dt);
  if (e.jumpReq && e.ground && e.stun <= 0) {
    e.vy = -Math.sqrt(2 * g * PLAT.jumpHeight(effStat(e.c, m.kind)));
    e.ground = false;
  }
  e.jumpReq = false;
  e.vy = Math.min(e.vy + g * dt, 30);

  // Across: stop at walls.
  let nx = e.x + e.vx * dt;
  const edge = e.vx > 0 ? nx + 0.8 : nx;
  if (platSolid(lv, edge, e.y + 0.05) || platSolid(lv, edge, e.y + 0.95)) { nx = e.vx > 0 ? Math.floor(edge) - 0.8 - 0.001 : Math.floor(edge) + 1; e.vx = 0; }
  e.x = nx;

  // Up and down: land on ground and ledges, bump your head on ground.
  let ny = e.y + e.vy * dt;
  e.ground = false;
  if (e.vy > 0) {
    const footRow = Math.floor(ny + 1);
    const wasAbove = e.y + 1 <= footRow + 0.001;
    for (const fx of [e.x + 0.05, e.x + 0.75]) {
      const t = platTile(lv, fx, footRow);
      if (t === '#' || (t === '=' && wasAbove)) { ny = footRow - 1; e.vy = 0; e.ground = true; break; }
    }
  } else if (e.vy < 0) {
    for (const fx of [e.x + 0.05, e.x + 0.75]) {
      if (platTile(lv, fx, ny) === '#') { ny = Math.floor(ny) + 1; e.vy = 0; break; }
    }
  }
  e.y = ny;
}

// Objects that run into each other get bumped apart. The stronger one (and
// the one moving faster) pushes harder. Returns pairs that bumped hard.
function platBumps(m, ents) {
  const hard = [];
  for (let i = 0; i < ents.length; i++) for (let j = i + 1; j < ents.length; j++) {
    const a = ents[i], b = ents[j];
    if (a.out || b.out || a.done || b.done) continue;
    const dx = b.x - a.x, dy = b.y - a.y;
    if (Math.abs(dx) >= 0.8 || Math.abs(dy) >= 0.9) continue;
    // Computer objects don't shove their friends.
    const dir = dx >= 0 ? 1 : -1;
    const push = (from, to, sign) => {
      if (!from.c.isPlayer && S.rel[from.c.id][to.c.id] >= FRIEND) return;
      const power = 3 + clamp(effStat(from.c, m.kind) - effStat(to.c, m.kind), -3, 4) * 0.7 + Math.abs(from.vx) * 0.4;
      to.vx = sign * power;
      if (power > 6) { to.stun = 0.25; hard.push([from, to]); }
    };
    if (Math.abs(a.vx) >= Math.abs(b.vx)) push(a, b, dir); else push(b, a, -dir);
    // Pull them apart so they don't stick together.
    const overlap = 0.8 - Math.abs(dx);
    a.x -= dir * overlap / 2;
    b.x += dir * overlap / 2;
  }
  return hard;
}

// Runs the physics in small steps (so nobody falls through a ledge).
function platPhysics(m, lv, dt, think) {
  const g = m.g;
  for (let left = dt; left > 0; left -= 0.01) {
    const step = Math.min(0.01, left);
    for (const e of g.ents) if (!e.out && !e.done) platMove(m, lv, e, step);
  }
  for (const e of g.ents) {
    if (e.out || e.done) continue;
    if (e.c.isPlayer) e.want = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    else { e.think -= dt; if (e.think <= 0) { think(e); e.think = rand(0.06, 0.16) * (1.3 - e.c.stats.smt * 0.04); } }
    e.best = Math.min(e.best, e.y);
  }
  return platBumps(m, g.ents.filter(e => !e.out && !e.done));
}

// The player's keys: SPACE / up jumps (the running is read from held keys).
function platKey(m, name, down) {
  if (!down || (name !== 'act' && name !== 'up')) return;
  const e = m.g.ents.find(o => o.c.isPlayer);
  if (e && !e.out && !e.done) e.jumpReq = true;
}

// Draws the part of the level around (cx, cy), view w x h cells.
function platView(m, lv, cx, cy, w, h, extra) {
  const g = m.g, grid = newGrid(w, h);
  const x0 = clamp(Math.round(cx - w / 2), 0, Math.max(0, lv.W - w));
  const y0 = clamp(Math.round(cy - h / 2), 0, Math.max(0, lv.H - h));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = platTile(lv, x0 + x, y0 + y);
    if (t === '#') gput(grid, x, y, '#', 'wall');
    else if (t === '=') gput(grid, x, y, '=', 'plat-ledge');
    else if (t === '~') gput(grid, x, y, '~', 'lava');
    else if (t === 'F') gput(grid, x, y, '▐', 'zone');
  }
  if (extra) extra(grid, x0, y0);
  for (const e of g.ents) {
    if (e.out || e.done) continue;
    gput(grid, Math.round(e.x + 0.4) - x0, Math.floor(e.y + 0.5) - y0, e.c.sym, entCls(e.c));
  }
  const me = g.ents.find(e => e.c.isPlayer);
  if (m.twist === 'blackout' && me) fogGrid(grid, Math.round(me.x) - x0, Math.floor(me.y) - y0);
  return gridHtml(grid);
}

// A tower of ledges for Climb the Tower and Lava Rising: solid walls on the
// sides, a floor, and every 3 rows two or three ledges.
function makeTower(W, H) {
  const tiles = Array.from({ length: H }, () => Array(W).fill(' '));
  for (let y = 0; y < H; y++) { tiles[y][0] = '#'; tiles[y][W - 1] = '#'; }
  tiles[H - 1].fill('#');
  // Every row has at least one ledge close above a ledge in the row below,
  // so there's always a way up; the other ledges go anywhere.
  let below = [{ x: 1, len: W - 2 }];
  for (let y = H - 4; y >= 2; y -= 3) {
    const segs = [];
    const from = pick(below), len0 = randInt(4, 8);
    segs.push({ x: clamp(from.x + randInt(-3, from.len), 1, W - 1 - len0), len: len0 });
    for (let s = 0; s < randInt(1, 2); s++) { const len = randInt(4, 8); segs.push({ x: randInt(1, W - 1 - len), len }); }
    for (const sg of segs) for (let i = 0; i < sg.len; i++) tiles[y][sg.x + i] = '=';
    below = segs;
  }
  return { W, H, tiles };
}

// A computer object climbing: pick a ledge a few rows up, run under it, jump.
function climbThink(m, lv, e) {
  const fx = Math.floor(e.x + 0.4), fy = Math.floor(e.y);
  if (!e.goal || fy <= e.goal.y || chance(0.05)) {
    let best = null;
    for (let dy = 2; dy <= 4; dy++) {
      const row = lv.tiles[fy + 1 - dy];
      if (!row) continue;
      for (let x = 1; x < lv.W - 1; x++) {
        if (row[x] !== '=') continue;
        const d = Math.abs(x - fx) + dy * 0.5 + rand(0, 2);
        if (!best || d < best.d) best = { x, y: fy + 1 - dy, d };
      }
    }
    e.goal = best;
  }
  if (!e.goal) { e.want = pick([-1, 1]); if (e.ground && chance(0.3)) e.jumpReq = true; return; }
  const dx = e.goal.x - fx;
  e.want = Math.abs(dx) > 1 ? Math.sign(dx) : 0;
  if (e.ground && Math.abs(dx) <= 2 && chance(0.6 + e.c.stats.smt * 0.03)) e.jumpReq = true;
}

// ---------------------------------------------------------------------
// Platform Race
// ---------------------------------------------------------------------

GAMES.platrace = {
  help: 'Run right with the arrow keys, jump with SPACE (or up). Jump over gaps and blocks; fall in a pit and you\'re put back a little. First to the flag wins. Bump into others to knock them back!',
  pads: 'arrowsact',
  cols: 46,
  init(m) {
    const W = 150, H = 14, tiles = Array.from({ length: H }, () => Array(W).fill(' '));
    let x = 0;
    while (x < W) {
      const ground = x < 10 ? 12 : randInt(6, 14);
      for (let i = 0; i < ground && x < W; i++, x++) { tiles[H - 2][x] = '#'; tiles[H - 1][x] = '#'; }
      if (x > 14 && chance(0.4)) { const bx = x - randInt(2, 5); tiles[H - 3][bx] = '#'; if (chance(0.4)) tiles[H - 4][bx] = '#'; }
      if (x < W - 12) { const gap = randInt(2, 4); for (let i = 0; i < gap && x < W; i++, x++) tiles[H - 1][x] = '~'; }
      if (chance(0.5) && x < W - 12) { const px = x - randInt(4, 8), py = H - randInt(5, 7); for (let i = 0; i < randInt(3, 6); i++) if (tiles[py][px + i] !== undefined) tiles[py][px + i] = '='; }
    }
    for (let i = W - 14; i < W; i++) { tiles[H - 2][i] = '#'; tiles[H - 1][i] = '#'; tiles[H - 1][i] = '#'; }
    for (let y = 0; y < H - 2; y++) tiles[y][W - 4] = 'F';
    const lv = { W, H, tiles, flag: W - 4 };
    const g = { lv, ents: m.players.map((c, i) => platEnt(c, 1 + (i % 6) * 0.9, H - 3 - Math.floor(i / 6) * 1.2)), finished: [], log: [], len: 60, playerDone: false };
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g, lv = g.lv;
    platPhysics(m, lv, dt, e => {
      e.want = 1;
      const fx = e.x + 0.4, fy = e.y;
      const wall = platSolid(lv, fx + 1.2, fy + 0.5);
      const gapAhead = platTile(lv, fx + 1.5, fy + 1.5) !== '#' && platTile(lv, fx + 1.5, fy + 1.5) !== '=';
      if (e.ground && (wall || gapAhead || (e.x - e.lastX < 0.05 && chance(0.5)))) e.jumpReq = true;
      e.lastX = e.x;
    });
    for (const e of g.ents) {
      if (e.done || e.out) continue;
      if (e.y > lv.H + 1) {
        // Fell in a pit: back on solid ground a little way behind, after a moment.
        let rx = Math.floor(e.x) - 3;
        while (rx > 0 && platTile(lv, rx, lv.H - 2) !== '#') rx--;
        Object.assign(e, { x: Math.max(1, rx), y: lv.H - 4, vx: 0, vy: 0, stun: 0.8 });
      }
      if (e.x >= lv.flag) {
        e.done = true;
        g.finished.push(e.c.id);
        if (g.finished.length <= 3 || e.c.isPlayer) g.log.push(`${nm(e.c)} reached the flag ${g.finished.length === 1 ? '<span class="good">FIRST!</span>' : '#' + g.finished.length}`);
        if (e.c.isPlayer) g.playerDone = true;
      }
    }
    if (g.finished.length >= g.ents.length || m.t >= g.len) {
      const rest = g.ents.filter(e => !e.done).sort((a, b) => b.x - a.x).map(e => e.c.id);
      mgEnd({ ranking: g.finished.concat(rest) });
    }
  },
  key: platKey,
  draw(m) {
    const g = m.g, me = g.ents.find(e => e.c.isPlayer);
    const lead = me.done ? g.ents.filter(e => !e.done).sort((a, b) => b.x - a.x)[0] || me : me;
    const where = Math.round((me.done ? 1 : me.x / g.lv.flag) * 100);
    return `FINISHED ${g.finished.length}/${g.ents.length}   YOU: ${me.done ? 'DONE' : where + '%'}   <span class="dim">TIME ${Math.max(0, g.len - m.t).toFixed(0)}</span>\n` + platView(m, g.lv, lead.x, g.lv.H / 2, 46, g.lv.H);
  },
  side(m) { return sideLog(m.g.log, m.g.playerDone ? 'You made it! Watch, or skip to the results.' : ''); },
};

// ---------------------------------------------------------------------
// Climb the Tower
// ---------------------------------------------------------------------

GAMES.tower = {
  help: 'Jump up the tower! Arrow keys run, SPACE (or up) jumps. You can jump up through ledges (=). Highest climber when time runs out wins.',
  pads: 'arrowsact',
  cols: 34,
  init(m) {
    const lv = makeTower(32, 70);
    const g = { lv, ents: m.players.map((c, i) => platEnt(c, 2 + (i * 1.3) % 27, lv.H - 2 - Math.floor(i / 20))), log: [], len: 45 };
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g;
    platPhysics(m, g.lv, dt, e => climbThink(m, g.lv, e));
    if (m.t >= g.len) {
      mgEnd({ ranking: g.ents.slice().sort((a, b) => a.best - b.best).map(e => e.c.id) });
    }
  },
  key: platKey,
  draw(m) {
    const g = m.g, me = g.ents.find(e => e.c.isPlayer);
    const height = e => Math.max(0, Math.round(g.lv.H - 2 - e.best));
    const place = g.ents.filter(e => e.best < me.best).length + 1;
    return `HEIGHT ${height(me)}   PLACE ${place}/${g.ents.length}   <span class="dim">TIME ${Math.max(0, g.len - m.t).toFixed(0)}</span>\n` + platView(m, g.lv, g.lv.W / 2, me.y, 32, 16);
  },
};

// ---------------------------------------------------------------------
// Lava Rising
// ---------------------------------------------------------------------

GAMES.lava = {
  help: 'The lava is rising! Keep jumping up the ledges (arrows to run, SPACE or up to jump). Touch the lava and you\'re out. Last one standing wins.',
  pads: 'arrowsact',
  cols: 34,
  init(m) {
    const lv = makeTower(32, 60);
    const g = { lv, ents: m.players.map((c, i) => platEnt(c, 2 + (i * 1.3) % 27, lv.H - 2 - Math.floor(i / 20))), outs: [], log: [], lava: lv.H + 2, len: 75, playerOut: false };
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g;
    // The lava starts slow and speeds up.
    if (m.t > 2) g.lava -= (0.45 + m.t * 0.012) * dt;
    platPhysics(m, g.lv, dt, e => climbThink(m, g.lv, e));
    for (const e of g.ents) {
      if (e.out || e.y + 1 < g.lava) continue;
      e.out = true;
      g.outs.push(e.c.id);
      if (e.c.isPlayer) g.playerOut = true;
      g.log.push(`${nm(e.c)} touched the lava! <span class="dim">(${g.ents.filter(o => !o.out).length} left)</span>`);
    }
    const live = g.ents.filter(e => !e.out);
    if (live.length <= 1 || m.t >= g.len) {
      mgEnd({ ranking: live.sort((a, b) => a.y - b.y).map(e => e.c.id).concat(g.outs.slice().reverse()) });
    }
  },
  key: platKey,
  draw(m) {
    const g = m.g, me = g.ents.find(e => e.c.isPlayer);
    const follow = me.out ? (g.ents.filter(e => !e.out).sort((a, b) => a.y - b.y)[0] || me) : me;
    const gap = Math.round(g.lava - me.y - 1);
    const head = `STILL UP ${g.ents.filter(e => !e.out).length}/${g.ents.length}   ${me.out ? '<span class="bad">YOU\'RE OUT</span>' : `LAVA BELOW: <span class="${gap < 4 ? 'bad' : 'good'}">${gap}</span>`}\n`;
    return head + platView(m, g.lv, g.lv.W / 2, follow.y, 32, 16, (grid, x0, y0) => {
      for (let y = Math.max(0, Math.ceil(g.lava) - y0); y < 16; y++) for (let x = 0; x < 32; x++) gput(grid, x, y, '~', 'lava');
    });
  },
  side(m) { return sideLog(m.g.log, m.g.playerOut ? 'The lava got you! Watch, or skip to the results.' : ''); },
};

// ---------------------------------------------------------------------
// Coin Grab
// ---------------------------------------------------------------------

GAMES.coins = {
  help: 'Grab the coins (o)! Arrow keys run, SPACE (or up) jumps. Bump into someone hard and they drop a coin. Most coins when time runs out wins.',
  pads: 'arrowsact',
  cols: 46,
  init(m) {
    const W = 46, H = 15, tiles = Array.from({ length: H }, () => Array(W).fill(' '));
    for (let y = 0; y < H; y++) { tiles[y][0] = '#'; tiles[y][W - 1] = '#'; }
    tiles[H - 1].fill('#');
    for (let y = H - 4; y >= 3; y -= 3) for (let s = 0; s < 3; s++) {
      const len = randInt(5, 9), x = randInt(2, W - 2 - len);
      for (let i = 0; i < len; i++) tiles[y][x + i] = '=';
    }
    const lv = { W, H, tiles };
    // Places a coin can appear: just above any floor or ledge.
    const spots = [];
    for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) if ((tiles[y][x] === '=' || tiles[y][x] === '#') && tiles[y - 1][x] === ' ') spots.push({ x, y: y - 1 });
    const g = { lv, spots, coinList: [], ents: m.players.map((c, i) => platEnt(c, 2 + (i * 1.7) % 41, H - 2)), log: [], len: 45, spawn: 0 };
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g;
    g.spawn -= dt;
    if (g.spawn <= 0 && g.coinList.length < 4 + Math.ceil(g.ents.length / 4)) { g.coinList.push(Object.assign({}, pick(g.spots))); g.spawn = 0.6; }
    const hard = platPhysics(m, g.lv, dt, e => {
      // Go for the nearest coin; jump if it's up on a ledge.
      const coin = g.coinList.slice().sort((a, b) => (Math.abs(a.x - e.x) + Math.abs(a.y - e.y) * 2) - (Math.abs(b.x - e.x) + Math.abs(b.y - e.y) * 2))[0];
      if (!coin) { e.want = 0; return; }
      const dx = coin.x - e.x, dy = coin.y - e.y;
      e.want = Math.abs(dx) > 0.6 ? Math.sign(dx) : 0;
      if (e.ground && dy < -0.8 && Math.abs(dx) < 4) e.jumpReq = true;
    });
    // A hard bump knocks a coin loose; it lands somewhere new.
    for (const [from, to] of hard) {
      if (to.coins > 0 && chance(0.6)) {
        to.coins--;
        g.coinList.push(Object.assign({}, pick(g.spots)));
        if (to.c.isPlayer || from.c.isPlayer) g.log.push(`${nm(from.c)} knocked a coin out of ${nm(to.c)}!`);
      }
    }
    for (const e of g.ents) {
      const i = g.coinList.findIndex(cn => Math.abs(cn.x - (e.x + 0.4)) < 0.9 && Math.abs(cn.y - (e.y + 0.5)) < 1);
      if (i >= 0) { g.coinList.splice(i, 1); e.coins++; }
    }
    if (m.t >= g.len) mgEnd({ ranking: g.ents.slice().sort((a, b) => b.coins - a.coins).map(e => e.c.id) });
  },
  key: platKey,
  draw(m) {
    const g = m.g, me = g.ents.find(e => e.c.isPlayer);
    const best = Math.max(...g.ents.map(e => e.coins));
    return `COINS ${me.coins}   MOST ${best}   <span class="dim">TIME ${Math.max(0, g.len - m.t).toFixed(0)}</span>\n` + platView(m, g.lv, 23, 7, 46, 15, grid => {
      for (const cn of g.coinList) gput(grid, cn.x, cn.y, 'o', 'coin');
    });
  },
  side(m) {
    const top = m.g.ents.slice().sort((a, b) => b.coins - a.coins).slice(0, 8);
    return '<div class="dim">MOST COINS</div>' + top.map(e => `<div>${nm(e.c)} <span class="hl">${e.coins}</span></div>`).join('') + sideLog(m.g.log, '');
  },
};
