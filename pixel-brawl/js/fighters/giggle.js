/* =====================================================================
   fighters/giggle.js: GIGGLE (DiEM Archive's cartoons).

   Giggle is a little white demon from DiEM's animated shorts: wide
   pointy ears, dot eyes, a big fanged grin, stitches down his chest,
   black claws on his hands and feet and a black devil tail with an
   arrow tip. He's known for GAMBLING at roulette, always betting on 17 BLACK,
   so his specials are bets: a roulette spin, an "all in" that makes his next
   hit random, and a Final Smash that is one giant spin of the wheel.
   (The "LET'S GO GAMBLING / aw dang it" lines belong to the Gambling Guy, not him.)
   He has never been in a Smash game, so this moveset is made up (a
   DRAFT the owner will fix later). The numbers are in the same range
   as Mario's, a little weaker per hit because Giggle is quick and light.
   The structure is copied from mario.js: PARTS + pose() + compose().
   ===================================================================== */
(() => {
  // Palette: one letter per color (see sprites.js).
  const PAL = {
    o: '#120c16',   // outline
    w: '#f6f4f8', g: '#c4bfd2',   // white fur, its shade
    p: '#e6a0b4',   // inside of the ears
    e: '#0c0a10',   // dot eyes
    m: '#9a1830', M: '#e04858',   // mouth, tongue
    s: '#7a7088',   // chest stitches
    k: '#363044', K: '#7a7096',   // black claws and tail, their shine (a little lighter than the outline so they show)
    y: '#ffd23f', Y: '#fff3b0', n: '#b07a10',   // gold coin
    u: '#8a8890', U: '#c8c6d0',   // a dull "tails" coin
  };

  /* ----- The parts. Every pose is a 36 x 28 picture with the body's
     top-left corner at (BX, BY). The canvas is wider than Mario's (36,
     not 32) because the tail sticks out behind him. The body's middle is
     column 18, the middle of the picture, so the anchor is right. */
  const W = 36, H = 28, BX = 9, BY = 4;

  // His head is big and wide: the ears stick out to both sides.
  const HEAD = [
    'o................o',
    'oo..............oo',
    'owo....oooo....owo',
    'owwo.oowwwwoo.owwo',
    '.owpwwwwwwwwwwpwo.',
    '..owwwwwwwwwwwwo..',
    '..owwwewwwwwewwo..',
    '..owwwwwwwwwwwwo..',
    '..owoooooooooowo..',   // the grin...
    '..owowmmmmmmwowo..',   // ...with a fang at each end
    '...owwoooooowwo...',
  ];
  // Eyes squeezed shut, for getting hit.
  const HEAD_HURT = HEAD.map((r, i) => (i === 6 ? '..owwoowwwwoowwo..' : r));
  // Mouth wide open, for the fang bite (one row taller).
  const HEAD_OPEN = HEAD.slice(0, 8).concat([
    '..owoooooooooowo..',
    '..owowmmmmmmwowo..',
    '..owommMMMMmmowo..',
    '...owoooooooowo...',
  ]);
  // The torso, with a row of stitches down the middle of his chest.
  const TORSO = [
    'owwwwswwgo',
    'owwwssswgo',
    'owwwwswwgo',
    'owwwssswgo',
    'owwwwswwgo',
    'owwwssswgo',
    'owwwwwwwgo',
  ];
  // Short legs with clawed feet (the claws point forward).
  const LEGS_STAND = [
    '.owwwwwwwgo.',
    '.owwo..owwo.',
    '.owwo..owwo.',
    '.owwo..owwo.',
    'owwwk.owwwk.',
    'oooookoooook',
  ];
  const LEGS_WALK1 = [
    '.owwwwwwwgo..',
    'owwo....owwo.',
    'owwo.....owwo',
    'owo......owwo',
    'owwwk...owwwk',
    'oooook..oooook',
  ];
  const LEGS_WALK2 = [
    '..owwwwwwgo.',
    '...owwwwwo..',
    '...owwowwo..',
    '...owwowwo..',
    '..owwwwwwk..',
    '..oooooooook',
  ];
  const LEGS_JUMP = [
    '.owwwwwwwgo.',
    '.owwo.owwwwo',
    '.owwo.owwwwk',
    'owwwk..oooook',
    'oooook.......',
    '.............',
  ];
  const LEGS_CROUCH = [
    '.owwwwwwwwgo.',
    'owwwkoowwwwk.',
    'oooookoooooook',
  ];
  // Arms: white with black claws (the hand is k, the claw tips stick out).
  const ARM_DOWN = ['.o.', 'owo', 'owo', 'owo', 'kkk', 'k.k'];
  const ARM_SWING_F = ['o...', 'owo.', '.owo', '.owo', '.kkk', '.k.k'];
  const ARM_SWING_B = ['...o', '.owo', 'owo.', 'owo.', 'kkk.', 'k.k.'];
  // Reaching forward, claws spread (the claw swipes).
  const ARM_FWD = [
    'oooooo.k',
    'owwwwwkk',
    'ogggggkkk',
    'oooooo.k',
  ];
  const ARM_UP = ['k.k', 'kkk', 'owo', 'owo', 'owo', 'owo', 'owo'];
  const ARM_DOWNLONG = ARM_UP.slice().reverse();   // claws pointing at the floor (down air)
  const ARM_BACK = ['..oooooo', 'kkowwwwo', 'kkoggggo', '..oooooo'];

  // The tail. It's drawn first (behind the body) and comes out of his lower back.
  const TAIL_UP = [
    '..o....',
    '.oKo...',
    'oKkko..',
    '.okko..',
    '..kk...',
    '..kK...',
    '..kK...',
    '...kK..',
    '...kKk.',
    '....kKk',
    '......k',
  ];
  // Straight out behind him (back air, the end of the tail whip).
  const TAIL_BACK = [
    '.oo.......',
    'oKkokkkkkk',
    'oKkoKKKKKK',
    '.oo.......',
  ];
  // Swung round to the front along the floor (the tail sweep).
  const TAIL_FWD = mirror(TAIL_BACK);
  // Squashed into a coil, like a spring (up special wind-up).
  const TAIL_COIL = [
    '..kkkkk.',
    '.kK.....',
    '..kkkkk.',
    '.......K',
    '..kkkkk.',
    '.kK.....',
    '..kkkkkk',
  ];

  // Builds one pose. o = { legs, head, front, back, tail, extra }:
  // `front`/`back`/`tail` are [part, x, y] relative to the body corner.
  // Order: tail, back arm, legs, torso, head, front arm, extras.
  function pose(o) {
    const parts = [];
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
    add(o.tail === undefined ? [TAIL_UP, -2, 7] : o.tail);
    add(o.back === undefined ? [ARM_DOWN, 2, 11] : o.back);
    add([o.legs || LEGS_STAND, (o.legsX || 0) + 3, 18]);
    add([TORSO, 4, 11]);
    add([o.head || HEAD, o.headX || 0, o.headY || 0]);
    add(o.front === undefined ? [ARM_DOWN, 13, 11] : o.front);
    for (const p of o.extra || []) add(p);
    return compose(W, H, parts);
  }
  // Crouching: the head and torso sink down, the legs fold.
  // Same [part, x, y] style as pose(); `tail: null` leaves the tail out
  // (when an extra part draws it somewhere else).
  function crouchPose(o) {
    o = o || {};
    const parts = [];
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
    add(o.tail === undefined ? [TAIL_UP, -2, 11] : o.tail);
    add(o.back === undefined ? [ARM_DOWN, 2, 16] : o.back);
    add([LEGS_CROUCH, 2, 21]);
    add([TORSO.slice(0, 5), 4, 16]);
    add([o.head || HEAD, 0, 6]);
    add(o.front === undefined ? [ARM_DOWN, 13, 16] : o.front);
    for (const p of o.extra || []) add(p);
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

  const SPRITES = {
    idle: pose({}),
    idle2: pose({ headY: 1, back: [ARM_DOWN, 2, 12], front: [ARM_DOWN, 13, 12], tail: [TAIL_UP, -3, 8] }),
    walk1: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_SWING_F, 13, 11], back: [ARM_SWING_B, 0, 11] }),
    walk2: pose({ legs: LEGS_WALK2 }),
    walk3: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_SWING_B, 12, 11], back: [ARM_SWING_F, 2, 11], tail: [TAIL_UP, -3, 8] }),
    run1: pose({ legs: LEGS_WALK1, legsX: -1, headX: 1, front: [ARM_SWING_F, 14, 11], back: [ARM_SWING_B, -1, 11], tail: [TAIL_BACK, -6, 14] }),
    run2: pose({ legs: LEGS_WALK2, headX: 1, tail: [TAIL_BACK, -6, 15] }),
    run3: pose({ legs: LEGS_JUMP, headX: 1, front: [ARM_SWING_B, 12, 11], back: [ARM_SWING_F, 2, 11], tail: [TAIL_BACK, -6, 14] }),
    jump: pose({ legs: LEGS_JUMP, front: [ARM_UP, 13, 6], back: [ARM_UP, 2, 6] }),
    fall: pose({ legs: LEGS_WALK2, front: [ARM_SWING_F, 13, 10], back: [ARM_SWING_B, 0, 10], tail: [TAIL_UP, -3, 6] }),
    crouch: crouchPose(),
    hurt: pose({ head: HEAD_HURT, headX: -1, legs: LEGS_WALK2, front: [ARM_UP, 13, 5], back: [ARM_UP, 2, 5] }),
    tumble: pose({ head: HEAD_HURT, legs: LEGS_JUMP, front: [ARM_SWING_F, 13, 10], back: [ARM_UP, 2, 5], tail: [TAIL_BACK, -6, 13] }),
    ledge: pose({ legs: LEGS_WALK2, front: [ARM_UP, 12, -4], back: [ARM_UP, 3, -4] }),
    grab: pose({ front: [ARM_FWD, 12, 11], back: [ARM_FWD, 10, 13] }),
    taunt: pose({ legs: LEGS_STAND, front: [ARM_UP, 13, 5] }),
    // Claw swipes.
    swipe: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_FWD, 12, 11] }),
    swipe2: pose({ legs: LEGS_WALK1, legsX: -1, headX: 1, front: [ARM_SWING_B, 12, 11], back: [ARM_FWD, 10, 13] }),
    swipeBoth: pose({ legs: LEGS_WALK1, legsX: -1, headX: 1, front: [ARM_FWD, 12, 10], back: [ARM_FWD, 11, 13] }),
    windup: pose({ legs: LEGS_WALK1, legsX: -1, headX: -1, front: [ARM_BACK, -6, 11], back: null }),
    clawUp: pose({ legs: LEGS_STAND, front: [ARM_UP, 13, 5] }),
    clawsUp: pose({ legs: LEGS_STAND, headY: 1, front: [ARM_UP, 13, 4], back: [ARM_UP, 2, 4] }),
    clawLow: crouchPose({ front: [ARM_FWD, 12, 18], back: [ARM_FWD, 10, 20] }),
    tailSweep: crouchPose({ tail: null, extra: [[TAIL_FWD, 13, 20]] }),
    tailWhip: pose({ legs: LEGS_JUMP, tail: [TAIL_BACK, -8, 13], front: [ARM_SWING_F, 13, 10] }),
    bite: pose({ legs: LEGS_JUMP, head: HEAD_OPEN, headY: -1, front: [ARM_SWING_B, 12, 11], tail: [TAIL_UP, -3, 9] }),
    spike: pose({ legs: LEGS_JUMP, headY: -1, front: [ARM_DOWNLONG, 13, 14], back: [ARM_DOWNLONG, 2, 14] }),
    pounce: pose({ legs: LEGS_JUMP, legsX: -3, headX: 2, headY: 1, front: [ARM_FWD, 13, 11], back: [ARM_FWD, 12, 14], tail: [TAIL_BACK, -9, 15] }),
    springLoad: crouchPose({ tail: null, extra: [[TAIL_COIL, -1, 17]] }),
    allin: pose({ legs: LEGS_WALK1, legsX: -1, headX: 1, front: [ARM_FWD, 12, 14], back: [ARM_FWD, 10, 15] }),
    // Effects (the coin projectiles).
    coin: ['..ooo..', '.oyyyo.', 'oyYyyno', 'oyYnyno', 'oyyyyno', '.onnno.', '..ooo..'],
    coin2: ['.ooo.', 'oyYno', 'oyYno', 'oyYno', 'oyYno', 'oynno', '.ooo.'],
    coinDud: ['.ooo.', 'ouUuo', 'oUuuo', 'ouuuo', '.ooo.'],
  };
  SPRITES.land = SPRITES.crouch;
  SPRITES.shield = SPRITES.crouch;
  SPRITES.dodge = crouchPose({ tail: [TAIL_UP, -4, 12] });
  SPRITES.walk4 = SPRITES.walk2;
  SPRITES.run4 = SPRITES.run2;
  SPRITES.helpless = pose({ head: HEAD_HURT, legs: LEGS_WALK2, front: [ARM_SWING_F, 13, 10], back: [ARM_SWING_B, 0, 10] });
  SPRITES.held = SPRITES.hurt;
  SPRITES.dizzy = pose({ head: HEAD_HURT, legs: LEGS_WALK2 });
  SPRITES.down = lying(SPRITES.hurt);
  SPRITES.tailWhipF = mirror(SPRITES.tailWhip);   // the same whip seen from the other side: a spin
  SPRITES.clawLowBack = mirror(SPRITES.clawLow);

  // A random multiplier for All In. More middle values than extremes, like real odds.
  const BETS = [0.5, 0.75, 1.25, 1.5, 2];
  const betText = m => 'x' + m;

  // A tiny stack of poker chips sliding forward (drawn by All In).
  function drawChips(ctx, x, y) {
    const cols = ['#e02a2e', '#2a2a2a', '#30b040'];
    for (let k = 0; k < 4; k++) {
      rect(ctx, x - 3, y - 2 - k * 2, 7, 2, cols[k % 3]);
      rect(ctx, x - 2, y - 2 - k * 2, 1, 2, '#ffffff');
    }
  }

  // A roulette wheel drawn at (x, y), turned by `angle`: red and black pockets
  // all the way round, one green zero, and a white ball. `result` (like
  // '17 BLACK') is written under it once the ball has landed.
  const WHEEL_POCKETS = 18;
  function drawWheel(ctx, x, y, r, angle, ballAngle, result) {
    ctx.save();
    circle(ctx, x, y, r + 2, '#5a3a08');   // the wooden rim
    for (let k = 0; k < WHEEL_POCKETS; k++) {
      const a0 = angle + (k / WHEEL_POCKETS) * Math.PI * 2, a1 = a0 + (Math.PI * 2) / WHEEL_POCKETS;
      ctx.fillStyle = k === 0 ? '#20a040' : k % 2 ? '#d02a2e' : '#1a1a1a';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a0, a1); ctx.closePath(); ctx.fill();
    }
    circle(ctx, x, y, r * 0.45, '#8a5a20');   // the middle
    circle(ctx, x, y, r * 0.2, '#ffd23f');
    circle(ctx, x + Math.cos(ballAngle) * r * 0.8, y + Math.sin(ballAngle) * r * 0.8, Math.max(1.5, r * 0.12), '#ffffff');
    ctx.restore();
    if (result) pxText(ctx, result, x, y + r + 4, 6, { align: 'center', color: result.includes('RED') ? '#ff6060' : '#ffffff', shadow: '#000' });
  }
  // Spins the wheel: 17 black about 1 time in 4, another black or a red otherwise.
  function spinRoulette(chance17) {
    if (Math.random() < chance17) return { kind: '17', text: '17 BLACK!' };
    const n = randInt(1, 36);
    const black = n !== 17 && Math.random() < 0.5;
    return black ? { kind: 'black', text: (n === 17 ? 20 : n) + ' BLACK' } : { kind: 'red', text: 'RED ' + n };
  }
  addFighter({
    id: 'giggle', name: 'Giggle', series: 'DiEM Archive',
    stage: 'roylair', order: 9,
    // Medium-light and quick: runs and drifts a bit faster than Mario, but flies farther.
    stats: { weight: 88, w: 12, h: 22, walk: 1.7, run: 2.7, dashFrames: 9, air: 1.8, airAcc: 0.11, gravity: 0.13,
      fall: 2.2, fastFall: 3.5, jump: 3.4, shortHop: 2.3, djump: 3.3 },
    palette: PAL,
    // Colour swaps: white, red demon, shadow (white claws), jackpot gold, ice blue, slime green.
    alts: [
      {},
      { w: '#f07070', g: '#b83a3a', p: '#ffd0a0', s: '#6a1820' },
      { w: '#5a5268', g: '#3c3448', p: '#c05080', s: '#1c1626', k: '#e0d8ec', K: '#ffffff', e: '#ff4040' },
      { w: '#ffe27a', g: '#d0a030', p: '#ff9050', s: '#7a5810' },
      { w: '#b0dcff', g: '#6aa0d8', p: '#ffffff', s: '#30507a' },
      { w: '#bff0a0', g: '#78b860', p: '#f0a0d0', s: '#2c5a20' },
    ],
    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2', 'run3', 'run2'] },
    portrait: compose(18, 11, [[HEAD, 0, 0]]),

    passive(me) {
      // The air Pounce only gives a little lift once until he lands.
      if (me.ground) me.vars.pounced = false;
      // While a bet from All In is waiting, its number floats over his head now and then,
      // so you know his next hit is boosted (or weakened).
      if (me.nextHitMul !== 1 && G.t % 40 === 0) {
        spawnFx('text', me.x, me.y - me.h - 16, { text: betText(me.nextHitMul), life: 30, fontSize: 5,
          color: me.nextHitMul > 1 ? '#ffd23f' : '#a0a0b0' });
      }
    },

    moves: {
      // ----- Ground attacks: claw swipes -----
      jab: { len: 16, pose: [[0, 'swipe'], [7, 'idle']], next: 'jab2', nextWin: [3, 14], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 11, y: -12, r: 6, dmg: 2, ang: 361, bkb: 8, kbg: 25 }] },
      jab2: { len: 16, pose: [[0, 'swipe2'], [7, 'idle']], next: 'jab3', nextWin: [3, 14], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 11, y: -10, r: 6, dmg: 1.8, ang: 361, bkb: 8, kbg: 25 }] },
      // Both claws at once to finish the combo.
      jab3: { len: 28, pose: [[0, 'windup'], [4, 'swipeBoth'], [16, 'idle']], sfx: [[4, 'swingBig']],
        hits: [{ f: [5, 6], x: 13, y: -11, r: 8, dmg: 4.5, ang: 361, bkb: 45, kbg: 110 }] },
      ftilt: { len: 26, pose: [[0, 'windup'], [5, 'swipe'], [15, 'idle']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 8], x: 15, y: -12, r: 7, dmg: 8, ang: 361, bkb: 8, kbg: 100, id: 0 },
               { f: [6, 8], x: 8, y: -12, r: 6, dmg: 6.5, ang: 361, bkb: 8, kbg: 100, id: 0 }] },
      // Up tilt: a claw swipe in an arc over his head.
      utilt: { len: 28, pose: [[0, 'idle'], [4, 'clawUp'], [15, 'idle']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 10], x: 6, y: -28, r: 7, dmg: 6, ang: 95, bkb: 30, kbg: 120, id: 0 },
               { f: [5, 10], x: -3, y: -26, r: 7, dmg: 6, ang: 95, bkb: 30, kbg: 120, id: 0 }] },
      // Down tilt: the tail sweep. Low and long, pops them up a little.
      dtilt: { len: 22, pose: [[0, 'crouch'], [4, 'tailSweep'], [14, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 18, y: -3, r: 7, dmg: 6, ang: 75, bkb: 40, kbg: 50, id: 0 },
               { f: [5, 7], x: 9, y: -3, r: 6, dmg: 5, ang: 75, bkb: 40, kbg: 50, id: 0 }] },
      // Dash attack: a pounce, claws first.
      dash: { len: 36, pose: [[0, 'crouch'], [4, 'pounce'], [24, 'crouch']], slide: true, vel: [[4, { vx: 3.4 }]], sfx: [[4, 'whoosh']],
        hits: [{ f: [5, 9], x: 13, y: -10, r: 8, dmg: 9, ang: 50, bkb: 55, kbg: 65, id: 0 },
               { f: [10, 20], x: 11, y: -10, r: 7, dmg: 6, ang: 50, bkb: 40, kbg: 50, id: 0 }] },

      // ----- Smash attacks (hold Attack to charge) -----
      // Forward smash: winds back, then a big two-claw slash. The claw tips are the strong part.
      fsmash: { len: 48, smash: true, chargeAt: 8, pose: [[0, 'windup'], [13, 'swipeBoth'], [32, 'idle']], sfx: [[13, 'swingBig']],
        hits: [{ f: [14, 16], x: 19, y: -12, r: 7, dmg: 16, ang: 361, bkb: 30, kbg: 98, id: 0 },
               { f: [14, 16], x: 10, y: -12, r: 7, dmg: 13.5, ang: 361, bkb: 30, kbg: 98, id: 0 }],
        draw(ctx, me, f) {
          if (f < 13 || f > 18) return;
          // Three claw streaks.
          for (let k = 0; k < 3; k++) rect(ctx, me.x + me.face * (8 + (f - 13) * 2) - (me.face < 0 ? 12 : 0), me.y - 16 + k * 3, 12, 1, '#ffffff');
        } },
      // Up smash: both claws thrust straight up.
      usmash: { len: 44, smash: true, chargeAt: 6, pose: [[0, 'crouch'], [9, 'clawsUp'], [26, 'idle']], sfx: [[10, 'swingBig']],
        hits: [{ f: [10, 13], x: 4, y: -30, r: 8, dmg: 14, ang: 88, bkb: 34, kbg: 96, id: 0 },
               { f: [10, 13], x: -4, y: -30, r: 8, dmg: 14, ang: 88, bkb: 34, kbg: 96, id: 0 },
               { f: [14, 18], x: 0, y: -27, r: 7, dmg: 9, ang: 88, bkb: 30, kbg: 80, id: 0 }] },
      // Down smash: a low claw swipe in front, then behind.
      dsmash: { len: 46, smash: true, chargeAt: 4, pose: [[0, 'crouch'], [5, 'clawLow'], [13, 'crouch'], [15, 'clawLowBack'], [26, 'crouch']],
        sfx: [[6, 'swing'], [16, 'swing']],
        hits: [{ f: [6, 7], x: 16, y: -5, r: 7, dmg: 12, ang: 30, bkb: 25, kbg: 95, id: 0 },
               { f: [16, 17], x: -16, y: -5, r: 7, dmg: 13, ang: 30, bkb: 25, kbg: 95, reverse: true, id: 1 }] },

      // ----- Aerials -----
      // Neutral air: a spin with his tail out, behind then in front.
      nair: { len: 36, air: true, land: 7, autocancel: [[0, 2], [28, 36]], pose: [[0, 'tailWhip'], [6, 'tailWhipF'], [12, 'tailWhip'], [20, 'fall']],
        sfx: [[3, 'swing']],
        hits: [{ f: [3, 6], x: -14, y: -10, r: 8, dmg: 9, ang: 361, bkb: 15, kbg: 100, id: 0 },
               { f: [7, 11], x: 14, y: -10, r: 8, dmg: 9, ang: 361, bkb: 15, kbg: 100, id: 0 },
               { f: [12, 18], x: -12, y: -10, r: 7, dmg: 5, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      fair: { len: 38, air: true, land: 10, pose: [[0, 'windup'], [8, 'swipeBoth'], [24, 'fall']], sfx: [[8, 'swingBig']],
        hits: [{ f: [9, 11], x: 14, y: -11, r: 8, dmg: 11, ang: 361, bkb: 20, kbg: 95, id: 0 },
               { f: [12, 16], x: 12, y: -11, r: 7, dmg: 7, ang: 361, bkb: 15, kbg: 90, id: 0 }] },
      // Back air: the tail whip. The arrow tip at the end hits hardest.
      bair: { len: 34, air: true, land: 8, pose: [[0, 'fall'], [5, 'tailWhip'], [20, 'fall']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 8], x: -19, y: -11, r: 6, dmg: 12, ang: 361, bkb: 12, kbg: 100, reverse: true, id: 0 },
               { f: [6, 8], x: -10, y: -11, r: 6, dmg: 9, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 },
               { f: [9, 14], x: -14, y: -11, r: 6, dmg: 6, ang: 361, bkb: 10, kbg: 90, reverse: true, id: 0 }] },
      // Up air: a fang bite overhead.
      uair: { len: 30, air: true, land: 7, pose: [[0, 'jump'], [4, 'bite'], [16, 'fall']], sfx: [[5, 'swing']],
        hits: [{ f: [5, 8], x: 2, y: -26, r: 8, dmg: 9, ang: 80, bkb: 30, kbg: 110 }] },
      // Down air: both claws slam down. The claws are a meteor smash (sends straight down).
      dair: { len: 44, air: true, land: 16, pose: [[0, 'jump'], [12, 'spike'], [30, 'fall']], sfx: [[13, 'swingBig']],
        hits: [{ f: [14, 16], x: 0, y: -1, r: 7, dmg: 13, ang: 275, bkb: 20, kbg: 90, id: 0 },
               { f: [14, 20], x: 0, y: -8, r: 8, dmg: 9, ang: 361, bkb: 20, kbg: 80, id: 0 }] },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 13, y: -11, r: 7 } },
      // Pummel: a little nibble with his fangs.
      pummel: { len: 14, pose: [[0, 'bite'], [8, 'grab']], pummel: { f: 3, dmg: 1.3 } },
      fthrow: { len: 30, pose: [[0, 'grab'], [10, 'swipeBoth']], throw: { f: 12, dmg: 8, ang: 45, bkb: 60, kbg: 65 } },
      // Back throw: swings them round with his tail and flings them.
      bthrow: { len: 36, pose: [[0, 'grab'], [8, 'tailWhipF'], [16, 'tailWhip']], throw: { f: 18, dmg: 10, ang: 45, bkb: 60, kbg: 72, back: true },
        sfx: [[10, 'whoosh']] },
      uthrow: { len: 30, pose: [[0, 'grab'], [10, 'clawsUp']], throw: { f: 12, dmg: 7, ang: 90, bkb: 70, kbg: 70 } },
      dthrow: { len: 30, pose: [[0, 'grab'], [12, 'spike']], throw: { f: 16, dmg: 6, ang: 70, bkb: 70, kbg: 45 } },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'swipe'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 14, y: -10, r: 9, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials -----
      // Neutral: 17 Black. A little roulette wheel spins over his head and the
      // ball lands: 17 BLACK shoots a fast, strong gold chip; any other black a
      // normal one; red just plops a weak chip out in front of him.
      nspec: { len: 42, iasa: 36, pose: [[0, 'idle'], [4, 'clawUp'], [20, 'swipe'], [32, 'idle']], drift: 0.8,
        sfx: [[3, 'coin']],
        start(me) { me.vars.spin = spinRoulette(0.25); },
        tick(me, f) {
          if (f !== 20) return;
          const s = me.vars.spin;
          say(me, s.text, 40);
          if (s.kind === '17') {
            spawnProjectile(me, { x: 12, y: -13, vx: 5.6, life: 50, r: 5, dmg: 12, ang: 361, bkb: 40, kbg: 60,
              frames: ['coin', 'coin2'], fx: 'coin', hitHook() { sfx.play('coin'); } });
            sfx.play('ball');
          } else if (s.kind === 'black') {
            spawnProjectile(me, { x: 12, y: -13, vx: 4.6, life: 50, r: 4, dmg: 7, ang: 361, bkb: 30, kbg: 45,
              frames: ['coin', 'coin2'], fx: 'coin', hitHook() { sfx.play('coin'); } });
            sfx.play('whoosh');
          } else {
            spawnProjectile(me, { x: 10, y: -14, vx: 1.3, vy: -1.2, grav: 0.2, life: 36, r: 3, dmg: 3, ang: 70, bkb: 10, kbg: 20,
              sprite: 'coinDud' });
            sfx.play('back');
          }
        },
        draw(ctx, me, f) {
          if (f > 30) return;
          // The wheel slows down as it spins; the ball settles at frame 20.
          const spin = f < 20 ? f * (0.6 - f * 0.015) : 6;
          drawWheel(ctx, me.x, me.y - 40, 8, spin, -spin * 1.6, null);
        },
        ai: { use: 'projectile', range: 200 } },      // Side: Pounce. A lunging claw leap forward. On the ground it stops at the edge;
      // in the air it also gives a small hop, once until he lands (so it helps him
      // get back, but can't be used to fly forever).
      sspec: { len: 34, pose: [[0, 'crouch'], [5, 'pounce'], [24, 'crouch']], slide: true, vel: [[5, { vx: 4.2 }]], sfx: [[5, 'whoosh']],
        hits: [{ f: [6, 10], x: 12, y: -10, r: 8, dmg: 10, ang: 45, bkb: 50, kbg: 70, id: 0 },
               { f: [11, 16], x: 11, y: -10, r: 7, dmg: 7, ang: 45, bkb: 40, kbg: 55, id: 0 }] },
      sspecAir: { len: 34, land: 12, drift: 0.4, gravity: 0.8, pose: [[0, 'tailWhip'], [5, 'pounce'], [26, 'fall']], sfx: [[5, 'whoosh']],
        start(me) { me.vars.pounceLift = !me.vars.pounced; me.vars.pounced = true; },
        tick(me, f) { if (f === 5) { me.vx = me.face * 3.6; if (me.vars.pounceLift) me.vy = Math.min(me.vy, -1.6); } },
        hits: [{ f: [6, 10], x: 12, y: -10, r: 8, dmg: 10, ang: 45, bkb: 50, kbg: 70, id: 0 },
               { f: [11, 16], x: 11, y: -10, r: 7, dmg: 7, ang: 45, bkb: 40, kbg: 55, id: 0 }] },
      // Up: Tail Spring. He squashes his tail into a coil and bounces high on it;
      // the spring hits anyone under him, then his claws hit on the way up.
      uspec: { len: 44, helpless: true, edgeStop: false, drift: 0.5, pose: [[0, 'springLoad'], [5, 'jump'], [26, 'helpless']],
        vel: [[5, { vx: 1.0, vy: -5.1 }]], sfx: [[5, 'jump']],
        hits: [{ f: [5, 7], x: 0, y: 0, r: 10, dmg: 8, ang: 85, bkb: 60, kbg: 60, id: 0 },
               { f: [9, 20], x: 3, y: -25, r: 7, dmg: 4, ang: 80, bkb: 45, kbg: 80, id: 1 }],
        draw(ctx, me, f) {
          if (f < 5 || f > 16) return;
          // The tail stretching out below him like an uncoiling spring.
          const len = Math.min(16, (f - 4) * 3);
          for (let k = 0; k < len; k += 2) rect(ctx, me.x - 4 + ((k / 2) % 2 ? 3 : 0) - me.face * 2, me.y - 4 + k, 4, 1, '#363044');
          if (len >= 16) { rect(ctx, me.x - 3 - me.face * 2, me.y + 12, 5, 2, '#363044'); rect(ctx, me.x - 1 - me.face * 2, me.y + 14, 1, 2, '#363044'); }
        },
        ai: { use: 'recover' } },
      // Down: All In. He pushes his chips in: his NEXT hit (not a coin) does a random
      // x0.5 to x2 damage. The engine handles that with me.nextHitMul.
      dspec: { len: 44, iasa: 38, drift: 0.6, pose: [[0, 'idle'], [6, 'allin'], [32, 'idle']],
        tick(me, f) {
          if (f !== 18) return;
          const bet = pick(BETS);
          me.nextHitMul = bet;
          say(me, 'ALL ON 17 BLACK! ' + betText(bet), 60);
          sfx.play(bet > 1 ? 'coin' : 'back');
        },
        draw(ctx, me, f) {
          if (f < 6 || f > 32) return;
          drawChips(ctx, me.x + me.face * (8 + Math.min(10, f - 6)), me.y);
        },
        ai: { use: 'buff' } },

      // Taunt: always the same bet.
      taunt: { len: 60, pose: [[0, 'taunt'], [40, 'idle']], ai: { use: 'never' },
        start(me) { say(me, '17 BLACK!', 60); sfx.play('coin'); spawnFx('coin', me.x + me.face * 6, me.y - 26, {}); } },

      // Final Smash: All on 17 Black. A giant roulette wheel spins over his head.
      // If the ball lands on 17 BLACK (half the time) it hits every opponent hard;
      // anything else still hits everyone, just weaker (never a dud).
      // If an All In bet is waiting, it multiplies the first hit too.
      final: { len: 120, intang: [0, 120], noGravity: [0, 120], pose: [[0, 'clawUp'], [64, 'clawsUp'], [100, 'idle']], sfx: [[0, 'final']],
        start(me) { me.vx = 0; me.vy = 0; me.vars.finalSpin = spinRoulette(0.5); say(me, 'ALL ON 17 BLACK!', 50); },
        tick(me, f) {
          me.vx = 0; me.vy = 0;
          if (f % 12 === 0 && f < 64) sfx.tone(900 + f * 4, 0.04, { type: 'square', vol: 0.1 });   // the ball clicking
          if (f === 64) {
            const s = me.vars.finalSpin, win = s.kind === '17';
            say(me, s.text, 56);
            const h = win ? { dmg: 32, ang: 50, bkb: 95, kbg: 92 } : { dmg: 16, ang: 55, bkb: 70, kbg: 60 };
            for (const t of opponents(me)) {
              if (hitFighter(t, h, me.x, me) === 'hit') spawnFx(win ? 'bigspark' : 'spark', t.x, t.y - t.h / 2, { size: 2 });
            }
            shake(win ? 8 : 4);
            sfx.play(win ? 'explode' : 'zap');
            for (let k = 0; k < 10; k++) spawnFx('coin', me.x + rand(-60, 60), me.y - rand(10, 60), {});
          }
        },
        draw(ctx, me, f) {
          // The wheel rises and spins, slowing down, then the ball settles and the
          // result shows under it.
          const y = me.y - 34 - Math.min(26, f * 0.8);
          const spin = f < 64 ? f * (0.5 - f * 0.0035) : 0;
          drawWheel(ctx, me.x, y, 16, spin, -spin * 1.4 + (f >= 64 ? 1.2 : 0), f >= 64 ? me.vars.finalSpin.text : null);
          if (f >= 64 && f < 80) {
            ctx.save();
            ctx.globalAlpha = 1 - (f - 64) / 16;
            ctx.strokeStyle = me.vars.finalSpin.kind === '17' ? '#ffd23f' : '#c8c6d0';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(me.x, y, 18 + (f - 64) * 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        },
        ai: { use: 'attack' } },    },
  });
})();
