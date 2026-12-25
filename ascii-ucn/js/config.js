/* =====================================================================
   config.js: the NUMBERS that set how the game plays.

   Most balance changes happen here: how long a night lasts, how fast
   power drains, how hot the office gets, what the shop costs. Each
   character's own numbers live with that character in its chars-...js
   file, so you can tweak one character without hunting around.
   All times are in seconds.
   ===================================================================== */

// ---------- the night ----------
const HOUR_SECONDS = 45;   // one in-game hour lasts 45 real seconds (Ultimate Custom Night's own length)
const NIGHT_HOURS = 6;     // 12 AM to 6 AM
const NIGHT_LENGTH = HOUR_SECONDS * NIGHT_HOURS;   // 270 seconds = 4 and a half minutes

// ---------- levels ----------
const MIN_LEVEL = 0;
const MAX_LEVEL = 20;      // the highest level the − / + buttons reach
const LEVEL_X = 30;        // level "X": only some challenges use it (it plays like level 30)
// Keep a level between 0 and 20, except that X (30) is allowed as it is.
const clampLevel = n => n === LEVEL_X ? LEVEL_X : clamp(Math.round(Number(n) || 0), MIN_LEVEL, MAX_LEVEL);
// How a level is shown: 5 as "05", 0 as "OFF", 30 as "X".
const levelText = n => n === 0 ? 'OFF' : n === LEVEL_X ? ' X' : String(n).padStart(2, '0');

// Every level plays easier than its number (like in ASCII Nights): level 1 plays like 1, but level 20
// plays like 10.5 and X like 15.5. With up to 48 characters on at once, the real numbers would be far
// too much for a person. The custom night screen, the score and the challenges still use the real
// levels; only the rules use this one.
const LEVEL_SCALE = 0.5;
const effLevel = level => level <= 0 ? 0 : 1 + (level - 1) * LEVEL_SCALE;

// How long you get to react when something reaches you (shut a door, put the mask on...):
// 5 seconds at level 1, down to 3 at level 20.
const reactWindow = lv => byLevel(lv, 5, 3);

// Crowded nights: with more than CROWD_CALM characters on, everyone's WAITING timers run slower
// ((12 / how many are on) to the power 0.75), so even a night with everyone on can be survived.
// Reaction windows (and anything else that times YOU) always use real time.
const CROWD_CALM = 12;
// (It was the plain square root, power 0.5, until the test bot couldn't win Chaos 3 or 48/20; 0.75 slows
// the biggest nights a little more: 32 on plays at 48% speed instead of 61%, all 48 at 35%.)
const crowdPace = count => count <= CROWD_CALM ? 1 : (CROWD_CALM / count) ** 0.75;

// ---------- power ----------
// Each thing in use drains UNIT_DRAIN % per second: each shut door, the vent door, the monitor,
// the flashlight, the fan and the heater. The mask is free. Nothing drains while idle.
// (0.25 at first; lowered after the test bot ran out of power on the big challenges, like Old Friends,
// where the monitor is up for most of the night.)
const UNIT_DRAIN = 0.2;
const POWER_OUT_DELAY = [5, 13];   // at 0%: Freddy comes in somewhere between 5 and 13 seconds later

// ---------- heat ----------
// The office warms up a little all night (AMBIENT_HEAT % per second). The desk fan cools it, the
// heater warms it fast. At 100% you pass out.
const AMBIENT_HEAT = 0.5;
const FAN_COOL = 5;
const HEATER_HEAT = 1.5;   // (2.5 before the test bot: the fan running against it drained too much power)
const HOT_WARN = [70, 85];          // a heavy breath at each of these

// ---------- the vents (right side) ----------
// The controlled shock: click a vent room to place it. It winds up for VSHOCK_WINDUP seconds and
// then zaps everyone in that room back to the start of the vent. While it winds up it slows down
// crawlers nearby and pulls in anyone right next to it (each crawler has its own `shock` strength:
// Mangle feels it more, Springtrap less).
// (Nerfed on request, 2026-12-23: a longer wind-up, a longer recharge, a weaker slow and pull. It was
// 2.5 s, 5 s, 0.5 and 0.35.)
const VSHOCK_WINDUP = 3.5;
const VSHOCK_COOL = 8;              // seconds before it can be placed again
const VSHOCK_SLOW_RANGE = 2;        // how many rooms away the wind-up slows crawlers down
const VSHOCK_SLOW = 0.7;            // ...to this share of their usual speed (times their `shock`)
const VSHOCK_PULL = 0.2;            // chance a second, times their `shock`, to be pulled in from next door
// A crawler that waits behind a shut vent door instead of leaving (Mangle, like in UCN) gives up and goes
// back to the start after this long (a default).
const VENT_GIVE_UP = 8;              // (15 at first: the test bot ran out of power on busy nights)

// ---------- the ducts (left side) ----------
// The audio lure works like Five Nights at Frickbear's 3's (on request, 2026-12-24: "it being permanent
// but being moveable and having a lower chance of working"): click a duct room and the lure plays there
// until you click another room (it moves there) or the same room again (it stops). There's no time
// limit and no recharge. Every LURE_TICK seconds, each duct crawler has a chance (its `lure` times
// LURE_PULL) to be tugged one room toward it (a NEGATIVE `lure` would push it away), and a lure in a
// crawler's own room holds it there (see crawl in game.js); neither works at an office vent.
// (It used to play for 4 seconds with a 2-second recharge, and tug at 0.15: now it never stops, so the
// tug is weaker.)
const LURE_TICK = 0.25;
const LURE_PULL = 0.05;
// A lure in a crawler's own room holds it: each move it would make is skipped with a chance of its
// `lure` times LURE_HOLD (JJ at 1 is held 60% of the time, Toy Bonnie 48%, BB 15%).
const LURE_HOLD = 0.6;
// While the heater is HELD, it pushes every duct crawler that feels it one room back every HEATER_STEP
// seconds, except one that has already reached an office vent (like Frickbears).
const HEATER_STEP = 2;     // (2.5 before the test bot)
// A crawler at an office vent climbs in and gets you after this long (neither the lure nor the heater
// can reach it there, like Frickbears).
const ductWindow = lv => byLevel(lv, 3, 2);

// ---------- the controlled shock on the cameras ----------
// The SHOCK button zaps the camera you're looking at (Endo-01, Circus Baby, Glamrock Freddy).
const SHOCK_COOL = 1.5;

// ---------- Fazcoins and the shop ----------
// (9 and 14 at first; more coins after the test bot showed Rockstar Bonnie's 30-coin guitar at level 20
// couldn't be afforded on a night with nobody else to fend off.)
const COIN_EVERY = 6.5;             // a coin turns up on a random camera about this often...
const COIN_STAY = 20;               // ...and stays this long
const COINS_ON_CAMS = 4;            // at most this many at once (3 before the test bot)
// Every price went up 1.5 times (rounded up) on request (2026-12-23), when the GAMES tab started paying
// a coin per point: they were 15, 5, 18 and 25 (and the guitar 10 to 30). Then up 1.5 times again on
// request ("increase the price of everything"), after the games' long-run bonus: from 23, 8, 27 and 38
// (and the guitar 15 to 45).
// The death coin went from 3 a night to 1 on request (2026-12-23), when the Mimic Ball came in.
const SHOP = {
  death:    { cost: 35, stock: 1 },                 // takes one character out for the night
  battery:  { cost: 12, stock: 5, power: 10 },      // +10% power
  beartrap: { cost: 41, stock: 1 },                 // an extra life
  faster:   { cost: 57, stock: 2, boost: 0.5 },     // time runs 50% faster for the rest of the night
  mimic:    { stock: 1 },                           // the Mimic Ball: a copy of the last item (priceOf in game.js)
};
// The Mimic Ball costs this many times the price of the item it copies (like Five Nights at Frickbear's 3).
const MIMIC_BALL_MARKUP = 1.5;
// The items' names, for messages.
const SHOP_NAMES = { death: 'Death coin', battery: 'Battery pack', beartrap: 'Beartrap', faster: 'Time faster' };
// Rockstar Bonnie's guitar costs this much at level 1 and at level 20 (guitarBase in game.js).
const GUITAR_PRICE = [23, 68];

// ---------- captions ----------
const CAPTION_TIME = 4;             // a caption stays this many seconds

// ---------- score ----------
// Tonight's score is the sum of the levels (X counts as 30). SP versions add nothing.

// ---------- Draft night (run.js) ----------
// A roguelite mode, like the owner's ASCII FNAF: Draft Night (on request, 2026-12-24: "add a draft
// night mode to this game, don't add anyone [new]"). A run is several nights in a row: before each
// night you take any of 5 cards, and whoever you take stays for the rest of the run. Each character
// has a RARITY (RARITY_OF in run.js) that says how many points it's worth; win the run by surviving a
// night with a lineup worth the difficulty's goal. The owner's choices: rarity per character, Draft
// Night's rules, and the difficulty also sets the level everyone plays at; a shop between nights.
// The rarities: points each, and how likely a card is to be that rarity (out of 100).
const RARITIES = {
  common:    { name: 'Common',    points: 5,  weight: 40 },
  uncommon:  { name: 'Uncommon',  points: 10, weight: 27 },
  rare:      { name: 'Rare',      points: 20, weight: 18 },
  epic:      { name: 'Epic',      points: 35, weight: 10 },
  legendary: { name: 'Legendary', points: 50, weight: 5 },
};
const RARITY_ORDER = Object.keys(RARITIES);
// The difficulties: the points goal, and the level everyone in the lineup plays at.
const RUN_DIFFS = {
  easy:      { name: 'Easy',      goal: 100, level: 5 },
  normal:    { name: 'Normal',    goal: 150, level: 10 },
  hard:      { name: 'Hard',      goal: 250, level: 15 },
  nightmare: { name: 'Nightmare', goal: 400, level: 20 },
};
const RUN_DIFF_ORDER = Object.keys(RUN_DIFFS);
const OFFER_SIZE = 5;                // cards before each night
const START_LIVES = 3, MAX_LIVES = 5;
// A survived night pays Paychecks ($) for the shop between nights: PAY_BASE, plus 1 for every
// PAY_POINTS points in the lineup, plus 1 for every POWER_PER_COIN % of power left, plus every Fazcoin
// still in your pocket. (A lost night pays nothing.)
const PAY_BASE = 5, PAY_POINTS = 25, POWER_PER_COIN = 5;
// The shop between nights (Draft Night's, trimmed). `once`: once per pick screen; `upgrade`: bought once,
// lasts the rest of the run; `step`: the price goes up this much each time on the same pick screen.
const RUN_SHOP = {
  life:      { name: 'Extra life',       price: 40, desc: `One more life (up to ${MAX_LIVES})` },
  reroll:    { name: 'Reroll',           price: 6, step: 3, desc: 'New cards (the ones you took go back)' },
  pocket:    { name: 'Pocket coins',     price: 8, once: true, desc: 'Start the next night with 10 Fazcoins' },
  freeDeath: { name: 'Free death coin',  price: 12, once: true, desc: 'Next night\'s death coin costs nothing' },
  saver:     { name: 'Power saver',      price: 30, upgrade: true, desc: 'Everything uses 15% less power' },
  coolFan:   { name: 'Cool fan',         price: 25, upgrade: true, desc: 'The office heats up 20% slower' },
  finder:    { name: 'Coin finder',      price: 25, upgrade: true, desc: 'Coins turn up on the cameras more often' },
  backup:    { name: 'Backup generator', price: 40, upgrade: true, desc: 'The first power-out each night puts the power back to 15%' },
};
const POCKET_COINS = 10, SAVER_DRAIN = 0.85, COOL_HEAT = 0.8, FINDER_WAIT = 0.6, BACKUP_POWER = 15;
