/* =====================================================================
   fighters/test-tube.js: TEST TUBE (Inanimate Insanity, by AnimationEpic).

   Drawn from her official look (the "Best of Test Tube" video thumbnail and
   the official plush): a clear glass test tube with a pale blue rim, the
   top part empty glass and the lower three quarters full of bright green
   liquid with a light stripe down one side. Her face is on the liquid
   (oval eyes and a big white smile), and she has thin black stick arms and
   legs with round black hands and feet. She's the show's genius inventor,
   so her specials are real inventions from the show: the Tranquilizing
   Tracking Dart Blaster, Bot, the Flying Buddy rocket, Experiment 626 and the
   Time Machine Calculator (looked up on 2026-12-31; her normal attacks with
   beakers and potions are made up).
   There is no real moveset to copy, so the numbers are invented in the
   same range as Mario's (light and a bit slow on the ground, floaty in
   the air). Special things worth reading:
   - The dart (neutral special) steers toward the nearest foe in its tick hook.
   - Bot (side special) and the portal (Final Smash) are projectiles with
     their own drawing.
   - Experiment 626 (down special) leaves a see-through copy of her that
     repeats her NEXT attack (the `passive` hook watches for it).
   Built like mario.js: PARTS glued together by compose() in pose().
   ===================================================================== */
(() => {
  // Palette: one letter per color. Colors from her official look.
  const PAL = {
    o: '#1a2430',   // outline (and her eyes)
    q: '#cdeef6', Q: '#8cc0d4',   // the pale blue glass rim, its shade
    g: '#eef8fb', w: '#ffffff',   // empty glass, shine and her teeth
    v: '#3ad43a', V: '#1f9a28', p: '#9af59a',   // green liquid, darker green, light stripe
    l: '#141414',   // thin black arms and legs
    r: '#141414', R: '#2e2e2e',   // round black hands and feet
    // (Spare letters for older effect code.)
    k: '#cdeef6', K: '#8cc0d4', m: '#141414', a: '#8cc0d4', y: '#cdeef6', Y: '#ffffff', G: '#c4dce4',
  };  // Effect colours (used by the draw hooks, not by the pixel art).
  const POTIONS = [
    { name: 'blue', color: '#3a8cff', light: '#b8dcff' },
    { name: 'red', color: '#ff4030', light: '#ffc0a0' },
    { name: 'green', color: '#3ad040', light: '#c0ffb0' },
  ];

  /* ----- The parts. Every pose is 30 x 30 with the body's top-left corner
     at (BX, BY). The body is 24 rows: rim, tube, then thin legs. */
  const W = 30, H = 30, BX = 10, BY = 6;

  // Matched to her official look: a thick pale blue rim that sticks out past
  // the tube, a little empty glass, then green liquid with a light stripe on
  // the right. Her face is on the liquid: two short eyebrows, two oval eyes
  // set wide apart, and a big D-shaped smile.
  const TUBE = [
    'oooooooooo',   // the rim, wider than the tube
    'oqqqqqqqQo',
    'oooooooooo',
    '.ogggggwo.',   // a little empty glass
    '.oVVVVVVo.',   // the top of the green liquid
    '.ooovoopo.',   // eyebrows
    '.ovvvvvpo.',
    '.ovovvopo.',   // eyes
    '.ovovvopo.',
    '.ovvvvvpo.',
    '.oooooooo.',   // the big D-shaped smile
    '.owwwwwwo.',
    '.oowwwwoo.',
    '.ovoooovo.',
    '.ovvvvvpo.',
    '.ovvvvvpo.',
    '.ovvvvvpo.',
    '..oVvvVo..',
    '...oooo...',   // rounded glass bottom
  ];
  // Eyes squeezed shut, for getting hit.
  const TUBE_HURT = TUBE.map((r, i) => (i === 7 ? '.ovvvvvpo.' : i === 8 ? '.oovooopo.' : r));
  // Legs (thin black sticks with round black feet), drawn from body row 17 down.
  const LEGS_STAND = [
    '...l...l...',
    '...l...l...',
    '...l...l...',
    '...l...l...',
    '...l...l...',
    '...rr...rr.',
    '...rR...rR.',
  ];
  const LEGS_WALK1 = [
    '...l...l.....',
    '...l....l....',
    '..l.....l....',
    '..l......l...',
    '.l.......l...',
    '.rr.......rr.',
    '.rR.......rR.',
  ];
  const LEGS_WALK2 = [
    '....l.l...',
    '....l.l...',
    '....l.l...',
    '....l..rr.',
    '....l..rR.',
    '....rr....',
    '....rR....',
  ];
  const LEGS_JUMP = [
    '...l...l...',
    '...l....l..',
    '...rr...l..',
    '...rR...rr.',
    '........rR.',
  ];
  // The front leg kicks straight forward.
  const LEGS_KICK = [
    '...l...l.......',
    '...l...llllllrr',
    '...l.........rR',
    '...l...........',
    '...l...........',
    '...rr..........',
    '...rR..........',
  ];
  // Both boots pointing down (the stomp).
  const LEGS_STOMP = [
    '...l...l...',
    '...l...l...',
    '...l...l...',
    '...l...l...',
    '..orr..rro.',
    '..oRr..rRo.',
    '...oo..oo..',
  ];
  // Crouching legs (the tube sinks 3 rows), drawn from body row 20.
  const LEGS_CROUCH = [
    '..l....l..',
    '.l......l.',
    '.rr....rr..',
    '.rR....rR..',
  ];
  const LEGS_SWEEP = [
    '..l....l.......',
    '.l......lllllrr',
    '.rr.........rR.',
    '.rR............',
  ];

  // Arms (front = the one nearer to us, on the right side of the tube).
  const ARM_DOWN = ['l.', 'l.', 'l.', 'rr', 'rR'];
  const ARM_SWING_F = ['l..', '.l.', '.rr', '.rR'];
  const ARM_SWING_B = mirror(ARM_SWING_F);
  const ARM_FWD = ['llllrr', '....rR'];
  const ARM_BACK = mirror(ARM_FWD);
  const ARM_UP = ['rr', 'rR', 'l.', 'l.', 'l.', 'l.', 'l.', 'l.', 'l.', 'l.'];
  const ARM_HI = ['....rr', '...lrR', '..l...', '.l....', 'l.....'];   // up and forward (throwing)
  const ARM_LEDGE = ['rr', 'rR'].concat(Array(14).fill('l.'));

  // Builds one pose. o = { legs, tube, by (how far the upper body sinks), front, back, extra }.
  // front/back/extra are [part, x, y, flip] relative to the body corner (they sink with `by` too).
  function pose(o) {
    const by = o.by || 0;
    const parts = [];
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2] + by, p[3]]); };
    add(o.back === undefined ? [ARM_DOWN, -1, 12, true] : o.back);
    parts.push([o.legs || LEGS_STAND, BX + (o.legsX || 0), BY + (o.legsY || 17)]);
    add([o.tube || TUBE, 0, 0]);
    add(o.front === undefined ? [ARM_DOWN, 9, 12] : o.front);
    for (const p of o.extra || []) add(p);
    return compose(W, H, parts);
  }
  const crouchPose = (o) => pose(Object.assign({ by: 3, legs: LEGS_CROUCH, legsY: 20 }, o));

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
    idle2: pose({ by: 1 }),
    walk1: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_SWING_F, 9, 12], back: [ARM_SWING_B, -2, 12] }),
    walk2: pose({ legs: LEGS_WALK2 }),
    walk3: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_SWING_B, 8, 12], back: [ARM_SWING_F, -1, 12, true] }),
    run1: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_SWING_F, 9, 12], back: [ARM_BACK, -6, 12] }),
    run2: pose({ legs: LEGS_WALK2, by: 1 }),
    run3: pose({ legs: LEGS_JUMP, front: [ARM_SWING_F, 9, 12], back: [ARM_BACK, -6, 12] }),
    jump: pose({ legs: LEGS_JUMP, front: [ARM_UP, 9, 3] }),
    fall: pose({ legs: LEGS_WALK2, front: [ARM_HI, 9, 8], back: [mirror(ARM_HI), -6, 8] }),
    crouch: crouchPose(),
    hurt: pose({ tube: TUBE_HURT, legs: LEGS_WALK2, front: [ARM_UP, 9, 3], back: [ARM_UP, -1, 3, true] }),
    tumble: pose({ tube: TUBE_HURT, legs: LEGS_JUMP, front: [ARM_FWD, 9, 12], back: [ARM_UP, -1, 3, true] }),
    ledge: pose({ legs: LEGS_WALK2, front: [ARM_LEDGE, 9, -3], back: [ARM_LEDGE, -1, -3, true] }),
    grab: pose({ front: [ARM_FWD, 9, 12], back: [ARM_FWD, 7, 13] }),
    taunt: pose({ front: [ARM_UP, 9, 3] }),
    // Poses used by the moves.
    punch: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_FWD, 9, 12] }),
    swingF: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_SWING_F, 9, 12], back: [ARM_BACK, -6, 12] }),
    windup: pose({ legs: LEGS_WALK1, legsX: -1, front: null, back: [ARM_BACK, -6, 12] }),
    throwHi: pose({ legs: LEGS_WALK1, legsX: -1, front: [ARM_HI, 9, 8] }),
    reachUp: pose({ front: [ARM_UP, 9, 3], back: [ARM_UP, -1, 3, true] }),
    kick: pose({ legs: LEGS_KICK, back: [ARM_BACK, -6, 12] }),
    sweep: crouchPose({ legs: LEGS_SWEEP }),
    spin1: pose({ legs: LEGS_WALK2, front: [ARM_FWD, 9, 12], back: [ARM_BACK, -6, 12] }),
    rocket: pose({ legs: LEGS_JUMP, front: [ARM_UP, 9, 3], back: [ARM_UP, -1, 3, true] }),
    stomp: pose({ legs: LEGS_STOMP, front: [ARM_UP, 9, 3], back: [ARM_UP, -1, 3, true] }),
  };
  SPRITES.land = SPRITES.crouch;
  SPRITES.shield = SPRITES.crouch;
  SPRITES.dodge = SPRITES.crouch;
  SPRITES.walk4 = SPRITES.walk2;
  SPRITES.run4 = SPRITES.run2;
  SPRITES.helpless = pose({ tube: TUBE_HURT, legs: LEGS_WALK2, front: [ARM_HI, 9, 8], back: [mirror(ARM_HI), -6, 8] });
  SPRITES.held = SPRITES.hurt;
  SPRITES.dizzy = pose({ tube: TUBE_HURT, legs: LEGS_WALK2 });
  SPRITES.down = lying(SPRITES.hurt);
  SPRITES.spin2 = mirror(SPRITES.spin1);
  SPRITES.bkick = mirror(SPRITES.kick);
  SPRITES.sweepBack = mirror(SPRITES.sweep);

  /* ----- Props drawn by hooks -----
   Where her front glove is in each pose, as [forward, up] from her feet,
   so a beaker or flask can be drawn in her hand. */
  const HAND = { punch: [10, -10], swingF: [7, -8], windup: [-10, -10], throwHi: [10, -15], reachUp: [5, -22],
    taunt: [5, -22], jump: [5, -22], spin1: [10, -10], grab: [10, -10] };

  // A small beaker with its bottom-centre at world point (x, y).
  function drawBeaker(ctx, x, y, liquid) {
    rect(ctx, x - 4, y - 9, 9, 9, '#1c1426');
    rect(ctx, x - 3, y - 8, 7, 7, '#cfeaf4');
    rect(ctx, x - 3, y - 4, 7, 3, liquid);
    rect(ctx, x - 2, y - 7, 1, 3, '#ffffff');
    rect(ctx, x - 5, y - 9, 11, 1, '#1c1426');
  }
  // A round potion flask (a ball with a neck) centred on (x, y).
  function drawFlask(ctx, x, y, pot) {
    rect(ctx, x - 1, y - 6, 3, 3, '#1c1426');
    rect(ctx, x, y - 5, 1, 2, '#cfeaf4');
    circle(ctx, x + 0.5, y, 4, '#1c1426');
    circle(ctx, x + 0.5, y, 3, pot.color);
    rect(ctx, x - 1, y - 2, 1, 1, pot.light);
  }
  // Draws a prop in her hand, wherever the current pose puts it.
  function inHand(ctx, me, what) {
    const hp = HAND[poseName(me)];
    if (!hp) return;
    const x = me.x + me.face * hp[0], y = me.y + hp[1];
    if (what === 'beaker') drawBeaker(ctx, x + me.face * 2, y + 1, '#3ad43a');
    else drawFlask(ctx, x + me.face * 2, y - 2, what);
  }
  const holdBeaker = (from, to) => (ctx, me, f) => { if (f >= from && f <= to) inHand(ctx, me, 'beaker'); };

  // A rocket with a flame, standing upright with its bottom at (x, y).
  function drawRocket(ctx, x, y, t, big) {
    const s = big ? 1.5 : 1;
    circle(ctx, x, y + 3 * s, (3 + (t % 4)) * s, '#ff9a20');
    circle(ctx, x, y + 2 * s, 2 * s, '#ffe060');
    rect(ctx, x - 3 * s, y - 10 * s, 6 * s, 10 * s, '#1c1426');
    rect(ctx, x - 2 * s, y - 9 * s, 4 * s, 8 * s, '#e8e8f0');
    rect(ctx, x - 2 * s, y - 6 * s, 4 * s, 2 * s, '#ff4030');
    rect(ctx, x - 4 * s, y - 3 * s, 2 * s, 3 * s, '#ff4030');
    rect(ctx, x + 2 * s, y - 3 * s, 2 * s, 3 * s, '#ff4030');
    rect(ctx, x - 1 * s, y - 12 * s, 2 * s, 2 * s, '#ff4030');
  }

  // Bot: a box on wheels with a red eye and an antenna. `s` scales it
  // (the Final Smash uses the same drawing, just huge).
  function drawBot(ctx, x, y, face, t, s) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(face * s, s);
    rect(ctx, -6, -11, 12, 9, '#1c1426');        // body outline
    rect(ctx, -5, -10, 10, 7, '#a8b0c0');        // steel body
    rect(ctx, -5, -10, 10, 2, '#d8e0ec');        // shine
    rect(ctx, 1, -8, 3, 2, t % 20 < 10 ? '#ff3030' : '#ff9090');   // eye lamp
    rect(ctx, -3, -14, 1, 3, '#1c1426');         // antenna
    rect(ctx, 0, -13, 2, 2, '#ff6ab4'); rect(ctx, 3, -13, 2, 2, '#ff6ab4'); rect(ctx, 2, -12, 1, 1, '#c03a80');   // a pink bow, for Bow
    rect(ctx, -4, -15, 3, 2, t % 30 < 15 ? '#ffe060' : '#3ad040');
    const spin = Math.floor(t / 3) % 2;
    for (const wx of [-4, 3]) {                  // wheels
      rect(ctx, wx - 1, -3, 4, 3, '#1c1426');
      rect(ctx, wx + spin, -2, 1, 1, '#808898');
    }
    ctx.restore();
  }

  /* ----- Experiment 626 (down special) -----
   The clone is a projectile that can't hit by itself (every fighter is put
   in its hitSet each frame). Instead its tick hook plays back one of
   Test Tube's moves: the first attack she starts after making it (her
   passive hook hands it over), or a beaker swing if she waits too long.
   It checks that move's hitboxes from where the clone stands. */
  const CLONE_MUL = 0.7;    // the copy hits for 70% of the real move
  function cloneTick(p) {
    for (const f of G.fighters) p.hitSet.add(f.uid);
    p.hitSet.add('ball');
    if (p.fade !== undefined) { if (--p.fade <= 0) p.dead = true; return; }
    if (!p.copy && p.t > 50) p.copy = { move: p.owner.def.moves.ftilt, mf: -1 };
    if (!p.copy) return;
    const c = p.copy;
    c.mf++;
    if (c.mf === 1) sfx.play('swing');
    (c.move.hits || []).forEach((h, i) => {
      if (!inWin(c.mf, h.f)) return;
      const hx = p.x + h.x * p.cface, hy = p.y + h.y;
      for (const t of opponents(p.owner)) {
        const key = t.uid + ':' + (h.id === undefined ? i : h.id);
        if (p.cloneHits.has(key) || t.invuln > 0 || t.intang > 0 || t.state === 'respawn') continue;
        if (!touches(hx, hy, h.r, t)) continue;
        p.cloneHits.add(key);
        applyHit(p.owner, t, h, h.reverse ? -p.cface : p.cface, { proj: true, noMul: true, mul: CLONE_MUL, hx, hy });
      }
    });
    if (c.mf >= c.move.len) p.fade = 20;
  }
  function cloneDraw(ctx, p) {
    let name = 'idle';
    if (p.copy) for (const [n, s] of p.copy.move.pose || []) if (p.copy.mf >= n) name = s;
    const spr = SPRITES[name] || SPRITES.idle;
    const a = (p.fade !== undefined ? p.fade / 20 : 1) * (0.45 + 0.1 * Math.sin(p.t / 4));
    drawSprite(ctx, spr, p.owner.pal, p.x, p.y, p.cface < 0, { alpha: a });
    drawSprite(ctx, spr, p.owner.pal, p.x, p.y, p.cface < 0, { solid: '#80fff0', alpha: a * 0.5 });
  }

  // The Tranquilizing Tracking Dart Blaster in her hand, and one of its darts
  // (a needle with a red tuft), drawn pointing the way it flies.
  function drawBlaster(ctx, x, y, face) {
    rect(ctx, x - 4, y - 2, 9, 4, '#1a2430');
    rect(ctx, x - 3, y - 1, 7, 2, '#8a96a8');
    rect(ctx, x + (face > 0 ? 4 : -7), y - 1, 3, 2, '#1a2430');
    rect(ctx, x - (face > 0 ? 3 : -1), y + 2, 2, 3, '#1a2430');
  }
  function drawDart(ctx, x, y, face) {
    rect(ctx, x - 3, y, 7, 1, '#d8dce4');
    rect(ctx, x + face * 4 - (face > 0 ? 0 : 1), y, 2, 1, '#ffffff');
    rect(ctx, x - face * 4 - 1, y - 1, 2, 3, '#e83a3a');
  }

  // The Flying Buddy: the red Dr. Fizz soda machine turned into a rocket,
  // under her feet, with a propeller spinning on its tip above her and a
  // flame underneath.
  function drawFlyingBuddy(ctx, x, y, t) {
    circle(ctx, x, y + 20, 3 + (t % 4), '#ff9a20');
    circle(ctx, x, y + 19, 2, '#ffe060');
    rect(ctx, x - 6, y + 1, 12, 16, '#1a2430');
    rect(ctx, x - 5, y + 2, 10, 14, '#d82a2a');
    rect(ctx, x - 3, y + 4, 6, 6, '#e8eef4');   // the drinks window
    rect(ctx, x + 2, y + 11, 2, 2, '#ffe060');   // the buttons
    rect(ctx, x - 3, y + 11, 2, 2, '#40a8f8');
    // The propeller above her head.
    rect(ctx, x - 1, y - 33, 2, 4, '#1a2430');
    const w = Math.abs(Math.cos(t / 1.5)) * 9 + 2;
    rect(ctx, x - w, y - 34, w * 2, 2, '#8a96a8');
  }

  // A little bottle of Experiment 626 (pale blue liquid).
  function drawVial(ctx, x, y) {
    rect(ctx, x - 2, y - 7, 4, 2, '#8a6a4a');
    rect(ctx, x - 3, y - 5, 6, 7, '#1a2430');
    rect(ctx, x - 2, y - 4, 4, 5, '#a8e8ff');
  }

  // The Time Machine Calculator in her hand: its screen blinks while it works.
  function drawCalculator(ctx, x, y, t) {
    rect(ctx, x - 4, y - 6, 8, 11, '#1a2430');
    rect(ctx, x - 3, y - 5, 6, 9, '#5a6478');
    rect(ctx, x - 2, y - 4, 4, 2, t % 12 < 6 ? '#9af59a' : '#40c040');
    for (let k = 0; k < 3; k++) rect(ctx, x - 2 + k * 2 - 0.5, y, 1, 1, '#e8eef4');
    for (let k = 0; k < 3; k++) rect(ctx, x - 2 + k * 2 - 0.5, y + 2, 1, 1, '#e8eef4');
  }

  // The portal to another reality: swirling rings that grow as it opens.
  function drawPortal(ctx, p) {
    const open = Math.min(1, p.t / 14) * Math.min(1, p.life / 10);
    for (let k = 0; k < 6; k++) {
      const r = (32 - k * 5) * open, a = p.t * 0.12 + k;
      circle(ctx, p.x + Math.cos(a) * 2, p.y + Math.sin(a) * 2, Math.max(0, r), k % 2 ? '#6a2aa0' : '#2a1a50');
    }
    circle(ctx, p.x, p.y, 6 * open, '#9af59a');
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785 + p.t * 0.05, d = 44 - ((p.t * 1.5 + k * 7) % 30);
      rect(ctx, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 2, 1, '#e8d8ff');
    }
  }

  addFighter({
    id: 'testtube', name: 'Test Tube', series: 'Inanimate Insanity',
    stage: 'secretlab', order: 7,
    // Light and slow-ish on the ground, but floaty with a good air speed.
    stats: { weight: 80, w: 10, h: 24, walk: 1.25, run: 2.0, air: 1.6, airAcc: 0.09, gravity: 0.11, fall: 1.9, fastFall: 3.1,
      jump: 3.5, shortHop: 2.3, djump: 3.4 },
    palette: PAL,
    // Colour swaps: green (her own), blue, pink, orange, purple, yellow liquid.
    alts: [
      {},
      { v: '#3a9cff', V: '#1c5ec0', p: '#a8d4ff' },
      { v: '#ff5aa8', V: '#c02a70', p: '#ffb8dc' },
      { v: '#ff9a2a', V: '#c0620e', p: '#ffd0a0' },
      { v: '#a050e0', V: '#6a2aa0', p: '#dab0ff' },
      { v: '#ffe02a', V: '#c0a010', p: '#fff4a8' },
    ],    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2', 'run3', 'run2'] },
    portrait: compose(12, 15, [[TUBE.slice(0, 15), 1, 0]]),

    passive(me) {
      // Hands her next attack to a waiting Experiment 626 clone.
      if (me.state !== 'move') { me.vars.seenMove = null; return; }
      if (me.mf > 0 || me.move === me.vars.seenMove) return;
      me.vars.seenMove = me.move;
      const c = me.vars.clone;
      if (c && !c.dead && !c.copy && c.fade === undefined && me.move.hits &&
          !['dspec', 'dspecAir', 'final', 'getup'].includes(me.moveName) && !me.move.grab) {
        c.copy = { move: me.move, mf: -1 };
        c.cface = me.face;
      }
    },

    moves: {
      // ----- Ground attacks: beaker swings -----
      jab: { len: 18, pose: [[0, 'punch'], [9, 'idle']], next: 'jab2', nextWin: [3, 16], sfx: [[1, 'swing']], draw: holdBeaker(0, 9),
        hits: [{ f: [3, 4], x: 12, y: -11, r: 6, dmg: 2.5, ang: 361, bkb: 8, kbg: 25 }] },
      jab2: { len: 18, pose: [[0, 'swingF'], [9, 'idle']], next: 'jab3', nextWin: [3, 16], sfx: [[1, 'swing']], draw: holdBeaker(0, 9),
        hits: [{ f: [3, 4], x: 11, y: -9, r: 6, dmg: 2, ang: 361, bkb: 8, kbg: 25 }] },
      // Third hit: the beaker swung round hard.
      jab3: { len: 30, pose: [[0, 'windup'], [6, 'punch'], [18, 'idle']], sfx: [[6, 'swingBig']], draw: holdBeaker(0, 18),
        hits: [{ f: [7, 8], x: 14, y: -11, r: 7, dmg: 4.5, ang: 361, bkb: 50, kbg: 115 }] },
      ftilt: { len: 28, pose: [[0, 'windup'], [6, 'punch'], [16, 'idle']], sfx: [[6, 'swing']], draw: holdBeaker(0, 16),
        hits: [{ f: [7, 9], x: 15, y: -11, r: 7, dmg: 8, ang: 361, bkb: 8, kbg: 100 }] },
      utilt: { len: 30, pose: [[0, 'idle'], [5, 'reachUp'], [17, 'idle']], sfx: [[5, 'swing']], draw: holdBeaker(5, 17),
        hits: [{ f: [6, 11], x: 5, y: -30, r: 8, dmg: 6, ang: 95, bkb: 28, kbg: 125, id: 0 },
               { f: [6, 11], x: -3, y: -28, r: 7, dmg: 6, ang: 95, bkb: 28, kbg: 125, id: 0 }] },
      dtilt: { len: 22, pose: [[0, 'crouch'], [4, 'sweep'], [14, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 15, y: -3, r: 7, dmg: 6, ang: 80, bkb: 35, kbg: 55 }] },
      // Dash attack: a flying kick.
      dash: { len: 36, pose: [[0, 'kick'], [24, 'crouch']], slide: true, vel: [[0, { vx: 2.8 }]], sfx: [[5, 'swing']],
        hits: [{ f: [6, 9], x: 13, y: -8, r: 8, dmg: 8, ang: 60, bkb: 60, kbg: 60, id: 0 },
               { f: [10, 20], x: 12, y: -8, r: 7, dmg: 5, ang: 60, bkb: 40, kbg: 40, id: 0 }] },

      // ----- Smash attacks -----
      // Forward smash: she smashes a beaker of unstable potion and it explodes.
      fsmash: { len: 50, smash: true, chargeAt: 9, pose: [[0, 'windup'], [14, 'punch'], [36, 'idle']], sfx: [[15, 'explode']],
        hits: [{ f: [15, 17], x: 21, y: -12, r: 10, dmg: 16, ang: 361, bkb: 30, kbg: 98, fx: 'fire', id: 0 },
               { f: [15, 17], x: 11, y: -12, r: 7, dmg: 13, ang: 361, bkb: 30, kbg: 98, id: 0 }],
        draw(ctx, me, f) {
          if (f < 15) { inHand(ctx, me, 'beaker'); return; }
          if (f <= 24) {
            const k = (f - 15) / 9, x = me.x + me.face * 21, y = me.y - 12;
            circle(ctx, x, y, 12 * (1 - k * 0.4), '#a24ee0');
            circle(ctx, x, y, 9 * (1 - k * 0.4), '#ff9a20');
            circle(ctx, x, y, 5 * (1 - k * 0.5), '#ffe060');
          }
        } },
      // Up smash: two little rockets fire straight up out of her gloves.
      usmash: { len: 44, smash: true, chargeAt: 6, pose: [[0, 'crouch'], [10, 'reachUp'], [26, 'idle']], sfx: [[11, 'fire']],
        hits: [{ f: [11, 15], x: 2, y: -34, r: 10, dmg: 15, ang: 88, bkb: 32, kbg: 98, fx: 'fire', id: 0 },
               { f: [11, 15], x: 2, y: -20, r: 7, dmg: 12, ang: 88, bkb: 32, kbg: 98, id: 0 }],
        draw(ctx, me, f) {
          if (f < 10 || f > 22) return;
          const rise = (f - 10) * 4;
          for (const dx of [-6, 5]) drawRocket(ctx, me.x + me.face * dx, me.y - 22 - rise, f, false);
        } },
      // Down smash: splashes acid on both sides; the puddles fizz for a moment.
      dsmash: { len: 46, smash: true, chargeAt: 4, pose: [[0, 'crouch'], [9, 'spin1'], [24, 'crouch']], sfx: [[10, 'swing']],
        hits: [{ f: [10, 12], x: 15, y: -3, r: 8, dmg: 12, ang: 30, bkb: 25, kbg: 95, id: 0 },
               { f: [10, 12], x: -15, y: -3, r: 8, dmg: 12, ang: 30, bkb: 25, kbg: 95, reverse: true, id: 1 }],
        tick(me, f) {
          if (f !== 12) return;
          for (const side of [1, -1]) {
            const pud = spawnProjectile(me, { x: 16 * side, y: -2, life: 70, r: 7, dmg: 3, ang: 70, bkb: 30, kbg: 30,
              status: ['poison', 60], ghost: true, pierce: true, maxHits: 4, reflectable: false,
              draw(ctx, p) {
                const a = Math.min(1, p.life / 20);
                ctx.save();
                ctx.globalAlpha = a;
                rect(ctx, p.x - 9, p.y, 18, 2, '#6a26a2');
                rect(ctx, p.x - 7, p.y - 1, 14, 2, '#a24ee0');
                if (p.t % 12 < 6) rect(ctx, p.x - 3 + (p.t % 5), p.y - 3, 2, 2, '#e4b8ff');
                ctx.restore();
              } });
            pud.face = side * me.face;   // pushes foes away from her on each side
            pud.y = me.ground ? me.ground.y - 2 : pud.y;
          }
        } },

      // ----- Aerials -----
      // Neutral air: a spin with her arms out.
      nair: { len: 36, air: true, land: 7, autocancel: [[0, 2], [30, 36]], sfx: [[4, 'swing']],
        pose: [[0, 'spin1'], [5, 'spin2'], [10, 'spin1'], [15, 'spin2'], [20, 'spin1'], [26, 'fall']],
        hits: [{ f: [4, 6], x: 0, y: -12, r: 11, dmg: 8, ang: 361, bkb: 15, kbg: 100, id: 0 },
               { f: [7, 20], x: 0, y: -12, r: 10, dmg: 5, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      // Forward air: a flask swung down in front of her.
      fair: { len: 40, air: true, land: 12, pose: [[0, 'throwHi'], [10, 'punch'], [24, 'fall']], sfx: [[10, 'swingBig']],
        draw: (ctx, me, f) => { if (f < 24) inHand(ctx, me, POTIONS[2]); },
        hits: [{ f: [10, 13], x: 13, y: -11, r: 8, dmg: 11, ang: 361, bkb: 20, kbg: 95 }] },
      bair: { len: 32, air: true, land: 8, pose: [[0, 'bkick'], [20, 'fall']], sfx: [[6, 'swing']],
        hits: [{ f: [7, 9], x: -13, y: -8, r: 7, dmg: 11, ang: 361, bkb: 12, kbg: 100, reverse: true, id: 0 },
               { f: [10, 15], x: -12, y: -8, r: 6, dmg: 7, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 }] },
      // Up air: a flask bursts into a fizzy cloud over her head.
      uair: { len: 30, air: true, land: 6, pose: [[0, 'jump'], [4, 'reachUp'], [16, 'fall']], sfx: [[5, 'pop']],
        hits: [{ f: [5, 9], x: 2, y: -30, r: 9, dmg: 8, ang: 80, bkb: 18, kbg: 115 }],
        draw(ctx, me, f) {
          if (f < 5 || f > 14) return;
          const k = (f - 5) / 9;
          for (let j = 0; j < 5; j++) {
            const a = j * 1.26 + k;
            circle(ctx, me.x + Math.cos(a) * 7 * (0.6 + k), me.y - 30 + Math.sin(a) * 5 * (0.6 + k), 3 * (1 - k * 0.6), j % 2 ? '#e4b8ff' : '#a24ee0');
          }
        } },
      // Down air: a two-boot stomp. The early part sends DOWN (a meteor smash).
      dair: { len: 40, air: true, land: 16, pose: [[0, 'jump'], [8, 'stomp'], [26, 'fall']], sfx: [[9, 'swingBig']],
        hits: [{ f: [10, 12], x: 0, y: 1, r: 8, dmg: 12, ang: 270, bkb: 20, kbg: 90, id: 0 },
               { f: [13, 20], x: 0, y: 0, r: 7, dmg: 8, ang: 361, bkb: 15, kbg: 90, id: 0 }] },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 13, y: -12, r: 7 } },
      pummel: { len: 14, pose: [[0, 'punch'], [8, 'grab']], pummel: { f: 3, dmg: 1.3 }, draw: holdBeaker(0, 8) },
      fthrow: { len: 30, pose: [[0, 'grab'], [10, 'punch']], throw: { f: 12, dmg: 8, ang: 40, bkb: 60, kbg: 65 } },
      bthrow: { len: 34, pose: [[0, 'spin1'], [8, 'spin2'], [16, 'spin1']], throw: { f: 16, dmg: 10, ang: 45, bkb: 60, kbg: 68, back: true },
        sfx: [[8, 'whoosh']] },
      // Up throw: a rocket under them goes off.
      uthrow: { len: 34, pose: [[0, 'grab'], [10, 'reachUp']], throw: { f: 14, dmg: 7, ang: 90, bkb: 65, kbg: 75, fx: 'fire' },
        sfx: [[14, 'fire']],
        draw(ctx, me, f) { if (f >= 8 && f <= 20) drawRocket(ctx, me.x + me.face * 12, me.y - (f - 8) * 3, f, false); } },
      // Down throw: pours blue slowing potion on them.
      dthrow: { len: 32, pose: [[0, 'grab'], [8, 'throwHi'], [18, 'crouch']], throw: { f: 16, dmg: 6, ang: 65, bkb: 70, kbg: 40, status: ['slow', 120] },
        draw(ctx, me, f) { if (f >= 8 && f <= 18) inHand(ctx, me, POTIONS[0]); } },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'sweep'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 14, y: -5, r: 9, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials (each one is a real invention from the show) -----
      // Neutral: the Tranquilizing Tracking Dart Blaster (season 2, "Mine Your
      // Own Business"). Fires a dart that steers a little toward the nearest foe
      // and knocks them dizzy for a moment. So it can't stun-lock anyone, the
      // stun only works once every 3 seconds; otherwise the dart just stings.
      nspec: { len: 36, iasa: 30, pose: [[0, 'windup'], [10, 'punch'], [28, 'idle']], sfx: [[12, 'pop']], drift: 0.8,
        draw(ctx, me, f) { if (f >= 8 && f <= 22) drawBlaster(ctx, me.x + me.face * 12, me.y - 11, me.face); },
        proj: [[12, { x: 16, y: -11, vx: 3.6, life: 70, r: 3, dmg: 4, ang: 361, bkb: 15, kbg: 25,
          tick(p) {
            // Tracking: turn a little toward the nearest opponent, up or down.
            let best = null, bd = 140;
            for (const t of opponents(p.owner)) { const d = Math.hypot(t.x - p.x, t.y - 12 - p.y); if (d < bd) { bd = d; best = t; } }
            if (best && Math.sign(best.x - p.x) === Math.sign(p.vx)) p.vy = clamp(p.vy + Math.sign(best.y - 12 - p.y) * 0.08, -1.2, 1.2);
          },
          hitHook(p, t, res) {
            const o = p.owner;
            if (res !== 'hit' || G.t - (o.vars.lastDartStun || -9999) < 180) return;
            o.vars.lastDartStun = G.t;
            applyStatus(t, 'stun', 40);
          },
          draw(ctx, p) { drawDart(ctx, p.x, p.y, Math.sign(p.vx) || p.face); } }]],
        ai: { use: 'projectile', range: 170 } },
      // Side: Bot. The robot she built (and Fan gave Bow's personality) rushes
      // out from behind her and rams whoever is in front. Only one at a time.
      sspec: { len: 34, pose: [[0, 'crouch'], [8, 'punch'], [24, 'idle']], sfx: [[8, 'whoosh']], drift: 0.7,
        tick(me, f) {
          if (f !== 8) return;
          const old = me.vars.bot;
          if (old && !old.dead) old.dead = true;
          me.vars.bot = spawnProjectile(me, { x: -6, y: -2, vx: 3.4, life: 48, r: 11, dmg: 9, ang: 40, bkb: 50, kbg: 70,
            reflectable: false, ghost: true,
            tick(p) { if (p.t % 8 === 0) spawnFx('dust', p.x - p.face * 8, p.y + 2, { size: 0.6 }); },
            draw(ctx, p) { drawBot(ctx, p.x, p.y + 2, Math.sign(p.vx) || p.face, p.t, 2); } });
        },
        ai: { use: 'projectile', range: 120 } },
      // Up: the Flying Buddy (season 2, "Hatching the Plan"): her one-person
      // rocket, built out of the Dr. Fizz soda machine with a propeller on its
      // tip. She rides it straight up (her recovery); its flame hurts anyone
      // underneath. Afterwards she falls helpless.
      uspec: { len: 46, helpless: true, edgeStop: false, drift: 0.7, noGravity: [6, 16], pose: [[0, 'crouch'], [6, 'rocket']],
        vel: [[6, { vx: 1.0, vy: -4.4 }]], sfx: [[6, 'fire']],
        hits: [{ f: [6, 7], x: 4, y: -12, r: 9, dmg: 6, ang: 85, bkb: 60, kbg: 30, id: 0 }]
          .concat([9, 12, 15].map((n, k) => ({ f: [n, n + 1], x: 0, y: 8, r: 8, dmg: 1.5, ang: 270, wkb: 30, kbg: 100, fx: 'fire', id: k + 1 })))
          .concat([{ f: [20, 21], x: 2, y: -26, r: 9, dmg: 4, ang: 75, bkb: 55, kbg: 110, id: 5 }]),
        start(me) { say(me, 'Flying Buddy!', 40); },
        draw(ctx, me, f) { if (f >= 6 && f <= 26) drawFlyingBuddy(ctx, me.x, me.y, f); },
        ai: { use: 'recover' } },
      // Down: Experiment 626 (season 2, "Tri Your Best"): the bottle on her lab
      // shelf that splits whoever drinks it in two. She takes a sip and splits:
      // her copy stays put and repeats the next attack she does (or swings a
      // beaker on its own if she doesn't attack soon), then fades away.
      dspec: { len: 30, pose: [[0, 'throwHi'], [10, 'spin1'], [20, 'idle']], sfx: [[2, 'pop'], [10, 'pop']], drift: 0.7,
        vel: [[10, { vx: -1.6 }]],
        hits: [{ f: [11, 13], x: 0, y: -12, r: 12, dmg: 4, ang: 70, bkb: 40, kbg: 40 }],
        tick(me, f) {
          if (f !== 10) return;
          const old = me.vars.clone;
          if (old && !old.dead) old.dead = true;
          const c = spawnProjectile(me, { x: 0, y: 0, life: 300, r: 1, dmg: 0, ghost: true, reflectable: false, pierce: true,
            tick: cloneTick, draw: cloneDraw });
          c.cface = me.face;
          c.cloneHits = new Set();
          me.vars.clone = c;
          me.vars.seenMove = me.move;   // the down special itself isn't copied
          spawnFx('ring', me.x, me.y - 12, { color: '#80fff0', size: 0.8 });
        },
        draw(ctx, me, f) {
          if (f < 10) drawVial(ctx, me.x + me.face * 6, me.y - 26 + Math.min(4, f));   // the sip
          if (f >= 10 && f <= 16) for (let j = 0; j < 4; j++) circle(ctx, me.x + Math.cos(j * 1.6 + f) * 10, me.y - 12 + Math.sin(j * 1.6 + f) * 8, 2, '#9af59a');
        } },

      taunt: { len: 60, pose: [[0, 'taunt'], [44, 'idle']], ai: { use: 'never' },
        start(me) { sfx.play('pop'); },
        draw(ctx, me, f) {
          if (f > 44) return;
          inHand(ctx, me, POTIONS[2]);
          if (f % 10 < 5) circle(ctx, me.x + me.face * 7, me.y - 32 - (f % 10), 1.5, '#ffffff');
        } },

      // Final Smash: the Time Machine Calculator (season 2, "Alternate Reality
      // Show"). She presses its travel button and a portal opens in front of
      // her: it sucks in everyone nearby, spins them through another reality
      // with little hits, then throws them back out hard.
      final: { len: 140, intang: [0, 140], noGravity: [0, 140], pose: [[0, 'punch'], [110, 'idle']],
        sfx: [[0, 'final'], [22, 'whoosh'], [104, 'explode']],
        start(me) { me.vx = 0; me.vy = 0; say(me, 'Time Machine Calculator!', 60); },
        tick(me, f) {
          me.vx = 0; me.vy = 0;
          if (f !== 22) return;
          spawnProjectile(me, { x: 46, y: -20, vx: 0, life: 96, r: 34, dmg: 2, ang: 90, wkb: 20, kbg: 100,
            pierce: true, reflectable: false, ghost: true, maxHits: 999,
            tick(p) {
              if (p.t % 10 === 0) p.hitSet.clear();   // hits again every 10 frames
              // The pull: everyone near the portal drifts into it.
              for (const t of opponents(p.owner)) {
                if (['dead', 'respawn', 'ledge'].includes(t.state)) continue;
                const dx = p.x - t.x, dy = p.y - (t.y - t.h / 2), d = Math.hypot(dx, dy);
                if (d < 110 && d > 3) { t.x += (dx / d) * 1.6; t.y += (dy / d) * 1.2; }
              }
              // The last hit throws them back out of the portal.
              if (p.t === 82) { Object.assign(p, { dmg: 18, wkb: undefined, bkb: 90, kbg: 95, ang: 50 }); p.hitSet.clear(); }
            },
            draw: drawPortal });
        },
        draw(ctx, me, f) { if (f < 110) drawCalculator(ctx, me.x + me.face * 11, me.y - 13, f); },
        ai: { use: 'attack' } },
    },
  });
})();
