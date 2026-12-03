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
// camera, a low hum when you're in the room), then its time runs out. How long each stage lasts is set
// per day in DAYS (stage1, stage2).
const STRIKES_MAX = 3;        // this many wrong reports and you're fired
const REPORT_COOLDOWN = 1.0;  // seconds between reports, so the buttons can't be mashed
const HUM_EVERY = 2.5;        // how often the low hum of an OBVIOUS anomalee plays while you're in its room

// ---------- hunting ----------
// When an OBVIOUS anomalee's time runs out, its TEMPERAMENT (`goes` in CAST, data.js) decides what it
// does: 'customers' ones reveal themselves to the customers (you're fired), 'you' ones come HUNTING you,
// and 'both' ones flip a coin. A Phantom always starts hunting as soon as it's OBVIOUS.
// A hunter walks toward you room by room; to stop it, report it to its face with the goggles on
// (any kind counts while it's hunting), or shut yourself in the office.
const HUNT_CHANCE = 0.5;      // for 'both' ones: the chance it hunts you instead of going for the customers
const HUNT_STEP = 7;          // a hunter moves one room closer to you this often (seconds)...
const HUNT_SPEED = 0.6;       // ...and once it's in your room, it walks at you at this many tiles per second
const PHANTOM_STEP = 8;       // a hunting Phantom is a little slower between rooms...
const PHANTOM_SPEED = 0.55;   // ...and in your room
const HUNT_REACH = 0.8;       // if a hunter gets this close (in tiles), it gets you

// ---------- your office ----------
// The office has a door (its doorway to the Dining Area), a flash on the desk, and a PA system you use
// from the cameras. They all run on OFFICE POWER, which starts every day at 100% and never refills.
// (The goggles have their own battery.)
const OFFICE_POWER = 100;
const DOOR_DRAIN = 2.5;       // % per second while the door is shut (40 s of door from full)
const DOOR_GIVE_UP = 4;       // a hunter bangs on the shut door this long, then gives up and goes back
const FLASH_COST = 10;        // % per flash
const FLASH_STUN = 4;         // seconds a flash freezes anomalees in your office or banging on the door
const PA_COST = 8;            // % per announcement
const PA_TIME = 8;            // how long an announcement pulls hunters to its room (seconds)
// Sometimes an anomalee is just THERE, in your office, when you put the monitor down. It stands still
// for OFFICE_WINDOW seconds (a flash pauses that), then lunges at you at OFFICE_LUNGE tiles per second.
const OFFICE_WINDOW = 5;
const OFFICE_LUNGE = 2.5;

// ---------- the scare ----------
const SCARE_TIME = 1.6;       // how long a jumpscare shakes before the game over text shows
