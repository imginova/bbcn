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

// ---------- coins on the cameras ----------
// Where a coin "($)" shows up on each camera, as [row, column] in the 60 x 16 picture.
const COIN_SPOTS = { stage: [12, 52], dining: [11, 50], cove: [12, 6], whall: [13, 10], ehall: [13, 46], arcade: [12, 54], prize: [11, 8] };

// ---------- the vents (the VENTS tab) ----------
// Nine boxes in 3 rows of 3, each 15 wide and 4 tall, joined by ducts. Box n is at VENT_BOX(n).
const VENT_BOX = n => { const [r, c] = ventPos(n); return [1 + r * 5, 3 + c * 19]; };
// Short names for the crawlers on the map, and their colors.
const VENT_TAGS = { tbo: 'TB', bb: 'BB', wfx: 'WF' };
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

// ---------- the salvage walk screen ----------
// Every location has 7 rooms in the same layout (salvage.js): [row, column] of each on the little map.
//     [0][1][2]
//     [3][4][5]
//        [6]       6 is the entrance
const WALK_POS = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 1]];
const WALK_ENTRANCE = 6;
// The room next to `room` in direction `dir` ('up', 'down', 'left' or 'right'), or -1 if there's a wall.
function walkNeighbor(room, dir) {
  const [r, c] = WALK_POS[room];
  const [dr, dc] = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[dir];
  return WALK_POS.findIndex(([pr, pc]) => pr === r + dr && pc === c + dc);
}

// One room, seen from its doorway: the back wall, the floor and ceiling running toward you, a doorway
// for each way out, the room's furniture (WALK_PROPS in art-salvage.js) and whoever is lying there.
//   who    the id of the animatronic to draw (only when the flashlight is on), or null
//   eyes   true when someone is there but it's dark: then only their eyes glint
function walkGrid(locId, room, who, eyes) {
  const g = blank(CAM_W, CAM_H);
  const lit = !!who;
  const wall = lit ? 'room' : 'wall3', far = lit ? 'wall2' : 'wall3';
  // The back wall, and the edges of the floor and ceiling.
  line(g, 2, 12, 2, 47, '_', far);
  line(g, 3, 12, 10, 12, '|', far);
  line(g, 3, 47, 10, 47, '|', far);
  line(g, 10, 12, 10, 47, '_', far);
  line(g, 2, 12, 0, 1, '\\', wall);
  line(g, 2, 47, 0, 58, '/', wall);
  line(g, 11, 11, 15, 2, '/', wall);
  line(g, 11, 48, 15, 57, '\\', wall);
  // The room's name over the back wall.
  const name = WALK_NAMES[locId][room];
  write(g, 1, 30 - Math.floor(name.length / 2), name.toUpperCase(), lit ? 'sign' : 'dim');
  // Ways out.
  // (The door ahead is on the right of the back wall, so the furniture on the left doesn't cover it.)
  if (walkNeighbor(room, 'up') >= 0) {
    line(g, 4, 37, 4, 44, '_', far); line(g, 5, 37, 10, 37, '|', far); line(g, 5, 44, 10, 44, '|', far);
    write(g, 7, 40, '^', lit ? 'exit' : 'dim');
  }
  if (walkNeighbor(room, 'left') >= 0) {
    line(g, 4, 5, 12, 5, '|', wall); line(g, 3, 9, 10, 9, '|', wall); write(g, 8, 6, '<', lit ? 'exit' : 'dim');
  }
  if (walkNeighbor(room, 'right') >= 0) {
    line(g, 4, 54, 12, 54, '|', wall); line(g, 3, 50, 10, 50, '|', wall); write(g, 8, 52, '>', lit ? 'exit' : 'dim');
  }
  if (walkNeighbor(room, 'down') >= 0) write(g, 14, 26, 'v  back  v', lit ? 'exit' : 'dim');
  if (room === WALK_ENTRANCE) write(g, 14, 21, '[ EXIT: Leave when done ]', lit ? 'exit' : 'dim');
  // The furniture, against the back wall on the left.
  const prop = WALK_PROPS[locId][room] || [];
  sprite(g, 10 - prop.length, 14, prop, lit ? 'room' : 'wall3');
  // Whoever is lying here: in full in the light, just two glinting eyes in the dark.
  const look = who && SPRITES[who].body;
  if (look) {
    const w = Math.max(...look.map(l => l.length));
    sprite(g, 14 - look.length, 38 - Math.floor(w / 2), look, 'c-' + who);
  } else if (eyes) {
    write(g, 9, 36, 'o', 'acc-white door-eyes');
    write(g, 9, 40, 'o', 'acc-white door-eyes');
  }
  // The border.
  line(g, 0, 0, 0, CAM_W - 1, '-', 'wall'); line(g, CAM_H - 1, 0, CAM_H - 1, CAM_W - 1, '-', 'wall');
  line(g, 0, 0, CAM_H - 1, 0, '|', 'wall'); line(g, 0, CAM_W - 1, CAM_H - 1, CAM_W - 1, '|', 'wall');
  return g;
}

// The little map of the location beside the room: every room's name, with the one you're in lit up.
// (It doesn't say where anyone is lying: you have to look.)
function walkMapHtml(locId, room) {
  const cell = n => {
    const name = Array.from(WALK_NAMES[locId][n].slice(0, 15).padEnd(15)).map(esc).join('');   // & would break the HTML
    return n === room ? `<span class="here">[${name}]</span>` : `<span class="dim">[${name}]</span>`;
  };
  const rows = [[0, 1, 2], [3, 4, 5]].map(r => r.map(cell).join(''));
  rows.push(' '.repeat(17) + cell(6));
  return rows.join('\n');
}
