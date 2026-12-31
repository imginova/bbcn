/* =====================================================================
   stages/dedede-gate.js: CASTLE DEDEDE GATE (Bandana Dee's home stage).

   The stone gate of King Dedede's castle in Dream Land, under a soft
   pastel Kirby sky. Two gate towers have walk-through platforms on top,
   a Warp Star drifts around above the middle (stand on it and it carries
   you), and now and then a Gordo (a spiky ball nobody can hurt) drops in
   at one side and bounces across the stage. A flashing "!" warns you
   where it will come from.
   Everything is inside (() => { ... })() so its names stay private.
   ===================================================================== */
(() => {
  // Gordo: waits, warns for 70 frames, then bounces across.
  const GORDO_WAIT = [1100, 1900];   // frames between Gordos (about 18 to 32 s)
  const GORDO_SPEED = 1.3;
  const GORDO_BOUNCE = 3.6;
  const GORDO_R = 8;

  // Pastel castle stone (a lavender-grey brick pattern).
  const STONE = ['oooooooooooo', 'bBBBBBoBBBBB', 'bBBBBBoBBBBB', 'bbbbbboooooo', 'oooooooooooo', 'BBoBBBBBBBBB', 'BBoBBBBBBBBB', 'ooobbbbbbbbb'];
  const STONE_PAL = { o: '#6c6488', b: '#c4bcdc', B: '#aaa2c8' };
  const TOWER_PAL = { o: '#5e5478', b: '#d6cee8', B: '#bab0d6' };

  // A five-pointed star (Warp Star, background stars, the castle flag).
  function star(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  // A Gordo: a dark ball with white spikes all round and two big eyes.
  function drawGordo(ctx, x, y, t) {
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + t * 0.05;
      const sx = x + Math.cos(a) * (GORDO_R + 2), sy = y + Math.sin(a) * (GORDO_R + 2);
      circle(ctx, sx, sy, 2.4, '#20202c');
      circle(ctx, sx, sy, 1.6, '#f4f4ff');
    }
    circle(ctx, x, y, GORDO_R + 1, '#14141c');
    circle(ctx, x, y, GORDO_R, '#2c2c6a');
    circle(ctx, x - 3, y - 3, 2, '#4848a0');
    rect(ctx, x - 4, y - 3, 3, 5, '#ffffff');
    rect(ctx, x + 1, y - 3, 3, 5, '#ffffff');
    rect(ctx, x - 3, y - 1, 2, 3, '#101018');
    rect(ctx, x + 2, y - 1, 2, 3, '#101018');
  }

  addStage({
    id: 'dededegate', name: 'Castle Dedede', series: 'Kirby', fighter: 'bandanadee',
    platforms: [
      { x: -120, y: 0, w: 240, h: 90, ledge: true },
      { x: -104, y: -44, w: 52, soft: true },   // left tower top
      { x: 52, y: -44, w: 52, soft: true },     // right tower top
      { x: -18, y: -84, w: 36, soft: true, star: true },   // the Warp Star (moves)
    ],
    blast: { l: -330, r: 330, t: -290, b: 210 },
    cam: { l: -250, r: 250, t: -200, b: 115 },
    spawns: [[-70, 0], [70, 0], [-30, 0], [30, 0]],
    respawn: [0, -130],
    music: {
      // An original tune in the style of Kirby's castle music: a bright
      // major key, a bouncy march-like beat, an octave-hopping bass and the
      // "IV - V - iii - vi" chord steps Kirby songs love. (Not any real song.)
      bpm: 136, leadWave: 'square', bassWave: 'triangle', vol: 0.7,
      lead: 'A4 . C5 F5 - . E5 F5 G5 F5 E5 D5 - . A4 . Bb4 . D5 F5 - . D5 Bb4 C5 - E5 G5 - - . . ' +
            'A5 . G5 F5 - . C5 . E5 - D5 C5 . A4 C5 D5 D5 . C5 Bb4 . E5 - G5 F5 - - . . . . . ' +
            'D5 . F5 . Bb5 - A5 G5 G5 . E5 . C5 - D5 E5 E5 . C5 A4 - . C5 E5 F5 - E5 D5 - . . . ' +
            'D5 . Bb4 D5 G5 - F5 E5 E5 . G5 . C5 . E5 . F5 . A5 . G5 F5 E5 D5 C5 - - . F4 . . .',
      bass: 'F2 . F3 . C3 . F3 . D2 . D3 . A2 . D3 . Bb2 . F3 . Bb2 . F3 . C3 . G3 . C3 . E3 . ' +
            'F2 . F3 . C3 . F3 . A2 . E3 . A2 . E3 . Bb2 . F3 . C3 . G3 . F2 . C3 . F3 . C3 . ' +
            'Bb2 . F3 . Bb2 . D3 . C3 . G3 . C3 . E3 . A2 . E3 . A2 . C3 . D3 . A2 . D3 . F3 . ' +
            'G2 . D3 . G2 . Bb2 . C3 . G3 . C3 . E3 . F2 . C3 . F3 . A2 . F2 . C3 . F2 . C3 .',
      drums: 'k . h k s . h . k . h k s . h h',
    },

    start() {
      this.gordo = null;
      this.gordoNext = randInt(GORDO_WAIT[0], GORDO_WAIT[1]);
    },

    update(t) {
      // The Warp Star drifts in a lazy figure-eight. It starts exactly where
      // the platform list puts it (sin(0) = 0), so every fight begins the same.
      const ws = this.platforms.find(p => p.star);
      if (ws) {
        ws.x = -18 + Math.sin(t / 150) * 64;
        ws.y = -84 + Math.sin(t / 75) * 12;
      }

      // Gordo.
      if (!this.gordo && t >= this.gordoNext) {
        const dir = Math.random() < 0.5 ? 1 : -1;   // the way it travels
        this.gordo = { x: -dir * 108, y: -190, vy: 0, dir, warn: 70, hit: {} };
      }
      const g = this.gordo;
      if (!g) return;
      if (g.warn > 0) { g.warn--; return; }
      g.x += g.dir * GORDO_SPEED;
      g.vy += 0.1;
      g.y += g.vy;
      // Bounce on the castle floor (only while it's over the floor).
      const main = this.platforms[0];
      if (g.vy > 0 && g.y + GORDO_R >= main.y && g.y + GORDO_R - g.vy <= main.y + 2 && g.x > main.x && g.x < main.x + main.w) {
        g.y = main.y - GORDO_R;
        g.vy = -GORDO_BOUNCE;
        sfx.play('land');
      }
      for (const f of G.fighters) {
        if (f.state === 'dead' || (g.hit[f.uid] && t - g.hit[f.uid] < 40)) continue;
        if (touches(g.x, g.y, GORDO_R + 1, f)) {
          g.hit[f.uid] = t;
          if (hitFighter(f, { dmg: 10, ang: 50, bkb: 55, kbg: 70 }, g.x, null) === 'hit') sfx.play('pop');
        }
      }
      if (g.y > 260) { this.gordo = null; this.gordoNext = t + randInt(GORDO_WAIT[0], GORDO_WAIT[1]); }
    },

    // The pastel sky, drifting clouds, twinkling stars, rolling hills and the
    // castle far away, in screen pixels (each layer scrolls at its own speed).
    drawBack(ctx, cam, t) {
      const sky = layerCanvas('dedede-sky', VIEW_W, VIEW_H, c => {
        const g = c.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#8ccaff');
        g.addColorStop(0.6, '#c8dcff');
        g.addColorStop(1, '#ffd6ec');
        c.fillStyle = g;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
      });
      ctx.drawImage(sky, 0, 0);
      // Little twinkling stars.
      for (let k = 0; k < 7; k++) {
        const x = ((k * 61 - cam.x * 0.05) % VIEW_W + VIEW_W) % VIEW_W, y = 12 + (k * 23) % 60;
        if ((t / 20 + k) % 4 < 3) star(ctx, x, y, 2.5, '#fff8b0');
      }
      // Puffy clouds.
      const cx = -cam.x * 0.1 + t * 0.04;
      for (let k = 0; k < 5; k++) {
        const x = ((k * 109 + cx) % 500 + 500) % 500 - 60, y = 30 + (k % 3) * 16;
        circle(ctx, x + 10, y + 6, 8, '#ffffff');
        circle(ctx, x + 22, y + 3, 10, '#ffffff');
        circle(ctx, x + 34, y + 7, 7, '#ffffff');
        rect(ctx, x + 6, y + 9, 34, 5, '#ffffff');
        rect(ctx, x + 8, y + 13, 30, 1, '#e0e8ff');
      }
      // The castle in the distance: towers with pink roofs and a big round top.
      const kx = -cam.x * 0.15 + VIEW_W / 2, ky = VIEW_H - 132 - (cam.y + 50) * 0.15;
      rect(ctx, kx - 40, ky, 80, 50, '#b4a8d4');
      circle(ctx, kx, ky, 22, '#b4a8d4');
      circle(ctx, kx, ky - 2, 16, '#f0a0c8');
      star(ctx, kx, ky - 26, 4, '#ffe060');
      for (const s of [-1, 1]) {
        rect(ctx, kx + s * 48 - 8, ky - 10, 16, 60, '#a89ccc');
        ctx.fillStyle = '#e888b8';
        ctx.beginPath();
        ctx.moveTo(kx + s * 48 - 10, ky - 10); ctx.lineTo(kx + s * 48 + 10, ky - 10); ctx.lineTo(kx + s * 48, ky - 28); ctx.fill();
      }
      for (let k = -2; k <= 2; k++) rect(ctx, kx + k * 14 - 2, ky + 12, 4, 6, '#7c70a8');
      // Rolling green hills in front of it.
      const hx = -cam.x * 0.25;
      for (let k = -1; k < 5; k++) {
        const x = hx + k * 120, base = VIEW_H - 30 - (cam.y + 50) * 0.2;
        circle(ctx, x + 40, base + 34, 52, '#5cc070');
        circle(ctx, x + 40, base + 34, 46, '#7ed88a');
        circle(ctx, x + 24, base - 4, 3, '#ffffff');
        circle(ctx, x + 58, base + 4, 2, '#ffb0d0');
      }
    },

    drawStage(ctx, t) {
      // The castle wall behind the floor, with the big wooden gate in the middle.
      tileSprite(ctx, STONE, STONE_PAL, -52, -30, 104, 30);
      for (let x = -52; x < 52; x += 10) rect(ctx, x, -36, 6, 6, '#c4bcdc');
      // The gate: a rounded wooden door with iron bands and Dedede's star.
      rect(ctx, -20, -24, 40, 24, '#4a2a18');
      circle(ctx, 0, -24, 20, '#4a2a18');
      rect(ctx, -18, -24, 36, 24, '#8a5428');
      circle(ctx, 0, -24, 18, '#8a5428');
      for (const x of [-12, -4, 4, 12]) rect(ctx, x, -40, 1, 40, '#6a3e1c');
      rect(ctx, -18, -30, 36, 2, '#58586a');
      rect(ctx, -18, -12, 36, 2, '#58586a');
      circle(ctx, 0, -28, 7, '#f0c030');
      star(ctx, 0, -28, 5, '#e84070');
      // The two gate towers (their tops are the soft platforms).
      for (const p of this.platforms) {
        if (!p.soft || p.star) continue;
        tileSprite(ctx, STONE, TOWER_PAL, p.x + 4, p.y + 4, p.w - 8, -p.y - 4);
        rect(ctx, p.x, p.y, p.w, 4, '#e8e2f4');
        rect(ctx, p.x, p.y + 4, p.w, 1, '#6c6488');
        for (let x = p.x; x < p.x + p.w; x += 12) rect(ctx, x, p.y - 5, 7, 5, '#e8e2f4');
        // A banner with a star on each tower.
        const bx = p.x + p.w / 2 - 6;
        rect(ctx, bx, p.y + 9, 12, 18, '#d83868');
        rect(ctx, bx, p.y + 9, 12, 2, '#f0c030');
        star(ctx, bx + 6, p.y + 18, 4, '#ffe060');
      }
      // The floor: pale stone with a checkered top edge, darker foundations below.
      tileSprite(ctx, STONE, STONE_PAL, -120, 5, 240, 85);
      rect(ctx, -120, 0, 240, 5, '#f0e8ff');
      for (let x = -120; x < 120; x += 8) rect(ctx, x, 0, 4, 5, '#ffc8e0');
      rect(ctx, -120, 5, 240, 1, '#6c6488');
      // The Warp Star and its sparkly trail.
      const ws = this.platforms.find(p => p.star);
      if (ws) {
        const cx = ws.x + ws.w / 2, cy = ws.y + 6;
        for (let k = 1; k <= 4; k++) {
          const tx = cx - Math.cos(t / 150) * k * 6, ty = cy + 2 - Math.cos(t / 75) * k * 2;
          circle(ctx, tx, ty, 3 - k * 0.5, ['#ff80b0', '#ffd040', '#80e0ff', '#a0ff90'][k - 1]);
        }
        star(ctx, cx, cy, 13, '#8a5a10');
        star(ctx, cx, cy, 11.5, '#ffd83c');
        star(ctx, cx - 1, cy - 1, 6, '#fff4a8');
        rect(ctx, cx - 3, cy - 3, 1, 3, '#2a1418');
        rect(ctx, cx + 2, cy - 3, 1, 3, '#2a1418');
      }
      // Gordo and its warning.
      const g = this.gordo;
      if (g && g.warn > 0) {
        if (Math.floor(g.warn / 6) % 2) pxText(ctx, '!', g.x - 4, -120, 12, { color: '#ff3060', shadow: '#000' });
      } else if (g) {
        drawGordo(ctx, g.x, g.y, t);
      }
    },
  });
})();
