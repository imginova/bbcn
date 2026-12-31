/* =====================================================================
   stages/file-island.js: FILE ISLAND (Agumon's home stage, from
   Digimon Adventure).

   The beach of File Island where the kids first land: sand, three palm
   trees whose leafy tops are platforms, the two strange telephone booths
   standing on the beach, the sea all around, and Infinity Mountain on the
   island behind.
   Hazard: SHELLMON (drawn from its official art: a hot-pink body with
   light-blue spots, green tentacle hair, a big toothy jaw and a spiky
   blue-grey shell). Now and then it climbs out of the sea at one edge
   (bubbles and a flashing "!" warn you first) and fires Hydro Pressure, a
   jet of water across that half of the beach. The water barely hurts, but
   it shoves everyone in it toward the middle of the stage.
   Everything is inside (() => { ... })() so its names stay private.
   ===================================================================== */(() => {
  // Shellmon's timing, in frames (60 frames = 1 second).
  const CRAB_WAIT = [1200, 2000];   // between visits (20 to 33 s)
  const CRAB_WARN = 90;             // bubbles and "!" before it comes up
  const CRAB_RISE = 24;             // climbing out / sinking back
  const CRAB_SPRAY = 110;           // how long the water jet lasts
  const CRAB_X = 160;               // how far from the middle it surfaces
  const JET_LEN = 150;              // how far the jet reaches
  const JET_Y = -14;                // the jet's height (feet level is 0)
  const SEA_Y = 26;                 // the water's surface, in world pixels

  // A tile of sand: two shades with little specks.
  const SAND = ['yyyyyYyy', 'yyYyyyyy', 'yyyyyyyd', 'yYyyyyyy', 'yyyydyyy', 'yyyyyyYy'];
  const SAND_PAL = { y: '#f0d890', Y: '#fff0c0', d: '#c8a860' };
  // A tile of the dark rock under the beach.
  const ROCK = ['rrrrrrRr', 'rRrrrrrr', 'rrrrodrr', 'rrrroorr', 'Rrrrrrrr', 'rrrrrrRr', 'rrdrrrrr', 'rroorrrr'];
  const ROCK_PAL = { r: '#6a5040', R: '#8a6a52', d: '#4a3428', o: '#3a281e' };

  // Shellmon, facing right (drawn mirrored on the right side of the stage so
  // it always faces the beach): its spiky shell behind, green tentacle hair,
  // a blue eye and a wide jaw full of teeth.
  const CRAB = [
    '........gGgGg.......',
    '..o....gGgGgGg......',
    '.oSo..oppppppo......',
    'oSsSooppppppeko.....',
    'oSsSSoPpppppppoo....',
    'oSYsSSoppowowowo....',
    'oSsSsSoppommmmmo....',
    'oSsSYSopppowowo.....',
    'oSYsSSopplpppppo....',
    '.oSsSoppppppplpo....',
    '..ooooppppppoppppo..',
    '....oppo.oppo..ppo..',
    '....ooo..ooo...ooo..',
  ];
  const CRAB_PAL = { o: '#2a1430', p: '#e83c96', P: '#ff7ac0', l: '#8ad8ff', g: '#a8d840', G: '#5a9a20',
    e: '#3a70e0', k: '#101010', s: '#8a98c8', S: '#5a6898', Y: '#e8c030', m: '#8a1030', w: '#ffffff' };

  // One of the telephone booths standing on the beach (just scenery), with
  // its bottom-centre at (x, y).
  function phoneBooth(ctx, x, y) {
    rect(ctx, x - 7, y - 28, 14, 28, '#3a4048');
    rect(ctx, x - 6, y - 27, 12, 26, '#f0f2f4');
    rect(ctx, x - 5, y - 23, 10, 20, '#a8dcf0');
    rect(ctx, x - 5, y - 23, 2, 20, '#d8f2ff');
    rect(ctx, x - 1, y - 18, 4, 6, '#30a050');   // the phone inside
    rect(ctx, x - 8, y - 30, 16, 3, '#3a4048');
    rect(ctx, x - 7, y - 29, 14, 1, '#d84040');
  }
  addStage({
    id: 'fileisland', name: 'File Island', series: 'Digimon', fighter: 'agumon',
    platforms: [
      { x: -130, y: 0, w: 260, h: 80, ledge: true },
      { x: -100, y: -48, w: 44, soft: true },
      { x: 56, y: -48, w: 44, soft: true },
      { x: -22, y: -92, w: 44, soft: true },
    ],
    blast: { l: -340, r: 340, t: -300, b: 220 },
    cam: { l: -260, r: 260, t: -210, b: 120 },
    spawns: [[-70, 0], [70, 0], [-30, 0], [30, 0]],
    respawn: [0, -130],
    music: {
      // An ORIGINAL sunny island tune in the style of Digimon Adventure's upbeat
      // adventure music: a laid-back calypso beat in G major
      // (I - vi - IV - V, then IV - V - iii - vi), a bouncing bass and a
      // melody that rests often so it stays easy on the ears.
      bpm: 128, leadWave: 'square', bassWave: 'triangle', vol: 0.7,
      lead: 'B4 . D5 . G5 - F#5 E5 E5 - . D5 B4 - . . C5 . E5 G5 E5 - D5 C5 D5 - - . A4 B4 C5 . ' +
            'B4 . D5 . G5 - A5 G5 E5 - G5 - B4 . . . C5 E5 G5 . A5 - G5 E5 F#5 - - - . . . . ' +
            'E5 . E5 G5 - . E5 D5 D5 . F#5 A5 - . F#5 E5 D5 - B4 - D5 . F#5 . E5 - - . G5 - E5 . ' +
            'C5 . G4 C5 E5 - D5 C5 D5 . A4 D5 F#5 - E5 D5 G5 - D5 . B4 . D5 . G4 - - - . . . .',
      bass: 'G2 . G2 D3 . G2 D3 . E2 . E2 B2 . E2 B2 . C3 . C3 G3 . C3 G3 . D3 . D3 A3 . D3 A3 . ' +
            'G2 . G2 D3 . G2 D3 . E2 . E2 B2 . E2 B2 . C3 . C3 G3 . C3 G3 . D3 . D3 A3 . D3 A3 . ' +
            'C3 . C3 G3 . C3 G3 . D3 . D3 A3 . D3 A3 . B2 . B2 F#3 . B2 F#3 . E2 . E2 B2 . E2 B2 . ' +
            'C3 . C3 G3 . C3 G3 . D3 . D3 A3 . D3 A3 . G2 . G2 D3 . G2 D3 . G2 . D3 . G2 . G2 .',
      drums: 'k . h k s . h . k . h k s . h h',
    },

    start() {
      this.crab = { phase: 'wait', t: randInt(CRAB_WAIT[0], CRAB_WAIT[1]), side: 1, hit: new Set() };
    },

    update() {
      const c = this.crab;
      if (!c) return;
      c.t--;
      if (c.phase === 'wait' && c.t <= 0) { c.phase = 'warn'; c.t = CRAB_WARN; c.side = Math.random() < 0.5 ? -1 : 1; }
      else if (c.phase === 'warn' && c.t <= 0) { c.phase = 'rise'; c.t = CRAB_RISE; sfx.play('pop'); }
      else if (c.phase === 'rise' && c.t <= 0) { c.phase = 'spray'; c.t = CRAB_SPRAY; c.hit.clear(); sfx.play('whoosh'); }
      else if (c.phase === 'sink' && c.t <= 0) { c.phase = 'wait'; c.t = randInt(CRAB_WAIT[0], CRAB_WAIT[1]); }
      else if (c.phase === 'spray') {
        if (c.t % 20 === 0) sfx.play('whoosh');
        // The jet grows out from the crab's mouth over the first 20 frames.
        const len = JET_LEN * Math.min(1, (CRAB_SPRAY - c.t) / 20);
        const mouth = c.side * (CRAB_X - 16);
        const near = Math.min(mouth, mouth - c.side * len), far = Math.max(mouth, mouth - c.side * len);
        for (const f of G.fighters) {
          if (['dead', 'ledge', 'held', 'grabbing', 'respawn', 'getup'].includes(f.state)) continue;
          if (f.invuln > 0 || f.intang > 0) continue;
          const inJet = f.x + f.w / 2 > near && f.x - f.w / 2 < far && f.y - f.h < JET_Y + 6 && f.y > JET_Y - 6;
          if (!inJet) continue;
          // One small hit per spray, then a steady shove away from the crab.
          if (!c.hit.has(f.uid)) {
            c.hit.add(f.uid);
            hitFighter(f, { dmg: 3, ang: 20, wkb: 40, kbg: 100 }, c.side * CRAB_X, null);
          }
          f.x -= c.side * 0.9;
        }
        if (c.t <= 0) { c.phase = 'sink'; c.t = CRAB_RISE; }
      }
    },

    // The sky, the sun, clouds, Infinity Mountain and the sea, in
    // screen pixels. Far things scroll slower than the stage (parallax).
    drawBack(ctx, cam, t) {
      const sky = layerCanvas('fileisland-sky', VIEW_W, VIEW_H, c => {
        const g = c.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#48b8f0');
        g.addColorStop(0.55, '#a8e4ff');
        g.addColorStop(0.75, '#ffe8c8');
        g.addColorStop(1, '#ffe8c8');
        c.fillStyle = g;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
      });
      ctx.drawImage(sky, 0, 0);
      const horizon = Math.round(128 - (cam.y + 50) * 0.15);
      // The sun.
      const sx = 300 - cam.x * 0.03;
      circle(ctx, sx, 40, 18, '#fff4c0');
      circle(ctx, sx, 40, 14, '#fffbe8');
      // Clouds drift slowly on their own as well.
      const cx = -cam.x * 0.08 + t * 0.04;
      for (let k = 0; k < 5; k++) {
        const x = ((k * 113 + cx) % 480 + 480) % 480 - 48, y = 18 + (k % 3) * 16;
        rect(ctx, x, y + 4, 44, 7, '#ffffff');
        rect(ctx, x + 10, y, 22, 5, '#ffffff');
        rect(ctx, x + 4, y + 11, 36, 2, '#d8f0ff');
      }
      // Infinity Mountain, the tall peak in the middle of File Island, with
      // a little snow on top.
      const vx = 110 - cam.x * 0.12;
      ctx.fillStyle = '#5a8a6a';
      ctx.beginPath();
      ctx.moveTo(vx - 100, horizon); ctx.lineTo(vx - 6, horizon - 80); ctx.lineTo(vx + 90, horizon); ctx.fill();
      ctx.fillStyle = '#6aa07a';
      ctx.beginPath();
      ctx.moveTo(vx - 100, horizon); ctx.lineTo(vx - 6, horizon - 80); ctx.lineTo(vx - 20, horizon); ctx.fill();
      ctx.fillStyle = '#eef4f8';
      ctx.beginPath();
      ctx.moveTo(vx - 16, horizon - 70); ctx.lineTo(vx - 6, horizon - 80); ctx.lineTo(vx + 5, horizon - 70); ctx.fill();      // The sea, with glints that twinkle.
      rect(ctx, 0, horizon, VIEW_W, VIEW_H - horizon, '#2a8ad0');
      rect(ctx, 0, horizon, VIEW_W, 2, '#80d0f8');
      const gx = -cam.x * 0.3;
      for (let k = 0; k < 16; k++) {
        const x = ((k * 53 + gx) % 400 + 400) % 400 - 8, y = horizon + 6 + (k * 17) % Math.max(8, VIEW_H - horizon - 10);
        if ((Math.floor(t / 20) + k) % 3) rect(ctx, x, y, 6 + (k % 3) * 3, 1, '#9ad8ff');
      }
    },

    drawStage(ctx, t) {
      // The water close to the island (behind it).
      rect(ctx, -420, SEA_Y, 840, 240, '#1e74b8');
      for (let k = 0; k < 24; k++) {
        const x = -420 + ((k * 61 + t * 0.3) % 840), y = SEA_Y + 8 + (k * 23) % 120;
        rect(ctx, x, y, 10, 1, '#4aa0e0');
      }
      // The island: rock below, sand on top, wet sand at the edges.
      tileSprite(ctx, ROCK, ROCK_PAL, -130, 8, 260, 72);
      // The two telephone booths on the beach.
      phoneBooth(ctx, -34, 0);
      phoneBooth(ctx, -16, 0);
      tileSprite(ctx, SAND, SAND_PAL, -130, 0, 260, 10);
      rect(ctx, -130, 0, 260, 1, '#fff8e0');
      for (const side of [-1, 1]) {
        const ex = side < 0 ? -130 : 112;
        rect(ctx, ex, 8, 18, 4, '#c8a860');
      }
      // A sandcastle and a little wooden sign (just scenery).
      rect(ctx, 96, -8, 16, 8, '#e0c070');
      rect(ctx, 98, -14, 4, 6, '#e0c070'); rect(ctx, 106, -14, 4, 6, '#e0c070');
      rect(ctx, 102, -12, 4, 4, '#e0c070');
      rect(ctx, 102, -4, 4, 4, '#8a6a30');
      rect(ctx, 108, -20, 1, 6, '#6a4a20'); rect(ctx, 109, -20, 4, 3, '#e83a3a');
      rect(ctx, -116, -18, 2, 18, '#7a5028');
      rect(ctx, -124, -24, 18, 9, '#a87040');
      rect(ctx, -124, -24, 18, 1, '#c89058');
      rect(ctx, -121, -21, 12, 1, '#5a3818'); rect(ctx, -121, -18, 9, 1, '#5a3818');
      // Palm trees: a bending trunk up to each leafy platform.
      for (const p of this.platforms) {
        if (!p.soft) continue;
        const mx = p.x + p.w / 2, top = p.y;
        for (let y = top + 3; y < 0; y += 4) {
          const bend = Math.round(Math.sin((y - top) / 40) * 3);
          rect(ctx, mx - 3 + bend, y, 6, 4, '#8a6030');
          rect(ctx, mx - 3 + bend, y, 6, 1, '#5a3c18');
          rect(ctx, mx + 1 + bend, y + 1, 2, 2, '#a87a44');
        }
        // Coconuts, then the fronds (drawn as layered leaf strips).
        circle(ctx, mx - 3, top + 5, 2.5, '#6a4418');
        circle(ctx, mx + 3, top + 5, 2.5, '#6a4418');
        for (const [dx, dy, w, c] of [[-p.w / 2 - 6, 2, 14, '#2a8a3a'], [p.w / 2 - 8, 2, 14, '#2a8a3a'],
          [-p.w / 2 - 2, -1, 18, '#3aa848'], [p.w / 2 - 16, -1, 18, '#3aa848']]) {
          rect(ctx, mx + dx, top + dy, w, 3, c);
          rect(ctx, mx + dx + (dx < 0 ? 0 : w - 3), top + dy + 3, 3, 3, c);
        }
        rect(ctx, p.x, top - 2, p.w, 4, '#48c058');
        rect(ctx, p.x + 2, top - 2, p.w - 4, 1, '#90e890');
        rect(ctx, p.x + 4, top + 2, p.w - 8, 2, '#2a8a3a');
      }
      // Shellmon.
      const c = this.crab;
      if (!c || c.phase === 'wait') return;
      const x = c.side * CRAB_X;
      if (c.phase === 'warn') {
        // Bubbles in the water and a flashing "!" by the ledge.
        for (let k = 0; k < 4; k++) {
          const b = (CRAB_WARN - c.t + k * 11) % 30;
          circle(ctx, x + Math.sin(k * 2 + b / 4) * 6, SEA_Y + 10 - b * 0.6, 1.5 + (k % 2), '#c8ecff');
        }
        if (Math.floor(c.t / 6) % 2) pxText(ctx, '!', c.side * 140 - 4, -40, 12, { color: '#ff3030', shadow: '#000' });
        return;
      }
      // How far out of the water it is: 0 = hidden, 1 = fully up.
      const up = c.phase === 'rise' ? 1 - c.t / CRAB_RISE : c.phase === 'sink' ? c.t / CRAB_RISE : 1;
      const cy = SEA_Y + 14 - up * 34;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 40, cy - 40, 80, SEA_Y - (cy - 40));   // hide the part still under water
      ctx.clip();
      drawSprite(ctx, CRAB, CRAB_PAL, x, cy, c.side > 0, { scale: 2 });
      ctx.restore();
      if (c.phase === 'spray') {
        const len = JET_LEN * Math.min(1, (CRAB_SPRAY - c.t) / 20);
        const mouth = c.side * (CRAB_X - 16);
        const x1 = Math.min(mouth, mouth - c.side * len);
        rect(ctx, x1, JET_Y - 4, len, 8, '#58b8f0');
        rect(ctx, x1, JET_Y - 2, len, 3, '#c8f0ff');
        for (let k = 0; k < len; k += 9) {
          const wob = Math.sin((k + t * 3) / 5) * 2;
          circle(ctx, mouth - c.side * k, JET_Y + wob, 2, '#ffffff');
        }
      }
    },

    // Foam where the waves touch the island, drawn over the fighters.
    drawFront(ctx, t) {
      ctx.save();
      ctx.globalAlpha = 0.6;
      for (let x = -420; x < 420; x += 6) {
        if (x > -134 && x < 134) continue;
        rect(ctx, x, SEA_Y + Math.round(Math.sin(x / 9 + t / 15) * 1.5), 5, 2, '#e8f8ff');
      }
      for (const side of [-1, 1]) {
        const ex = side < 0 ? -134 : 130;
        rect(ctx, ex, SEA_Y - 1 + Math.round(Math.sin(t / 12) * 1.5), 4, 3, '#ffffff');
      }
      ctx.restore();
    },
  });
})();
