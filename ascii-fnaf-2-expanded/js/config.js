/* =====================================================================
   config.js: the numbers you can tweak to change how the game FEELS.

   Nothing here does anything by itself; other files read these values.
   Want longer nights, a bigger battery or a lazier Mangle? Change a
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

// ---------- the flashlight ----------
// Like FNAF 2 there are no doors and no power: only the flashlight's battery (owner: "battery that
// drains"). It drains while any light is on: the flashlight, the hallway light or a vent light.
const BATTERY_DRAIN = 1.2;    // % per second while a light is on (about 80 seconds of light per night)
// The flashlight lights up a patch around the mouse pointer, measured in characters of the office
// picture: BEAM_COLS across and BEAM_ROWS up and down (a character is about twice as tall as wide).
const BEAM_COLS = 6;
const BEAM_ROWS = 3;

// ---------- difficulty levels ----------
const MIN_LEVEL = 0;       // level 0 switches a character off for the night
const MAX_LEVEL = 20;

// Keeps any number inside 0..20 and makes it a whole number.
// Used whenever we load or change a level, so a bad value can never sneak in.
const clampLevel = n => Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(Number(n) || MIN_LEVEL)));

// A character at level L gets a chance to act every so often, and each chance works L times in 20.
const moveChance = level => level / 20;

// Seconds you get to react once something is at you (in the hallway, a vent, the office...):
// 4.0 s at level 1 down to 2.9 s at level 20.
const reactWindow = level => byLevel(level, 4.0, 2.9);
// Seconds a mask has to stay on to fool someone.
const MASK_HOLD = 1.5;

// ---------- Toy Freddy and Toy Bonnie (the hallway) ----------
// Each turns up in the hallway now and then: Toy Freddy needs the Freddy mask, Toy Bonnie the Bonnie
// mask (owner). The hallway is dark, so shine a light down it to see which one it is.
const toyWait = level => rand(byLevel(level, 40, 14), byLevel(level, 60, 22));

// ---------- the Puppet's music box ----------
// More lenient than usual (owner: "to make up for the more things to do"): it unwinds slowly and
// winds up fast. % per second it unwinds: 0.6 at level 1 (almost 3 minutes from full) to 2.4 at 20.
const boxDrain = level => byLevel(level, 0.6, 2.4);
const WIND_RATE = 40;        // % per second while you hold Wind on CAM 11 (empty to full in 2.5 s)
const BOX_LOW = 30;          // below this, the warning shows and a chime plays
const PUPPET_DELAY = 5;      // seconds from the box running out to the Puppet getting you

// ---------- Balloon Boy and JJ (under the desk) ----------
// BB: put on either mask for BB_HOLD seconds (owner). JJ: shine the light under the desk for JJ_SHINE
// seconds (owner). Too slow, and they take your flashlight (BB) or both masks (JJ) for STEAL_TIME
// seconds (owner: "for a while").
const bbWait = level => rand(byLevel(level, 40, 15), byLevel(level, 60, 24));
const jjWait = level => rand(byLevel(level, 40, 15), byLevel(level, 60, 24));
const deskWindow = level => reactWindow(level) + 2;
const BB_HOLD = 1.5;
const JJ_SHINE = 0.8;
const STEAL_TIME = 12;

// ---------- the vents ----------
// Each vent (left and right) has VENT_STEPS sections from far away to your office; the last one is the
// vent opening, which you can light up from the office. Nobody can pass anyone else in a vent (owner).
const VENT_STEPS = 4;
// Toy Chica: every TC_INTERVAL seconds a chance to crawl a section closer. At the opening, light it up
// (owner: "you do have to flash the vent") and wear the right mask (left vent: Freddy mask, right vent:
// Bonnie mask, owner) for MASK_HOLD.
const TC_INTERVAL = 4.5;
const TC_CHIRP = 1.5;          // seconds between her chirps while she waits at the opening
// Mangle: crawls in the same way. At the opening, DON'T light it up for more than MANGLE_FLASH seconds
// (owner: "like a second") or Mangle gets in. Left alone, they leave after mangleStay seconds, with a
// sound (owner). Once in your office, Mangle hangs from the ceiling and gets you after mangleKill
// seconds: you might survive the night that way, but it's unlikely (owner).
const MANGLE_INTERVAL = 4;
const MANGLE_FLASH = 1.0;
const mangleStay = level => byLevel(level, 6, 9);
const mangleKill = level => rand(byLevel(level, 70, 35), byLevel(level, 110, 60));
// Endo-02: always in the vents (owner), and can switch vents. Every ENDO_INTERVAL seconds a chance to
// move; at an opening, the vent cover has to be over that vent within reactWindow + ENDO_EXTRA.
const ENDO_INTERVAL = 4;
const ENDO_EXTRA = 1;
const ENDO_SWITCH = 0.25;    // the chance a move from the far end switches to the other vent

// ---------- the withered ones (the halls) ----------
// Withered Freddy (slow) and Withered Chica (fast) walk through the building to your office (owner).
// The audio lure (on a camera, free, LURE_COOLDOWN apart) pulls anyone in that room or the rooms next
// to it there, and holds them for a while: Withered Freddy a short time, Withered Chica a long time
// (owner). Reaching your office gets you: only the lure keeps them back (owner's choice).
const WFREDDY_INTERVAL = 9;  // slow (owner)
const WCHICA_INTERVAL = 4;   // fast (owner)
const LURE_HOLD = { wfr: 6, wch: 18 };   // seconds the lure holds each of them (owner: short / long)
const LURE_COOLDOWN = 3;
const LURE_SHOW = 1.5;       // seconds "playing audio" shows on the camera

// ---------- Withered Foxy (the hallway) ----------
// Appears at the end of the hallway and comes closer a stage at a time (owner). Steady light on the
// hallway for FOXY_PUSH seconds pushes him back a stage; pushed out of the far stage, he leaves.
const foxyWait = level => rand(byLevel(level, 35, 12), byLevel(level, 55, 20));
const FOXY_STAGES = 3;
const foxyStep = level => byLevel(level, 4.5, 2.2);   // seconds between his steps closer
const FOXY_PUSH = 0.6;

// ---------- Withered Bonnie (in your office) ----------
// Turns up in your office for WB_STAY seconds. Putting on a mask while he's there: he takes that mask
// for the rest of the night (owner).
const wbWait = level => rand(byLevel(level, 45, 16), byLevel(level, 65, 26));
const WB_STAY = 4;

// ---------- Shadow Freddy (in your office) ----------
// Sits somewhere in your office: keep the flashlight on him for SFR_SHINE seconds within sfrTime.
const sfrWait = level => rand(byLevel(level, 40, 15), byLevel(level, 60, 24));
const sfrTime = level => byLevel(level, 10, 6);
const SFR_SHINE = 0.8;

// ---------- Golden Toy Freddy and Withered Golden Freddy ----------
// Golden Toy Freddy: may be in your office when you take a mask OFF; flip the camera up in time (owner).
// Withered Golden Freddy: may be there when you flip the camera DOWN; put on a mask quickly for WGF_HOLD
// seconds (owner: "for a short amount of time"). Neither comes twice in a row.
const gtfChance = level => level / 20 * 0.35;
const wgfChance = level => level / 20 * 0.35;
const goldenWindow = level => byLevel(level, 2.6, 1.6);
const WGF_HOLD = 0.5;

// ---------- Mini Music Man (on the cameras) ----------
// Now and then he starts following you from camera to camera. While he does, looking at a vent camera
// or the main hall (owner: "the doorway cam") brings him into your office: game over. Go to the prize
// corner (CAM 11) to send him back (owner).
const mmmWait = level => rand(byLevel(level, 45, 16), byLevel(level, 65, 26));

// ---------- Shadow BB (on the cameras) ----------
// Puts something out of place in a room (owner: a party hat in the restroom, an endoskeleton in a
// party room...). Find it on the cameras and click it within sbbTime seconds.
const sbbWait = level => rand(byLevel(level, 40, 15), byLevel(level, 60, 24));
const sbbTime = level => byLevel(level, 30, 14);

// ---------- RWQFSFASXC (Shadow Bonnie's official name, owner) ----------
// Appears now and then: type his whole name (owner) within rwqTime seconds. A wrong letter starts over.
const rwqWait = level => rand(byLevel(level, 45, 16), byLevel(level, 65, 26));
const rwqTime = level => byLevel(level, 9, 5.5);
const RWQ_NAME = 'RWQFSFASXC';
