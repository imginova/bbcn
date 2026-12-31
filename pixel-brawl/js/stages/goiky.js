/* =====================================================================
   stages/goiky.js: GOIKY (Pencil's home stage, from BFDI).

   Goiky, the area around Lake Goiky where Battle for Dream Island takes
   place: a grassy cliff standing in the lake, under a big bright cartoon
   sky with puffy clouds and round trees. Two floating grassy chunks and a
   high one make the platforms.
   Hazard: the EXIT (from BFDI). Now and then its dark doorway sketches
   itself into the sky (an outline and a "!" warn you first). For a few
   seconds it gently pulls nearby fighters sideways toward it. It sits over
   the stage and only pulls sideways, so it never drags anyone off the
   stage or KOs by itself.
   Everything is inside (() => { ... })() so its names stay private.
   ===================================================================== */
(() => {
  const HOLE_WAIT = [1500, 2400];   // frames between holes (25 to 40 s)
  const HOLE_WARN = 90;             // frames of warning (1.5 s)
  const HOLE_OPEN = 240;            // frames it stays open (4 s)
  const HOLE_REACH = 110;           // how far away it can pull from
  const HOLE_PULL = 0.5;            // pixels per frame at its strongest (gentle)

  // A grass and dirt tile for the cliff face.
  const DIRT = ['ddDddddd', 'dddddDdd', 'dDdddddd', 'ddddddDd', 'ddddDddd', 'dDdddddd', 'ddddddDd', 'dddDdddd'];
  const DIRT_PAL = { d: '#b07a48', D: '#8a5a30' };

  // A round cartoon tree (trunk and a blob of leaves), drawn in world pixels.
  function tree(ctx, x, y, s) {
    rect(ctx, x - 2 * s, y - 14 * s, 4 * s, 14 * s, '#6a4424');
    rect(ctx, x - 2 * s, y - 14 * s, 1 * s, 14 * s, '#8a5a34');
    circle(ctx, x, y - 22 * s, 11 * s, '#1f7a34');
    circle(ctx, x - 6 * s, y - 17 * s, 7 * s, '#1f7a34');
    circle(ctx, x + 6 * s, y - 17 * s, 7 * s, '#1f7a34');
    circle(ctx, x - 2 * s, y - 24 * s, 8 * s, '#34a048');
    circle(ctx, x - 4 * s, y - 26 * s, 3 * s, '#6ad070');
  }

  addStage({
    id: 'goiky', name: 'Goiky', series: 'BFDI', fighter: 'pencil',
    platforms: [
      { x: -120, y: 0, w: 240, h: 80, ledge: true },
      { x: -86, y: -44, w: 46, soft: true },
      { x: 40, y: -44, w: 46, soft: true },
      { x: -22, y: -84, w: 44, soft: true },
    ],
    blast: { l: -330, r: 330, t: -290, b: 210 },
    cam: { l: -250, r: 250, t: -200, b: 115 },
    spawns: [[-70, 0], [70, 0], [-30, 0], [30, 0]],
    respawn: [0, -130],
    music: {
      // An ORIGINAL tune in the style of BFDI's cheerful background music: a
      // light, bouncy cartoon-show tune in F major at a relaxed walking pace,
      // a I-vi-IV-V chord loop with a B part, a plucky root-and-fifth bass and
      // a playful drum pattern. The melody isn't from the show.
      bpm: 128, leadWave: 'square', bassWave: 'triangle', vol: 0.7,
      lead:
        'A4 . C5 A4 F4 . G4 A4 D5 - C5 . A4 . F4 . Bb4 . D5 Bb4 F4 . G4 Bb4 C5 - - . E4 F4 G4 . ' +
        'A4 C5 F5 . E5 . C5 . D5 . F5 E5 D5 . A4 . Bb4 . A4 . G4 . F4 G4 A4 - G4 . F4 - - . ' +
        'D5 . . Bb4 D5 . F5 . E5 - . C5 E5 . G5 . E5 . C5 . A4 . C5 E5 D5 - - . . . A4 . ' +
        'Bb4 . D5 . F5 . D5 . C5 . E5 . G5 - E5 . F5 . C5 . A4 . F4 . G4 - A4 . C5 - - .',
      bass:
        'F2 . C3 . F2 . C3 . D2 . A2 . D2 . A2 . Bb2 . F2 . Bb2 . F2 . C3 . G2 . C3 . G2 . ' +
        'F2 . C3 . F2 . C3 . D2 . A2 . D2 . A2 . Bb2 . F2 . Bb2 . F2 . C3 . G2 . C3 . E2 . ' +
        'Bb2 . F2 . Bb2 . F2 . C3 . G2 . C3 . G2 . A2 . E2 . A2 . E2 . D2 . A2 . D2 . A2 . ' +
        'Bb2 . F2 . Bb2 . F2 . C3 . G2 . C3 . G2 . F2 . C3 . F2 . C3 . C3 . G2 . C3 . E2 .',
      drums: 'k . h . s . h h k . h k s . h .',
    },

    start() { this.hole = null; this.holeNext = randInt(HOLE_WAIT[0], HOLE_WAIT[1]); },

    update(t) {
      if (!this.hole && t >= this.holeNext) {
        this.hole = { x: randInt(-70, 70), y: -70 - randInt(0, 30), warn: HOLE_WARN, open: HOLE_OPEN };
      }
      const h = this.hole;
      if (!h) return;
      if (h.warn > 0) { h.warn--; if (h.warn === 0) sfx.play('whoosh'); return; }
      if (--h.open <= 0) { this.hole = null; this.holeNext = t + randInt(HOLE_WAIT[0], HOLE_WAIT[1]); return; }
      // The pull: only sideways, only for fighters standing over the stage or
      // above it, and weaker the farther away they are.
      const main = mainPlatform();
      for (const f of G.fighters) {
        if (['dead', 'respawn', 'held', 'ledge', 'getup', 'grabbing'].includes(f.state)) continue;
        if (f.y > 4 || (main && (f.x < main.x || f.x > main.x + main.w))) continue;
        const dx = h.x - f.x, d = Math.hypot(dx, h.y - (f.y - f.h / 2));
        if (d > HOLE_REACH || Math.abs(dx) < 2) continue;
        const nx = f.x + Math.sign(dx) * HOLE_PULL * (1 - d / HOLE_REACH);
        // Don't push anyone into the side of a platform.
        if (!main || (nx > main.x + 2 && nx < main.x + main.w - 2)) f.x = nx;
      }
    },

    // The sky, clouds, far hills and the lake, in screen pixels. They scroll
    // slower than the stage (parallax), which makes them look far away.
    drawBack(ctx, cam, t) {
      const sky = layerCanvas('goiky-sky', VIEW_W, VIEW_H, c => {
        const g = c.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#3a8ff0');
        g.addColorStop(0.6, '#8ccaff');
        g.addColorStop(1, '#d4f0ff');
        c.fillStyle = g;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
      });
      ctx.drawImage(sky, 0, 0);
      // A big round sun.
      circle(ctx, 300 - cam.x * 0.03, 40, 20, '#fff6b0');
      circle(ctx, 300 - cam.x * 0.03, 40, 16, '#ffe870');
      // Puffy clouds drifting.
      const cx = -cam.x * 0.08 + t * 0.06;
      for (let k = 0; k < 5; k++) {
        const x = ((k * 113 + cx) % 500 + 500) % 500 - 60, y = 18 + (k % 3) * 22;
        circle(ctx, x + 10, y + 10, 10, '#ffffff');
        circle(ctx, x + 24, y + 6, 13, '#ffffff');
        circle(ctx, x + 38, y + 10, 9, '#ffffff');
        rect(ctx, x + 6, y + 14, 38, 6, '#ffffff');
        rect(ctx, x + 8, y + 19, 34, 2, '#cfe6ff');
      }
      // Far hills with tiny round trees.
      const base = VIEW_H - 62 - (cam.y + 50) * 0.2, hx = -cam.x * 0.2;
      for (let k = -1; k < 5; k++) {
        const x = hx + k * 120;
        circle(ctx, x + 50, base + 34, 52, '#5cae5a');
        circle(ctx, x + 30, base - 12, 6, '#3c8a44');
        circle(ctx, x + 70, base - 8, 5, '#3c8a44');
      }
      // The far side of the lake, with little shining ripples.
      const ly = base + 22;
      rect(ctx, 0, ly, VIEW_W, VIEW_H - ly, '#3aa0d8');
      rect(ctx, 0, ly, VIEW_W, 2, '#8ad8ff');
      for (let k = 0; k < 14; k++) {
        const x = ((k * 53 - cam.x * 0.3 + Math.sin(t / 40 + k) * 4) % 420 + 420) % 420 - 20;
        rect(ctx, x, ly + 8 + (k % 4) * 9, 10, 1, '#a8e4ff');
      }
    },

    drawStage(ctx, t) {
      // The near lake in front of the cliff's feet.
      rect(ctx, -600, 62, 1200, 300, '#2a88c8');
      for (let x = -560; x < 560; x += 37) rect(ctx, x + Math.sin((t || 0) / 30 + x) * 3, 70 + (x % 3 + 3) % 3 * 8, 12, 1, '#8ad8ff');
      // Trees standing on the cliff (just scenery).
      tree(ctx, -104, 0, 1);
      tree(ctx, 100, 0, 1.2);
      // The cliff: dirt with a grass top and a rocky foot in the water.
      tileSprite(ctx, DIRT, DIRT_PAL, -120, 4, 240, 64);
      rect(ctx, -120, 0, 240, 6, '#4cc040');
      rect(ctx, -120, 0, 240, 1, '#a8f080');
      for (let x = -118; x < 120; x += 6) rect(ctx, x, 6, 3, 2, '#2c8a2c');
      rect(ctx, -124, 60, 248, 8, '#7a7a86');
      rect(ctx, -124, 60, 248, 2, '#a8a8b4');
      // Floating grassy chunks (the soft platforms).
      for (const p of this.platforms) {
        if (!p.soft) continue;
        rect(ctx, p.x + 4, p.y + 3, p.w - 8, 8, '#b07a48');
        rect(ctx, p.x + 10, p.y + 11, p.w - 20, 4, '#8a5a30');
        rect(ctx, p.x, p.y, p.w, 4, '#4cc040');
        rect(ctx, p.x, p.y, p.w, 1, '#a8f080');
      }
      // The EXIT: first its outline sketches in with a "!", then the dark
      // doorway opens under its sign.
      const h = this.hole;
      if (!h) return;
      if (h.warn > 0) {
        const done = 1 - h.warn / HOLE_WARN;
        const edge = [[-12, 14, -12, -16], [-12, -16, 12, -16], [12, -16, 12, 14]];
        let left = done * 3;
        ctx.fillStyle = '#3a3a46';
        for (const [x1, y1, x2, y2] of edge) {
          const k = clamp(left, 0, 1); left -= 1;
          for (let s = 0; s <= k; s += 0.06) rect(ctx, h.x + x1 + (x2 - x1) * s, h.y + y1 + (y2 - y1) * s, 2, 2, '#3a3a46');
        }
        if (Math.floor(h.warn / 6) % 2) pxText(ctx, '!', h.x - 3, h.y - 36, 10, { color: '#ff3030', shadow: '#000' });
        return;
      }
      const fade = Math.min(1, h.open / 20);
      ctx.save();
      ctx.globalAlpha = fade;
      // The doorway: a black opening with a swirl of purple inside.
      rect(ctx, h.x - 14, h.y - 18, 28, 34, '#3a3a46');
      rect(ctx, h.x - 12, h.y - 16, 24, 32, '#0a0612');
      for (let k = 0; k < 5; k++) {
        const r = 10 - k * 2, a = t * 0.1 + k;
        circle(ctx, h.x + Math.cos(a) * 2, h.y + Math.sin(a) * 2, r, k % 2 ? '#2a1450' : '#12081e');
      }
      // The sign over it.
      rect(ctx, h.x - 13, h.y - 28, 26, 9, '#20a040');
      pxText(ctx, 'EXIT', h.x, h.y - 27, 6, { align: 'center', color: '#ffffff' });
      // Little lines streaming in, to show the pull.
      for (let k = 0; k < 8; k++) {
        const a = k * 0.785, d = 40 - ((t * 1.5 + k * 9) % 30);
        rect(ctx, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 2, 1, '#ffffff');
      }
      ctx.restore();    },
  });
})();
