/* =====================================================================
   registry.js: the list of fighters and stages, and HOW TO WRITE ONE.

   Each fighter lives in its own file in js/fighters/ and each stage in
   js/stages/. Those files call addFighter({...}) or addStage({...}),
   which put them in the FIGHTERS and STAGES lists below. The rest of the
   game reads only these lists, so adding a fighter never means editing
   the engine. (Remember to add the new <script> line to index.html.)

   ---------------------------------------------------------------------
   A FIGHTER:  addFighter({
     id: 'mario', name: 'Mario', series: 'Super Mario',
     stage: 'mushroom',           // the id of its home stage
     order: 1,                    // position on the select screen
     stats: {                     // see FIGHTER_DEFAULTS below for every stat
       weight: 98, walk: 1.1, run: 1.8, air: 1.25, ... },
     palette: { o: '#101018', r: '#e8202a', ... },   // letter -> color
     alts: [ {}, { r: '#2a50e8' }, ... ],            // colour swaps (changes to the palette)
     sprites: { idle: [...rows], walk1: [...], ... }, // every picture, by name
     anims: { idle: ['idle', 'idle2'], ... },        // which sprites loop for each basic state
     portrait: [...rows],         // a head picture for menus and the damage display
     moves: { jab: {...}, ... },  // the moveset (see MOVES below)
     passive(me) {},              // optional: runs every frame (e.g. Gliscor's Poison Heal)
     duo: { ... },                // optional: a second fighter that follows (Tan & Tanner)
   })

   BASIC SPRITES the engine needs (a missing one falls back to 'idle'):
     idle idle2, walk1 walk2 walk3 walk4, run1 run2 run3 run4, jump, fall,
     crouch, land, hurt, tumble, down (lying on the floor), helpless,
     ledge (hanging, hands up at the top of the picture), shield (crouched behind
     the bubble), dodge, grab (arms out), held (being grabbed), dizzy, taunt.
     Plus any poses your moves use. Draw every fighter FACING RIGHT, feet on
     the bottom row, body centred, ~22-34 pixels tall. Keep every body pose
     the same width so the body doesn't jump around between poses.

   anims: lists of sprite names for looping states, played at `animSpeed`
     frames per picture: { idle: ['idle','idle2'], walk: [...], run: [...] }.

   ---------------------------------------------------------------------
   MOVES. Slot names (all are expected):
     jab (and jab2, jab3... chained with `next`), ftilt, utilt, dtilt, dash,
     fsmash, usmash, dsmash, nair, fair, bair, uair, dair,
     grab, pummel, fthrow, bthrow, uthrow, dthrow,
     nspec, sspec, uspec, dspec (an air version can be given as nspecAir etc.),
     getup (the ledge get-up attack), final (the Final Smash), taunt.

   A move:  {
     len: 30,                           // total length in frames
     pose: [[0, 'fsmash1'], [12, 'fsmash2'], [24, 'idle']],  // from frame N show this sprite
     hits: [                            // hitboxes (circles)
       { f: [12, 14], x: 16, y: -14, r: 8,      // active frames, position and radius
         dmg: 17.8, ang: 361, bkb: 25, kbg: 100, // damage %, launch angle, knockback
         id: 0 },                        // hitboxes with the same id hit a fighter once per move
     ],
       x is FORWARD from the feet (the way the fighter faces), y is UP as a
       NEGATIVE number (y: -14 = 14 pixels above the feet).
       ang in degrees: 0 = straight forward, 45 = up and forward, 90 = up,
       135 = up and backward, 270 = straight down (a "spike"), 361 = the
       Sakurai angle (about 38 degrees, flatter on the ground).
       Damage and knockback numbers can come straight from SmashWiki's tables.
       Optional hitbox fields: wkb (set knockback: the same no matter the %),
       status: ['poison', 180] (also 'burn', 'slow', 'stun'), shieldDmg (extra),
       noShield (unblockable), hitlag (multiplier), sfx ('fire'), fx ('fire' | 'spark' | 'zap' | 'coin').
     next: 'jab2', nextWin: [6, 18],   // pressing Attack in this window chains into jab2
     rapid: 'jab3',                     // holding Attack loops this move (rapid jabs)
     iasa: 26,                          // from this frame other actions can interrupt it
     vel: [[0, { vx: 2 }], [10, { vx: 0, vy: -3 }]],  // set speed at frame N (vx forward)
         add: true adds instead of setting; vx or vy can be left out to keep it.
     air: true,                         // an aerial (gravity and drift still apply)
     drift: 0.5,                        // how much you can steer in the air during it (1 = normal)
     noGravity: [0, 20],                // frames with no gravity (hovering)
     land: 9,                           // landing lag if you land during it
     landInto: 'dspecLand',             // OR switch to this move when landing
     helpless: true,                    // you can't act until you land or grab a ledge after it
     smash: true, chargeAt: 6,          // smash attacks: hold Attack to charge at frame 6
     intang: [5, 10],                   // invincible frames
     armor: [3, 12, 10],                // frames where hits up to 10% don't stagger you
     counter: { f: [4, 24], then: 'dspecHit' },   // get hit in these frames -> do 'dspecHit'
     reflect: { f: [4, 14], x: 12, y: -14, r: 12 },  // turns projectiles around
     grab: { f: [7, 8], x: 14, y: -12, r: 8 },   // a grab box (grab moves only)
     throw: { f: 12, dmg: 8, ang: 45, bkb: 60, kbg: 60, back: false },  // throws only
     proj: [[16, { ...a projectile, see PROJECTILES }]],
     sfx: [[3, 'swing']],               // sounds at frame N
     edgeStop: true,                    // stops at ledges (default for ground moves)
     ai: { use: 'attack' },             // how CPUs use it: 'attack' (default), 'projectile',
                                        // 'recover' (up specials), 'counter', 'buff', 'never';
                                        // range: 150 (projectiles: how far away to use it)
     // Hooks: small functions for anything special. `me` is the fighter.
     start(me) {}, tick(me, f) {}, hit(me, target, h) {}, end(me) {},
     draw(ctx, me, f) {},               // extra drawing (a fireball trail, a speech bubble)
   }

   Things hooks can use: me.x, me.y (feet), me.vx, me.vy, me.face (1 right,
   -1 left), me.dmg, me.air (in the air?), me.vars (your own storage),
   me.in (the controls: in.x, in.y from -1 to 1, in.attack, in.special...),
   me.mf (frame of the current move), me.nextHitMul (multiplies the next hit
   you land, then resets), me.partner, me.leader.
   Engine functions: doMove(me, 'name'), spawnProjectile(me, spec),
   hitFighter(target, hitbox, fromX, attacker), applyStatus(target, 'stun', 60),
   spawnFx(type, x, y, opts), say(me, 'LET\'S GO GAMBLING!', 60),
   heal(me, 10), opponents(me), shake(amount), sfx.play('coin').

   ---------------------------------------------------------------------
   PROJECTILES: spawnProjectile(me, {
     x: 14, y: -16,              // start, relative to the feet (x forward)
     vx: 3, vy: 0, grav: 0.2,    // speed (vx forward) and gravity
     life: 90, r: 5,             // frames before it vanishes, hit radius
     dmg: 5, ang: 361, bkb: 20, kbg: 30,   // the hit (same fields as a hitbox)
     sprite: 'fireball', frames: ['fireball', 'fireball2'],  // from the fighter's sprites
     bounce: 2.6,                // bounces off the floor at this speed
     pierce: false, reflectable: true, maxHits: 1,
     tick(p) {}, hitHook(p, target) {}, draw(ctx, p) {} })

   ---------------------------------------------------------------------
   A STAGE:  addStage({
     id: 'mushroom', name: 'Mushroom Kingdom', series: 'Super Mario', fighter: 'mario',
     platforms: [ { x: -120, y: 0, w: 240, h: 60, ledge: true },   // solid ground
                  { x: -80, y: -48, w: 56, soft: true } ],          // soft: jump through it
     blast: { l: -340, r: 340, t: -280, b: 200 },   // fly past these and you're KO'd
     cam: { l: -260, r: 260, t: -190, b: 110 },     // the camera stays inside this
     spawns: [[-70, 0], [70, 0], [-30, -48], [30, -48]],
     respawn: [0, -120],
     music: { bpm: 140, lead: '...', bass: '...', drums: '...' },
     drawBack(ctx, cam) {},      // the background, drawn in SCREEN pixels (384 x 216)
     drawStage(ctx) {},          // the platforms, drawn in WORLD pixels
     drawFront(ctx) {},          // optional, drawn over the fighters
     update(t) {},               // optional: moving platforms, hazards (t = frame count)
     thumb(ctx) {}               // optional: a 96 x 54 picture for the menu
   })
   A moving platform: give it update code that changes p.x / p.y; fighters
   standing on it are carried along. Hazards can call hitFighter(...).
   ===================================================================== */

const FIGHTERS = {};
const STAGES = {};

// Every stat a fighter can set, with the value used if it doesn't.
// These are Smash Ultimate's numbers (SmashWiki) times 1.4, because one Ultimate
// unit is about 1.4 of our pixels; so a fighter's real stats can be copied over.
const FIGHTER_DEFAULTS = {
  weight: 95,        // heavier = flies less far (Smash Ultimate weights: 62 to 135)
  w: 14, h: 24,      // the hurtbox (the body you can hit), in pixels
  walk: 1.5,         // walking speed
  run: 2.4,          // running speed
  dashFrames: 10,    // length of the initial dash
  traction: 0.14,    // how fast you stop on the ground
  air: 1.6,          // top speed in the air
  airAcc: 0.1,       // how fast you speed up in the air
  airFric: 0.02,     // how fast you slow down in the air
  gravity: 0.13,
  fall: 2.2,         // top falling speed
  fastFall: 3.5,     // falling speed while fast-falling (tap down in the air)
  jump: 3.4,         // full jump strength (about 48 pixels high)
  shortHop: 2.3,     // short hop (tap jump; about 22 pixels high)
  djump: 3.3,        // double jump strength
  jumps: 2,          // jumps in total (ground jump + air jumps)
  jumpSquat: 3,      // frames of crouch before a jump leaves the ground
  glide: false,      // { fall: 0.6, speed: 2.2 }: hold jump while falling after your jumps to glide
  animSpeed: 8,      // frames per picture in looping animations
};

function addFighter(def) {
  def.stats = Object.assign({}, FIGHTER_DEFAULTS, def.stats);
  def.alts = def.alts && def.alts.length ? def.alts : [{}];
  def.anims = def.anims || {};
  def.moves = def.moves || {};
  FIGHTERS[def.id] = def;
}

function addStage(def) {
  STAGES[def.id] = def;
}

// The fighters in select-screen order.
const fighterList = () => Object.values(FIGHTERS).sort((a, b) => (a.order || 99) - (b.order || 99));
const stageList = () => Object.values(STAGES).sort((a, b) => {
  const fa = FIGHTERS[a.fighter], fb = FIGHTERS[b.fighter];
  return ((fa && fa.order) || 99) - ((fb && fb.order) || 99);
});

// The palette for a fighter's colour swap number `alt` (built once and kept,
// so the sprite cache in sprites.js recognises it).
function altPalette(def, alt) {
  def._pals = def._pals || [];
  if (!def._pals[alt]) def._pals[alt] = Object.assign({}, def.palette, def.alts[alt % def.alts.length]);
  return def._pals[alt];
}
