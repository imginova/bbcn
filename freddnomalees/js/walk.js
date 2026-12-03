/* =====================================================================
   walk.js: the FIRST-PERSON view, for walking around the restaurant.

   It's drawn like old 3D games such as Wolfenstein 3D, but in ASCII
   (the same way as Five Gamer Nights' locations). In short:
     - The restaurant is a MAP: a grid of tiles, 1 = wall, 0 = floor.
     - You stand somewhere on it, facing an angle. For every column of
       the picture we send out a "ray" from your eyes in that column's
       direction and walk it tile by tile until it hits a wall. That's
       called RAY CASTING. The further the wall, the shorter it's
       drawn, and the lighter its characters.
     - People and furniture are flat pictures that always face you
       ("billboards"), hidden behind walls that are closer than them.
   With the IR goggles on, everything is drawn as heat instead.
   ===================================================================== */

const ROOM_TILES = 6;           // tiles from one room's wall to the next (5 floor tiles and a wall)
const MAP_ROWS = 4, MAP_COLS = 3;   // the grid of rooms (ROOMS in data.js)
const VIEW_W = CAM_W, VIEW_H = CAM_H;   // the picture is the same size as a camera picture (60 x 16)
const FOV = 1.05;               // how wide you see, in radians (about 60 degrees)
const WALL_SCALE = 1.45;        // how tall walls (and people) look: bigger = taller, as if you were closer

let tiles = [];                 // the map of today's open rooms, built by buildMap

// Build the map for a day's open rooms: the floor of each room, then a doorway in the middle of
// every wall between two open rooms. Rooms that aren't open yet stay solid wall.
function buildMap(openRooms) {
  const m = Array.from({ length: MAP_ROWS * ROOM_TILES + 1 }, () => Array(MAP_COLS * ROOM_TILES + 1).fill(1));
  const open = id => openRooms.includes(id);
  const at = (r, c) => ROOM_IDS.find(id => ROOMS[id].pos[0] === r && ROOMS[id].pos[1] === c && open(id));
  const mid = Math.floor(ROOM_TILES / 2);
  for (const id of openRooms) {
    const [r, c] = ROOMS[id].pos;
    for (let y = 1; y < ROOM_TILES; y++) for (let x = 1; x < ROOM_TILES; x++) m[r * ROOM_TILES + y][c * ROOM_TILES + x] = 0;
    if (at(r, c + 1)) m[r * ROOM_TILES + mid][(c + 1) * ROOM_TILES] = 0;   // a doorway to the room on the right
    if (at(r + 1, c)) m[(r + 1) * ROOM_TILES][c * ROOM_TILES + mid] = 0;   // a doorway to the room below
  }
  tiles = m;
  // The office door is the doorway in the office's top (north) wall, if the room above is open.
  const [or, oc] = ROOMS.office.pos;
  doorTile = open('office') && at(or - 1, oc) ? [or * ROOM_TILES, oc * ROOM_TILES + mid] : null;
}
const isWall = (x, y) => (tiles[Math.floor(y)] || [])[Math.floor(x)] !== 0;

// The office door: [row, column] of its tile. Shut, that tile holds 2 instead of 0: a wall (isWall only
// asks "is it 0?"), which castRay notices so it can draw it as a door instead of a plain wall.
let doorTile = null;
function setDoorTile(shut) {
  if (doorTile) tiles[doorTile[0]][doorTile[1]] = shut ? 2 : 0;
}

// Which open room the point (x, y) is in, or null in a doorway between rooms.
function roomAt(x, y) {
  const c = Math.floor((x - 1) / ROOM_TILES), r = Math.floor((y - 1) / ROOM_TILES);
  const inside = x - c * ROOM_TILES > 1 - 0.01 && y - r * ROOM_TILES > 1 - 0.01;
  const id = ROOM_IDS.find(k => ROOMS[k].pos[0] === r && ROOMS[k].pos[1] === c);
  return inside && id && G.rooms.includes(id) ? id : null;
}
// A point in a room: its middle, or (dx, dy) tiles from the middle.
function roomPoint(id, dx = 0, dy = 0) {
  const [r, c] = ROOMS[id].pos, half = ROOM_TILES / 2 + 0.5;
  return [c * ROOM_TILES + half + dx, r * ROOM_TILES + half + dy];
}

// Send one ray from (x, y) at angle `a`; returns how far it went before hitting a wall, whether that
// wall faces east-west or north-south (those get different characters, so corners show), and which
// room the ray was in just before it hit (each room's walls have their own color).
// This is the "DDA" way: jump from one tile edge to the next instead of taking tiny steps.
function castRay(x, y, a) {
  const dx = Math.cos(a), dy = Math.sin(a);
  let mx = Math.floor(x), my = Math.floor(y);
  const stepX = dx < 0 ? -1 : 1, stepY = dy < 0 ? -1 : 1;
  const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9));
  let sideX = (dx < 0 ? x - mx : mx + 1 - x) * ddx, sideY = (dy < 0 ? y - my : my + 1 - y) * ddy;
  for (let i = 0; i < 64; i++) {
    const lastX = mx, lastY = my;
    let side;
    if (sideX < sideY) { sideX += ddx; mx += stepX; side = 0; } else { sideY += ddy; my += stepY; side = 1; }
    if (isWall(mx + 0.5, my + 0.5)) {
      return { dist: side === 0 ? sideX - ddx : sideY - ddy, side, room: roomAt(lastX + 0.5, lastY + 0.5), door: tiles[my][mx] === 2 };
    }
  }
  return { dist: 64, side: 0, room: null, door: false };
}

// The first-person picture. `view` = { x, y, a, ir, things: [{ x, y, look, cls, heat }] }.
//   look  a drawing, or a function of distance that returns one
//   cls   its CSS class in normal sight
//   heat  how it shows in the goggles: 'cold' (animatronics), 'warm' (people) or 'hot' (anomalees)
function walkView(view) {
  const g = blank(VIEW_W, VIEW_H), mid = VIEW_H / 2, zbuf = [];
  for (let col = 0; col < VIEW_W; col++) {
    const ray = view.a - FOV / 2 + FOV * (col + 0.5) / VIEW_W;
    const hit = castRay(view.x, view.y, ray);
    const dist = hit.dist * Math.cos(ray - view.a);   // straighten the "fish-eye" bend at the edges
    zbuf[col] = dist;
    const h = Math.min(VIEW_H * 2, VIEW_H * WALL_SCALE / Math.max(dist, 0.1));
    const top = Math.round(mid - h / 2), bottom = Math.round(mid + h / 2);
    const s = hit.side;
    let ch = dist < 1.5 ? (s ? '#' : 'H') : dist < 3 ? (s ? '%' : '=') : dist < 5 ? (s ? '+' : '-') : dist < 8 ? ':' : '.';
    const shade = dist < 2.5 ? 1 : dist < 5 ? 2 : 3;
    let cls = view.ir ? `ir-wall${shade}` : `rw-${hit.room || 'door'} wall${shade}`;
    if (hit.door) { ch = '|'; cls = view.ir ? 'ir-wall1' : 'door-shut'; }   // the shut office door: steel bars
    for (let r = Math.max(0, top); r <= Math.min(VIEW_H - 1, bottom); r++) g[r][col] = { ch, cls };
    // The floor below the wall: dots that get denser closer to you.
    for (let r = bottom + 1; r < VIEW_H; r++) if ((r + col) % (r > VIEW_H - 4 ? 2 : 3) === 0) g[r][col] = { ch: '.', cls: view.ir ? 'ir-floor' : 'floor' };
  }
  // The things, furthest first so nearer ones are drawn over them.
  const seen = view.things.map(p => {
    const dx = p.x - view.x, dy = p.y - view.y;
    let ang = Math.atan2(dy, dx) - view.a;
    while (ang < -Math.PI) ang += 2 * Math.PI;
    while (ang > Math.PI) ang -= 2 * Math.PI;
    return { ...p, dist: Math.hypot(dx, dy) * Math.cos(ang), ang };
  }).filter(p => p.dist > 0.2 && Math.abs(p.ang) < FOV / 2 + 0.3).sort((a, b) => b.dist - a.dist);
  for (const p of seen) {
    const center = Math.round((p.ang / FOV + 0.5) * VIEW_W);
    const look = typeof p.look === 'function' ? p.look(p.dist) : p.look;
    if (!look) continue;
    const cls = view.ir ? `ir-${p.heat}` : p.cls;
    const w = Math.max(...look.map(l => l.length));
    const floorRow = Math.round(mid + VIEW_H * WALL_SCALE / Math.max(p.dist, 0.1) / 2);
    const top = Math.min(floorRow, VIEW_H - 1) - look.length + 1, left = center - Math.floor(w / 2);
    // Drawn one column at a time, skipping the columns where a wall is closer than they are.
    look.forEach((text, i) => {
      const first = text.search(/\S/), last = text.length - 1 - text.split('').reverse().join('').search(/\S/);
      if (first < 0) return;
      const mask = (!view.ir && look.accent && look.accent[i]) || '';
      for (let k = first; k <= last; k++) {
        const col = left + k, row = top + i;
        if (col < 0 || col >= VIEW_W || row < 0 || row >= VIEW_H || zbuf[col] < p.dist) continue;
        const extra = ACCENT[mask[k]];
        g[row][col] = { ch: text[k], cls: extra ? `${cls} ${extra}` : cls };
      }
    });
  }
  return g;
}

// How far away someone is changes how much of them you make out: their whole body up close, their
// face a few tiles away, and only two dots far away.
const SPECK = ['o o'];
const atDistance = (near, mid) => dist => dist < 3.6 ? near : dist < 7 ? mid : SPECK;

// Is there a clear line from (x1, y1) to (x2, y2), with no wall in between? Used for the phantom.
function clearLine(x1, y1, x2, y2) {
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 4);
  for (let i = 1; i < n; i++) if (isWall(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n)) return false;
  return true;
}

// The little map beside the view: today's rooms, with the one you're in lit up. It never shows the
// anomalees: you have to look.
function walkMapHtml(here) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const cells = [];
    for (let c = 0; c < MAP_COLS; c++) {
      const id = ROOM_IDS.find(k => ROOMS[k].pos[0] === r && ROOMS[k].pos[1] === c);
      if (!id || !G.rooms.includes(id)) { cells.push(' '.repeat(10)); continue; }
      const label = ROOMS[id].short.padEnd(8).slice(0, 8);
      cells.push(id === here ? `<span class="here">[${label}]</span>` : `<span class="dim">[${label}]</span>`);
    }
    if (cells.some(c => c.trim())) rows.push(cells.join(''));
  }
  return rows.join('\n');
}

// Where you stand after getting up from your desk: in the office doorway (its door tile), so you're
// not in the office any more and walking back in sits you down again.
function doorwayPoint() {
  return doorTile ? [doorTile[1] + 0.5, doorTile[0] + 0.5] : roomPoint('office');
}
