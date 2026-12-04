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
// Monday's three rooms and Tuesday's Pirate Cove are built so far; the others have a name and a day, ready for later.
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
  // Pirate Cove (Tuesday on): Foxy's little stage behind purple curtains, the "out of order" sign out front.
  cove: {
    name: 'Pirate Cove', short: 'COVE', pos: [1, 0], day: 2, cam: 3,
    spots: [
      { cam: [11, 29], walk: [0, -1.9] },      // 0: Foxy's place, between the curtains
      { cam: [11, 8], walk: [-1.8, -1.6] },    // 1: by the left curtain
      { cam: [11, 51], walk: [1.8, -1.6] },    // 2: by the right curtain
    ],
    crowd: [
      { cam: [13, 9], walk: [-1.6, 1.2] }, { cam: [13, 18], walk: [-0.7, 1.8] }, { cam: [13, 40], walk: [0.8, 1.7] },
      { cam: [13, 49], walk: [1.6, 1.1] }, { cam: [13, 26], walk: [-0.2, 0.9] },
    ],
    hunt: [14, 30],
  },
  // Opening later in the week (not built yet):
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
// The ones without `built` are planned for later days and don't have drawings or a `hunt` yet.
// `goes` is their TEMPERAMENT (the owner's idea): who they go after once their time runs out.
//   'you'        they always come hunting you
//   'customers'  they always show themselves to the customers (you're fired); they never hunt you
//   'both'       either one (a coin flip, HUNT_CHANCE in config.js). Most of the cast is 'both'.
//
// `hunt` is HOW each one comes after you (on request: "have the hunters each work slightly differently"):
//   step       seconds between moving one room closer (firstStep: the first move, if it's different)
//   speed      tiles per second once it's in the room with you
//   giveUp     seconds it bangs on the shut office door before it gives up and goes back
//   window     seconds one that turns up in your office waits before it lunges
//   loud       how loud its footsteps are (1 = normal)
//   start      the sound it makes when it sets off (sfx[start] in sound.js)
//   shy        it only moves while nobody is watching it: not on the camera, not face to face
//   deaf       the speaker doesn't fool it
//   lured      the speaker pulls it even out of the room you're in
//   eats       [room, seconds]: it stops in that room to eat on the way
//   bangCost   % of power each bang on the door knocks out
// `trait` says the same thing in a sentence, for the shift notes.
const CAST = {
  fre: { name: 'Freddy', home: ['stage', 1], goes: 'both', built: true,
    hunt: { step: 8, speed: 0.5, giveUp: 4, window: 6, loud: 1, start: 'laugh', shy: true },
    trait: 'Slow, and only moves while nobody is watching him (on camera or face to face).' },
  bon: { name: 'Bonnie', home: ['stage', 0], goes: 'you', built: true,
    hunt: { step: 3.5, speed: 0.85, giveUp: 2, window: 4, loud: 0.35, start: 'twang', deaf: true },
    trait: 'Fast and quiet. Gives up at the door quickly. The speaker doesn\'t fool him.' },
  chi: { name: 'Chica', home: ['stage', 2], goes: 'both', built: true,
    hunt: { step: 9, speed: 0.45, giveUp: 8, window: 8, loud: 1.5, start: 'clatter', lured: true, eats: ['dining', 6] },
    trait: 'Slow and loud. Stops to eat in the Dining Area. Can\'t resist the speaker, but bangs on the door for ages.' },
  fox: { name: 'Foxy', home: ['cove', 0], goes: 'you', built: true,
    hunt: { firstStep: 4, step: 2, speed: 1.4, giveUp: 3, window: 3.5, loud: 1.2, start: 'run', bangCost: 5 },
    trait: 'Waits behind his curtain, then SPRINTS. Every bang on the door knocks out some power.' },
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
// What you pick when you report. The ids on the left are only used inside the code; the `name` is what
// the player sees (plain words, on request: "don't make up weird names for things").
// `ir: true` means you must be there in person with the IR goggles ON to report it: you can't see it
// otherwise, not even on a camera. `cam: true` is the opposite: it looks normal in person (even in the
// goggles) and only glitches on its camera, so it can only be reported from the monitor.
// Their order here is the order of the report buttons, and the number keys 1 to 6 pick them.
const KINDS = {
  missing: { name: 'Gone', desc: 'Someone isn\'t in their spot.' },
  moved:   { name: 'Wrong place', desc: 'Someone is standing where they shouldn\'t be.' },
  extra:   { name: 'Two of them', desc: 'There\'s a second copy of someone.' },
  twisted: { name: 'Looks wrong', desc: 'Someone has red eyes, teeth, holes...' },
  phantom: { name: 'Invisible', desc: 'Only the goggles can see it. Go there, goggles on.', ir: true },
  camonly: { name: 'Only on camera', desc: 'Looks fine in person, glitches on its camera.', cam: true },
};
const KIND_IDS = Object.keys(KINDS);

// ---------- the work week ----------
// One entry per day. `rooms` are the rooms open that day and `cast` the animatronics there (both grow
// each day). The rest is how hard the day is:
//   firstAt      seconds into the shift before the first anomalee
//   gap          [shortest, longest] seconds between new anomalees
//   stage1/2     how long an anomalee stays SUBTLE, then OBVIOUS, before it reveals itself
//   maxAt        the most anomalees that can be out at once
//   kinds        how likely each kind is (bigger = more often)
//   from         { kind: hour }: that kind only turns up from this hour on (12 = noon, 13 = 1 PM)
//   crowd        how many customers are in each room
//   visitAt      [first, shortest gap, longest gap] in seconds for an anomalee turning up IN your office
//                (it happens the next time you put the monitor down after that)
// Only `built` days can be played. Days 3 to 7 are the plan from the owner and are coming later.
const DAYS = [
  {
    name: 'Monday', built: true, rooms: ['stage', 'dining', 'office'], cast: ['fre', 'bon', 'chi'],
    firstAt: 12, gap: [20, 30], stage1: 45, stage2: 30, maxAt: 2,
    kinds: { missing: 2, moved: 2, extra: 2, twisted: 2, phantom: 1, camonly: 1 }, from: { phantom: 12, camonly: 13 }, crowd: 4,
    visitAt: [60, 50, 80],
    memo: 'Welcome to the day shift! The band is Freddy, Bonnie and Chica. Keep an eye on the Show Stage and the Dining Area.',
  },
  {
    name: 'Tuesday', built: true, rooms: ['stage', 'dining', 'cove', 'office'], cast: ['fre', 'bon', 'chi', 'fox'],
    firstAt: 10, gap: [17, 27], stage1: 40, stage2: 28, maxAt: 3,
    kinds: { missing: 2, moved: 2, extra: 2, twisted: 2, phantom: 1, camonly: 2 }, from: { phantom: 11, camonly: 10 }, crowd: 4,
    visitAt: [50, 45, 70],
    opens: 'Pirate Cove', newCast: 'Foxy',
    memo: 'Pirate Cove is open again! Foxy is back behind his curtain. The sign says OUT OF ORDER, so the kids love it.',
  },
  { name: 'Wednesday', opens: 'the Arcade and the Prize Corner', newCast: 'Balloon Boy and the Puppet' },
  { name: 'Thursday', opens: 'Backstage and the Parts Room', newCast: 'the Endoskeleton and the spare Bonnie head' },
  { name: 'Friday', opens: 'the Safe Room', newCast: 'Golden Freddy' },
  { name: 'Saturday', opens: 'the Kitchen and the Party Room', newCast: 'Spring Bonnie' },
  { name: 'Sunday', opens: 'the Basement', newCast: 'Fredbear' },
];

// Customers come in a few colors (the .cust-1 to .cust-4 classes in style.css), so a crowd looks mixed.
const CUSTOMER_COLORS = 4;
