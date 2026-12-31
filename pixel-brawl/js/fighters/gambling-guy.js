/* =====================================================================
   fighters/gambling-guy.js: THE GAMBLING GUY (raxdflipnote).

   He comes from raxdflipnote's "Let's go gambling!" Flipnote Studio
   animation meme: a scribbly blue stick figure with a big cloud-shaped
   head who pulls a slot machine, shouts "LET'S GO GAMBLING!" and almost
   always gets "aw dang it" instead of a win.

   He has never been in a real fighting game, so this whole moveset is
   made up (a DRAFT the owner will fix later). The numbers are kept in the
   same range as Mario's so he stays balanced:
   - jab and tilts: scribble slaps and lever pulls,
   - smashes: a lever swing, a coin flip and a button slam,
   - Neutral special, Let's Go Gambling!: three reels spin over his head.
     $$$ fires a coin blast, triangles make spikes, circles heal him,
     anything else is "aw dangit" and a sad little puff.
   - Side special, Button Slam; Up special, Scribble Line (he draws a line
     and rides it up); Down special, Slot Trap (a machine that pays out
     coins at whoever touches or hits it).
   - Final Smash, JACKPOT: 7 7 7 and coins rain over the whole stage.

   Flipnote Studio drew in blue (or red or black) ink on white paper, so
   unlike most fighters his outline letter `o` is blue and his body is
   white. Same structure as mario.js: PARTS glued together by pose().
   ===================================================================== */
(() => {
  // Palette: one letter per color (see sprites.js).
  const PAL = {
    o: '#1f45d6',   // the blue Flipnote "ink" outline
    w: '#ffffff', g: '#d6e0fa',   // white body, pale blue shade
    e: '#0e2490', k: '#0e2490',   // eyes, inside of the mouth
    r: '#e8303a', R: '#ff9aa0',   // red tongue, red button and lever ball
    y: '#f8c820', Y: '#fff2a8', c: '#a87810',   // gold coins
    b: '#2a5ae8',   // blue reel picture
  };

  /* ----- The parts. Every pose is a 36 x 28 picture with the body's
     top-left corner at (BX, BY). The body is 13 wide and 26 tall, so the
     feet land on the bottom row and the middle of the body is column 18,
     which is the anchor (the middle of the bottom row). The canvas is
     wide so his slot machine and lever fit in front of him. */
  const W = 36, H = 28, BX = 12, BY = 2;

  // The big bumpy cloud head with dot eyes and an open mouth (he's always
  // shouting about gambling). The tongue is red, like Flipnote's red ink.
  const HEAD = [
    '...oo..oo....',
    '..owwoowwoo..',
    '.owwwwwwwwwo.',
    'owwwwwwwwwwwo',
    'owwwwwwewwewo',
    '.owwwwwewwewo',
    'owwwwwwwwwwwo',
    'ogwwwwwkkkkwo',
    '.ogwwwwkrrkwo',
    'oggwwwwwkkwo.',
    '.oggwwwwwwoo.',
    '..oooowooo...',
  ];
  // Eyes squeezed into lines, for getting hit.
  const HEAD_HURT = HEAD.map((r, i) => (i === 4 ? r.replace(/e/g, 'w') : r.replace(/e/g, 'k')));
  // A huge open mouth: "LET'S GO GAMBLING!"
  const HEAD_SHOUT = HEAD.slice(0, 7).concat([
    'ogwwwwkkkkkwo',
    '.ogwwwkrrrkwo',
    'oggwwwkrrrko.',
    '.oggwwwkkkoo.',
    '..oooowooo...',
  ]);
  // A frown: "aw dangit".
  const HEAD_SAD = HEAD.slice(0, 7).concat([
    'ogwwwwwwwwwwo',
    '.ogwwwwkkkkwo',
    'oggwwwwkwwko.',
    '.oggwwwwwwoo.',
    '..oooowooo...',
  ]);
  // A stick-figure body: one thin white line with a blue outline.
  const TORSO = ['owo', 'owo', 'owo', 'owo', 'owo', 'owo', 'owo', 'owo'];
  // Legs are single lines of ink (it's a stick figure).
  const LEGS_STAND = [
    '...o.o...',
    '...o.o...',
    '..o...o..',
    '..o...o..',
    '.o.....o.',
    'oo.....oo',
  ];
  const LEGS_WALK1 = [
    '...o.o....',
    '..o...o...',
    '..o....o..',
    '.o.....o..',
    '.o......o.',
    'oo......oo',
  ];
  const LEGS_WALK2 = [
    '...o.o...',
    '...o.o...',
    '...oo....',
    '...oo....',
    '...o.o...',
    '..oo.oo..',
  ];
  const LEGS_JUMP = [
    '...o.o...',
    '..o...o..',
    '..o..o...',
    '.o...o...',
    '.oo..oo..',
  ];
  const LEGS_KICK = [
    '...o.ooooooooo',
    '...o.........o',
    '..o...........',
    '..o...........',
    '.o............',
    'oo............',
  ];
  // Both legs straight down (the down air stomp).
  const LEGS_STOMP = [
    '...o.o...',
    '...o.o...',
    '...o.o...',
    '...o.o...',
    '...o.o...',
    '..oo.oo..',
  ];
  const LEGS_CROUCH = [
    '...o.o...',
    '.oo...oo.',
    '..o...o..',
    '.oo...oo.',
  ];
  // Arms: thin lines from the shoulder (x 8 in front, x 4 behind, y 13).
  const ARM_DOWN = ['o..', '.o.', '.o.', '..o', '.oo'];
  const ARM_SWING_F = ['o...', '.o..', '..o.', '...oo'];
  const ARM_FWD = ['ooooooo', '.....oo'];
  const ARM_UP = [
    '......oo',
    '......o.',
    '......o.',
    '......o.',
    '......o.',
    '......o.',
    '......o.',
    '......o.',
    '.....o..',
    '....o...',
    '..oo....',
    'oo......',
  ];
  // Reaching forward and down, onto the slot machine's button.
  const ARM_SLAM = ['ooo....', '...ooo.', '.....oo'];

  // His slot machine: a big red button on top, three reels (gold $, blue
  // triangle, red circle) and the lever on the right side.
  const MACHINE = [
    '...oooo.....',
    '..orRRro..rr',
    'oooooooooorr',
    'owwwwwwwwoo.',
    'ooooooooooo.',
    'oyyobborroo.',
    'oyyobborroo.',
    'oooooooooo..',
    'owwwwwwwwo..',
    'owggggggwo..',
    'owwwwwwwwo..',
    'oggggggggo..',
    'oooooooooo..',
  ];
  // The machine's lever, pulled off and swung like a bat (forward smash).
  const LEVER_H = ['........rr', 'oooooooorR', '........rr'];

  // Builds one pose. o = { legs, head, front, back, extra }, like Mario's:
  // `front`/`back` are [part, x, y] relative to the body corner (null = no arm);
  // `extra` is more parts drawn last.
  function pose(o) {
    const parts = [];
    const add = (p) => { if (p) parts.push([p[0], BX + p[1], BY + p[2], p[3]]); };
    add(o.back === undefined ? [mirror(ARM_DOWN), 2, 13] : o.back);
    add([o.legs || LEGS_STAND, 2 + (o.legsX || 0), 20]);
    add([TORSO, 5, 12]);
    add([o.head || HEAD, o.headX || 0, o.headY || 0]);
    add(o.front === undefined ? [ARM_DOWN, 8, 13] : o.front);
    for (const p of o.extra || []) add(p);
    return compose(W, H, parts);
  }
  // Crouching: the head and body sink 6 pixels, the legs fold.
  function crouchPose(o) {
    o = o || {};
    const parts = [
      [mirror(ARM_DOWN).slice(0, 4), BX + 2, BY + 19],
      [LEGS_CROUCH, BX + 2, BY + 22],
      [TORSO.slice(0, 4), BX + 5, BY + 18],
      [o.head || HEAD, BX, BY + 6],
    ];
    const fr = o.front === undefined ? [ARM_DOWN.slice(0, 4), 8, 19] : o.front;
    if (fr) parts.push([fr[0], BX + fr[1], BY + fr[2]]);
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

  const BACK_UP = [mirror(ARM_UP), -2, 2, false];
  const SPRITES = {
    idle: pose({}),
    idle2: pose({ headY: 1 }),
    walk1: pose({ legs: LEGS_WALK1, front: [ARM_SWING_F, 8, 13], back: [mirror(ARM_SWING_F), 1, 13] }),
    walk2: pose({ legs: LEGS_WALK2 }),
    walk3: pose({ legs: LEGS_WALK1, front: [ARM_DOWN, 8, 13], back: [mirror(ARM_SWING_F), 1, 13] }),
    run1: pose({ legs: LEGS_WALK1, headX: 1, front: [ARM_SWING_F, 8, 13], back: [mirror(ARM_SWING_F), 1, 13] }),
    run2: pose({ legs: LEGS_WALK2, headX: 1 }),
    jump: pose({ legs: LEGS_JUMP, front: [ARM_UP, 8, 2] }),
    fall: pose({ legs: LEGS_WALK2, front: [ARM_SWING_F, 8, 11], back: [mirror(ARM_SWING_F), 1, 11] }),
    crouch: crouchPose(),
    hurt: pose({ head: HEAD_HURT, headX: -1, legs: LEGS_WALK2, front: [ARM_UP, 8, 2], back: BACK_UP }),
    tumble: pose({ head: HEAD_HURT, legs: LEGS_JUMP, front: [ARM_SWING_F, 8, 11], back: BACK_UP }),
    ledge: pose({ legs: LEGS_WALK2, front: [ARM_UP, 8, -2], back: [mirror(ARM_UP), -2, -2] }),
    grab: pose({ front: [ARM_FWD, 8, 13], back: [ARM_FWD, 8, 15] }),
    taunt: pose({ head: HEAD_SHOUT, front: [ARM_UP, 8, 2], back: BACK_UP }),
    // Attacks.
    slap: pose({ legs: LEGS_WALK1, front: [ARM_FWD, 8, 13] }),
    slap2: pose({ legs: LEGS_WALK1, headX: 1, front: [ARM_FWD, 8, 14], back: [mirror(ARM_SWING_F), 1, 13] }),
    windup: pose({ legs: LEGS_WALK1, front: null, back: [mirror(ARM_FWD), -2, 13] }),
    kick: pose({ legs: LEGS_KICK, front: [ARM_SWING_F, 8, 12], back: [mirror(ARM_SWING_F), 1, 12] }),
    spin1: pose({ legs: LEGS_WALK2, front: [ARM_FWD, 8, 13], back: [mirror(ARM_FWD), -2, 13] }),
    reachUp: pose({ legs: LEGS_STAND, front: [ARM_UP, 8, 2], back: BACK_UP }),
    lowSlap: crouchPose({ front: [ARM_FWD, 8, 20] }),
    stomp: pose({ legs: LEGS_STOMP, front: [ARM_UP, 8, 2], back: BACK_UP }),
    // The lever swing (forward smash): pulled back behind him, then swung forward.
    leverBack: pose({ legs: LEGS_WALK1, front: null, back: [mirror(ARM_FWD), -2, 13], extra: [[mirror(LEVER_H), -12, 12]] }),
    leverHit: pose({ legs: LEGS_WALK1, headX: 1, front: [ARM_FWD, 8, 13], extra: [[LEVER_H, 14, 12]] }),
    // Let's Go Gambling!: arms up and shouting, then the result.
    gamble: pose({ head: HEAD_SHOUT, front: [ARM_UP, 8, 2], back: BACK_UP }),
    win: pose({ head: HEAD_SHOUT, legs: LEGS_WALK1, front: [ARM_UP, 8, 2], back: BACK_UP }),
    dangit: pose({ head: HEAD_SAD, headY: 1, front: [ARM_DOWN, 8, 14], back: [mirror(ARM_DOWN), 2, 14] }),
    // The slot machine on the floor in front of him: arm raised, then the slam.
    slamUp: pose({ head: HEAD_SHOUT, front: null, extra: [[MACHINE, 11, 13], [ARM_UP, 8, 2]] }),
    slam: pose({ legs: LEGS_WALK1, front: null, extra: [[MACHINE, 11, 13], [ARM_SLAM, 8, 11]] }),
    place: crouchPose({ front: [ARM_FWD, 8, 19], extra: [[MACHINE, 11, 13]] }),
    // Effects.
    machine: MACHINE,
    coin1: ['.cc.', 'cyYc', 'cyyc', 'cyyc', '.cc.'],
    coin2: ['.c.', 'cYc', 'cyc', 'cyc', '.c.'],
  };
  SPRITES.run3 = SPRITES.walk3;
  SPRITES.land = SPRITES.crouch;
  SPRITES.shield = SPRITES.crouch;
  SPRITES.dodge = SPRITES.crouch;
  SPRITES.helpless = SPRITES.fall;
  SPRITES.held = SPRITES.hurt;
  SPRITES.dizzy = pose({ head: HEAD_HURT, legs: LEGS_WALK2 });
  SPRITES.down = lying(SPRITES.hurt);
  SPRITES.spin2 = mirror(SPRITES.spin1);
  SPRITES.bkick = mirror(SPRITES.kick);

  /* ----- The reels (Let's Go Gambling!, the Slot Trap, the Final Smash) ----- */

  // The four reel pictures, 5 x 5 pixels each: triangle, circle, dollar, cross.
  // (The art has to be pixels, so they're drawn here instead of typed as text.)
  const SYMBOLS = [
    ['..b..', '.b.b.', '.b.b.', 'b...b', 'bbbbb'],
    ['.rrr.', 'r...r', 'r...r', 'r...r', '.rrr.'],
    ['.nnnn', 'n.n..', '.nnn.', '..n.n', 'nnnn.'],
    ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
  ];
  const SEVEN = ['rrrrr', '...r.', '..r..', '.r...', '.r...'];
  const SYM_PAL = { b: '#2a5ae8', r: '#e02a2a', n: '#18a048', x: '#202028' };
  const TRI = 0, CIRCLE = 1, DOLLAR = 2, CROSS = 3;

  // Spins the three reels. Three of a kind comes up about 1 time in 4
  // (much more than a real machine, so the move isn't useless):
  // $$$ 9%, triangles 9%, circles 7%. Otherwise it's any mix that isn't a
  // win (three crosses counts as a loss: crosses are the "nothing" picture).
  function rollReels() {
    const r = Math.random();
    if (r < 0.09) return [DOLLAR, DOLLAR, DOLLAR];
    if (r < 0.18) return [TRI, TRI, TRI];
    if (r < 0.25) return [CIRCLE, CIRCLE, CIRCLE];
    let a;
    do a = [randInt(0, 3), randInt(0, 3), randInt(0, 3)];
    while (a[0] === a[1] && a[1] === a[2] && a[0] !== CROSS);
    return a;
  }

  // Draws a row of reels centred at (x, y = their bottom). `shown` is what
  // each reel shows; `ink` is the outline color (it follows his colour swap).
  function drawReelRow(ctx, x, y, shown, ink, flash) {
    const n = shown.length, bw = 9, total = n * bw + (n - 1);
    const left = Math.round(x - total / 2), top = Math.round(y - bw);
    rect(ctx, left - 2, top - 2, total + 4, bw + 4, ink);
    rect(ctx, left - 1, top - 1, total + 2, bw + 2, flash ? '#fff2a8' : '#ffffff');
    for (let k = 0; k < n; k++) {
      const bx = left + k * (bw + 1);
      if (k) rect(ctx, bx - 1, top, 1, bw, ink);
      drawSprite(ctx, shown[k], SYM_PAL, bx + 4.5, top + 7, false);
    }
  }

  // The three reels over his head during Let's Go Gambling! They spin
  // (change picture every 3 frames) and stop one by one at frames 24, 34, 44.
  const REEL_STOP = [24, 34, 44];
  function drawGambleReels(ctx, me, f, done) {
    const res = me.vars.reels || [CROSS, CROSS, CROSS];
    const shown = res.map((s, k) => SYMBOLS[done || f >= REEL_STOP[k] ? s : (Math.floor(f / 3) + k * 2) % 4]);
    const win = res[0] === res[1] && res[1] === res[2] && res[0] !== CROSS;
    // Drawn above the speech bubble so the two don't overlap.
    drawReelRow(ctx, me.x, me.y - me.h - 25, shown, me.pal.o, done && win && Math.floor(f / 4) % 2);
  }

  // A Flipnote-style scribble: a ball of random ink lines. The seed changes
  // every few frames so it "boils" like hand-drawn animation.
  function scribble(ctx, x, y, r, seed, color) {
    let s = (seed * 7919 + 13) % 233280;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - 0.5; };
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + rnd() * 2 * r, y + rnd() * 2 * r);
    for (let k = 0; k < 9; k++) ctx.lineTo(x + rnd() * 2 * r, y + rnd() * 2 * r);
    ctx.stroke();
    ctx.restore();
  }

  // A coin projectile (used by the coin blast, Button Slam and the Slot Trap).
  const coin = (extra) => Object.assign({ r: 4, life: 50, ang: 361, frames: ['coin1', 'coin1', 'coin2'], fx: 'coin',
    reflectable: true }, extra);

  /* ----- Slot Trap (down special) -----
     The machine is a projectile that doesn't move and lasts 5 seconds.
     An opponent who walks into it gets a small pop, and an opponent who
     HITS it with an attack (the engine can't hit projectiles, so the trap
     checks their hitboxes itself every frame) also sets it off. Either way
     it "pays out": a burst of coins fired straight at that opponent. */
  function payOut(p, target) {
    if (p.paid) return;
    p.paid = true;
    p.dead = true;
    sfx.play('coin');
    spawnFx('ring', p.x, p.y - 8, { color: '#f8c820' });
    const dir = Math.sign(target.x - p.x) || p.face;
    for (let k = 0; k < 4; k++) {
      const c = spawnProjectile(p.owner, coin({ dmg: 3, bkb: 25, kbg: 55, life: 40, ghost: true }));
      // spawnProjectile places it at the owner, so move it to the machine.
      c.x = p.x + dir * 4;
      c.y = p.y - 10;
      c.vx = dir * (3 + k * 0.4);
      c.vy = Math.max(-2, Math.min(2, (target.y - target.h / 2 - c.y) / 25)) - 0.6 + k * 0.4;
      c.face = dir;
    }
  }
  function placeTrap(me) {
    // Only one machine at a time: setting a new one removes the old one.
    if (me.vars.trap && !me.vars.trap.dead) { me.vars.trap.dead = true; spawnFx('smoke', me.vars.trap.x, me.vars.trap.y - 6, {}); }
    me.vars.trap = spawnProjectile(me, {
      x: 18, y: -2, vy: 0.5, grav: 0.25, slide: true, life: 300, r: 9,
      dmg: 2, ang: 90, bkb: 35, kbg: 20, reflectable: false, maxHits: 1,
      tick(p) {
        if (p.paid) return;
        // Did an opponent's attack touch it?
        for (const o of opponents(p.owner)) {
          if (o.state !== 'move' || !o.move.hits) continue;
          for (const h of o.move.hits) {
            if (!inWin(o.mf, h.f)) continue;
            if (Math.hypot(o.x + h.x * o.face - p.x, o.y + h.y - (p.y - 6)) < h.r + p.r) { payOut(p, o); return; }
          }
        }
      },
      hitHook(p, t) { payOut(p, t); },
      draw(ctx, p) {
        // Blinks in its last second, so you can see it's about to vanish.
        if (p.life < 60 && Math.floor(p.life / 4) % 2) return;
        drawSprite(ctx, MACHINE, p.owner.pal, p.x + p.face * 1, p.y, p.face < 0);
        // Its reels keep spinning while it waits.
        const k = Math.floor(p.t / 6);
        rect(ctx, p.x - 1, p.y - 8, 2, 2,['#f8c820', '#2a5ae8', '#e8303a'][k % 3]);
      },
    });
    sfx.play('land');
  }

  /* ----- JACKPOT (Final Smash) ----- */
  // A falling coin that is only a picture (the damage is dealt separately,
  // to everyone on the stage at once, so nobody can dodge between coins).
  function rainCoin(x, y) {
    spawnFx('jackpotCoin', x, y, { vy: rand(2.5, 4), life: 70, seed: randInt(0, 9),
      drawFn(ctx, e) {
        const w = Math.abs(Math.cos((e.t + e.seed) / 4)) * 5 + 1;
        rect(ctx, e.x - w / 2 - 1, e.y - 5, w + 2, 10, '#a87810');
        rect(ctx, e.x - w / 2, e.y - 4, w, 8, '#f8c820');
        rect(ctx, e.x - w / 4, e.y - 3, Math.max(1, w / 2), 4, '#fff2a8');
      } });
  }

  addFighter({
    id: 'gambler', name: 'Gambling Guy', short: 'Gambler', series: 'raxdflipnote',
    stage: 'casino', order: 10,
    stats: { weight: 92, w: 12, h: 25, walk: 1.5, run: 2.3, air: 1.55, gravity: 0.125, fall: 2.1, fastFall: 3.4,
      jump: 3.4, shortHop: 2.3, djump: 3.3 },
    palette: PAL,
    // Colour swaps: Flipnote's three inks (blue, red, black), then green,
    // purple on cream paper and a gold "high roller".
    alts: [
      {},
      { o: '#d82828', e: '#901010', k: '#901010', g: '#fadada', r: '#2a5ae8' },
      { o: '#202020', e: '#000000', k: '#000000', g: '#dcdcdc' },
      { o: '#20963c', e: '#0c5a20', k: '#0c5a20', g: '#d4f4dc' },
      { o: '#7030c0', e: '#401880', k: '#401880', w: '#fff6dc', g: '#efe0b8' },
      { o: '#b07a10', e: '#6a4808', k: '#6a4808', w: '#fffbe8', g: '#f8e6a8' },
    ],
    sprites: SPRITES,
    anims: { idle: ['idle', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk2'], run: ['run1', 'run2', 'run3', 'run2'] },
    portrait: compose(15, 12, [[HEAD, 1, 0]]),

    passive(me) {
      // The Button Slam hop in the air works once until he lands.
      if (me.ground) me.vars.slamHop = false;
    },

    moves: {
      // ----- Ground attacks: scribble slaps -----
      jab: { len: 16, pose: [[0, 'slap'], [8, 'idle']], next: 'jab2', nextWin: [3, 15], sfx: [[1, 'swing']],
        hits: [{ f: [3, 4], x: 11, y: -14, r: 6, dmg: 2.5, ang: 361, bkb: 8, kbg: 25 }] },
      jab2: { len: 18, pose: [[0, 'slap2'], [8, 'idle']], next: 'jab3', nextWin: [3, 16], sfx: [[1, 'swing']],
        hits: [{ f: [3, 4], x: 12, y: -13, r: 6, dmg: 2, ang: 361, bkb: 8, kbg: 25 }] },
      // Jab 3: a big ball of angry scribbles.
      jab3: { len: 30, pose: [[0, 'spin1'], [18, 'idle']], sfx: [[4, 'swingBig']],
        hits: [{ f: [5, 8], x: 14, y: -14, r: 9, dmg: 4, ang: 361, bkb: 55, kbg: 110 }],
        draw(ctx, me, f) { if (f >= 4 && f <= 12) scribble(ctx, me.x + me.face * 14, me.y - 14, 8, Math.floor(f / 2), me.pal.o); } },
      ftilt: { len: 28, pose: [[0, 'windup'], [5, 'slap'], [18, 'idle']], sfx: [[5, 'swing']],
        hits: [{ f: [6, 8], x: 15, y: -14, r: 8, dmg: 8, ang: 361, bkb: 10, kbg: 100 }] },
      // Up tilt: reaches up and yanks an invisible slot-machine lever down
      // in an arc over his head (the lever is drawn by the draw hook).
      utilt: { len: 30, pose: [[0, 'reachUp'], [12, 'slap'], [20, 'idle']], sfx: [[5, 'swing']],
        hits: [{ f: [5, 11], x: 6, y: -30, r: 8, dmg: 6.5, ang: 95, bkb: 28, kbg: 125, id: 0 },
               { f: [5, 11], x: -4, y: -29, r: 7, dmg: 6.5, ang: 95, bkb: 28, kbg: 125, id: 0 }],
        draw(ctx, me, f) {
          if (f < 3 || f > 14) return;
          const a = -Math.PI / 2 + (f - 3) / 11 * 1.6;   // swings from straight up to forward
          const hx = me.x + me.face * 4, hy = me.y - 20;
          const ex = hx + me.face * Math.cos(a) * 14, ey = hy + Math.sin(a) * 14;
          ctx.strokeStyle = me.pal.o; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
          circle(ctx, ex, ey, 3, '#e8303a');
        } },
      dtilt: { len: 22, pose: [[0, 'crouch'], [4, 'lowSlap'], [14, 'crouch']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 7], x: 16, y: -4, r: 7, dmg: 6, ang: 75, bkb: 40, kbg: 50 }] },
      // Dash attack: trips forward slapping wildly.
      dash: { len: 36, pose: [[0, 'slap'], [8, 'slap2'], [26, 'crouch']], slide: true, vel: [[0, { vx: 3 }]], sfx: [[5, 'swing']],
        hits: [{ f: [6, 9], x: 13, y: -12, r: 8, dmg: 9, ang: 60, bkb: 60, kbg: 60, id: 0 },
               { f: [10, 20], x: 12, y: -12, r: 7, dmg: 5, ang: 60, bkb: 40, kbg: 40, id: 0 }] },

      // ----- Smash attacks (hold Attack to charge) -----
      // Forward smash: rips the lever off his machine and swings it. The red ball at the tip is strongest.
      fsmash: { len: 52, smash: true, chargeAt: 10, pose: [[0, 'leverBack'], [16, 'leverHit'], [36, 'idle']], sfx: [[16, 'swingBig']],
        hits: [{ f: [17, 19], x: 24, y: -14, r: 6, dmg: 17, ang: 361, bkb: 30, kbg: 100, id: 0 },
               { f: [17, 19], x: 13, y: -14, r: 7, dmg: 14, ang: 361, bkb: 30, kbg: 100, id: 0 }] },
      // Up smash: flips a giant coin straight up. Heads or tails, it hurts.
      usmash: { len: 46, smash: true, chargeAt: 7, pose: [[0, 'crouch'], [9, 'reachUp'], [28, 'idle']], sfx: [[10, 'coin']],
        hits: [{ f: [10, 14], x: 3, y: -34, r: 10, dmg: 15, ang: 88, bkb: 32, kbg: 98, fx: 'coin' }],
        draw(ctx, me, f) {
          if (f < 9 || f > 24) return;
          const y = me.y - 30 - Math.min(10, (f - 9) * 1.5), w = Math.abs(Math.cos(f / 2)) * 10 + 2;
          rect(ctx, me.x + me.face * 3 - w / 2 - 1, y - 7, w + 2, 14, '#a87810');
          rect(ctx, me.x + me.face * 3 - w / 2, y - 6, w, 12, '#f8c820');
          rect(ctx, me.x + me.face * 3 - w / 4, y - 4, Math.max(1, w / 2), 6, '#fff2a8');
        } },
      // Down smash: sets the machine down and slams its big button. Coins
      // shoot out along the floor on BOTH sides.
      dsmash: { len: 50, smash: true, chargeAt: 8, pose: [[0, 'slamUp'], [14, 'slam'], [34, 'idle']], sfx: [[15, 'explode'], [16, 'coin']],
        hits: [{ f: [15, 17], x: 20, y: -4, r: 9, dmg: 14, ang: 30, bkb: 25, kbg: 98, fx: 'coin', id: 0 },
               { f: [15, 17], x: -16, y: -4, r: 9, dmg: 13, ang: 30, bkb: 25, kbg: 98, fx: 'coin', reverse: true, id: 1 }],
        draw(ctx, me, f) {
          if (f < 15 || f > 24) return;
          const k = (f - 15) / 9;
          for (const s of [1, -1]) for (let j = 0; j < 3; j++) {
            const x = me.x + s * (10 + k * 18 + j * 4), y = me.y - 3 - Math.sin(k * Math.PI + j) * 5;
            rect(ctx, x - 2, y - 2, 4, 4, '#f8c820');
          }
        } },

      // ----- Aerials -----
      // Neutral air: spins into a scribble tornado.
      nair: { len: 40, air: true, land: 7, autocancel: [[0, 2], [32, 40]],
        pose: [[0, 'spin1'], [5, 'spin2'], [10, 'spin1'], [15, 'spin2'], [20, 'spin1'], [26, 'fall']], sfx: [[4, 'swing'], [12, 'swing']],
        hits: [{ f: [4, 5], x: 0, y: -14, r: 12, dmg: 9, ang: 361, bkb: 10, kbg: 100, id: 0 },
               { f: [6, 22], x: 0, y: -14, r: 11, dmg: 5, ang: 361, bkb: 10, kbg: 100, id: 0 }],
        draw(ctx, me, f) { if (f >= 4 && f <= 22) scribble(ctx, me.x, me.y - 14, 12, Math.floor(f / 2), me.pal.o); } },
      fair: { len: 36, air: true, land: 9, pose: [[0, 'fall'], [6, 'kick'], [20, 'fall']], sfx: [[6, 'swing']],
        hits: [{ f: [7, 9], x: 14, y: -9, r: 7, dmg: 11, ang: 361, bkb: 15, kbg: 100, id: 0 },
               { f: [10, 16], x: 12, y: -9, r: 6, dmg: 7, ang: 361, bkb: 10, kbg: 100, id: 0 }] },
      bair: { len: 34, air: true, land: 8, pose: [[0, 'fall'], [5, 'bkick'], [20, 'fall']], sfx: [[6, 'swing']],
        hits: [{ f: [6, 8], x: -14, y: -9, r: 7, dmg: 12, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 },
               { f: [9, 14], x: -12, y: -9, r: 6, dmg: 8, ang: 361, bkb: 10, kbg: 100, reverse: true, id: 0 }] },
      // Up air: a scribble spin over his head.
      uair: { len: 30, air: true, land: 6, pose: [[0, 'jump'], [4, 'reachUp'], [16, 'fall']], sfx: [[4, 'swing']],
        hits: [{ f: [5, 9], x: 0, y: -30, r: 10, dmg: 8, ang: 80, bkb: 20, kbg: 115 }],
        draw(ctx, me, f) { if (f >= 4 && f <= 11) scribble(ctx, me.x, me.y - 30, 9, Math.floor(f / 2), me.pal.o); } },
      // Down air: a two-footed stomp. The early, clean hit sends DOWN (a meteor smash).
      dair: { len: 42, air: true, land: 16, pose: [[0, 'jump'], [10, 'stomp'], [30, 'fall']], sfx: [[11, 'swingBig']],
        hits: [{ f: [12, 14], x: 0, y: 0, r: 8, dmg: 13, ang: 270, bkb: 20, kbg: 90, id: 0 },
               { f: [15, 22], x: 0, y: -2, r: 7, dmg: 8, ang: 361, bkb: 15, kbg: 90, id: 0 }] },

      // ----- Grab and throws -----
      grab: { len: 30, pose: [[0, 'idle'], [4, 'grab'], [20, 'idle']], grab: { f: [6, 7], x: 14, y: -13, r: 7 } },
      pummel: { len: 14, pose: [[0, 'slap'], [8, 'grab']], pummel: { f: 3, dmg: 1.3 } },
      fthrow: { len: 30, pose: [[0, 'grab'], [10, 'slap']], throw: { f: 12, dmg: 8, ang: 45, bkb: 60, kbg: 65 }, sfx: [[10, 'swing']] },
      bthrow: { len: 36, pose: [[0, 'spin1'], [8, 'spin2'], [16, 'spin1']], throw: { f: 18, dmg: 10, ang: 45, bkb: 60, kbg: 70, back: true },
        sfx: [[8, 'whoosh']] },
      // Up throw: flips them like a coin.
      uthrow: { len: 30, pose: [[0, 'grab'], [10, 'reachUp']], throw: { f: 12, dmg: 7, ang: 90, bkb: 70, kbg: 70 },
        sfx: [[12, 'coin']] },
      dthrow: { len: 32, pose: [[0, 'grab'], [12, 'crouch']], throw: { f: 16, dmg: 6, ang: 70, bkb: 70, kbg: 45 } },
      getup: { len: 26, pose: [[0, 'crouch'], [8, 'lowSlap'], [18, 'idle']], intang: [0, 10],
        hits: [{ f: [9, 12], x: 14, y: -6, r: 9, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },

      // ----- Specials -----
      // Neutral: Let's Go Gambling! He shouts, the reels spin and stop one by
      // one, then the result switches to one of the four moves below.
      nspec: { len: 50, drift: 0.8, pose: [[0, 'gamble']],
        start(me) {
          me.vars.reels = rollReels();
          say(me, "LET'S GO GAMBLING!", 46);
          sfx.play('coin');
        },
        tick(me, f) {
          if (f < 44 && f % 3 === 0) sfx.tone(1100 + (f % 9) * 60, 0.03, { type: 'square', vol: 0.05 });   // reels clicking
          if (REEL_STOP.includes(f)) sfx.play('pop');
          if (f === 49) {
            const r = me.vars.reels;
            const three = r[0] === r[1] && r[1] === r[2];
            if (three && r[0] === DOLLAR) doMove(me, 'nspecCoins');
            else if (three && r[0] === TRI) doMove(me, 'nspecSpikes');
            else if (three && r[0] === CIRCLE) doMove(me, 'nspecHeal');
            else doMove(me, 'nspecLose');
          }
        },
        draw(ctx, me, f) { drawGambleReels(ctx, me, f, false); },
        ai: { use: 'projectile', range: 150 } },
      // $$$: a blast of five strong coins, spread out in front.
      nspecCoins: { len: 30, drift: 0.8, pose: [[0, 'win'], [24, 'idle']], sfx: [[3, 'coin'], [5, 'coin']],
        start(me) { say(me, "I CAN'T STOP WINNING!", 50); },
        proj: [-0.9, -0.45, 0, 0.45, 0.9].map(vy => [4, coin({ x: 10, y: -16, vx: 3.6 - Math.abs(vy) * 0.6, vy: vy - 0.3, grav: 0.04,
          dmg: 5, bkb: 30, kbg: 60 })]),
        draw(ctx, me, f) { drawGambleReels(ctx, me, f, true); },
        ai: { use: 'never' } },
      // Triangles: spikes burst out all around him.
      nspecSpikes: { len: 34, drift: 0.8, pose: [[0, 'win'], [26, 'idle']], sfx: [[3, 'explode']],
        start(me) { say(me, 'SPIKES!', 40); },
        hits: [{ f: [4, 8], x: 9, y: -13, r: 16, dmg: 16, ang: 361, bkb: 40, kbg: 95, id: 0 },
               { f: [4, 8], x: -9, y: -13, r: 16, dmg: 16, ang: 361, bkb: 40, kbg: 95, reverse: true, id: 0 }],
        draw(ctx, me, f) {
          drawGambleReels(ctx, me, f, true);
          if (f < 3 || f > 12) return;
          // A ring of triangle spikes pointing outward.
          const len = 10 + Math.min(6, f * 2), cx = me.x, cy = me.y - 13;
          ctx.fillStyle = me.pal.o;
          for (let j = 0; j < 10; j++) {
            const a = j / 10 * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * (len + 8), cy + Math.sin(a) * (len + 8));
            ctx.lineTo(cx + Math.cos(a + 0.25) * len, cy + Math.sin(a + 0.25) * len);
            ctx.lineTo(cx + Math.cos(a - 0.25) * len, cy + Math.sin(a - 0.25) * len);
            ctx.fill();
          }
        },
        ai: { use: 'never' } },
      // Circles: heals 10%.
      nspecHeal: { len: 30, drift: 0.8, pose: [[0, 'win'], [24, 'idle']],
        start(me) { heal(me, 10); say(me, 'NICE!', 40); },
        draw(ctx, me, f) { drawGambleReels(ctx, me, f, true); },
        ai: { use: 'never' } },
      // Anything else: "aw dangit" and a sad little puff of smoke.
      nspecLose: { len: 32, drift: 0.8, pose: [[0, 'dangit'], [26, 'idle']],
        start(me) { say(me, 'aw dangit', 50); },
        proj: [[3, { x: 12, y: -12, vx: 1.2, life: 16, r: 6, dmg: 2, ang: 361, bkb: 10, kbg: 20, reflectable: false, ghost: true,
          draw(ctx, p) { const s = 3 + p.t / 4; circle(ctx, p.x, p.y, s, '#c8c8d0'); circle(ctx, p.x + 2, p.y - 2, s * 0.6, '#e8e8ee'); } }]],
        draw(ctx, me, f) { if (f < 20) drawGambleReels(ctx, me, f, true); },
        ai: { use: 'never' } },

      // Side: Button Slam. Shoves his machine forward and slams the big button:
      // a hit at the machine plus a short spray of coins. In the air it gives a small hop, once.
      sspec: { len: 40, drift: 0.6, pose: [[0, 'slamUp'], [12, 'slam'], [30, 'idle']], vel: [[6, { vx: 1.6 }]], sfx: [[13, 'explode'], [14, 'coin']],
        hits: [{ f: [13, 16], x: 17, y: -8, r: 9, dmg: 12, ang: 45, bkb: 50, kbg: 75, fx: 'coin' }],
        proj: [[14, coin({ x: 18, y: -14, vx: 2.6, vy: -1.6, grav: 0.15, life: 30, dmg: 2, bkb: 10, kbg: 30 })],
               [14, coin({ x: 18, y: -14, vx: 3.2, vy: -0.8, grav: 0.15, life: 30, dmg: 2, bkb: 10, kbg: 30 })]],
        start(me) { if (!me.ground && !me.vars.slamHop) { me.vars.slamHop = true; me.vy = -1.4; } } },
      // Up: Scribble Line. He draws a line of ink straight up and rides it
      // (you can steer left and right), then falls helpless.
      uspec: { len: 44, helpless: true, edgeStop: false, drift: 1, noGravity: [5, 32], pose: [[0, 'crouch'], [5, 'jump']],
        vel: [[5, { vx: 0.8, vy: -3.5 }]], sfx: [[5, 'whoosh']],
        hits: [8, 14, 20, 26].map((n, k) => ({ f: [n, n + 1], x: 2, y: -18, r: 9, dmg: 2, ang: 90, wkb: 45, kbg: 100, id: k }))
          .concat([{ f: [32, 33], x: 2, y: -26, r: 10, dmg: 4, ang: 70, bkb: 55, kbg: 110, id: 9 }]),
        start(me) { me.vars.line = [[me.x, me.y]]; },
        tick(me, f) {
          if (f >= 5 && f <= 32) me.vy = -3.5;   // keep riding the line up
          if (f >= 5 && f <= 32 && f % 2 === 0) me.vars.line.push([me.x + rand(-1.5, 1.5), me.y]);
          if (f === 33) me.vy = -1;
        },
        end(me) {
          // The line stays on screen for a moment, fading, like Flipnote's onion skin.
          const pts = (me.vars.line || []).slice(), ink = me.pal.o;
          if (pts.length > 1) spawnFx('scribbleLine', 0, 0, { life: 30, drawFn(ctx, e, k) {
            ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.globalAlpha = 1 - k;
            ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
            for (const [x, y] of pts) ctx.lineTo(x, y);
            ctx.stroke();
          } });
        },
        draw(ctx, me, f) {
          const pts = me.vars.line;
          if (!pts || pts.length < 1 || f < 5) return;
          ctx.strokeStyle = me.pal.o; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
          for (const [x, y] of pts) ctx.lineTo(x, y);
          ctx.lineTo(me.x, me.y);
          ctx.stroke();
          // The "pen tip" at his feet.
          circle(ctx, me.x, me.y, 2, me.pal.o);
        },
        ai: { use: 'recover' } },
      // Down: Slot Trap. Sets the machine down; it pays out coins at the
      // first opponent who touches or hits it (see placeTrap above).
      dspec: { len: 34, drift: 0.6, pose: [[0, 'crouch'], [8, 'place'], [26, 'idle']],
        tick(me, f) { if (f === 10) placeTrap(me); },
        ai: { use: 'projectile', range: 90 } },

      taunt: { len: 60, pose: [[0, 'taunt'], [44, 'idle']], ai: { use: 'never' },
        start(me) { say(me, 'ONE MORE SPIN!', 50); sfx.play('coin'); } },

      // Final Smash: JACKPOT! A giant slot machine lands on 7 7 7 above him,
      // then coins rain over the whole stage. Everyone on screen is pelted,
      // and the last big wave launches them.
      final: { len: 130, intang: [0, 130], noGravity: [0, 130], pose: [[0, 'gamble'], [40, 'win']], sfx: [[0, 'final']],
        start(me) { me.vx = 0; me.vy = 0; say(me, 'JACKPOT!', 100); },
        tick(me, f) {
          me.vx = 0; me.vy = 0;
          if (f === 14 || f === 24 || f === 34) sfx.play('pop');
          if (f === 40) { sfx.play('explode'); shake(6); spawnFx('ring', me.x, me.y - 50, { size: 4, color: '#f8c820' }); }
          const c = G.stage.cam;
          if (f >= 40 && f < 122) {
            if (f % 2 === 0) rainCoin(rand(c.l + 30, c.r - 30), c.t + rand(0, 40));
            if (f % 8 === 0) sfx.play('coin');
          }
          const onScreen = (t) => t.x > c.l && t.x < c.r && t.y > c.t && t.y < c.b + 40;
          if (f >= 46 && f <= 116 && f % 10 === 6) {
            for (const t of opponents(me)) if (onScreen(t)) hitFighter(t, { dmg: 2.5, ang: 80, wkb: 25, kbg: 100, fx: 'coin' }, me.x, me);
          }
          if (f === 122) {
            shake(8);
            for (const t of opponents(me)) if (onScreen(t)) hitFighter(t, { dmg: 14, ang: 70, bkb: 85, kbg: 100, fx: 'coin' }, me.x, me);
          }
        },
        draw(ctx, me, f) {
          // The giant machine: a big ink box over his head with three 7s.
          const x = me.x, y = me.y - 44, ink = me.pal.o;
          const stopped = [14, 24, 34];
          const shown = stopped.map((s, k) => (f >= s ? SEVEN : SYMBOLS[(Math.floor(f / 2) + k) % 4]));
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(2, 2);
          rect(ctx, -18, -16, 36, 22, ink);
          rect(ctx, -17, -15, 34, 20, '#ffffff');
          if (f >= 34 && Math.floor(f / 4) % 2) pxText(ctx, 'JACKPOT', 0, -14, 4, { align: 'center', color: '#e8303a' });
          drawReelRow(ctx, 0, 4, shown, ink, f >= 34 && Math.floor(f / 4) % 2);
          ctx.restore();
        },
        ai: { use: 'attack' } },
    },
  });
})();
