/* =====================================================================
   fighters/pencil.js: PENCIL (Battle for Dream Island, by jacknjellify).

   Drawn from her official BFDI picture (the BFDI wiki on Miraheze): a
   tall yellow-orange pencil with her pink eraser and grey metal band on
   TOP, the sharpened wooden cone and black point at the BOTTOM, a face
   low on her body (an oval eye and a big toothy grin), and thin black
   stick arms and legs with round black hands and feet, like every BFDI
   character.
   Moves: arm jabs and kicks, eraser bonks (the eraser is her top end),
   a scribble, a point-first dive, and her BFDI things for the specials:
   her specials are real moments from the show (looked up on 2026-12-31 on
   the BFDI Miraheze wiki): the pink paint shooter ("Meaty"), the pepper
   spray she used on Pin, Lightning zapping on her orders (BFB 1), Pencil's
   Punishment Bowl (the TPOT finale), and her 2012 Leafy Detector, which
   found Leafy inside the Moon (the TPOT finale; here the Moon crashes down
   and Match climbs out).
   The numbers are made up in the same range as Mario's: Pencil is light,
   quick and has three jumps.
   ===================================================================== */
(() => {
  // Palette: one letter per color (see sprites.js). Colors from her BFDI
  // design: pink eraser, grey band, yellow-orange coating, tan wood, black point.
  const PAL = {
    o: '#3a2a10',   // outline
    p: '#e8808f', P: '#c85068',   // pink eraser, its shade
    g: '#c4c4c4', G: '#6a6a6a',   // grey metal band, its shade
    y: '#fca80e', H: '#e08e00', Y: '#ffc65a',   // yellow-orange coating: middle, shade, shine
    e: '#000000', w: '#ffffff',   // eye, teeth
    c: '#f4d290', C: '#e4b868',   // the sharpened wood, its shade
    L: '#303030',   // the graphite point
    D: '#111111',   // arms, legs, hands and feet (BFDI limbs are plain black)
    q: '#111111', Q: '#111111',
    i: '#ff4aa8', I: '#ffb0d8',   // pink paint (the paint shooter)
    // (Spare letters used by older effect code.)
    m: '#e4e8f0', M: '#9aa0b0', h: '#ffc65a', b: '#fca80e', B: '#e08e00', r: '#000000', s: '#c4c4c4',
  };
  /* ----- The parts. Every pose is a 26 x 28 picture with the body's
     top-left corner at (BX, BY), so the feet land on the bottom row and
     the body is centred (the anchor is the middle of the bottom row). */
  const W = 26, H = 28, BX = 8, BY = 1;

  // The whole pencil, matched to her official picture: a rounded pink eraser
  // (a little narrower than her body) on a grey metal band (a little wider),
  // the long coating with a dark stripe on the left and a light one on the
  // right, her face in the middle (one tall oval eye, and a big grin with two
  // rows of teeth that opens out at her front edge), then the wood cone and
  // the black point.
  const BODY = [
    '..oooooo..',
    '.oPppppPo.',
    'oooooooooo',
    'oGggggggGo',
    'oGggggggGo',
    'oooooooooo',
    'oHyyyyyYYo',
    'oHyyyyyYYo',
    'oHyyyyeYYo',
    'oHyyyyeYYo',
    'oHyyyyeYYo',
    'oHyyoooooo',
    'oHyowwwwww',
    'oHyoooooooo'.slice(0, 10),
    'oHyowwwwww',
    'oHyyoooooo',
    'oHyyyyyYYo',
    'oHyyyyyYYo',
    'oooooooooo',
    '.oCccccCo.',
    '..oCccCo..',
    '...oLLo...',
    '....oo....',
  ];  // Eye squeezed shut (getting hit), and an extra-big grin (taunt, counter).
  const BODY_HURT = BODY.map((r, k) => (k === 8 || k === 9 ? 'oHyyyyyYYo' : k === 10 ? 'oHyyyoeYYo' : r));
  const BODY_HAPPY = BODY.map((r, k) => (k === 15 ? 'oHyowwwwww' : k === 16 ? 'oHyyoooooo' : r));
  // Squashed down by two rows (crouching).
  const BODY_SQUASH = BODY.filter((r, k) => k !== 8 && k !== 9);
  // (Pencil has no clip; the old pose code still draws this, so it's empty.)
  const CLIP = ['.'];
  const LEGS_STAND = [
    '...D....D...',
    '...D....D...',
    '...D....D...',
    '..DDD..DDD..',
    '..DDD..DDD..',
    '...D....D...',
  ];
  const LEGS_WALK1 = [
    '....D..D.....',
    '...D....D....',
    '..D......D...',
    '.DDD.....DDD.',
    '.DDD.....DDD.',
    '..D.......D..',
  ];
  const LEGS_WALK2 = [
    '....D.D.....',
    '....D.D.....',
    '.....D......',
    '....DDD.....',
    '....DDD.....',
    '.....D......',
  ];
  const LEGS_JUMP = [
    '...D....D...',
    '...D...D....',
    '..DDD.D.....',
    '..DDD.DDD...',
    '...D..DDD...',
    '.......D....',
  ];
  const LEGS_KICK = [
    '...D...........',
    '...DDDDDDDDDD..',
    '...D........DDD',
    '..DDD.......DDD',
    '..DDD........D.',
    '...D...........',
  ];
  const LEGS_CROUCH = [
    '..D....D....',
    '.DDD..DDD...',
    '.DDD..DDD...',
    '..D....D....',
  ];  // A leg sweeping forward along the floor (down tilt).
  const LEG_SWEEP = ['............', 'DDDDDDDDDDD.', '.........DDD', '..........D.'];

  // Arms: thin black limbs with round black hands, like every BFDI character.
  // Each row is padded to the same width so mirror() flips them cleanly.
  const ARM_DOWN = ['.D..', '.D..', '.D..', 'DDD.', 'DDD.', '.D..'];
  const ARM_SWING_F = ['D.....', '.D....', '..D...', '..DDD.', '..DDD.', '...D..'];
  const ARM_FWD = ['..........', 'DDDDDD.DD.', '......DDDD', '.......DD.'];
  const ARM_UP = ['.DD.', 'DDDD', '.DD.', '..D.', '..D.', '..D.', '..D.', '..D.'];
  // Long arms reaching straight up (hanging from a ledge).
  const ARM_HANG = ['.DD.', 'DDDD', '.DD.'].concat(Array(10).fill('..D.'));

  const ARM_DROP = 3;
  // Builds one pose. o = { legs, body, bodyY, front, back, extra, lean }:
  // `front`/`back` are [part, x, y] relative to the body corner; `extra` is
  // more parts drawn last. Order: back arm, legs, body, clip, front arm.
  function pose(o) {
    const parts = [];
    const by = o.bodyY || 0;
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
    // Arms attach ARM_DROP rows lower than the poses say (her arms come out low
    // on her body); the long ledge-hanging arms keep their place at the top.
    const addArm = (p) => { if (p) add(spriteRows(p[0]).length >= 13 ? p : [p[0], p[1], p[2] + ARM_DROP, p[3]]); };
    addArm(o.back === undefined ? [mirror(ARM_DOWN), -3, 12 + by] : o.back);
    add([o.legs || LEGS_STAND, o.legsX || 0, 21]);   // under the cone; the point overlaps their top
    add([o.body || BODY, 0, by]);
    add([CLIP, -2, 6 + by]);
    addArm(o.front === undefined ? [ARM_DOWN, 9, 12 + by] : o.front);
    for (const p of o.extra || []) add(p);
    const rows = compose(W, H, parts);
    return o.lean ? lean(rows, o.lean) : rows;
  }
  // Crouching: the barrel squashes down and the knees bend.
  function crouchPose(o) {
    o = o || {};
    const parts = [
      [mirror(ARM_DOWN), BX - 3, BY + 16, false],
      [LEGS_CROUCH, BX, BY + 23],
      [o.body || BODY_SQUASH, BX, BY + 4],
      [CLIP, BX - 2, BY + 10],
      [o.front || ARM_DOWN, BX + 9, BY + 16],
    ];
    for (const p of o.extra || []) parts.push([p[0], BX + p[1], BY + p[2], p[3]]);
    return compose(W, H, parts);
  }
  // Leaning: slides every row above the legs sideways, more the higher it is
  // (a "shear"). step = rows per pixel of slide; a negative step leans back.
  // Rotating pixel art looks messy, and a shear keeps the pixels crisp.
  function lean(rows, step) {
    const legTop = BY + 21;
    return rows.map((r, y) => {
      if (y >= legTop) return r;
      const n = Math.floor((legTop - y) / Math.abs(step));
      return step > 0 ? ('.'.repeat(n) + r).slice(0, W) : r.slice(n) + '.'.repeat(n);
    });
  }
  // A quarter turn clockwise (the top ends up pointing right), with the empty
  // rows and columns cut off.
  function turn(rows) {
    const r = spriteRows(rows);
    let out = [];
    for (let c = 0; c < r[0].length; c++) {
      let line = '';
      for (let y = r.length - 1; y >= 0; y--) line += r[y][c] || '.';
      out.push(line);
    }
    out = out.filter(l => /[^.]/.test(l));
    let a = Infinity, z = 0;
    for (const l of out) { const m = /[^.]/.exec(l).index, n = l.search(/\.*$/); a = Math.min(a, m); z = Math.max(z, n); }
    return out.map(l => l.slice(a, z));
  }
  const upsideDown = rows => spriteRows(rows).slice().reverse();
  const halfTurn = rows => mirror(upsideDown(rows));
  // A turned picture centred on the body's middle (about 14 pixels above the
  // feet) instead of standing on its bottom row, for spins and dives.
  const centred = (rows, up) => anchored(rows, Math.floor(rows[0].length / 2), Math.floor(rows.length / 2) + (up || 14));

  const idle = pose({});
  const hurt = pose({ body: BODY_HURT, legs: LEGS_WALK2, front: [ARM_UP, 8, 5], back: [mirror(ARM_UP), -2, 5, false] });
  // Turned so her point (the bottom end) leads: a quarter turn, then mirrored.
  const side = mirror(turn(pose({ legs: LEGS_JUMP, front: [ARM_FWD, 8, 12] })));
  const SPRITES = {
    idle,
    idle2: pose({ bodyY: 1 }),
    walk1: pose({ legs: LEGS_WALK1, front: [ARM_SWING_F, 9, 12], back: [mirror(ARM_SWING_F), -5, 12] }),
    walk2: pose({ legs: LEGS_WALK2, bodyY: 1 }),
    walk3: pose({ legs: LEGS_WALK1, back: [mirror(ARM_SWING_F), -5, 12] }),
    run1: pose({ legs: LEGS_WALK1, lean: 7, front: [ARM_SWING_F, 9, 12], back: [mirror(ARM_SWING_F), -5, 12] }),
    run2: pose({ legs: LEGS_WALK2, lean: 7, bodyY: 1 }),
    run3: pose({ legs: LEGS_JUMP, lean: 7, back: [mirror(ARM_SWING_F), -5, 12] }),
    jump: pose({ legs: LEGS_JUMP, front: [ARM_UP, 8, 5] }),
    fall: pose({ legs: LEGS_WALK2, front: [ARM_UP, 8, 5], back: [mirror(ARM_UP), -2, 5] }),
    crouch: crouchPose(),
    hurt,
    tumble: pose({ body: BODY_HURT, legs: LEGS_JUMP, lean: -6, front: [ARM_UP, 8, 5], back: [mirror(ARM_UP), -2, 5] }),
    helpless: pose({ body: BODY_HURT, legs: LEGS_WALK2, front: [ARM_SWING_F, 9, 12], back: [mirror(ARM_SWING_F), -5, 12] }),
    ledge: pose({ legs: LEGS_WALK2, front: [ARM_HANG, 7, -1], back: [mirror(ARM_HANG), -1, -1] }),
    grab: pose({ front: [ARM_FWD, 8, 12], back: [ARM_FWD, 6, 14] }),
    taunt: pose({ body: BODY_HAPPY, front: [ARM_UP, 8, 5] }),
    // Attack poses.
    punch: pose({ legs: LEGS_WALK1, front: [ARM_FWD, 8, 12] }),
    punch2: pose({ legs: LEGS_WALK1, lean: 10, front: [ARM_FWD, 8, 13], back: [mirror(ARM_SWING_F), -5, 12] }),
    poke: pose({ legs: LEGS_WALK1, lean: 3, front: [ARM_SWING_F, 9, 12], back: [mirror(ARM_SWING_F), -5, 12] }),
    windup: pose({ legs: LEGS_WALK1, lean: -4, front: [mirror(ARM_FWD), -9, 12], back: null }),
    reachUp: pose({ legs: LEGS_STAND, front: [ARM_UP, 8, 5], back: [mirror(ARM_UP), -2, 5] }),
    kick: pose({ legs: LEGS_KICK, lean: -6, front: [ARM_UP, 8, 5] }),
    sweep: crouchPose({ extra: [[LEG_SWEEP, 10, 22]] }),
    scribble: crouchPose({ body: BODY_SQUASH, front: ['D......', '.D.....', '..D....', '...D...', '...DDD.', '...DDD.', '....D..'] }),
    guard: pose({ body: BODY_HAPPY, legs: LEGS_WALK1, front: [ARM_FWD, 7, 10], back: [ARM_FWD, 6, 13] }),
    slash: pose({ legs: LEGS_WALK1, lean: 5, front: [ARM_FWD, 8, 9], back: [mirror(ARM_SWING_F), -5, 12] }),
    dive: centred(side, 10),
    dairDown: pose({ legs: LEGS_WALK2, front: [ARM_UP, 8, 5], back: [mirror(ARM_UP), -2, 5] }),
    // Eraser bonk: leaning far forward so the eraser (her top) reaches out.
    bonk: pose({ legs: LEGS_WALK1, lean: 2, front: [ARM_SWING_F, 9, 12], back: [mirror(ARM_SWING_F), -5, 12] }),
    spin1: centred(turn(idle)),
    spin2: centred(halfTurn(idle)),
    spin3: centred(halfTurn(turn(idle))),
    // Effects (drawn as projectiles).
    ink: ['.iiii.', 'iiiIIi', 'iiiiIi', 'iiiiii', 'iiiiii', '.iiii.'],
    ink2: ['..ii..', '.iiIi.', 'iiiiIi', 'iiiiii', '.iiii.', '..ii..'],
  };
  SPRITES.land = SPRITES.crouch;
  SPRITES.shield = SPRITES.crouch;
  SPRITES.dodge = SPRITES.crouch;
  SPRITES.walk4 = SPRITES.walk2;
  SPRITES.run4 = SPRITES.run2;
  SPRITES.held = SPRITES.hurt;
  SPRITES.dizzy = pose({ body: BODY_HURT, legs: LEGS_WALK2 });
  SPRITES.down = turn(hurt);
  SPRITES.bkick = mirror(SPRITES.kick);
  SPRITES.sweepBack = mirror(SPRITES.sweep);

  /* ----- Drawing helpers for the effects ----- */

  // A pencil scribble along the floor: a wobbly zig-zag line.
  function scribble(ctx, x, y, dir, len, seed) {
    ctx.save();
    ctx.strokeStyle = '#3a3a46';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    for (let k = 0; k <= len; k += 2) {
      const yy = y - 2 - Math.abs(Math.sin((k + seed) * 1.7)) * 7;
      ctx.lineTo(x + dir * k, yy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Lightning (a BFDI character) zapping her upward: a yellow zig-zag bolt
  // coming down from above to her feet.
  function bolt(ctx, x, y, len, t) {
    ctx.save();
    ctx.strokeStyle = t % 4 < 2 ? '#fff060' : '#ffd020';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - len);
    for (let k = 1; k <= 6; k++) ctx.lineTo(x + (k % 2 ? 4 : -4), y - len + (len * k) / 6);
    ctx.stroke();
    ctx.restore();
  }

  // The Leafy Detector: a little handheld gadget with a blinking light.
  function detector(ctx, x, y, blink) {
    rect(ctx, x - 3, y - 4, 7, 9, '#202028');
    rect(ctx, x - 2, y - 3, 5, 4, '#60d060');
    rect(ctx, x, y + 2, 1, 1, blink ? '#ff3030' : '#601010');
    rect(ctx, x + 2, y - 8, 1, 4, '#202028');
  }

  // Match (her best friend): a matchstick with a red head, two eyes and
  // little running legs. Drawn climbing out of the Moon in the Final Smash.
  function drawMatch(ctx, x, y, t) {
    const step = Math.floor(t / 6) % 2;
    rect(ctx, x - 3 + step, y - 2, 2, 8, '#111111');
    rect(ctx, x + 2 - step, y - 2, 2, 8, '#111111');
    rect(ctx, x - 4, y - 26, 9, 26, '#3a2a10');
    rect(ctx, x - 3, y - 25, 7, 24, '#e8c890');
    circle(ctx, x + 0.5, y - 30, 7, '#3a2a10');
    circle(ctx, x + 0.5, y - 30, 6, '#c0302a');
    rect(ctx, x - 2, y - 16, 2, 3, '#000');
    rect(ctx, x + 2, y - 16, 2, 3, '#000');
  }

  // The Moon, falling (craters and all), with its bottom-centre at (x, y).
  function drawMoon(ctx, x, y, r) {
    circle(ctx, x, y - r, r + 2, '#5a5a66');
    circle(ctx, x, y - r, r, '#d8d8e0');
    circle(ctx, x - r * 0.35, y - r * 1.3, r * 0.22, '#b0b0bc');
    circle(ctx, x + r * 0.3, y - r * 0.7, r * 0.16, '#b0b0bc');
    circle(ctx, x + r * 0.45, y - r * 1.45, r * 0.12, '#b0b0bc');
  }

  // Pencil's Punishment Bowl: a grey bowl of bubbling green acid.
  function drawBowl(ctx, x, y, t, fade) {
    ctx.save();
    ctx.globalAlpha = fade;
    rect(ctx, x - 9, y - 6, 18, 6, '#3a3a46');
    rect(ctx, x - 8, y - 6, 16, 5, '#9a9aa8');
    rect(ctx, x - 7, y - 7, 14, 2, '#40d040');
    for (let k = 0; k < 3; k++) circle(ctx, x - 5 + k * 5, y - 8 - ((t + k * 7) % 10) * 0.3, 1.2, '#90ff90');
    ctx.restore();
  }
  addFighter({
    id: 'pencil', name: 'Pencil', series: 'BFDI',
    stage: 'goiky', order: 6,
    stats: { weight: 78, w: 10, h: 27, walk: 1.7, run: 2.6, dashFrames: 9, air: 1.6, airAcc: 0.11,
      gravity: 0.12, fall: 2.0, fastFall: 3.3, jump: 3.3, shortHop: 2.2, djump: 3.0, jumps: 3 },
    palette: PAL,
    // Colour swaps: classic, her later (redder-orange) look, red, blue, green, purple pencil.
    alts: [
      {},
      { y: '#ff9a20', H: '#e07a00', Y: '#ffb860', p: '#f08aa0' },
      { y: '#e8403a', H: '#b82a26', Y: '#ff7a70' },
      { y: '#3a7ae8', H: '#2a5ab8', Y: '#7aa8ff' },
      { y: '#48c048', H: '#2e922e', Y: '#88e088' },
      { y: '#a050e0', H: '#7a30b0', Y: '#c890ff' },
    ],    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2', 'run3', 'run2'] },
    // The portrait: the band and her face.
    portrait: compose(12, 13, [[BODY.slice(4, 17), 1, 0]]),

    moves: {
      // ----- Ground attacks -----
      jab: { len: 16, pose: [[0, 'punch'], [8, 'idle']], next: 'jab2', nextWin: [3, 15], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 10, y: -13, r: 6, dmg: 2, ang: 361, bkb: 8, kbg: 25 }] },
      jab2: { len: 16, pose: [[0, 'punch2'], [8, 'idle']], next: 'jab3', nextWin: [3, 15], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 11, y: -14, r: 6, dmg: 1.8, ang: 361, bkb: 8, kbg: 25 }] },
      // Jab 3: a kick.
      jab3: { len: 28, pose: [[0, 'kick'], [16, 'idle']], sfx: [[3, 'swing']],
        hits: [{ f: [4, 6], x: 13, y: -6, r: 7, dmg: 4.5, ang: 361, bkb: 45, kbg: 110 }] },
      // Forward tilt: leans in and bonks with the eraser.
      ftilt: { len: 26, pose: [[0, 'poke'], [5, 'bonk'], [16, 'idle']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 8], x: 12, y: -22, r: 7, dmg: 7.5, ang: 361, bkb: 10, kbg: 100 }] },
      // Up tilt: a hop that bonks straight up with the eraser.
      utilt: { len: 28, pose: [[0, 'idle'], [4, 'reachUp'], [18, 'idle']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 11], x: 1, y: -29, r: 7, dmg: 6, ang: 92, bkb: 30, kbg: 120 }] },
      dtilt: { len: 20, pose: [[0, 'crouch'], [4, 'sweep'], [13, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 15, y: -3, r: 6, dmg: 6, ang: 75, bkb: 40, kbg: 50 }] },
      // Dash attack: dives point-first along the floor.
      dash: { len: 36, pose: [[0, 'dive'], [24, 'crouch']], slide: true, vel: [[0, { vx: 3.3 }]], sfx: [[4, 'whoosh']],
        hits: [{ f: [5, 8], x: 14, y: -10, r: 8, dmg: 9, ang: 50, bkb: 70, kbg: 60, id: 0 },
               { f: [9, 18], x: 12, y: -10, r: 7, dmg: 6, ang: 50, bkb: 45, kbg: 45, id: 0 }] },

      // ----- Smash attacks (hold Attack to charge) -----
      // Forward smash: Eraser Bonk. She leans way forward and slams her eraser
      // down on whoever is in front. The eraser (far end) is the strong part.
      fsmash: { len: 52, smash: true, chargeAt: 8, pose: [[0, 'windup'], [15, 'bonk'], [38, 'idle']], sfx: [[15, 'swingBig']],
        hits: [{ f: [16, 18], x: 16, y: -22, r: 8, dmg: 16.5, ang: 361, bkb: 28, kbg: 102, id: 0 },
               { f: [16, 18], x: 8, y: -16, r: 6, dmg: 13, ang: 361, bkb: 25, kbg: 100, id: 0 }],
        tick(me, f) { if (f === 16) spawnFx('star', me.x + me.face * 18, me.y - 26, { color: '#ffffff', size: 1.2 }); } },
      // Up smash: Eraser Headbutt. Jumps on the spot and bonks upward with the eraser.
      usmash: { len: 44, smash: true, chargeAt: 6, pose: [[0, 'crouch'], [8, 'reachUp'], [26, 'idle']], sfx: [[9, 'swingBig']],
        hits: [{ f: [9, 13], x: 0, y: -31, r: 9, dmg: 15, ang: 88, bkb: 34, kbg: 98, id: 0 },
               { f: [9, 13], x: 0, y: -20, r: 8, dmg: 12, ang: 88, bkb: 30, kbg: 95, id: 0 }] },      // Down smash: Scribble. Crouches and scribbles furiously on the floor,
      // first in front, then behind.
      dsmash: { len: 46, smash: true, chargeAt: 4, pose: [[0, 'crouch'], [5, 'scribble'], [14, 'crouch'], [15, 'sweepBack'], [26, 'crouch']],
        sfx: [[6, 'swing'], [16, 'swing']],
        hits: [{ f: [7, 9], x: 16, y: -4, r: 9, dmg: 12, ang: 30, bkb: 22, kbg: 100, id: 0 },
               { f: [16, 18], x: -16, y: -4, r: 9, dmg: 13, ang: 30, bkb: 22, kbg: 100, reverse: true, id: 1 }],
        draw(ctx, me, f) {
          if (f >= 6 && f <= 22) scribble(ctx, me.x + me.face * 6, me.y, me.face, Math.min(22, (f - 5) * 4), f);
          if (f >= 15 && f <= 30) scribble(ctx, me.x - me.face * 6, me.y, -me.face, Math.min(22, (f - 14) * 4), f + 3);
        } },

      // ----- Aerials -----
      // Neutral air: a cartwheel spin.
      nair: { len: 38, air: true, land: 6, autocancel: [[0, 2], [30, 38]], sfx: [[3, 'swing']],
        pose: [[0, 'spin1'], [5, 'spin2'], [10, 'spin3'], [15, 'idle'], [20, 'spin1'], [25, 'fall']],
        hits: [{ f: [3, 5], x: 0, y: -13, r: 13, dmg: 9, ang: 361, bkb: 10, kbg: 100, id: 0 },
               { f: [6, 22], x: 0, y: -13, r: 12, dmg: 5.5, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      fair: { len: 36, air: true, land: 10, pose: [[0, 'jump'], [6, 'kick'], [22, 'fall']], sfx: [[7, 'swing']],
        hits: [{ f: [8, 11], x: 13, y: -9, r: 7, dmg: 11, ang: 361, bkb: 15, kbg: 100 }] },
      // Back air: a backward kick.
      bair: { len: 32, air: true, land: 8, pose: [[0, 'bkick'], [20, 'fall']], sfx: [[6, 'swing']],
        hits: [{ f: [7, 9], x: -13, y: -9, r: 7, dmg: 12, ang: 361, bkb: 12, kbg: 100, reverse: true, id: 0 },
               { f: [10, 15], x: -12, y: -9, r: 6, dmg: 7, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 }] },
      // Up air: an eraser bonk upward.
      uair: { len: 30, air: true, land: 6, pose: [[0, 'jump'], [4, 'reachUp'], [16, 'fall']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 9], x: 1, y: -29, r: 8, dmg: 8, ang: 80, bkb: 20, kbg: 120 }] },
      // Down air: Point Dive. She drops straight down, point first (her point is
      // her bottom end). The start sends DOWN (a meteor smash); later it's a normal hit.
      dair: { len: 42, air: true, land: 18, pose: [[0, 'jump'], [8, 'dairDown'], [32, 'fall']], vel: [[9, { vy: 3 }]], sfx: [[9, 'whoosh']],
        hits: [{ f: [10, 13], x: 1, y: 0, r: 7, dmg: 13, ang: 270, bkb: 20, kbg: 90, id: 0 },
               { f: [14, 26], x: 1, y: -2, r: 6, dmg: 8, ang: 361, bkb: 15, kbg: 90, id: 0 }] },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 13, y: -12, r: 7 } },
      pummel: { len: 14, pose: [[0, 'poke'], [8, 'grab']], pummel: { f: 3, dmg: 1.2 } },
      fthrow: { len: 30, pose: [[0, 'grab'], [10, 'punch']], throw: { f: 12, dmg: 8, ang: 40, bkb: 60, kbg: 60 } },
      bthrow: { len: 36, pose: [[0, 'spin1'], [6, 'spin2'], [12, 'spin3'], [18, 'idle'], [24, 'kick']],
        throw: { f: 26, dmg: 10, ang: 45, bkb: 60, kbg: 70, back: true }, sfx: [[8, 'whoosh']] },
      // Up throw: tosses them up and bonks them with the eraser.
      uthrow: { len: 30, pose: [[0, 'grab'], [10, 'reachUp']], throw: { f: 12, dmg: 7, ang: 90, bkb: 70, kbg: 75 } },
      // Down throw: pins them and scribbles all over them.
      dthrow: { len: 34, pose: [[0, 'grab'], [8, 'scribble']], throw: { f: 22, dmg: 6, ang: 70, bkb: 75, kbg: 45 },
        draw(ctx, me, f) { if (f >= 8 && f <= 24) scribble(ctx, me.x + me.face * 4, me.y, me.face, 14, f); } },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'sweep'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 14, y: -6, r: 9, dmg: 8, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials -----
      // Neutral: the Paint Shooter. In "Meaty" (BFDIA) she fired pink paint
      // from the ancient laser shooter Book found. Paint in the eyes slows the
      // target down for a moment.
      nspec: { len: 38, iasa: 32, pose: [[0, 'windup'], [12, 'punch'], [28, 'idle']], sfx: [[13, 'pop']], drift: 0.8,
        proj: [[14, { x: 12, y: -16, vx: 3.1, vy: -1.3, grav: 0.12, life: 70, r: 4, dmg: 6, ang: 361, bkb: 20, kbg: 40,
          status: ['slow', 90], frames: ['ink', 'ink2'] }]],
        ai: { use: 'projectile', range: 150 } },
      // Side: Pepper Spray (she sprayed Pin with it at Cake at Stake, BFDIA). A
      // puff right in front. It makes the
      // target dizzy for a short moment. So it can't be used to stun someone
      // over and over, the stun only works once every 3 seconds; otherwise the
      // cloud just stings.
      sspec: { len: 40, pose: [[0, 'windup'], [8, 'punch'], [30, 'idle']], sfx: [[9, 'whoosh']], drift: 0.6,
        hits: [{ f: [9, 24], x: 17, y: -14, r: 11, dmg: 4, ang: 70, wkb: 25, kbg: 100 }],
        start(me) { if (!me.ground && !me.vars.crumbHop) { me.vars.crumbHop = true; me.vy = Math.min(me.vy, -1); } },
        hit(me, t) {
          if (G.t - (me.vars.lastStun || -9999) < 180) return;
          me.vars.lastStun = G.t;
          applyStatus(t, 'stun', 40);
        },
        draw(ctx, me, f) {
          if (f < 8 || f > 30) return;
          const k = Math.min(1, (f - 8) / 8), x = me.x + me.face * (10 + k * 8), y = me.y - 14;
          ctx.save();
          ctx.globalAlpha = f > 24 ? 1 - (f - 24) / 7 : 1;
          for (let n = 0; n < 6; n++) {
            const a = n * 1.05 + f * 0.08;
            circle(ctx, x + Math.cos(a) * 7 * k, y + Math.sin(a) * 6 * k, 4 + k * 2, n % 2 ? '#ffb070' : '#ff8040');
          }
          for (let n = 0; n < 8; n++) rect(ctx, x + Math.cos(n * 2.4 + f * 0.2) * 10 * k, y + Math.sin(n * 1.9) * 8 * k, 1, 1, '#c02010');
          ctx.restore();
        } },
      // Up: "Lightning, zap them!" In BFB 1 she and Match got Lightning (who
      // flies) to zap people on her orders. Here his bolt zaps everyone around
      // her and blasts her high into the air. This is the recovery.
      uspec: { len: 44, helpless: true, edgeStop: false, drift: 0.6, pose: [[0, 'crouch'], [4, 'jump']],
        vel: [[4, { vx: 1.0, vy: -5.0 }]], sfx: [[2, 'ledge'], [4, 'jump']],
        hits: [{ f: [4, 6], x: 0, y: -6, r: 10, dmg: 6, ang: 85, bkb: 60, kbg: 50, id: 0 },
               { f: [7, 16], x: 1, y: -28, r: 8, dmg: 4, ang: 80, bkb: 40, kbg: 80, id: 1 }],
        start(me) { say(me, 'Lightning, zap them!', 50); sfx.play('zap'); },
        hit(me, t) { spawnFx('zap', t.x, t.y - t.h / 2, {}); },
        draw(ctx, me, f) { if (f >= 1 && f <= 14) bolt(ctx, me.x, me.y, 40, f); },
        ai: { use: 'recover' } },
      // Down: Pencil's Punishment Bowl (the TPOT finale). She sets the bowl of
      // acid down in front of her. The first foe who steps in gets stuck for a
      // moment and burned. Only one bowl at a time; it lasts 6 seconds.
      dspec: { len: 34, pose: [[0, 'crouch'], [8, 'scribble'], [24, 'idle']], sfx: [[10, 'pop']], drift: 0.6,
        tick(me, f) {
          if (f !== 10) return;
          const old = me.vars.bowl;
          if (old && !old.dead) old.dead = true;
          me.vars.bowl = spawnProjectile(me, { x: 16, y: -2, vx: 0, vy: 1, grav: 0.3, slide: true, life: 360, r: 8,
            dmg: 0, reflectable: false,
            tick(p) {
              // It can't hurt anyone the normal way; it traps whoever steps in.
              for (const f2 of G.fighters) p.hitSet.add(f2.uid);
              for (const t of opponents(p.owner)) {
                if (t.state === 'respawn' || t.invuln > 0 || t.intang > 0) continue;
                if (Math.abs(t.x - p.x) < 9 + t.w / 2 && Math.abs(t.y - p.y) < 6) {
                  hitFighter(t, { dmg: 6, ang: 80, wkb: 10, kbg: 100 }, p.x, p.owner);
                  applyStatus(t, 'burn', 120);
                  applyStatus(t, 'stun', 45);
                  t.x = p.x; t.vx = 0;
                  spawnFx('poison', t.x, t.y - 6, {});
                  sfx.play('fire');
                  p.dead = true;
                  break;
                }
              }
            },
            draw(ctx, p) { drawBowl(ctx, p.x, p.y, p.t, p.life < 40 ? p.life / 40 : 1); } });
        },
        ai: { use: 'projectile', range: 70 } },
      taunt: { len: 60, pose: [[0, 'taunt'], [20, 'idle'], [26, 'taunt'], [46, 'idle']], ai: { use: 'never' },
        start(me) { say(me, 'FreeSmart!', 50); sfx.play('ledge'); } },

      // Final Smash: the 2012 Leafy Detector (the TPOT finale). Her old
      // detector beeps faster and faster... it found Leafy inside the Moon, and
      // the Moon comes crashing down onto the stage, over the nearest foe. Then
      // Match climbs out of it (in the finale she came out of the Moon too).
      final: { len: 140, intang: [0, 140], noGravity: [0, 140], pose: [[0, 'guard'], [60, 'taunt'], [110, 'idle']],
        sfx: [[0, 'final']],
        start(me) {
          me.vx = 0; me.vy = 0;
          say(me, 'My 2012 Leafy Detector!', 60);
          const t = opponents(me).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
          me.vars.moonX = t ? t.x : me.x + me.face * 60;
        },
        tick(me, f) {
          me.vx = 0; me.vy = 0;
          if (f < 50 && f % Math.max(4, 14 - Math.floor(f / 5)) === 0) sfx.tone(1400, 0.05, { type: 'square', vol: 0.12 });
          if (f !== 50) return;
          const moon = spawnProjectile(me, { x: 0, y: -260, vx: 0, vy: 6, life: 90, r: 34, dmg: 28, ang: 60, bkb: 90, kbg: 90,
            pierce: true, reflectable: false, ghost: true, maxHits: 99, fx: 'bigspark',
            tick(p) {
              // p.y is the Moon's middle; it lands when its bottom reaches the floor (y = 0).
              if (!p.landed && p.y + 34 >= 0) {
                p.landed = true; p.vy = 0; p.y = -34;
                shake(8); sfx.play('explode');
                spawnFx('ring', p.x, p.y, { size: 3 });
                spawnFx('dust', p.x - 30, 0, { size: 2 }); spawnFx('dust', p.x + 30, 0, { size: 2 });
              }
              if (p.landed && p.t > 30) { p.dmg = 0; p.hitSet = new Set(G.fighters.map(f2 => f2.uid)); }   // only the crash hits
            },
            draw(ctx, p) {
              drawMoon(ctx, p.x, p.y + 34, 34);
              if (p.landed && p.t > 30) drawMatch(ctx, p.x + 42, 0, p.t);   // Match, out of the Moon
            } });
          moon.x = me.vars.moonX;   // over the nearest foe
        },
        draw(ctx, me, f) { if (f < 60) detector(ctx, me.x + me.face * 13, me.y - 16, f % Math.max(4, 14 - Math.floor(f / 5)) < 3); },
        ai: { use: 'attack' } },    },
  });
})();
