/* =====================================================================
   fighters/tan-tanner.js: TAN & TANNER (DiEM Archive's TikTok cartoons).

   Two twin brothers who fight as ONE fighter, like the Ice Climbers in
   Smash: you control Tan (messy brown hair, blue shorts), and Tanner
   (fluffy blond hair, pink shorts) follows a few frames behind and copies
   everything Tan does. The engine does the following part (see
   makePartner in fighter.js and updatePartner in ai.js); this file only
   gives Tanner his own head and colours through `duo` at the bottom.
   If Tanner is KO'd, Tan fights alone until he loses a stock.

   Their look comes from DiEM's official plushies: pale white bodies,
   round heads, dot eyes, a flat line mouth, no shirts.

   The moveset is a DRAFT the owner will fix later (nobody here could
   watch the cartoons). It's built on video titles like "Lock in",
   "Grandpa Zoomer" and "dude you're 19": kid-fight slaps, kicks and
   headbutts, a dab, a breakdance, a phone, a Razor scooter that comes out of a
   candy, and Grandpawpi (the grandpa from "Grandpa Zoomer") as the Final Smash. The numbers are
   made up in the same range as Mario's, then made weaker (DUO_MUL below)
   because there are two of them hitting.
   ===================================================================== */
(() => {
  // Each twin's hits do 70% of a normal fighter's damage, so the pair
  // together isn't twice as strong (Smash does the same for the Ice Climbers).
  const DUO_MUL = 0.7;
  const THROW_MUL = 0.8;   // only one of them throws, so throws lose less

  // Palette: one letter per color. Tanner swaps h, H, b and n (see duo below).
  const PAL = {
    o: '#24202c',   // outline
    w: '#f6f3ee', g: '#d2cdc6',   // pale white skin, skin shade
    e: '#141218',   // dot eyes
    m: '#4a3434',   // mouth line
    h: '#86522a', H: '#58321a',   // Tan's messy brown hair, darker brown
    b: '#3a6cdc', n: '#22428e',   // Tan's blue shorts, darker blue
    y: '#f4d462', Y: '#c8a032',   // Tanner's blond hair (only used in the menu portrait)
    k: '#2a2a34', s: '#6cd0ff',   // phone body, phone screen
  };
  // Tanner: fluffy blond hair and pink shorts.
  const TANNER_PAL = { h: '#f4d462', H: '#c8a032', b: '#f27ab4', n: '#b84a84' };

  /* ----- The parts. Every pose is a 28 x 24 picture with the body's
     top-left corner at (BX, BY), so the feet land on the bottom row. The
     body is 22 rows tall: a big round head (12 rows, plushie style), a
     short torso and short legs. */
  const W = 28, H = 24, BX = 7, BY = 2;

  // Tan's head: messy spiky hair, dot eyes looking right, a flat mouth.
  const TAN_HEAD = [
    '...o.oo.o.....',
    '..ohohhohoo...',
    '.ohhhhhhhhhoo.',
    'ohhHhhhHhhhhho',
    'ohhhhHhhhhHhho',
    'ohhwhhwhhhwhho',
    'owwwwwwwwwwwwo',
    'owwwwwwewwwewo',
    'owwwwwwwwwwwwo',
    'ogwwwwwwwmmwwo',
    '.oggwwwwwwwgo.',
    '..oooooooooo..',
  ];
  // Tanner's head: rounder, fluffier hair that comes down the sides.
  const TANNER_HEAD = [
    '..oo.ooo.oo...',
    '.ohhohhhohhoo.',
    'ohhhhhhhhhhhho',
    'ohhHhhhhHhhhho',
    'ohHhhhHhhhhHho',
    'ohhhwhhhhwhhho',
    'ohwwwwwwwwwwho',
    'owwwwwwewwwewo',
    'owwwwwwwwwwwwo',
    'ogwwwwwwwmmwwo',
    '.oggwwwwwwwgo.',
    '..oooooooooo..',
  ];
  // Changes some letters in a few rows of a head (for faces).
  const edit = (head, fn) => head.map((r, y) => fn(r, y));
  // Squeezed-shut line eyes and an open mouth, for getting hit.
  const hurtHead = h => edit(h, (r, y) => (y === 7 ? r.replace(/we/g, 'oo') : y === 9 ? r.replace('mm', 'oo') : r));
  // Angry eyebrows for Lock In.
  const focusHead = h => edit(h, (r, y) => (y === 6 ? r.slice(0, 6) + 'oow' + r.slice(9, 10) + 'oo' + r.slice(12) : r));

  const TORSO = [
    '.oooooooooo.',
    '.owwwwwwwgo.',
    '.owwwwwwwgo.',
    '.owwwwwwwgo.',
    '.owwwwwwwgo.',
  ];
  const LEGS_STAND = [
    '.obbbbbbbbo.',
    '.obbbbbbbno.',
    '.obbno.obno.',
    '..owo..owo..',
    '.owwo..owwo.',
    '.oooo..oooo.',
  ];
  const LEGS_WALK1 = [
    '.obbbbbbbbo..',
    '.obbbbbbbbno.',
    'obbno...obbno',
    'owo......owo.',
    'owwo.....owwo',
    'oooo.....oooo',
  ];
  const LEGS_WALK2 = [
    '..obbbbbbo..',
    '..obbbbbno..',
    '..obbnbbno..',
    '...owwwo....',
    '...owwwwo...',
    '...ooooo....',
  ];
  const LEGS_JUMP = [
    '.obbbbbbbbo.',
    '.obbbbbbbbno',
    '.obno.obbno.',
    '.owo.owwo...',
    '.owwooooo...',
    '.oooo.......',
  ];
  const LEGS_KICK = [
    '.obbbbbbbbo......',
    '.obbbbbbbbbooooo.',
    '.obno..onbwwwwwwo',
    '..owo...oooooowwo',
    '.owwo.........ooo',
    '.oooo............',
  ];
  // Both legs pointing straight down (stomps).
  const LEGS_STOMP = [
    '.obbbbbbbbo.',
    '.obbbbbbbno.',
    '..obno.obno.',
    '..owo..owo..',
    '..owo..owo..',
    '..ooo..ooo..',
  ];
  const LEGS_CROUCH = [
    'obbbbbbbbbbo',
    'obbnoooobbno',
    'owwwo..owwwo',
    'oooooooooooo',
  ];
  // A leg sweeping forward along the floor (down tilt, breakdance).
  const LEG_SWEEP = [
    'ooooooooo..',
    'bbbbbbwwwoo',
    'oooooooowwo',
    '.......oooo',
  ];
  // Arms. The front arm is nearer to us (right side), the back arm is shaded.
  const ARM_DOWN = ['owo', 'owo', 'owo', 'ooo'];
  const ARM_DOWN_B = ['ogo', 'ogo', 'ogo', 'ooo'];
  const ARM_SWING_F = ['owo.', '.owo', '.owo', '.ooo'];
  const ARM_SWING_B = ['.ogo', 'ogo.', 'ogo.', 'ooo.'];
  const ARM_FWD = ['oooooo.', 'owwwwwo', 'oooooo.'];
  const ARM_FWD_B = ['oooooo.', 'oggggwo', 'oooooo.'];
  const ARM_BACK = ['.oooooo', 'owwwwwo', '.oooooo'];
  const ARM_UP_F = ['..ooo', '..owo', '..owo', '..owo', '..owo', '.owwo', 'ooo..'];
  const ARM_UP_B = ['ooo..', 'ogo..', 'ogo..', 'ogo..', 'ogo..', 'oggo.', '..ooo'];
  // Arm stretched up and forward (the dab).
  const ARM_DIAG = ['.....oo', '....owo', '...owo.', '..owo..', '.owo...', 'owo....', 'oo.....'];
  // Arm bent across the face (the other half of the dab).
  const ARM_ACROSS = ['.oooooo', 'owwwwwwo', 'owoooooo', 'owo.....', 'ooo.....'];
  const ARM_FIST = ['oooo', 'owwo', 'oooo'];
  const ARM_PHONE = ['.o.', 'owo', 'owo', 'owo', 'ooo'];
  const PHONE = ['ooo', 'oso', 'oso', 'oko', 'ooo'];
  const PHONE_SIDE = ['ooooo', 'oksso', 'ooooo'];

  // Builds every body pose for one twin, given his head. Tan and Tanner
  // share the same body art; only the head (and the palette) changes.
  function buildSprites(HEAD) {
    const HURT = hurtHead(HEAD), FOCUS = focusHead(HEAD);
    // o = { legs, head, headX, headY, front, back, extra }, like Mario's pose().
    // Order: back arm, legs, torso, head, front arm, extra parts.
    function pose(o) {
      const parts = [];
      const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
      add(o.back === undefined ? [ARM_DOWN_B, 0, 12] : o.back);
      add([o.legs || LEGS_STAND, o.legsX || 0, 16]);
      add([TORSO, 0, 11]);
      add([o.head || HEAD, o.headX || 0, o.headY || 0]);
      add(o.front === undefined ? [ARM_DOWN, 11, 12] : o.front);
      for (const p of o.extra || []) add(p);
      return compose(W, H, parts);
    }
    // Crouching: the head and torso sink by 4 rows, the legs fold.
    function crouchPose(o) {
      o = o || {};
      const parts = [
        [ARM_DOWN_B, BX, BY + 15],
        [LEGS_CROUCH, BX, BY + 18],
        [TORSO.slice(0, 4), BX, BY + 15],
        [o.head || HEAD, BX + (o.headX || 0), BY + 4],
        [ARM_DOWN.slice(1), BX + 11, BY + 16],
      ];
      for (const p of o.extra || []) parts.push([p[0], BX + p[1], BY + p[2], p[3]]);
      return compose(W, H, parts);
    }
    // Lying flat: a standing pose turned a quarter turn (same trick as Mario).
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

    const S = {
      idle: pose({}),
      idle2: pose({ headY: 1 }),
      walk1: pose({ legs: LEGS_WALK1, front: [ARM_SWING_F, 11, 12], back: [ARM_SWING_B, -1, 12] }),
      walk2: pose({ legs: LEGS_WALK2 }),
      walk3: pose({ legs: LEGS_WALK1, front: [ARM_SWING_B, 10, 12], back: [ARM_SWING_F, 0, 12] }),
      run1: pose({ legs: LEGS_WALK1, headX: 1, front: [ARM_SWING_F, 12, 12], back: [ARM_SWING_B, -2, 12] }),
      run2: pose({ legs: LEGS_WALK2, headX: 1 }),
      run3: pose({ legs: LEGS_JUMP, headX: 1, front: [ARM_SWING_B, 10, 12], back: [ARM_SWING_F, 0, 12] }),
      jump: pose({ legs: LEGS_JUMP, front: [ARM_UP_F, 11, 6] }),
      fall: pose({ legs: LEGS_WALK2, front: [ARM_SWING_F, 11, 11], back: [ARM_SWING_B, -1, 11] }),
      crouch: crouchPose(),
      hurt: pose({ head: HURT, headX: -1, legs: LEGS_WALK2, front: [ARM_UP_F, 11, 6], back: [ARM_UP_B, -2, 6] }),
      tumble: pose({ head: HURT, legs: LEGS_JUMP, front: [ARM_SWING_F, 11, 11], back: [ARM_UP_B, -2, 6] }),
      ledge: pose({ legs: LEGS_WALK2, front: [ARM_UP_F, 11, 3], back: [ARM_UP_B, -2, 3] }),
      grab: pose({ front: [ARM_FWD, 10, 12], back: [ARM_FWD_B, 8, 14] }),
      // Taunt: phone up in front of the face, scrolling.
      taunt: pose({ extra: [[ARM_PHONE, 11, 9], [PHONE, 11, 5]] }),
      // Jab: slap with the front hand, then the back hand.
      slap: pose({ legs: LEGS_WALK1, front: [ARM_FWD, 10, 12] }),
      slap2: pose({ legs: LEGS_WALK1, headX: 1, front: [ARM_SWING_B, 10, 12], back: [ARM_FWD_B, 9, 13] }),
      kick: pose({ legs: LEGS_KICK, back: [ARM_SWING_B, -1, 12] }),
      // The dab: face tucked into one elbow, the other arm pointing up and forward.
      dab: pose({ headY: 1, headX: 1, front: [ARM_DIAG, 11, 5], back: null, extra: [[ARM_ACROSS, 3, 7]] }),
      reachUp: pose({ front: [ARM_UP_F, 11, 6], back: [ARM_UP_B, -2, 6] }),
      sweep: crouchPose({ extra: [[LEG_SWEEP, 11, 18]] }),
      headbutt: pose({ legs: LEGS_WALK1, headX: 3, back: [ARM_SWING_B, -1, 12], front: [ARM_SWING_B, 10, 12] }),
      headUp: pose({ legs: LEGS_STAND, headY: -2, back: [ARM_SWING_B, -1, 12], front: [ARM_SWING_B, 10, 12] }),
      // Forward smash: the phone wound up behind, then swung forward.
      phoneBack: pose({ legs: LEGS_WALK1, front: [ARM_BACK, -6, 12], back: null, extra: [[PHONE, -8, 9]] }),
      phoneSwing: pose({ legs: LEGS_WALK1, headX: 1, front: [ARM_FWD, 10, 12], extra: [[PHONE, 16, 9]] }),
      throwPose: pose({ legs: LEGS_WALK1, front: [ARM_FWD, 10, 11] }),
      stomp: pose({ legs: LEGS_STOMP, front: [ARM_UP_F, 11, 6], back: [ARM_UP_B, -2, 6] }),
      // Curled up in a ball (neutral air, being tossed).
      curl: crouchPose({ extra: [[ARM_FWD, 9, 16]] }),
      // Tossing his brother up: crouched, both hands up.
      boost: crouchPose({ extra: [[ARM_UP_F, 11, 10], [ARM_UP_B, -2, 10]] }),
      lockin: pose({ head: FOCUS, legs: LEGS_WALK1, front: [ARM_FIST, 9, 13], back: [ARM_FIST, 7, 12] }),
      scared: pose({ head: HURT, legs: LEGS_WALK2, front: [ARM_UP_F, 11, 5], back: [ARM_UP_B, -2, 5] }),
      // On the scooter: both hands forward on the handlebar.
      scoot: pose({ legs: LEGS_WALK2, headX: 1, front: [ARM_FWD, 10, 13], back: [ARM_FWD_B, 9, 14] }),
    };
    S.land = S.crouch;
    S.shield = S.crouch;
    S.dodge = S.crouch;
    S.walk4 = S.walk2;
    S.run4 = S.run2;
    S.helpless = S.fall;
    S.held = S.hurt;
    S.dizzy = pose({ head: HURT, legs: LEGS_WALK2 });
    S.down = lying(S.hurt);
    S.bkick = mirror(S.kick);
    S.sweepBack = mirror(S.sweep);
    return S;
  }

  const SPRITES = buildSprites(TAN_HEAD);
  // The phone as a projectile, spinning between two pictures.
  SPRITES.phone1 = PHONE;
  SPRITES.phone2 = PHONE_SIDE;
  // Tanner's set: the same poses with his fluffy head.
  const TANNER_SPRITES = buildSprites(TANNER_HEAD);

  // Both heads side by side for the menus (Tanner's in his blond letters).
  const PORTRAIT = compose(25, 12, [[edit(TANNER_HEAD, r => r.replace(/h/g, 'y').replace(/H/g, 'Y')), 11, 0], [TAN_HEAD, 0, 0]]);

  // Short zoomer lines from the cartoons' titles.
  const LINES = ['NO CAP', 'BRO IS COOKED', "DUDE YOU'RE 19", "IT'S GIVING", 'LOCK IN'];

  // Can Tanner throw Tan up right now? He must be alive, close and free to act.
  function canBoost(me, p) {
    if (!p || p.state === 'dead') return false;
    if (['hitstun', 'tumble', 'held', 'grabbing', 'ledge', 'respawn', 'getup', 'dizzy', 'down', 'helpless', 'dodge'].includes(p.state)) return false;
    if (p.state === 'move' && (p.moveName === 'uspec' || p.moveName === 'final' || p.moveName === 'finalCower')) return false;
    return Math.abs(p.x - me.x) < 44 && Math.abs(p.y - me.y) < 36;
  }

  // The Razor scooter (the classic silver kick scooter) under their feet.
  // `rideFrom` is the frame they hop on (after opening the candy).
  function drawRazor(ctx, me, f, rideFrom) {
    const fx = me.face, x = me.x, y = me.y;
    // Deck, wheels, then the T-bar with black foam grips in front.
    rect(ctx, x - 9, y - 2, 18, 2, '#9ca2ac');
    rect(ctx, x - 9, y - 2, 18, 1, '#e4e8ee');
    circle(ctx, x - fx * 8, y + 1, 2, '#141418');
    circle(ctx, x + fx * 9, y + 1, 2, '#141418');
    circle(ctx, x - fx * 8, y + 1, 1, '#c8ccd4');
    circle(ctx, x + fx * 9, y + 1, 1, '#c8ccd4');
    rect(ctx, x + fx * 9 - 1, y - 13, 2, 12, '#c8ccd4');
    rect(ctx, x + fx * 9 - 4, y - 14, 8, 2, '#c8ccd4');
    rect(ctx, x + fx * 9 - 5, y - 14, 2, 2, '#141418');
    rect(ctx, x + fx * 9 + 3, y - 14, 2, 2, '#141418');
    // A little speed streak behind.
    if (f >= rideFrom && f < rideFrom + 24 && f % 4 < 2) rect(ctx, x - fx * 16 - (fx > 0 ? 6 : 0), y - 6, 6, 1, '#ffffff');
  }

  // The giant wrapped candy the scooter comes in: a fat striped candy with
  // twisted wrapper ends. `open` goes from 0 (wrapped) to 1 (torn in half).
  function drawCandy(ctx, cx, cy, open) {
    const gap = open * 9;
    for (const side of [-1, 1]) {
      const x = cx + side * gap;
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(side, 1);
      // Half of the candy body (pink with white stripes) and its twisted end.
      rect(ctx, -1, -5, 8, 10, '#ff5aa8');
      rect(ctx, 1, -5, 2, 10, '#ffffff');
      rect(ctx, 5, -5, 1, 10, '#ffffff');
      rect(ctx, -1, -5, 8, 1, '#ffb0d8');
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(12, -5); ctx.lineTo(12, 5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  // The ground side special's picture: frames 0-15 they hold the candy out and
  // tear it open (a Razor scooter pops out), then they ride it.
  const CANDY_OPEN = 8, RIDE_FROM = 16;
  function drawCandyScooter(ctx, me, f) {
    const cx = me.x + me.face * 12, cy = me.y - 12;
    if (f < RIDE_FROM) {
      const open = f < CANDY_OPEN ? 0 : (f - CANDY_OPEN) / (RIDE_FROM - CANDY_OPEN);
      if (open > 0) {
        // The scooter rises out of the candy, folded up, before they drop it down.
        rect(ctx, cx - 1, cy - 4 - open * 6, 2, 10, '#c8ccd4');
        rect(ctx, cx - 4, cy - 5 - open * 6, 8, 2, '#c8ccd4');
      }
      drawCandy(ctx, cx, cy, open);
      return;
    }
    drawRazor(ctx, me, f, RIDE_FROM);
  }
  // In the air there's no time to unwrap: the candy just pops and they're on.
  function drawCandyScooterAir(ctx, me, f) {
    if (f < 5) { drawCandy(ctx, me.x + me.face * 10, me.y - 10, f / 5); return; }
    drawRazor(ctx, me, f, 5);
  }

  // Grandpawpi, from DiEM's "Grandpa Zoomer" video (the Final Smash): a giant
  // old man in the same style as the twins, with a big round bald head, a few
  // grey tufts of hair, sleepy eyes, an open mouth, chin stubble and purple
  // shorts, lying on his table. Here the table has wheels and he rolls across
  // the stage on it, head first, running everyone over.
  // p.x, p.y is the middle of the picture; the wheels touch the floor 34 below.
  function drawGrandpawpi(ctx, p) {
    const bob = Math.floor(p.t / 5) % 2;   // the table rattles as it rolls
    const W = '#f6f6f4', K = '#141414', S = '#d8d8d4', PURPLE = '#8a48c8', DP = '#5e2c94';
    const ball = (x, y, r) => { circle(ctx, x, y, r + 1.5, K); circle(ctx, x, y, r, W); };
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y + 34));   // the floor under the wheels
    ctx.scale(p.face, 1);
    // Dust behind the wheels.
    for (let k = 0; k < 3; k++) circle(ctx, -46 - k * 8, -3 - ((p.t + k * 5) % 10) * 0.6, 4 - k, 'rgba(150,140,130,0.5)');
    // The table: a white top, two legs and four little wheels.
    rect(ctx, -42, -22 - bob, 84, 5, K);
    rect(ctx, -41, -21 - bob, 82, 3, '#e8e8e8');
    rect(ctx, -34, -18 - bob, 3, 14, K);
    rect(ctx, 31, -18 - bob, 3, 14, K);
    rect(ctx, -36, -7, 70, 2, K);
    for (const wx of [-36, -28, 28, 36]) { circle(ctx, wx, -2, 3, K); circle(ctx, wx, -2, 1.2, '#909090'); }
    // Rounded shapes with a thick black outline (ovals, like the cartoon's).
    const oval = (x, y, rx, ry, col) => {
      ctx.fillStyle = K; ctx.beginPath(); ctx.ellipse(x, y, rx + 1.5, ry + 1.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    };
    // His legs stick out at the back, then the purple shorts and the big belly.
    oval(-44, -27 - bob, 10, 3, W);
    oval(-42, -34 - bob, 9, 3, W);
    oval(-2, -31 - bob, 22, 10, W);
    oval(-25, -31 - bob, 11, 9, PURPLE);
    rect(ctx, -26, -38 - bob, 1, 10, DP);
    // A little arm resting on the belly.
    oval(4, -36 - bob, 8, 3, W);    // The big round bald head (at the front, since he rolls head first),
    // with grey tufts of hair, sleepy half-closed eyes, an open mouth and stubble.
    ball(26, -42 - bob, 16);
    rect(ctx, 12, -52 - bob, 2, 4, S); rect(ctx, 15, -54 - bob, 2, 3, S); rect(ctx, 11, -47 - bob, 2, 3, S);
    rect(ctx, 23, -48 - bob, 6, 2, K);   // sleepy eyelids
    rect(ctx, 33, -48 - bob, 6, 2, K);
    rect(ctx, 24, -46 - bob, 4, 1, K);
    rect(ctx, 34, -46 - bob, 4, 1, K);
    circle(ctx, 31, -38 - bob, 4, K);    // open mouth
    circle(ctx, 31, -37 - bob, 2, '#7a2a2a');
    for (const [sx, sy] of [[25, -33], [28, -31], [34, -31], [37, -33], [31, -30]]) rect(ctx, sx, sy - bob, 1, 2, K);   // stubble
    ctx.restore();
    // His name over his head at the start, so players know who rolled in.
    if (p.t < 60) pxText(ctx, 'GRANDPAWPI!', p.x, p.y - 30, 7, { align: 'center', color: '#c890ff', shadow: '#000' });
  }
  // Grandpawpi's hits: each opponent he runs into gets two small bumps that keep
  // them on the table, then one big launch. The engine's projectile hitting is
  // switched off for him (every fighter is added to hitSet) because we want
  // our own per-opponent count instead of one damage number for everyone.
  function grandpaTick(p) {
    for (const f of G.fighters) p.hitSet.add(f.uid);
    p.seen = p.seen || {};
    if (p.t % 12 === 0) { shake(1); sfx.tone(90, 0.12, { type: 'square', vol: 0.14, slide: 60 }); }   // the table rumbling
    const owner = p.owner;
    for (const t of opponents(owner)) {
      if (t.state === 'respawn' || !touches(p.x, p.y, p.r, t)) continue;
      const s = p.seen[t.uid] || (p.seen[t.uid] = { n: 0, next: p.t });
      if (s.n >= 3 || p.t < s.next) continue;
      const lag = owner.hitlag;   // don't freeze Tan while Grandpawpi is hitting
      const big = s.n === 2;
      const h = big ? { dmg: 16, ang: 40, bkb: 85, kbg: 95 } : { dmg: 3, ang: 90, wkb: 30, kbg: 100 };
      if (hitFighter(t, h, t.x - p.face * 10, owner) === 'hit') {
        s.n++;
        s.next = p.t + 8;
        if (big) { sfx.play('explode'); shake(6); }
      }
      owner.hitlag = lag;
    }
  }

  const moves = {
    // ----- Ground attacks -----
    // Jab: slap, slap, then a slap flurry (hold Attack) and a shove to finish.
    jab: { len: 16, pose: [[0, 'slap'], [7, 'idle']], next: 'jab2', nextWin: [3, 15], sfx: [[1, 'swing']],
      start(me) { me.vars.flurry = 0; },
      hits: [{ f: [2, 3], x: 11, y: -12, r: 6, dmg: 2.5, ang: 361, bkb: 8, kbg: 25 }] },
    jab2: { len: 18, pose: [[0, 'slap2'], [8, 'idle']], next: 'jab3', nextWin: [3, 17], sfx: [[1, 'swing']],
      hits: [{ f: [2, 3], x: 11, y: -12, r: 6, dmg: 2, ang: 361, bkb: 8, kbg: 25 }] },
    // The flurry loops while Attack is held (`rapid`), but at most 6 times,
    // then the shove (jabFin) comes out by itself.
    jab3: { len: 10, pose: [[0, 'slap'], [3, 'slap2'], [6, 'slap'], [9, 'slap2']], rapid: 'jab3', sfx: [[1, 'swing'], [6, 'swing']],
      start(me) { me.vars.flurry = (me.vars.flurry || 0) + 1; },
      tick(me, f) { if (f === 8 && me.vars.flurry >= 6) doMove(me, 'jabFin'); },
      end(me) { doMove(me, 'jabFin'); },
      hits: [{ f: [1, 2], x: 12, y: -12, r: 7, dmg: 0.8, ang: 361, bkb: 5, kbg: 10, id: 0 },
             { f: [6, 7], x: 12, y: -12, r: 7, dmg: 0.8, ang: 361, bkb: 5, kbg: 10, id: 1 }] },
    jabFin: { len: 26, pose: [[0, 'throwPose'], [14, 'idle']], sfx: [[3, 'swingBig']], ai: { use: 'never' },
      hits: [{ f: [3, 5], x: 12, y: -12, r: 8, dmg: 3, ang: 361, bkb: 50, kbg: 120 }] },
    ftilt: { len: 26, pose: [[0, 'kick'], [14, 'idle']], sfx: [[5, 'swing']],
      hits: [{ f: [6, 8], x: 14, y: -9, r: 7, dmg: 8, ang: 361, bkb: 8, kbg: 100 }] },
    // Up tilt: a dab. The pointing hand is the hitbox.
    utilt: { len: 30, pose: [[0, 'idle'], [5, 'dab'], [20, 'idle']], sfx: [[5, 'swing']],
      hits: [{ f: [6, 11], x: 9, y: -24, r: 7, dmg: 6, ang: 85, bkb: 30, kbg: 120, id: 0 },
             { f: [6, 11], x: 2, y: -20, r: 6, dmg: 5, ang: 95, bkb: 30, kbg: 110, id: 0 }] },
    dtilt: { len: 22, pose: [[0, 'crouch'], [4, 'sweep'], [14, 'crouch']], sfx: [[4, 'swing']],
      hits: [{ f: [5, 7], x: 15, y: -3, r: 7, dmg: 6.5, ang: 75, bkb: 35, kbg: 55 }] },
    // Dash attack: a running headbutt.
    dash: { len: 36, pose: [[0, 'headbutt'], [24, 'idle']], slide: true, vel: [[0, { vx: 2.8 }]], sfx: [[5, 'swing']],
      hits: [{ f: [6, 9], x: 12, y: -16, r: 8, dmg: 9, ang: 60, bkb: 60, kbg: 60, id: 0 },
             { f: [10, 16], x: 11, y: -16, r: 7, dmg: 6, ang: 60, bkb: 45, kbg: 45, id: 0 }] },

    // ----- Smash attacks (hold Attack to charge) -----
    // Forward smash: swinging the phone like a club. The phone (tip) hits hardest.
    fsmash: { len: 46, smash: true, chargeAt: 8, pose: [[0, 'phoneBack'], [13, 'phoneSwing'], [32, 'idle']], sfx: [[13, 'swingBig']],
      hits: [{ f: [14, 16], x: 20, y: -12, r: 7, dmg: 16, ang: 361, bkb: 28, kbg: 100, id: 0 },
             { f: [14, 16], x: 11, y: -12, r: 6, dmg: 13.5, ang: 361, bkb: 25, kbg: 100, id: 0 }] },
    // Up smash: a hard headbutt straight up (his head can't be hurt while it hits).
    usmash: { len: 42, smash: true, chargeAt: 6, pose: [[0, 'crouch'], [9, 'headUp'], [24, 'idle']], intang: [9, 13], sfx: [[10, 'swingBig']],
      hits: [{ f: [10, 14], x: 3, y: -26, r: 9, dmg: 14, ang: 88, bkb: 30, kbg: 98 }] },
    // Down smash: a breakdance spin, sweeping the front, the back, then the front again.
    dsmash: { len: 50, smash: true, chargeAt: 3, pose: [[0, 'crouch'], [4, 'sweep'], [11, 'curl'], [13, 'sweepBack'], [20, 'curl'], [22, 'sweep'], [32, 'crouch']],
      sfx: [[5, 'swing'], [14, 'swing'], [23, 'swing']],
      hits: [{ f: [5, 6], x: 15, y: -4, r: 7, dmg: 8, ang: 30, bkb: 25, kbg: 90, id: 0 },
             { f: [14, 15], x: -15, y: -4, r: 7, dmg: 9, ang: 30, bkb: 25, kbg: 95, reverse: true, id: 1 },
             { f: [23, 24], x: 15, y: -4, r: 8, dmg: 11, ang: 30, bkb: 30, kbg: 98, id: 2 }] },

    // ----- Aerials -----
    // Neutral air: curled up in a spinning ball.
    nair: { len: 38, air: true, land: 7, autocancel: [[0, 2], [30, 38]], pose: [[0, 'curl'], [26, 'fall']], sfx: [[3, 'swing']],
      hits: [{ f: [4, 6], x: 2, y: -10, r: 10, dmg: 9, ang: 361, bkb: 10, kbg: 100, id: 0 },
             { f: [7, 22], x: 2, y: -10, r: 9, dmg: 5, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
    // Forward air: a flying dropkick.
    fair: { len: 40, air: true, land: 10, pose: [[0, 'fall'], [6, 'kick'], [24, 'fall']], sfx: [[7, 'swing']],
      hits: [{ f: [8, 11], x: 14, y: -9, r: 7, dmg: 10, ang: 361, bkb: 20, kbg: 100, id: 0 },
             { f: [12, 18], x: 13, y: -9, r: 6, dmg: 7, ang: 361, bkb: 15, kbg: 90, id: 0 }] },
    bair: { len: 34, air: true, land: 8, pose: [[0, 'bkick'], [20, 'fall']], sfx: [[6, 'swing']],
      hits: [{ f: [7, 9], x: -14, y: -9, r: 7, dmg: 11, ang: 361, bkb: 12, kbg: 100, reverse: true, id: 0 },
             { f: [10, 15], x: -13, y: -9, r: 6, dmg: 7, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 }] },
    // Up air: a clap overhead.
    uair: { len: 30, air: true, land: 6, pose: [[0, 'jump'], [4, 'reachUp'], [15, 'fall']], sfx: [[5, 'swing']],
      hits: [{ f: [5, 9], x: 2, y: -28, r: 8, dmg: 8, ang: 80, bkb: 20, kbg: 115 }] },
    // Down air: a two-footed stomp. The very start sends DOWN (a meteor smash).
    dair: { len: 44, air: true, land: 16, pose: [[0, 'curl'], [10, 'stomp'], [32, 'fall']], sfx: [[11, 'swingBig']],
      hits: [{ f: [12, 14], x: 0, y: -2, r: 7, dmg: 11, ang: 270, bkb: 20, kbg: 80, id: 0 },
             { f: [15, 24], x: 0, y: -3, r: 7, dmg: 8, ang: 361, bkb: 15, kbg: 90, id: 0 }] },

    // ----- Grab and throws -----
    grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 13, y: -11, r: 7 } },
    pummel: { len: 14, pose: [[0, 'slap'], [8, 'grab']], pummel: { f: 3, dmg: 1.3 } },
    fthrow: { len: 30, pose: [[0, 'grab'], [9, 'throwPose']], throw: { f: 10, dmg: 8, ang: 45, bkb: 60, kbg: 65 } },
    bthrow: { len: 36, pose: [[0, 'grab'], [10, 'bkick']], throw: { f: 14, dmg: 10, ang: 45, bkb: 60, kbg: 68, back: true }, sfx: [[10, 'whoosh']] },
    uthrow: { len: 30, pose: [[0, 'grab'], [10, 'reachUp']], throw: { f: 12, dmg: 8, ang: 88, bkb: 70, kbg: 65 } },
    // Down throw: sits on them ("Grandpa Zoomer" needs a rest).
    dthrow: { len: 32, pose: [[0, 'grab'], [10, 'crouch']], throw: { f: 16, dmg: 6, ang: 70, bkb: 75, kbg: 45 } },
    getup: { len: 26, pose: [[0, 'crouch'], [8, 'sweep'], [18, 'idle']], intang: [0, 10],
      hits: [{ f: [9, 12], x: 14, y: -5, r: 9, dmg: 8, ang: 361, bkb: 60, kbg: 20 }] },

    // ----- Specials -----
    // Neutral: Phone Toss. The phone tumbles and bounces along the floor.
    // (Made weaker on request: it was too strong, so it does less, bounces lower
    // and vanishes sooner, and there's a longer wait before the next throw.)
    nspec: { len: 44, iasa: 40, pose: [[0, 'phoneBack'], [10, 'throwPose'], [30, 'idle']], sfx: [[11, 'swing']], drift: 0.8,
      proj: [[11, { x: 10, y: -16, vx: 2.2, vy: -1.4, grav: 0.18, bounce: 1.3, life: 55, r: 4, dmg: 4, ang: 361, bkb: 12, kbg: 25,
        frames: ['phone1', 'phone2'] }]],
      ai: { use: 'projectile', range: 150 } },
    // Side: Scooter. They pull out a giant candy, tear it open, and a Razor
    // scooter pops out; then they ride it forward and run people over.
    // On the ground it stops at the edge (so it can't carry them off the stage).
    sspec: { len: 58, slide: true, pose: [[0, 'grab'], [RIDE_FROM, 'scoot']], sfx: [[2, 'pop'], [RIDE_FROM, 'whoosh']],
      tick(me, f) {
        if (f === CANDY_OPEN) {
          sfx.play('coin');
          for (let k = 0; k < 6; k++) spawnFx('star', me.x + me.face * 12 + rand(-8, 8), me.y - 12 + rand(-8, 6), { color: pick(['#ff5aa8', '#ffd23f', '#5ad0ff', '#ffffff']), size: 0.6 });
        }
        if (f >= RIDE_FROM + 4 && f <= RIDE_FROM + 28) me.vx = me.face * 3.4;
        else if (f > RIDE_FROM + 28) me.vx *= 0.85;
        if (f % 6 === 0 && f > RIDE_FROM && f < RIDE_FROM + 28) spawnFx('dust', me.x - me.face * 8, me.y, { size: 0.5 });
      },
      hits: [{ f: [RIDE_FROM + 5, RIDE_FROM + 12], x: 10, y: -8, r: 9, dmg: 10, ang: 40, bkb: 55, kbg: 70, id: 0 },
             { f: [RIDE_FROM + 13, RIDE_FROM + 28], x: 10, y: -8, r: 8, dmg: 7, ang: 50, bkb: 40, kbg: 60, id: 0 }],
      draw: drawCandyScooter },
    // In the air the scooter flies sideways with a small lift, once per jump,
    // so it also helps them get back to the stage.
    sspecAir: { len: 40, gravity: 0.45, drift: 0.3, land: 10, pose: [[0, 'scoot']], sfx: [[5, 'whoosh']],
      start(me) { me.vars.scootLift = !me.vars.scooted; me.vars.scooted = true; },
      tick(me, f) {
        if (f === 6) me.vy = me.vars.scootLift ? -1.8 : Math.min(me.vy, 0.5);
        if (f >= 6 && f <= 28) me.vx = me.face * 3;
      },
      hits: [{ f: [7, 14], x: 10, y: -8, r: 9, dmg: 9, ang: 40, bkb: 50, kbg: 70, id: 0 },
             { f: [15, 28], x: 10, y: -8, r: 8, dmg: 6, ang: 50, bkb: 40, kbg: 60, id: 0 }],
      draw: drawCandyScooterAir,
      ai: { use: 'recover' } },
    // Up: Twin Toss. If Tanner is close and free, he throws Tan high into the
    // air (that's the big recovery). If Tanner is gone or far away, Tan does
    // a smaller jump by himself. When Tanner copies the move (he does
    // everything Tan does, a moment later), he jumps up toward Tan instead,
    // so he gets back to the stage too.
    uspec: { len: 40, helpless: true, edgeStop: false, drift: 0.55, pose: [[0, 'crouch'], [4, 'jump'], [12, 'curl'], [26, 'fall']],
      start(me) { if (Math.abs(me.in.x) > 0.3) me.face = Math.sign(me.in.x); },
      tick(me, f) {
        if (f !== 4) return;
        const p = me.partner;
        if (me.isPartner) {
          // Tanner jumps toward his brother.
          const l = me.leader;
          if (l && l.state !== 'dead' && Math.abs(l.x - me.x) > 6) me.face = Math.sign(l.x - me.x);
          me.vy = -4.6;
        } else if (canBoost(me, p)) {
          releaseGrab(p);
          doMove(p, 'uspecBoost');
          p.face = Math.sign(me.x - p.x) || me.face;
          me.vy = -5.6;
          spawnFx('dust', p.x, p.y, { size: 1 });
        } else {
          me.vy = -4.6;
        }
        me.vx = me.face * 1.0;
        me.ground = null;
        sfx.play('jump');
      },
      hits: [{ f: [5, 12], x: 3, y: -24, r: 8, dmg: 7, ang: 85, bkb: 55, kbg: 60, id: 0 },
             { f: [13, 22], x: 2, y: -12, r: 8, dmg: 4, ang: 80, bkb: 40, kbg: 60, id: 0 }],
      ai: { use: 'recover' } },
    // Tanner's half of Twin Toss: crouch and push his brother up. Only the
    // engine starts this (from the up special above), so CPUs never pick it.
    uspecBoost: { len: 24, pose: [[0, 'crouch'], [3, 'boost'], [18, 'idle']],
      start(me) { if (!me.ground) me.vy = Math.min(me.vy, -2.4); },
      hits: [{ f: [3, 6], x: 0, y: -26, r: 8, dmg: 5, ang: 90, bkb: 50, kbg: 60 }],
      ai: { use: 'never' } },
    // Down: Lock In. A focus pose. Get hit during it and they counter; if
    // nobody hits them, they LOCK IN and their next hit does 30% more.
    dspec: { len: 50, drift: 0.5, pose: [[0, 'crouch'], [4, 'lockin'], [42, 'idle']], counter: { f: [5, 26], then: 'dspecHit' },
      tick(me, f) {
        if (f === 27) {
          me.nextHitMul = 1.3;
          say(me, 'LOCK IN', 50);
          spawnFx('shine', me.x, me.y - 14, { size: 1.2 });
          sfx.play('charge');
        }
      },
      draw(ctx, me, f) {
        // Focus lines flicker around them while they concentrate.
        if (f < 5 || f > 30 || f % 4 >= 2) return;
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2 + f / 6;
          rect(ctx, me.x + Math.cos(a) * 14 - 1, me.y - 12 + Math.sin(a) * 14 - 1, 2, 2, '#ffe060');
        }
      },
      ai: { use: 'counter' } },
    // The counter-attack: a headbutt that hits back 1.2 times as hard as the
    // hit it blocked (using nextHitMul, which multiplies the next hit landed).
    dspecHit: { len: 34, noScale: true, intang: [0, 10], pose: [[0, 'lockin'], [4, 'headbutt'], [22, 'idle']], sfx: [[4, 'swingBig']],
      start(me) { me.nextHitMul = clamp((me.vars.counterDmg || 8) * 1.2 / 10, 1, 2.5); say(me, 'LOCKED IN', 40); },
      hits: [{ f: [5, 8], x: 12, y: -14, r: 10, dmg: 10, ang: 361, bkb: 60, kbg: 80 }],
      ai: { use: 'never' } },

    taunt: { len: 60, pose: [[0, 'taunt'], [44, 'idle']], ai: { use: 'never' },
      start(me) { say(me, pick(LINES), 50); } },

    // Final Smash: Grandpawpi Arrives. Grandpawpi (from "Grandpa Zoomer")
    // rolls across the stage on his table and runs everyone over.
    final: { len: 140, noScale: true, intang: [0, 140], noGravity: [0, 140], pose: [[0, 'taunt'], [24, 'scared']], sfx: [[0, 'final']],
      start(me) {
        me.vx = 0; me.vy = 0;
        say(me, 'GRANDPAWPI?!', 60);
        const p = me.partner;
        if (p && p.state !== 'dead' && !['held', 'ledge', 'respawn'].includes(p.state)) { releaseGrab(p); doMove(p, 'finalCower'); }
      },
      tick(me) { me.vx = 0; me.vy = 0; },
      proj: [[24, { x: -170, y: -34, vx: 2.6, life: 170, r: 34, dmg: 0, pierce: true, reflectable: false, ghost: true, maxHits: 999,
        tick: grandpaTick, draw: drawGrandpawpi }]],
      ai: { use: 'attack' } },
    // Tanner hides during the Final Smash.
    finalCower: { len: 140, noScale: true, intang: [0, 140], noGravity: [0, 140], pose: [[0, 'scared']],
      tick(me) { me.vx = 0; me.vy = 0; },
      ai: { use: 'never' } },
  };

  // Make every hit a bit weaker, since two of them hit (see DUO_MUL at the top).
  const round1 = n => Math.round(n * 10) / 10;
  for (const m of Object.values(moves)) {
    if (m.noScale) continue;
    for (const h of m.hits || []) h.dmg = round1(h.dmg * DUO_MUL);
    for (const [, spec] of m.proj || []) if (spec.dmg) spec.dmg = round1(spec.dmg * DUO_MUL);
    if (m.throw) m.throw.dmg = round1(m.throw.dmg * THROW_MUL);
    if (m.pummel) m.pummel.dmg = round1(m.pummel.dmg * THROW_MUL);
  }

  addFighter({
    id: 'tantanner', name: 'Tan & Tanner', short: 'Tan&Tanner', series: 'DiEM Archive',
    stage: 'twinsroom', order: 8,
    // Two small, light kids: slow-ish on the ground, floaty in the air.
    stats: { weight: 88, w: 12, h: 22, walk: 1.35, run: 2.1, air: 1.4, gravity: 0.11, fall: 2.0, fastFall: 3.2,
      jump: 3.3, shortHop: 2.2, djump: 3.2 },
    palette: PAL,
    // Colour swaps for Tan (hair and shorts); duo.alts below are Tanner's matching swaps.
    alts: [
      {},
      { h: '#2a2a30', H: '#121216', b: '#e03030', n: '#901c1c' },
      { h: '#d86a2a', H: '#8e3e14', b: '#3aa848', n: '#206a2a', y: '#e8e8f0', Y: '#a8a8b8' },
      { h: '#5a3a8a', H: '#34205a', b: '#f0c030', n: '#a07818', y: '#ff8ac0', Y: '#c05088' },
      { h: '#86522a', H: '#58321a', b: '#2a2a2a', n: '#101010', y: '#f4d462', Y: '#c8a032' },
      { h: '#3a8ad8', H: '#205a9a', b: '#f0f0f0', n: '#b0b0bc', y: '#f05a5a', Y: '#a83030' },
    ],
    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2', 'run3', 'run2'] },
    portrait: PORTRAIT,

    passive(me) {
      // The air scooter's lift comes back on landing.
      if (me.ground) me.vars.scooted = false;
      // Only one fighter can hang on a ledge at a time, so Tanner hanging
      // there would block Tan's way back. If Tan is coming back nearby,
      // Tanner climbs up and makes room.
      if (me.isPartner && me.state === 'ledge' && me.ledgeT >= 10) {
        const l = me.leader;
        if (l && l.state !== 'dead' && !l.ground && Math.abs(l.x - me.x) < 70) climb(me, 'normal');
      }
    },

    moves,

    // Tanner: same moves, his own head, pink shorts and blond hair.
    duo: {
      short: 'Tanner',
      palette: TANNER_PAL,
      sprites: TANNER_SPRITES,
      w: 12, h: 22,
      alts: [
        {},
        { h: '#e8e8f0', H: '#a8a8b8', b: '#3070e0', n: '#1c4090' },
        { h: '#e8e8f0', H: '#a8a8b8', b: '#e05aa0', n: '#a03070' },
        { h: '#ff8ac0', H: '#c05088', b: '#5ad0d0', n: '#2a8a8a' },
        { h: '#f4d462', H: '#c8a032', b: '#f4f4f4', n: '#b8b8c0' },
        { h: '#f05a5a', H: '#a83030', b: '#2a2a2a', n: '#101010' },
      ],
    },
  });
})();
