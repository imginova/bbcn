/* =====================================================================
   teamform.js: FORMING TEAMS by walking around (on request: "everyone
   can walk around and people will naturally form teams in a top down
   area").

   At the start of a teams season, everyone stands in the middle of a
   field with one BASE per team around the edges. Walk into a base to
   join that team. The computer objects head for the base where most of
   their friends already are (so friends end up together), and a base
   only holds its share of players, so teams stay even. Whoever hasn't
   picked when time runs out is put on a team with room.

   It runs on the mini-game engine (minigames.js) like a challenge, but
   it isn't one: it's never in the challenge deck, and it has no score.
   ===================================================================== */

// Where the bases go: corners first, then the middle of each side.
const BASE_SPOTS = [[1, 1], [41, 1], [1, 13], [41, 13], [21, 1], [21, 13], [1, 7], [41, 7]];
const BASE_W = 5, BASE_H = 3;

GAMES.teamform = {
  help: 'Walk (arrow keys or WASD) into the base of the team you want to join. Everyone else is choosing too, mostly going where their friends are. Bases fill up!',
  pads: 'arrows',
  cols: 47,
  init(m) {
    const W = 47, H = 17, n = m.players.length, T = S.teams.length;
    const g = {
      W, H, cap: Math.ceil(n / T), ents: [], log: [], len: TEAMFORM_TIME,
      bases: S.teams.map((t, i) => ({ team: i, x: BASE_SPOTS[i][0], y: BASE_SPOTS[i][1], members: [] })),
    };
    // Everyone starts scattered around the middle.
    const cells = [];
    for (let y = 5; y <= 11; y++) for (let x = 12; x <= 34; x++) cells.push({ x, y });
    shuffle(cells).slice(0, n).forEach((cell, i) => {
      // Some objects look around for a moment before walking, so they can see where friends go.
      g.ents.push({ c: m.players[i], x: cell.x, y: cell.y, cd: rand(0.2, 2.5), base: null, heading: null });
    });
    m.g = g;
  },
  tick(m, dt) {
    const g = m.g;
    for (const e of g.ents) e.cd -= dt;
    for (const e of g.ents) {
      if (e.base !== null || e.cd > 0) continue;
      if (e.c.isPlayer) {
        const dx = (held.right ? 1 : 0) - (held.left ? 1 : 0), dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
        if (!dx && !dy) continue;
        formStep(m, e, dx, dx ? 0 : dy);
        e.cd = stepTime(moveSpeed(e.c));
      } else {
        const b = formChoice(g, e);
        e.heading = b ? b.team : null;
        if (b) formToward(m, e, b);
        e.cd = stepTime(moveSpeed(e.c)) * rand(1.0, 1.4);
      }
    }
    const everyone = g.ents.every(e => e.base !== null);
    if (everyone || m.t >= g.len) formDone(m);
  },
  key(m, name, down) {
    const e = m.g.ents.find(o => o.c.isPlayer);
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name];
    if (!down || !dir || e.base !== null || e.cd > 0) return;
    formStep(m, e, dir[0], dir[1]);
    e.cd = stepTime(moveSpeed(e.c));
  },
  draw(m) {
    const g = m.g, grid = newGrid(g.W, g.H + 1);
    const me = g.ents.find(e => e.c.isPlayer);
    gtext(grid, 0, 0, me.base === null ? 'WALK TO A TEAM BASE' : `You joined ${S.teams[me.base].name}!`.slice(0, 34), 'hl');
    gtext(grid, g.W - 8, 0, `TIME ${Math.max(0, g.len - m.t).toFixed(0)}`.padStart(8), 'dim');
    for (const b of g.bases) {
      const cls = `o-${S.teams[b.team].color}`;
      const full = b.members.length >= g.cap;
      gtext(grid, b.x, b.y + 1, '+---+', cls);
      gtext(grid, b.x, b.y + 2, '|' + String(b.members.length).padStart(2).padEnd(3) + '|', cls);
      gtext(grid, b.x, b.y + 3, full ? '+FULL' : '+---+', cls);
    }
    for (const e of g.ents) if (e.base === null) gput(grid, e.x, e.y + 1, e.c.sym, entCls(e.c));
    return gridHtml(grid);
  },
  side(m) {
    const g = m.g;
    return g.bases.map(b => {
      const t = S.teams[b.team];
      return `<div class="team-name o-${t.color}">${esc(t.name)} ${b.members.length}/${g.cap}</div><div>${b.members.map(id => `<span class="o-${byId(id).color}">${esc(byId(id).sym)}</span>`).join(' ') || '<span class="dim">nobody yet</span>'}</div>`;
    }).join('');
  },
  // No score for this one: the finished panel shows your new team instead.
  doneHtml(m) {
    const t = S.teams[m.me.team];
    return `<div class="big-news">TEAMS ARE SET!</div><div>You're on <b class="o-${t.color}">${esc(t.name)}</b></div><div class="btn-row" style="justify-content:center"><button class="btn big" data-act="mgContinue">Start episode 1</button></div>`;
  },
};

// Is a cell inside a base? Returns the base or null.
const baseAt = (g, x, y) => g.bases.find(b => x >= b.x && x < b.x + BASE_W && y >= b.y && y < b.y + BASE_H) || null;

function formStep(m, e, dx, dy) {
  const g = m.g, nx = e.x + dx, ny = e.y + dy;
  if (nx < 0 || ny < 0 || nx >= g.W || ny >= g.H) return;
  const b = baseAt(g, nx, ny);
  if (b) {
    if (b.members.length >= g.cap) return; // full: bump into the wall
    e.base = b.team;
    b.members.push(e.c.id);
    g.log.push(`${nm(e.c)} joined <span class="o-${S.teams[b.team].color}">${esc(S.teams[b.team].name)}</span>`);
    return;
  }
  if (g.ents.some(o => o !== e && o.base === null && o.x === nx && o.y === ny)) return;
  e.x = nx; e.y = ny;
}

// Which base a computer object wants: the one where it likes the people
// already there the most (and a little randomness, and nearer is nicer).
// Full bases are out. The choice is made fresh each step, so as friends
// join a base, their friends start heading there too.
function formChoice(g, e) {
  if (!e.pref) e.pref = g.bases.map(() => rand(0, 10)); // a first gut feeling for each base
  let best = null, bestScore = -Infinity;
  for (const b of g.bases) {
    if (b.members.length >= g.cap) continue;
    // Who's already there, and also who's walking that way, counts.
    const there = b.members.concat(g.ents.filter(o => o !== e && o.base === null && o.heading === b.team).map(o => o.c.id));
    const liking = there.reduce((sum, id) => sum + S.rel[e.c.id][id], 0);
    const dist = Math.abs(b.x + 2 - e.x) / 2 + Math.abs(b.y + 1 - e.y);
    // Once on its way, an object sticks with its choice unless another base
    // is clearly better (otherwise friends keep changing their minds together).
    const score = liking * 1.2 + e.pref[b.team] - dist * 0.3 + (e.heading === b.team ? 25 : 0);
    if (score > bestScore) { bestScore = score; best = b; }
  }
  return best;
}

function formToward(m, e, b) {
  const tx = b.x + 2, ty = b.y + 1;
  const dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y);
  const tries = Math.abs(tx - e.x) / 2 > Math.abs(ty - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
  for (const [ax, ay] of tries) {
    if (!ax && !ay) continue;
    const before = e.x + ',' + e.y + e.base;
    formStep(m, e, ax, ay);
    if (e.x + ',' + e.y + e.base !== before) return;
  }
  const [rx, ry] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); // stuck: sidestep
  formStep(m, e, rx, ry);
}

// Time's up (or everyone picked): anyone left goes to the team with room
// where they like the members most. Then the teams are final.
function formDone(m) {
  const g = m.g;
  for (const e of g.ents) {
    if (e.base !== null) continue;
    const open = g.bases.filter(b => b.members.length < g.cap);
    const b = open.sort((a, z) => z.members.reduce((s, id) => s + S.rel[e.c.id][id], 0) - a.members.reduce((s, id) => s + S.rel[e.c.id][id], 0))[0];
    e.base = b.team;
    b.members.push(e.c.id);
  }
  for (const e of g.ents) e.c.team = e.base;
  mgEnd({ ranking: m.ids.slice() });
}
