/* =====================================================================
   data.js: WHAT is in the game: the rooms, the cast, the kinds of
   anomaly, how each anomalee behaves, and the five days.

   The rules (what happens when) are in game.js; this file is only the
   lists those rules read.
   ===================================================================== */

// ---------- the rooms ----------
// You never leave the office: you watch these rooms on the cameras. `cam` is the camera number.
// `guests` rooms have customers in them (the ones an anomalee can hurt, and the PA can clear).
// `spots` are the places someone can stand in the room, as [feet row, middle column] on the
// 60 x 16 camera picture. On the stage they're the band's own places (0 Bonnie, 1 Freddy, 2 Chica).
// `crowd` lists where customers can be: [head row, column].
const ROOMS = {
  stage: {
    name: 'Show Stage', short: 'STAGE', cam: 1, guests: true,
    spots: [[11, 14], [11, 29], [11, 44]],
    crowd: [[13, 10], [13, 19], [13, 27], [13, 34], [13, 42], [13, 50]],
  },
  dining: {
    name: 'Dining Area', short: 'DINING', cam: 2, guests: true,
    spots: [[11, 8], [11, 29], [11, 51]],
    crowd: [[11, 6], [11, 23], [11, 36], [11, 53], [11, 15], [11, 44]],
  },
  party: {
    name: 'Party Room', short: 'PARTY', cam: 3, guests: true,
    spots: [[12, 10], [12, 30], [12, 50]],
    crowd: [[13, 4], [13, 19], [13, 24], [13, 36], [13, 41], [13, 56]],
  },
  backstage: {
    name: 'Backstage', short: 'BACK', cam: 4, guests: false,
    spots: [[13, 12], [13, 30], [13, 48]], crowd: [],
  },
  west: {
    name: 'West Hall', short: 'W HALL', cam: 5, guests: false,
    spots: [[13, 21], [13, 39]], crowd: [],
  },
  east: {
    name: 'East Hall', short: 'E HALL', cam: 6, guests: false,
    spots: [[13, 21], [13, 39]], crowd: [],
  },
};
const ROOM_IDS = Object.keys(ROOMS);
// Where an animatronic can turn up when it's somewhere it shouldn't be (Move, Clone, Phantom, the
// pieces of a Dissect): anywhere but the stage, which is the band's own place.
const ELSEWHERE = ['dining', 'party', 'backstage', 'west', 'east'];

// ---------- the cast ----------
// The owner's cast. `home` is where they belong: [room, spot number]. `kinds` are the normal anomalies
// each one can have (the owner's list), and `signature` is the one that's theirs alone.
const CAST = {
  fre: { name: 'Freddy', home: ['stage', 1], kinds: ['clone', 'phantom', 'moved'], signature: 'phantom' },
  bon: { name: 'Bonnie', home: ['stage', 0], kinds: ['missing', 'dissect', 'moved'], signature: 'dissect' },
  chi: { name: 'Chica', home: ['stage', 2], kinds: ['clone', 'missing', 'consume'], signature: 'consume' },
};
const CAST_IDS = Object.keys(CAST);

// ---------- the normal anomalies ----------
// What you pick on the report panel's ANOMALY tab. The names are the owner's words.
// `ir: true` means it only shows on the camera's infrared setting, so that has to be on to report it.
// Their order here is the order of the buttons, and the number keys 1 to 6 pick them.
const KINDS = {
  missing: { name: 'Disappear', desc: 'Someone isn\'t in their spot.' },
  moved:   { name: 'Move', desc: 'Someone is somewhere they shouldn\'t be.' },
  clone:   { name: 'Clone', desc: 'There\'s a second copy of someone.' },
  phantom: { name: 'Phantom', desc: 'Only shows on the infrared camera.', ir: true },
  dissect: { name: 'Dissect', desc: 'In 3 pieces around the building. Find all 3 first!' },
  consume: { name: 'Consume', desc: 'Eating the pizza off the kids\' plates.' },
};
const KIND_IDS = Object.keys(KINDS);

// ---------- the anomalees (major anomalies) ----------
// Each animatronic's anomalee is a twisted copy of it that lives on its own: it comes out Backstage
// and moves around by itself, while the normal one stays on the stage (both exist at once).
// One that only comes after YOU isn't hurting business, so you deal with it yourself and never report
// it. One that goes after the CUSTOMERS is reported on the report panel's MAJOR tab, by picking who.
//   goes        'guests', 'you' or 'both' (a coin flip each time it comes out)
//   guestRooms  the rooms it roams when it's after the customers
//   arrive      seconds from Backstage to its first guest room
//   hurt        seconds in the guest rooms before it hurts someone (you're fired)...
//   warn        ...and from this many seconds it's OBVIOUS (red eyes, a hum, static)
//   wander      [shortest, longest] seconds it stays in one guest room before moving to the next
//   routes      the doors it can come to you through, 'L' (left) or 'R' (right), each with the rooms it
//               walks through on the way. With two, it picks one at random each time it comes out
//   step        seconds between rooms on that way
//   window      seconds you have to shut the door once it's in the doorway
//   phase       Bonnie: seconds per stage of phasing through the shut door (behind it, half through, through)
//   shockWindow Bonnie: seconds you have to shock the doorway once he's through
//   start       the sound it makes when it comes out (sfx[start] in sound.js)
//   afterReport 'pa': reporting it isn't enough, you then have to clear its room with the PA
//   weaken      it's too strong to report until you've looked at it on the infrared camera
//   unseen      on its way to you it can't be seen at all (not on the cameras, not in the doorway) except
//               with the goggles on; you hear it rattle instead
// `howTo` is the same thing in sentences, for the shift notes.
const MAJOR = {
  fre: {
    goes: 'both', start: 'laugh', afterReport: 'pa', guestRooms: ['dining', 'party'], arrive: 5, hurt: 40, warn: 22, wander: [12, 18],
    routes: { R: ['backstage', 'party', 'east'] }, step: 5, window: 5, unseen: true,
    howTo: [
      'After the customers: report him on the MAJOR tab, then use the PA to clear the area he\'s in.',
      'After you: you can only see him with the goggles on. Listen for a rattle on the right, and shut the right door.',
    ],
  },
  bon: {
    // Either door (on request: "have bonnie be able to go to either door"): the West Hall to the left one,
    // the East Hall to the right one.
    goes: 'you', start: 'twang', routes: { L: ['backstage', 'west'], R: ['backstage', 'east'] }, step: 6, window: 4.5, phase: 2.5, shockWindow: 3,
    howTo: [
      'Only after you, so never report him. He can come to either door: when he\'s in a doorway, shut that door.',
      'He cuts the cameras and phases through the shut door. Goggles on, watch him come through, then shock that doorway.',
    ],
  },
  chi: {
    goes: 'guests', start: 'clatter', weaken: true, guestRooms: ['dining', 'party'], arrive: 5, hurt: 45, warn: 25, wander: [10, 16],
    howTo: [
      'Only after the customers, and too strong to just report.',
      'Look at her with the camera\'s infrared setting to weaken her, then report her on the MAJOR tab.',
    ],
  },
};
const GOES_TEXT = { you: 'comes after YOU', guests: 'goes after the CUSTOMERS', both: 'goes after the customers OR you' };

// ---------- the five days ----------
// (There were six: Saturday was taken out on request, 2026-12-04, because the owner has a plan for it.)
// One entry per day. `cast` are the animatronics that day. The rest is how hard the day is:
//   firstAt      seconds into the shift before the first normal anomaly
//   gap          [shortest, longest] seconds between new normal anomalies
//   stage1/2     how long a normal anomaly stays SUBTLE, then OBVIOUS, before a customer notices it (a strike)
//   maxAt        the most normal anomalies out at once
//   majors       whose anomalees can come out that day
//   majorFirst   seconds into the shift before the first anomalee comes out
//   majorGap     [shortest, longest] seconds between anomalees coming out
//   majorMax     the most anomalees out at once
//   crowd        how many customers are in each guest room
//   ai           each animatronic's AI level (0 to 20), higher every day: see "AI levels" in config.js.
//                The days' gaps, report times and walking times above are what AI 1 plays like
// Only `built` days can be played. The owner is making the cast for the other days; the AI levels for
// Freddy, Bonnie and Chica are already set for them.
const DAYS = [
  {
    name: 'Monday', built: true, cast: ['fre', 'bon', 'chi'],
    // Made easier on request ("just make day one easier"): it was firstAt 10, gap [16, 26], stage1 35,
    // stage2 25, maxAt 2, majorFirst 35, majorGap [22, 34].
    firstAt: 20, gap: [24, 34], stage1: 45, stage2: 35, maxAt: 1,
    majors: ['fre', 'bon', 'chi'], majorFirst: 60, majorGap: [40, 55], majorMax: 1,
    crowd: 4, ai: { fre: 3, bon: 3, chi: 3 },
    memo: 'Welcome to the day shift. Stay at your desk, watch the cameras, report anything wrong, and deal with whatever comes for you.',
  },
  { name: 'Tuesday', ai: { fre: 5, bon: 5, chi: 4 } },
  { name: 'Wednesday', ai: { fre: 7, bon: 7, chi: 6 } },
  { name: 'Thursday', ai: { fre: 10, bon: 10, chi: 9 } },
  { name: 'Friday', ai: { fre: 13, bon: 14, chi: 13 } },
];

// Customers come in a few colors (the .cust-1 to .cust-4 classes in style.css), so a crowd looks mixed.
const CUSTOMER_COLORS = 4;
