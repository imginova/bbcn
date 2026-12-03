/* =====================================================================
   config.js: the game's TUNING numbers, all in one place.

   Want shifts to be longer, the goggles to last longer, or anomalees
   to get out faster? Change a number here. Times are in seconds.
   (Things that change from day to day, like how often anomalees show
   up, are in DAYS in data.js instead.)
   ===================================================================== */

// ---------- the shift ----------
const OPEN_HOUR = 9;          // the shift starts at 9 AM...
const CLOSE_HOUR = 18;        // ...and ends at 6 PM (18:00), when the restaurant closes
const HOUR_SECONDS = 25;      // real seconds per in-game hour, so a whole shift takes 9 x 25 = 225 s (3 min 45 s)

// ---------- walking (first person) ----------
const WALK_SPEED = 2.6;       // tiles per second forward and back
const STRAFE_SPEED = 2.0;     // tiles per second stepping sideways
const TURN_SPEED = 2.4;       // how fast you turn, in radians per second (a full turn is about 6.3)
const BODY_RADIUS = 0.25;     // how close you can get to a wall, in tiles

// ---------- the IR goggles ----------
// They show heat: people glow warm, animatronics are cold, and an anomalee glows white hot.
// You need them on to see a Phantom at all, and to report a Twisted or a Phantom one.
const IR_MAX = 100;           // a full battery
const IR_DRAIN = 6;           // % per second while they're on (about 17 s of use from full)
const IR_CHARGE = 15;         // % per second while they're off and you're in the office (on the charger)

// ---------- anomalees ----------
// Every anomalee goes through stages: SUBTLE (hard to spot), then OBVIOUS (glowing eyes, static on the
// camera, a low hum when you're in the room), then it REVEALS itself. How long each stage lasts is set
// per day in DAYS (stage1, stage2).
const STRIKES_MAX = 3;        // this many wrong reports and you're fired
const REPORT_COOLDOWN = 1.0;  // seconds between reports, so the buttons can't be mashed
const PHANTOM_STEP = 8;       // an OBVIOUS phantom drifts one room closer to you this often...
const PHANTOM_SPEED = 0.55;    // ...and once it's in your room, it floats toward you at this many tiles per second
const PHANTOM_REACH = 0.8;    // if it gets this close (in tiles), it gets you
const HUM_EVERY = 2.5;        // how often the low hum of an OBVIOUS anomalee plays while you're in its room

// ---------- the scare ----------
const SCARE_TIME = 1.6;       // how long a jumpscare shakes before the game over text shows
