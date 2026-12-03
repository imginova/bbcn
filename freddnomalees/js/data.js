/* =====================================================================
   data.js: WHAT is in the game: the rooms, the cast, the kinds of
   anomalee, and the seven days of the work week.

   The rules (what happens when) are in game.js; this file is only the
   lists those rules read.
   ===================================================================== */

// ---------- the rooms ----------
// The restaurant is a grid of rooms, 3 across and 4 down. Each day opens a few more (`day`): a room that
// isn't open yet is walled off. Rooms side by side that are BOTH open get a doorway between them.
//     row 0:  Backstage    Show Stage    Prize Corner
//     row 1:  Pirate Cove  Dining Area   Arcade
//     row 2:  Parts Room   Office        Safe Room
//     row 3:  Kitchen      Party Room    Basement
// `cam` is its camera number (the office has none). `spots` are the places someone can stand in it:
//   cam:  [row, column] on the 60 x 16 camera picture, where their FEET go and the middle of their body
//   walk: [dx, dy] in tiles from the middle of the room (dy is negative toward the top/north wall)
// `crowd` lists where customers can be: a camera [row, column] for their head, and a walk [dx, dy].
// Only Monday's three rooms are built so far; the others have a name and a day, ready for later.
const ROOMS = {
  stage: {
    name: 'Show Stage', short: 'STAGE', pos: [0, 1], day: 1, cam: 1,
    spots: [
      { cam: [11, 14], walk: [-1.3, -1.7] },   // 0: Bonnie's place
      { cam: [11, 29], walk: [0, -1.9] },      // 1: Freddy's place, in the middle
      { cam: [11, 44], walk: [1.3, -1.7] },    // 2: Chica's place
      { cam: [14, 1], walk: [-2.1, 1.3] },     // 3: in the crowd, peeking in at the left edge of the picture
      { cam: [14, 58], walk: [2.1, 1.3] },     // 4: in the crowd, peeking in at the right edge
    ],
    crowd: [
      { cam: [13, 10], walk: [-1.5, 1.2] }, { cam: [13, 19], walk: [-0.6, 1.8] }, { cam: [13, 27], walk: [0.2, 1.3] },
      { cam: [13, 34], walk: [0.9, 1.9] }, { cam: [13, 42], walk: [1.4, 1.0] }, { cam: [13, 50], walk: [-1.0, 0.6] },
    ],
    hunt: [14, 22],   // where a hunter passing through shows on this camera: [feet row, middle column]
  },
  dining: {
    name: 'Dining Area', short: 'DINING', pos: [1, 1], day: 1, cam: 2,
    spots: [
      { cam: [11, 8], walk: [-1.8, -1.6] },
      { cam: [11, 29], walk: [0, -1.9] },
      { cam: [11, 51], walk: [1.8, -1.6] },
    ],
    crowd: [
      { cam: [11, 6], walk: [-1.9, 0.6] }, { cam: [11, 23], walk: [-0.5, 0.9] }, { cam: [11, 36], walk: [0.6, 0.9] },
      { cam: [11, 53], walk: [1.9, 0.6] }, { cam: [11, 15], walk: [-1.3, 1.9] }, { cam: [11, 44], walk: [1.2, 1.9] },
    ],
    hunt: [14, 40],
  },
  office: { name: 'Office', short: 'OFFICE', pos: [2, 1], day: 1, cam: 0, spots: [], crowd: [] },
  // Opening later in the week (not built yet):
  cove:     { name: 'Pirate Cove', short: 'COVE', pos: [1, 0], day: 2, cam: 3, spots: [], crowd: [] },
  prize:    { name: 'Prize Corner', short: 'PRIZE', pos: [0, 2], day: 3, cam: 4, spots: [], crowd: [] },
  arcade:   { name: 'Arcade', short: 'ARCADE', pos: [1, 2], day: 3, cam: 5, spots: [], crowd: [] },
  backstage: { name: 'Backstage', short: 'BACK', pos: [0, 0], day: 4, cam: 6, spots: [], crowd: [] },
  parts:    { name: 'Parts Room', short: 'PARTS', pos: [2, 0], day: 4, cam: 7, spots: [], crowd: [] },
  safe:     { name: 'Safe Room', short: 'SAFE', pos: [2, 2], day: 5, cam: 8, spots: [], crowd: [] },
  kitchen:  { name: 'Kitchen', short: 'KITCHEN', pos: [3, 0], day: 6, cam: 9, spots: [], crowd: [] },
  party:    { name: 'Party Room', short: 'PARTY', pos: [3, 1], day: 6, cam: 10, spots: [], crowd: [] },
  basement: { name: 'Basement', short: 'BASEMENT', pos: [3, 2], day: 7, cam: 11, spots: [], crowd: [] },
};
const ROOM_IDS = Object.keys(ROOMS);
const START_ROOM = 'office';   // where every shift starts (at your desk)

// ---------- the cast ----------
// Only THIS location's animatronics (the owner's choice), a few more each day. `home` is where they
// belong: [room, spot number]. An anomalee is always a twisted version of one of them.
// The ones without `built` are planned for later days and don't have drawings yet.
// `goes` is their TEMPERAMENT (the owner's idea): who they go after once their time runs out.
//   'you'        they always come hunting you
//   'customers'  they always show themselves to the customers (you're fired); they never hunt you
//   'both'       either one (a coin flip, HUNT_CHANCE in config.js). Most of the cast is 'both'.
const CAST = {
  fre: { name: 'Freddy', home: ['stage', 1], goes: 'both', built: true },
  bon: { name: 'Bonnie', home: ['stage', 0], goes: 'you', built: true },
  chi: { name: 'Chica', home: ['stage', 2], goes: 'both', built: true },
  fox: { name: 'Foxy', home: ['cove', 0], goes: 'you', day: 2 },
  bb:  { name: 'Balloon Boy', home: ['arcade', 0], goes: 'customers', day: 3 },
  pup: { name: 'the Puppet', home: ['prize', 0], goes: 'both', day: 3 },
  end: { name: 'the Endoskeleton', home: ['parts', 0], goes: 'you', day: 4 },
  head: { name: 'the spare Bonnie head', home: ['backstage', 0], goes: 'customers', day: 4 },
  gfr: { name: 'Golden Freddy', home: ['safe', 0], goes: 'you', day: 5 },
  sbn: { name: 'Spring Bonnie', home: ['party', 0], goes: 'both', day: 6 },
  fbr: { name: 'Fredbear', home: ['basement', 0], goes: 'both', day: 7 },
};
// How each temperament is described on the shift notes.
const GOES_TEXT = { you: 'comes after YOU', customers: 'goes after the CUSTOMERS', both: 'goes after anyone' };

// ---------- the kinds of anomalee ----------
// What you pick when you report. `ir: true` means you must have the IR goggles ON to report it
// (you can't file what you can't properly see). Their order here is the order of the report buttons,
// and the number keys 1 to 5 pick them.
const KINDS = {
  missing: { name: 'Missing', desc: 'Someone is gone from their spot.' },
  moved:   { name: 'Moved', desc: 'Someone is standing where they shouldn\'t be.' },
  extra:   { name: 'Extra', desc: 'There\'s one too many of someone.' },
  twisted: { name: 'Twisted', desc: 'Someone looks WRONG. Goggles on to report.', ir: true },
  phantom: { name: 'Phantom', desc: 'Something only the goggles can see. Goggles on to report.', ir: true },
};
const KIND_IDS = Object.keys(KINDS);
// What an anomalee is called on the game over screen, like "Twisted Bonnie".
const ANOMALEE_TITLE = { missing: 'The missing', moved: 'A wandering', extra: 'A second', twisted: 'Twisted', phantom: 'Phantom' };

// ---------- the work week ----------
// One entry per day. `rooms` are the rooms open that day and `cast` the animatronics there (both grow
// each day). The rest is how hard the day is:
//   firstAt      seconds into the shift before the first anomalee
//   gap          [shortest, longest] seconds between new anomalees
//   stage1/2     how long an anomalee stays SUBTLE, then OBVIOUS, before it reveals itself
//   maxAt        the most anomalees that can be out at once
//   kinds        how likely each kind is (bigger = more often)
//   phantomHour  phantoms only turn up from this hour on (12 = noon)
//   crowd        how many customers are in each room
//   visitAt      [first, shortest gap, longest gap] in seconds for an anomalee turning up IN your office
//                (it happens the next time you put the monitor down after that)
// Only `built` days can be played. Days 2 to 7 are the plan from the owner and are coming later.
const DAYS = [
  {
    name: 'Monday', built: true, rooms: ['stage', 'dining', 'office'], cast: ['fre', 'bon', 'chi'],
    firstAt: 12, gap: [20, 30], stage1: 45, stage2: 30, maxAt: 2,
    kinds: { missing: 2, moved: 2, extra: 2, twisted: 2, phantom: 1 }, phantomHour: 12, crowd: 4,
    visitAt: [60, 50, 80],
    memo: 'Welcome to the day shift! The band is Freddy, Bonnie and Chica. Keep an eye on the Show Stage and the Dining Area.',
  },
  { name: 'Tuesday', opens: 'Pirate Cove', newCast: 'Foxy' },
  { name: 'Wednesday', opens: 'the Arcade and the Prize Corner', newCast: 'Balloon Boy and the Puppet' },
  { name: 'Thursday', opens: 'Backstage and the Parts Room', newCast: 'the Endoskeleton and the spare Bonnie head' },
  { name: 'Friday', opens: 'the Safe Room', newCast: 'Golden Freddy' },
  { name: 'Saturday', opens: 'the Kitchen and the Party Room', newCast: 'Spring Bonnie' },
  { name: 'Sunday', opens: 'the Basement', newCast: 'Fredbear' },
];

// Customers come in a few colors (the .cust-1 to .cust-4 classes in style.css), so a crowd looks mixed.
const CUSTOMER_COLORS = 4;
