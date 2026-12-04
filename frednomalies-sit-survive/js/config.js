/* =====================================================================
   config.js: the game's TUNING numbers, all in one place.

   Want the doors to cost less, the goggles to last longer, or Bonnie
   to phase through the door slower? Change a number here. Times are in
   seconds, power and battery in %.
   (Things that change from day to day, like how often anomalies show
   up, are in DAYS in data.js. How each anomalee moves is in MAJOR.)
   ===================================================================== */

// ---------- the shift ----------
const OPEN_HOUR = 9;          // the shift starts at 9 AM...
const CLOSE_HOUR = 18;        // ...and ends at 6 PM (18:00), when the restaurant closes
const HOUR_SECONDS = 25;      // real seconds per in-game hour, so a whole shift takes 9 x 25 = 225 s (3 min 45 s)

// ---------- power ----------
// Only the doors, the PA and the shocks run on power, which starts every day at 100%. The cameras and their
// infrared setting are free (on request: "have less things take power", because a whole day of watching
// the cameras used to eat most of it). At 0% everything in the office switches off (the doors open) until 6 PM.
const POWER_MAX = 100;
const DOOR_DRAIN = 0.5;       // % per second for EACH shut door (it was 0.9; lowered with the free cameras)
const PA_COST = 8;            // % per "clear the area" broadcast
const PA_CLEAR_TIME = 10;     // the customers stay out of a cleared room this long
const SHOCK_COST = 6;         // % per doorway shock
const SHOCK_SHOW = 0.4;       // how long the sparks show in the doorway

// ---------- the goggles ----------
// They have their own battery (not the office power). They run down while you wear them and charge
// again by themselves while they're off.
const GOGGLE_MAX = 100;
const GOGGLE_DRAIN = 7;       // % per second while they're on (about 14 s from full)
const GOGGLE_CHARGE = 4;      // % per second while they're off
const GOGGLE_MIN = 10;        // you can't put them on below this

// ---------- reporting ----------
const STRIKES_MAX = 3;        // this many strikes and you're fired
const REPORT_COOLDOWN = 1.0;  // seconds between reports, so the buttons can't be mashed
const CONSUME_SPEED = 0.6;    // Consume (Chica's signature) gets the customers' attention quicker: its time is this much of the usual
const WEAKEN_TIME = 2.5;      // seconds of looking at the Chica anomalee on the infrared camera to weaken her
const HUM_EVERY = 2.5;        // how often an OBVIOUS anomaly hums while you watch its camera

// ---------- the scare ----------
const SCARE_TIME = 1.6;       // how long a jumpscare shakes before the DEAD text shows
