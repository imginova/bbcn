/* =====================================================================
   config.js: the numbers you can tweak to change how the game FEELS.

   Nothing here does anything by itself; other files read these values.
   Want longer nights, cheaper doors or a lazier Freddy? Change a number
   here, save, and reload the page.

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
// The monitor, each closed door and the fan each cost this much per second while in use.
const UNIT_DRAIN = 0.2;
const POWER_OUT_WAIT = [5, 13];   // seconds of darkness after a power-out before Freddy gets you
const SHOCK_COST = 0.5;           // % power for each controlled shock (Sparky, on the kitchen camera)
const SHOCK_COOLDOWN = 0.5;       // seconds between shocks

// ---------- the office heat ----------
// The office slowly heats up all night (the owner chose "rises over time"), and the fan cools it down
// while it's on. Freddy only moves when it's hot (see Freddy below).
const HEAT_START = 65;     // degrees at 12 AM
const HEAT_MIN = 60;       // the fan can't cool it below this
const HEAT_MAX = 120;      // it never gets hotter than this (owner)
const HEAT_RISE = 0.45;    // degrees per second it heats up by itself
const FAN_COOL = 1.4;      // degrees per second the fan takes off while it's on (so with the fan on it cools by 0.95/s)
const HEAT_SCARE = 10;     // degrees added when Hallucination Bonnie or Purple Freddy scares you (owner: "raise the heat")
const HEAT_WARM = 75;      // from here Freddy starts to move (owner)
const HEAT_HOT = 100;      // and from here much more often (owner)

// ---------- difficulty levels ----------
const MIN_LEVEL = 0;       // level 0 switches a character off for the night
const MAX_LEVEL = 20;

// Keeps any number inside 0..20 and makes it a whole number.
// Used whenever we load or change a level, so a bad value can never sneak in.
const clampLevel = n => Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(Number(n) || MIN_LEVEL)));

// A character at level L gets a chance to act every so often, and each chance works L times in 20.
const moveChance = level => level / 20;

// Seconds you get to react once something is at your door (shut it!): 4.0 s at level 1 down to 2.9 s at level 20.
const reactWindow = level => byLevel(level, 4.0, 2.9);

// ---------- Freddy ----------
// He only moves while the office is warm (owner): each second he has a level/300 chance to move once
// it's 75 degrees or more, and a level/100 chance once it's 100 or more. He starts 4 moves from your
// office and never goes back.
const freddyChance = (level, heat) => heat >= HEAT_HOT ? level / 100 : heat >= HEAT_WARM ? level / 300 : 0;

// ---------- Bonnie and Chica ----------
const BONNIE_INTERVAL = 5;   // seconds between their chances to move a room closer
const CHICA_INTERVAL = 5.5;

// ---------- Foxy and Dark Foxy (Pirate Cove) ----------
const FOXY_INTERVAL = 5;     // seconds between Foxy's chances to get ready, while the cove isn't watched
const FOXY_STAGES = 3;       // after his 3rd step he runs: 1 peeking, 2 half out, 3 gone
const FOXY_CALM = 1.2;       // seconds of watching the cove that push Foxy back one stage
const FOXY_RUN = 3;          // seconds from leaving the cove to reaching the left door
const FOXY_COST = 5;         // % power Foxy (or Dark Foxy) knocks off when he bangs on the shut door (owner)
// Dark Foxy turns up in the cove now and then and stays a while. Watching him while he's there
// fills his anger; at darkStare seconds he charges. Not watching lets it cool down.
const darkWait = level => rand(byLevel(level, 40, 14), byLevel(level, 60, 24));
const darkStay = level => rand(8, 12);
const darkStare = level => byLevel(level, 3.0, 1.4);
const DARK_COOL = 0.5;       // how fast his anger cools (seconds of anger per second) while you look away

// ---------- Golden Freddy ----------
// When you flip the monitor down, a level/20 chance he's in your office (never twice in a row: owner).
// Flip the monitor back up within goldenWindow seconds.
const goldenChance = level => level / 20 * 0.6;
const goldenWindow = level => byLevel(level, 2.6, 1.6);

// ---------- Endo-01 ----------
// Turns up in one of your doorways with static (owner). Shut that door within the time below.
const endoWait = level => rand(byLevel(level, 45, 15), byLevel(level, 65, 25));
const endoWindow = level => reactWindow(level) + 0.5;

// ---------- Hallucination Bonnie ----------
// The hallucinations flash for hbTime seconds: have the fan on for HB_FAN seconds to make them go away.
const hbWait = level => rand(byLevel(level, 45, 16), byLevel(level, 65, 26));
const hbTime = level => byLevel(level, 6, 3.5);
const HB_FAN = 1.0;

// ---------- Purple Freddy ----------
// Wanders from camera to camera. Watch his camera for pfStare seconds in a row and he scares you.
const pfMove = level => rand(byLevel(level, 14, 6), byLevel(level, 20, 9));
const pfStare = level => byLevel(level, 3.5, 1.6);

// ---------- Sugar the cat ----------
// Every SUGAR_INTERVAL seconds a level/20 chance to move. With the monitor up, Sugar moves away from the
// camera you're looking at; with it down, Sugar heads for your office. Doors don't stop Sugar (owner).
const SUGAR_INTERVAL = 5;
// Moving away from the camera is much quicker (on request, 2026-12-30: "take less time to move away"):
// while the monitor is up, Sugar moves away every SUGAR_FLEE seconds, every time (no level chance).
const SUGAR_FLEE = 1.2;

// ---------- Cupcake ----------
// Turns up with a noise somewhere in the office or on a camera. You have 70 - 3 x level seconds to
// find and click him (owner, read as 70 minus 3 times the level: 67 s at level 1, 10 s at level 20).
const cupWait = level => rand(byLevel(level, 40, 15), byLevel(level, 60, 25));
const cupTime = level => 70 - 3 * level;
const CUP_BEEP = 2.5;        // seconds between his little "I'm here" chirps

// ---------- Phone Guy ----------
// Works like ASCII Custom Night: Expanded's Phone Guy (on request): the phone rings now and then; raise
// the monitor and press MUTE (or N) while it rings or while he talks. A call left unmuted plays as
// captions and drowns out every other sound until it ends. His level makes the calls come more often.
// (The first call of each story night is longer, because it explains who is new.)
const phoneWait = level => rand(byLevel(level, 45, 18), byLevel(level, 60, 26));
const PHONE_RING = 3.5;      // seconds it rings before the call starts (as in ASCII UCN)
const PHONE_LINE = 4;        // seconds each line of his message lasts (ASCII UCN: 3 lines in 12 seconds)
const PHONE_DUCK = 0.12;     // how loud everything else is while he talks (12%, as in ASCII UCN)

// ---------- Sparky ----------
// Bangs around in the kitchen (CAM 10, sound only). Go to CAM 10 and shock him within sparkyTime seconds.
const sparkyWait = level => rand(byLevel(level, 40, 15), byLevel(level, 60, 25));
const sparkyTime = level => byLevel(level, 12, 6);
const SPARKY_BANG = 1.1;     // seconds between his bangs
