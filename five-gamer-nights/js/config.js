/* =====================================================================
   config.js: the numbers you can tweak to change how the game FEELS.

   Nothing here does anything by itself; other files read these values.
   Want longer nights, cheaper doors or a lazier music box? Change a
   number here, save, and reload the page.

   Names in ALL_CAPS are a common way of saying "this is a setting that
   never changes while the game runs". Settings that depend on a
   character's level are small functions: byLevel(level, at1, at20)
   (in helpers.js) slides from the level-1 value to the level-20 value.
   ===================================================================== */

// ---------- the clock ----------
const HOUR_SECONDS = 30;   // real seconds per in-game hour (a whole night lasts 3 minutes)
const NIGHT_HOURS = 6;     // 12 AM to 6 AM

// ---------- power ----------
// The monitor, each closed door and the flashlight each cost this much per second while in use.
// The mask is free.
const UNIT_DRAIN = 0.3;
const POWER_OUT_WAIT = [5, 13];   // seconds of darkness after a power-out before Freddy gets you

// ---------- difficulty levels ----------
const MIN_LEVEL = 0;       // level 0 switches a character off for the night
const MAX_LEVEL = 20;

// Keeps any number inside 0..20 and makes it a whole number.
// Used whenever we load or change a level, so a bad value can never sneak in.
const clampLevel = n => Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(Number(n) || MIN_LEVEL)));

// A character at level L gets a chance to act every so often, and each chance works L times in 20.
const moveChance = level => level / 20;

// Seconds you get to react once something is at your door or in your office
// (shut the door, put on the mask...): 4.0 s at level 1 down to 2.9 s at level 20.
const reactWindow = level => byLevel(level, 4.0, 2.9);

// ---------- the flashlight ----------
// It lights up a patch around the mouse pointer and "flashes" whatever is inside it, in the office
// and on the cameras. The patch is measured in characters of the ASCII picture: BEAM_COLS across and
// BEAM_ROWS up/down from the pointer (a character is about twice as tall as wide, so fewer rows).
const BEAM_COLS = 5;
const BEAM_ROWS = 2.5;

// ---------- Freddy ----------
// He walks to either door, laughing as he goes. At the door, a shut door only SLOWS him down: he
// pushes at the doorway until `freddyPush` seconds' worth of pushing is done, and a shut door makes
// every real second count as only FREDDY_SHUT_SLOW of a second (so it takes about 3 times as long).
// Then he's in your office: put the mask on in time and keep it on for MASK_HOLD seconds.
const FREDDY_INTERVAL = 6;      // seconds between his chances to move (and laugh)
const FREDDY_STEPS = 3;         // the 3rd laugh means he's at the door he laughed from
const freddyPush = level => byLevel(level, 4.0, 2.5);
const FREDDY_SHUT_SLOW = 0.33;
const MASK_HOLD = 2.0;

// ---------- Bonnie and Chica ----------
// Seconds between their chances to move a room closer. Bonnie's was 5 when his route had 4 rooms to walk
// through; without the arcade it has 3, so his chances come a third further apart (20 / 3 s) and a trip
// to your door takes as long as before (no challenge got harder).
const BONNIE_INTERVAL = 20 / 3;
const CHICA_INTERVAL = 6;
// Bonnie is stubborn: the left door has to STAY shut this long before he gives up and goes back.
// Open it sooner and he's still standing there.
const bonnieHold = level => byLevel(level, 2.5, 4.0);
// The chance Chica fakes you out: she walks down the east hall as usual, then crosses over to the
// west hall and comes to the LEFT door instead.
const CHICA_FAKE = 0.3;

// ---------- Foxy ----------
const FOXY_INTERVAL = 5;     // seconds between his chances to get ready in Pirate Cove
const FOXY_STAGES = 3;       // after his 3rd step he runs: 1 peeking, 2 half out, 3 gone
const FOXY_RUN = 3;          // seconds from leaving the cove to reaching the left door
const FOXY_FLASH = 0.4;      // seconds of steady light on the cove that push him back one stage
const FOXY_COST = 6;         // % power he knocks off when he bangs on the shut left door

// ---------- the Puppet's music box ----------
// % per second the box unwinds: 1.0 at level 1 (100 s from full) up to 4.0 at level 20 (25 s).
// One tap of Wind fills it all the way.
const boxDrain = level => byLevel(level, 1.0, 4.0);
const BOX_LOW = 35;          // below this, the warning symbol shows and a chime plays
const PUPPET_DELAY = 4.5;    // seconds from the box running out to the Puppet getting you

// ---------- the voices ----------
// Your recordings play through a made-up "old animatronic speaker" (see sfx.voice in sound.js).
// These numbers shape that speaker. Each character can change them in VOICE_STYLE below.
//   low / high  the speaker only lets through sound between these pitches (Hz). A narrower gap
//               sounds tinnier and more muffled, like a small, cheap speaker.
//   crunch      how much the sound is overdriven (0 clean ... 1 very crunchy)
//   hiss        how loud the static underneath is (0 none)
//   pitch       playback speed: below 1 is deeper and slower, above 1 higher and faster
//   wobble      how much the pitch wavers, like a worn-out tape (in cents; 100 = a semitone)
//   echo        how loud an echo repeats it (0 none)
//   vol         how loud the voice plays
// (vol was 1.3; the owner found it "a tad loud", so it went to 0.9; then "still too loud", so 0.5.)
// KEEP pitch AT 1 AND wobble AT 0 for every voice (on request): the owner sets each recording's pitch
// themselves before sending it (Freddy is already 4 semitones down) and doesn't want it changed.
// Freddy used to play at 0.9, the Puppet at 0.96, and Bonnie and Chica wobbled.
const VOICE_FX = { low: 220, high: 3600, crunch: 0.35, hiss: 0.02, pitch: 1, wobble: 0, echo: 0, vol: 0.5 };
const VOICE_STYLE = {
  fre:  { low: 60, crunch: 0.45 },                 // Freddy: heavier, and his deep voice isn't cut off
  bon:  {},                                        // Bonnie: the plain speaker
  chi:  { high: 3200 },                            // Chica: a bit muffled
  fox:  { crunch: 0.7, hiss: 0.035 },              // Foxy: the most broken speaker of the lot
  pup:  { echo: 0.45, crunch: 0.2 },               // the Puppet: far away, with an echo
};
