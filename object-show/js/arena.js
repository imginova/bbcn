/* =====================================================================
   arena.js: the two 2D challenges where everyone is on the field at
   once and you can MOVE and PUSH people:

     King of the Platform (arena, uses Strength): shove everyone off a
       platform that keeps shrinking. Last one standing wins.
     Obstacle Course (race, uses Speed): run to the finish line past
       walls (#) and mud (~), shoving whoever's in the way.

   Every contestant in the challenge is really there, moved by the
   computer (an "AI"), so the ranking comes from what actually happens.
   They're added to the same GAMES list as the games in minigames.js.

   Pushing: walk into someone and they slide away from you. The stronger
   you are compared to them, the further they slide (1 to 3 cells); if
   they are MUCH stronger (4+ points), you just bump into them.
   ===================================================================== */

// Who is standing on a cell (ignoring anyone who's out).
const entAt = (g, x, y) => g.ents.find(e => !e.out && !e.done && e.x === x && e.y === y) || null;

// Teammates can't push each other (before the merge, in a normal episode).
const sameTeam = (a, b) => teamsActive() && S.cur.type === 'ep' && a.team !== null && a.team === b.team;

// How often someone may take a step (seconds between steps). Speed decides
// it (on request: "move speed in top down challenges based off of speed"):
// Speed 1 waits 0.32 s between steps, Speed 10 only 0.12 s, so the fastest
// objects move almost three times as fast as the slowest.
const stepTime = speed => clamp(0.34 - speed * 0.022, 0.09, 0.36);
// The Speed someone moves with: their Speed stat, minus HURT if it got hurt
// this episode, plus PRACTICE if they practiced it (see drama.js).
function moveSpeed(c) {
  const now = S ? S.ep : -1;
  return c.stats.spd - (c.hurt && c.hurt.ep === now && c.hurt.stat === 'spd' ? HURT : 0)
    + (c.boost && c.boost.ep === now && c.boost.stat === 'spd' ? PRACTICE : 0);
}

// Shoves `other` up to `k` cells in direction (dx, dy). `canEnter(x, y)` says
// whether a cell can be pushed into. Returns how many cells it moved.
function shove(g, other, dx, dy, k, canEnter) {
  let moved = 0;
  for (let i = 0; i < k; i++) {
    const tx = other.x + dx, ty = other.y + dy;
    if (!canEnter(tx, ty) || entAt(g, tx, ty)) break;
    other.x = tx; other.y = ty; moved++;
    if (g.offEdge && g.offEdge(other)) break;
  }
  if (moved) other.stun = 0.35;
  return moved;
}

// ---------------------------------------------------------------------
// King of the Platform
// ---------------------------------------------------------------------

// Is a cell on the (oval) platform? Cells are about twice as tall as they
// are wide, so the oval is wider than it is tall to look round.
const onPlatform = (g, x, y) => ((x - g.cx) / g.rx) ** 2 + ((y - g.cy) / g.ry) ** 2 <= 1;

GAMES.arena = {
  help: 'Move with the arrow keys or WASD. Walk into someone to shove them. Stay on the platform: it shrinks!',
  pads: 'arrows',
  cols: 47,
  init(m) {
    const n = m.ids.length, W = 47, H = 17;
    const g = {
      W, H, cx: (W - 1) / 2, cy: (H - 1) / 2,
      rx: Math.min(22, 6 + Math.sqrt(n) * 3), ry: Math.min(8, 2.6 + Math.sqrt(n) * 1.1),
      ents: [], outs: [], log: [], shrinkAt: 8, len: 75, playerOut: false,
    };
    g.offEdge = e => !onPlatform(g, e.x, e.y);
    // Start everyone spread out over the inner part of the platform.
    const cells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (((x - g.cx) / (g.rx * 0.8)) ** 2 + ((y - g.cy) / (g.ry * 0.8)) ** 2 <= 1) cells.push({ x, y });
    }
    shuffle(cells).slice(0, n).forEach((cell, i) => {
      g.ents.push({ c: m.players[i], x: cell.x, y: cell.y, cd: rand(0.3, 0.8), stun: 0, out: false });
    });
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g;
    // The platform crumbles from the edge every 3 seconds after the first 8.
    if (m.t >= g.shrinkAt) {
      g.shrinkAt += 3;
      g.rx = Math.max(2, g.rx - 1.1);
      g.ry = Math.max(1.2, g.ry - 0.42);
      for (const e of g.ents) if (!e.out && !onPlatform(g, e.x, e.y)) arenaFall(m, e, null);
    }
    for (const e of g.ents) { e.cd -= dt; e.stun -= dt; }
    for (const e of g.ents) {
      if (e.out || e.cd > 0 || e.stun > 0) continue;
      if (e.c.isPlayer) {
        const dx = (held.right ? 1 : 0) - (held.left ? 1 : 0), dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (!dx && !dy) continue;
        arenaMove(m, e, dx, dx ? 0 : dy);
        e.cd = stepTime(moveSpeed(e.c));
      } else {
        arenaAI(m, e);
        e.cd = stepTime(moveSpeed(e.c)) * rand(1.0, 1.2);
      }
    }
    const live = g.ents.filter(e => !e.out);
    const sides = new Set(live.map(e => sameTeam(e.c, e.c) ? 'team' + e.c.team : 'id' + e.c.id)).size;
    if (live.length <= 1 || sides <= 1 || m.t >= g.len) {
      // Whoever is still standing ranks first, closest to the middle first.
      const dist = e => ((e.x - g.cx) / g.rx) ** 2 + ((e.y - g.cy) / g.ry) ** 2;
      const ranking = live.sort((a, b) => dist(a) - dist(b)).map(e => e.c.id).concat(g.outs.slice().reverse());
      mgEnd({ ranking });
    }
  },
  key(m, name, down) {
    // A tap moves at once (if the step timer allows); holding keeps moving.
    const e = m.g.ents.find(o => o.c.isPlayer);
    if (!down || e.out || e.cd > 0 || e.stun > 0) return;
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name];
    if (!dir) return;
    arenaMove(m, e, dir[0], dir[1]);
    e.cd = stepTime(moveSpeed(e.c));
  },
  draw(m) {
    const g = m.g, grid = newGrid(g.W, g.H + 1);
    const left = g.ents.filter(e => !e.out).length;
    gtext(grid, 0, 0, `STANDING ${left}/${g.ents.length}`, 'hl');
    const shrinkIn = g.shrinkAt - m.t;
    gtext(grid, g.W - 14, 0, shrinkIn < 1.2 ? 'CRUMBLING...' : `TIME ${Math.max(0, g.len - m.t).toFixed(0)}`, shrinkIn < 1.2 ? 'bad' : 'dim');
    // Cells that are about to crumble flash.
    const nextRx = Math.max(2, g.rx - 1.1), nextRy = Math.max(1.2, g.ry - 0.42);
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      if (!onPlatform(g, x, y)) continue;
      const edge = shrinkIn < 1.2 && ((x - g.cx) / nextRx) ** 2 + ((y - g.cy) / nextRy) ** 2 > 1;
      gput(grid, x, y + 1, edge ? ':' : '·', edge ? 'crumble' : 'plat');
    }
    for (const e of g.ents) if (!e.out) gput(grid, e.x, e.y + 1, e.c.sym, entCls(e.c));
    { const p = g.ents.find(e => e.c.isPlayer); if (m.twist === 'blackout' && p) fogGrid(grid, p.x, p.y + 1); } // Blackout twist
    return gridHtml(grid);
  },
  side(m) { return sideLog(m.g.log, m.g.playerOut ? 'You fell off! Watch, or skip to the results.' : ''); },
};

function arenaMove(m, e, dx, dy) {
  const g = m.g;
  const nx = e.x + dx, ny = e.y + dy;
  const other = entAt(g, nx, ny);
  if (other) {
    if (sameTeam(e.c, other.c)) return false;
    if (!e.c.isPlayer && S.rel[e.c.id][other.c.id] >= FRIEND) return false; // computer objects never shove a friend
    const diff = effStat(e.c, 'arena') - effStat(other.c, 'arena');
    if (diff <= -4) return false; // far too heavy to move
    const k = 1 + (diff >= 3 ? 1 : 0) + (diff >= 6 ? 1 : 0);
    if (!shove(g, other, dx, dy, k, () => true)) return false;
    if (!onPlatform(g, other.x, other.y)) arenaFall(m, other, e);
    if (!entAt(g, nx, ny)) { e.x = nx; e.y = ny; }
  } else {
    e.x = nx; e.y = ny;
  }
  if (!onPlatform(g, e.x, e.y)) arenaFall(m, e, null);
  return true;
}

function arenaFall(m, e, by) {
  const g = m.g;
  if (e.out) return;
  e.out = true;
  g.outs.push(e.c.id);
  const left = g.ents.filter(o => !o.out).length;
  g.log.push(by ? `${nm(by.c)} shoved ${nm(e.c)} off! <span class="dim">(${left} left)</span>` : `${nm(e.c)} fell off! <span class="dim">(${left} left)</span>`);
  if (by) bump(e.c.id, by.c.id, -6); // getting shoved off is remembered
  if (e.c.isPlayer) g.playerOut = true;
}

// A computer object's move: back away from the edge if it's close (smarter
// objects notice more often), sometimes wander, otherwise go after the
// nearest rival (especially one it dislikes) and shove it.
function arenaAI(m, e) {
  const g = m.g, c = e.c;
  const edge = ((e.x - g.cx) / g.rx) ** 2 + ((e.y - g.cy) / g.ry) ** 2;
  if (edge > 0.55 && chance(0.5 + c.stats.smt * 0.04)) return arenaStepToward(m, e, Math.round(g.cx), Math.round(g.cy));
  if (chance(0.18 - c.stats.smt * 0.012)) {
    const [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    if (onPlatform(g, e.x + dx, e.y + dy)) arenaMove(m, e, dx, dy);
    return;
  }
  // Pick a target: close by, and the more they're disliked the better
  // (every 15 points of dislike counts like being one step closer).
  // Friends are left alone while anyone else is left.
  let target = null, best = Infinity;
  for (const pass of [true, false]) {
    for (const o of g.ents) {
      if (o === e || o.out || sameTeam(c, o.c) || (pass && S.rel[c.id][o.c.id] >= FRIEND)) continue;
      const d = Math.abs(o.x - e.x) / 2 + Math.abs(o.y - e.y) + S.rel[c.id][o.c.id] / 15;
      if (d < best) { best = d; target = o; }
    }
    if (target) break;
  }
  if (target) arenaStepToward(m, e, target.x, target.y);
}

// One step toward (tx, ty), along the longer direction first, never stepping
// off the platform on purpose.
function arenaStepToward(m, e, tx, ty) {
  const g = m.g;
  const dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y);
  const tries = Math.abs(tx - e.x) / 2 > Math.abs(ty - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
  for (const [ax, ay] of tries) {
    if ((!ax && !ay) || !onPlatform(g, e.x + ax, e.y + ay)) continue;
    if (arenaMove(m, e, ax, ay)) return;
  }
}

// The side panel for both 2D games: the latest events, newest first, plus
// a Skip button once the player has nothing left to do.
function sideLog(log, note) {
  return (note ? `<div class="hl">${note}</div><button class="btn small" data-act="mgSkip">Skip to results</button>` : '') +
    log.slice(-9).reverse().map(line => `<div>${line}</div>`).join('');
}

// ---------------------------------------------------------------------
// Obstacle Course
// ---------------------------------------------------------------------

GAMES.race = {
  help: 'Run right to the finish line with the arrow keys or WASD. # blocks you, ~ mud slows you. Walk into someone to shove them.',
  pads: 'arrows',
  cols: 60,
  init(m) {
    const n = m.ids.length, W = 60, H = 11, FX = W - 2;
    const map = Array.from({ length: H }, () => Array(W).fill(' '));
    for (let x = 6; x < FX - 1; x++) for (let y = 0; y < H; y++) {
      if (chance(0.15)) map[y][x] = '#';
      else if (chance(0.07)) map[y][x] = '~';
    }
    // Carve one guaranteed path from start to finish with a wiggly walk, so
    // nobody can be completely walled in.
    let y = randInt(0, H - 1);
    for (let x = 0; x < W; x++) {
      map[y][x] = map[y][x] === '#' ? ' ' : map[y][x];
      if (chance(0.35)) { const ny = clamp(y + pick([-1, 1]), 0, H - 1); map[ny][x] = map[ny][x] === '#' ? ' ' : map[ny][x]; y = ny; }
    }
    const g = { W, H, FX, map, ents: [], finished: [], log: [], len: 50, playerDone: false };
    // Line everyone up at the start, a few columns deep if it's crowded.
    const depth = Math.ceil(n / H) + 1, cells = [];
    for (let x = 0; x < depth; x++) for (let yy = 0; yy < H; yy++) { map[yy][x] = ' '; cells.push({ x, y: yy }); }
    shuffle(cells).slice(0, n).forEach((cell, i) => {
      g.ents.push({ c: m.players[i], x: cell.x, y: cell.y, cd: rand(0, 0.4), stun: 0, done: false, stuck: 0 });
    });
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g;
    for (const e of g.ents) { e.cd -= dt; e.stun -= dt; }
    for (const e of g.ents) {
      if (e.done || e.cd > 0 || e.stun > 0) continue;
      const wait = stepTime(effStat(e.c, 'race')) * (g.map[e.y][e.x] === '~' ? 1.8 : 1);
      if (e.c.isPlayer) {
        const dx = (held.right ? 1 : 0) - (held.left ? 1 : 0), dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (!dx && !dy) continue;
        raceStep(m, e, dx, dx ? 0 : dy);
        e.cd = wait;
      } else {
        raceAI(m, e);
        e.cd = wait * rand(1.0, 1.3);
      }
    }
    if (g.finished.length >= g.ents.length || m.t >= g.len) {
      const rest = g.ents.filter(e => !e.done).sort((a, b) => b.x - a.x).map(e => e.c.id);
      mgEnd({ ranking: g.finished.concat(rest) });
    }
  },
  key(m, name, down) {
    const g = m.g, e = g.ents.find(o => o.c.isPlayer);
    if (!down || e.done || e.cd > 0 || e.stun > 0) return;
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name];
    if (!dir) return;
    raceStep(m, e, dir[0], dir[1]);
    e.cd = stepTime(effStat(e.c, 'race')) * (g.map[e.y][e.x] === '~' ? 1.8 : 1);
  },
  draw(m) {
    const g = m.g, grid = newGrid(g.W, g.H + 2);
    gtext(grid, 0, 0, `FINISHED ${g.finished.length}/${g.ents.length}`, 'hl');
    gtext(grid, g.W - 9, 0, `TIME ${Math.max(0, g.len - m.t).toFixed(0)}`.padStart(9), 'dim');
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      const ch = g.map[y][x];
      if (x === g.FX) gput(grid, x, y + 1, y % 2 ? '▓' : '░', 'zone');
      else if (ch === '#') gput(grid, x, y + 1, '#', 'wall');
      else if (ch === '~') gput(grid, x, y + 1, '~', 'mud');
      else gput(grid, x, y + 1, x % 4 === 0 ? '.' : ' ', 'dim');
    }
    for (const e of g.ents) if (!e.done) gput(grid, e.x, e.y + 1, e.c.sym, entCls(e.c));
    gtext(grid, g.FX - 7, g.H + 1, 'FINISH^', 'zone');
    { const p = g.ents.find(e => e.c.isPlayer); if (m.twist === 'blackout' && p) fogGrid(grid, p.x, p.y + 1); } // Blackout twist
    return gridHtml(grid);
  },
  side(m) { return sideLog(m.g.log, m.g.playerDone ? 'You crossed the line! Watch, or skip to the results.' : ''); },
};

const raceFree = (g, x, y) => x >= 0 && y >= 0 && y < g.H && x < g.W && g.map[y][x] !== '#';

function raceStep(m, e, dx, dy) {
  const g = m.g;
  const nx = e.x + dx, ny = e.y + dy;
  if (!raceFree(g, nx, ny)) return false;
  const other = entAt(g, nx, ny);
  if (other) {
    if (sameTeam(e.c, other.c)) return false;
    if (!e.c.isPlayer && S.rel[e.c.id][other.c.id] >= FRIEND) return false; // never shove a friend
    if (effStat(e.c, 'arena') - effStat(other.c, 'arena') <= -4) return false;
    if (!shove(g, other, dx, dy, 1, (x, y) => raceFree(g, x, y))) return false;
    if (other.x >= g.FX) raceFinish(m, other);
  }
  e.x = nx; e.y = ny;
  if (e.x >= g.FX) raceFinish(m, e);
  return true;
}

function raceFinish(m, e) {
  const g = m.g;
  if (e.done) return;
  e.done = true;
  g.finished.push(e.c.id);
  const place = g.finished.length;
  if (place <= 5 || e.c.isPlayer) g.log.push(`${nm(e.c)} finished ${place === 1 ? '<span class="good">FIRST!</span>' : '#' + place}`);
  if (e.c.isPlayer) g.playerDone = true;
}

// A computer racer: run right; if a wall is ahead, slide up or down toward the
// nearest open lane; if a rival is ahead, shove it (more likely if disliked).
// Racers stuck for a while back up a step to find another way.
function raceAI(m, e) {
  const g = m.g, c = e.c;
  if (chance(0.1 - c.stats.smt * 0.008)) return; // a moment of hesitation
  const x0 = e.x;
  if (raceFree(g, e.x + 1, e.y)) {
    const o = entAt(g, e.x + 1, e.y);
    // Shove rivals out of the way (enemies always, others sometimes); never a friend.
    const shoveOk = o && S.rel[c.id][o.c.id] < FRIEND && (S.rel[c.id][o.c.id] < -20 || chance(0.35));
    if (!o || shoveOk) { if (raceStep(m, e, 1, 0)) { e.stuck = 0; return; } }
  }
  for (let d = 1; d < g.H; d++) {
    for (const dy of shuffle([-1, 1])) {
      const ty = e.y + dy * d;
      if (ty < 0 || ty >= g.H || !raceFree(g, e.x + 1, ty)) continue;
      let clear = true;
      for (let yy = e.y + dy; yy !== ty + dy; yy += dy) if (!raceFree(g, e.x, yy)) { clear = false; break; }
      if (clear && raceStep(m, e, 0, dy)) return;
    }
  }
  e.stuck = (e.stuck || 0) + 1;
  if (e.x === x0 && e.stuck > 3) {
    if (!raceStep(m, e, -1, 0)) raceStep(m, e, 0, pick([-1, 1]));
    e.stuck = 0;
  }
}
