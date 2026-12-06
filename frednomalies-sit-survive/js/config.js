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
const CLOSE_HOUR = 17;        // ...and ends at 5 PM (17:00), when the restaurant closes (it was 6 PM; changed on request)
const HOUR_SECONDS = 25;      // real seconds per in-game hour, so a whole shift takes 8 x 25 = 200 s (3 min 20 s)

// ---------- power ----------
// Power starts every day at 100%. The doors use the most, the cameras a little, and each doorway shock a
// tiny bit. The PA is free. (History, on request: the cameras, then the shocks and the PA, were made free
// because a whole day used to eat all the power; then "the cameras and infrared use some power and maybe
// 1% per shock but no power drain for evacuation", with smaller costs than before.)
// At 0% everything in the office switches off (the doors open) until 5 PM.
const POWER_MAX = 100;
const DOOR_DRAIN = 0.5;       // % per second for EACH shut door (it was 0.9)
const MONITOR_DRAIN = 0.1;    // % per second while the camera monitor is up (it was 0.15 before it went free)
const INFRARED_DRAIN = 0.15;  // % per second MORE while the camera is on its infrared setting (it was 0.35)
const SHOCK_COST = 1;         // % per doorway shock (it was 6 before it went free)
const PA_CLEAR_TIME = 10;     // the customers stay out of a cleared room this long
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
const DASH_SWITCH = 2.5;      // Dash (Foxy's signature): he runs to the other hall this often
const BB_DRAIN = 0.2;         // Power Drain (BB's signature): % per second of office power it eats until it's reported

// ---------- Foxy's and BB's anomalees ----------
const FOX_CHARGE = 35;        // seconds of NOT being watched before the Foxy anomalee charges (at AI 1)
const FOX_CALM = 3;           // watching him on infrared calms him this many times faster than he winds up
const FOX_RUN = 3;            // seconds he takes to run down the hall to your door: shut a door in that time
const FOX_BANG = 4;           // % power each bang on a shut door costs
const BB_LAUGH = 6;           // seconds between the BB anomalee's laughs (at AI 1); each one sends a customer out
const WALKOUTS_PER_STRIKE = 3;   // this many customers walking out is a strike (the owner's pick)

// ---------- AI levels ----------
// Each day gives every animatronic an AI level from 0 to 20 (`ai` in DAYS, data.js), going up day by
// day (on request: "add ai level that will be increased every night to make it harder"). The higher
// it is, the more often that animatronic's anomalies and anomalee show up, the less time you get to
// report them, and the faster its anomalee walks. AI 1 plays exactly like the numbers in DAYS and
// MAJOR; every level above that is AI_STEP (5%) faster, so AI 20 is almost twice as fast.
// AI 0 means that animatronic doesn't do anything that day.
// The time you get to shut a door or shock a doorway doesn't change: that's about how fast a person
// can react, not about how hard the day is.
const AI_MAX = 20;
const AI_STEP = 0.05;
const aiSpeed = level => 1 + (level - 1) * AI_STEP;

// ---------- the scare ----------
const SCARE_TIME = 1.6;       // how long a jumpscare shakes before the DEAD text shows
