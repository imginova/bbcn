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
const SFR_SPOT = [3, 22];           // where Shadow Freddy slumped in the office (unused since 2026-12-16: he's only darkness now)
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
const COIN_SPOTS = { stage: [12, 52], dining: [11, 50], cove: [12, 6], whall: [13, 10], ehall: [13, 46], arcade: [12, 54], prize: [11, 8],
  backstage: [9, 30], kitchen: [12, 52], party: [12, 30] };

// ---------- the vents (the VENTS tab) ----------
// Nine boxes in 3 rows of 3, each 15 wide and 4 tall, joined by ducts. Box n is at VENT_BOX(n).
const VENT_BOX = n => { const [r, c] = ventPos(n); return [1 + r * 5, 3 + c * 19]; };
// Short names for the crawlers on the map, and their colors.
const VENT_TAGS = { tbo: 'TB', bb: 'BB', wfx: 'WF', ned: 'NB', rat: 'RT', sct: 'ST' };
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
//   - The location is a MAP: a grid of tiles (WALK_LAYOUTS below), each one a wall or some kind of floor.
//   - You stand somewhere on it, facing an angle. For every column of the picture we send out a "ray"
//     from your eyes in that column's direction and walk it tile by tile until it hits a wall. That's
//     called RAY CASTING. The further the wall, the shorter it's drawn, and the lighter its characters.
//   - People (animatronics, Mendo, the exit door) are drawn as flat pictures that always face you
//     ("billboards"), smaller further away, and hidden behind walls that are closer than them.
//
// Since 2026-12-15 every location has its OWN map (on request: "make the layout more varied and maybe
// have some different gimmicks between locations"; the owner picked one hand-made map per location, the
// same every visit so you can learn it). Each still has 7 rooms, in the same order as its WALK_NAMES
// (6 is the entrance), so saved runs keep who is in which room. The gimmicks (the owner's picks) change
// how you get around, and none of them can hurt you:
//   o  ball pit: wading through it is slow   (New Freddy Fazbear's, Candy's, the Pizzaplex)
//   v  crawl vent: slow and cramped, you can't see far   (Circus Baby's, Fazbear's Fright)
//   r  a doorway that rubble MIGHT block: a few are picked at random each visit, always leaving a way
//      through to every room   (Freddy Fazbear's Pizza, Fazbear's Fright)
//   U D  stairs up and down: step on them to change floor   (the Pizzaplex has two floors)
// The other letters: # wall, . floor, P where you start, E the exit door.
// `rooms` lists each room as [floor, x, y, width, height] in tiles (x across, y down, from the top left).
// `rubble` is how many of the r doorways are blocked each visit.
const WALK_LAYOUTS = {
  // New Freddy Fazbear's: three party rooms along the top, a ball pit straight up the middle (the quick
  // way to the Show Stage, if you don't mind wading), and halls round the outside (the long way).
  toys: {
    rooms: [[0, 1, 1, 8, 5], [0, 10, 1, 11, 5], [0, 22, 1, 8, 5], [0, 6, 7, 6, 7], [0, 1, 15, 9, 5], [0, 19, 7, 6, 7], [0, 11, 15, 9, 5]],
    floors: [[
      '###############################',
      '#........#...........#........#',
      '#........#...........#........#',
      '#.............................#',
      '#........#...........#........#',
      '#........#...........#........#',
      '####.##########.##########.####',
      '###..#......#ooooo#......#..###',
      '###..#......#ooooo#......#..###',
      '###..#......#ooooo#......#..###',
      '###.........#ooooo#.........###',
      '###..#......#ooooo#......#..###',
      '###..#......#ooooo#......#..###',
      '###..#......#ooooo#......#..###',
      '###..##########.#########..####',
      '#.........#.........#.........#',
      '#.........#...................#',
      '#..............P....###########',
      '#.........#.........###########',
      '#.........#....E....###########',
      '###############################',
    ]],
  },
  // Circus Baby's: the Circus Control hub and the Auditorium are joined by a normal corridor, but every
  // other room is only reachable by crawling through the vents.
  circus: {
    rooms: [[0, 10, 8, 9, 5], [0, 1, 1, 7, 5], [0, 10, 1, 9, 5], [0, 1, 8, 7, 5], [0, 21, 8, 7, 5], [0, 21, 1, 7, 5], [0, 10, 14, 9, 4]],
    floors: [[
      '#############################',
      '#.......##.........##.......#',
      '#.......##.........##.......#',
      '#.......vv.........vv.......#',
      '#.......##.........##.......#',
      '#.......##.........##.......#',
      '####v#########.#########v####',
      '####v#########.#########v####',
      '#.......##.........##.......#',
      '#.......##.........##.......#',
      '#.......vv.........vv.......#',
      '#.......##.........##.......#',
      '#.......##.........##.......#',
      '##############.##############',
      '##########.........##########',
      '##########....P....##########',
      '##########.........##########',
      '##########....E....##########',
      '#############################',
    ]],
  },
  // Freddy Fazbear's Pizza: the old building, with long dusty halls down both sides. Rubble can block
  // any r doorway, so each visit you may have to find a new way round.
  pizza: {
    rubble: 2,
    rooms: [[0, 1, 1, 7, 5], [0, 9, 1, 13, 5], [0, 23, 1, 7, 5], [0, 1, 15, 8, 4], [0, 9, 8, 13, 5], [0, 22, 15, 8, 4], [0, 11, 15, 9, 4]],
    floors: [[
      '###############################',
      '#.......#.............#.......#',
      '#.......#.............#.......#',
      '#.......r.............r.......#',
      '#.......#.............#.......#',
      '#.......#.............#.......#',
      '####r##########r##########r####',
      '###...#########.#########...###',
      '###...###.............###...###',
      '###...###.............###...###',
      '###....r...............r....###',
      '###...###.............###...###',
      '###...###.............###...###',
      '###...#########.#########...###',
      '####r##########r##########r####',
      '#........##.........##........#',
      '#........r.....P.....r........#',
      '#........##.........##........#',
      '#........##....E....##........#',
      '###############################',
    ]],
  },
  // Fazbear's Fright: a horror maze. Narrow twisting halls, rubble that may block some of them, and the
  // Vent Maze in the middle that you can only crawl into.
  frights: {
    rubble: 2,
    rooms: [[0, 1, 1, 6, 5], [0, 10, 9, 9, 4], [0, 11, 1, 7, 4], [0, 1, 9, 6, 4], [0, 22, 9, 6, 4], [0, 22, 1, 6, 5], [0, 11, 16, 7, 4]],
    floors: [[
      '#############################',
      '#......####.......####......#',
      '#......####.......####......#',
      '#......vvvv.......vvvv......#',
      '#......####.......####......#',
      '#......#######v#######......#',
      '###.##########v##########.###',
      '###r##########v##########r###',
      '###.##########v##########.###',
      '#......###.........###......#',
      '#......###..........r.......#',
      '#.......r..........###......#',
      '#......###.........###......#',
      '####.#########.#########.####',
      '####.#########.#########.####',
      '####.....#####.#####.....####',
      '########r##.......##r########',
      '########......P......########',
      '###########.......###########',
      '###########...E...###########',
      '#############################',
    ]],
  },
  // Candy's Burgers and Fries: a diner round a big Main Hall. The Party Room is one giant ball pit you
  // wade across to reach the Arcade, unless you go the long way through the Workshop.
  candys: {
    rooms: [[0, 7, 6, 13, 4], [0, 1, 6, 5, 4], [0, 9, 1, 9, 4], [0, 1, 1, 7, 4], [0, 19, 1, 7, 4], [0, 21, 6, 5, 4], [0, 10, 11, 7, 4]],
    floors: [[
      '###########################',
      '#.......#ooooooooo#.......#',
      '#........ooooooooo........#',
      '#.......#ooooooooo#.......#',
      '#.......#ooooooooo#.......#',
      '####.########.#########.###',
      '#.....#.............#.....#',
      '#.........................#',
      '#.....#.............#.....#',
      '#.....#.............#.....#',
      '#############.#############',
      '##########.......##########',
      '##########...P...##########',
      '##########.......##########',
      '##########...E...##########',
      '###########################',
    ]],
  },
  // The Mega Pizzaplex: two floors. Downstairs, the huge Atrium (with the stairs, U), the West Arcade and
  // the Superstar Daycare and its ball pit. Upstairs (D takes you back down), a balcony over the Atrium
  // leads to Roxy Raceway, Monty Golf and Fazer Blast.
  plex: {
    rooms: [[0, 8, 1, 15, 9], [0, 24, 1, 6, 9], [1, 1, 1, 6, 9], [1, 24, 1, 6, 9], [1, 10, 5, 11, 5], [0, 1, 1, 6, 9], [0, 12, 12, 7, 4]],
    floors: [[
      '###############################',
      '#......#......UUU......#......#',
      '#......#...............#......#',
      '#......#...............#oooooo#',
      '#......#...............#oooooo#',
      '#.............................#',
      '#......#...............#oooooo#',
      '#......#...............#oooooo#',
      '#......#...............#......#',
      '#......#...............#......#',
      '###############.###############',
      '###############.###############',
      '############.......############',
      '############...P...############',
      '############.......############',
      '############...E...############',
      '###############################',
    ], [
      '###############################',
      '#......#......DDD......#......#',
      '#......#...............#......#',
      '#.............................#',
      '#......########.########......#',
      '#......###...........###......#',
      '#......###...........###......#',
      '#......###...........###......#',
      '#......###...........###......#',
      '#......###...........###......#',
      '###############################',
      '###############################',
      '###############################',
      '###############################',
      '###############################',
      '###############################',
      '###############################',
    ]],
  },
};
// Flipside (2026-12-15, the owner: "walk through glitched objects to go deeper into flipside"): four
// layers, one under the other. G is a glitch that takes you a layer DEEPER (to the same spot one layer
// down, where a g takes you back up). The rooms are on the top three layers; the fourth is a small
// chamber at the very bottom (where Old Man Consequences waits on a secret route).
WALK_LAYOUTS.flip = {
  rooms: [[0, 1, 1, 7, 5], [0, 17, 1, 7, 5], [1, 17, 1, 7, 5], [1, 1, 10, 7, 4], [2, 1, 9, 7, 5], [2, 16, 8, 8, 6], [0, 10, 9, 5, 5]],
  floors: [[
    '#########################',
    '#.......#########.......#',
    '#.......#########.......#',
    '#.......................#',
    '#.......#########...G...#',
    '#.......#########.......#',
    '####.#############.######',
    '#.......................#',
    '#.......................#',
    '##########.....##########',
    '##########.....##########',
    '##########..P..##########',
    '##########.....##########',
    '##########..E..##########',
    '#########################',
  ], [
    '#########################',
    '#################.......#',
    '#################.......#',
    '#################.......#',
    '#################...g...#',
    '#################.......#',
    '#####################.###',
    '#.......................#',
    '#.#######################',
    '#.#######################',
    '#.......#################',
    '#.......#################',
    '#...G...#################',
    '#.......#################',
    '#########################',
  ], [
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '################........#',
    '#.......########........#',
    '#.......########........#',
    '#.......................#',
    '#...g...########...G....#',
    '#.......########........#',
    '#########################',
  ], [
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '#########################',
    '###############.......###',
    '###############.......###',
    '###############.......###',
    '###############....g..###',
    '###############.......###',
    '#########################',
  ]],
};

// ---------- the secret route's hiding places (2026-12-15) ----------
// Every location has a hiding place for each secret friend it might hold, depending on where it falls in
// the run (salvage.js decides who is actually there). They're carved into the maps above here, so the
// maps themselves stay easy to read. `carve` lists [floor, x, y, width, height, letter] boxes to fill:
//   I  an invisible wall: it looks like a wall but you can walk through it (the White Rabbit, 1st)
//   L  a locked door: Mendo's quiz wins the key (Nightmarionette, 2nd)
//   R  rubble you can dig through: hold Salvage on it (Scrap Trap, 3rd, at the rubble locations)
// `spots` says where each one stands: 1 the White Rabbit, 2 Nightmarionette, 3 Scrap Trap, 4 Old Man
// Consequences (Flipside, 4 layers down).
// Moved on request (2026-12-15, "not just the entrance"): the Rabbit's wall and Nightmarionette's door
// used to sit right beside the entrance in five of the maps; now each is off a side hall or a far room,
// never in the entrance. Scrap Trap always takes the location's gimmick to reach (on request, "find a way
// that each gimmick could be used to find scraptrap"): buried in the ball pit (New Freddy's, Candy's),
// at the end of a side vent (Circus Baby's), behind diggable rubble (Freddy Fazbear's Pizza), down a
// side vent AND behind rubble (Fazbear's Fright has both gimmicks), and across the Daycare ball pit and
// up a hidden staircase (the Pizzaplex has both). U on floor 0 and D on floor 1 at the same spot make a
// staircase, like the Atrium's.
const SECRET_CARVES = {
  // Off the side halls by the ball pit: the Rabbit east, the locked door west.
  toys: { carve: [[0, 28, 10, 1, 1, 'I'], [0, 29, 9, 1, 3, '.'], [0, 2, 10, 1, 1, 'L'], [0, 1, 9, 1, 3, '.']],
    spots: { 1: [0, 29.5, 10.5], 2: [0, 1.5, 10.5], 3: [0, 15.5, 10.5] } },
  // Under the two side rooms you can only crawl to.
  circus: { carve: [[0, 24, 13, 1, 1, 'I'], [0, 23, 14, 3, 2, '.'], [0, 4, 13, 1, 1, 'L'], [0, 3, 14, 3, 2, '.'], [0, 1, 7, 3, 1, 'v']],
    spots: { 1: [0, 24.5, 14.8], 2: [0, 4.5, 14.8], 3: [0, 1.5, 7.5] } },
  // Every hiding place must be sealed: no floor next to it except its own I, L or R tile, or you could
  // just walk in (2026-12-16: the owner found the Fright's Rabbit standing in the open; the Pizza's and the
  // Fright's locked doors leaked too).
  // The Rabbit off the east hall, Scrap Trap and the locked door off the west hall.
  pizza: { carve: [[0, 28, 9, 1, 1, 'I'], [0, 29, 8, 1, 3, '.'], [0, 2, 13, 1, 1, 'L'], [0, 1, 13, 1, 1, '.'], [0, 2, 10, 1, 1, 'R'], [0, 1, 9, 1, 3, '.']],
    spots: { 1: [0, 29.5, 9.5], 2: [0, 1.5, 13.5], 3: [0, 1.5, 10.5] } },
  // The Rabbit behind the Vent Maze's bottom wall, the locked door in the ceiling of the vent from the Vent
  // Maze to the Puppet Display, and Scrap Trap down a branch of the vent under the Vent Maze, behind rubble.
  frights: { carve: [[0, 17, 5, 1, 1, 'I'], [0, 16, 6, 3, 2, '.'], [0, 19, 2, 1, 1, 'L'], [0, 19, 1, 2, 1, '.'],
    [0, 12, 7, 2, 1, 'v'], [0, 11, 7, 1, 1, 'R'], [0, 9, 7, 2, 1, 'v']],
    spots: { 1: [0, 17.5, 6.9], 2: [0, 19.7, 1.5], 3: [0, 9.6, 7.5] } },
  // Under the Workshop and the room across from it.
  candys: { carve: [[0, 23, 10, 1, 1, 'I'], [0, 22, 11, 3, 2, '.'], [0, 3, 10, 1, 1, 'L'], [0, 2, 11, 3, 2, '.']],
    spots: { 1: [0, 23.5, 12], 2: [0, 3.5, 12], 3: [0, 13.5, 2.5] } },
  // The Rabbit under the West Arcade, the locked door upstairs, and Scrap Trap up the Daycare's hidden stairs.
  plex: { carve: [[0, 3, 10, 1, 1, 'I'], [0, 2, 11, 3, 2, '.'], [1, 3, 10, 1, 1, 'L'], [1, 2, 11, 3, 2, '.'],
    // (A short passage south out of the Daycare, then the stairs, so upstairs they only lead to his room.)
    [0, 26, 10, 2, 1, '.'], [0, 26, 11, 2, 1, 'U'], [1, 26, 11, 2, 1, 'D'], [1, 25, 12, 4, 2, '.']],
    spots: { 1: [0, 3.5, 12], 2: [1, 3.5, 12], 3: [1, 26.5, 13] } },
  flip: { carve: [], spots: { 4: [3, 17.5, 11.5] } },
};
for (const [id, { carve, spots }] of Object.entries(SECRET_CARVES)) {
  const L = WALK_LAYOUTS[id];
  for (const [f, x, y, w, h, ch] of carve) {
    for (let yy = y; yy < y + h; yy++) {
      const row = Array.from(L.floors[f][yy]);
      for (let xx = x; xx < x + w; xx++) row[xx] = ch;
      L.floors[f][yy] = row.join('');
    }
  }
  L.spots = spots;
}

const WALK_ENTRANCE = 6;
const WALK_W = CAM_W, WALK_H = CAM_H;   // the picture: the same size as a camera picture (60 x 16)
const FOV = 1.05;       // how wide you see, in radians (about 60 degrees)
const PIT_SPEED = 0.45;    // how fast you wade through a ball pit (1 = normal walking)
const VENT_SPEED = 0.5;    // how fast you crawl through a vent
const VENT_SIGHT = 3;      // how many tiles far you can see in a vent, even with the flashlight

// The location you're in (it's in the run, salvage.js) and its map.
const walkLayout = () => WALK_LAYOUTS[runLocation().id];
// The tile at (x, y) on a floor (yours by default): one of the letters above. Outside the map is a wall.
// A rubble doorway (r) is '%' (blocked) if it was picked this visit, otherwise just floor.
function tileAt(x, y, floor = run.walk.floor || 0) {
  const L = walkLayout(), tx = Math.floor(x), ty = Math.floor(y);
  const ch = ((L.floors[floor] || [])[ty] || '')[tx] || '#';
  // The secret route's locked door opens with Mendo's key, and diggable rubble once it's dug (salvage.js).
  if (ch === 'L') return run.secret && run.secret.key ? '.' : 'L';
  if (ch === 'R') return run.walk.dug ? '.' : 'R';
  if (ch !== 'r') return ch;
  return (run.walk.rubble || []).includes(rubbleIndex(L, floor, tx, ty)) ? '%' : '.';
}
// Walls you can't walk through. (I, the invisible wall, LOOKS like a wall but isn't one.)
const isWall = (x, y) => '#%LR'.includes(tileAt(x, y));
// Every r doorway of a map, as [floor, x, y]; a visit's blocked ones are stored by their number in this list.
function rubbleSpots(L) {
  const spots = [];
  L.floors.forEach((rows, f) => rows.forEach((row, y) => Array.from(row).forEach((ch, x) => { if (ch === 'r') spots.push([f, x, y]); })));
  return spots;
}
const rubbleIndex = (L, f, x, y) => rubbleSpots(L).findIndex(([sf, sx, sy]) => sf === f && sx === x && sy === y);
// Where a letter is on the map: [x, y, floor] of the middle of its first tile (for P and E).
function findTile(L, letter) {
  for (let f = 0; f < L.floors.length; f++) for (let y = 0; y < L.floors[f].length; y++) {
    const x = L.floors[f][y].indexOf(letter);
    if (x >= 0) return [x + 0.5, y + 0.5, f];
  }
  return [1.5, 1.5, 0];
}
const startSpot = () => findTile(walkLayout(), 'P');
const exitSpot = () => findTile(walkLayout(), 'E');
// Which room position (x, y) on your floor is in, or -1 for a hall, a vent, the ball pit...
const roomAt = (x, y, floor = run.walk.floor || 0) => walkLayout().rooms.findIndex(([f, rx, ry, w, h]) =>
  f === floor && x >= rx && x < rx + w && y >= ry && y < ry + h);
// What to call the place you're standing in: the room's name, or the kind of tile.
function placeName(locId, x, y) {
  const room = roomAt(x, y);
  if (room >= 0) return WALK_NAMES[locId][room];
  if (locId === 'flip' && (run.walk.floor || 0) > 0) return `Flipside, layer ${run.walk.floor + 1}`;
  return { o: 'Ball pit', v: 'In a vent', U: 'Stairs up', D: 'Stairs down', G: 'A glitch', g: 'A glitch' }[tileAt(x, y)] || 'Hallway';
}
// A spot in a room: its middle, or (dx, dy) tiles from the middle (kept inside the room). Returns
// [x, y, floor].
function roomSpot(room, dx = 0, dy = 0) {
  const [f, x, y, w, h] = walkLayout().rooms[room];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  return [clamp(x + w / 2 + dx, x + 0.6, x + w - 0.6), clamp(y + h / 2 + dy, y + 0.6, y + h - 0.6), f];
}

// Pick which r doorways rubble blocks on a fresh visit: `count` of them at random, but only if every
// room and the exit can still be reached from the start (checked by "flood filling" from the start:
// marking every tile you can walk to, step by step). Tries a few times, then settles for fewer.
function pickRubble(L) {
  const spots = rubbleSpots(L), count = L.rubble || 0;
  for (let want = Math.min(count, spots.length); want > 0; want--) {
    for (let tries = 0; tries < 40; tries++) {
      const blocked = shuffle(spots.map((_, i) => i)).slice(0, want);
      if (allReachable(L, blocked)) return blocked;
    }
  }
  return [];
}
function allReachable(L, blocked) {
  const isBlocked = (f, x, y) => {
    const ch = ((L.floors[f] || [])[y] || '')[x] || '#';
    return '#LR'.includes(ch) || (ch === 'r' && blocked.includes(rubbleIndex(L, f, x, y)));   // secret doors don't count
  };
  const [sx, sy, sf] = findTile(L, 'P');
  const seen = new Set(), todo = [[sf, Math.floor(sx), Math.floor(sy)]];
  while (todo.length) {
    const [f, x, y] = todo.pop(), key = f + ',' + x + ',' + y;
    if (seen.has(key) || isBlocked(f, x, y)) continue;
    seen.add(key);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) todo.push([f, x + ax, y + ay]);
    const ch = L.floors[f][y][x];   // stairs lead to the same spot on the next floor
    if (ch === 'U' || ch === 'G') todo.push([f + 1, x, y]);   // Flipside's glitches work like stairs
    if (ch === 'D' || ch === 'g') todo.push([f - 1, x, y]);
  }
  const ok = (f, x, y) => seen.has(f + ',' + Math.floor(x) + ',' + Math.floor(y));
  const [ex, ey, ef] = findTile(L, 'E');
  return ok(ef, ex, ey) && L.rooms.every(([f, x, y, w, h]) => ok(f, x + w / 2, y + h / 2));
}

// The exit door, drawn like a person (a billboard) so you can walk up to it.
const EXIT_ART = art(String.raw`
.------.
| EXIT |
|  __  |
| |  | |
| |  | |
|_|__|_|`);
// Signs over the stairs.
const STAIRS_UP_ART = art(String.raw`
.--------.
| STAIRS |
|   UP   |
'--------'
   ||`);
const STAIRS_DOWN_ART = art(String.raw`
.--------.
| STAIRS |
|  DOWN  |
'--------'
   ||`);
// A few balls of a ball pit, in party colors (a different mix on each tile, so it doesn't look tiled).
const PIT_COLORS = ['r', 'y', 'b', 'g', 'p', 'c'];
function pitArt(seed) {
  const look = ['o o', 'ooo'];
  look.accent = look.map((line, i) => Array.from(line).map((ch, k) => ch === ' ' ? ' ' : PIT_COLORS[(seed + i * 3 + k * 5) % 6]).join(''));
  return look;
}
// Very far away, someone is just a speck with eyes.
const SPECK = ['o o'];

// Send one ray from (x, y) at angle `a`; returns how far it went before hitting a wall, whether it hit a
// wall facing east-west or north-south (those get different characters, so corners show), and whether
// that wall is rubble. This is the "DDA" way: jump from one tile edge to the next instead of taking tiny
// steps.
function castRay(x, y, a) {
  const dx = Math.cos(a), dy = Math.sin(a);
  let mx = Math.floor(x), my = Math.floor(y);
  const stepX = dx < 0 ? -1 : 1, stepY = dy < 0 ? -1 : 1;
  const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9));
  let sideX = (dx < 0 ? x - mx : mx + 1 - x) * ddx, sideY = (dy < 0 ? y - my : my + 1 - y) * ddy;
  for (let i = 0; i < 64; i++) {
    let side;
    if (sideX < sideY) { sideX += ddx; mx += stepX; side = 0; } else { sideY += ddy; my += stepY; side = 1; }
    const ch = tileAt(mx + 0.5, my + 0.5);
    // I (an invisible wall) stops the ray too: it's drawn like any wall, which is the whole trick.
    if ('#%ILR'.includes(ch)) return { dist: side === 0 ? sideX - ddx : sideY - ddy, side, rubble: ch === '%' || ch === 'R', door: ch === 'L' };
  }
  return { dist: 64, side: 0, rubble: false };
}

// The first-person picture. `view` = { x, y, a, floor, lit, people: [{ x, y, floor, look, cls }] } where
// `look` is a drawing (or a function of distance that returns one) and `cls` its color. In a vent
// (view.vent) the walls are close on every side: they're drawn taller and you can't see far. Standing in
// a ball pit (view.pit), balls fill the bottom of the picture.
function walkView3d(view) {
  const g = blank(WALK_W, WALK_H), mid = WALK_H / 2, zbuf = [];
  for (let col = 0; col < WALK_W; col++) {
    const ray = view.a - FOV / 2 + FOV * (col + 0.5) / WALK_W;
    let { dist, side, rubble, door } = castRay(view.x, view.y, ray);
    dist *= Math.cos(ray - view.a);   // straighten the "fish-eye" bend at the edges
    zbuf[col] = dist;
    // In the dark you only make out walls right in front of you; the flashlight shows much further
    // (except in a vent).
    if ((!view.lit || view.vent) && dist > (view.vent ? VENT_SIGHT : 3.5)) { zbuf[col] = Math.min(dist, view.vent ? VENT_SIGHT : dist); continue; }
    const h = Math.min(WALK_H * 2, WALK_H * (view.vent ? 1.7 : 0.95) / Math.max(dist, 0.1));
    const top = Math.round(mid - h / 2), bottom = Math.round(mid + h / 2);
    let ch = !view.lit ? (dist < 2 ? ':' : '.') : dist < 1.5 ? (side ? '#' : 'H') : dist < 3 ? (side ? '%' : '=') : dist < 5 ? (side ? '+' : '-') : dist < 8 ? ':' : '.';
    let cls = !view.lit ? 'wall3' : dist < 2.5 ? 'wall1' : dist < 5 ? 'wall2' : 'wall3';
    if (rubble && view.lit) { ch = dist < 3 ? '&' : '%'; cls = 'rubble'; }   // a heap of broken parts
    if (door && view.lit) { ch = side ? '=' : '|'; cls = 'exit'; }        // the secret route's locked door
    if (view.vent && view.lit) ch = side ? '=' : '|';                       // the vent's metal ribs
    for (let r = Math.max(0, top); r <= Math.min(WALK_H - 1, bottom); r++) g[r][col] = { ch, cls };
    // The floor below the wall: dots that get denser closer to you.
    if (view.lit) for (let r = bottom + 1; r < WALK_H; r++) if ((r + col) % (r > WALK_H - 4 ? 2 : 3) === 0) g[r][col] = { ch: '.', cls: 'floor' };
  }
  // The people, furthest first so nearer ones are drawn over them. Only the ones on your floor.
  const seen = view.people.filter(p => (p.floor || 0) === (view.floor || 0)).map(p => {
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
  // Wading through a ball pit: balls up to your knees at the bottom of the picture.
  if (view.pit) for (let r = WALK_H - 3; r < WALK_H; r++) for (let c = 0; c < WALK_W; c++) {
    if ((r * 7 + c * 3) % 4 === 0) continue;
    g[r][c] = { ch: 'o', cls: 'room ' + ACCENT[PIT_COLORS[(r * 5 + c * 11) % 6]] };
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

// The little map beside the view: the floor you're on, one character per tile. @ is you, $ Mendo, E the
// exit, o the ball pit, : a vent, % rubble, ^ and v the stairs. (It doesn't say where the animatronics
// are: you have to look.)
function walkMapHtml(locId, mendoRoom) {
  const L = WALK_LAYOUTS[locId], W = run.walk, floor = W.floor || 0;
  const [mx, my, mf] = roomSpot(mendoRoom, -1.5, -1.5);
  const youX = Math.floor(W.x), youY = Math.floor(W.y);
  const rows = L.floors[floor].map((row, y) => Array.from(row).map((_, x) => {
    if (x === youX && y === youY) return '<span class="here">@</span>';
    if (mf === floor && x === Math.floor(mx) && y === Math.floor(my)) return '<span class="c-end">$</span>';
    const ch = tileAt(x + 0.5, y + 0.5, floor);
    return ch === '#' || ch === 'I' ? '<span class="dim">#</span>' : ch === '%' || ch === 'R' ? '<span class="rubble">%</span>'
      : ch === 'L' ? '<span class="exit">+</span>' : ch === 'G' || ch === 'g' ? '<span class="c-rwq">*</span>'
      : ch === 'o' ? '<span class="acc-pink">o</span>' : ch === 'v' ? '<span class="dim">:</span>'
      : ch === 'U' ? '<span class="here">^</span>' : ch === 'D' ? '<span class="here">v</span>'
      : ch === 'E' ? '<span class="exit">E</span>' : ' ';
  }).join(''));
  if (L.floors.length > 1) rows.unshift(`<span class="dim">FLOOR ${floor + 1} OF ${L.floors.length}</span>` +
    (mf !== floor ? ` <span class="c-end">$ is on floor ${mf + 1}</span>` : ''));
  rows.push('<span class="dim">@ you · $ Mendo · E exit</span>');
  return rows.join('\n');
}
