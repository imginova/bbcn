/* =====================================================================
   config.js: the numbers you can tweak to change how the game FEELS.

   Nothing here does anything by itself; other files read these values.
   Want longer nights, more power or a lazier Dreadbear? Change a
   number here, save, and reload the page.

   Names in ALL_CAPS are a common way of saying "this is a setting that
   never changes while the game runs". Settings that depend on a
   character's level are small functions: byLevel(level, at1, at20)
   (in helpers.js) slides from the level-1 value to the level-20 value.

   Almost every number here is a first guess by Claude. The ones the
   owner gave are marked "(owner)".
   ===================================================================== */

// ---------- the clock ----------
const HOUR_SECONDS = 30;   // real seconds per in-game hour (a whole night lasts 3 minutes)
const NIGHT_HOURS = 6;     // 12 AM to 6 AM

// ---------- power ----------
// Everything you run uses power: the monitor, each closed door, the fan and the flashlight. Each one
// drains UNIT_DRAIN % per second. Closing a door on the Scrap Plushbabies costs SCRAP_COST % on top,
// however many there are (owner: 3%).
const UNIT_DRAIN = 0.2;
const SCRAP_COST = 3;
const POWER_OUT_WAIT = [5, 13];   // seconds of darkness after a power-out before Grimm Foxy gets you

// ---------- heat ----------
// The office warms up all night by itself and the fan cools it (owner: "rises, fan cools"). Jack-O
// Bonnie at an open door heats it faster (owner). At HEAT_MAX you pass out.
const HEAT_START = 65;     // degrees at 12 AM
const HEAT_MIN = 60;       // the fan can't cool it below this
const HEAT_MAX = 120;      // pass out here
const HEAT_RISE = 0.4;     // degrees per second it heats up by itself (120 by about 4:30 AM with no fan)
const FAN_COOL = 1.4;      // degrees per second the fan takes off while it's on
const HEAT_HOT = 100;      // from here the HUD turns red and the thermostat beeps
const JACKO_HEAT = 1.5;    // extra degrees per second while Jack-O Bonnie stands in an open doorway

// ---------- noise ----------
// Everything you run makes noise: the monitor, each closed door, the fan, the flashlight and winding the
// Jack in the Box, one "unit" each. NOISE_FULL units fill the noise meter. Catrina Toy Chica follows
// noise, Dreadbear walks faster with it, and 8-bit Grimm Foxy comes more often (owner).
const NOISE_FULL = 4;

// ---------- looking around the office ----------
// Like Frickbears (on request), the office is wider than the screen: hold the mouse in the outer
// PAN_EDGE of the view (a fifth of it on each side) to look that way, at PAN_SPEED columns a second (all
// the way from the left wall to the right wall takes about 0.9 seconds since the office got more compact;
// it was 140 when the office was wider).
const PAN_SPEED = 110;
const PAN_EDGE = 0.2;

// ---------- difficulty levels ----------
const MIN_LEVEL = 0;       // level 0 switches a character off for the night
const MAX_LEVEL = 20;

// Keeps any number inside 0..20 and makes it a whole number.
// Used whenever we load or change a level, so a bad value can never sneak in.
const clampLevel = n => Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(Number(n) || MIN_LEVEL)));

// A character at level L gets a chance to act every so often, and each chance works L times in 20.
const moveChance = level => level / 20;

// Seconds you get to react once something is at your door: 4.0 s at level 1 down to 2.9 s at level 20.
const reactWindow = level => byLevel(level, 4.0, 2.9);

// ---------- the maze entrance (Devil Freddy's schedule) ----------
// Everyone who doesn't start in the maze comes in through the entrance with a whistle (owner), at a time
// shown on Devil Freddy's schedule: seconds after 12 AM, earlier at higher levels.
const entryTime = level => rand(byLevel(level, 35, 3), byLevel(level, 70, 12));

// ---------- the Jack in the Box (behind you) ----------
// Turn around and hold Wind to keep it wound (owner). % per second it unwinds: 0.6 at level 1 to 2.8 at
// level 20. Empty, it pops out and gets you POP_DELAY seconds later.
const boxDrain = level => byLevel(level, 0.6, 2.8);
const WIND_RATE = 35;      // % per second while you hold Wind
const BOX_LOW = 30;        // below this, a warning jingle plays
const POP_DELAY = 3;

// ---------- Grimm Foxy (the long way to the right door) ----------
// Every GRF_INTERVAL seconds a chance to move one spot along his path. While you're NOT watching him on
// a camera his timer runs GRF_UNSEEN times as fast (owner: "faster when not looked at"). At the right
// door he runs in: shut it within reactWindow + GRF_EXTRA.
const GRF_INTERVAL = 6;
const GRF_UNSEEN = 2;
const GRF_EXTRA = 0.5;

// ---------- the Plush Babies (anywhere) ----------
// Pop up at a door, a window, behind you, on the desk or under it (owner): face that spot and shine the
// light on them for PLB_SHINE seconds within plbTime.
const plbWait = level => rand(byLevel(level, 30, 7), byLevel(level, 50, 13));
const plbTime = level => byLevel(level, 9, 6);
const PLB_SHINE = 0.4;

// ---------- Jack-O Bonnie (either door) ----------
// Walks to a door and heats the office while it's open; close that door and he leaves (owner).
const JOB_INTERVAL = 6;

// ---------- Vampire Helpy (the posters) ----------
// Turns up on one of the posters: click him within vhpTime (owner: "click him").
const vhpWait = level => rand(byLevel(level, 35, 9), byLevel(level, 55, 15));
const vhpTime = level => byLevel(level, 10, 5);

// ---------- Pumpkin Bonnie (a pumpkin on the edge of the maze) ----------
// His pumpkin sits on one of the edge cameras, which changes every PUMPKIN_MOVE seconds (owner). It
// "grows" pkbGrow % per second; shining the light on it on the camera pulls it back PKB_SHINE % per
// second (owner: "shining the pumpkin is the only way"). At 100% he bursts out (POP_DELAY seconds).
const pkbGrow = level => byLevel(level, 0.8, 3.4);
const PKB_SHINE = 30;
const PUMPKIN_MOVE = 30;
const PKB_WARN = 70;       // from here a bone guitar twangs every few seconds

// ---------- Dreadbear (either door) ----------
// Walks to a door; the louder your office, the faster (owner). His move timer runs (1 + 2 x noise)
// times as fast, where noise goes from 0 (silent) to 1 (a full meter). Shut that door within
// reactWindow + 1 seconds.
const DRB_INTERVAL = 8;

// ---------- Scrap Plushbabies (piling up at the doors) ----------
// One arrives at an open door every spbEvery seconds. SPB_MAX at one door gets you; closing that door
// clears the pile but costs SCRAP_COST power (owner).
const spbEvery = level => byLevel(level, 14, 4);
const SPB_MAX = 6;

// ---------- Drawkill Freddy (either side) ----------
// Charges up on one side for dkfCharge seconds (you hear it), then charges in: that door must be shut
// (owner).
const dkfWait = level => rand(byLevel(level, 35, 9), byLevel(level, 55, 15));
const dkfCharge = level => byLevel(level, 6, 3);

// ---------- Catrina Toy Chica (the maze) ----------
// Wanders the maze, heading toward you more often the noisier you are (owner). Outside a door she
// listens for CTC_LISTEN seconds: CTC_LOUD or more noise units for CTC_HEAR seconds in a row and she
// comes in (doors don't stop her, owner).
const CTC_INTERVAL = 5;
const CTC_LISTEN = 6;
const CTC_LOUD = 2;
const CTC_HEAR = 1.0;

// ---------- the Masked Plush Babies (on the cameras) ----------
// One of them starts to glow and shake on a camera: shine the light on it for MPB_SHINE seconds within
// mpbTime (owner).
const mpbWait = level => rand(byLevel(level, 35, 9), byLevel(level, 55, 15));
const mpbTime = level => byLevel(level, 14, 7);
const MPB_SHINE = 0.6;

// ---------- Golden Ignited Freddy (the windows) ----------
// Appears at the left or right window: turn to him and flash him for GIF_SHINE seconds within gifTime.
const gifWait = level => rand(byLevel(level, 35, 9), byLevel(level, 55, 15));
const gifTime = level => byLevel(level, 8, 4.5);
const GIF_SHINE = 0.4;

// ---------- Purple Grimm Foxy (the windows) ----------
// Goes between the two doors (owner): he stands at one window for pgfStay seconds, then lunges at that
// door. Shut, he goes off and comes to the other window pgfGap seconds later.
const pgfStay = level => byLevel(level, 12, 5.5);
const pgfGap = level => rand(byLevel(level, 25, 7), byLevel(level, 40, 13));

// ---------- Hard Mode Glitchtrap (the cameras) ----------
// Now and then, while the monitor is up, he switches you to another camera (owner).
const hgtWait = level => rand(byLevel(level, 30, 6), byLevel(level, 50, 12));

// ---------- Glitchtrap Handpuppet (the cameras) ----------
// Once he's in, you can only flip the monitor up so many more times; after that the cameras are locked
// for the rest of the night (owner).
const ghpFlips = level => Math.round(byLevel(level, 60, 20));

// ---------- 8-bit Grimm Foxy (your screen) ----------
// Now and then he charges at the screen: flash the light within bitTime (owner). His timer runs
// (1 + noise) times as fast, so a noisy office brings him more often (owner).
const bitWait = level => rand(byLevel(level, 35, 9), byLevel(level, 55, 15));
const bitTime = level => byLevel(level, 3.5, 2);
