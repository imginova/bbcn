/* =====================================================================
   fighters/gliscor.js: GLISCOR (Pokemon, The Pokemon Company).

   Gliscor is a purple Ground/Flying Pokemon: a bat-like scorpion with big
   wing membranes, two pincers, red eyes, a fanged grin and a long tail
   with a stinger. The Pokedex says it glides without flapping its wings,
   so here it GLIDES instead of having a second jump (hold Jump while
   falling).

   Every move is one Gliscor really learns in the Pokemon games (X-Scissor,
   Fury Cutter, Poison Jab, Quick Attack, Night Slash, Acrobatics,
   Earthquake, Dual Wingbeat, Poison Tail, Gunk Shot, the three Fangs,
   Knock Off, U-turn, Swords Dance, Roost, Guillotine).
   Its best ability, Poison Heal, makes poison HEAL it (`poisonHeal: true`
   below), and like the Toxic Orb it holds in competitive play, it
   poisons itself now and then on purpose. The numbers are in the same
   range as Mario's, so it stays fair.
   ===================================================================== */
(() => {
  // Palette: one letter per color (see sprites.js). Colors checked against
  // Gliscor's official art (Bulbapedia): a blue-lavender body, red striped
  // arms, waist and ear insides, yellow eyes, and black bat wings.
  const PAL = {
    o: '#22202e',   // outline
    s: '#a6a8d6', S: '#6c6ea6', l: '#d4d6f2',   // blue-lavender body, shade, highlight
    r: '#e8503c', R: '#a02a22',   // red (arms, waist, ear insides) and its stripes
    m: '#46464e', M: '#26262c',   // black wing membrane, darker edge
    d: '#c0607a',   // the pink inside of the mouth
    e: '#f8e040', w: '#ffffff',   // yellow eye, white fangs
    k: '#a6a8d6', K: '#d4d6f2',   // the big pincers (same lavender as the body)
    t: '#d4d6f2',   // the tail's two barbs
  };

  /* ----- The parts. Gliscor is drawn mostly FROM THE FRONT, like its official
     art: a wide head with two big ears, a huge pincer on each arm, black bat
     wings, and its tail hanging below. It doesn't walk on its stubby legs; it
     balances on its tail, which ends in a two-barbed crescent.
     The wings are joined to the arms like a bat's: each wing stretches from
     its arm down to the body, so it moves with the arm in every pose.
     Every pose is a 56 x 32 picture (wide, so the long tail can whip out
     behind); the body (17 wide) starts at column BX, so the anchor (the
     middle of the bottom row) is under the tail tip. */
  const W = 56, H = 32, BX = 20;
  const HY = 4, BODY_Y = 16, TAIL_Y = 24;   // where the head, body and tail start
  // Wide head: two pointed ears with red striped insides, angry brows over
  // yellow eyes, and a grin full of fangs.
  const HEAD = [
    'oo.............oo',
    'oRo...........oRo',
    'orRo..ooooo..oRro',
    '.oRrossssssssorRo',
    '.orsssssssssssro.',
    '..osooosssooosso.',
    '..oseeosssoeeso..',
    '..oseeosssoeeso..',
    '...osooooooooso..',
    '...oswdddddwso...',
    '....oswowowso....',
    '.....ooooooo.....',
  ];
  // Eyes squeezed shut, for getting hit.
  const HEAD_HURT = HEAD.map(r => r.replace(/e/g, 'o'));
  // A collar whose points hang down like fangs, the thin red striped waist,
  // a round belly and two stubby two-toed legs.
  const BODY = [
    '....oSlslslSo....',
    '.....olololo.....',
    '......orRro......',
    '......oRrRo......',
    '.....oSsssso.....',
    '...oooSsslsooo...',
    '..oKsoSssssosKo..',
    '...ooo.oSso.ooo..',
  ];
  // The tail: round segments going down to the two-barbed crescent it stands on.
  const TAIL = [
    '.......oSso......',
    '......oSsso......',
    '.......oSso......',
    '......oSsso......',
    '....oo.oSso.oo...',
    '....oto.oo.oto...',
    '.....otSsSto.....',
    '......ooooo......',
  ];
  // The tail whipped straight out behind, barbs first (back air, back throw).
  // It's long (27 pixels) so the drawing reaches as far as the back air hits.
  const TAIL_SIDE = [
    '.o' + '.'.repeat(25),
    'oto' + 'o'.repeat(22) + '..',
    '.o' + 'Sso'.repeat(8) + 'o',
    'oto' + 'o'.repeat(22) + '..',
    '.o' + '.'.repeat(25),
  ];
  // The huge pincer, opening upward, and the thin red striped arm.
  const CLAW = ['.oo..oo.', 'oKso.oso', 'oSso.oso', 'oSsoooso', 'oSssssso', '.oooooo.'];
  // The pincer turned to open forward (to the right), and snapped shut.
  const CLAW_FWD = ['.oooooo.', 'oKssssso', 'oSsooooo', 'oSso....', 'oSsooooo', 'oSssssso', '.oooooo.'];
  const CLAW_SHUT = ['.oooooo.', 'oKssssso', 'oSssssso', 'oSssssso', 'oSssssso', '.oooooo.'];
  const ARM_V = ['oro', 'oRo', 'oro', 'oRo', 'oro'];
  const ARM_H = ['oooooo', 'rRrRrR', 'oooooo'];
  // The black wing membranes (right-hand side). Each one starts along its arm
  // and reaches down to the body's side, with a scalloped bottom edge.
  // Arm raised: the wing fans out between the arm and the body.
  const WING_UP = [
    '...oooo.......',
    '...oMmmoo.....',
    '...oMmmmmoo...',
    '...oMmmmmmmoo.',
    '..oMmmmmmmmmmo',
    '.oMmmmmmmmmmmo',
    'oMmmmmmmmmmmmo',
    'oMmmmmmmmmmmo.',
    '.oMmmmoMmmmo..',
    '..oMmo.oMmo...',
    '...oo...oo....',
  ];
  // Arm held out sideways: the wing hangs under the arm, from the arm's lower
  // edge down to the body's side.
  const WING_LOW = [
    'oMmmmmmmmmmmmo',
    'oMmmmmmmmmmmo.',
    'oMmmmmmmmmmo..',
    '.oMmmmmmmmo...',
    '.oMmmoMmmo....',
    '..oMo.oMo.....',
    '...o...o......',
  ];
  // Arm stretched far out (gliding): the wing spread wide.
  const WING_WIDE = [
    'oMmmmmmmmmmmmmmmmo',
    'oMmmmmmmmmmmmmmmo.',
    'oMmmmmmmmmmmmmmo..',
    '.oMmmmoMmmmmoMo...',
    '..oMo..oMmo..o....',
    '...o....oo........',
  ];
  // The near (right-hand) arm in each position: its wing (drawn behind the
  // body) and its arm and pincer (drawn in front), with x, y measured from the
  // body's corner (y from the top of the head). The far arm is the mirror image.
  // Every arm starts with SHOULDER, a piece joined to the side of the collar,
  // so the arms always grow out of the body. The positions were matched to
  // the moves' hitboxes (a pushed-forward pincer is where the jab hits, a
  // low one is where the down tilt hits, and so on).
  const SHOULDER = [ARM_H, 11, 13];
  const CLAWS = {
    up:   { wing: [WING_UP, 13, 10], arm: [SHOULDER, [ARM_V, 16, 11], [CLAW, 14, 5]] },                    // held up beside the head
    high: { wing: [WING_UP, 13, 7], arm: [SHOULDER, [ARM_V, 16, 8], [ARM_V, 16, 11], [CLAW, 14, 2]] },    // reaching up high
    side: { wing: [WING_LOW, 13, 15], arm: [SHOULDER, [ARM_H, 15, 13], [CLAW, 20, 11]] },                 // held out to the side
    fwd:  { wing: [WING_LOW, 13, 15], arm: [SHOULDER, [ARM_H, 15, 13], [CLAW_FWD, 21, 11]] },             // pushed forward, open
    shut: { wing: [WING_LOW, 13, 15], arm: [SHOULDER, [ARM_H, 15, 13], [CLAW_SHUT, 21, 11]] },            // pushed forward, snapped shut
    low:  { wing: [WING_LOW, 13, 21], arm: [SHOULDER, [ARM_V, 14, 14], [ARM_H, 14, 18], [CLAW_FWD, 20, 16]] },   // reaching forward, low down
    wide: { wing: [WING_WIDE, 13, 15], arm: [SHOULDER, [ARM_H, 15, 13], [ARM_H, 19, 13], [CLAW_FWD, 23, 11]] },  // stretched far out
  };
  // The same parts mirrored to the far (left-hand) side.
  const farSide = ([p, x, y]) => [mirror(p), 16 - x - spriteRows(p)[0].length + 1, y];
  /* Builds one pose. o = {
       near, far: the arm positions (names in CLAWS, or null to hide that arm),
       tail: 'stand' | 'hang' | 'side' (whipped out behind) | null,
       head: HEAD or HEAD_HURT, headX, dy: move everything above the tail up/down,
       extra: more [part, x, y] }
     Order: wings, far arm, tail, body, head, near arm, extras. */
  function pose(o) {
    o = o || {};
    const parts = [];
    const dy = o.dy || 0;
    const add = ([p, x, y]) => parts.push([p, BX + x, HY + y + dy]);
    const near = o.near === undefined ? 'up' : o.near, far = o.far === undefined ? 'up' : o.far;
    if (far) add(farSide(CLAWS[far].wing));
    if (near) add(CLAWS[near].wing);
    if (far) CLAWS[far].arm.forEach(p => add(farSide(p)));
    const tail = o.tail === undefined ? 'stand' : o.tail;
    if (tail === 'stand') parts.push([TAIL, BX, TAIL_Y]);
    else if (tail === 'hang') parts.push([TAIL.slice(0, 7), BX, TAIL_Y + dy]);
    else if (tail === 'side') parts.push([TAIL_SIDE, BX - 19, TAIL_Y - 3 + dy]);
    add([BODY, 0, BODY_Y - HY]);
    add([o.head || HEAD, o.headX || 0, 0]);
    if (near) CLAWS[near].arm.forEach(add);
    for (const p of o.extra || []) add(p);
    return compose(W, H, parts);
  }  // Crouching: everything sinks 4 pixels and the tail coils up shorter.
  const crouchPose = o => {
    o = Object.assign({ dy: 4, tail: null }, o || {});
    const rows = pose(o);
    // Draw the squashed tail (its last 4 rows) at the bottom.
    return compose(W, H, [[rows, 0, 0], [TAIL.slice(4), BX, H - 4]]);
  };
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
  // Upside down (for the diving down air): the rows in reverse order.
  const upsideDown = rows => spriteRows(rows).slice().reverse();

  const SPRITES = {
    idle: pose({}),
    idle2: pose({ dy: 1, tail: 'stand' }),
    // Gliscor hops along on its tail.
    walk1: pose({ dy: -1 }),
    walk2: crouchPose({ dy: 1 }),
    run1: pose({ dy: -2, near: 'high', far: 'high' }),
    run2: crouchPose({ dy: 2, near: 'side', far: 'side' }),
    jump: pose({ tail: 'hang', near: 'high', far: 'high' }),
    fall: pose({ tail: 'hang', near: 'side', far: 'side' }),
    // Gliding: arms stretched far out, so the wings spread wide.
    glide: pose({ tail: 'hang', near: 'wide', far: 'wide' }),
    crouch: crouchPose(),
    hurt: pose({ head: HEAD_HURT, headX: -1, tail: 'hang', near: 'high', far: 'side' }),
    tumble: pose({ head: HEAD_HURT, tail: 'hang', near: 'side', far: 'high' }),
    helpless: pose({ head: HEAD_HURT, tail: 'hang', near: 'side', far: 'side' }),
    ledge: pose({ tail: 'hang', near: 'high', far: 'high', }),
    grab: pose({ near: 'fwd', far: 'up' }),
    dizzy: pose({ head: HEAD_HURT, near: 'side', far: 'side', }),
    // Taunt (Roost): wings up, pincers held high.
    taunt: pose({ near: 'high', far: 'high' }),

    // Move poses.
    jab1: pose({ near: 'fwd', far: 'up' }),
    jab2: pose({ near: 'shut', far: 'up' }),
    snap: pose({ near: 'shut', far: 'side' }),
    // X-Scissor: both pincers slashing past each other in front.
    cross: pose({ near: 'shut', far: null, extra: [[ARM_H, 15, 17], [CLAW_SHUT, 20, 16]] }),
    clawUp: pose({ near: 'high', far: 'high' }),
    clawUpAir: pose({ near: 'high', far: 'high', tail: 'hang' }),
    lowJab: crouchPose({ near: 'low', far: 'up' }),
    lunge: pose({ near: 'shut', far: 'side', headX: 1 }),
    slashWind: pose({ near: 'high', far: 'up' }),
    slash: pose({ near: 'low', far: 'side' }),
    slam: crouchPose({ near: 'low', far: 'side' }),
    sting: pose({ tail: 'side', near: 'side', far: 'side' }),
    spin1: pose({ tail: 'hang', near: 'wide', far: 'wide' }),
    bite: pose({ near: 'fwd', far: 'up', headX: 1 }),
  };
  SPRITES.land = SPRITES.crouch;
  SPRITES.shield = SPRITES.crouch;
  SPRITES.dodge = crouchPose({ near: 'high', far: 'high' });
  SPRITES.walk3 = SPRITES.walk1;
  SPRITES.walk4 = SPRITES.walk2;
  SPRITES.run3 = SPRITES.run1;
  SPRITES.run4 = SPRITES.run2;
  SPRITES.held = SPRITES.hurt;
  SPRITES.down = lying(SPRITES.hurt);
  SPRITES.spin2 = mirror(SPRITES.spin1);
  SPRITES.flap1 = SPRITES.jump;
  SPRITES.flap2 = SPRITES.spin1;
  SPRITES.dive = upsideDown(SPRITES.clawUpAir);
  SPRITES.stingBack = mirror(SPRITES.sting);

  // A pale slash streak (X-Scissor, Night Slash, Knock Off): a short arc of light.
  function slashArc(ctx, x, y, r, a0, a1, color, width) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, r, a0, a1);
    ctx.stroke();
    ctx.restore();
  }

  // Guillotine (the Final Smash): a giant ghostly claw opens in front of
  // Gliscor and then slams shut. `open` goes from 1 (wide) to 0 (shut).
  function drawGiantClaw(ctx, me, open, flash) {
    const x = me.x + me.face * 22, y = me.y - 14;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(me.face, 1);
    ctx.globalAlpha = 0.85;
    const gap = 4 + open * 16;
    for (const s of [-1, 1]) {
      // Each jaw: a thick curved blade.
      ctx.fillStyle = flash ? '#ffffff' : '#9a9aaa';
      ctx.beginPath();
      ctx.moveTo(-14, s * 3);
      ctx.quadraticCurveTo(10, s * (gap + 10), 26, s * 2);
      ctx.quadraticCurveTo(8, s * (gap + 2), -14, s * 9);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#d4d4e0';
      rect(ctx, 4, s * (gap / 2 + 3) - 1, 10, 2, ctx.fillStyle);
    }
    ctx.restore();
  }

  addFighter({
    id: 'gliscor', name: 'Gliscor', series: 'Pokemon',
    stage: 'route206', order: 4,
    // Medium weight, slow on the ground, light and floaty in the air.
    // jumps: 1 means it has no double jump: holding Jump after the first jump glides instead.
    stats: { weight: 95, w: 16, h: 26, walk: 1.15, run: 2.0, dashFrames: 12, air: 1.95, airAcc: 0.12,
      gravity: 0.1, fall: 1.75, fastFall: 3.0, jump: 3.4, shortHop: 2.2, djump: 3.0, jumps: 1,
      glide: { fall: 0.5, speed: 2.4 } },
    // Poison Heal: the engine (combat.js tickStatus) makes poison HEAL this fighter.
    poisonHeal: true,
    palette: PAL,
    // Colour swaps: desert gold, night violet, frost, ember, jungle, bone.
    alts: [
      {},
      { s: '#e07898', S: '#a04868', l: '#f8b8cc', m: '#3a3a5a', M: '#22223a' },   // shiny Gliscor
      { s: '#b0d8f0', S: '#6890b0', l: '#e8f8ff', r: '#4080e0', R: '#2050a0', m: '#30304a', M: '#1c1c2e' },
      { s: '#e8c070', S: '#a88030', l: '#fff0b8', r: '#c04020', R: '#802010', m: '#503020', M: '#301810' },
      { s: '#90c070', S: '#588838', l: '#d0f0b0', r: '#d05030', R: '#902818', m: '#2e3a2a', M: '#1a2218' },
      { s: '#e8e4dc', S: '#a8a49c', l: '#ffffff', r: '#202024', R: '#000000', m: '#605058', M: '#3a3038', e: '#ff3040' },
    ],
    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2'] },
    portrait: compose(17, 12, [[HEAD, 0, 0]]),

    passive(me) {
      // The Acrobatics recovery works once per trip through the air.
      if (me.ground || me.state === 'ledge') me.vars.upUsed = false;
      // Toxic Orb: every 20 seconds or so Gliscor poisons ITSELF a little.
      // That sounds bad, but Poison Heal turns poison into healing.
      me.vars.sacT = (me.vars.sacT || 0) + 1;
      if (me.vars.sacT > 1200 && !me.status.poison) {
        me.vars.sacT = 0;
        applyStatus(me, 'poison', 150);
        spawnFx('poison', me.x, me.y - me.h, {});
      }
      // While Swords Dance's boost is waiting for the next hit, the claws glint.
      if (me.nextHitMul > 1 && G.t % 16 === 0) spawnFx('shine', me.x + me.face * 10, me.y - 14, { size: 0.5 });
    },

    moves: {
      // ----- Ground attacks -----
      jab: { len: 18, pose: [[0, 'jab1'], [8, 'idle']], next: 'jab2', nextWin: [3, 16], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 12, y: -13, r: 6, dmg: 2.5, ang: 361, bkb: 8, kbg: 25 }] },
      jab2: { len: 18, pose: [[0, 'jab2'], [8, 'idle']], next: 'jab3', nextWin: [3, 16], sfx: [[1, 'swing']],
        hits: [{ f: [2, 3], x: 12, y: -11, r: 6, dmg: 2, ang: 361, bkb: 8, kbg: 25 }] },
      jab3: { len: 30, pose: [[0, 'snap'], [16, 'idle']], sfx: [[3, 'swing']],
        hits: [{ f: [4, 5], x: 15, y: -12, r: 7, dmg: 4.5, ang: 361, bkb: 45, kbg: 110 }] },
      // X-Scissor: both claws slash past each other in an X.
      ftilt: { len: 28, pose: [[0, 'jab1'], [6, 'cross'], [16, 'idle']], sfx: [[6, 'swing']],
        hits: [{ f: [7, 9], x: 15, y: -14, r: 8, dmg: 9, ang: 361, bkb: 12, kbg: 100 }],
        draw(ctx, me, f) {
          if (f < 7 || f > 12) return;
          const x = me.x + me.face * 15, y = me.y - 14;
          rect(ctx, x - 6, y - 1, 12, 2, '#fff4c0');
          rect(ctx, x - 1, y - 6, 2, 12, '#fff4c0');
        } },
      // Fury Cutter: gets stronger every time it hits in a row (up to 4 times).
      // The count is kept in me.vars.cut and forgotten after 1.5 s without a hit.
      utilt: { len: 24, pose: [[0, 'idle'], [3, 'clawUp'], [15, 'idle']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 9], x: 8, y: -26, r: 8, dmg: 5, ang: 95, bkb: 30, kbg: 110, id: 0 },
               { f: [5, 9], x: -2, y: -28, r: 7, dmg: 5, ang: 95, bkb: 30, kbg: 110, id: 0 }],
        start(me) { if (G.t - (me.vars.cutT || -999) > 90) me.vars.cut = 0; },
        hit(me, t) {
          const n = me.vars.cut || 0;
          if (n > 0) {
            // Extra damage and a little extra launch for each hit in the chain.
            t.dmg = Math.min(999, t.dmg + 1.5 * n);
            if (t.launch) { t.launch.vx *= 1 + 0.12 * n; t.launch.vy *= 1 + 0.12 * n; }
            spawnFx('text', t.x, t.y - t.h - 4, { text: 'x' + (n + 1), color: '#40e8c8' });
          }
          me.vars.cut = Math.min(4, n + 1);
          me.vars.cutT = G.t;
        } },
      // Poison Jab: a low claw jab that poisons.
      dtilt: { len: 22, pose: [[0, 'crouch'], [4, 'lowJab'], [14, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 17, y: -6, r: 7, dmg: 6, ang: 70, bkb: 30, kbg: 60, status: ['poison', 150] }] },
      // Quick Attack: a lightning-quick lunge.
      dash: { len: 34, pose: [[0, 'lunge'], [24, 'crouch']], slide: true, vel: [[2, { vx: 4.4 }]], sfx: [[2, 'whoosh']],
        hits: [{ f: [3, 10], x: 10, y: -12, r: 9, dmg: 8, ang: 60, bkb: 55, kbg: 65, id: 0 },
               { f: [11, 18], x: 10, y: -12, r: 8, dmg: 5, ang: 60, bkb: 40, kbg: 50, id: 0 }] },

      // ----- Smash attacks (hold Attack to charge) -----
      // Forward smash, Night Slash: one big moon-shaped claw slash. Now and then
      // it lands a CRITICAL hit (1 time in 6) for extra damage and launch.
      fsmash: { len: 48, smash: true, chargeAt: 10, pose: [[0, 'slashWind'], [14, 'slash'], [34, 'idle']], sfx: [[14, 'swingBig']],
        hits: [{ f: [15, 17], x: 21, y: -14, r: 8, dmg: 17, ang: 361, bkb: 28, kbg: 100, id: 0 },
               { f: [15, 17], x: 11, y: -15, r: 7, dmg: 15, ang: 361, bkb: 28, kbg: 100, id: 0 }],
        hit(me, t) {
          if (Math.random() < 1 / 6) {
            t.dmg = Math.min(999, t.dmg + 4);
            if (t.launch) { t.launch.vx *= 1.25; t.launch.vy *= 1.25; }
            spawnFx('text', t.x, t.y - t.h - 6, { text: 'CRITICAL!', color: '#ffd040' });
          }
        },
        draw(ctx, me, f) {
          if (f >= 14 && f <= 20) slashArc(ctx, me.x + me.face * 6, me.y - 14, 18, -1.3, 1.3, '#fff4c0', 3 - (f - 14) * 0.4);
        } },
      // Up smash, Acrobatics: a hop and a flip with both claws up.
      usmash: { len: 44, smash: true, chargeAt: 6, pose: [[0, 'crouch'], [8, 'clawUpAir'], [26, 'idle']], sfx: [[9, 'swingBig']],
        vel: [[8, { vy: -1.6 }]],
        hits: [{ f: [9, 13], x: 2, y: -28, r: 11, dmg: 15, ang: 88, bkb: 32, kbg: 98, id: 0 },
               { f: [9, 13], x: 10, y: -14, r: 8, dmg: 12, ang: 88, bkb: 32, kbg: 95, id: 0 }],
        draw(ctx, me, f) {
          if (f >= 9 && f <= 15) slashArc(ctx, me.x, me.y - 16, 15, Math.PI * 1.1, Math.PI * 1.9, '#fff4c0', 2);
        } },
      // Down smash, Earthquake: both claws pound the floor and a shockwave
      // runs out to both sides. It hits low, so jumping over it works.
      dsmash: { len: 50, smash: true, chargeAt: 6, pose: [[0, 'clawUp'], [10, 'slam'], [32, 'crouch']], sfx: [[11, 'explode']],
        hits: [{ f: [12, 16], x: 18, y: -4, r: 10, dmg: 14, ang: 30, bkb: 30, kbg: 95, id: 0 },
               { f: [12, 16], x: -18, y: -4, r: 10, dmg: 14, ang: 30, bkb: 30, kbg: 95, reverse: true, id: 1 }],
        tick(me, f) {
          if (f === 11) {
            shake(3);
            spawnFx('dust', me.x + 14, me.y, { size: 1.4 });
            spawnFx('dust', me.x - 14, me.y, { size: 1.4 });
          }
        },
        draw(ctx, me, f) {
          if (f < 11 || f > 20) return;
          const k = (f - 11) * 3;
          for (const s of [-1, 1]) {
            rect(ctx, me.x + s * (8 + k) - 2, me.y - 5, 4, 5, '#c89a50');
            rect(ctx, me.x + s * (8 + k) - 1, me.y - 7, 2, 2, '#e8c880');
          }
        } },

      // ----- Aerials -----
      // Neutral air: a spin with the wings spread.
      nair: { len: 40, air: true, land: 7, autocancel: [[0, 2], [32, 40]],
        pose: [[0, 'spin1'], [5, 'spin2'], [10, 'spin1'], [15, 'spin2'], [20, 'spin1'], [26, 'fall']], sfx: [[4, 'swing'], [12, 'swing']],
        hits: [{ f: [4, 6], x: 0, y: -12, r: 14, dmg: 9, ang: 361, bkb: 15, kbg: 100, id: 0 },
               { f: [7, 22], x: 0, y: -12, r: 13, dmg: 6, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      // Forward air, Dual Wingbeat: two quick wing beats. The first lifts, the second sends.
      fair: { len: 42, air: true, land: 10,
        pose: [[0, 'flap1'], [5, 'flap2'], [11, 'flap1'], [13, 'flap2'], [24, 'fall']], sfx: [[5, 'swing'], [13, 'swing']],
        hits: [{ f: [6, 8], x: 12, y: -14, r: 9, dmg: 5, ang: 75, bkb: 35, kbg: 20, id: 0 },
               { f: [14, 17], x: 13, y: -14, r: 10, dmg: 7, ang: 361, bkb: 30, kbg: 100, id: 1 }] },
      // Back air, Poison Tail: the tail jabs straight back. The stinger tip poisons.
      bair: { len: 34, air: true, land: 9, pose: [[0, 'jump'], [6, 'sting'], [20, 'fall']], sfx: [[7, 'swing']],
        hits: [{ f: [8, 10], x: -27, y: -10, r: 6, dmg: 13, ang: 361, bkb: 20, kbg: 100, reverse: true, status: ['poison', 120], id: 0 },
               { f: [8, 10], x: -16, y: -10, r: 6, dmg: 10, ang: 361, bkb: 15, kbg: 100, reverse: true, id: 0 },
               { f: [11, 16], x: -20, y: -10, r: 7, dmg: 7, ang: 361, bkb: 10, kbg: 90, reverse: true, id: 0 }] },
      // Up air: a scissor snip with both claws overhead.
      uair: { len: 30, air: true, land: 7, pose: [[0, 'jump'], [4, 'clawUpAir'], [16, 'fall']], sfx: [[5, 'swing']],
        hits: [{ f: [5, 9], x: 2, y: -30, r: 9, dmg: 8, ang: 80, bkb: 20, kbg: 120 }] },
      // Down air, Gunk Shot: dives head-first. The start can spike (send DOWN);
      // landing splashes venom around (dairLand), which poisons Gliscor too.
      // Over a pit, the dive stops early so it can't carry Gliscor to its doom.
      dair: { len: 46, air: true, land: 14, drift: 0.5, noGravity: [0, 30], landInto: 'dairLand',
        pose: [[0, 'jump'], [6, 'dive']], sfx: [[7, 'whoosh']],
        vel: [[0, { vx: 0, vy: -0.6 }], [8, { vx: 0.6, vy: 4.4 }]],
        hits: [{ f: [8, 11], x: 2, y: -2, r: 9, dmg: 11, ang: 275, bkb: 20, kbg: 80, id: 0 },
               { f: [12, 30], x: 2, y: -2, r: 8, dmg: 7, ang: 60, bkb: 30, kbg: 70, id: 0 }],
        start(me) { me.vars.diveSafe = groundBelow(me.x, me.y); },
        tick(me, f) {
          if (f >= 14 && f <= 30 && (!me.vars.diveSafe || !groundBelow(me.x, me.y))) { me.vy = Math.min(me.vy, 1); me.mf = Math.max(me.mf, 31); }
        } },
      dairLand: { len: 24, pose: [[0, 'slam'], [16, 'crouch']], sfx: [[0, 'pop']],
        hits: [{ f: [1, 4], x: 0, y: -5, r: 16, dmg: 5, ang: 50, bkb: 50, kbg: 60, status: ['poison', 120] }],
        start(me) {
          applyStatus(me, 'poison', 120);   // splashed itself with Gunk Shot: Poison Heal turns this into healing
          spawnFx('poison', me.x - 8, me.y - 4, {});
          spawnFx('poison', me.x + 8, me.y - 4, {});
        },
        ai: { use: 'never' } },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 15, y: -12, r: 7 } },
      // Pummel: a bite. Each bite has a random sting: hot (burn), cold (slow) or a spark.
      pummel: { len: 16, pose: [[0, 'bite'], [8, 'grab']], pummel: { f: 3, dmg: 1.4 },
        tick(me, f) {
          const t = me.grabbed;
          if (f !== 3 || !t) return;
          const kind = randInt(0, 2);
          if (kind === 0) { applyStatus(t, 'burn', 30); spawnFx('fire', t.x, t.y - t.h + 4, {}); }
          else if (kind === 1) { applyStatus(t, 'slow', 60); spawnFx('ring', t.x, t.y - t.h / 2, { color: '#a0e0ff', size: 0.5 }); }
          else spawnFx('zap', t.x, t.y - t.h / 2, {});
        } },
      fthrow: { len: 30, pose: [[0, 'grab'], [10, 'snap']], throw: { f: 12, dmg: 8, ang: 40, bkb: 60, kbg: 65 }, sfx: [[10, 'swing']] },
      // Back throw: spins round and flings them with the tail.
      bthrow: { len: 36, pose: [[0, 'spin1'], [6, 'spin2'], [12, 'spin1'], [18, 'stingBack']],
        throw: { f: 22, dmg: 10, ang: 45, bkb: 60, kbg: 72, back: true }, sfx: [[8, 'whoosh']] },
      uthrow: { len: 30, pose: [[0, 'grab'], [10, 'clawUp']], throw: { f: 12, dmg: 7, ang: 90, bkb: 70, kbg: 70 } },
      // Down throw: pins them and stings them (poison).
      dthrow: { len: 32, pose: [[0, 'grab'], [10, 'lowJab']], throw: { f: 16, dmg: 5, ang: 75, bkb: 70, kbg: 45, status: ['poison', 150] } },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'lowJab'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 15, y: -6, r: 9, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials -----
      // Neutral: Knock Off. A grabbing claw swipe that knocks a power boost off the
      // foe: if they had a boost waiting (another fighter's buff), it's gone and
      // Knock Off hits much harder.
      nspec: { len: 36, pose: [[0, 'slashWind'], [11, 'snap'], [26, 'idle']], sfx: [[11, 'swingBig']], drift: 0.7,
        hits: [{ f: [12, 14], x: 15, y: -13, r: 9, dmg: 9, ang: 45, bkb: 45, kbg: 70 }],
        hit(me, t) {
          if (t.nextHitMul > 1) {
            t.nextHitMul = 1;
            t.dmg = Math.min(999, t.dmg + 5);
            if (t.launch) { t.launch.vx *= 1.3; t.launch.vy *= 1.3; }
            say(me, 'Knocked off!', 50);
            spawnFx('star', t.x, t.y - t.h, { size: 1.5 });
          }
        },
        draw(ctx, me, f) {
          if (f >= 11 && f <= 16) slashArc(ctx, me.x + me.face * 8, me.y - 13, 10, -1, 1, '#ffffff', 2);
        } },
      // Side: U-turn. Darts forward; if it hits, Gliscor bounces back
      // away from the foe instead of staying next to them. In the air it also
      // carries Gliscor sideways a little, which helps it get home.
      sspec: { len: 40, slide: true, drift: 0.4, noGravity: [6, 18], pose: [[0, 'crouch'], [5, 'lunge'], [22, 'jump']],
        vel: [[6, { vx: 4.2, vy: 0 }]], sfx: [[6, 'whoosh']],
        hits: [{ f: [7, 18], x: 10, y: -12, r: 8, dmg: 8, ang: 50, bkb: 50, kbg: 60 }],
        hit(me) {
          me.vx = -me.face * 2.6;
          me.vy = -2.6;
          me.ground = null;
          me.mf = Math.max(me.mf, 26);   // skip the rest of the dash: the bounce takes over
        } },
      // Up: Acrobatics. A big flipping leap with both claws up. It does NOT leave
      // Gliscor helpless: afterwards it can glide (hold Jump) to the ledge.
      // It works once per airtime; a second try is only a tired little hop.
      uspec: { len: 34, edgeStop: false, drift: 0.7, pose: [[0, 'crouch'], [3, 'clawUpAir'], [24, 'fall']],
        vel: [[3, { vx: 1.2, vy: -5.0 }]], sfx: [[3, 'jump'], [6, 'swing']],
        hits: [{ f: [3, 5], x: 6, y: -18, r: 9, dmg: 7, ang: 80, bkb: 60, kbg: 50, id: 0 },
               { f: [6, 14], x: 2, y: -28, r: 9, dmg: 3, ang: 85, bkb: 40, kbg: 80, id: 0 }],
        start(me) {
          if (me.vars.upUsed) { doMove(me, 'uspecTired'); return; }
          me.vars.upUsed = true;
        },
        end(me) { me.jumpsLeft = 0; },   // no jumps left = holding Jump now glides
        ai: { use: 'recover' } },
      uspecTired: { len: 30, helpless: true, edgeStop: false, drift: 0.6, pose: [[0, 'helpless']],
        vel: [[2, { vy: -2.2 }]], ai: { use: 'never' } },
      // Down: Swords Dance. Hones both claws; the NEXT hit Gliscor lands does 50% more.
      dspec: { len: 50, drift: 0.6, pose: [[0, 'cross'], [10, 'clawUp'], [20, 'cross'], [30, 'clawUp'], [42, 'idle']],
        sfx: [[8, 'swing'], [18, 'swing'], [30, 'charge']],
        tick(me, f) {
          if (f === 30) {
            me.nextHitMul = Math.max(me.nextHitMul, 1.5);
            spawnFx('shine', me.x + me.face * 10, me.y - 22, { size: 1.2 });
          }
        },
        draw(ctx, me, f) {
          // Two little blades of light circle Gliscor while it sharpens.
          if (f > 32) return;
          for (let k = 0; k < 2; k++) {
            const a = f / 4 + k * Math.PI;
            rect(ctx, me.x + Math.cos(a) * 14 - 1, me.y - 12 + Math.sin(a) * 6 - 3, 2, 6, '#e8f8ff');
          }
        },
        ai: { use: 'buff' } },

      // Taunt: Roost. Folds its wings and heals 3% (only once every 10 seconds).
      taunt: { len: 70, pose: [[0, 'taunt'], [50, 'idle']], ai: { use: 'never' },
        start(me) {
          if (G.t >= (me.vars.restAt || 0)) { heal(me, 3); me.vars.restAt = G.t + 600; }
        } },

      // Final Smash: Guillotine. A giant ghostly claw opens in front of Gliscor,
      // it lunges, and anyone caught is held still while the claw SNAPS shut,
      // launching them extremely hard.
      final: { len: 130, intang: [0, 130], noGravity: [0, 130], pose: [[0, 'slashWind'], [30, 'lunge'], [92, 'snap'], [118, 'idle']],
        sfx: [[0, 'final'], [30, 'whoosh'], [96, 'explode']],
        hits: [{ f: [30, 48], x: 16, y: -12, r: 18, dmg: 6, ang: 0, bkb: 0, kbg: 0, status: ['stun', 90], id: 0 },
               { f: [96, 98], x: 20, y: -12, r: 18, dmg: 30, ang: 40, bkb: 110, kbg: 100, id: 1 }],
        start(me) { me.vx = 0; me.vy = 0; me.vars.caught = []; },
        tick(me, f) {
          me.vy = 0;
          me.vx = f >= 30 && f <= 46 ? me.face * (me.ground ? 5 : 3) : 0;
          if (f >= 50 && f <= 97) {
            // Hold everyone caught right in front of the claw.
            for (const t of me.vars.caught) {
              if (t.state === 'dead') continue;
              t.x = me.x + me.face * 20;
              t.y = me.y;
              t.vx = t.vy = 0;
              t.launch = null;
              if (t.state === 'dizzy') t.stunT = Math.max(t.stunT, 10);
            }
          }
          if (f === 96) shake(8);
        },
        hit(me, t, h) { if (h.id === 0 && !me.vars.caught.includes(t)) me.vars.caught.push(t); },
        draw(ctx, me, f) {
          if (f < 6) return;
          const open = f < 92 ? 1 : Math.max(0, 1 - (f - 92) / 4);
          drawGiantClaw(ctx, me, open, f >= 96 && f <= 100);
        },
        ai: { use: 'attack' } },
    },
  });
})();
