/* =====================================================================
   fighters/knuckles.js: KNUCKLES THE ECHIDNA (Sonic the Hedgehog, SEGA).

   Knuckles isn't playable in Super Smash Bros. Ultimate (he's an Assist
   Trophy there), so his moveset mixes that Assist Trophy (the
   punch-punch-uppercut string and the gliding) with his moves from the
   Sonic games: Spin Attack and Spin Dash (curling into a ball), Homing
   Attack, Maximum Heat Knuckles Attack, Spiral Upper, Hammer Punch, Drill
   Claw and digging underground. The damage numbers are made up to sit in
   the same range as Mario's, a bit stronger and slower because Knuckles
   is a heavy hitter.

   Special things to know:
   - He GLIDES: after both jumps, hold Jump while falling (stats.glide).
     The engine does the gliding itself; we only draw a 'glide' picture.
   - Many moves turn him into a spinning ball. The ball pictures are made
     by a little function (ballRows) instead of typed by hand, and a draw
     hook swaps them every few frames so the ball looks like it spins.
   - Up special (Spiral Upper) doesn't leave him helpless the first time
     in each jump: afterwards he can still glide (see passive()).
   ===================================================================== */
(() => {
  // Palette: one letter per color (see sprites.js).
  const PAL = {
    o: '#1a0c12',   // outline
    r: '#e0282e', d: '#9a1422', R: '#ff7468',   // red fur, darker red, shine
    w: '#ffffff', g: '#c4c4d4',   // white mitts and chest crescent, mitt shade
    s: '#f6c494', t: '#c88a5c',   // tan muzzle, muzzle shade
    e: '#8a3cc8',   // purple eyes
    h: '#d81e2a', H: '#86101a',   // shoes (their own letters, so colour swaps can keep them)
    y: '#f8d030',   // yellow shoe strap
    n: '#2ca048',   // green shoe cuffs
    f: '#ff7a1c', F: '#ffe060',   // fire
  };

  /* ----- The parts. Every pose is a 38 x 28 picture with the body's
     top-left corner at (BX, BY), so the feet land on the bottom row and
     the body is centred (the anchor is the middle of the bottom row).
     The canvas is wide because his punches reach a long way. */
  const W = 38, H = 28, BX = 12, BY = 4;

  // His head, facing right: a round red head, one white eye patch with a
  // purple eye, and the tan muzzle with a black nose poking forward.
  const HEAD = [
    '.....oooooo.....',
    '...oorrrrrroo...',
    '..orrRRRrrrrro..',
    '.orrRRrrrrrrrro.',
    '.orrrrrrrrooooo.',
    'orrrrrrrrowwweo.',
    'orrrrrrrrowwweo.',
    'odrrrrrrrossssoo',
    '.odrrrrrssssssoo',
    '..odrrrssstsso..',
    '...oodrrsssoo...',
    '.....ooooooo....',
  ];
  // Eyes squeezed shut, for getting hit.
  const HEAD_HURT = HEAD.map((r, k) => (k === 5 ? r.replace(/[we]/g, 'o') : k === 6 ? r.replace(/[we]/g, 'r') : r));
  // The dreadlocks: long red spikes hanging down the back of his head.
  // They're drawn behind the head so only the part below and behind it shows.
  const DREADS = [
    '...oooo.',
    '..orrrro',
    '.orrdrro',
    'ordrdrro',
    'ordrdrro',
    'ordrdro.',
    'ordrdro.',
    'ordrdro.',
    '.odrdro.',
    '.oo.oo..',
  ];
  // His body, with the white crescent on his chest.
  const TORSO = [
    '..orrrrrrro..',
    '.orwrrrrrwro.',
    'orrwwrrrwwrro',
    'orrrwwwwwrrro',
    'odrrrrrrrrrro',
    '.odrrrrrrrro.',
    '.odrrrrrrrro.',
  ];
  // Legs and his big shoes (green cuff, yellow strap, white sole).
  const LEGS_STAND = [
    '...odrro.odrro...',
    '...odrro.odrro...',
    '..onnnnoonnnnno..',
    '.ohhyyhhohhhyyhho',
    'ohhhhhhhohhhhhhho',
    'oggggggoogggggggo',
    '.oooooo..ooooooo.',
  ];
  const LEGS_WALK1 = [
    '...odrro.odrro......',
    '..odrro...odrro.....',
    '.onnnno....onnnno...',
    'ohhyyhho...ohhyyhho.',
    'ohhhhhhho..ohhhhhhho',
    'ogggggggo..ogggggggo',
    '.ooooooo....ooooooo.',
  ];
  const LEGS_WALK2 = [
    '....odrrro.......',
    '....odrrro.......',
    '...onnnnnno......',
    '..ohhyyhhhho.....',
    '..ohhhhhhhhho....',
    '..ogggggggggo....',
    '...ooooooooo.....',
  ];
  const LEGS_JUMP = [
    '...odrro.odrrro..',
    '...odrro..onnnno.',
    '..onnnno.ohhyyhho',
    '.ohhyyhhoohhhhhho',
    'ohhhhhhhooggggggo',
    'oggggggo..oooooo.',
    '.oooooo..........',
  ];
  const LEGS_CROUCH = [
    '..odrrrrrrrrro...',
    '.onnnnoonnnnnno..',
    'ohhyyhhohhhyyhhho',
    'oggggggogggggggo.',
    '.oooooo.ooooooo..',
  ];
  // One leg kicking straight out (used, mirrored, for the back air).
  const LEGS_KICK = [
    '...odrrrrrrrrrronnho..',
    '...odrrooooooooonnhhho',
    '..onnnno.......ohyyhho',
    '.ohhyyhho......ohhhhho',
    'ohhhhhhho......ogggggo',
    'ogggggggo.......ooooo.',
    '.ooooooo..............',
  ];
  // Arms. The mitts are big, with two spikes on each fist ('w' bumps).
  const ARM_DOWN = ['.oro...', '.orro..', 'owwwwo.', 'owwwwwo', 'owgwgwo', '.ooooo.'];
  const ARM_SWING_F = ['oro....', '.orro..', '..owwwwo', '.owwwwwo', '.owgwgwo', '..ooooo.'];
  const ARM_SWING_B = mirror(ARM_SWING_F);
  const ARM_FWD = [
    '........ooooo..',
    'oooooooowwwwwo.',
    'orrrrrrowwwwwwo',
    'odddddrowgwgwo.',
    'oooooooowwwwwwo',
    '........oooooo.',
  ];
  const ARM_BACK = mirror(ARM_FWD);
  const ARM_UP = [
    '.o..o..',
    'owoowo.',
    'owwwwwo',
    'owwwwwo',
    'owgwgwo',
    '.ooroo.',
    '..oro..',
    '..oro..',
    '..oro..',
    '..oro..',
    '..oro..',
  ];
  // An arm reaching down and forward, fist on the floor (Hammer Punch, digging).
  const ARM_SLAM = [
    'oro.....',
    '.orro...',
    '..orro..',
    '...orro.',
    '...owwwwo',
    '..owwwwwo',
    '..owgwgwo',
    '...ooooo.',
  ];

  // Builds one pose. o = { legs, head, front, back, extra, headX, headY }:
  // `front`/`back` are [part, x, y] relative to the body corner; `extra` is
  // more parts drawn last. Order: back arm, legs, torso, dreads, head, front arm.
  function pose(o) {
    const parts = [];
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
    add(o.back === undefined ? [ARM_DOWN, 0, 11, true] : o.back);
    add([o.legs || LEGS_STAND, o.legsX || 0, 17]);
    add([TORSO, 1, 11]);
    add([DREADS, (o.headX || 0) - 4, (o.headY || 0) + 5]);
    add([o.head || HEAD, o.headX || 0, o.headY || 0]);
    add(o.front === undefined ? [ARM_DOWN, 9, 11] : o.front);
    for (const p of o.extra || []) add(p);
    return compose(W, H, parts);
  }
  // Crouching: the head and torso sink down, the legs fold.
  function crouchPose(o) {
    o = o || {};
    const parts = [];
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
    add(o.back === undefined ? [ARM_DOWN.slice(0, 5), 0, 15, true] : o.back);
    add([LEGS_CROUCH, 0, 19]);
    add([TORSO.slice(0, 5), 1, 15]);
    add([DREADS.slice(0, 8), -4, 9]);
    add([o.head || HEAD, 0, 4]);
    add(o.front === undefined ? [ARM_DOWN.slice(0, 5), 9, 15] : o.front);
    for (const p of o.extra || []) add(p);
    return compose(W, H, parts);
  }
  // Lying flat: turn a standing pose a quarter turn and cut the empty rows
  // (the head ends up on the right, face down). Also used for gliding.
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
  // Upside down (head at the bottom): diving fists-first.
  const upsideDown = rows => spriteRows(rows).slice().reverse();

  // The spinning ball (Spin Attack, Spin Dash, Homing Attack, jumps). It's
  // worked out with a little maths instead of typed: every pixel inside a
  // circle is red, with dark stripes (his dreadlocks) that turn with `phase`
  // and a white patch (a mitt) that goes round and round.
  function ballRows(phase) {
    const rows = [];
    for (let y = 0; y < 16; y++) {
      let line = '';
      for (let x = 0; x < 16; x++) {
        const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx) + phase;
        const wrapped = Math.atan2(Math.sin(a), Math.cos(a));
        if (d > 7.9) line += '.';
        else if (d > 6.6) line += 'o';
        else if (Math.abs(wrapped - 1) < 0.45 && d > 3 && d < 6) line += 'w';
        else if (dx + dy < -5 && d > 2.5 && d < 5.5) line += 'R';
        else line += Math.floor((wrapped / (Math.PI * 2)) * 6 + 6 + d * 0.15) % 2 ? 'd' : 'r';
      }
      rows.push(line);
    }
    return rows;
  }
  const ballPose = k => compose(W, H, [[ballRows(k * Math.PI / 2), Math.floor(W / 2) - 8, H - 16]]);
  const BALLS = ['ball1', 'ball2', 'ball3', 'ball4'];

  const idle = pose({});
  const uppercut = pose({ legs: LEGS_JUMP, front: [ARM_UP, 10, -3], back: [ARM_SWING_B, -2, 11] });
  const SPRITES = {
    idle,
    idle2: pose({ headY: 1, back: [ARM_DOWN, 0, 12, true], front: [ARM_DOWN, 9, 12] }),
    walk1: pose({ legs: LEGS_WALK1, legsX: -2, front: [ARM_SWING_F, 9, 11], back: [ARM_SWING_B, -2, 11] }),
    walk2: pose({ legs: LEGS_WALK2 }),
    walk3: pose({ legs: LEGS_WALK1, legsX: -2, front: [ARM_SWING_B, 7, 11], back: [ARM_SWING_F, 1, 11, true] }),
    // Running: leaning forward, fists pumping.
    run1: pose({ legs: LEGS_WALK1, legsX: -2, headX: 2, front: [ARM_SWING_F, 11, 11], back: [ARM_SWING_B, -3, 11] }),
    run2: pose({ legs: LEGS_WALK2, headX: 2 }),
    run3: pose({ legs: LEGS_JUMP, headX: 2, front: [ARM_SWING_B, 8, 11], back: [ARM_SWING_F, 1, 11, true] }),
    fall: pose({ legs: LEGS_JUMP, front: [ARM_SWING_F, 10, 10], back: [ARM_SWING_B, -2, 10] }),
    crouch: crouchPose(),
    hurt: pose({ head: HEAD_HURT, headX: -1, legs: LEGS_WALK2, front: [ARM_UP, 10, -2], back: [ARM_UP, 0, -2, true] }),
    tumble: pose({ head: HEAD_HURT, legs: LEGS_JUMP, front: [ARM_SWING_F, 10, 9], back: [ARM_UP, 0, -2, true] }),
    ledge: pose({ legs: LEGS_WALK2, front: [ARM_UP, 9, -4], back: [ARM_UP, 1, -4, true] }),
    grab: pose({ front: [ARM_FWD, 8, 11], back: [ARM_FWD, 6, 13] }),
    taunt: pose({ legs: LEGS_STAND, front: [ARM_UP, 10, -2], back: [ARM_SWING_B, -2, 11] }),
    punch: pose({ legs: LEGS_WALK1, legsX: -2, front: [ARM_FWD, 8, 11] }),
    punch2: pose({ legs: LEGS_WALK1, legsX: -2, headX: 1, front: [ARM_SWING_B, 7, 11], back: [ARM_FWD, 7, 12] }),
    uppercut,
    uppercutB: mirror(uppercut),   // the same, turned around: two of these make him spin
    upStand: pose({ front: [ARM_UP, 10, -3], back: [ARM_SWING_B, -2, 11] }),
    windup: pose({ legs: LEGS_WALK1, legsX: -2, front: [ARM_BACK, -9, 11], back: null }),
    lowPunch: crouchPose({ front: [ARM_FWD, 8, 16] }),
    hammer: crouchPose({ front: [ARM_SLAM, 8, 12], back: [ARM_SLAM, 5, 12] }),
    dig: crouchPose({ front: [ARM_SLAM, 9, 13], back: [mirror(ARM_SLAM), -5, 13] }),
    hammerUp: pose({ legs: LEGS_JUMP, front: [ARM_UP, 9, -4], back: [ARM_UP, 6, -3] }),
    hammerDown: pose({ legs: LEGS_JUMP, front: [ARM_SLAM, 9, 13], back: [ARM_SLAM, 6, 13] }),
    kick: pose({ legs: LEGS_KICK }),
    hidden: ['.'],   // underground during Dig: nothing to draw
  };
  BALLS.forEach((n, k) => { SPRITES[n] = ballPose(k); });
  SPRITES.jump = SPRITES.ball1;   // jumps are a spin ball, like in the Sonic games
  SPRITES.land = SPRITES.crouch;
  SPRITES.shield = SPRITES.crouch;
  SPRITES.dodge = SPRITES.crouch;
  SPRITES.walk4 = SPRITES.walk2;
  SPRITES.run4 = SPRITES.run2;
  SPRITES.helpless = pose({ head: HEAD_HURT, legs: LEGS_WALK2, front: [ARM_SWING_F, 10, 10], back: [ARM_SWING_B, -2, 10] });
  SPRITES.held = SPRITES.hurt;
  SPRITES.dizzy = pose({ head: HEAD_HURT, legs: LEGS_WALK2 });
  SPRITES.down = lying(SPRITES.hurt);
  SPRITES.bkick = mirror(SPRITES.kick);
  // Gliding: arms up, turned on his side, so he flies belly-down with fists forward.
  SPRITES.glide = lying(pose({ legs: LEGS_WALK2, front: [ARM_UP, 9, -4], back: [ARM_UP, 6, -3] }));
  // Drill Claw: the arms-up pose upside down, fists pointing at the floor.
  SPRITES.drill = upsideDown(SPRITES.hammerUp);

  // Draws the ball picture that matches the clock, so curled-up moves spin.
  function drawSpin(ctx, me) {
    const n = BALLS[Math.floor(G.t / 2) % 4];
    drawSprite(ctx, SPRITES[n], me.pal, me.x, me.y, me.face < 0);
  }
  // The closest opponent within `range` pixels (or null). overGround: only
  // count opponents who have solid ground somewhere below them.
  function nearestFoe(me, range, overGround) {
    let best = null, bd = range;
    for (const o of opponents(me)) {
      if (o.state === 'respawn') continue;
      if (overGround && !groundBelow(o.x, o.y)) continue;
      const d = Math.hypot(o.x - me.x, o.y - me.y);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  // Bouncing off whoever he rolled into, like in the Sonic games.
  function bounceOff(me) {
    me.vx = -me.face * 1.2;
    me.vy = -2.8;
    me.ground = null;
    me.nextHitMul = 1;
    endMove(me);
  }
  // A ball move's pose list: the ball for the whole move (drawSpin animates it).
  const BALL_POSE = [[0, 'ball1']];

  addFighter({
    id: 'knuckles', name: 'Knuckles', series: 'Sonic the Hedgehog',
    stage: 'angelisland', order: 3,
    // Heavy, medium speed, falls fairly fast, and glides.
    stats: { weight: 108, w: 14, h: 24, walk: 1.4, run: 2.5, air: 1.45, airAcc: 0.09, gravity: 0.14, fall: 2.5, fastFall: 3.9,
      jump: 3.4, shortHop: 2.25, djump: 3.2, glide: { fall: 0.6, speed: 2.2 } },
    palette: PAL,
    // Colour swaps: classic red, Super Knuckles pink, purple, gold, shadow black, green.
    alts: [
      {},
      { r: '#f070b4', d: '#b04080', R: '#ffb4dc' },
      { r: '#7a44c4', d: '#4a2284', R: '#aa80ea', h: '#3a3a44', H: '#1c1c24' },
      { r: '#f0a422', d: '#b06a10', R: '#ffd478', n: '#3060d0' },
      { r: '#3a3a4a', d: '#1e1e2a', R: '#64647c', e: '#e03030', y: '#e03030' },
      { r: '#30a454', d: '#1c6a32', R: '#74da8c', n: '#e8e8e8' },
    ],
    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2', 'run3', 'run2'] },
    portrait: compose(18, 12, [[DREADS.slice(0, 7), 0, 5], [HEAD, 2, 0]]),

    passive(me) {
      // Air-only limits reset when he lands or grabs a ledge.
      if (me.ground || me.state === 'ledge') {
        me.vars.homedInAir = false;
        me.vars.airDashUsed = false;
        me.vars.spiralUsed = false;
        me.vars.spiralGlide = false;
      }
      // After the first Spiral Upper of a jump he isn't helpless: he can glide.
      // (The move is marked helpless so he can grab ledges during it; here
      // we change 'helpless' back to a normal fall, with no jumps left.)
      if (me.state === 'helpless' && me.vars.spiralGlide) {
        me.state = 'air';
        me.vars.spiralGlide = false;
        me.jumpsLeft = 0;
      }
      // A fix for CPUs only: when a CPU is knocked or falls off the stage during
      // a long aerial, it starts holding Jump before the aerial ends, so it never
      // "presses" Jump again and can't use its double jump. If that happens over
      // a pit, count the held Jump as a fresh press.
      if (me.cpu && me.state === 'air' && me.in.jump && !me.pr.jump && me.vars.cpuJumpHeld > 6 &&
          me.jumpsLeft > 0 && me.vy > 0.5 && !groundBelow(me.x, me.y)) me.pr.jump = true;
      me.vars.cpuJumpHeld = me.in.jump ? (me.vars.cpuJumpHeld || 0) + 1 : 0;
      // The same thing for the up special: a CPU that "used" it during an
      // aerial (when it couldn't come out) is still holding Special, so it
      // gets its Spiral Upper now.
      if (me.cpu && me.state === 'air' && me.in.special && !me.pr.special && me.vars.cpuSpecHeld > 6 &&
          !me.vars.spiralUsed && me.vy > 0.5 && !groundBelow(me.x, me.y)) {
        me.in.y = -1;
        const main = mainPlatform();
        me.in.x = main && me.x < main.x + main.w / 2 ? 0.6 : -0.6;   // toward the stage
        me.pr.special = true;
      }
      me.vars.cpuSpecHeld = me.in.special ? (me.vars.cpuSpecHeld || 0) + 1 : 0;
    },

    moves: {
      // ----- Ground attacks -----
      // Jab: punch, punch, uppercut (his Assist Trophy combo).
      jab: { len: 18, pose: [[0, 'punch'], [8, 'idle']], next: 'jab2', nextWin: [3, 16], sfx: [[1, 'swing']],
        hits: [{ f: [3, 4], x: 15, y: -13, r: 6, dmg: 2.5, ang: 361, bkb: 10, kbg: 25 }] },
      jab2: { len: 18, pose: [[0, 'punch2'], [8, 'idle']], next: 'jab3', nextWin: [3, 16], sfx: [[1, 'swing']],
        hits: [{ f: [3, 4], x: 14, y: -12, r: 6, dmg: 2, ang: 361, bkb: 10, kbg: 25 }] },
      jab3: { len: 32, pose: [[0, 'crouch'], [4, 'uppercut'], [20, 'idle']], sfx: [[4, 'swingBig']], vel: [[4, { vx: 0.6 }]],
        hits: [{ f: [5, 8], x: 9, y: -20, r: 8, dmg: 5, ang: 80, bkb: 55, kbg: 105 }] },
      // Forward tilt: a big stepping punch.
      ftilt: { len: 28, pose: [[0, 'windup'], [6, 'punch'], [18, 'idle']], vel: [[6, { vx: 1.2 }]], sfx: [[6, 'swing']],
        hits: [{ f: [7, 9], x: 18, y: -13, r: 7, dmg: 9.5, ang: 361, bkb: 12, kbg: 100 }] },
      // Up tilt: a standing uppercut.
      utilt: { len: 30, pose: [[0, 'crouch'], [4, 'upStand'], [18, 'idle']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 10], x: 10, y: -24, r: 8, dmg: 8, ang: 90, bkb: 35, kbg: 115, id: 0 },
               { f: [6, 10], x: 5, y: -14, r: 6, dmg: 7, ang: 95, bkb: 35, kbg: 110, id: 0 }] },
      // Down tilt: a low jab along the floor.
      dtilt: { len: 22, pose: [[0, 'crouch'], [4, 'lowPunch'], [14, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 18, y: -5, r: 6, dmg: 6.5, ang: 30, bkb: 40, kbg: 55 }] },
      // Dash attack: Spin Attack, rolling forward in a ball.
      dash: { len: 38, pose: BALL_POSE, slide: true, vel: [[2, { vx: 3.3 }]], sfx: [[2, 'whoosh']], draw: drawSpin,
        hits: [{ f: [3, 8], x: 2, y: -8, r: 9, dmg: 9, ang: 60, bkb: 60, kbg: 60, id: 0 },
               { f: [9, 22], x: 2, y: -8, r: 8, dmg: 6, ang: 60, bkb: 45, kbg: 45, id: 0 }] },

      // ----- Smash attacks (hold Attack to charge) -----
      // Forward smash: Maximum Heat Knuckles Attack. The fist catches fire while
      // he charges, then he throws a burning punch.
      fsmash: { len: 50, smash: true, chargeAt: 10, pose: [[0, 'windup'], [13, 'punch'], [36, 'idle']],
        vel: [[13, { vx: 1.6 }]], sfx: [[13, 'fire']],
        hits: [{ f: [14, 16], x: 20, y: -13, r: 8, dmg: 18, ang: 361, bkb: 30, kbg: 98, fx: 'fire', id: 0 },
               { f: [14, 16], x: 10, y: -13, r: 6, dmg: 15, ang: 361, bkb: 30, kbg: 98, fx: 'fire', id: 0 }],
        draw(ctx, me, f) {
          // The burning fist: behind him while charging, out in front when it lands.
          const x = f < 13 ? me.x - me.face * 8 : me.x + me.face * 21, y = me.y - 13;
          if (f > 24) return;
          const flick = (G.t % 4) < 2 ? 1 : 0;
          circle(ctx, x, y, 6 + flick, '#ff7a1c');
          circle(ctx, x, y - 1, 3 + flick, '#ffe060');
        } },
      // Up smash: Spiral Upper, a spinning uppercut that hits a few times.
      usmash: { len: 46, smash: true, chargeAt: 5,
        pose: [[0, 'crouch'], [7, 'uppercut'], [10, 'uppercutB'], [13, 'uppercut'], [16, 'uppercutB'], [19, 'uppercut'], [30, 'idle']],
        sfx: [[8, 'swing'], [14, 'swing'], [19, 'swingBig']],
        hits: [8, 11, 14].map((n, k) => ({ f: [n, n + 1], x: 0, y: -22, r: 11, dmg: 2, ang: 95, wkb: 45, kbg: 100, id: k }))
          .concat([{ f: [19, 21], x: 4, y: -26, r: 11, dmg: 9, ang: 88, bkb: 40, kbg: 100, id: 5 }]) },
      // Down smash: Hammer Punch. He punches the ground and fire bursts up on both sides.
      dsmash: { len: 50, smash: true, chargeAt: 6, pose: [[0, 'hammerUp'], [12, 'hammer'], [36, 'crouch']],
        sfx: [[12, 'explode'], [13, 'fire']],
        hits: [{ f: [13, 16], x: 18, y: -6, r: 9, dmg: 15, ang: 75, bkb: 40, kbg: 92, fx: 'fire', id: 0 },
               { f: [13, 16], x: -18, y: -6, r: 9, dmg: 15, ang: 75, bkb: 40, kbg: 92, fx: 'fire', reverse: true, id: 1 },
               { f: [17, 24], x: 22, y: -22, r: 8, dmg: 10, ang: 85, bkb: 40, kbg: 80, fx: 'fire', id: 0 },
               { f: [17, 24], x: -22, y: -22, r: 8, dmg: 10, ang: 85, bkb: 40, kbg: 80, fx: 'fire', reverse: true, id: 1 }],
        tick(me, f) { if (f === 13) shake(3); },
        draw(ctx, me, f) {
          // Two columns of fire, growing up and then shrinking.
          if (f < 13 || f > 28) return;
          const k = f < 20 ? (f - 13) / 7 : 1 - (f - 20) / 9;
          const hgt = 30 * k;
          for (const side of [-1, 1]) {
            const x = me.x + side * 20;
            rect(ctx, x - 5, me.y - hgt, 10, hgt, '#ff7a1c');
            rect(ctx, x - 3, me.y - hgt * 0.8, 6, hgt * 0.8, '#ffe060');
            circle(ctx, x, me.y - hgt, 5 * k + 1, '#ff7a1c');
          }
        } },

      // ----- Aerials -----
      // Neutral air: a quick spin in a ball.
      nair: { len: 36, air: true, land: 7, autocancel: [[0, 2], [28, 36]], pose: BALL_POSE, draw: drawSpin, sfx: [[3, 'swing']],
        hits: [{ f: [3, 5], x: 0, y: -10, r: 10, dmg: 9, ang: 361, bkb: 15, kbg: 95, id: 0 },
               { f: [6, 20], x: 0, y: -10, r: 9, dmg: 5, ang: 361, bkb: 10, kbg: 90, id: 0 }] },
      // Forward air: both fists brought down hard. The fists send DOWN (a meteor smash).
      fair: { len: 38, air: true, land: 12, pose: [[0, 'hammerUp'], [10, 'hammerDown'], [26, 'fall']], sfx: [[10, 'swingBig']],
        hits: [{ f: [11, 13], x: 15, y: -6, r: 8, dmg: 13, ang: 270, bkb: 20, kbg: 85, id: 0 },
               { f: [11, 13], x: 9, y: -20, r: 7, dmg: 10, ang: 361, bkb: 25, kbg: 90, id: 0 }] },
      // Back air: a kick behind him.
      bair: { len: 34, air: true, land: 8, pose: [[0, 'bkick'], [20, 'fall']], sfx: [[6, 'swing']],
        hits: [{ f: [7, 9], x: -16, y: -9, r: 7, dmg: 12, ang: 361, bkb: 12, kbg: 100, reverse: true, id: 0 },
               { f: [10, 15], x: -14, y: -9, r: 6, dmg: 8, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 }] },
      // Up air: an uppercut overhead.
      uair: { len: 32, air: true, land: 7, pose: [[0, 'fall'], [4, 'uppercut'], [16, 'fall']], sfx: [[5, 'swing']],
        hits: [{ f: [5, 9], x: 6, y: -27, r: 9, dmg: 9, ang: 80, bkb: 20, kbg: 112 }] },
      // Down air: Drill Claw. He stops for a moment, then dives fists-first
      // down and forward. The fists spike. Over a pit he dives gently, so a
      // mistimed Drill Claw doesn't drop him straight to his doom.
      dair: { len: 50, air: true, land: 18, drift: 0.3, noGravity: [0, 32], pose: [[0, 'hammerUp'], [8, 'drill']],
        sfx: [[8, 'whoosh']],
        tick(me, f) {
          if (f < 8) { me.vy = Math.min(me.vy, 0.5) * 0.6; return; }
          if (f <= 32) {
            const safe = groundBelow(me.x + me.face * 24, me.y);
            me.vy = safe ? 4 : 2.4;
            me.vx = me.face * (safe ? 1.5 : 0.6);
          }
        },
        hits: [{ f: [9, 32], x: 4, y: 0, r: 8, dmg: 10, ang: 270, bkb: 18, kbg: 80, id: 0 }] },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 15, y: -12, r: 7 } },
      pummel: { len: 14, pose: [[0, 'punch'], [8, 'grab']], pummel: { f: 3, dmg: 1.5 } },
      // Forward throw: a straight punch.
      fthrow: { len: 30, pose: [[0, 'windup'], [10, 'punch']], throw: { f: 12, dmg: 9, ang: 45, bkb: 60, kbg: 65 }, sfx: [[11, 'swing']] },
      // Back throw: swings them over his shoulder.
      bthrow: { len: 34, pose: [[0, 'grab'], [8, 'upStand'], [16, 'windup']], throw: { f: 18, dmg: 10, ang: 135, bkb: 60, kbg: 70, back: true }, sfx: [[14, 'whoosh']] },
      // Up throw: an uppercut.
      uthrow: { len: 32, pose: [[0, 'crouch'], [10, 'upStand']], throw: { f: 12, dmg: 8, ang: 90, bkb: 65, kbg: 72 }, sfx: [[11, 'swingBig']] },
      // Down throw: a Hammer Punch on top of them.
      dthrow: { len: 34, pose: [[0, 'hammerUp'], [12, 'hammer']], throw: { f: 15, dmg: 6, ang: 70, bkb: 70, kbg: 45 }, sfx: [[14, 'land']] },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'punch'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 16, y: -10, r: 9, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials -----
      // Neutral: Homing Attack. He curls up and stops for a moment, then dashes
      // straight at the nearest opponent (or forward if no one is near). Hitting
      // bounces him up, and in the air that lets him do it again; a second one
      // that misses in the same jump just drops instead of hovering.
      nspec: { len: 38, noGravity: [0, 38], drift: 0, pose: BALL_POSE, draw: drawSpin, sfx: [[0, 'pop'], [10, 'whoosh']],
        hits: [{ f: [10, 24], x: 0, y: -9, r: 11, dmg: 9, ang: 50, bkb: 45, kbg: 70, id: 0 }],
        start(me) {
          me.vars.homeTired = !me.ground && me.vars.homedInAir;
          if (!me.ground) me.vars.homedInAir = true;
        },
        tick(me, f) {
          if (f < 10) {
            me.vx *= 0.8;
            if (!me.ground) me.vy = me.vars.homeTired ? Math.min(me.vy + 0.14, 2.2) : me.vy * 0.6;
            if (f === 9) {
              // Aim at the closest opponent's middle. It only locks on to someone
              // above solid ground, so a chain of Homing Attacks can't drag him
              // off the stage after a foe who is flying away.
              const t = nearestFoe(me, 130, true);
              if (t) {
                const dx = t.x + t.vx * 6 - me.x, dy = (t.y - t.h / 2) - (me.y - 9), n = Math.hypot(dx, dy) || 1;
                me.vars.hvx = dx / n * 4.2;
                me.vars.hvy = dy / n * 4.2;
                if (Math.abs(dx) > 2) me.face = Math.sign(dx);
              } else {
                // No one to lock on to: dash forward (only a short way if there's no floor ahead).
                me.vars.hvx = me.face * (groundBelow(me.x + me.face * 60, me.y) ? 3.6 : 1.2);
                me.vars.hvy = 0;
              }
              if (me.ground && me.vars.hvy > 0) me.vars.hvy = 0;
            }
          } else if (f <= 24) {
            me.vx = me.vars.hvx;
            me.vy = me.vars.hvy;
            if (me.vy < -0.3) me.ground = null;
          } else {
            me.vx *= 0.9;
            if (!me.ground) me.vy = Math.min(me.vy + 0.15, 2.4);
          }
        },
        hit(me) { me.vars.homedInAir = false; bounceOff(me); },
        ai: { use: 'projectile', range: 90 } },

      // Side: Spin Dash. Hold Special to rev up in place (the longer, the faster
      // and harder he rolls), then he shoots forward along the ground.
      sspec: { len: 50, slide: true, pose: BALL_POSE, draw: drawSpin,
        hits: [{ f: [10, 42], x: 0, y: -8, r: 9, dmg: 7, ang: 40, bkb: 50, kbg: 65, id: 0 }],
        start(me) { me.vars.revs = 0; },
        tick(me, f) {
          if (f === 8 && me.in.special && me.vars.revs < 45) {
            // Revving: stay on this frame while Special is held (up to 3/4 of a second).
            me.vars.revs++;
            me.mf--;
            me.vx = 0;
            if (me.vars.revs % 8 === 1) { sfx.play('charge'); spawnFx('dust', me.x - me.face * 9, me.y, { size: 0.8 }); }
            return;
          }
          if (f === 9) {
            sfx.play('whoosh');
            me.nextHitMul = 1 + me.vars.revs / 45 * 0.5;   // a full rev hits 50% harder
          }
          if (f >= 9 && f <= 42) me.vx = me.face * (2.8 + me.vars.revs * 0.035);
        },
        hit(me) { bounceOff(me); },
        end(me) { me.nextHitMul = 1; },
        ai: { use: 'attack', range: 110 } },   // range: CPUs also try it from a distance
      // In the air the Spin Dash is a quick burst forward, once per jump: it helps
      // him get back to the stage (a second one in the same jump is weak).
      sspecAir: { len: 36, noGravity: [0, 36], drift: 0.3, pose: BALL_POSE, draw: drawSpin, sfx: [[4, 'whoosh']],
        hits: [{ f: [5, 20], x: 0, y: -8, r: 9, dmg: 6, ang: 45, bkb: 40, kbg: 60, id: 0 }],
        start(me) { me.vars.airDashTired = me.vars.airDashUsed; me.vars.airDashUsed = true; },
        tick(me, f) {
          const tired = me.vars.airDashTired;
          if (f === 4) { me.vx = me.face * (tired ? 1.4 : 3.6); if (!tired) me.vy = -1.4; }
          if (tired || f > 20) me.vy = Math.min(me.vy + 0.14, 2.4);
          else if (f > 4) me.vy = approach(me.vy, 0, 0.1);
        },
        hit(me) { bounceOff(me); },
        ai: { use: 'recover', side: true } },

      // Up: Spiral Upper. He rises in a spinning uppercut. The first one in each
      // jump leaves him able to glide afterwards (see passive() at the top).
      uspec: { len: 34, helpless: true, land: 10, edgeStop: false, drift: 0.5,
        pose: [[0, 'crouch'], [3, 'uppercut'], [6, 'uppercutB'], [9, 'uppercut'], [12, 'uppercutB'], [15, 'uppercut'], [18, 'uppercutB'], [21, 'uppercut']],
        vel: [[3, { vx: 0.8, vy: -4.6 }]], sfx: [[3, 'jump'], [8, 'swing'], [16, 'swing']],
        hits: [{ f: [3, 4], x: 6, y: -16, r: 9, dmg: 4, ang: 85, bkb: 60, kbg: 30, id: 0 }]
          .concat([7, 11, 15].map((n, k) => ({ f: [n, n + 1], x: 2, y: -22, r: 9, dmg: 1.5, ang: 90, wkb: 40, kbg: 100, id: k + 1 })))
          .concat([{ f: [19, 20], x: 4, y: -24, r: 10, dmg: 4, ang: 75, bkb: 60, kbg: 115, id: 6 }]),
        start(me) {
          me.vars.spiralTired = me.vars.spiralUsed;
          me.vars.spiralUsed = true;
          me.jumpsLeft = 0;   // after it he can glide, but not jump again
        },
        end(me) { me.vars.spiralGlide = !me.vars.spiralTired; },
        ai: { use: 'recover' } },

      // Down: Dig. He burrows into the ground (invisible and can't be hit),
      // tunnels toward the nearest opponent on the same floor, then pops up
      // under them with an uppercut.
      dspec: { len: 62, pose: [[0, 'crouch'], [4, 'dig'], [14, 'hidden'], [40, 'uppercut'], [52, 'idle']], intang: [12, 40],
        sfx: [[5, 'land'], [12, 'land'], [40, 'swingBig']],
        hits: [{ f: [40, 44], x: 3, y: -16, r: 11, dmg: 13, ang: 85, bkb: 55, kbg: 80 }],
        start(me) {
          const t = nearestFoe(me, 120);
          me.vars.digTarget = t && Math.abs(t.y - me.y) < 24 ? t : null;
        },
        tick(me, f) {
          if (f < 14 || f >= 40 || !me.ground) return;
          const t = me.vars.digTarget, p = me.ground;
          if (t && t.state !== 'dead') {
            // Tunnel toward them, but never past the end of the floor he's on.
            const tx = clamp(t.x, p.x + 6, p.x + p.w - 6);
            me.x = approach(me.x, tx, 3.5);
            if (Math.abs(t.x - me.x) > 2) me.face = Math.sign(t.x - me.x);
          }
          if (f % 6 === 0) spawnFx('dust', me.x, me.y, { size: 0.8 });
        },
        draw(ctx, me, f) {
          // A little mound of dirt moving along where he is digging.
          if (f < 14 || f >= 40) return;
          rect(ctx, me.x - 7, me.y - 3, 14, 3, '#7a5a3a');
          rect(ctx, me.x - 4, me.y - 5, 8, 2, '#9a7a52');
          if (G.t % 8 < 4) rect(ctx, me.x - 1, me.y - 7, 2, 2, '#9a7a52');
        },
        ai: { use: 'projectile', range: 110 } },
      // In the air: a fist-first dive straight down that digs in when it lands.
      // (Over a pit it only drops slowly, so it isn't a way to fall to your doom.)
      dspecAir: { len: 40, noGravity: [0, 40], drift: 0.2, pose: [[0, 'hammerUp'], [8, 'drill']], landInto: 'dspec', sfx: [[8, 'whoosh']],
        hits: [{ f: [8, 40], x: 2, y: 2, r: 8, dmg: 8, ang: 270, bkb: 25, kbg: 70 }],
        tick(me, f) {
          if (f < 8) { me.vy = 0; me.vx *= 0.8; return; }
          me.vy = groundBelow(me.x, me.y) ? 4.5 : Math.min(me.vy + 0.2, 2.4);
        } },

      taunt: { len: 60, pose: [[0, 'taunt'], [44, 'idle']], ai: { use: 'never' },
        start(me) { say(me, 'HMPH!', 45); sfx.play('pop'); } },

      // Final Smash: Super Knuckles. He glows gold, rises, then rockets back and
      // forth across the stage, hitting everyone in his way over and over, and
      // ends with one big blast.
      final: { len: 130, intang: [0, 130], noGravity: [0, 130], drift: 0, pose: [[0, 'taunt'], [24, 'glide']],
        sfx: [[0, 'final'], [24, 'whoosh'], [120, 'explode']],
        hits: Array.from({ length: 16 }, (_, k) => ({ f: [26 + k * 6, 27 + k * 6], x: 4, y: -10, r: 18, dmg: 2.5, ang: 80, wkb: 35, kbg: 100, id: k }))
          .concat([{ f: [120, 123], x: 0, y: -12, r: 36, dmg: 14, ang: 45, bkb: 95, kbg: 100, id: 99 }]),
        start(me) {
          me.vx = 0; me.vy = 0;
          const main = mainPlatform();
          me.vars.fsY = (main ? main.y : me.y) - 16;   // he flies just above the floor
        },
        tick(me, f) {
          if (f < 24) { me.vx = 0; me.vy = -0.6; me.ground = null; return; }   // powering up
          if (f >= 116) { me.vx *= 0.8; me.vy = 0; return; }                     // stops for the blast
          me.vx = me.face * 5.5;
          me.vy = (me.vars.fsY - me.y) * 0.2;
          if (me.vy < 0) me.ground = null;
          // Turn around past either end of the stage.
          const main = mainPlatform();
          if (main && ((me.face > 0 && me.x > main.x + main.w + 16) || (me.face < 0 && me.x < main.x - 16))) {
            me.face = -me.face;
            sfx.play('whoosh');
          }
          if (f % 4 === 0) spawnFx('star', me.x - me.face * 12, me.y - 10 + randInt(-6, 6), { color: '#ffe060' });
        },
        draw(ctx, me, f) {
          // The golden glow: a pulsing aura and a gold tint over his sprite.
          const pulse = 0.35 + 0.2 * Math.sin(G.t / 3);
          ctx.save();
          ctx.globalAlpha = pulse;
          circle(ctx, me.x, me.y - 12, 18 + (G.t % 6), '#ffe060');
          ctx.restore();
          const spr = SPRITES[f < 24 ? 'taunt' : 'glide'];
          drawSprite(ctx, spr, me.pal, me.x, me.y, me.face < 0, { solid: '#ffd020', alpha: 0.55 });
          if (f >= 118 && f <= 126) circle(ctx, me.x, me.y - 12, (f - 116) * 5, 'rgba(255,240,140,0.6)');
        },
        ai: { use: 'attack' } },
    },
  });
})();
