/* =====================================================================
   fighters/bandana-dee.js: BANDANA WADDLE DEE (Kirby series, Nintendo / HAL).

   King Dedede's loyal soldier: a round little Waddle Dee with a blue
   bandana and a spear. He isn't a fighter in Smash Bros. Ultimate, so
   his moves come from Kirby Star Allies, Kirby Fighters 2 and Kirby's
   Return to Dream Land Deluxe, where he plays as the Spear ability:
   Spear Thrust and Multispear Thrust (jab), Skyward Thrust (up tilt and
   up smash), Ground Thrust (down smash), Back Thrust (back air), Moon
   Drop (down air), Spear Throw / Triple Throw (neutral special), Spear
   Barrage (side special) and Waddle Copter (up special). The numbers are
   made up in the same range as Mario's so the two are balanced. He has no
   super move in his games, so his Final Smash (a rain of spears) is made up.

   Built the same way as mario.js: PARTS glued together by compose(). His
   spear is drawn by a little function (spearPart) instead of by hand, so
   it can point at any angle without drawing every angle ourselves.
   ===================================================================== */
(() => {
  const PAL = {
    o: '#2a1418',   // outline
    r: '#ec6a3c', d: '#b23e22', l: '#ff9e74',   // orange-red body, shade, shine
    s: '#fcdcb4', t: '#e6b088',   // peach face, face shade
    e: '#141018', w: '#ffffff',   // eyes, eye shine
    b: '#3474e0', n: '#1c3f98', c: '#8cb8ff',   // blue bandana, dark, light
    y: '#f8bc34', k: '#c07818',   // yellow feet, darker
    h: '#a86a34', j: '#6a3e18',   // spear shaft, butt end
    g: '#dce0ec', G: '#8890a8',   // silver spear tip, its shade
  };

  /* ----- The parts. Every pose is a 60 x 40 picture with the body's
     top-left corner at (BX, BY). The canvas is wide and tall because the
     spear sticks far out in front, behind or above him; the body is
     always in the same spot, so it never jumps between poses. */
  const W = 60, H = 40, BX = 21, BY = 20;

  // He's a ball, so the "head" and the body are one picture (18 x 17).
  // The bandana covers the top; the peach face looks to the right.
  const BODY = [
    '......oooooo......',
    '....oobbbbbboo....',
    '...obbbbbbbbbbo...',
    '..obbbbbbbbcccbo..',
    '.obbbbbbbbbbbbbbo.',
    '.onbbbbbbbbbbbbno.',
    'ornnnnnnnnnnnnnnro',
    'orlrrsssssssssssro',
    'orrrssssswssswssro',
    'orrrsssssesssessro',
    'orrrsssssesssessro',
    'orrrssssssssssssro',
    'orrrrsssssssssstro',
    '.orrrrrtsssssstro.',
    '.odrrrrrttttttrro.',
    '..oddrrrrrrrrrro..',
    '...ooddddddddoo...',
  ];
  // Eyes squeezed into lines, for getting hit.
  const BODY_HURT = BODY.map((r, i) => (i === 8 || i === 10 ? r.replace(/[we]/g, 's') : i === 9 ? r.replace(/e/g, 'o') : r));
  // Crouching squashes the ball: two rows of the face are left out.
  const BODY_CROUCH = BODY.filter((_, i) => i !== 11 && i !== 12);
  // The bandana's knot and its two tails, at the back of his head.
  const KNOT = ['..ooo', '.obbo', 'obbno', 'onbo.', 'obo..', '.o...'];
  const KNOT_FLY = ['.....', 'ooooo', 'obbbo', 'onnbo', '.ooo.', '.....'];   // flapping behind him while running

  const FEET_STAND = [
    '..oyyyyo...oyyyyo.',
    '.oyyyyyyo.oyyyyyyo',
    '.okkkkkko.okkkkkko',
    '..oooooo...oooooo.',
  ];
  const FEET_WALK1 = [
    '.oyyyyo....oyyyyo.',
    'oyyyyyyo..oyyyyyyo',
    'okkkkkko..okkkkkko',
    '.oooooo....oooooo.',
  ];
  const FEET_WALK2 = [
    '....oyyyyyyyyo....',
    '...oyyyyyyyyyyo...',
    '...okkkkkkkkkko...',
    '....oooooooooo....',
  ];
  const FEET_JUMP = [
    '...oyyyo..oyyyo...',
    '...oyyyo..oyyyo...',
    '...okkko..okkko...',
    '....ooo....ooo....',
  ];
  const FEET_CROUCH = FEET_STAND.slice(1);
  // Little stubby arms (front = nearer to us, back = the darker one behind).
  const ARM_F = ['.oo.', 'orlo', 'orro', '.oo.'];
  const ARM_B = ['.oo.', 'oddo', 'oddo', '.oo.'];

  /* ----- The spear. spearPart(angle, length, grip) draws a spear pointing
     at `angle` degrees (0 = forward, 90 = up, 270 = down): a brown shaft
     with a silver tip and an outline. `grip` is how far from the back end
     his hand holds it. It returns the rows plus where the hand goes
     (gx, gy), so pose() can put the spear right in his hand. Spears are
     kept in a cache so each one is only worked out once. */
  const spearCache = {};
  function spearPart(deg, len, grip) {
    const key = deg + ',' + len + ',' + grip;
    if (spearCache[key]) return spearCache[key];
    const dx = Math.cos(rad(deg)), dy = -Math.sin(rad(deg));
    const cells = new Map();
    const put = (x, y, ch) => { const k = x + ',' + y; if (!cells.has(k) || ch !== 'h') cells.set(k, [x, y, ch]); };
    let px = null, py = null;
    for (let k = -grip; k <= len - grip; k++) {
      const x = Math.round(k * dx), y = Math.round(k * dy);
      const fromTip = len - grip - k;
      const ch = fromTip <= 3 ? 'g' : k === -grip ? 'j' : 'h';
      // A slanted line of single pixels only touches at the corners, which looks
      // like a dotted line; adding a corner pixel keeps the shaft solid.
      if (px !== null && x !== px && y !== py) put(x, py, ch);
      put(x, y, ch);
      px = x; py = y;
    }
    // The wide base of the spearhead (two pixels sideways).
    const kb = len - grip - 4;
    for (const s of [-1, 1]) put(Math.round(kb * dx - s * dy), Math.round(kb * dy + s * dx), 'G');
    const list = [...cells.values()];
    const minX = Math.min(...list.map(c => c[0])), maxX = Math.max(...list.map(c => c[0]));
    const minY = Math.min(...list.map(c => c[1])), maxY = Math.max(...list.map(c => c[1]));
    const gw = maxX - minX + 3, gh = maxY - minY + 3;
    const grid = Array.from({ length: gh }, () => Array(gw).fill('.'));
    for (const [x, y, ch] of list) grid[y - minY + 1][x - minX + 1] = ch;
    // Outline: every empty pixel next to a spear pixel becomes 'o'.
    const filled = (x, y) => y >= 0 && y < gh && x >= 0 && x < gw && grid[y][x] !== '.' && grid[y][x] !== 'o';
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      if (grid[y][x] === '.' && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) grid[y][x] = 'o';
    }
    const out = { rows: grid.map(r => r.join('')), gx: -minX + 1, gy: -minY + 1 };
    spearCache[key] = out;
    return out;
  }

  /* Builds one pose. o = {
       spear: [angle, hx, hy, length, grip]  the hand is at (hx, hy) from the body corner,
       spearBehind: true                      draw the spear behind him (carried on his back),
       under: true                            the spear goes behind the body but stays in his hand
                                              (so a forward thrust doesn't cross his face),
       body, bodyX, bodyY, feet, feetY, knot, armY,
       front / back: [part, x, y] (null = no arm), extra: more parts,
       below: N                               extra rows UNDER the feet, for a spear pointing down }
     Drawing order: back arm, legs, body, knot, spear, front arm (holding the spear). */
  function pose(o) {
    const parts = [];
    const add = (p, x, y, flip) => { if (p) parts.push([p, BX + x, BY + y, flip]); };
    const by = o.bodyY || 0, bx = o.bodyX || 0, ay = o.armY || 0;
    let sp = null, hand = null;
    if (o.spear) {
      const [deg, hx, hy, len, grip] = o.spear;
      const s = spearPart(deg, len || 24, grip === undefined ? 6 : grip);
      sp = [s.rows, hx - s.gx, hy - s.gy];
      hand = [hx, hy];
    }
    if (o.back !== null) { const b = o.back || [ARM_B, bx - 1, 10 + by + ay]; add(b[0], b[1], b[2]); }
    if (sp && o.spearBehind) add(sp[0], sp[1], sp[2]);
    add(o.feet || FEET_STAND, 0, 16 + (o.feetY || 0));
    if (sp && o.under) add(sp[0], sp[1], sp[2]);
    add(o.body || BODY, bx, by);
    add(o.knot || KNOT, bx - 3, 3 + by);
    if (sp && !o.spearBehind && !o.under) add(sp[0], sp[1], sp[2]);
    if (o.front !== null) {
      const fr = o.front || (hand && !o.spearBehind ? [ARM_F, hand[0] - 2, hand[1] - 2] : [ARM_F, bx + 14, 10 + by + ay]);
      add(fr[0], fr[1], fr[2]);
    }
    for (const p of o.extra || []) add(p[0], p[1], p[2], p[3]);
    const rows = compose(W, H + (o.below || 0), parts);
    // A taller picture keeps its anchor (the feet) at row H, not the bottom row.
    return o.below ? anchored(rows, W / 2, H) : rows;
  }
  // Crouching: the squashed body, feet folded under.
  const crouchPose = o => pose(Object.assign({ body: BODY_CROUCH, bodyY: 3, feet: FEET_CROUCH, feetY: 1, armY: 3 }, o || {}));

  // Lying on the floor: the body turned a quarter turn, the spear dropped beside him.
  function lyingPose() {
    const r = compose(22, 20, [[FEET_STAND, 3, 16], [BODY_HURT, 3, 0], [KNOT, 0, 3]]);
    const turned = [];
    for (let c = 0; c < r[0].length; c++) {
      let line = '';
      for (let y = r.length - 1; y >= 0; y--) line += r[y][c];
      turned.push(line);
    }
    const sp = spearPart(0, 24, 12);
    return compose(W, H, [[sp.rows, W / 2 - 14, H - sp.rows.length + 1], [turned, W / 2 - 10, H - turned.length]]);
  }

  const SPRITES = {
    idle: pose({ spear: [80, 15, 12, 26, 7] }),
    idle2: pose({ bodyY: 1, spear: [80, 15, 13, 26, 7] }),
    walk1: pose({ feet: FEET_WALK1, spear: [70, 15, 12] }),
    walk2: pose({ feet: FEET_WALK2, bodyY: 1, spear: [70, 15, 13] }),
    walk3: pose({ feet: FEET_WALK1, spear: [75, 15, 12] }),
    run1: pose({ under: true, feet: FEET_WALK1, bodyX: 1, knot: KNOT_FLY, spear: [10, 16, 12] }),
    run2: pose({ under: true, feet: FEET_WALK2, bodyX: 1, bodyY: 1, knot: KNOT_FLY, spear: [10, 16, 13] }),
    jump: pose({ feet: FEET_JUMP, spear: [60, 15, 10], back: [ARM_B, -2, 7] }),
    fall: pose({ feet: FEET_JUMP, knot: KNOT_FLY, spear: [100, 15, 9], back: [ARM_B, -2, 6] }),
    crouch: crouchPose({ under: true, spear: [5, 15, 14] }),
    hurt: pose({ body: BODY_HURT, feet: FEET_JUMP, bodyX: -1, spear: [140, 14, 8], back: [ARM_B, -3, 5] }),
    tumble: pose({ body: BODY_HURT, feet: FEET_JUMP, knot: KNOT_FLY, spear: [200, 14, 11], back: [ARM_B, -3, 5] }),
    dizzy: pose({ body: BODY_HURT, feet: FEET_WALK2, spear: [105, 15, 12] }),
    // Hanging from a ledge: both hands up at the top, spear on his back.
    ledge: pose({ feet: FEET_JUMP, spear: [125, 9, 10], spearBehind: true, back: [ARM_B, 1, -3], front: [ARM_F, 13, -3] }),
    grab: pose({ spear: [100, 4, 12], spearBehind: true, front: [ARM_F, 16, 9], back: [ARM_B, 14, 11] }),
    taunt: pose({ spear: [0, 9, -3, 26, 13], front: [ARM_F, 11, -4], back: [ARM_B, 3, -4] }),
    // Attacks.
    thrustA: pose({ under: true, feet: FEET_WALK1, spear: [0, 17, 12] }),
    thrustB: pose({ under: true, feet: FEET_WALK1, bodyX: 1, spear: [0, 18, 11] }),
    thrustC: pose({ under: true, feet: FEET_WALK1, bodyX: 1, spear: [6, 18, 12] }),
    windup: pose({ under: true, feet: FEET_WALK1, bodyX: -1, spear: [0, 16, 12, 24, 18] }),
    upThrust: pose({ spear: [90, 12, 1], back: [ARM_B, 3, 2] }),
    lowThrust: crouchPose({ under: true, spear: [0, 16, 16] }),
    bthrust: pose({ feet: FEET_JUMP, spear: [180, 1, 12] }),
    stab: pose({ under: true, feet: FEET_WALK1, spear: [-35, 15, 13], below: 6 }),
    stabBack: pose({ feet: FEET_WALK1, spear: [215, 3, 13], below: 6 }),
    moonDrop: pose({ under: true, feet: FEET_JUMP, knot: KNOT_FLY, spear: [270, 13, 12], back: [ARM_B, -1, 8], below: 12 }),
    spinA: pose({ under: true, feet: FEET_JUMP, spear: [0, 9, 10, 24, 12], front: [ARM_F, 14, 9] }),
    spinB: pose({ feet: FEET_JUMP, spear: [45, 9, 10, 24, 12] }),
    spinC: pose({ feet: FEET_JUMP, spear: [135, 9, 10, 24, 12] }),
    // Waddle Copter: the spear whirls over his head. Seen edge-on it looks
    // short, so swapping a long and a short spear looks like spinning.
    copterA: pose({ feet: FEET_JUMP, spear: [0, 9, -2, 26, 13], front: [ARM_F, 10, -4], back: [ARM_B, 4, -4] }),
    copterB: pose({ feet: FEET_JUMP, spear: [0, 9, -2, 8, 4], front: [ARM_F, 10, -4], back: [ARM_B, 4, -4] }),
    throwWind: pose({ under: true, feet: FEET_WALK1, bodyX: -1, spear: [15, 2, 5], back: null }),
    throwRelease: pose({ feet: FEET_WALK1, bodyX: 1, front: [ARM_F, 17, 8] }),
    plant: pose({ under: true, feet: FEET_WALK1, spear: [-60, 16, 10], below: 8 }),
    vault: pose({ under: true, feet: FEET_JUMP, knot: KNOT_FLY, spear: [270, 13, 14, 24, 4], back: [ARM_B, -1, 10], below: 16 }),
    // Effects: the thrown spear (drawn turned along its flight by drawFlyingSpear).
    spearFly: spearPart(0, 16, 0).rows,
  };
  SPRITES.land = SPRITES.crouch;
  SPRITES.shield = SPRITES.crouch;
  SPRITES.dodge = crouchPose({ spear: [170, 3, 14], spearBehind: true });
  SPRITES.walk4 = SPRITES.walk2;
  SPRITES.run3 = SPRITES.run1;
  SPRITES.run4 = SPRITES.run2;
  SPRITES.helpless = pose({ body: BODY_HURT, feet: FEET_JUMP, knot: KNOT_FLY, spear: [95, 15, 8], back: [ARM_B, -2, 5] });
  SPRITES.held = SPRITES.hurt;
  SPRITES.down = lyingPose();

  // A thrown spear, turned to point the way it's flying. It keeps its own
  // picture and colours (p.spr, p.pal), so it still draws if Mario's Cape
  // turns it around and it changes owner.
  function drawFlyingSpear(ctx, p) {
    const s = p.big || 1;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx || 0.001));
    drawSprite(ctx, p.spr, p.pal, 0, 2.5 * s, false, { scale: s });
    ctx.restore();
  }
  // Throws one spear from his hand: vy tilts it up (negative) or down.
  function throwSpear(me, vy, dmg) {
    const p = spawnProjectile(me, { x: 12, y: -14, vx: 4.2, vy, grav: 0.07, life: 55, r: 4, dmg, ang: 361, bkb: 15, kbg: 45,
      spr: SPRITES.spearFly, draw: drawFlyingSpear });
    p.pal = me.pal;
    return p;
  }

  // The pose list for the Waddle Copter: long and short spear swapped every 3 frames.
  const COPTER_LEN = 160;
  const COPTER_POSE = [[0, 'crouch']].concat(Array.from({ length: 52 }, (_, k) => [3 + k * 3, k % 2 ? 'copterB' : 'copterA']));

  addFighter({
    id: 'bandanadee', name: 'Bandana Dee', short: 'B. Dee', series: 'Kirby',
    stage: 'dededegate', order: 2,
    // Light and floaty, quick on his feet, and four puffy little jumps.
    stats: { weight: 84, w: 15, h: 19, walk: 1.5, run: 2.5, air: 1.4, airAcc: 0.09, gravity: 0.1, fall: 1.8, fastFall: 3.0,
      jump: 3.1, shortHop: 2.1, djump: 2.6, jumps: 4 },
    palette: PAL,
    // Colour swaps: classic blue, green, pink with red, shadow, gold, blue with white.
    alts: [
      {},
      { b: '#38b048', n: '#1c7028', c: '#9ce89c' },
      { r: '#f090b0', d: '#c05a80', l: '#ffc4dc', b: '#e83040', n: '#9a1a28', c: '#ff8c98' },
      { r: '#5e5e7c', d: '#3a3a52', l: '#8c8cac', s: '#d8d0e8', t: '#a8a0c0', b: '#26262e', n: '#101014', c: '#5a5a6a' },
      { r: '#f8c040', d: '#c08818', l: '#ffe49a', b: '#9040d0', n: '#5a2090', c: '#c89cff' },
      { r: '#5090e8', d: '#2c5ab0', l: '#94c4ff', b: '#f8f8f8', n: '#b8b8c8', c: '#ffffff' },
    ],
    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2'] },
    portrait: compose(20, 12, [[BODY, 2, 0], [KNOT, 0, 3]]),

    passive(me) {
      // Spear Barrage gives a little lift in the air only once until he lands.
      if (me.ground) me.vars.barrageStall = false;
    },

    moves: {
      // ----- Ground attacks -----
      // Jab: Spear Thrust, a second thrust, then hold Attack for the Multispear Thrust.
      jab: { len: 16, pose: [[0, 'thrustA'], [9, 'idle']], next: 'jab2', nextWin: [3, 15], sfx: [[1, 'swing']],
        start(me) { me.vars.jabLoops = 0; },
        hits: [{ f: [3, 4], x: 22, y: -8, r: 5, dmg: 2.2, ang: 361, bkb: 8, kbg: 25 },
               { f: [3, 4], x: 12, y: -8, r: 5, dmg: 2, ang: 361, bkb: 8, kbg: 25 }] },
      jab2: { len: 18, pose: [[0, 'thrustB'], [10, 'idle']], rapid: 'jab3', sfx: [[1, 'swing']],
        hits: [{ f: [3, 4], x: 22, y: -9, r: 5, dmg: 1.8, ang: 361, bkb: 8, kbg: 25 },
               { f: [3, 4], x: 12, y: -9, r: 5, dmg: 1.6, ang: 361, bkb: 8, kbg: 25 }] },
      // Multispear Thrust: loops while Attack is held (up to 10 times), then a finishing poke.
      jab3: { len: 7, pose: [[0, 'thrustA'], [3, 'thrustC']], rapid: 'jab3', sfx: [[1, 'swing']],
        start(me) { me.vars.jabLoops = (me.vars.jabLoops || 0) + 1; },
        tick(me, f) { if (f === 6 && (!me.in.attack || me.vars.jabLoops >= 10)) doMove(me, 'jabFin'); },
        hits: [{ f: [2, 3], x: 20, y: -9, r: 7, dmg: 0.7, ang: 361, bkb: 4, kbg: 12, hitlag: 0.5 }],
        draw(ctx, me, f) {
          // Speed lines: lots of spear tips in front of him.
          for (let k = 0; k < 3; k++) rect(ctx, me.x + me.face * (18 + ((f * 5 + k * 7) % 12)) - 2, me.y - 13 + k * 3, 5, 1, '#ffffff');
        } },
      jabFin: { len: 26, pose: [[0, 'windup'], [4, 'thrustB'], [16, 'idle']], sfx: [[4, 'swingBig']],
        hits: [{ f: [5, 6], x: 23, y: -9, r: 7, dmg: 3, ang: 361, bkb: 50, kbg: 110 }] },
      ftilt: { len: 26, pose: [[0, 'windup'], [5, 'thrustB'], [16, 'idle']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 8], x: 25, y: -9, r: 5, dmg: 8.5, ang: 361, bkb: 10, kbg: 100, id: 0 },
               { f: [6, 8], x: 14, y: -9, r: 5, dmg: 6.5, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      // Up tilt: a quick Skyward Thrust.
      utilt: { len: 28, pose: [[0, 'crouch'], [4, 'upThrust'], [18, 'idle']], sfx: [[4, 'swing']],
        hits: [{ f: [6, 10], x: 3, y: -34, r: 6, dmg: 6.5, ang: 90, bkb: 30, kbg: 120, id: 0 },
               { f: [6, 10], x: 4, y: -22, r: 6, dmg: 5.5, ang: 95, bkb: 30, kbg: 115, id: 0 }] },
      // Down tilt: a low poke along the floor that pops them up.
      dtilt: { len: 20, pose: [[0, 'crouch'], [4, 'lowThrust'], [14, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 24, y: -4, r: 5, dmg: 6, ang: 75, bkb: 30, kbg: 55, id: 0 },
               { f: [5, 7], x: 14, y: -4, r: 5, dmg: 5, ang: 75, bkb: 30, kbg: 55, id: 0 }] },
      // Dash attack: charges forward spear first.
      dash: { len: 34, pose: [[0, 'windup'], [4, 'thrustB'], [24, 'idle']], slide: true, vel: [[0, { vx: 3 }]], sfx: [[4, 'swing']],
        hits: [{ f: [5, 9], x: 22, y: -9, r: 6, dmg: 9, ang: 50, bkb: 55, kbg: 60, id: 0 },
               { f: [10, 18], x: 20, y: -9, r: 5, dmg: 6, ang: 50, bkb: 40, kbg: 50, id: 0 }] },

      // ----- Smash attacks (hold Attack to charge) -----
      // Forward smash: a big lunging thrust. The silver tip is the strong part.
      fsmash: { len: 48, smash: true, chargeAt: 8, pose: [[0, 'windup'], [14, 'thrustB'], [34, 'idle']], sfx: [[14, 'swingBig']],
        vel: [[14, { vx: 2.2 }]],
        hits: [{ f: [15, 17], x: 26, y: -9, r: 6, dmg: 16, ang: 361, bkb: 30, kbg: 100, id: 0 },
               { f: [15, 17], x: 15, y: -9, r: 6, dmg: 13, ang: 361, bkb: 30, kbg: 95, id: 0 }],
        draw(ctx, me, f) {
          if (f >= 15 && f <= 20) {
            // A little star twinkle at the spear tip (very Kirby).
            const x = me.x + me.face * 28, y = me.y - 9, k = 4 - (f - 15) * 0.5;
            rect(ctx, x - k, y - 0.5, k * 2, 1, '#fff6a0');
            rect(ctx, x - 0.5, y - k, 1, k * 2, '#fff6a0');
          }
        } },
      // Up smash: Skyward Thrust, straight up with both hands.
      usmash: { len: 44, smash: true, chargeAt: 5, pose: [[0, 'crouch'], [9, 'upThrust'], [26, 'idle']], sfx: [[9, 'swingBig']],
        hits: [{ f: [10, 13], x: 3, y: -35, r: 7, dmg: 15, ang: 88, bkb: 32, kbg: 98, id: 0 },
               { f: [10, 13], x: 4, y: -21, r: 7, dmg: 12, ang: 88, bkb: 30, kbg: 95, id: 0 }] },
      // Down smash: Ground Thrust, stabbing the floor in front and then behind.
      dsmash: { len: 46, smash: true, chargeAt: 4, pose: [[0, 'crouch'], [7, 'stab'], [15, 'crouch'], [17, 'stabBack'], [27, 'crouch']],
        sfx: [[8, 'swing'], [18, 'swing']],
        hits: [{ f: [8, 9], x: 19, y: -3, r: 7, dmg: 13, ang: 30, bkb: 25, kbg: 95, id: 0 },
               { f: [18, 19], x: -19, y: -3, r: 7, dmg: 13, ang: 30, bkb: 25, kbg: 95, reverse: true, id: 1 }] },

      // ----- Aerials -----
      // Neutral air: whirls the spear all the way round him.
      nair: { len: 36, air: true, land: 7, autocancel: [[0, 2], [30, 36]],
        pose: [[0, 'spinA'], [4, 'spinB'], [8, 'spinC'], [12, 'spinA'], [16, 'spinB'], [20, 'spinC'], [24, 'fall']], sfx: [[4, 'swing'], [12, 'swing']],
        hits: [{ f: [4, 6], x: 0, y: -10, r: 15, dmg: 8, ang: 361, bkb: 10, kbg: 100, id: 0 },
               { f: [7, 20], x: 0, y: -10, r: 14, dmg: 5, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      fair: { len: 36, air: true, land: 8, pose: [[0, 'windup'], [6, 'thrustB'], [22, 'fall']], sfx: [[6, 'swing']],
        hits: [{ f: [7, 9], x: 24, y: -9, r: 6, dmg: 10, ang: 361, bkb: 10, kbg: 100, id: 0 },
               { f: [7, 9], x: 13, y: -9, r: 5, dmg: 8, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      // Back air: Back Thrust, a strong stab behind him.
      bair: { len: 34, air: true, land: 8, pose: [[0, 'jump'], [5, 'bthrust'], [22, 'fall']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 8], x: -25, y: -8, r: 6, dmg: 12, ang: 361, bkb: 15, kbg: 105, reverse: true, id: 0 },
               { f: [9, 14], x: -16, y: -8, r: 6, dmg: 8, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 }] },
      uair: { len: 32, air: true, land: 7, pose: [[0, 'jump'], [4, 'upThrust'], [18, 'fall']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 9], x: 3, y: -34, r: 7, dmg: 8, ang: 80, bkb: 20, kbg: 115, id: 0 },
               { f: [5, 9], x: 4, y: -22, r: 6, dmg: 7, ang: 85, bkb: 20, kbg: 110, id: 0 }] },
      // Down air: Moon Drop. A little hang in the air, then he plunges spear
      // first; the early part sends DOWN (a meteor smash). Over a pit he dives
      // more gently, so he doesn't throw himself off the bottom of the screen.
      dair: { len: 44, air: true, land: 16, drift: 0.4, noGravity: [0, 26], landInto: 'dairLand',
        pose: [[0, 'jump'], [6, 'moonDrop'], [32, 'fall']], sfx: [[8, 'swingBig']],
        tick(me, f) {
          if (f < 8) me.vy = approach(me.vy, 0, 0.4);
          else if (f === 8) me.vy = groundBelow(me.x, me.y) ? 4.2 : 2.2;
        },
        hits: [{ f: [8, 14], x: 4, y: 8, r: 7, dmg: 12, ang: 285, bkb: 25, kbg: 80, id: 0 },
               { f: [15, 26], x: 4, y: 8, r: 6, dmg: 7, ang: 60, bkb: 30, kbg: 70, id: 0 }] },
      // Landing during the Moon Drop: the spear hits the floor with a small shock.
      dairLand: { len: 18, pose: [[0, 'stab'], [10, 'crouch']], sfx: [[0, 'land']], ai: { use: 'never' },
        start(me) { spawnFx('dust', me.x, me.y, { size: 1.2 }); },
        hits: [{ f: [1, 2], x: 2, y: -4, r: 11, dmg: 4, ang: 60, bkb: 50, kbg: 50 }] },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 14, y: -10, r: 7 } },
      pummel: { len: 14, pose: [[0, 'thrustA'], [8, 'grab']], pummel: { f: 3, dmg: 1.3 } },
      // Forward throw: a shove with the spear's shaft.
      fthrow: { len: 30, pose: [[0, 'grab'], [10, 'thrustB']], throw: { f: 12, dmg: 7, ang: 45, bkb: 65, kbg: 55 }, sfx: [[10, 'swing']] },
      // Back throw: flips them over his head and pokes them away behind.
      bthrow: { len: 36, pose: [[0, 'grab'], [8, 'upThrust'], [16, 'bthrust']], throw: { f: 16, dmg: 9, ang: 45, bkb: 60, kbg: 70, back: true },
        sfx: [[8, 'whoosh']] },
      // Up throw: tosses them up and jabs them higher.
      uthrow: { len: 32, pose: [[0, 'grab'], [10, 'upThrust']], throw: { f: 12, dmg: 8, ang: 90, bkb: 65, kbg: 75 }, sfx: [[10, 'swing']] },
      dthrow: { len: 32, pose: [[0, 'grab'], [10, 'stab']], throw: { f: 14, dmg: 6, ang: 70, bkb: 70, kbg: 40 }, sfx: [[12, 'swing']] },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'lowThrust'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 18, y: -5, r: 9, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials -----
      // Neutral: Spear Throw. Tap Special to throw one spear; keep holding it
      // through the wind-up for the Triple Throw (three weaker spears in a fan).
      nspec: { len: 44, iasa: 36, drift: 0.7, pose: [[0, 'throwWind'], [18, 'throwRelease'], [34, 'idle']], sfx: [[18, 'whoosh']],
        start(me) { me.vars.triple = true; },
        tick(me, f) {
          if (f < 18 && !me.in.special) me.vars.triple = false;
          if (f !== 18) return;
          if (me.vars.triple) for (const vy of [-1.3, -0.5, 0.3]) throwSpear(me, vy, 4.5);
          else throwSpear(me, -0.6, 7);
        },
        draw(ctx, me, f) {
          // A sparkle in his hand shows the Triple Throw is coming.
          if (me.vars.triple && f >= 10 && f < 18 && f % 4 < 2) circle(ctx, me.x - me.face * 6, me.y - 16, 2, '#fff6a0');
        },
        ai: { use: 'projectile', range: 170 } },
      // Side: Spear Barrage. Rushes forward with a flurry of quick pokes, then
      // a strong last thrust. It stops at ledges on the ground.
      sspec: { len: 46, slide: true, drift: 0.5, gravity: 0.5, vel: [[6, { vx: 2.4 }], [32, { vx: 0.6 }]],
        pose: [[0, 'windup']].concat([6, 9, 12, 15, 18, 21, 24, 27].map((n, k) => [n, k % 2 ? 'thrustC' : 'thrustA'])).concat([[30, 'thrustB'], [40, 'idle']]),
        sfx: [[8, 'swing'], [14, 'swing'], [20, 'swing'], [26, 'swing'], [30, 'swingBig']],
        start(me) {
          if (!me.ground && !me.vars.barrageStall) { me.vars.barrageStall = true; me.vy = Math.min(me.vy, -1); }
        },
        hits: [8, 11, 14, 17, 20, 23, 26].map((n, k) => ({ f: [n, n], x: 20, y: -9, r: 7, dmg: 1.4, ang: 20, wkb: 25, kbg: 100, id: k }))
          .concat([{ f: [31, 32], x: 22, y: -9, r: 8, dmg: 5, ang: 361, bkb: 55, kbg: 110, id: 9 }]),
        draw(ctx, me, f) {
          if (f < 6 || f > 30) return;
          for (let k = 0; k < 4; k++) rect(ctx, me.x + me.face * (16 + ((f * 4 + k * 9) % 14)) - 2, me.y - 15 + k * 3, 5, 1, '#ffffff');
        } },
      // Up: Waddle Copter. Spins the spear like a propeller to fly up, then
      // floats down slowly for as long as Special is held (steer left and
      // right). Letting go ends it, and only THEN is he helpless.
      uspec: { len: COPTER_LEN, helpless: true, edgeStop: false, drift: 0.9, land: 10, pose: COPTER_POSE,
        vel: [[3, { vx: 0.6, vy: -4 }]], sfx: [[3, 'jump'], [8, 'swing'], [16, 'swing'], [24, 'swing']],
        hits: [6, 10, 14, 18].map((n, k) => ({ f: [n, n + 1], x: 0, y: -26, r: 11, dmg: 1.5, ang: 90, wkb: 45, kbg: 100, id: k }))
          .concat([{ f: [22, 23], x: 0, y: -26, r: 12, dmg: 4, ang: 75, bkb: 55, kbg: 115, id: 5 }]),
        tick(me, f) {
          if (f < 30) return;
          // A CPU can't "feel" when to let go, so it keeps floating while it's
          // still away from the stage (the AI steers it back in).
          const main = mainPlatform();
          const cpuHold = me.cpu && main && isOffstage(me, main);
          if (!me.in.special && !cpuHold) { endMove(me); return; }
          me.vy = Math.min(me.vy, 0.45);   // gravity adds a little, so he sinks at about 0.55 px a frame
          if (f % 12 === 0) sfx.play('swing');
        },
        draw(ctx, me, f) {
          if (f < 3) return;
          // Whirling wind over his head.
          ctx.save();
          ctx.globalAlpha = 0.5;
          const w = 12 * Math.abs(Math.cos(f / 2));
          rect(ctx, me.x - w, me.y - 24, w * 2, 1, '#ffffff');
          ctx.restore();
        },
        ai: { use: 'recover' } },
      // Down: Ground Thrust into a pole vault. He plants the spear in the
      // floor in front (it pops foes up), then vaults high into the air on it.
      dspec: { len: 46, drift: 0.8, pose: [[0, 'windup'], [6, 'plant'], [16, 'vault'], [34, 'fall']],
        vel: [[16, { vx: 1.4, vy: -4.2 }]], sfx: [[7, 'swing'], [16, 'jump']],
        hits: [{ f: [7, 10], x: 16, y: -2, r: 7, dmg: 10, ang: 80, bkb: 50, kbg: 70, id: 0 },
               { f: [17, 26], x: 4, y: -10, r: 10, dmg: 6, ang: 60, bkb: 40, kbg: 80, id: 1 }] },
      // In the air he points the spear down and drops onto the floor, then
      // vaults straight off it (the landing starts the ground version).
      dspecAir: { len: 40, air: true, land: 12, drift: 0.5, noGravity: [4, 30], landInto: 'dspec',
        pose: [[0, 'jump'], [4, 'moonDrop'], [30, 'fall']], sfx: [[4, 'swing']],
        start(me) { me.vars.poleDive = groundBelow(me.x, me.y) ? 3.6 : 1.2; },
        tick(me, f) { if (f >= 4 && f <= 30) me.vy = me.vars.poleDive; },
        hits: [{ f: [5, 30], x: 4, y: 8, r: 7, dmg: 8, ang: 80, bkb: 40, kbg: 70 }] },

      // Taunt: twirls the spear over his head.
      taunt: { len: 60, pose: [[0, 'taunt'], [10, 'copterA'], [16, 'copterB'], [22, 'copterA'], [28, 'copterB'], [34, 'taunt'], [50, 'idle']],
        ai: { use: 'never' }, start(me) { sfx.play('pop'); } },

      // Final Smash: Spear Rain (made up; he has no super move in his games).
      // He leaps up, a rain of spears falls across the whole stage (aimed
      // half at random, half near his foes), and then he hurls one giant
      // spear down at the nearest foe.
      final: { len: 130, intang: [0, 130], noGravity: [0, 130], pose: [[0, 'crouch'], [6, 'upThrust'], [100, 'throwWind'], [110, 'throwRelease']],
        sfx: [[0, 'final'], [6, 'jump'], [110, 'whoosh']],
        start(me) { me.vx = 0; me.vy = 0; },
        tick(me, f) {
          me.vx = 0;
          me.vy = f >= 6 && f < 22 ? -3 : 0;
          if (f === 6) me.ground = null;
          const main = mainPlatform();
          if (!main) return;
          const foes = opponents(me);
          if (f >= 24 && f <= 96 && f % 3 === 0) {
            const near = foes.length && f % 6 === 0 ? pick(foes) : null;
            const x = near ? near.x + rand(-28, 28) : rand(main.x - 30, main.x + main.w + 30);
            const p = spawnProjectile(me, { vx: 0, vy: 5.5, life: 70, r: 5, dmg: 3.5, ang: 85, wkb: 45, kbg: 100,
              reflectable: false, ghost: true, spr: SPRITES.spearFly, draw: drawFlyingSpear });
            p.x = x; p.y = main.y - 200 - rand(0, 30); p.pal = me.pal;
            if (f % 9 === 0) sfx.play('swing');
          }
          if (f === 110) {
            let t = null;
            for (const o of foes) if (!t || Math.abs(o.x - me.x) < Math.abs(t.x - me.x)) t = o;
            const tx = t ? t.x : me.x;
            const p = spawnProjectile(me, { vx: 0, vy: 9, life: 45, r: 16, dmg: 18, ang: 75, bkb: 90, kbg: 100,
              reflectable: false, ghost: true, big: 3, spr: SPRITES.spearFly, draw: drawFlyingSpear,
              hitHook() { shake(6); sfx.play('explode'); } });
            p.x = tx; p.y = (t ? t.y : main.y) - 170; p.pal = me.pal;
          }
        },
        ai: { use: 'attack' } },
    },
  });
})();
