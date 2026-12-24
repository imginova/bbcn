/* =====================================================================
   data.js: the PLACES: camera rooms, the vent and duct maps, and the
   office systems.

   The characters themselves live in the chars-...js files (one file per
   group of FNAF games), and the challenges in challenges.js.
   ===================================================================== */

// ---------- the cameras ----------
// Twelve rooms. `cam` is the number shown on the map, `key` the keyboard key that picks it.
// CAMs 8, 9, 10 and 11 are the "back cameras", where Endo-01 can wake up.
const ROOMS = {
  stage:   { cam: 1,  key: '1', name: 'Show stage' },
  dining:  { cam: 2,  key: '2', name: 'Dining area' },
  cove:    { cam: 3,  key: '3', name: 'Pirate cove' },
  whall:   { cam: 4,  key: '4', name: 'West hall' },
  ehall:   { cam: 5,  key: '5', name: 'East hall' },
  prize:   { cam: 6,  key: '6', name: 'Prize corner' },
  aud:     { cam: 7,  key: '7', name: 'Funtime auditorium' },
  back:    { cam: 8,  key: '8', name: 'Backstage' },
  parts:   { cam: 9,  key: '9', name: 'Parts & service' },
  kitchen: { cam: 10, key: '0', name: 'Kitchen' },
  storage: { cam: 11, key: '-', name: 'Storage' },
  toy:     { cam: 12, key: '=', name: 'Toy room' },
};
// The rooms in camera-number order. Object.keys gives the names in the order written above.
const CAM_ORDER = Object.keys(ROOMS);
const BACK_CAMS = ['back', 'parts', 'kitchen', 'storage'];
// Which hall leads to which door.
const HALL_OF = { L: 'whall', R: 'ehall' };
const otherSide = side => side === 'L' ? 'R' : 'L';
const sideName = side => side === 'L' ? 'left' : 'right';

// ---------- the vents (right) and the ducts (left) ----------
// Both are grids of small rooms, 3 rows of 5 (rebuilt on request, 2026-12-23: "make the right vent UCN's
// vents and the left vent Frickbears vents"). Crawlers start at the top and head for an END room, which
// opens into your office.
// - The right vent (like Ultimate Custom Night's): they start in a top corner (v1 or v5) and head for the
//   one end in the bottom middle (v13), covered by the vent door. The three rooms around the end (left
//   v12, top v8, right v14) are where you can put a VENT SNARE (one at a time): it catches Mangle and
//   sends him back, but Springtrap and Molten Freddy go straight through it (only the vent door stops
//   them). The controlled shock works anywhere in the vent.
// - The left ducts (like Five Nights at Frickbear's 3): they start in the top middle (d3) and head for one
//   of the two office vents in the bottom corners (d11, d15). There's no door: the audio lure and the
//   (held) heater are your only help, and neither works on a crawler that has already reached an office
//   vent. Crawlers only show on the duct map now and then (their icon flashes).
// makeMap builds one: each room knows its row and column, its neighbors (the rooms beside, above and
// below it) and `dist`, how many moves it still is from the nearest end.
function makeMap(prefix, rows, cols, ends) {
  const map = {};
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) map[prefix + (r * cols + c + 1)] = { r, c };
  for (const id in map) {
    const { r, c } = map[id];
    map[id].next = Object.keys(map).filter(o => Math.abs(map[o].r - r) + Math.abs(map[o].c - c) === 1);
    map[id].dist = Math.min(...ends.map(e => Math.abs(map[e].r - r) + Math.abs(map[e].c - c)));
  }
  return map;
}
const VENTS = makeMap('v', 3, 5, ['v13']);           // v1 ... v15
const DUCTS = makeMap('d', 3, 5, ['d11', 'd15']);    // d1 ... d15
const MAPS = {
  vent: { rooms: VENTS, start: 'v1', starts: ['v1', 'v5'], ends: ['v13'], snares: ['v12', 'v8', 'v14'], name: 'VENT' },
  duct: { rooms: DUCTS, start: 'd3', starts: ['d3'], ends: ['d11', 'd15'], name: 'DUCT' },
};
// Is this room an end (an opening into your office)? And a random start room for a new trip.
const isEnd = (sys, room) => MAPS[sys].ends.includes(room);
const startRoom = sys => pick(MAPS[sys].starts);
// One step from `room` AWAY from `target` (a crawler that a lure pushes away instead of pulling).
function stepAway(sys, room, target) {
  const m = MAPS[sys].rooms;
  const options = m[room].next.filter(o => roomsApart(sys, o, target) > roomsApart(sys, room, target) && !isEnd(sys, o));
  return options.length ? pick(options) : room;
}
// One room closer to the end (or back toward the start, when `back` is true). When two rooms are
// equally good, it picks one at random.
function stepRoom(sys, room, back = false) {
  const m = MAPS[sys].rooms, d = m[room].dist;
  const options = m[room].next.filter(o => back ? m[o].dist > d : m[o].dist < d);
  return options.length ? pick(options) : room;
}
// How many moves apart two rooms are (the rooms are a plain grid, so it's rows + columns apart).
function roomsApart(sys, a, b) {
  const m = MAPS[sys].rooms;
  return Math.abs(m[a].r - m[b].r) + Math.abs(m[a].c - m[b].c);
}
// One step from `room` toward `target` (for the audio lure and the controlled shock pulling someone in).
function stepToward(sys, room, target) {
  const m = MAPS[sys].rooms;
  const options = m[room].next.filter(o => roomsApart(sys, o, target) < roomsApart(sys, room, target));
  return options.length ? pick(options) : room;
}

// ---------- the office systems ----------
// What 8-bit Baby can sit on (and what other characters can break for a while). While a system is
// off, everything in it stops working.
const SYSTEMS = {
  doors:  'Doors',
  light:  'Flashlight',
  sound:  'Sound system',     // the music box (the Puppet's and Jackie's) and the audio lure
  cams:   'Cameras',
  vents:  'Vent controls',    // the vent door and the controlled shocks
  heater: 'Heater',
  fan:    'Fan',
};

// ---------- the games, in release order ----------
// The custom night grid shows the characters in the order of the game they first appeared in (each
// chars-...js file adds its characters in this order).
const GAMES = ['FNAF 1', 'FNAF 2', 'FNAF 3', 'FNAF 4', 'Sister Location', 'Pizzeria Simulator',
  'Special Delivery', 'Security Breach', 'Secret of the Mimic'];
