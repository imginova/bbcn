/* =====================================================================
   config.js: the tuning numbers. MOST BALANCE CHANGES HAPPEN HERE.

   Units: positions are in "world pixels" (one pixel of the pixel art).
   Time is in frames: the game runs at 60 frames per second, so 60
   frames = 1 second. Speeds are pixels per frame.

   The world: x = 0 is the middle of the stage, y = 0 is the top of the
   main platform, and y gets BIGGER going DOWN (that's how screens count).
   ===================================================================== */

// The view is 384 x 216 world pixels at normal zoom (16:9, a bit wider than a GBA screen).
const VIEW_W = 384;
const VIEW_H = 216;
// The canvas is drawn 3 times bigger than the view, so pixel art stays sharp when the camera zooms.
const RES = 3;
const FPS = 60;

// Camera zoom limits: 1 shows the whole stage, 2 is a close-up.
const ZOOM_MIN = 1;
const ZOOM_MAX = 2;

/* ----- Knockback -----
   This follows Super Smash Bros. Ultimate's formula (from SmashWiki), so the
   damage numbers in the fighter files can be copied from SmashWiki:
     kb = ((p/10 + p*d/20) * 200/(weight+100) * 1.4 + 18) * kbg/100 + bkb
   p = the target's damage % after the hit, d = the hit's damage,
   kbg = "knockback growth" (how much % matters), bkb = "base knockback".
   Ultimate measures in its own units; one Ultimate unit is about 1.4 of our pixels. */
const KB_SPEED = 0.03 * 1.4;   // launch speed (px/frame) per point of knockback
const KB_DECAY = 0.051 * 1.4;  // how fast launch speed wears off (px/frame each frame)
const HITSTUN = 0.4;           // frames of hitstun per point of knockback
const TUMBLE_KB = 80;          // knockback above this sends you tumbling
const SAKURAI_ANGLE = 38;      // angle 361 means "38 degrees in the air, low on the ground"

// Hitlag ("hitstop"): both fighters freeze for a moment when a hit lands, so it feels heavy.
const hitlagFor = dmg => Math.min(20, Math.floor(dmg * 0.45 + 4));

/* ----- Shields and dodges ----- */
const SHIELD_MAX = 50;
const SHIELD_DRAIN = 0.13;      // per frame while held
const SHIELD_REGEN = 0.08;      // per frame while not held
const SHIELD_DMG = 1.19;        // shield loses this much per point of damage
const SHIELD_BREAK_STUN = 240;  // frames of dizziness after a shield break
const SHIELD_DROP = 8;          // frames to put the shield down
const SPOT_DODGE = { len: 24, intang: [3, 16] };
const ROLL = { len: 30, intang: [4, 17], speed: 2.1 };
const AIR_DODGE = { len: 36, intang: [3, 26], speed: 3.2 };

/* ----- Ledges ----- */
const LEDGE_REACH_X = 14;      // how close (sideways) you must be to grab a ledge
const LEDGE_REACH_Y = 30;      // how far below the ledge top your feet can be
const LEDGE_HANG = 300;        // frames before you let go on your own
const LEDGE_INTANG = 40;       // invincible frames after grabbing a ledge
const LEDGE_REGRAB = 40;       // frames before you can grab a ledge again after letting go

/* ----- Grabs ----- */
const GRAB_HOLD = pct => 70 + pct * 0.8;   // frames before the grabbed fighter breaks free

/* ----- Smash attacks ----- */
const SMASH_CHARGE = 60;       // frames of charge at most
const SMASH_CHARGE_MUL = 0.4;  // a full charge does 40% more damage

/* ----- Stocks, time, respawn ----- */
const RESPAWN_WAIT = 60;       // frames between a KO and coming back
const RESPAWN_PLATFORM = 240;  // frames you can stand on the respawn platform
const RESPAWN_INVULN = 120;    // invincible frames after leaving it

/* ----- Landing lag ----- */
const LAND_LAG = 4;            // normal landing
const HELPLESS_LAND = 12;      // landing after an up special that leaves you helpless
const KNOCKDOWN = 26;          // lying on the floor after landing from a tumble

/* ----- Status effects (poison, burn, slow, stun) ----- */
const POISON_TICK = 30;        // poison and burn deal damage every half second
const SLOW_MUL = 0.6;          // slowed fighters move at 60% speed

/* ----- Smash Ball ----- */
const BALL_WAIT = [900, 1800]; // frames before a Smash Ball appears (15 to 30 s)
const BALL_HP = 14;            // damage it takes to break
const BALL_SPEED = 0.7;

/* ----- CPU levels -----
   Index 1 to 9. react: frames before it notices something; shield: chance
   to block an attack it sees coming; aggro: how keen it is to attack;
   smart: chance to pick the BEST move rather than any move that reaches. */
const CPU_LEVELS = [null,
  { react: 34, shield: 0.02, aggro: 0.25, smart: 0.10, edge: 0.0 },
  { react: 28, shield: 0.06, aggro: 0.35, smart: 0.20, edge: 0.0 },
  { react: 24, shield: 0.10, aggro: 0.45, smart: 0.30, edge: 0.1 },
  { react: 20, shield: 0.15, aggro: 0.55, smart: 0.45, edge: 0.2 },
  { react: 16, shield: 0.22, aggro: 0.65, smart: 0.55, edge: 0.3 },
  { react: 13, shield: 0.30, aggro: 0.72, smart: 0.65, edge: 0.45 },
  { react: 10, shield: 0.38, aggro: 0.80, smart: 0.75, edge: 0.6 },
  { react: 8,  shield: 0.46, aggro: 0.88, smart: 0.85, edge: 0.75 },
  { react: 5,  shield: 0.55, aggro: 0.95, smart: 0.95, edge: 0.9 },
];

// Player slot colors (P1 red, P2 blue, P3 yellow, P4 green, like Smash).
const SLOT_COLORS = ['#ff4d5e', '#4d8cff', '#ffcc33', '#45d16b'];

// How loud the stage music is compared with the sound effects (1 = as loud).
const MUSIC_VOLUME = 0.55;
