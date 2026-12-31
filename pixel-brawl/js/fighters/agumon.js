/* =====================================================================
   fighters/agumon.js: AGUMON (Digimon Adventure, Bandai Namco / Toei).

   Drawn from his official artwork (Wikimon): a small orange-yellow
   dinosaur with a big head and long snout, little teeth along his jaw, a
   green eye ringed in black, stubby arms with three big white claws, two
   white-clawed feet and a thick tail. He stands hunched forward.
   His moves are his real attacks (from Wikimon; dub names in brackets):
   - Baby Flame [Pepper Breath] is his fireball. Hold Special to charge it
     into the big Baby Burner [Spitfire Blast].
   - Mach Jab, Sharp Claws, Battle Hawk (the axe-claw swing), Cross Fight,
     Dynamite Kick, Uppercut and the Agumon Dive are his claw, bite and kick
     attacks; Triple Baby Flame and Aerial Baby Flame shoot fire too.
   - His Final Smash is Warp Digivolution: he becomes Greymon, who breathes
     a huge Mega Flame, then WarGreymon, who throws a giant Gaia Force.
   He isn't playable in Smash, so the numbers are kept in the same range as
   Mario's so the two are balanced.
   The pixel art is built from PARTS (head, torso, legs, arms, tail)
   glued together by compose(), the same way mario.js does it.
   ===================================================================== */
(() => {
  // Palette: one letter per color. Colors from his official artwork.
  const PAL = {
    o: '#2a1404',                                   // outline
    y: '#f8a818', Y: '#ffd25a', d: '#d07c0c', D: '#94500a',   // orange-yellow skin, light, shade, deep shade
    b: '#ffd878',                                   // lighter belly
    s: '#f0e6cc',                                   // horns (Greymon and WarGreymon)
    g: '#3ac8a8', k: '#101010',                     // green eye, its black ring and pupil
    w: '#ffffff', W: '#c8c8d8',                     // white claws and teeth, claw shade
    m: '#7a1010',                                   // inside of the mouth
    p: '#f8a818',                                   // (his arms; same as his skin)
    f: '#ff6a10', F: '#ffe050', r: '#c82010',       // fire
    // Only the Final Smash forms use these:
    h: '#a8683a', H: '#784828',                     // Greymon's brown skull helmet
    u: '#2e5ec8',                                   // Greymon's blue stripes
    a: '#c8d0e0', A: '#7a8498', R: '#d02828',       // WarGreymon's silver armor and red marks
  };
  /* ----- The parts. Every body pose is a 36 x 28 picture with the body's
     top-left corner at (BX, BY). The canvas is wider than Mario's because
     Agumon's thick tail sticks out behind him. */
  const W = 36, H = 28, BX = 12, BY = 5;

  // The big head: a rounded skull, a long snout, a green eye ringed in black,
  // and a row of little white teeth along the jaw.
  const HEAD = [
    '....oooooo......',
    '...oyyyyyyoo....',
    '..oyYYyyyyyyoo..',
    '.oyYyyyyyyyyyyo.',
    '.oyyyyykkyyyyyyo',
    '.oyyyykggkyyyyko',
    'oyyyyykgwkyyyyyo',
    'oyyyyyykkyyyyyyo',
    'odyyyyyyyyyyyyyo',
    'oddyyyyowwowwowo',
    'oddyyyyyoooooooo',
    '.oddyyyyyyyyyyo.',
    '..oodddddoooo...',
  ];  // The same head with the jaw dropped open (breathing fire, biting).
  const HEAD_OPEN = HEAD.slice(0, 9).concat([
    'oddyyyyowwowwowo',
    'oddyyyyommmmmmo.',
    '.oddyyyowowowo..',
    '..oodddyooooo...',
  ]);  // Eyes squeezed shut, for getting hit.
  const HEAD_HURT = HEAD.map(r => r.replace(/[gk]/g, 'o'));

  const TORSO = [
    '..oyyyyyyo..',
    '.oyyybbbbyo.',
    '.oyybbbbbbyo',
    '.odybbbbbbyo',
    '.oddybbbbyyo',
    '..oddyyyyyo.',
  ];
  // The thick tail, sweeping down behind him to the ground.
  const TAIL = [
    '.......oo',
    '......oyo',
    '.....oyyo',
    '...ooyydo',
    '.ooyyyddo',
    'oyyyddoo.',
    'odddoo...',
    'ooo......',
  ];
  // The tail swung up over his back (up tilt).
  const TAIL_UP = [
    '.ooo.....',
    'oyyyo....',
    'oyddyo...',
    '.oo.oyo..',
    '....oyyo.',
    '....oyyo.',
    '.....oyyo',
    '.....oyyo',
  ];
  // The tail stretched straight out behind him (back air).
  const TAIL_BACK = [
    '.....oooooooo',
    'ooooooyyyyyyo',
    'oyyyyyyyyyddo',
    'oddddddddoo..',
    'ooooooooo....',
  ];
  // Two-toed feet with white claws.
  const LEGS_STAND = [
    '..odyo..oyyo..',
    '.oddyo..oyyyo.',
    '.odyyo..oyyyo.',
    '.odyyyw.oyyyyw',
    '.oooooo.oooooo',
  ];
  const LEGS_WALK1 = [
    '..odyo...oyyo..',
    '.oddo.....oyyo.',
    'odyyo.....oyyyo',
    'odyyyw....oyyyyw',
    'oooooo....oooooo',
  ];
  const LEGS_WALK2 = [
    '...odyyyo...',
    '...odyyyo...',
    '..oddyyyyo..',
    '..odyyyyyyw.',
    '..oooooooooo',
  ];
  const LEGS_JUMP = [
    '..odyo..oyyyo..',
    '..odyo..oyyyyyw',
    '.oddyyo..ooooo.',
    '.odyyyyw.......',
    '.ooooooo.......',
  ];
  // Dynamite Kick: the front leg shoots straight forward.
  const LEGS_KICK = [
    '..odyyyyyyyyyyo...',
    '..odyoooooooyyyyow',
    '.oddyo.....oyyyyyw',
    '.odyyyw.....oooow.',
    '.ooooooo..........',
  ];
  const LEGS_CROUCH = [
    '.oddyyyyyyyo...',
    'odyyyyyw.oyyyyw',
    'oooooooo.oooooo',
  ];
  // Arms: short and stubby with three big white claws.
  const ARM_DOWN = [
    '.oo...',
    'oyyo..',
    'oyyyo.',
    '.oppo.',
    '.oyyow',
    '..oyyw',
    '..oow.',
  ];
  const ARM_FWD = [
    'oooooooo..',
    'oyyyyppyow',
    'oddddppyyw',
    'ooooooooow',
  ];
  const ARM_UP = [
    'w.w.w',
    'owwwo',
    'oyyyo',
    'oyyyo',
    'opppo',
    'oyyyo',
    '.oyyo',
    '.oyyo',
    '..oo.',
  ];
  // A claw slashing down and forward (Sharp Claws, Battle Hawk).
  const ARM_SLASH = [
    'oo......',
    'oyyo....',
    'odyyoo..',
    '.oddppo.',
    '..ooyyow',
    '....oyyw',
    '.....oow',
  ];

  // Builds one pose. o = { legs, head, front, back, tail, extra }:
  // `front`/`back` are [part, x, y] relative to the body corner.
  // Order: tail, back arm, legs, torso, head, front arm, extras.
  function pose(o) {
    const parts = [];
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
    add(o.tail === undefined ? [TAIL, -7, 12] : o.tail);
    add(o.back === undefined ? [ARM_DOWN, 2, 13] : o.back);
    add([o.legs || LEGS_STAND, o.legsX || 0, 18]);
    add([TORSO, 0, 12]);
    add([o.head || HEAD, 1 + (o.headX || 0), o.headY || 0]);
    add(o.front === undefined ? [ARM_DOWN, 8, 13] : o.front);
    for (const p of o.extra || []) add(p);
    return compose(W, H, parts);
  }
  // Crouching: everything sinks 2 pixels and the legs fold.
  function crouchPose(o) {
    o = o || {};
    const parts = [
      [TAIL, BX - 7, BY + 14],
      [ARM_DOWN, BX + 2, BY + 15],
      [LEGS_CROUCH, BX, BY + 20],
      [TORSO, BX, BY + 14],
      [o.head || HEAD, BX + 1 + (o.headX || 0), BY + 2],
      o.front ? [o.front[0], BX + o.front[1], BY + o.front[2]] : [ARM_DOWN, BX + 8, BY + 15],
    ];
    return compose(W, H, parts);
  }
  // Lying flat (or flying head-first): turn a standing pose a quarter turn
  // and cut the empty rows. The head ends up on the right.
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
    idle2: pose({ headY: 1, front: [ARM_DOWN, 8, 14], back: [ARM_DOWN, 2, 14] }),
    walk1: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_DOWN, 9, 13] }),
    walk2: pose({ legs: LEGS_WALK2, headY: 1 }),
    walk3: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_DOWN, 7, 13] }),
    run1: pose({ legs: LEGS_WALK1, legsX: -1, headX: 1, front: [ARM_FWD, 8, 13] }),
    run2: pose({ legs: LEGS_WALK2, headX: 1, headY: 1, front: [ARM_DOWN, 9, 14] }),
    run3: pose({ legs: LEGS_JUMP, headX: 1, front: [ARM_FWD, 8, 14] }),
    jump: pose({ legs: LEGS_JUMP, front: [ARM_UP, 9, 4] }),
    fall: pose({ legs: LEGS_WALK2, front: [ARM_UP, 9, 6], back: [ARM_UP, 3, 6] }),
    crouch: crouchPose(),
    hurt: pose({ head: HEAD_HURT, headX: -1, legs: LEGS_WALK2, front: [ARM_UP, 9, 4], back: [ARM_UP, 2, 4] }),
    tumble: pose({ head: HEAD_HURT, legs: LEGS_JUMP, tail: [TAIL_UP, -6, 4], front: [ARM_UP, 9, 4] }),
    ledge: pose({ legs: LEGS_WALK2, front: [ARM_UP, 9, -5], back: [ARM_UP, 3, -5] }),
    grab: pose({ front: [ARM_FWD, 8, 13], back: [ARM_FWD, 6, 15] }),
    taunt: pose({ head: HEAD_OPEN, front: [ARM_UP, 9, 3], back: [ARM_UP, 2, 3] }),
    // Attacks.
    punch: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_FWD, 8, 13] }),
    punch2: pose({ legs: LEGS_WALK1, legsX: -1, headX: 1, front: [ARM_DOWN, 7, 14], back: [ARM_FWD, 7, 15] }),
    flurry: pose({ legs: LEGS_WALK1, legsX: -1, headX: 1, front: [ARM_FWD, 8, 12], back: [ARM_FWD, 8, 16] }),
    slash: pose({ legs: LEGS_WALK1, legsX: -1, headX: 1, front: [ARM_SLASH, 9, 12] }),
    tailUp: pose({ tail: [TAIL_UP, -6, 4], headX: 1, front: [ARM_FWD, 8, 14] }),
    lowClaw: crouchPose({ front: [ARM_FWD, 8, 19] }),
    tackle: pose({ legs: LEGS_WALK1, legsX: -1, headX: 3, headY: 2, front: [ARM_DOWN, 6, 14], back: [ARM_DOWN, 0, 14] }),
    axeUp: pose({ headX: -1, front: [ARM_UP, 6, -4], back: [ARM_UP, 2, -3] }),
    axeDown: pose({ legs: LEGS_WALK1, legsX: -1, headX: 2, headY: 1, front: [ARM_SLASH, 10, 12], back: [ARM_SLASH, 8, 13] }),
    uppercut: pose({ legs: LEGS_JUMP, front: [ARM_UP, 9, -5] }),
    breathCharge: pose({ headX: -1, headY: 1, front: [ARM_DOWN, 7, 14] }),
    breath: pose({ head: HEAD_OPEN, headX: 1, legs: LEGS_WALK1, legsX: -1, front: [ARM_DOWN, 9, 13] }),
    bite: pose({ head: HEAD_OPEN, headX: 2, headY: 1, legs: LEGS_WALK1, legsX: -1, front: [ARM_SLASH, 10, 12] }),
    kick: pose({ legs: LEGS_KICK, front: [ARM_UP, 7, 4] }),
    spin1: pose({ legs: LEGS_WALK2, front: [ARM_FWD, 8, 13], back: [mirror(ARM_FWD), -4, 13] }),
    tailBack: pose({ tail: [TAIL_BACK, -12, 14], legs: LEGS_JUMP, front: [ARM_FWD, 7, 13] }),
    clawUp: pose({ legs: LEGS_JUMP, front: [ARM_UP, 7, -4], back: [ARM_UP, 3, -3] }),
    breathDown: pose({ head: HEAD_OPEN, headY: 1, legs: LEGS_JUMP, front: [ARM_FWD, 8, 13], back: [mirror(ARM_FWD), -3, 13] }),
    // Shown while he has digivolved: the big forms are drawn by the Final Smash instead.
    hidden: ['.'],
    // Baby Flame fireballs.
    flame: ['..ooo..', '.offfo.', 'offFffo', 'ofFFFfo', 'offFffo', '.offfo.', '..ooo..'],
    flame2: ['..ooo..', '.ofrfo.', 'offFffo', 'oFFFFFo', 'offFffo', '.ofrfo.', '..ooo..'],

    // GREYMON (Final Smash, drawn twice as big): Agumon digivolved, huge,
    // with a brown skull helmet with horns and blue stripes.
    bigForm: [
      '.....s....ooo...........',
      '...sooo..ohhhoo.........',
      '..sohhhoohhHHhhoo.......',
      '..ohHhhhhHhhhhhhhoo..o..',
      '.sohhhhhhhhhhhhhhhhoos..',
      '..oyhhhhhhhyoggkoyyyyo..',
      '.soyyyyyyyyyooooyyyyyyo.',
      '..oyyyyyyyyyyyyyyyyyyyyo',
      '.soyyyyyyyyooooooooooooo',
      '..oyuyyyyyowmwmwmwmwmo..',
      '.oyyuyyyyyyoooooooooo...',
      'soyyyuyyyyyyyo..........',
      'oyyyyybbbbyyyyooo.......',
      'oyuyybbbbbbyywwwo.......',
      'oyyuybbbbbbyyyyo........',
      '.oyyybbbbbbyyo..........',
      'ooyyuybbbbbyyo..........',
      'oyyyyyybbbyyyyo.........',
      'oyyo.oyyyyyyyyo.........',
      'ooo..oyyyyoyyyyo........',
      '.....oyyyo.oyyyo........',
      '....oyyyyo.oyyyyo.......',
      '...oyyyywo.oyyyyyw......',
      '...ooooooo.ooooooo......',
    ],
    // WARGREYMON (Final Smash, drawn twice as big): an armored dragon
    // knight in silver armor, claws raised to hold up the Gaia Force.
    knightForm: [
      '...ww............ww...',
      '..owwo....ss....owwo..',
      '..oaao...osso...oaao..',
      '..oaao..oaaaao..oaao..',
      '..oaao.oaaAaaao.oaao..',
      '..oRRo.oaoooaao.oRRo..',
      '..oyyo.oagkgkao.oyyo..',
      '...oyyooayyyyaooyyo...',
      '....oyyoyoooooyyo.....',
      '.....ooaaaaaaaaoo.....',
      '....oaaaAAAAaaaaao....',
      '...oaaaAAuuAAaaaaao...',
      '..ouaaaaAuuAaaaaauo...',
      '..ouuaaaaAAaaaaauuo...',
      '...ouaaaaaaaaaaauo....',
      '....oyyyRRRRyyyyo.....',
      '....oyyyyyyyyyyyo.....',
      '....oaaaao.oaaaao.....',
      '....oaaaao.oaaaao.....',
      '....oyyyo...oyyyo.....',
      '....oaaao...oaaao.....',
      '...oaaaao...oaaaao....',
      '..oaaaaawo..oaaaaawo..',
      '..ooooooo...oooooooo..',
    ],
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
  SPRITES.dive = lying(SPRITES.tackle);   // flying head-first (Agumon Dive)
  SPRITES.spin2 = mirror(SPRITES.spin1);
  SPRITES.biteBack = mirror(SPRITES.bite);

  /* ----- Fire drawing helpers ----- */

  // A fireball of any size, flickering (Baby Flame, Baby Burner, Mega Flame).
  function drawFire(ctx, x, y, r, t) {
    const wob = Math.sin(t / 2) * r * 0.08;
    circle(ctx, x, y, r + 1 + wob, '#c82010');
    circle(ctx, x, y, r + wob, '#ff6a10');
    circle(ctx, x + r * 0.15, y - r * 0.1, r * 0.62, '#ffb020');
    circle(ctx, x + r * 0.25, y - r * 0.15, r * 0.32, '#fff0a0');
  }
  const fireProjDraw = (ctx, p) => {
    // A short trail behind it makes it look like it's rushing forward.
    for (let k = 3; k > 0; k--) {
      ctx.globalAlpha = 0.25 * (4 - k) / 3;
      circle(ctx, p.x - Math.sign(p.vx || p.face) * k * p.r * 0.7, p.y - p.vy * k, p.r * (1 - k * 0.18), '#ff8020');
    }
    ctx.globalAlpha = 1;
    drawFire(ctx, p.x, p.y, p.r, p.t);
  };

  // Shoots one Baby Flame. power 0 = a tap, 1 = fully charged (Baby Burner).
  function babyFlame(me, power) {
    const big = power >= 1;
    sfx.play(big ? 'explode' : 'fire');
    spawnProjectile(me, {
      x: 12, y: -13, vx: big ? 2.8 : 3.2 + power * 0.6, life: big ? 110 : 70,
      r: big ? 11 : 4 + Math.round(power * 4),
      dmg: big ? 18 : 5 + power * 7, ang: 361,
      bkb: big ? 45 : 15 + power * 25, kbg: big ? 90 : 30 + power * 40,
      pierce: big, reflectable: true, fx: 'fire', sfx: big ? 'fire' : undefined,
      draw: fireProjDraw,
    });
  }

  // Agumon Dive: dive down-forward only if there is ground to land on; over
  // a pit it becomes a forward lunge with a small lift, so it can't self-destruct.
  function diveTick(me, f, start) {
    if (f === start) {
      me.vars.diveSafe = groundBelow(me.x + me.face * 50, me.y) && groundBelow(me.x + me.face * 20, me.y);
      if (!me.vars.diveSafe && !me.vars.diveLift) { me.vars.diveLift = true; me.vy = -2; }
      sfx.play('swingBig');
    }
    if (f >= start && f <= start + 26 && me.vars.diveSafe) { me.vx = me.face * 2.6; me.vy = 3.2; }
  }
  const DIVE_HIT = { x: 6, y: -10, r: 9, dmg: 12, ang: 50, bkb: 40, kbg: 85, id: 0 };

  /* ----- Final Smash: Warp Digivolution -----
     Frames 0-24: Agumon glows. 24-90: Greymon (Mega Flame at 44).
     90-160: WarGreymon gathers the Gaia Force and throws it at 128. */
  const FS_LEN = 160;
  function drawFinal(ctx, me, f) {
    const flip = me.face < 0;
    if (f < 24 || (f >= 86 && f < 92)) {
      // The digivolution light: a white flash that grows.
      const k = f < 24 ? f / 24 : 1;
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(f / 2);
      circle(ctx, me.x, me.y - 14, 10 + k * 22, '#fff6c0');
      ctx.restore();
      if (f < 24) drawSprite(ctx, SPRITES.idle, me.pal, me.x, me.y, flip, { solid: '#ffffff', alpha: 0.4 + k * 0.6 });
      return;
    }
    if (f < 86) {
      drawSprite(ctx, SPRITES.bigForm, me.pal, me.x, me.y, flip, { scale: 2 });
      // Fire gathering in Greymon's mouth before Mega Flame.
      if (f >= 30 && f < 46) drawFire(ctx, me.x + me.face * 22, me.y - 30, (f - 30) * 0.7, f);
      return;
    }
    drawSprite(ctx, SPRITES.knightForm, me.pal, me.x, me.y, flip, { scale: 2 });
    // The Gaia Force grows between the raised claws until he throws it.
    if (f >= 96 && f < 128) drawSunOrb(ctx, me.x, me.y - 58, 6 + (f - 96) * 0.7, f);
  }
  function drawSunOrb(ctx, x, y, r, t) {
    circle(ctx, x, y, r + 3 + Math.sin(t / 3) * 2, 'rgba(255,120,40,0.35)');
    circle(ctx, x, y, r, '#e83a10');
    circle(ctx, x, y, r * 0.78, '#ff8a20');
    circle(ctx, x - r * 0.2, y - r * 0.2, r * 0.45, '#ffd060');
    circle(ctx, x - r * 0.3, y - r * 0.3, r * 0.18, '#ffffff');
  }

  addFighter({
    id: 'agumon', name: 'Agumon', series: 'Digimon',
    stage: 'fileisland', order: 5,
    // Medium-light (a bit lighter than Mario), medium speed, normal jumps.
    stats: { weight: 90, w: 14, h: 23, walk: 1.45, run: 2.3, air: 1.6, gravity: 0.12, fall: 2.1, fastFall: 3.4,
      jump: 3.4, shortHop: 2.3, djump: 3.25 },
    palette: PAL,
    // Colour swaps: classic, BlackAgumon, SnowAgumon, a red one, a green one, a gold one.
    alts: [
      {},
      { y: '#4a4a58', Y: '#70707e', d: '#30303c', D: '#1c1c24', b: '#7a7a88', p: '#4a4a58' },
      { y: '#e8f0ff', Y: '#ffffff', d: '#a8b8d8', D: '#7080a8', b: '#ffffff', p: '#e8f0ff', g: '#e83a3a' },
      { y: '#e8503a', Y: '#ff8a6a', d: '#b0301c', D: '#7a1c0c', b: '#ffb898', p: '#e8503a' },
      { y: '#6ac040', Y: '#a0e070', d: '#3e8a22', D: '#285a14', b: '#c0f0a0', p: '#6ac040' },
      { y: '#ffd030', Y: '#fff090', d: '#c89a10', D: '#8a6a08', b: '#fff4b0', p: '#ffd030' },
    ],    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2', 'run3', 'run2'] },
    portrait: compose(16, 13, [[HEAD, 0, 0]]),

    passive(me) {
      // The dive's little lift over a pit works once per trip into the air.
      if (me.ground) me.vars.diveLift = false;
    },

    moves: {
      // ----- Ground attacks -----
      // Mach Jab: two quick punches, then a flurry of jabs and a last shove.
      jab: { len: 16, pose: [[0, 'punch'], [7, 'idle']], next: 'jab2', nextWin: [3, 14], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 11, y: -10, r: 6, dmg: 2, ang: 361, bkb: 8, kbg: 25 }] },
      jab2: { len: 16, pose: [[0, 'punch2'], [7, 'idle']], next: 'jab3', nextWin: [3, 14], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 11, y: -9, r: 6, dmg: 1.8, ang: 361, bkb: 8, kbg: 25 }] },
      jab3: { len: 32, pose: [[0, 'flurry'], [3, 'punch'], [6, 'flurry'], [9, 'punch'], [12, 'flurry'], [16, 'slash'], [26, 'idle']],
        sfx: [[1, 'swing'], [7, 'swing'], [16, 'swingBig']],
        hits: [2, 5, 8, 11].map((n, k) => ({ f: [n, n], x: 12, y: -10, r: 7, dmg: 0.8, ang: 361, wkb: 20, kbg: 100, id: k }))
          .concat([{ f: [17, 18], x: 13, y: -9, r: 8, dmg: 3, ang: 361, bkb: 55, kbg: 110, id: 9 }]) },
      // Forward tilt: Sharp Claws, a downward claw slash.
      ftilt: { len: 28, pose: [[0, 'punch2'], [5, 'slash'], [18, 'idle']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 8], x: 13, y: -8, r: 8, dmg: 8, ang: 361, bkb: 10, kbg: 100 }] },
      // Up tilt: the tail swings up and over his head.
      utilt: { len: 28, pose: [[0, 'idle'], [4, 'tailUp'], [18, 'idle']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: -10, y: -16, r: 8, dmg: 6, ang: 100, bkb: 30, kbg: 120, id: 0 },
               { f: [7, 11], x: -2, y: -27, r: 9, dmg: 6, ang: 95, bkb: 30, kbg: 120, id: 0 }] },
      // Down tilt: a low claw swipe along the floor.
      dtilt: { len: 22, pose: [[0, 'crouch'], [4, 'lowClaw'], [14, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 14, y: -4, r: 7, dmg: 6.5, ang: 75, bkb: 40, kbg: 50 }] },
      // Dash attack: a running headbutt tackle.
      dash: { len: 36, pose: [[0, 'tackle'], [26, 'crouch']], slide: true, vel: [[2, { vx: 3.1 }]], sfx: [[4, 'swingBig']],
        hits: [{ f: [5, 9], x: 12, y: -14, r: 9, dmg: 10, ang: 50, bkb: 60, kbg: 65, id: 0 },
               { f: [10, 20], x: 11, y: -14, r: 8, dmg: 6, ang: 50, bkb: 40, kbg: 50, id: 0 }] },

      // ----- Smash attacks (hold Attack to charge) -----
      // Forward smash: Battle Hawk, an overhead axe-swing with both claws.
      // The claws sweep over his head first, then hit hard in front.
      fsmash: { len: 50, smash: true, chargeAt: 8, pose: [[0, 'axeUp'], [15, 'axeDown'], [36, 'idle']], sfx: [[14, 'swingBig']],
        hits: [{ f: [14, 15], x: 8, y: -27, r: 8, dmg: 12, ang: 70, bkb: 30, kbg: 95, id: 0 },
               { f: [16, 18], x: 15, y: -8, r: 9, dmg: 17, ang: 361, bkb: 30, kbg: 98, id: 0 }],
        draw(ctx, me, f) {
          // A white claw trail along the swing.
          if (f < 14 || f > 19) return;
          ctx.save();
          ctx.globalAlpha = 0.7 - (f - 14) * 0.1;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(me.x + me.face * 4, me.y - 12, 16, me.face > 0 ? -1.7 : Math.PI + 1.7, me.face > 0 ? 0.4 : Math.PI - 0.4, me.face < 0);
          ctx.stroke();
          ctx.restore();
        } },
      // Up smash: a flaming Uppercut with a little hop.
      usmash: { len: 44, smash: true, chargeAt: 6, pose: [[0, 'crouch'], [9, 'uppercut'], [30, 'idle']], vel: [[9, { vy: -2 }]],
        sfx: [[9, 'fire']],
        hits: [{ f: [10, 14], x: 6, y: -26, r: 9, dmg: 15, ang: 88, bkb: 34, kbg: 96, fx: 'fire' }],
        draw(ctx, me, f) { if (f >= 9 && f <= 18) drawFire(ctx, me.x + me.face * 6, me.y - 27, 5 - (f - 9) * 0.3, f); } },
      // Down smash: Cross Fight, a bite in front then a claw slash behind.
      dsmash: { len: 46, smash: true, chargeAt: 4, pose: [[0, 'crouch'], [5, 'bite'], [12, 'crouch'], [13, 'biteBack'], [24, 'crouch']],
        sfx: [[6, 'swing'], [14, 'swing']],
        hits: [{ f: [6, 7], x: 13, y: -8, r: 8, dmg: 13, ang: 30, bkb: 25, kbg: 98, id: 0 },
               { f: [14, 15], x: -13, y: -8, r: 8, dmg: 14, ang: 30, bkb: 25, kbg: 98, reverse: true, id: 1 }] },

      // ----- Aerials -----
      // Neutral air: a claw-and-tail spin.
      nair: { len: 38, air: true, land: 7, autocancel: [[0, 2], [30, 38]], pose: [[0, 'spin1'], [5, 'spin2'], [10, 'spin1'], [15, 'spin2'], [22, 'fall']],
        sfx: [[3, 'swing'], [11, 'swing']],
        hits: [{ f: [4, 6], x: 0, y: -12, r: 13, dmg: 8, ang: 361, bkb: 12, kbg: 100, id: 0 },
               { f: [7, 20], x: 0, y: -12, r: 12, dmg: 5, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      // Forward air: Dynamite Kick.
      fair: { len: 40, air: true, land: 12, pose: [[0, 'fall'], [8, 'kick'], [26, 'fall']], sfx: [[8, 'swingBig']],
        hits: [{ f: [9, 11], x: 13, y: -5, r: 7, dmg: 12, ang: 361, bkb: 20, kbg: 100, id: 0 },
               { f: [12, 16], x: 12, y: -5, r: 6, dmg: 8, ang: 361, bkb: 15, kbg: 90, id: 0 }] },
      // Back air: a hard tail whip.
      bair: { len: 34, air: true, land: 8, pose: [[0, 'fall'], [6, 'tailBack'], [22, 'fall']], sfx: [[6, 'swing']],
        hits: [{ f: [7, 10], x: -17, y: -8, r: 8, dmg: 12, ang: 361, bkb: 12, kbg: 100, reverse: true, id: 0 },
               { f: [11, 16], x: -14, y: -8, r: 7, dmg: 8, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 }] },
      // Up air: both claws swipe overhead.
      uair: { len: 30, air: true, land: 6, pose: [[0, 'jump'], [4, 'clawUp'], [16, 'fall']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 9], x: 3, y: -28, r: 9, dmg: 8, ang: 80, bkb: 20, kbg: 120 }] },
      // Down air: Aerial Baby Flame. He stops in the air and spits a fireball
      // straight down; the flame at his mouth also hits anyone right below.
      dair: { len: 42, air: true, land: 14, noGravity: [6, 24], drift: 0.5, pose: [[0, 'fall'], [6, 'breathDown'], [30, 'fall']],
        vel: [[6, { vy: 0 }], [12, { vy: -0.6 }]], sfx: [[12, 'fire']],
        hits: [{ f: [12, 14], x: 4, y: 3, r: 8, dmg: 6, ang: 280, bkb: 20, kbg: 60, fx: 'fire' }],
        proj: [[12, { x: 5, y: -2, vx: 0.3, vy: 3.6, life: 45, r: 5, dmg: 7, ang: 290, bkb: 25, kbg: 65, fx: 'fire',
          draw: fireProjDraw }]] },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 13, y: -11, r: 7 } },
      // Pummel: a chomp.
      pummel: { len: 14, pose: [[0, 'bite'], [8, 'grab']], pummel: { f: 3, dmg: 1.3 } },
      fthrow: { len: 30, pose: [[0, 'grab'], [9, 'slash']], throw: { f: 11, dmg: 8, ang: 45, bkb: 60, kbg: 65 }, sfx: [[10, 'swing']] },
      // Back throw: swings them round with his tail.
      bthrow: { len: 36, pose: [[0, 'spin1'], [6, 'spin2'], [12, 'spin1'], [18, 'tailBack']],
        throw: { f: 20, dmg: 10, ang: 45, bkb: 60, kbg: 72, back: true }, sfx: [[8, 'whoosh']] },
      // Up throw: tosses them up and follows with a puff of Baby Flame.
      uthrow: { len: 36, pose: [[0, 'grab'], [10, 'clawUp'], [16, 'taunt'], [28, 'idle']], throw: { f: 12, dmg: 5, ang: 90, bkb: 70, kbg: 60 },
        proj: [[17, { x: 4, y: -26, vx: 0, vy: -3.2, life: 24, r: 5, dmg: 3, ang: 90, bkb: 30, kbg: 40, fx: 'fire', draw: fireProjDraw }]],
        sfx: [[17, 'fire']] },
      // Down throw: a body slam.
      dthrow: { len: 34, pose: [[0, 'grab'], [8, 'jump'], [16, 'crouch']], throw: { f: 16, dmg: 6, ang: 70, bkb: 75, kbg: 40 },
        sfx: [[16, 'land']] },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'slash'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 13, y: -8, r: 9, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials -----
      // Neutral: Baby Flame. Tap Special for a small fireball;
      // hold it to charge (up to 1 second) into the huge Baby Burner.
      nspec: { len: 42, iasa: 34, drift: 0.7, pose: [[0, 'breathCharge'], [8, 'breath'], [28, 'idle']],
        start(me) { me.vars.flameCharge = 0; },
        tick(me, f) {
          if (f === 6 && me.in.special && me.vars.flameCharge < 60) {
            me.vars.flameCharge++;
            if (me.vars.flameCharge % 12 === 1) sfx.play('charge');
            if (!me.ground) me.vy = Math.min(me.vy, 0.8);   // falls slowly while charging
            me.mf--;   // stay on this frame while charging
            return;
          }
          if (f === 9) babyFlame(me, me.vars.flameCharge / 60);
        },
        draw(ctx, me, f) {
          // The fire building up in his mouth while charging.
          if (f === 6 && me.vars.flameCharge > 4) drawFire(ctx, me.x + me.face * 12, me.y - 13, 2 + me.vars.flameCharge / 10, G.t);
        },
        ai: { use: 'projectile', range: 180 } },
      // Side: Triple Baby Flame. Three small fireballs in a spread.
      sspec: { len: 44, iasa: 38, drift: 0.7, pose: [[0, 'breathCharge'], [10, 'breath'], [30, 'idle']], sfx: [[12, 'fire']],
        proj: [-0.7, 0, 0.7].map(vy => [12, { x: 12, y: -13, vx: 3, vy, life: 55, r: 4, dmg: 4, ang: 361, bkb: 15, kbg: 35,
          frames: ['flame', 'flame2'], fx: 'fire', ghost: true }]),
        ai: { use: 'projectile', range: 150 } },
      // Up: the flaming Uppercut, a rising punch that carries him up. Helpless after.
      uspec: { len: 42, helpless: true, edgeStop: false, drift: 0.5, pose: [[0, 'crouch'], [3, 'uppercut']],
        vel: [[3, { vx: 1.2, vy: -5 }]], sfx: [[3, 'fire']],
        hits: [{ f: [3, 5], x: 8, y: -18, r: 8, dmg: 6, ang: 80, bkb: 60, kbg: 30, fx: 'fire', id: 0 },
               { f: [8, 15], x: 5, y: -27, r: 8, dmg: 2, ang: 90, wkb: 50, kbg: 100, id: 1 },
               { f: [17, 18], x: 5, y: -28, r: 9, dmg: 4, ang: 70, bkb: 55, kbg: 120, fx: 'fire', id: 2 }],
        draw(ctx, me, f) { if (f >= 3 && f <= 22) drawFire(ctx, me.x + me.face * 6, me.y - 27, 4 + Math.sin(f) * 0.8, f); },
        ai: { use: 'recover' } },
      // Down: Agumon Dive. A hop, then a diving headbutt that slams into the
      // ground with a small shockwave (dspecLand).
      dspec: { len: 46, drift: 0.3, pose: [[0, 'crouch'], [6, 'jump'], [16, 'dive']], vel: [[6, { vx: 1, vy: -3.2 }]],
        hits: [Object.assign({ f: [16, 42] }, DIVE_HIT)], landInto: 'dspecLand',
        tick(me, f) { diveTick(me, f, 16); } },
      dspecAir: { len: 40, drift: 0.3, pose: [[0, 'jump'], [8, 'dive']],
        hits: [Object.assign({ f: [8, 34] }, DIVE_HIT)], landInto: 'dspecLand',
        start(me) { me.vy = Math.min(me.vy, 0); },
        tick(me, f) { if (f < 8) me.vy = Math.min(me.vy, 0.5); diveTick(me, f, 8); } },
      dspecLand: { len: 22, pose: [[0, 'crouch']], sfx: [[1, 'land']], ai: { use: 'never' },
        start(me) { spawnFx('dust', me.x - 8, me.y, { size: 1.4 }); spawnFx('dust', me.x + 8, me.y, { size: 1.4 }); shake(2); },
        hits: [{ f: [1, 3], x: 0, y: -4, r: 15, dmg: 5, ang: 60, bkb: 50, kbg: 50 }] },

      // Taunt: a proud little roar.
      taunt: { len: 60, pose: [[0, 'taunt'], [40, 'idle']], ai: { use: 'never' },
        start(me) { say(me, 'RAWR!', 50); } },

      // Final Smash: Warp Digivolution. Agumon grows into Greymon,
      // who breathes Mega Flame across the stage, then into WarGreymon, who throws
      // the giant Gaia Force at the nearest foe.
      final: { len: FS_LEN, intang: [0, FS_LEN], noGravity: [0, FS_LEN], pose: [[0, 'taunt'], [24, 'hidden']],
        sfx: [[0, 'final'], [24, 'explode'], [44, 'fire'], [88, 'final']],
        start(me) { me.vx = 0; me.vy = 0; spawnFx('ring', me.x, me.y - 12, { size: 2 }); },
        tick(me, f) {
          me.vx = 0; me.vy = 0;
          if (f === 24) { say(me, 'GREYMON!', 40); shake(4); }
          if (f === 88) say(me, 'WARGREYMON!', 40);
          if (f === 44) {
            spawnProjectile(me, { x: 30, y: -30, vx: 4.5, life: 120, r: 20, dmg: 18, ang: 40, bkb: 75, kbg: 85,
              pierce: true, ghost: true, reflectable: false, maxHits: 99, fx: 'fire',
              tick(p) { if (p.t % 6 === 0) spawnFx('fire', p.x - p.face * 16, p.y + rand(-10, 10), { size: 2 }); },
              draw: fireProjDraw });
          }
          if (f === 128) {
            // Aim the Gaia Force at the closest opponent (or straight ahead if there is none).
            const sx = me.x, sy = me.y - 58;
            let tx = me.x + me.face * 120, ty = me.y;
            let best = Infinity;
            for (const o of opponents(me)) {
              const d = Math.hypot(o.x - sx, o.y - sy);
              if (d < best) { best = d; tx = o.x; ty = o.y - o.h / 2; }
            }
            const len = Math.hypot(tx - sx, ty - sy) || 1;
            shake(5);
            sfx.play('explode');
            spawnProjectile(me, { x: 0, y: -58, vx: ((tx - sx) / len) * 4 * me.face, vy: ((ty - sy) / len) * 4, life: 100, r: 28,
              dmg: 24, ang: 50, bkb: 90, kbg: 100, pierce: true, ghost: true, reflectable: false, maxHits: 99, fx: 'bigspark',
              hitHook() { shake(6); sfx.play('explode'); },
              draw(ctx, p) { drawSunOrb(ctx, p.x, p.y, p.r, p.t); } });
          }
        },
        draw: drawFinal,
        ai: { use: 'attack' } },
    },
  });
})();
