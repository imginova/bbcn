/* =====================================================================
   fighters/mario.js: MARIO (Super Mario, Nintendo).

   His basic attacks are close to his Super Smash Bros. Ultimate ones
   (numbers from SmashWiki's tables, a few rounded), but his specials,
   smash attacks and a few aerials come from his OWN games instead, so he
   isn't just Smash Mario: Cappy and the dive (Super Mario Odyssey / 64),
   the Spin Jump (Super Mario World), the Ground Pound and the stomp, the
   hammer (Mario & Luigi), the block punch, the Galaxy spin, and a Super
   Star as his Final Smash.
   This file is also THE EXAMPLE to copy when making a new fighter:
   - Everything is inside (() => { ... })(), so the names used here
     (HEAD, pose, ...) stay private to this file and can't clash with
     another fighter's names.
   - The pixel art is built from PARTS (a head, a torso, arms, legs)
     glued together by compose() in sprites.js, so each new pose only
     has to say which parts go where.
   ===================================================================== */
(() => {
  // Palette: one letter per color (see sprites.js).
  const PAL = {
    o: '#1a1018',   // outline
    r: '#e02a2e', d: '#9a1a22',   // red cap and shirt, darker red
    b: '#2c5ad8', n: '#1a3290',   // blue overalls, darker blue
    s: '#f8c890', t: '#d09058',   // skin, skin shade
    h: '#5a2c10',   // brown hair and moustache
    e: '#203070',   // eyes
    w: '#ffffff', g: '#d0d0e0',   // white gloves, glove shade
    y: '#f8d830',   // yellow buttons
    k: '#7a4018',   // brown shoes
    f: '#ff7a1c', F: '#ffe060',   // fire
  };

  /* ----- The parts. Every pose is a 32 x 28 picture with the body's
     top-left corner at (BX, BY), so the feet land on the bottom row and
     the body is centred (the anchor is the middle of the bottom row). */
  const W = 32, H = 28, BX = 8, BY = 5;

  const HEAD = [
    '.....ooooo......',
    '....orrrrroo....',
    '...orrrrrrrro...',
    '...orrwwrrrrro..',
    '..oorrrrrrrrrrro',
    '..ohhsssseso....',
    '..ohshsssesssso.',
    '..ohsshsssshhho.',
    '..ohhssshhhhho..',
    '...oosssssoo....',
  ];
  // Eyes squeezed shut, for getting hit.
  const HEAD_HURT = HEAD.map(r => r.replace(/e/g, 'o'));
  const TORSO = [
    '....orrbrrbo....',
    '...orrrbrrbro...',
    '...orrrbbbbbo...',
    '...onbybbybbo...',
    '...onbbbbbbbo...',
    '...onbbbbbbbo...',
    '...onbbbbbbbo...',
  ];
  const LEGS_STAND = [
    '...onbbbbbbbo...',
    '...onbbo.obbbo..',
    '...onbbo.obbbo..',
    '..okkkko.okkkko.',
    '..okkkkkookkkkko',
    '..oooooooooooooo',
  ];
  const LEGS_WALK1 = [
    '...onbbbbbbbo....',
    '..onbbo..obbbo...',
    '.onbbo....obbbo..',
    'okkkko....okkkko.',
    'okkkkko...okkkkko',
    'ooooooo...ooooooo',
  ];
  const LEGS_WALK2 = [
    '....onbbbbbo....',
    '....onbbbbbo....',
    '....onbobbbo....',
    '...okkkkkkko....',
    '...okkkkkkkko...',
    '...oooooooooo...',
  ];
  const LEGS_JUMP = [
    '...onbbbbbbbo...',
    '...onbbobbbbbbo.',
    '...onbbo.okkkkko',
    '..okkkko.okkkkko',
    '..okkkkko.oooooo',
    '..oooooo........',
  ];
  const LEGS_KICK = [
    '...onbbbbbbbbbbbbbbo...',
    '...onbbboooooooooookko.',
    '...onbbo.........okkkko',
    '..okkkko.........ookkko',
    '..okkkkko..........ooo.',
    '..ooooooo..............',
  ];
  const LEGS_CROUCH = [
    '..onbbbbbbbbbo..',
    '.okkkkoooobkkko.',
    '.okkkkkkookkkkko',
    '.ooooooooooooooo',
  ];
  // A leg sweeping forward along the floor (down tilt, ledge attack).
  const LEG_SWEEP = [
    'ooooooooo....',
    'bbbbbbbbokkko',
    'oooooooookkkko',
    '........ooooo',
  ];
  // Arms (front = the one nearer to us, on the right side of the body).
  // Each sleeve is 3 pixels thick and its shoulder end has NO outline: it is
  // drawn over the edge of the torso, so the arm grows out of the body instead
  // of looking like a separate glove floating next to it.
  const ARM_DOWN = ['.ooo.', 'rrrro', 'rrrro', 'rddro', 'owwwo', 'owwwo', '.ooo.'];
  const ARM_SWING_F = ['.ooo...', 'rrrro..', 'rrrrro.', '.odrrro', '..owwwo', '..owwwo', '...ooo.'];
  const ARM_SWING_B = ['...ooo.', '..orrrr', '.orrrrr', 'orrrdo.', 'owwwo..', 'owwwo..', '.ooo...'];
  const ARM_FWD = [
    '...ooooooo..',
    'rrrrrrrowwwo',
    'ddddddrowwwo',
    '...oooooooo.',
  ];
  const ARM_UP = ['.oo.', 'owwo', 'owwo', 'owwo', 'orro', 'orro', 'orro', 'orro', 'orrro', 'rrrro', 'rrrro', '.ooo.'];
  const ARM_BACK = ['..oooooo', '.owwrrrrr', 'owwwodddd', '.ooo.oooo'];

  // Builds one pose. o = { legs, head, front, back, extra }:
  // `front`/`back` are [part, x, y] relative to the body corner; `extra` is
  // more parts drawn last (relative too). Order: back arm, legs, torso, head, front arm.
  function pose(o) {
    const parts = [];
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
    add(o.back === undefined ? [ARM_DOWN, 1, 9, true] : o.back);
    add([o.legs || LEGS_STAND, o.legsX || 0, 17]);
    add([TORSO, 0, 10]);
    add([o.head || HEAD, o.headX || 0, o.headY || 0]);
    add(o.front === undefined ? [ARM_DOWN, 10, 9] : o.front);
    for (const p of o.extra || []) add(p);
    return compose(W, H, parts);
  }
  // Crouching: the head and torso sink down, the legs fold.
  function crouchPose(o) {
    o = o || {};
    const parts = [
      [ARM_DOWN.slice(0, 6), BX + 1, BY + 14, true],
      [LEGS_CROUCH, BX, BY + 19],
      [TORSO.slice(0, 4), BX, BY + 15],
      [o.head || HEAD, BX, BY + 5],
      [ARM_DOWN.slice(0, 6), BX + 10, BY + 14],
    ];
    for (const p of o.extra || []) parts.push([p[0], BX + p[1], BY + p[2], p[3]]);
    return compose(W, H, parts);
  }
  // Lying flat: turn a standing pose a quarter turn and cut the empty rows.
  function lying(rows) {
    const r = spriteRows(rows);
    const turned = [];
    for (let c = 0; c < r[0].length; c++) {
      let line = '';
      for (let y = r.length - 1; y >= 0; y--) line += r[y][c] || '.';
      turned.push(line);
    }
    while (turned.length && !/[^.]/.test(turned[0])) turned.shift();
    while (turned.length && !/[^.]/.test(turned[turned.length - 1])) turned.pop();
    return turned;
  }

  const idle = pose({});
  const SPRITES = {
    idle,
    idle2: pose({ headY: 1, back: [ARM_DOWN, 1, 10, true], front: [ARM_DOWN, 10, 10] }),
    walk1: pose({ legs: LEGS_WALK1, front: [ARM_SWING_F, 10, 9], back: [ARM_SWING_B, -1, 9] }),
    walk2: pose({ legs: LEGS_WALK2 }),
    walk3: pose({ legs: LEGS_WALK1, front: [ARM_SWING_B, 6, 9], back: [ARM_SWING_F, 2, 9] }),
    run1: pose({ legs: LEGS_WALK1, headX: 1, front: [ARM_SWING_F, 10, 9], back: [ARM_SWING_B, -1, 9] }),
    run2: pose({ legs: LEGS_WALK2, headX: 1 }),
    run3: pose({ legs: LEGS_JUMP, headX: 1, front: [ARM_SWING_B, 6, 9], back: [ARM_SWING_F, 2, 9] }),
    jump: pose({ legs: LEGS_JUMP, front: [ARM_UP, 10, -2] }),
    fall: pose({ legs: LEGS_WALK2, front: [ARM_SWING_F, 10, 9], back: [ARM_SWING_B, -1, 9] }),
    crouch: crouchPose(),
    hurt: pose({ head: HEAD_HURT, headX: -1, legs: LEGS_WALK2, front: [ARM_UP, 10, -2], back: [ARM_UP, 1, -2, true] }),
    tumble: pose({ head: HEAD_HURT, legs: LEGS_JUMP, front: [ARM_SWING_F, 10, 9], back: [ARM_UP, 1, -2, true] }),
    ledge: pose({ legs: LEGS_WALK2, front: [ARM_UP, 10, -2], back: [ARM_UP, 1, -2, true] }),
    grab: pose({ front: [ARM_FWD, 9, 11], back: [ARM_FWD, 7, 13] }),
    taunt: pose({ legs: LEGS_STAND, front: [ARM_UP, 10, -2] }),
    punch: pose({ legs: LEGS_WALK1, front: [ARM_FWD, 9, 11] }),
    punch2: pose({ legs: LEGS_WALK1, headX: 1, front: [ARM_FWD, 9, 12], back: [ARM_SWING_B, -1, 9] }),
    kick: pose({ legs: LEGS_KICK }),
    windup: pose({ legs: LEGS_WALK1, front: [ARM_BACK, -6, 10], back: null }),
    reachUp: pose({ legs: LEGS_STAND, front: [ARM_UP, 10, -2], back: [ARM_UP, 1, -2, true] }),
    sweep: crouchPose({ extra: [[LEG_SWEEP, 12, 19]] }),
    fairUp: pose({ legs: LEGS_JUMP, front: [ARM_UP, 10, -2] }),
    fairDown: pose({ legs: LEGS_JUMP, front: [ARM_FWD, 9, 14] }),
    spin1: pose({ legs: LEGS_WALK2, front: [ARM_FWD, 9, 11], back: [mirror(ARM_FWD), -5, 11] }),
    headbutt: pose({ legs: LEGS_STAND, headY: -2, back: [ARM_SWING_B, -1, 9], front: [ARM_SWING_B, 6, 9] }),
    stomp: pose({ legs: LEGS_WALK2, front: [ARM_UP, 10, -2], back: [ARM_UP, 1, -2, true] }),
    // Effects (drawn as projectiles).
    fireball: ['..ooo..', '.offfo.', 'offFffo', 'ofFFFfo', 'offFffo', '.offfo.', '..ooo..'],
    fireball2: ['..ooo..', '.ofFfo.', 'offFffo', 'oFFfFFo', 'offFffo', '.ofFfo.', '..ooo..'],
    // Cappy: his cap with eyes, spinning (seen from the side, then edge-on).
    cappy: ['...ooooo...', '..orrrrro..', '.orrwwwrro.', '.orwooowro.', 'orrrrrrrrro', 'ooooooooooo', '.ooooooooo.'],
    cappy2: ['..ooo..', '.orrro.', '.orwro.', 'orrrrro', 'ooooooo'],
  };
  SPRITES.land = SPRITES.crouch;
  SPRITES.shield = SPRITES.crouch;
  SPRITES.dodge = SPRITES.crouch;
  SPRITES.walk4 = SPRITES.walk2;
  SPRITES.run4 = SPRITES.run2;
  SPRITES.helpless = SPRITES.fall;
  SPRITES.held = SPRITES.hurt;
  SPRITES.dizzy = pose({ head: HEAD_HURT, legs: LEGS_WALK2 });
  SPRITES.down = lying(SPRITES.hurt);
  SPRITES.spin2 = mirror(SPRITES.spin1);
  SPRITES.bkick = mirror(SPRITES.kick);
  SPRITES.sweepBack = mirror(SPRITES.sweep);
  // The dive: a flying pose, arms first (the arms-up pose turned on its side).
  SPRITES.dive = lying(SPRITES.reachUp);

  // The hammer for his forward smash (from the Mario & Luigi games): it swings
  // from behind his head (frame 0) to straight out in front (frame 14).
  function drawHammer(ctx, me, f) {
    if (f > 26) return;
    const k = clamp(f / 14, 0, 1);
    ctx.save();
    ctx.translate(me.x + me.face * 4, me.y - 14);
    ctx.scale(me.face, 1);
    ctx.rotate(-2.4 + k * 2.4);   // from up-and-back to forward
    rect(ctx, 0, -1, 15, 3, '#8a5a2a');      // the wooden handle
    rect(ctx, 13, -6, 8, 13, '#5a5a66');     // the head
    rect(ctx, 14, -5, 2, 11, '#a8a8b8');
    ctx.restore();
  }

  // Super Star: while it lasts he is invincible, runs faster, sparkles in
  // rainbow colors, and anyone he touches gets knocked away (like in the games).
  const STAR_TIME = 360;
  function superStar(me) {
    const t = me.vars.star;
    if (!t) return;
    me.vars.star--;
    me.intang = Math.max(me.intang, 2);
    if (me.ground && Math.abs(me.vx) > 0.5) me.vx = clamp(me.vx * 1.06, -3.6, 3.6);
    if (t % 3 === 0) spawnFx('star', me.x + rand(-8, 8), me.y - rand(0, 24), { color: `hsl(${(t * 20) % 360},100%,65%)`, size: 0.7 });
    if (t % 24 === 0) sfx.tone(988, 0.08, { type: 'square', vol: 0.08 });
    me.vars.starHit = me.vars.starHit || {};
    for (const o of opponents(me)) {
      if ((me.vars.starHit[o.uid] || 0) > G.t) continue;
      if (Math.abs(o.x - me.x) < (o.w + me.w) / 2 + 2 && o.y > me.y - me.h - 2 && o.y - o.h < me.y + 2) {
        me.vars.starHit[o.uid] = G.t + 40;
        hitFighter(o, { dmg: 12, ang: 50, bkb: 70, kbg: 85, fx: 'bigspark' }, me.x, me);
      }
    }
  }

  addFighter({
    id: 'mario', name: 'Mario', series: 'Super Mario',
    stage: 'mushroom', order: 1,
    stats: { weight: 98, w: 12, h: 23, walk: 1.6, run: 2.45, air: 1.7, gravity: 0.12, fall: 2.1, fastFall: 3.4,
      jump: 3.4, shortHop: 2.3, djump: 3.3 },
    palette: PAL,
    // Colour swaps: classic, Fire Mario, Luigi-ish, Wario-ish, black, Builder.
    alts: [
      {},
      { r: '#f8f8f8', d: '#c0c0c8', b: '#e02a2e', n: '#9a1a22' },
      { r: '#30b040', d: '#1c7028', b: '#283898', n: '#18205c' },
      { r: '#f0e040', d: '#b0a020', b: '#a040c0', n: '#602880' },
      { r: '#2a2a2a', d: '#101010', b: '#d8c060', n: '#987c28' },
      { r: '#f08020', d: '#b05010', b: '#5a5ad0', n: '#30307a' },
    ],
    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2', 'run3', 'run2'] },
    portrait: compose(16, 10, [[HEAD, 0, 0]]),

    passive(me) {
      // Bouncing off Cappy works only once until you land.
      if (me.ground) me.vars.capBounce = false;
      superStar(me);
    },

    moves: {
      // ----- Ground attacks -----
      jab: { len: 18, pose: [[0, 'punch'], [8, 'idle']], next: 'jab2', nextWin: [3, 16], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 10, y: -13, r: 6, dmg: 2.2, ang: 361, bkb: 8, kbg: 25 }] },
      jab2: { len: 18, pose: [[0, 'punch2'], [8, 'idle']], next: 'jab3', nextWin: [3, 16], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 11, y: -12, r: 6, dmg: 1.7, ang: 361, bkb: 8, kbg: 25 }] },
      jab3: { len: 30, pose: [[0, 'kick'], [16, 'idle']], sfx: [[3, 'swing']],
        hits: [{ f: [4, 5], x: 14, y: -9, r: 7, dmg: 4, ang: 361, bkb: 50, kbg: 120 }] },
      ftilt: { len: 26, pose: [[0, 'kick'], [14, 'idle']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 15, y: -10, r: 7, dmg: 7, ang: 361, bkb: 8, kbg: 100 }] },
      utilt: { len: 30, pose: [[0, 'idle'], [4, 'reachUp'], [16, 'idle']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 11], x: 7, y: -27, r: 7, dmg: 5.5, ang: 96, bkb: 26, kbg: 127, id: 0 },
               { f: [5, 11], x: -2, y: -28, r: 7, dmg: 5.5, ang: 96, bkb: 26, kbg: 127, id: 0 }] },
      dtilt: { len: 22, pose: [[0, 'crouch'], [4, 'sweep'], [14, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 16, y: -3, r: 7, dmg: 7, ang: 80, bkb: 35, kbg: 55 }] },
      dash: { len: 38, pose: [[0, 'kick'], [26, 'crouch']], slide: true, vel: [[0, { vx: 3.2 }]], sfx: [[5, 'swing']],
        hits: [{ f: [6, 9], x: 14, y: -8, r: 8, dmg: 8, ang: 65, bkb: 60, kbg: 60, id: 0 },
               { f: [10, 22], x: 12, y: -8, r: 7, dmg: 5, ang: 65, bkb: 40, kbg: 40, id: 0 }] },

      // ----- Smash attacks (hold Attack to charge) -----
      // Forward smash: a hammer swing (Mario & Luigi). Slow, his strongest hit.
      // The hammer's head is the strong part; the handle near him is weaker.
      fsmash: { len: 52, smash: true, chargeAt: 8, pose: [[0, 'windup'], [13, 'punch'], [38, 'idle']], sfx: [[13, 'swingBig']],
        hits: [{ f: [14, 16], x: 21, y: -12, r: 8, dmg: 17, ang: 361, bkb: 30, kbg: 98, id: 0 },
               { f: [14, 16], x: 10, y: -14, r: 6, dmg: 12, ang: 361, bkb: 25, kbg: 95, id: 0 }],
        draw: drawHammer },
      // Up smash: the block punch. He hops and punches straight up, like hitting a
      // ?-block from below, and a coin pops out of whoever he hits.
      usmash: { len: 46, smash: true, chargeAt: 6, pose: [[0, 'crouch'], [8, 'jump'], [30, 'fall']], vel: [[8, { vy: -1.8 }]],
        sfx: [[8, 'jump']],
        hits: [{ f: [9, 13], x: 4, y: -30, r: 9, dmg: 15, ang: 88, bkb: 32, kbg: 98 }],
        hit(me, t) { spawnFx('coin', t.x, t.y - t.h, {}); sfx.play('coin'); } },
      // Down smash: the Spin from Super Mario Galaxy. One fast twirl that hits
      // both sides at once, with sparkles.
      dsmash: { len: 40, smash: true, chargeAt: 4, pose: [[0, 'crouch'], [6, 'spin1'], [9, 'spin2'], [12, 'spin1'], [15, 'spin2'], [22, 'idle']],
        sfx: [[7, 'whoosh']],
        start(me) { spawnFx('star', me.x, me.y - 12, { color: '#ffe060', size: 1.4 }); },
        hits: [{ f: [8, 11], x: 13, y: -11, r: 8, dmg: 12, ang: 30, bkb: 25, kbg: 95, id: 0 },
               { f: [8, 11], x: -13, y: -11, r: 8, dmg: 12, ang: 30, bkb: 25, kbg: 95, reverse: true, id: 1 }] },

      // ----- Aerials -----
      nair: { len: 40, air: true, land: 6, autocancel: [[0, 2], [32, 40]], pose: [[0, 'kick']], sfx: [[3, 'swing']],
        hits: [{ f: [3, 4], x: 8, y: -11, r: 8, dmg: 8, ang: 361, bkb: 10, kbg: 100, id: 0 },
               { f: [5, 27], x: 8, y: -11, r: 7, dmg: 5, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      // Forward air: the dive from Super Mario 64 and Odyssey, flying arms first.
      fair: { len: 40, air: true, land: 12, pose: [[0, 'fairUp'], [5, 'dive'], [26, 'fall']], vel: [[5, { vx: 1.2, add: true }]],
        sfx: [[5, 'whoosh']],
        hits: [{ f: [6, 9], x: 10, y: -8, r: 8, dmg: 11, ang: 361, bkb: 25, kbg: 95, id: 0 },
               { f: [10, 18], x: 9, y: -8, r: 7, dmg: 7, ang: 361, bkb: 15, kbg: 90, id: 0 }] },
      bair: { len: 33, air: true, land: 6, pose: [[0, 'bkick'], [20, 'fall']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 8], x: -14, y: -10, r: 7, dmg: 10.5, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 },
               { f: [9, 16], x: -13, y: -10, r: 6, dmg: 7, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 }] },
      uair: { len: 30, air: true, land: 6, pose: [[0, 'jump'], [4, 'reachUp'], [14, 'fall']], sfx: [[4, 'swing']],
        hits: [{ f: [4, 8], x: 2, y: -27, r: 9, dmg: 7, ang: 70, bkb: 15, kbg: 120 }] },
      // Down air: the classic stomp. Jump on someone's head: it sends them DOWN
      // (a meteor smash), and Mario bounces off them like off a Goomba.
      dair: { len: 34, air: true, land: 10, pose: [[0, 'jump'], [6, 'stomp'], [24, 'fall']], sfx: [[6, 'swing']],
        hits: [{ f: [7, 18], x: 0, y: 1, r: 8, dmg: 9, ang: 275, bkb: 15, kbg: 80 }],
        hit(me) { me.vy = -3; sfx.tone(600, 0.08, { type: 'square', vol: 0.12, slide: 1200 }); } },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 14, y: -12, r: 7 } },
      pummel: { len: 14, pose: [[0, 'punch'], [8, 'grab']], pummel: { f: 3, dmg: 1.3 } },
      fthrow: { len: 30, pose: [[0, 'grab'], [10, 'punch']], throw: { f: 12, dmg: 8, ang: 45, bkb: 60, kbg: 60 } },
      // Back throw: spins them round and round, then lets go. His best throw for KOs.
      bthrow: { len: 40, pose: [[0, 'spin1'], [6, 'spin2'], [12, 'spin1'], [18, 'spin2'], [24, 'spin1'], [30, 'spin2']],
        throw: { f: 30, dmg: 11, ang: 45, bkb: 60, kbg: 70, back: true }, sfx: [[8, 'whoosh']] },
      uthrow: { len: 30, pose: [[0, 'grab'], [10, 'reachUp']], throw: { f: 12, dmg: 7, ang: 90, bkb: 70, kbg: 70 } },
      dthrow: { len: 30, pose: [[0, 'grab'], [12, 'crouch']], throw: { f: 16, dmg: 5, ang: 60, bkb: 70, kbg: 40 } },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'sweep'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 14, y: -6, r: 9, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials -----
      // Neutral: Fireball (the Fire Flower power). Bounces along the floor.
      nspec: { len: 40, iasa: 34, pose: [[0, 'windup'], [12, 'punch'], [30, 'idle']], sfx: [[14, 'fire']], drift: 0.8,
        proj: [[15, { x: 12, y: -14, vx: 2.6, vy: 0.8, grav: 0.18, bounce: 2.2, life: 75, r: 4, dmg: 5, ang: 361, bkb: 15, kbg: 25,
          frames: ['fireball', 'fireball2'], fx: 'fire' }]],
        ai: { use: 'projectile', range: 160 } },
      // Side: Cappy (Super Mario Odyssey). He throws his cap; it flies out,
      // slows down, then comes back to him, hitting on the way out AND back.
      // In the air he bounces off it once, like Odyssey's cap jump.
      sspec: { len: 34, pose: [[0, 'windup'], [8, 'punch'], [24, 'idle']], sfx: [[9, 'whoosh']], drift: 0.7,
        start(me) { if (!me.ground && !me.vars.capBounce) { me.vars.capBounce = true; me.vy = -2.6; } },
        proj: [[9, { x: 12, y: -17, vx: 3.8, life: 90, r: 6, dmg: 6, ang: 361, bkb: 20, kbg: 45, pierce: true, maxHits: 2,
          ghost: true, frames: ['cappy', 'cappy2'],
          tick(p) {
            const o = p.owner;
            if (p.t < 20) { p.vx *= 0.93; return; }
            if (p.t === 20) p.hitSet.clear();   // it can hit the same fighter again on the way back
            const dx = o.x - p.x, dy = (o.y - 17) - p.y, d = Math.hypot(dx, dy) || 1;
            p.vx = (dx / d) * 3.6;
            p.vy = (dy / d) * 3.6;
            if (d < 10 || o.state === 'dead') p.dead = true;
          } }]],
        ai: { use: 'projectile', range: 110 } },
      // Up: the Spin Jump (Super Mario World). He spins upward, hitting
      // all around him, then falls helpless.
      uspec: { len: 42, helpless: true, edgeStop: false, drift: 0.5,
        pose: [[0, 'crouch'], [3, 'spin1'], [6, 'spin2'], [9, 'spin1'], [12, 'spin2'], [15, 'spin1'], [18, 'spin2'], [21, 'spin1'], [26, 'fall']],
        vel: [[3, { vx: 1, vy: -4.6 }]], sfx: [[3, 'jump'], [9, 'swing'], [15, 'swing']],
        hits: [3, 7, 11, 15].map((n, k) => ({ f: [n, n + 1], x: 0, y: -14, r: 12, dmg: 2, ang: 90, wkb: 40, kbg: 100, id: k }))
          .concat([{ f: [19, 20], x: 0, y: -16, r: 13, dmg: 4, ang: 70, bkb: 50, kbg: 120, id: 9 }]),
        ai: { use: 'recover' } },
      // Down: the Ground Pound (Super Mario 64 onward). He flips in mid-air,
      // hangs for a moment, then slams straight down. Hitting someone on the way
      // down sends them DOWN; landing makes a shockwave on both sides.
      // On the ground he hops up first.
      dspec: { len: 44, drift: 0.2, noGravity: [4, 14], landInto: 'dspecLand',
        pose: [[0, 'crouch'], [4, 'spin1'], [7, 'spin2'], [10, 'spin1'], [14, 'stomp']],
        start(me) { if (me.ground) { me.ground = null; me.vy = -2.6; } },
        vel: [[4, { vx: 0, vy: 0 }], [14, { vx: 0, vy: 5 }]], sfx: [[14, 'whoosh']],
        hits: [{ f: [15, 44], x: 0, y: 0, r: 9, dmg: 13, ang: 280, bkb: 30, kbg: 80 }] },
      dspecLand: { len: 22, pose: [[0, 'crouch'], [12, 'idle']], sfx: [[0, 'explode']],
        start(me) { shake(3); spawnFx('dust', me.x - 10, me.y, { size: 1.4 }); spawnFx('dust', me.x + 10, me.y, { size: 1.4 }); },
        hits: [{ f: [1, 3], x: 16, y: -4, r: 10, dmg: 8, ang: 70, bkb: 50, kbg: 60, id: 0 },
               { f: [1, 3], x: -16, y: -4, r: 10, dmg: 8, ang: 70, bkb: 50, kbg: 60, reverse: true, id: 1 }],
        ai: { use: 'never' } },

      taunt: { len: 60, pose: [[0, 'taunt'], [40, 'idle']], ai: { use: 'never' },
        start(me) { say(me, 'Wahoo!', 40); sfx.play('coin'); } },

      // Final Smash: Super Star. He grabs a star and for 6 seconds is invincible,
      // faster, and knocks away anyone he touches (see superStar above).
      final: { len: 30, intang: [0, 30], pose: [[0, 'taunt'], [20, 'idle']], sfx: [[0, 'final']],
        start(me) { me.vars.star = STAR_TIME; me.vars.starHit = {}; spawnFx('ring', me.x, me.y - 12, { size: 2, color: '#ffe060' }); },
        ai: { use: 'attack' } },
    },
  });
})();
