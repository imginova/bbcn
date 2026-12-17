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

// Every level plays a bit easier than it says: a character at level L acts like one at L x LEVEL_SCALE
// (on request, 2026-12-16, "can you nerf everyone a bit": level 20 plays like 17, level 10 like 8.5).
// byLevel (helpers.js) and moveChance both go through playLevel, so this one number nerfs everyone. The
// cards, the score and the challenges still use the real levels, so no ✓ changes.
const LEVEL_SCALE = 0.85;
const playLevel = level => level * LEVEL_SCALE;

// A character at level L gets a chance to act every so often, and each chance works L times in 20
// (well, playLevel(L) times: see above).
const moveChance = level => playLevel(level) / 20;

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

// ======================================================================
// Everything below came with the salvage locations (2026-12-02). Every number is Claude's first guess
// unless it says it's the owner's; change them freely.
// ======================================================================

// ---------- tokens and the shop tab (tools.js) ----------
// Tokens are earned during a night and reset every night (like ASCII Nights' Fazcoins). A coin "($)"
// turns up on a random camera every so often: click it. Sending someone away also pays a token.
const COIN_WAIT = [10, 16];   // seconds between coins appearing on the cameras
const COIN_STAY = 12;         // seconds a coin stays before it's gone
const COIN_VALUE = 1;         // tokens for picking up a coin
const FEND_VALUE = 1;         // tokens for sending someone away
// The SHOP tab on the monitor. `stock` is how many you can buy in one night.
const SHOP = [
  { id: 'battery', name: 'Battery pack', cost: 5, stock: 3, desc: '+10% power' },
  { id: 'trap', name: 'Beartrap', cost: 15, stock: 1, desc: 'An extra life: the next one to get you is caught instead' },
  // On request (2026-12-03, "add death coin"), like ASCII Nights' and Draft Night's: pick one of
  // tonight's animatronics and they're gone for the rest of the night.
  { id: 'death', name: 'Death coin', cost: 15, stock: 3, desc: 'Remove one animatronic for the rest of the night' },
];
const BATTERY_POWER = 10;     // % power a battery pack adds

// ---------- the vents (tools.js) ----------
// A 3 x 3 map of vent rooms (VENT_ROWS x VENT_COLS). Crawlers start in V1 (top left) and head for V9
// (bottom right), the vent into your office.
const VENT_ROWS = 3, VENT_COLS = 3;
// The audio lure: click a vent room on the VENTS tab to play a sound there. Every crawler within
// LURE_RANGE rooms of it has its own chance (its `lure` in VENT_CRAWLERS, threats.js) of crawling over
// to it, which also restarts its move countdown. The Stereo upgrade makes that chance STEREO_MUL times
// bigger and the range one room longer.
const LURE_RANGE = 1;
const LURE_COOLDOWN = 3;      // seconds before you can play another lure
const STEREO_MUL = 1.5;
// Once a crawler is in your office vent, how long you have to put the mask on, and how long to keep it on.
const ventWindow = level => reactWindow(level) + 0.5;
const VENT_MASK_HOLD = 1.5;

// ---------- the heater, the fan and the temperature (tools.js) ----------
// The temperature is there every night (on request). It creeps up by itself (a stuffy office), faster
// with the heater on, and the fan cools it down. At TEMP_MAX you pass out. The fan uses power; the heater
// doesn't (on request, 2026-12-16, "make the heater not use power"), but it heats twice as fast as it
// used to ("increase heat faster as a result"), faster than the fan can cool. On its own
// it only reaches 115° by 6 AM (70 + 0.25 x 180 s), so it can only get you if you run the heater.
const TEMP_START = 70;        // °F
const TEMP_MAX = 120;         // pass out at this
const TEMP_WARN = 100;        // the thermometer turns red from here
const TEMP_DRIFT = 0.25;      // °F per second it rises by itself
const HEATER_HEAT = 2.0;      // °F per second the heater adds (it was 1.0 while it used power)
// With the heater on, every vent crawler (but the Rat) is pushed back a room every HEATER_PUSH seconds,
// whatever its level (on request, 2026-12-16: "make the heat work as fast as in fb3", which the owner
// says is "about a room a second"). Before that it went 2.5 times their own pace, and before that only
// at their own pace when their level's chance to move came up.
const HEATER_PUSH = 1.0;
const FAN_COOL = 1.4;         // °F per second the fan takes off
const TEMP_FLOOR = 60;        // the fan can't make it colder than this

// ---------- the controlled shock (tools.js) ----------
// Zaps the camera you're looking at. Costs a little power each time and needs a moment to recharge.
const SHOCK_COST = 1;         // % power
const SHOCK_COOLDOWN = 1.5;   // seconds

// ---------- New Freddy Fazbear's (threats.js) ----------
// Toy Freddy: his high score on each arcade game, from level 1 to level 20 (arcade.js has the games).
const TFR_SCORES = { lock: [3, 9], flappy: [3, 12], drive: [10, 30], knife: [8, 24] };
// Toy Bonnie, BB and Withered Foxy crawl the vents. `every` is seconds between their chances to move
// (at level 1 and level 20), `lure` the chance an audio lure pulls them over. With the heater on, every
// one of them crawls a room BACK each move instead of forward (on request, 2026-12-15, "have the heater
// push back vent animatronics"; it used to only slow them down, by a `heat` each, and only Scrap Trap
// was pushed back).
const VENT_CRAWLERS = {
  tbo: { every: [7, 4], lure: 0.5 },
  bb: { every: [10, 6], lure: 0.4 },
  wfx: { every: [4, 2], lure: 0.95 },
  // Nedd Bear (2026-12-14): fast, and the mask does nothing (`noMask`), but lures almost always work.
  ned: { every: [3.5, 1.8], lure: 0.98, noMask: true },
  // The Rat (reworked 2026-12-15, on request: "vent animatronic that goes away from the lure and can't be
  // masked"): `shy` means a lure makes him scurry one room AWAY from it instead of towards it, and like
  // Nedd Bear the mask does nothing (`noMask`), so out of the vent means he gets you. `noHeat`: the heater
  // doesn't push him back either (on request, 2026-12-15, "make the rat immune to the heater"), so lures
  // are the only way to drive him off.
  rat: { every: [5, 2.5], lure: 0.9, noMask: true, shy: true, noHeat: true },
  // Scrap Trap (the secret route, 2026-12-15): the owner: "isn't affected by mask or lure, only heater".
  sct: { every: [6, 3], lure: 0, noMask: true },
};
const BB_STEAL = 0.5;         // chance BB runs off with your flashlight instead of getting you
const BB_STEAL_TIME = 2 * HOUR_SECONDS;   // "a few hours": 2 in-game hours without a flashlight
// Toy Chica's cupcakes: how often they turn up, how many, and how long you get to click them all.
const tchWait = level => byLevel(level, 45, 18) * rand(0.8, 1.2);
const tchCount = level => playLevel(level) >= 14 ? 3 : playLevel(level) >= 7 ? 2 : 1;
const tchTime = (level, cups) => 2 + cups * byLevel(level, 2.2, 1.4);
// Cupcake.toy's voice clips: seconds between them.
const cptWait = level => byLevel(level, 40, 14) * rand(0.7, 1.3);
// Mangle: seconds until she turns up, then seconds between her moves toward you.
const mngWait = level => byLevel(level, 50, 18) * rand(0.8, 1.2);
const mngStep = level => byLevel(level, 6, 3);

// ---------- Circus Baby's Entertainment and Rentals (threats.js) ----------
const BABY_INTERVAL = 6;      // seconds between Circus Baby's chances to come a step closer
const BABY_STAGES = 3;        // the owner's number: three steps down the west hall
// Funtime Freddy: how often he speaks, how many of his lines are attacks, and how long Bon-Bon takes
// to reach the door after he says it.
const ffrWait = level => byLevel(level, 14, 7) * rand(0.8, 1.2);
const ffrAttack = level => byLevel(level, 0.25, 0.5);   // the chance a line sends Bon-Bon
const ffrRun = level => byLevel(level, 6, 4);
const FFR_SUB_SHOW = 4;       // seconds a line stays on the screen
// Ballora: seconds between her trips, and between her steps once she's coming (3 steps to your door).
const balWait = level => byLevel(level, 40, 15) * rand(0.8, 1.2);
const balStep = level => byLevel(level, 3.5, 2.2);
const BALLORA_STEPS = 3;
const BALLORA_MUSIC = 1.3;    // seconds between the phrases of her music box song
// Funtime Foxy: the SHOWTIME countdown, in seconds.
const ffxWait = level => byLevel(level, 50, 22) * rand(0.85, 1.15);
// Lolbit: seconds between her popping up.
const lolWait = level => byLevel(level, 45, 15) * rand(0.8, 1.2);
// Bonnet: seconds between her walks, and how long a walk across the office takes.
const bntWait = level => byLevel(level, 40, 15) * rand(0.8, 1.2);
const bntCross = level => byLevel(level, 9, 5.5);
const BNT_DODGE = 0.45;       // seconds between her dodges: slower than most people's mouse

// ---------- Freddy Fazbear's Pizza (threats.js) ----------
// Withered Freddy: seconds between his walks to a door, and how long he waits there before trying to get in.
const wfrWait = level => byLevel(level, 22, 9) * rand(0.8, 1.2);
const WFR_LINGER = [1.5, 3];
// Withered Bonnie: his timer is a random wait from this range.
const wboWait = level => [byLevel(level, 45, 18), byLevel(level, 70, 30)];
const WBO_MASK_HOLD = 2;
// Withered Chica: seconds between her getting stuck in a vent.
const wchWait = level => byLevel(level, 45, 18) * rand(0.8, 1.2);
// Endo-01: seconds between his steps (a step takes this much less while you watch him on camera).
const endStep = level => byLevel(level, 9, 5);
const END_WATCHED = 2.5;      // his steps come 2.5 times as fast while you watch him
// Golden Freddy: the chance he's there each time you put the monitor down, and how long you get.
const gfrChance = level => byLevel(level, 0.03, 0.15);
const gfrWindow = level => byLevel(level, 1.8, 1.1);
const GFR_MASK_HOLD = 1;

// ======================================================================
// The second three locations (2026-12-14, threats2.js). Every number is Claude's first guess; the
// mechanics are the owner's.
// ======================================================================

// ---------- things that switch something off for a while (threats2.js) ----------
// Some of the new ones don't end the night: they jump at you (a short jumpscare) and then break or jam
// something for a few seconds. These are how long.
const JOLT_TIME = 0.9;        // seconds the short jumpscare stays on the screen
const PCH_FAN_LOCK = 20;      // Phantom Chica: seconds the fan is broken
const PCH_POWER = 10;         // ...and the % power she takes
const JJ_LOCK = 10;           // JJ: seconds both doors are jammed open
const PFX_CAM_LOCK = 15;      // Phantom Foxy: seconds the cameras are down
const PFX_POWER = 7;          // ...and the % power he takes
const PEN_LOCK = 8;           // the Penguin: seconds the thing you overused is switched off

// ---------- Fazbear's Fright ----------
// Springtrap: seconds between his chances to move a room closer (stage, dining, a hall, your office).
const SPR_INTERVAL = 7;
// Shadow Freddy: seconds until he turns up, how fast the darkness covers the view (a share of the view
// per second), and how fast the flashlight on him pushes it back.
const sfrWait = level => byLevel(level, 50, 20) * rand(0.8, 1.2);
const sfrDark = level => byLevel(level, 0.05, 0.1);   // 20 s to cover everything at level 1, 10 s at 20
const SFR_PUSH = 0.35;
// Phantom Chica: the chance she's there each time you put the monitor down, how many shadow cupcakes
// (1 to 3, more at higher levels) and how long you get to click them.
const pchChance = level => byLevel(level, 0.08, 0.3);
const pchCount = level => playLevel(level) >= 14 ? 3 : playLevel(level) >= 7 ? 2 : 1;
const pchTime = (level, cups) => 2 + cups * byLevel(level, 2.2, 1.4);
// JJ: seconds between her hiding under the desk, and how long until she gets bored.
const jjWait = level => byLevel(level, 45, 18) * rand(0.8, 1.2);
const jjTime = level => byLevel(level, 6, 3.5);
// Phantom Foxy: seconds between his runs, how long the run takes, how long he rushes in the doorway
// (with the running still going), and the steady light that sends him off.
const pfxWait = level => byLevel(level, 45, 18) * rand(0.8, 1.2);
const PFX_RUN = 2.5;
const pfxWindow = level => byLevel(level, 3.2, 2.2);
const PFX_FLASH = 0.6;

// ---------- Candy's Burgers and Fries ----------
// Candy: the countdown on your desk, in seconds.
const cdyWait = level => byLevel(level, 45, 20) * rand(0.85, 1.15);
// Cindy: seconds between her trips, and between her steps once she's coming (3 steps to your door).
const cndWait = level => byLevel(level, 35, 14) * rand(0.8, 1.2);
const cndStep = level => byLevel(level, 3, 2);
// Blank (behind you since the turn-around, 2026-12-15): how fast he scribbles on himself (% per second).
// Each scribble is worth up to BLK_MARK %, so 100 / BLK_MARK full scribbles get you. Rubbing over a
// scribble with the mouse held down wipes BLK_RUB % off it for every character the pointer travels.
const blkInk = level => byLevel(level, 1.2, 3.2);
const BLK_MARK = 10;
const BLK_RUB = 1.5;
const BLK_WARN = 60;          // from here the Turn button warns you
// (The Rat is a vent crawler since 2026-12-15: his numbers are in VENT_CRAWLERS.)
// Chester: seconds between his chances to move a room closer (he hurries: shorter than Chica's).
const CHS_INTERVAL = 4.5;
// The Penguin: how long you can use one thing before it minds (shorter at higher levels), and when it
// squeaks to warn you (a share of that time).
const penLimit = level => byLevel(level, 30, 12);
const PEN_WARN = 0.7;

// ---------- the Mega Pizzaplex ----------
// Glamrock Freddy: seconds between his charges, how long a charge lasts if nobody unplugs him, and how
// many "things in use" his charging counts as (each one costs UNIT_DRAIN a second).
const gfdWait = level => byLevel(level, 50, 20) * rand(0.8, 1.2);
const GFD_CHARGE = 30;
const GFD_UNITS = 3;
// Monty: seconds between his visits to the window, and how long the mask must stay on.
const mtyWait = level => byLevel(level, 45, 18) * rand(0.8, 1.2);
const MTY_HOLD = 1.5;
// Glamrock Chica: seconds between her steps toward you, and how long the pizza lure takes to recharge.
const gchStep = level => byLevel(level, 12, 6) * rand(0.8, 1.2);
const PIZZA_COOLDOWN = 4;
// Roxy: seconds of not being watched for each of her moves. She never moves back, so she's very slow to
// make up for it (on request, 2026-12-15: "make roxy very slow to balance her mechanic"; she was 20 to
// 9 s a room). Then she got a wandering path (same day: "have her take a meandering path and sometimes
// take 2 movements to leave a cam"): she may wander sideways and may shuffle within a room first, so
// she takes about 5 moves instead of 3, and each move is shorter to keep the same total: on average
// about 3 minutes of never looking at her at level 1 (a whole night) and 1.5 minutes at level 20.
const rxyStep = level => byLevel(level, 36, 18);
const RXY_LINGER = 0.4;   // the chance a move is only a shuffle to another spot in the same room
const RXY_WANDER = 0.5;   // the chance she wanders sideways (to a room just as far from you) if she can
// Sun & Moon: seconds between Moon's chances to come a step closer down a hall, and the steady light
// that sends him back to the daycare.
const SNM_INTERVAL = 6;
const SNM_STAGES = 3;
const SNM_FLASH = 1.0;
// Security: seconds between it switching your camera.
const secWait = level => byLevel(level, 40, 12) * rand(0.8, 1.2);

// ---------- Flipside (threats3.js, 2026-12-15) ----------
// The owner set what each one does; every number here is Claude's first guess.
// RWQFSFASXC: seconds between blackouts, and how long the screen stays dark.
const rwqWait = level => byLevel(level, 40, 15) * rand(0.8, 1.2);
const rwqDark = level => byLevel(level, 6, 10);
// Toy Foxy: seconds between visits, and seconds to shock her before she moves in. TFX_SHOCKS shocks to send
// her off.
const tfxWait = level => byLevel(level, 38, 14) * rand(0.8, 1.2);
const tfxTime = level => byLevel(level, 9, 5.5);
const TFX_SHOCKS = 3;
// Watermelon Chica: seconds between visits; she needs the door shut WMC_CLOSES times (it bounces back up),
// each within her reaction window.
const wmcWait = level => byLevel(level, 40, 16) * rand(0.8, 1.2);
const WMC_CLOSES = 3;
// Virtua Freddy: seconds between glitches, and how long you have to find and click one.
const vfrWait = level => byLevel(level, 32, 12) * rand(0.8, 1.2);
const vfrTime = level => byLevel(level, 40, 20);
// Chica's Magic Rainbow: seconds between visits, her speed chasing the mouse (pixels a second), how long
// she chases before giving up, and how close counts as caught (pixels).
const cmrWait = level => byLevel(level, 45, 18) * rand(0.8, 1.2);
const cmrSpeed = level => byLevel(level, 130, 230);
const CMR_STAY = 10;
const CMR_CATCH = 18;
// Mal-hare: how long the camera picture takes to come through (seconds of static).
const mhrDelay = level => byLevel(level, 0.5, 1.3);

// ---------- the secret route's hidden friends (threats3.js) ----------
// The White Rabbit: the timer's start and cap (the owner: "30-50 seconds depending on ai level"), and
// how much one token adds. It was the owner's 5 seconds, which needed 26 to 30 tokens a night (a night
// only has about 14 coins), so on request (2026-12-15, "make the white rabbit easier") it's 15: about
// 10 tokens a night.
const wrbCap = level => byLevel(level, 50, 30);
const WRB_ADD = 15;
const WRB_COST = 1;           // tokens per deposit
// Nightmarionette: seconds on his camera before he moves up a stage, how many stages before he gets you
// (the owner: 5), and seconds between him moving to another camera.
const nmrHold = level => byLevel(level, 3, 1.6);
const NMR_STAGES = 5;
const NMR_MOVE = 25;
// Old Man Consequences: seconds between fishing games, how long you have, how many fish to catch, and how
// long everything stays switched off if you don't.
const omcWait = level => byLevel(level, 45, 22) * rand(0.8, 1.2);
const OMC_TIME = 12;
const OMC_FISH = 3;
const OMC_LOCK = 8;
// Their level on a night of the run: like a salvaged animatronic's (SALVAGE_LEVEL + SALVAGE_RISE a night).

// ---------- Night 6: the Angel (threats3.js) ----------
// The timeline meter fills by itself (TL_RATE % a second: about 4 minutes from empty) and a little more
// each time you fend something off (TL_FEND). A timeline crack you don't seal takes TL_CRACK off.
const TL_RATE = 100 / 240;
const TL_FEND = 2;
const TL_CRACK = 15;
// The Angel: seconds between her attacks (shorter as the meter fills), and how long you get against each.
const angWait = progress => byLevel(Math.round(1 + 19 * progress), 14, 7) * rand(0.8, 1.2);
const ANG_CHARGE = 3.5;       // double door charge: shut BOTH doors before this runs out
const ANG_SWOOP = 2.5;        // office swoop: get the mask on within this...
const ANG_SWOOP_HOLD = 1.5;   // ...and keep it on this long
const ANG_GLARE = 4;          // doorway glare: this long to light her up...
const ANG_GLARE_LIGHT = 1.4;  // ...for this long in all
const ANG_HALO = 3;           // halo throw: seconds before it reaches the middle
const ANG_CRACK = 8;          // timeline crack: seconds to shock the cracked camera

// ---------- the run's nights (salvage.js) ----------
// Levels on the run's nights: the band at that story night's own levels, and everyone you've
// salvaged at SALVAGE_LEVEL on Night 2, SALVAGE_RISE higher each night after. Both are multiplied by
// the difficulty's `mul` (data.js).
const SALVAGE_LEVEL = 5;
const SALVAGE_RISE = 3;
const HEAD_START = 30;        // seconds of quiet at the start of a night with the Head start upgrade
const SALVAGE_HOLD = 1.5;     // seconds you hold Salvage to pick an animatronic up
// The Mendo shop: upgrades bought with salvage money, kept for the rest of the run (the owner
// named them; the prices are Claude's: the owner said "you decide").
const UPGRADES = [
  { id: 'battery', name: 'Large battery', price: 25, desc: 'Start every night with 10% more power.' },
  { id: 'collector', name: 'Collector', price: 15, desc: 'Coins found on the cameras give 1.5x tokens.' },
  { id: 'bearchange', name: 'Bear change', price: 20, desc: 'Sending animatronics away gives 1.5x tokens.' },
  { id: 'nightmode', name: 'Night mode', price: 25, desc: 'The monitor uses less power.' },
  { id: 'headstart', name: 'Head start', price: 30, desc: 'Nobody moves for the first 30 seconds of a night.' },
  { id: 'discount', name: 'Employee discount', price: 15, desc: 'Everything in the shop tab costs 10% less.' },
  { id: 'stereo', name: 'Stereo', price: 15, desc: 'Audio lures work better and reach further.' },
];
const NIGHT_MODE_MUL = 0.6;   // the monitor's power use with Night mode
const UPGRADE_MUL = 1.5;      // Collector and Bear change
// Night pay (on request, 2026-12-15: "have the amount of tokens left and power remaining also inform how
// much money you get at the end of a night"). Winning a night of the run pays $1 for every PAY_TOKENS
// tokens you didn't spend, and $1 for every PAY_POWER % of power you have left. Math.floor rounds down,
// so 7 tokens pay $3 and 38% power pays $3.
const PAY_TOKENS = 2;
const PAY_POWER = 10;
const nightPay = (tokens, power) => ({
  tokens: Math.floor(Math.max(0, tokens) / PAY_TOKENS),
  power: Math.floor(Math.max(0, power) / PAY_POWER),
});
const DISCOUNT_MUL = 0.9;     // Employee discount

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
  tfr:  { crunch: 0.4 },                           // Toy Freddy: a newer, cleaner speaker... mostly
  cpt:  { low: 300, crunch: 0.2 },                 // Cupcake.toy: a tiny desk-toy speaker
  tch:  { crunch: 0.4 },                           // Toy Chica: a newer speaker, like Toy Freddy's
  ffr:  { crunch: 0.35, echo: 0.2 },               // Funtime Freddy: a showman's mic, with a little echo
  ffx:  { crunch: 0.35, echo: 0.2 },               // Funtime Foxy: the same show system
  end:  { crunch: 0.6, hiss: 0.04 },               // Endo-01: no suit, just a bare speaker
  tbo:  { crunch: 0.4 },                           // Toy Bonnie: a newer speaker, like the other toys
  mng:  { crunch: 0.6, hiss: 0.05 },               // Mangle: a torn-up radio
  wbo:  { low: 300, high: 2800, crunch: 0.7, hiss: 0.04 },   // Withered Bonnie: no face, a busted speaker
};
