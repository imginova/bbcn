/* =====================================================================
   chars-fnaf1.js: the characters from Five Nights at Freddy's 1:
   Freddy, Bonnie, Chica, Foxy, Golden Freddy, Phone Guy and Endo-01.

   Each one is a defChar({...}) (see the top of game.js for what every
   part means): its looks, its rules, and how it's drawn.

   The walkers (Freddy, Bonnie and Chica) share the helpers just below:
   they walk a route of camera rooms to a door, one room per move.
   ===================================================================== */

// ---------- walkers: shared by Freddy, Bonnie and Chica ----------
const BONK_DELAY = 0.5;   // after you shut the door on a walker, the BONK comes this much later

// Start a walker on the first room of a route. `routes` is { L: [...rooms], R: [...rooms] }: it walks
// that list of rooms and then reaches that door.
function walkStart(me, routes) {
  me.side = pick(Object.keys(routes));
  me.route = routes[me.side];
  me.step = 0;            // which room of the route it's in (route.length = in the doorway)
  me.moveT = 0;
  me.doorT = 0;           // how long it has stood in the open doorway
  me.bonkT = 0;           // how long the door has been shut on it
}
// Move a walker. `every` is the seconds between move chances; `pitch` its footstep.
// Returns true when it gave up at a shut door (so the caller can do something after, like Chica's cupcake).
function walk(me, dt, routes, every, pitch) {
  const atDoor = me.step >= me.route.length;
  if (!atDoor) {
    me.moveT += dt * G.pace;
    if (me.moveT < every) return false;
    me.moveT = 0;
    if (!chance(me)) return false;
    me.step++;
    dirty = true;
    if (me.step >= me.route.length) sfx.arrive(me.side, pitch * 1.2);
    else sfx.step(me.step / me.route.length, me.side, pitch);
    return false;
  }
  // In the doorway: shut the door within the reaction window, and keep it shut until the BONK.
  if (doorShut(me.side)) {
    me.bonkT += dt;
    if (me.bonkT >= BONK_DELAY) {
      sfx.bonk(me.side);
      fended(me);
      walkStart(me, routes);
      dirty = true;
      return true;
    }
    return false;
  }
  if (me.bonkT > 0) { lose(me); return false; }   // you opened the door before the BONK
  me.doorT += dt;
  if (me.doorT > reactWindow(me.lv)) lose(me);
  return false;
}
// Where a walker is: the camera room it's in, or null in the doorway.
const walkRoom = me => me.step < me.route.length ? me.route[me.step] : null;
const inDoorway = (me, side) => me.step >= me.route.length && me.side === side;

// ---------- Freddy ----------
const FREDDY_ROUTES = { L: ['stage', 'dining', 'whall'], R: ['stage', 'dining', 'ehall'] };
const FREDDY_EVERY = 7;
const FREDDY_SLOTS = { stage: [4, 8], dining: [5, 12], whall: [5, 30], ehall: [5, 18] };
defChar({
  id: 'fre', name: 'Freddy', game: 'FNAF 1', color: '#c98a4b',
  stats: lv => [['Moves', `a ${pct(lv / 20)} chance every ${secs(FREDDY_EVERY)}`], ['Rooms to your door', 'Stage, Dining, a hall (3 moves)'], ['Time to shut the door', secs(reactWindow(lv))], ['Keep it shut until the BONK', secs(BONK_DELAY)]],
  icon: [' [_] ', '(o^o)', ' >=< '], iconAccent: [' xxx', ' b b', ' xxx'],
  where: 'Either door',
  desc: 'Walks from the stage through the Dining area and down the West or East hall to that door. When he\'s in the doorway, shut the door and keep it shut until you hear the BONK (it comes quickly); open it too soon and he gets in.',
  line: 'You can\'t hide from a bear in his own pizzeria.',
  art: {
    cam: accent(art(String.raw`
 [_]
(o^o)
 >=<`), String.raw`
 xxx
 b b
 xxx`),
    // 9 wide, so it fits inside the doorway's frame.
    door: accent(art(String.raw`
  [___]
 _|___|_
/       \
| O   O |
|   ^   |
| \___/ |
 \_____/
   >=<`), String.raw`
  xxxxx
 xxxxxxx

  b   b



   xxx`),
  },
  scare: accent(art(String.raw`
        _______
       |       |
     __|_______|__
  .-.             .-.
 (   )  _______  (   )
  '-'  /       \  '-'
      |  O   O  |
      |    ^    |
      |  .___.  |
      |  |vvv|  |
       \ '---' /
        \_____/
          >=<`), String.raw`
        xxxxxxx
       xxxxxxxxx
     xxxxxxxxxxxxx



         b   b





          xxx`),
  init(me) { walkStart(me, FREDDY_ROUTES); },
  update(me, dt) { walk(me, dt, FREDDY_ROUTES, FREDDY_EVERY, 80); },
  cam(me, room, g) {
    if (walkRoom(me) === room) sprite(g, ...FREDDY_SLOTS[room], look(me, me.def.art.cam, 'cam'), charCls(me));
  },
  door(me, side, g) {
    if (inDoorway(me, side) && !doorShut(side)) sprite(g, 3, 1, look(me, me.def.art.door), charCls(me));
  },
});

// ---------- Bonnie ----------
// Bonnie's speed depends on the office heat: BONNIE_COLD times Freddy's speed when it's cold, up to
// BONNIE_HOT times when it's as hot as it gets.
const BONNIE_ROUTES = { L: ['stage', 'dining', 'back', 'whall'] };
const BONNIE_COLD = 0.75, BONNIE_HOT = 2;
const BONNIE_SLOTS = { stage: [4, 17], dining: [5, 18], back: [5, 21], whall: [5, 24] };
defChar({
  id: 'bon', name: 'Bonnie', game: 'FNAF 1', color: '#8f86ff',
  stats: lv => [['Moves', `a ${pct(lv / 20)} chance every ${secs(FREDDY_EVERY / BONNIE_HOT)} (hot) to ${secs(FREDDY_EVERY / BONNIE_COLD)} (cold)`], ['Rooms to your door', '4 moves'], ['Time to shut the door', secs(reactWindow(lv))]],
  icon: ['|\\ /|', '(o o)', ' >=< '], iconAccent: ['', ' p p', ' rrr'],
  where: 'Left door',
  desc: 'Walks from the stage through the Dining area, Backstage and the West hall to the left door. Shut it on him and he goes back. He\'s slower when the office is cold, and up to twice as fast as Freddy and Chica when it\'s hot.',
  line: 'Did you really think a door would keep me out all night?',
  art: {
    cam: accent(art(String.raw`
/\ /\
(o o)
 >w<`), String.raw`

 p p`),
    door: accent(art(String.raw`
 /\  /\
|  ||  |
|  ||  |
/      \
| O  O |
|  ww  |
|\/\/\/|
 \____/
  >==<`), String.raw`




  p  p



  rrrr`),
  },
  scare: accent(art(String.raw`
     /\         /\
    |  |       |  |
    |  |       |  |
    |  |       |  |
     \  \_____/  /
     /           \
    |   O     O   |
    |      w      |
    |  |\/\/\/\|  |
    |  |/\/\/\/|  |
     \___________/
          >==<`), String.raw`






        p     p




          rrrr`),
  init(me) { walkStart(me, BONNIE_ROUTES); },
  update(me, dt) {
    const speed = BONNIE_COLD + (BONNIE_HOT - BONNIE_COLD) * heatFrac();
    walk(me, dt, BONNIE_ROUTES, FREDDY_EVERY / speed, 120);
  },
  cam(me, room, g) {
    if (walkRoom(me) === room) sprite(g, ...BONNIE_SLOTS[room], look(me, me.def.art.cam, 'cam'), charCls(me));
  },
  door(me, side, g) {
    if (inDoorway(me, side) && !doorShut(side)) sprite(g, 3, 2, look(me, me.def.art.door), charCls(me));
  },
});

// ---------- Chica (and her cupcake) ----------
// After you shut the door on her, her cupcake sneaks into the office and hides; click it before
// cupcakeTime runs out. Only Chica gives a coin, not the cupcake, and the Mimic only copies Chica.
const CHICA_ROUTES = { R: ['stage', 'dining', 'kitchen', 'ehall'] };
const CHICA_SLOTS = { stage: [4, 26], dining: [5, 24], kitchen: [7, 14], ehall: [4, 8] };
const cupcakeTime = lv => byLevel(lv, 6, 4);
// Where the cupcake can hide in the office: [row, column] of its top left (it's 3 wide).
const CUPCAKE_SPOTS = [[5, 2], [5, 31], [4, 8], [13, 10], [12, 33], [8, 33]];   // spots nobody else draws on
defChar({
  id: 'chi', name: 'Chica', game: 'FNAF 1', color: '#f2ee6b',
  stats: lv => [['Moves', `a ${pct(lv / 20)} chance every ${secs(FREDDY_EVERY)}`], ['Rooms to your door', '4 moves'], ['Time to shut the door', secs(reactWindow(lv))], ['Time to find her cupcake', `${secs(cupcakeTime(lv))} (monitor down)`]],
  layer: 7,   // drawn late, so her cupcake in the office is never hidden under someone else
  icon: [' \\|/ ', '(o>o)', '|EAT|'], iconAccent: ['', ' vov'],
  where: 'Right door, then her cupcake',
  desc: 'Walks from the stage through the Dining area, the Kitchen and the East hall to the right door. Shut it on her and she goes back, but her cupcake {^} sneaks into your office (listen for its giggle) and hides: find it and click it quickly, or it gets you. Its time only runs while the monitor is down.',
  line: 'You didn\'t save me a single slice.',
  art: {
    cam: accent(art(String.raw`
 \|/
(o>o)
|EAT|`), String.raw`

 vov`),
    door: accent(art(String.raw`
   \|/
 .-----.
/ O   O \
|   /\  |
|   \/  |
 \_____/
|LET'S  |
| EAT!!!|
'-------'`), String.raw`


  v   v
    oo
    oo`),
  },
  scare: accent(art(String.raw`
       \ | /
     .-------.
    /  O   O  \
   |    /\     |
   |    \/     |
    \  _____  /
     '-------'
   |LET'S EAT!!!|
   '------------'`), String.raw`


       v   v
        oo
        oo`),
  init(me) { walkStart(me, CHICA_ROUTES); me.cup = null; },
  update(me, dt) {
    if (walk(me, dt, CHICA_ROUTES, FREDDY_EVERY, 160) && !me.mimic) {
      // The cupcake gets in (a squeaky giggle) and hides somewhere in the office.
      const [r, c] = pick(CUPCAKE_SPOTS);
      me.cup = { r, c, t: cupcakeTime(me.lv) };
      sfx.tone(1400, 0.1, { type: 'triangle', vol: 0.15, slide: 400, delay: 0.5 });
      sfx.tone(1800, 0.1, { type: 'triangle', vol: 0.12, slide: 300, delay: 0.62 });
    }
    // The cupcake's clock only runs while you can see the office (monitor down): its giggle tells you
    // it's in, and you get the whole time to find it once you look. (A default, like ASCII Nights'
    // cupcakes.)
    if (me.cup) {
      if (!G.cam) me.cup.t -= dt;
      if (me.cup.t <= 0) lose(me, { what: 'Chica\'s cupcake' });
    }
  },
  cam(me, room, g) {
    if (walkRoom(me) === room) sprite(g, ...CHICA_SLOTS[room], look(me, me.def.art.cam, 'cam'), charCls(me));
  },
  door(me, side, g) {
    if (inDoorway(me, side) && !doorShut(side)) sprite(g, 3, 1, look(me, me.def.art.door), charCls(me));
  },
  office(me, g) {
    if (me.cup) write(g, me.cup.r, me.cup.c, '{^}', 'c-chi cupcake ' + hit(me, 'cup'));
  },
  press(me, tagName) {
    if (tagName === 'cup' && me.cup) {
      me.cup = null;
      sfx.tone(500, 0.08, { type: 'sine', vol: 0.3, slide: 700 });
      dirty = true;
    }
  },
});

// ---------- Foxy ----------
// He gets ready in Pirate Cove (CAM 3) in stages while you don't check on him. Watching CAM 3 holds
// him back, and so does lowering the monitor while it's on CAM 3 (for FOXY_STALL seconds). After the
// last stage he runs at the left door.
const FOXY_EVERY = 5;
const FOXY_STALL = 4;
const foxyRun = lv => byLevel(lv, 3.5, 2.5);
const FOXY_COST = 5;            // % power when he slams into the shut door
defChar({
  id: 'fox', name: 'Foxy', game: 'FNAF 1', color: '#e2483a',
  stats: lv => [['Gets ready', `a ${pct(lv / 20)} chance every ${secs(FOXY_EVERY)}, 3 stages`], ['Held back after CAM 3', secs(FOXY_STALL)], ['His run lasts', secs(foxyRun(lv))], ['Power lost when he hits the door', FOXY_COST + '%']],
  icon: ['/\\_/\\', '(o o)', 'J\\vv/'], iconAccent: ['', ' y y', '  kk'],
  where: 'Left door (from Pirate Cove)',
  desc: 'Gets ready in Pirate Cove (CAM 3) if you don\'t check on him enough: watching CAM 3, or lowering the monitor while it\'s on CAM 3, holds him back. Then he runs at the left door: shut it before the running stops. He slams into it (5% power) and goes back. The Mimic\'s Foxy just runs after a while, with no holding back.',
  line: 'Ye should\'ve kept yer eye on the cove, matey!',
  art: {
    peek: art(String.raw`
 /\
(o|
 \|`),
    half: art(String.raw`
  /\_/\
 (o  o )
 |  ^  |
 |/\/\/|`),
    run: art(String.raw`
 /\_/\
(o  o)>
 /|  |\ `),
    door: accent(art(String.raw`
/\    /\
| \__/ |
|(o) o |
|  /\  |
||\/\/||
 \/\/\/
J \__/`), String.raw`


  y  y`),
  },
  scare: accent(art(String.raw`
   /\               /\
  /  \_____________/  \
  |                   |
  |   ( o )   ( o )   |
  |         /\        |
  |   |\/\/\/\/\/\|   |
   \  |/\/\/\/\/\/|  /
J__ \_____________/`), String.raw`



        y       y

       kkkkkkkkkkk
       kkkkkkkkkkk`),
  init(me) {
    me.stage = 0;
    me.t = me.mimic ? waitFor(me) : 0;
    me.stallUntil = 0;
    me.run = 0;          // seconds of running left (0 = not running)
    me.stepT = 0;
  },
  update(me, dt) {
    if (me.run > 0) {
      me.run -= dt;
      me.stepT -= dt;
      if (me.stepT <= 0) { me.stepT = 0.22; sfx.runStep('L', 1 - me.run / foxyRun(me.lv)); }
      if (me.run <= 0) {
        if (doorShut('L')) { sfx.bang('L'); drain(FOXY_COST); fended(me); me.stage = 0; me.t = 0; }
        else lose(me);
      }
      dirty = true;
      return;
    }
    if (me.mimic) {   // the Mimic's Foxy: no cove, it just runs after a moment
      me.t -= dt;
      if (me.t <= 0) startFoxyRun(me);
      return;
    }
    if (viewing('cove') || G.real < me.stallUntil) return;   // being watched: he holds still
    me.t += dt * G.pace;
    if (me.t < FOXY_EVERY) return;
    me.t = 0;
    if (!chance(me)) return;
    me.stage++;
    dirty = true;
    if (me.stage >= 3) startFoxyRun(me);
  },
  camDown(me) { if (G.camRoom === 'cove' && G.tab === 'cams') me.stallUntil = G.real + FOXY_STALL; },
  cam(me, room, g) {
    const a = me.def.art;
    if (room === 'cove' && !me.mimic) {
      if (me.stage === 1) sprite(g, 4, 18, a.peek, charCls(me));
      if (me.stage === 2) sprite(g, 4, 16, a.half, charCls(me));
      if (me.stage >= 3 || me.run > 0) write(g, 5, 14, ' ( empty ) ', 'dim');
    }
    if (room === 'whall' && me.run > foxyRun(me.lv) / 2) sprite(g, 5, 15, look(me, a.run, 'cam'), charCls(me));
  },
  door(me, side, g, now) {
    // Rushing in the left doorway while he runs (the drawing jumps a column every 80 ms).
    if (side === 'L' && me.run > 0 && !doorShut('L')) sprite(g, 4, 1 + Math.floor(now / 80) % 2, look(me, me.def.art.door), charCls(me));
  },
});
function startFoxyRun(me) {
  me.run = foxyRun(me.lv);
  me.stepT = 0;
  me.stage = 3;
  dirty = true;
}

// ---------- Golden Freddy ----------
// When you lower the monitor, a chance (level / 20; always at level 20 and up) he's sitting in your
// office. One tap of the mask sends him away.
const goldenWindow = lv => byLevel(lv, 2.5, 1.6);
defChar({
  id: 'gol', name: 'Golden Freddy', game: 'FNAF 1', color: '#ffd84a',
  stats: lv => [['Chance when you lower the monitor', lv >= effLevel(20) ? '100%' : pct(lv / 20)], ['Time to tap the mask', secs(goldenWindow(lv))]],
  icon: [' [_] ', '(.^.)', ' >=< '], iconAccent: [' xxx', '', ' xxx'],
  where: 'In your office',
  desc: 'Can be slumped in your office when you lower the monitor (every time at level 20). Tap the mask on, quickly: one tap is enough.',
  line: 'You only looked away for a second.',
  art: {
    office: art(String.raw`
      ___
    _|___|_
(_)         (_)
/   .     .   \
|      ^      |
|    |vvv|    |
\_____________/
/_____>=<_____\ `),
  },
  init(me) { me.active = false; me.t = 0; },
  camDown(me) {
    if (me.active) return;
    if (me.level >= 20 && !me.mimic || chance(me)) {
      me.active = true;
      me.t = goldenWindow(me.lv);
      sfx.tone(55, 1.2, { type: 'sine', vol: 0.4, slide: -10 });
      sfx.noise(1.0, { vol: 0.12, freq: 3000, type: 'highpass' });
    }
  },
  maskOn(me) {
    if (!me.active) return;
    me.active = false;
    sfx.tone(220, 0.5, { type: 'sine', vol: 0.15, slide: -180 });
    fended(me);
    dirty = true;
  },
  update(me, dt) {
    if (!me.active) return;
    me.t -= dt;
    if (me.t <= 0) lose(me);
  },
  office(me, g) { if (me.active) sprite(g, 3, 11, look(me, me.def.art.office), charCls(me)); },
});
// His jumpscare is Freddy's in gold, with his O eyes swapped for dots (.replace(/O/g, '.') swaps every
// capital O on a line).
CHAR.gol.scare = CHAR.fre.scare.map(line => line.replace(/O/g, '.'));
CHAR.gol.scare.accent = CHAR.fre.scare.accent.map(line => line.replace(/b/g, ' '));   // black hat and bow tie, no blue eyes

// ---------- Phone Guy ----------
// Every so often the phone rings. Raise the monitor and press MUTE. A real call left unmuted plays
// (as captions) and drowns out every other sound while it lasts. A MIMIC call left unmuted gets you.
const phoneWait = lv => [byLevel(lv, 45, 18), byLevel(lv, 60, 26)];
const RING_TIME = 3.5;     // it rings this long before the call starts
const CALL_TIME = 12;      // a call lasts this long
const PHONE_LINES = [
  ['Hello, hello? Quick one tonight, I promise.', 'Everything in there uses power. Doors, lights, that fan...', 'So, uh, use it wisely. Or don\'t. Your call.'],
  ['Hey, it\'s me again! Did you hear the music box?', 'If it stops, that\'s bad. Really bad.', 'Anyway, I\'ll let you get back to it.'],
  ['Hello? Is this thing on?', 'If it gets hot in there, the fan is your friend.', 'The heater is NOT your friend. Mostly.'],
  ['Hi! Just checking in.', 'Some of them hate noise. Like this call.', '...I should probably hang up.'],
];
defChar({
  id: 'pho', name: 'Phone Guy', game: 'FNAF 1', color: '#cfd8c4',
  stats: lv => [['Calls every', secsRange(phoneWait(lv))], ['Rings for', secs(RING_TIME)], ['An unmuted call lasts', secs(CALL_TIME)]],
  icon: [' ___ ', '(o o)', '[===]'], iconAccent: ['', '', ' kkk'],
  where: 'The phone',
  desc: 'Calls you now and then. When the phone rings, raise the monitor and press MUTE (or press N with the monitor up). If you don\'t, his call plays and drowns out every other sound until it ends. If the Mimic is the one calling, letting it through gets you.',
  line: 'Hello? Hello... are you still there?',
  noCoins: false,
  scare: art(String.raw`
      _________
     /         \
    |  O     O  |
    |     _     |
    |   \___/   |
     \_________/
    [===========]
     \  ring!  /`),
  init(me) {
    me.state = 'wait';        // 'wait', 'ring' or 'call'
    const [lo, hi] = phoneWait(me.lv);
    me.t = waitFor(me, lo, hi);
    me.lineT = 0;
    me.lines = [];
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t <= 0) { me.state = 'ring'; me.t = RING_TIME; me.ringT = 0; dirty = true; }
      return;
    }
    if (me.state === 'ring') {
      me.t -= dt;
      me.ringT -= dt;
      if (me.ringT <= 0) {
        me.ringT = 1;
        sfx.tone(880, 0.35, { type: 'square', vol: 0.08, phone: true });
        sfx.tone(1100, 0.35, { type: 'square', vol: 0.06, delay: 0.4, phone: true });
      }
      if (me.t <= 0) {
        if (me.mimic) { lose(me); return; }
        me.state = 'call';
        me.t = CALL_TIME;
        me.lines = [...pick(PHONE_LINES)];
        me.lineT = 0;
        sfx.duck(true);
        dirty = true;
      }
      return;
    }
    // The call: a line every few seconds, while every other sound is turned down.
    me.t -= dt;
    me.lineT -= dt;
    if (me.lineT <= 0 && me.lines.length) {
      me.lineT = CALL_TIME / 3;
      say(me, me.lines.shift(), 260);
      sfx.noise(0.3, { vol: 0.05, freq: 2000, type: 'highpass', phone: true });
    }
    if (me.t <= 0) hangUp(me);
  },
  buttons(me) { return me.state !== 'wait' ? [{ label: 'MUTE <kbd>N</kbd>', tag: 'mute', cls: 'alert' }] : []; },
  key(me, k) { if (k === 'n' && G.cam && me.state !== 'wait') { me.def.press(me, 'mute'); return true; } return false; },
  press(me, tagName) {
    if (tagName !== 'mute' || me.state === 'wait') return;
    const wasRing = me.state === 'ring';
    sfx.click();
    hangUp(me);
    if (wasRing) fended(me);
    else endCycle(me);
  },
  overlay(me) {
    // A ringing phone shows as a small banner at the top of the view, in the office and on the monitor.
    if (me.state === 'ring') return `<div class="ring ${charCls(me)}">☎ RING RING · raise the monitor and MUTE</div>`;
    if (me.state === 'call') return `<div class="ring ${charCls(me)}">☎ ON THE LINE · press MUTE to hang up</div>`;
    return '';
  },
  removed(me) { if (me.state === 'call') sfx.duck(false); },
});
function hangUp(me) {
  if (me.state === 'call') sfx.duck(false);
  me.state = 'wait';
  const [lo, hi] = phoneWait(me.lv);
  me.t = rand(lo, hi);
  me.lines = [];
  dirty = true;
}

// ---------- Endo-01 ----------
// The bare endoskeleton from FNAF 1 (in the owner's roster it belongs with the FNAF 1 characters).
// Every ENDO1_TICK seconds there's a level / 50 chance he starts waking up on one of the four back
// cameras (CAMs 8 to 11), with a beeping that speeds up. Find him and shock that camera before he's
// fully awake.
const ENDO1_TICK = 10;
// Seconds from the first beep to fully awake. (22 at level 1 and 13 at level 20 before the test bot.)
const endo1Wake = lv => byLevel(lv, 28, 18);
const ENDO1_SPOTS = { back: [5, 12], parts: [4, 16], kitchen: [7, 22], storage: [5, 22] };
defChar({
  id: 'en1', name: 'Endo-01', game: 'FNAF 1', color: '#c9ccd2',
  stats: lv => [['Chance to start waking', `${pct(lv / 50)} every ${secs(ENDO1_TICK)}`], ['Time from the first beep to awake', secs(endo1Wake(lv))]],
  icon: [' ___ ', '(O_O)', '/|#|\\'], iconAccent: ['', ' r r'],
  where: 'The back cameras (CAMs 8-11)',
  desc: 'Every 10 seconds there\'s a chance he starts waking up on one of the four back cameras (Backstage, Parts & service, Kitchen, Storage): you hear beeping that gets faster. Find him and press SHOCK (X) on that camera before he\'s fully awake.',
  line: 'Unit online. Unit... unhappy.',
  sp: 'Everyone on the cameras looks like Endo-01, so you can\'t tell who\'s who.',
  art: {
    cam: accent(art(String.raw`
 ___
(O_O)
/|#|\ `), String.raw`

 r r`),
  },
  scare: accent(art(String.raw`
        _______
      /  _   _  \
     |  (O) (O)  |
     |     _     |
     |  [|||||]  |
      \_________/
        |  #  |
     ___|=====|___
    /   |=====|   \ `), String.raw`


         r   r`),
  init(me) {
    me.room = null;   // which back camera he's waking up on (null = asleep)
    me.t = me.mimic ? 0 : ENDO1_TICK;
    me.wake = 0;
    me.beepT = 0;
  },
  update(me, dt) {
    if (!me.room) {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.t = ENDO1_TICK;
      if (!me.mimic && Math.random() >= me.lv / 50) return;
      me.room = pick(BACK_CAMS);
      me.wake = 0;
      dirty = true;
      return;
    }
    me.wake += dt / endo1Wake(me.lv);
    me.beepT -= dt;
    if (me.beepT <= 0) { me.beepT = 1.2 - me.wake * 0.95; sfx.tone(1760, 0.06, { type: 'square', vol: 0.06 + me.wake * 0.1 }); }
    if (me.wake >= 1) lose(me);
  },
  shocked(me, room) {
    if (me.room !== room) return;
    me.room = null;
    sfx.tone(440, 0.5, { type: 'sawtooth', vol: 0.12, slide: -380 });
    fended(me);
    dirty = true;
  },
  cam(me, room, g, now) {
    if (me.room !== room) return;
    const lines = look(me, me.def.art.cam);
    sprite(g, ...ENDO1_SPOTS[room], lines, charCls(me));
    // His eyes blink red faster as he wakes.
    if (Math.floor(now / (500 - 400 * me.wake)) % 2) write(g, ENDO1_SPOTS[room][0] + 1, ENDO1_SPOTS[room][1] + 1, 'O', 'alert');
  },
});

