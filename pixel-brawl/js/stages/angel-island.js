/* =====================================================================
   stages/angel-island.js: ANGEL ISLAND, MASTER EMERALD SHRINE
   (Knuckles' home stage, from Sonic the Hedgehog 3 & Knuckles).

   Angel Island floats in the sky above the clouds, held up by the
   Master Emerald, which Knuckles guards. The stage is the top of the
   island: a grassy stone floor with a stepped shrine in the middle (two
   stone slabs you can jump through), the big green Master Emerald on
   its altar, and two broken ruin pillars at the sides. Jungle and sky
   behind, a sea of clouds far below.

   Hazard: now and then the island QUAKES. First it rumbles for a second
   and a half (pebbles fall and the camera trembles) as a warning; then
   the ground jolts, popping everyone standing on it up a little for 3%.
   Jump (or hang on a ledge) when you hear the rumble to avoid it.
   ===================================================================== */
(() => {
  const QUAKE_WAIT = [1500, 2400];   // frames between quakes (25 to 40 s)
  const QUAKE_WARN = 90;             // frames of rumbling before the jolt

  // Ancient stone floor tiles (drawn over and over by tileSprite).
  const STONE = [
    'oooooooooooo',
    'bBBBBBobBBBB',
    'bBBBBBobBBBB',
    'bbbbbbobbbbb',
    'oooooooooooo',
    'BBBobBBBBBBo',
    'BBBobBBBBBBo',
    'bbbobbbbbbbo',
  ];
  const STONE_PAL = { o: '#5a4a3a', b: '#a8987a', B: '#c4b494' };
  // The Master Emerald: a big cut gem, facing us.
  const EMERALD = [
    '......oooooooooo......',
    '.....oGGgGGGGgGGo.....',
    '....oGGWgGGGGgGGGo....',
    '...oGGWWgGGGGgGGGGo...',
    '..oooooooooooooooooo..',
    '.ogggGGGgggGGGgggGGgo.',
    'oggggGGGgggGGGggggGGgo',
    'oggWgGGGgggGGGggggGGgo',
    'ogWWgGGGgggGGGggggGGgo',
    'oggggGGGgggGGGggggGGgo',
    '.ogggGGGgggGGGggggGgo.',
    '..ogggGGgggGGGgggGgo..',
    '...ogggGgggGGggggGo...',
    '....oggggggGGgggGo....',
    '.....oggggggggggo.....',
    '......oggggggggo......',
    '.......oggggggo.......',
    '........oooooo........',
  ];
  const EMERALD_PAL = { o: '#0c3a1c', g: '#1fa848', G: '#5ce87c', W: '#e8fff0' };

  // A stone slab on two thin pillars (the shrine steps and the ruins).
  function slab(ctx, p, pillarH) {
    for (const px of [p.x + 4, p.x + p.w - 10]) {
      rect(ctx, px, p.y + 6, 6, pillarH, '#8a7a60');
      rect(ctx, px + 1, p.y + 6, 2, pillarH, '#a8987a');
      rect(ctx, px, p.y + 6, 1, pillarH, '#5a4a3a');
    }
    rect(ctx, p.x, p.y, p.w, 7, '#5a4a3a');
    rect(ctx, p.x + 1, p.y + 1, p.w - 2, 5, '#c4b494');
    rect(ctx, p.x + 1, p.y + 5, p.w - 2, 1, '#8a7a60');
    for (let x = p.x + 8; x < p.x + p.w - 4; x += 12) rect(ctx, x, p.y + 1, 1, 5, '#8a7a60');
    // Moss along the top.
    for (let x = p.x + 2; x < p.x + p.w - 2; x += 5) rect(ctx, x, p.y, 3, 1, '#4ab040');
  }

  // A palm-like jungle tree, in screen pixels.
  function tree(ctx, x, base, h, dark) {
    rect(ctx, x - 1, base - h, 3, h, dark ? '#3a2a18' : '#6a4a28');
    const leaf = dark ? '#1c5a2a' : '#2c8a3a';
    for (const [dx, dy, w] of [[-12, 0, 12], [1, 0, 12], [-8, -3, 16], [-9, 2, 6], [4, 2, 6]]) rect(ctx, x + dx, base - h + dy, w, 3, leaf);
  }

  addStage({
    id: 'angelisland', name: 'Angel Island', series: 'Sonic the Hedgehog', fighter: 'knuckles',
    platforms: [
      { x: -136, y: 0, w: 272, h: 90, ledge: true },
      { x: -56, y: -32, w: 112, soft: true },    // lower shrine step
      { x: -26, y: -64, w: 52, soft: true },     // the altar top
      { x: -128, y: -50, w: 36, soft: true },    // left ruin pillar
      { x: 92, y: -50, w: 36, soft: true },      // right ruin pillar
    ],
    blast: { l: -350, r: 350, t: -300, b: 220 },
    cam: { l: -270, r: 270, t: -210, b: 120 },
    spawns: [[-84, 0], [84, 0], [-110, -50], [110, -50]],
    respawn: [0, -140],
    music: {
      // An original funky tune in the style of the Sonic 3 & Knuckles era:
      // a bouncy octave-jumping bassline, a breakbeat, a sunny Dorian melody
      // over Am - D - F - G, then a calmer second part. (Not from any Sonic game.)
      bpm: 132, leadWave: 'square', bassWave: 'triangle', vol: 0.7,
      lead: 'E5 . C5 D5 E5 - . A4 F#5 - E5 D5 . F#4 A4 D5 C5 - A4 C5 F5 - E5 C5 D5 - - B4 G4 . . . ' +
            'A4 C5 E5 . G5 - E5 . F#5 . E5 F#5 A5 - F#5 D5 E5 - C5 . A4 C5 D5 E5 G#4 - B4 . E5 - - . ' +
            'A4 . C5 . F5 . E5 F5 G5 - - . D5 . B4 D5 E5 - B4 . G4 B4 E5 G5 A5 - - . E5 . . . ' +
            'F5 . E5 . C5 . A4 C5 D5 . B4 . G4 . B4 D5 E5 - - D5 B4 - G#4 . B4 - G#4 - E4 . . .',
      bass: 'A2 . A3 A2 . G2 A2 C3 D3 . D4 D3 . C3 D3 F3 F2 . F3 F2 . E2 F2 A2 G2 . G3 G2 . F2 G2 B2 ' +
            'A2 . A3 A2 . G2 A2 C3 D3 . D4 D3 . C3 D3 F3 F2 . F3 F2 . E2 F2 A2 E2 . E3 E2 . D3 E3 G#3 ' +
            'F2 . F3 F2 . E2 F2 A2 G2 . G3 G2 . F2 G2 B2 E2 . E3 E2 . D3 E3 B2 A2 . A3 A2 . G2 A2 C3 ' +
            'F2 . F3 F2 . E2 F2 A2 G2 . G3 G2 . F2 G2 B2 E2 . E3 E2 . D3 E3 G#3 E2 . E3 E2 . B2 E3 G#3',
      drums: 'k . h k s . h h k h . k s . h .',
    },

    start() {
      this.quakeNext = randInt(QUAKE_WAIT[0], QUAKE_WAIT[1]);
      this.quakeWarn = 0;
      this.pebbles = [];
    },

    update(t) {
      if (this.quakeNext === undefined) this.start();
      // Falling pebbles (only for looks).
      for (const p of this.pebbles) { p.vy += 0.15; p.y += p.vy; }
      this.pebbles = this.pebbles.filter(p => p.y < 10);
      if (this.quakeWarn > 0) {
        // The warning: rumbling, trembling and pebbles.
        this.quakeWarn--;
        shake(1);
        if (this.quakeWarn % 15 === 0) sfx.play('land');
        if (this.quakeWarn % 4 === 0) this.pebbles.push({ x: rand(-130, 130), y: rand(-120, -60), vy: 0 });
        if (this.quakeWarn === 0) {
          // The jolt: everyone standing on the ground pops up a little.
          shake(7);
          sfx.play('explode');
          for (const f of G.fighters) {
            if (f.state === 'dead' || !f.ground) continue;
            if (hitFighter(f, { dmg: 3, ang: 90, wkb: 40, kbg: 100, noShield: true }, f.x, null) === 'hit') spawnFx('dust', f.x, f.y, { size: 1.5 });
          }
          for (let x = -120; x <= 120; x += 30) spawnFx('dust', x, 0, { size: 1.2 });
          this.quakeNext = t + randInt(QUAKE_WAIT[0], QUAKE_WAIT[1]);
        }
      } else if (t >= this.quakeNext) {
        this.quakeWarn = QUAKE_WARN;
      }
    },

    // The sky, a sea of clouds far below, floating rocks and the jungle, in
    // screen pixels. Farther layers scroll slower (parallax).
    drawBack(ctx, cam, t) {
      const sky = layerCanvas('angel-sky', VIEW_W, VIEW_H, c => {
        const g = c.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#2a7ae0');
        g.addColorStop(0.6, '#7cc4f8');
        g.addColorStop(1, '#d4f0ff');
        c.fillStyle = g;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
      });
      ctx.drawImage(sky, 0, 0);
      // High wispy clouds drifting.
      const wx = -cam.x * 0.05 + t * 0.04;
      for (let k = 0; k < 5; k++) {
        const x = ((k * 113 + wx) % 480 + 480) % 480 - 60, y = 14 + (k % 2) * 16;
        rect(ctx, x, y, 46, 3, 'rgba(255,255,255,0.7)');
        rect(ctx, x + 10, y - 2, 22, 2, 'rgba(255,255,255,0.5)');
      }
      // The sea of clouds below the island.
      const cy = VIEW_H - 46 - (cam.y + 50) * 0.12;
      const cx = -cam.x * 0.08 + t * 0.03;
      rect(ctx, 0, cy + 12, VIEW_W, VIEW_H, '#ffffff');
      for (let k = -1; k < 9; k++) {
        const x = ((k * 56 + cx) % 560 + 560) % 560 - 60;
        circle(ctx, x, cy + 14, 22, '#e8f4ff');
        circle(ctx, x + 26, cy + 10, 16, '#ffffff');
      }
      // Distant floating rocks.
      const rx = -cam.x * 0.12, ry = -(cam.y + 50) * 0.1;
      for (const [x0, y0, s] of [[40, 70, 1], [300, 54, 0.7], [520, 80, 0.8]]) {
        const x = ((x0 + rx) % 600 + 600) % 600 - 80, y = y0 + ry;
        rect(ctx, x, y, 30 * s, 5 * s, '#4a9a40');
        rect(ctx, x + 2 * s, y + 5 * s, 26 * s, 6 * s, '#8a6a48');
        rect(ctx, x + 8 * s, y + 11 * s, 14 * s, 5 * s, '#6a4a30');
      }
      // Jungle hills with trees.
      const jx = -cam.x * 0.25, base = VIEW_H - 38 - (cam.y + 50) * 0.2;
      for (let k = -1; k < 6; k++) {
        const x = jx + k * 110;
        circle(ctx, x + 50, base + 34, 52, '#1c6a30');
        tree(ctx, x + 30, base - 6, 26, true);
        tree(ctx, x + 72, base - 2, 20, true);
      }
      const jx2 = -cam.x * 0.4, base2 = VIEW_H - 22 - (cam.y + 50) * 0.3;
      for (let k = -1; k < 6; k++) {
        const x = jx2 + k * 140;
        circle(ctx, x + 70, base2 + 40, 50, '#2c8a3a');
        tree(ctx, x + 50, base2 - 4, 34, false);
        tree(ctx, x + 96, base2 + 2, 26, false);
      }
    },

    drawStage(ctx, t) {
      t = t || 0;
      // The floating island's rocky underside, narrowing to a point.
      for (let k = 0; k < 9; k++) {
        const y = 14 + k * 12, half = 136 - k * 15;
        rect(ctx, -half, y, half * 2, 13, k % 2 ? '#6a4a30' : '#7a5a38');
        rect(ctx, -half, y, 3, 13, '#4a3220');
      }
      // Hanging vines.
      for (const vx of [-110, -64, 30, 96]) rect(ctx, vx, 14, 2, 30 + (vx & 15), '#2c8a3a');
      // Grass and the stone floor.
      tileSprite(ctx, STONE, STONE_PAL, -136, 4, 272, 12);
      rect(ctx, -136, 0, 272, 5, '#4ab040');
      rect(ctx, -136, 0, 272, 1, '#9ae880');
      for (let x = -134; x < 136; x += 6) rect(ctx, x, 5, 3, 2, '#2c8a2c');
      // The shrine steps and the two ruin pillars.
      const plats = this.platforms;
      slab(ctx, plats[1], 26);
      slab(ctx, plats[3], 44);
      slab(ctx, plats[4], 44);
      // The altar top sits on a block on the lower step.
      rect(ctx, -18, -58, 36, 26, '#8a7a60');
      rect(ctx, -16, -58, 32, 26, '#a8987a');
      for (let y = -54; y < -32; y += 6) rect(ctx, -16, y, 32, 1, '#8a7a60');
      slab(ctx, plats[2], 0);
      // The Master Emerald, glowing softly.
      const glow = 0.25 + 0.15 * Math.sin(t / 20);
      ctx.save();
      ctx.globalAlpha = glow;
      circle(ctx, 0, -76, 20, '#7cff9c');
      ctx.restore();
      drawSprite(ctx, EMERALD, EMERALD_PAL, 0, -64, false);
      if (t % 90 < 8) rect(ctx, -6, -80, 2, 2, '#ffffff');   // a twinkle
      // Pebbles during a quake warning.
      for (const p of this.pebbles || []) rect(ctx, p.x, p.y, 2, 2, '#6a5a48');
    },
  });
})();
