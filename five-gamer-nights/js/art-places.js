/* =====================================================================
   art-places.js: pictures DRAWN BY CODE for the salvage locations
   update (2026-12-02), and where things go in them:
     - spots in the office (the vent, Toy Chica's cupcakes, Bonnet's walk)
     - where coins show up on each camera
     - the VENTS tab's map of the 3 x 3 vents
     - the salvage walk screen: each room, and the little map beside it
   The characters' own drawings are in art-salvage.js.
   ===================================================================== */

// ---------- the office ----------
const OFFICE_W = 36;                // the office picture's width (OFFICE_ART in art.js)
const OFFICE_VENT = [1, 14];        // where a face peeking out of the vent is drawn (between the posters)
// Where Toy Chica's cupcakes can pop up, as [row, column]: on the posters, the desk, the floor.
const CUPCAKE_SPOTS = [[3, 3], [3, 28], [7, 2], [7, 31], [11, 4], [11, 29], [13, 8], [14, 24], [12, 16]];
const CUPCAKE = '{^}';
const GFR_SPOT = [5, 9];            // Golden Freddy, slumped in front of the desk
const WBO_SPOT = [3, 1];            // Withered Bonnie, standing on the left
const CPT_SPOT = [8, 28];           // Cupcake.toy, sitting on the right of the desk
const TIMER_SPOT = [11, 3];         // Funtime Foxy's SHOWTIME countdown, on the front of the desk
// The second three locations (2026-12-14, threats2.js):
const SFR_SPOT = [3, 22];           // Shadow Freddy, slumped on the right (14 wide, 9 tall)
const PCH_SPOT = [2, 10];           // Phantom Chica, standing behind the desk (16 wide, 10 tall)
const SHADOW_CUP = '{@}';           // her shadow cupcakes (they use CUPCAKE_SPOTS too)
const JJ_SPOT = [13, 13];           // JJ's eyes, peeking out from under the desk (10 wide, 2 tall)
const PEN_SPOT = [7, 3];            // the Penguin, sitting on the left corner of the desk (6 wide, 3 tall)
const CANDY_SPOT = [11, 21];        // Candy's countdown, on the front of the desk next to Funtime Foxy's
// The window, on nights with Monty: it covers the left poster. Monty's face fits inside (8 wide, 2 tall).
const WINDOW_SPOT = [1, 1];
const WINDOW_ART = [".--------.", "|   ||   |", "|   ||   |", "'--------'"];
const MONTY_SPOT = [2, 2];

// ---------- coins on the cameras ----------
// Where a coin "($)" shows up on each camera, as [row, column] in the 60 x 16 picture.
const COIN_SPOTS = { stage: [12, 52], dining: [11, 50], cove: [12, 6], whall: [13, 10], ehall: [13, 46], arcade: [12, 54], prize: [11, 8] };

// ---------- the vents (the VENTS tab) ----------
// Nine boxes in 3 rows of 3, each 15 wide and 4 tall, joined by ducts. Box n is at VENT_BOX(n).
const VENT_BOX = n => { const [r, c] = ventPos(n); return [1 + r * 5, 3 + c * 19]; };
// Short names for the crawlers on the map, and their colors.
const VENT_TAGS = { tbo: 'TB', bb: 'BB', wfx: 'WF', ned: 'NB' };
// The vent map as a grid. `G` says who is where (G.tbo.room...), where Withered Chica is stuck
// (G.wch.stuck) and where the last lure played (G.lureAt).
function ventGrid() {
  const g = blank(CAM_W, CAM_H);
  for (let n = 0; n <= VENT_END; n++) {
    const [r, c] = VENT_BOX(n), [vr, vc] = ventPos(n);
    const office = n === VENT_END;
    const lines = frame([''], 13);   // a 15 x 3 box
    lines.forEach((text, i) => write(g, r + i, c, text, office ? 'exit' : 'room'));
    write(g, r + 1, c + 2, office ? 'YOUR VENT' : `V${n + 1}`, office ? 'exit' : 'dim');
    // The ducts joining the boxes: across to the right, and down.
    if (vc < VENT_COLS - 1) write(g, r + 1, c + 15, '====', 'wall2');
    if (vr < VENT_ROWS - 1) { write(g, r + 3, c + 7, '||', 'wall2'); write(g, r + 4, c + 7, '||', 'wall2'); }
  }
  // Who is in which vent (two can share one: the second goes further right).
  const taken = {};
  for (const [id, tag] of Object.entries(VENT_TAGS)) {
    const V = G[id];
    if (!V || V.level === 0 || V.out) continue;
    const [r, c] = VENT_BOX(V.room), k = taken[V.room] = (taken[V.room] || 0) + 1;
    write(g, r + 1, c + 4 + k * 3, tag, 'c-' + id);
  }
  // Withered Chica stuck: her vent says so (click it to free her).
  const W = G.wch;
  if (W && W.level > 0 && W.stuck >= 0) {
    const [r, c] = VENT_BOX(W.stuck);
    write(g, r + 1, c + 1, ' WC STUCK! ', 'c-wch blink');
  }
  // Where the last lure is playing.
  if (G.lureAt && G.t < G.lureAt.until) {
    const [r, c] = VENT_BOX(G.lureAt.room);
    write(g, r + 2, c + 4, '((o))', 'screen');
  }
  write(g, 15, 2, G.lureCd > 0 ? 'Lure recharging...' : 'Click a vent to play a lure there', G.lureCd > 0 ? 'dim' : 'screen');
  return g;
}
// Which vent box is at row r, column c of the picture (or -1 for none).
function ventAt(r, c) {
  for (let n = 0; n <= VENT_END; n++) {
    const [br, bc] = VENT_BOX(n);
    if (r >= br - 0.5 && r <= br + 2.5 && c >= bc - 0.5 && c <= bc + 14.5) return n;
  }
  return -1;
}

// ---------- the salvage walk screen: a first-person 3D view ----------
// On request (2026-12-03: "make the salvage areas first person roamable", the owner picked "free walking
// 3D"), a location is a little maze you walk through, drawn like old games such as Wolfenstein 3D, but
// in ASCII. How it works, in short:
//   - The location is a MAP: a grid of tiles, 1 = wall, 0 = floor (WALK_TILES below).
//   - You stand somewhere on it, facing an angle. For every column of the picture we send out a "ray"
//     from your eyes in that column's direction and walk it tile by tile until it hits a wall. That's
//     called RAY CASTING. The further the wall, the shorter it's drawn, and the lighter its characters.
//   - People (animatronics, Mendo, the exit door) are drawn as flat pictures that always face you
//     ("billboards"), smaller further away, and hidden behind walls that are closer than them.
//
// Every location has the same shape of 7 rooms, each 5 x 5 tiles, with doorways between rooms that touch:
//     [0][1][2]
//     [3][4][5]
//        [6]       6 is the entrance, where you come in and leave
const WALK_POS = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 1]];
const WALK_ENTRANCE = 6;
const ROOM_TILES = 6;   // tiles from one room's wall to the next (5 floor tiles and a wall)
const WALK_W = CAM_W, WALK_H = CAM_H;   // the picture: the same size as a camera picture (60 x 16)
const FOV = 1.05;       // how wide you see, in radians (about 60 degrees)

// The map, built once: the floor of every room, then a doorway in every wall between two rooms.
const WALK_TILES = (() => {
  const size = 3 * ROOM_TILES + 1;
  const m = Array.from({ length: size }, () => Array(size).fill(1));
  for (const [r, c] of WALK_POS) {
    for (let y = 1; y < ROOM_TILES; y++) for (let x = 1; x < ROOM_TILES; x++) m[r * ROOM_TILES + y][c * ROOM_TILES + x] = 0;
  }
  const mid = Math.floor(ROOM_TILES / 2);
  for (const [r, c] of WALK_POS) {
    if (WALK_POS.some(([r2, c2]) => r2 === r && c2 === c + 1)) m[r * ROOM_TILES + mid][(c + 1) * ROOM_TILES] = 0;   // door to the right
    if (WALK_POS.some(([r2, c2]) => r2 === r + 1 && c2 === c)) m[(r + 1) * ROOM_TILES][c * ROOM_TILES + mid] = 0;   // door below
  }
  return m;
})();
const isWall = (x, y) => (WALK_TILES[Math.floor(y)] || [])[Math.floor(x)] !== 0;
// Which room position (x, y) is in (-1 in a doorway between rooms).
const roomAt = (x, y) => WALK_POS.findIndex(([r, c]) =>
  x > c * ROOM_TILES + 1 - 0.01 && x < (c + 1) * ROOM_TILES + 0.01 && y > r * ROOM_TILES + 1 - 0.01 && y < (r + 1) * ROOM_TILES + 0.01);
// A spot in a room: its middle, or (dx, dy) tiles from the middle.
const roomSpot = (room, dx = 0, dy = 0) => {
  const [r, c] = WALK_POS[room], half = ROOM_TILES / 2 + 0.5;
  return [c * ROOM_TILES + half + dx, r * ROOM_TILES + half + dy];
};
// Where the exit door stands: against the bottom wall of the entrance.
const EXIT_SPOT = roomSpot(WALK_ENTRANCE, 0, 2);

// The exit door, drawn like a person (a billboard) so you can walk up to it.
const EXIT_ART = art(String.raw`
.------.
| EXIT |
|  __  |
| |  | |
| |  | |
|_|__|_|`);
// Very far away, someone is just a speck with eyes.
const SPECK = ['o o'];

// Send one ray from (x, y) at angle `a`; returns how far it went before hitting a wall, and whether it
// hit a wall facing east-west or north-south (those get different characters, so corners show).
// This is the "DDA" way: jump from one tile edge to the next instead of taking tiny steps.
function castRay(x, y, a) {
  const dx = Math.cos(a), dy = Math.sin(a);
  let mx = Math.floor(x), my = Math.floor(y);
  const stepX = dx < 0 ? -1 : 1, stepY = dy < 0 ? -1 : 1;
  const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9));
  let sideX = (dx < 0 ? x - mx : mx + 1 - x) * ddx, sideY = (dy < 0 ? y - my : my + 1 - y) * ddy;
  for (let i = 0; i < 64; i++) {
    let side;
    if (sideX < sideY) { sideX += ddx; mx += stepX; side = 0; } else { sideY += ddy; my += stepY; side = 1; }
    if (isWall(mx + 0.5, my + 0.5)) return { dist: side === 0 ? sideX - ddx : sideY - ddy, side };
  }
  return { dist: 64, side: 0 };
}

// The first-person picture. `view` = { x, y, a, lit, people: [{ x, y, look, cls }] } where `look` is a
// drawing (or a function of distance that returns one) and `cls` its color. Returns the grid, plus
// zbuf (how far the wall is in each column), which isn't needed outside.
function walkView3d(view) {
  const g = blank(WALK_W, WALK_H), mid = WALK_H / 2, zbuf = [];
  for (let col = 0; col < WALK_W; col++) {
    const ray = view.a - FOV / 2 + FOV * (col + 0.5) / WALK_W;
    let { dist, side } = castRay(view.x, view.y, ray);
    dist *= Math.cos(ray - view.a);   // straighten the "fish-eye" bend at the edges
    zbuf[col] = dist;
    // In the dark you only make out walls right in front of you; the flashlight shows much further.
    if (!view.lit && dist > 3.5) continue;
    const h = Math.min(WALK_H * 2, WALK_H * 0.95 / Math.max(dist, 0.1));
    const top = Math.round(mid - h / 2), bottom = Math.round(mid + h / 2);
    const ch = !view.lit ? (dist < 2 ? ':' : '.') : dist < 1.5 ? (side ? '#' : 'H') : dist < 3 ? (side ? '%' : '=') : dist < 5 ? (side ? '+' : '-') : dist < 8 ? ':' : '.';
    const cls = !view.lit ? 'wall3' : dist < 2.5 ? 'wall1' : dist < 5 ? 'wall2' : 'wall3';
    for (let r = Math.max(0, top); r <= Math.min(WALK_H - 1, bottom); r++) g[r][col] = { ch, cls };
    // The floor below the wall: dots that get denser closer to you.
    if (view.lit) for (let r = bottom + 1; r < WALK_H; r++) if ((r + col) % (r > WALK_H - 4 ? 2 : 3) === 0) g[r][col] = { ch: '.', cls: 'floor' };
  }
  // The people, furthest first so nearer ones are drawn over them.
  const seen = view.people.map(p => {
    const dx = p.x - view.x, dy = p.y - view.y;
    let ang = Math.atan2(dy, dx) - view.a;
    while (ang < -Math.PI) ang += 2 * Math.PI;
    while (ang > Math.PI) ang -= 2 * Math.PI;
    return { ...p, dist: Math.hypot(dx, dy) * Math.cos(ang), ang };
  }).filter(p => p.dist > 0.2 && Math.abs(p.ang) < FOV / 2 + 0.25).sort((a, b) => b.dist - a.dist);
  for (const p of seen) {
    const center = Math.round((p.ang / FOV + 0.5) * WALK_W);
    if (!view.lit) {
      // In the dark: only their eyes glint, and only if no wall is in the way.
      if (p.dist < 7 && zbuf[center] > p.dist && p.eyes) write(g, Math.round(mid - 1), center - 1, 'o o', 'acc-white door-eyes');
      continue;
    }
    const look = typeof p.look === 'function' ? p.look(p.dist) : p.look;
    const w = Math.max(...look.map(l => l.length)), floorRow = Math.round(mid + WALK_H * 0.95 / Math.max(p.dist, 0.1) / 2);
    const top = Math.min(floorRow, WALK_H - 1) - look.length + 1, left = center - Math.floor(w / 2);
    // Draw it one column at a time, skipping columns where a wall is closer than they are.
    look.forEach((text, i) => {
      const first = text.search(/\S/), last = text.length - 1 - text.split('').reverse().join('').search(/\S/);
      if (first < 0) return;
      const mask = (look.accent && look.accent[i]) || '';
      for (let k = first; k <= last; k++) {
        const col = left + k, row = top + i;
        if (col < 0 || col >= WALK_W || row < 0 || row >= WALK_H || zbuf[col] < p.dist) continue;
        const extra = ACCENT[mask[k]];
        g[row][col] = { ch: text[k], cls: extra ? `${p.cls} ${extra}` : p.cls };
      }
    });
  }
  return g;
}
// The drawing for an animatronic at a distance: their full body up close, their face a bit further,
// just a speck far away.
const lookAtDistance = id => dist => dist < 2.6 ? SPRITES[id].body : dist < 5.5 ? accentIcon(id) : SPECK;
// An icon (a 3-line face) as a drawing with its accent mask, so it can be drawn into the view.
function accentIcon(id) {
  const lines = ICONS[id].slice();
  lines.accent = ICON_ACCENTS[id] || [];
  return lines;
}

// The little map of the location beside the view: every room's name, with the one you're in lit up and
// a $ on Mendo's room. (It doesn't say where the animatronics are: you have to look.)
function walkMapHtml(locId, room, mendoRoom) {
  const cell = n => {
    const name = Array.from((n === mendoRoom ? '$ ' : '') + WALK_NAMES[locId][n]).slice(0, 15).join('').padEnd(15);
    const safe = Array.from(name).map(esc).join('');   // & would break the HTML
    return n === room ? `<span class="here">[${safe}]</span>` : `<span class="dim">[${safe}]</span>`;
  };
  const rows = [[0, 1, 2], [3, 4, 5]].map(r => r.map(cell).join(''));
  rows.push(' '.repeat(17) + cell(6));
  rows.push('<span class="dim">$ = Mendo\'s shop</span>');
  return rows.join('\n');
}
