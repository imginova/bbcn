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
// You need them on to see an Invisible one at all, and to report one that's coming at you.
const IR_MAX = 100;           // a full battery
const IR_DRAIN = 6;           // % per second while they're on (about 17 s of use from full)
const IR_CHARGE = 15;         // % per second while they sit on the charger in the office (you can't wear them then)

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
// It walks toward you room by room; to stop it, report it to its face with the goggles on (any choice
// counts while it's coming at you), or shut yourself in the office.
const HUNT_CHANCE = 0.5;      // for 'both' ones: the chance it hunts you instead of going for the customers
// How fast each one moves, how long it bangs on the door and so on is different for every character:
// `hunt` in CAST (data.js). These are only the shared rules.
const PHANTOM_SLOW = 1.15;    // an Invisible one is a bit slower than that character normally is (its steps take this many times longer)
const HUNT_REACH = 0.8;       // if a hunter gets this close (in tiles), it gets you

// ---------- your office ----------
// You SIT in the office (like the real games) and turn between three walls: the front (desk, cameras,
// door, flash), the left (the goggle charger) and the right (the fuse box).
// The door, the flash, the cameras and the camera speaker run on POWER, which starts every day at 100%.
// (The goggles have their own battery.) At 0% the power trips: the door opens and everything goes dark
// until you reset it at the fuse box.
const POWER_MAX = 100;
const DOOR_DRAIN = 2.5;       // % per second while the door is shut (40 s of door from full)
const MONITOR_DRAIN = 0.3;    // % per second while the camera monitor is up
const FLASH_COST = 10;        // % per flash
const FLASH_STUN = 4;         // seconds a flash freezes anomalees in your office or banging on the door
const SPEAKER_COST = 8;       // % per time you play the speaker in a camera's room
const SPEAKER_TIME = 8;       // how long the speaker pulls hunters to its room (seconds)
// Room controls, on the camera monitor: they work on the room the camera shows.
const LIGHTS_COST = 6;        // % to switch a room's lights off...
const LIGHTS_TIME = 10;       // ...for this many seconds. One coming for you takes twice as long to get through a dark
                              // room, but the camera can't see anything in it either (so you can't report from it)
const LOCK_COST = 10;         // % to lock a room's doors...
const LOCK_TIME = 6;          // ...for this many seconds: nobody can go in or out of it
const RESET_TIME = 5;        // hold "Reset power" at the fuse box this long...
const RESET_POWER = 25;       // ...to get this much power back (only once it has tripped)
const CAM_BREAK_CHANCE = 0.35;   // when an anomalee turns OBVIOUS, the chance it knocks out its room's camera
const REBOOT_TIME = 3;        // hold "Reboot cameras" at the fuse box this long to fix every broken camera
// Sometimes an anomalee is just THERE, in your office, on a wall you're not looking at (you find it when
// you turn). It stands still for a few seconds (`window` in its CAST `hunt`; a flash pauses that), then
// lunges at you at OFFICE_LUNGE tiles per second.
const OFFICE_LUNGE = 2.5;

// ---------- the scare ----------
const SCARE_TIME = 1.6;       // how long a jumpscare shakes before the game over text shows
