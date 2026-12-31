/* =====================================================================
   stages/roys-lair.js: ROY'S LAIR (Giggle's home stage, DiEM Archive).

   A demon hangout: a dark red and purple stone room with candles, a
   fireplace full of flames, a velvet couch and a neon sign. The floor
   is one big stage with two floating cushions at the sides, and above
   them a ROULETTE WHEEL that spins and floats around in a slow circle.
   You can stand on it and it carries you (the engine does that for any
   platform whose x / y change in update()).
   No hazard: the moving wheel is the stage's trick.
   Everything is inside (() => { ... })() so its names stay private.
   ===================================================================== */
(() => {
  // The roulette wheel's path: a flat circle around this point.
  const WHEEL_CX = 0, WHEEL_CY = -92;
  const WHEEL_RX = 36, WHEEL_RY = 12;   // how far it swings sideways and up/down
  const WHEEL_SPEED = 0.012;            // radians per frame (about 9 seconds per lap)
  const WHEEL_W = 48;

  // Dark stone bricks for the floor and walls.
  const STONE = ['oooooooooooo', 'bBBBBBoBBBBB', 'bBBBBBobBBBB', 'oooooooooooo', 'BBoBBBBBBoBB', 'BBobBBBBBobB'];
  const STONE_PAL = { o: '#1a0810', b: '#4a1c2c', B: '#3a1424' };
  const WALL_PAL = { o: '#12060c', b: '#2c0e1c', B: '#240a16' };

  // A candle with a flickering flame at (x, y) = the bottom of the candle.
  function candle(ctx, x, y, h, t, seed) {
    rect(ctx, x - 1, y - h, 3, h, '#e8dcc0');
    rect(ctx, x + 1, y - h, 1, h, '#b8a888');
    rect(ctx, x - 2, y - 1, 5, 1, '#80684a');
    const fl = Math.sin(t / 5 + seed) > 0.3 ? 1 : 0;   // the flame jumps a pixel now and then
    rect(ctx, x - 1, y - h - 4 - fl, 3, 3 + fl, '#ff8020');
    rect(ctx, x, y - h - 3 - fl, 1, 2, '#ffe060');
  }

  // A soft round glow (bright in the middle, fading to nothing at the edge).
  // A "radial gradient" does the fading, so it doesn't look like a flat disc.
  function glow(ctx, x, y, r, rgb, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  addStage({
    id: 'roylair', name: "Roy's Lair", series: 'DiEM Archive', fighter: 'giggle',
    platforms: [
      { x: -120, y: 0, w: 240, h: 80, ledge: true },
      { x: -96, y: -44, w: 44, soft: true },
      { x: 52, y: -44, w: 44, soft: true },
      { x: WHEEL_CX - WHEEL_W / 2 + WHEEL_RX, y: WHEEL_CY, w: WHEEL_W, soft: true, wheel: true },
    ],
    blast: { l: -330, r: 330, t: -300, b: 210 },
    cam: { l: -250, r: 250, t: -210, b: 110 },
    spawns: [[-70, 0], [70, 0], [-30, 0], [30, 0]],
    respawn: [0, -140],
    music: {
      // An ORIGINAL spooky lounge loop in A minor (with a G# for a devilish
      // edge), like a casino band playing in a haunted basement: walking
      // triangle bass, a soft triangle lead that rests often, brushed drums.
      // Chords: Am F Dm E / Am F G E.
      bpm: 116, leadWave: 'triangle', bassWave: 'triangle', vol: 0.7,
      lead: 'A4 . C5 E5 - . D5 C5 A4 - - . F4 A4 C5 . D5 . F5 E5 D5 . C5 A4 G#4 - - - B4 . E4 . ' +
            'A4 . E5 - D5 C5 B4 A4 C5 - A4 . F4 . A4 C5 B4 - D5 . G4 . B4 D5 E5 - - . D5 C5 B4 G#4',
      bass: 'A2 . E3 . A2 . C3 E3 F2 . C3 . F2 . A2 C3 D3 . A2 . D3 . F3 A2 E2 . B2 . E2 . G#2 B2 ' +
            'A2 . E3 . A2 . C3 E3 F2 . C3 . F2 . A2 C3 G2 . D3 . G2 . B2 D3 E2 . B2 . E2 G#2 B2 E3',
      drums: 'k . h . s . h h k . h k s . h .',
    },

    start() {
      // Back to the start of its circle at the beginning of every fight.
      this.spin = 0;
      this.update(0);
    },

    update(t) {
      const p = this.platforms[3];
      const a = t * WHEEL_SPEED;
      p.x = WHEEL_CX + Math.cos(a) * WHEEL_RX - WHEEL_W / 2;
      p.y = WHEEL_CY + Math.sin(a) * WHEEL_RY;
      this.spin = t * 0.05;   // the wheel's own turning (just for looks)
    },

    // The room, in screen pixels: far wall, fireplace, couch, sign, candles.
    // Far things scroll slower than the stage (parallax).
    drawBack(ctx, cam, t) {
      const sky = layerCanvas('roylair-back', VIEW_W, VIEW_H, c => {
        const g = c.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#12040e');
        g.addColorStop(0.6, '#2c0a1e');
        g.addColorStop(1, '#4a0e1c');
        c.fillStyle = g;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
      });
      ctx.drawImage(sky, 0, 0);
      const cy = cam.y || 0;
      // The far wall of bricks.
      const wx = -cam.x * 0.2, wy = 30 - (cy + 50) * 0.15;
      tileSprite(ctx, STONE, WALL_PAL, ((wx % 12) + 12) % 12 - 12, wy, VIEW_W + 24, VIEW_H);
      ctx.save();
      ctx.globalAlpha = 0.45;
      rect(ctx, 0, 0, VIEW_W, VIEW_H, '#12040e');
      ctx.restore();

      // The fireplace in the middle of the wall, with dancing flames.
      const fx = VIEW_W / 2 - cam.x * 0.3, fy = VIEW_H - 68 - (cy + 50) * 0.2;
      rect(ctx, fx - 38, fy - 44, 76, 50, '#3a2028');
      rect(ctx, fx - 42, fy - 48, 84, 6, '#5a3038');
      rect(ctx, fx - 26, fy - 30, 52, 36, '#0a0206');
      for (let k = 0; k < 7; k++) {
        const h = 12 + Math.abs(Math.sin(t / 7 + k * 1.7)) * 14;
        rect(ctx, fx - 22 + k * 7, fy + 6 - h, 6, h, '#e03010');
        rect(ctx, fx - 21 + k * 7, fy + 6 - h * 0.6, 4, h * 0.6, '#ff9020');
        rect(ctx, fx - 20 + k * 7, fy + 6 - h * 0.3, 2, h * 0.3, '#ffe060');
      }
      // A glow from the fire.
      glow(ctx, fx, fy - 10, 80, '255,80,32', 0.3 + 0.06 * Math.sin(t / 6));

      // The neon sign high on the wall, above where the wheel floats (it flickers off now and then).
      const on = (t % 300) < 280 || (t % 8) < 4;
      if (on) {
        pxText(ctx, "ROY'S", fx, fy - 116, 12, { align: 'center', color: '#ff50c0', shadow: '#600040' });
      } else {
        pxText(ctx, "ROY'S", fx, fy - 116, 12, { align: 'center', color: '#401030' });
      }

      // Two velvet couches, closer (faster parallax).
      const cx = -cam.x * 0.4;
      for (const side of [-1, 1]) {
        const x = VIEW_W / 2 + side * 130 + cx, y = VIEW_H - 62 - (cy + 50) * 0.3;
        rect(ctx, x - 34, y - 22, 68, 14, '#5a1a6a');   // back rest
        rect(ctx, x - 34, y - 22, 68, 2, '#7a2a8a');
        rect(ctx, x - 38, y - 12, 76, 12, '#4a1258');   // seat
        rect(ctx, x - 40, y - 18, 8, 18, '#6a2078');    // arms
        rect(ctx, x + 32, y - 18, 8, 18, '#6a2078');
        rect(ctx, x - 2, y - 12, 1, 10, '#2c0838');     // cushion seam
        rect(ctx, x - 36, y, 4, 4, '#2a1008');          // legs
        rect(ctx, x + 32, y, 4, 4, '#2a1008');
      }

      // Wall candles in sconces.
      for (let k = 0; k < 6; k++) {
        const x = ((k * 70 - cam.x * 0.3) % 420 + 420) % 420 - 18, y = 70 - (cy + 50) * 0.2;
        rect(ctx, x - 4, y, 9, 2, '#6a5030');
        candle(ctx, x, y, 7, t, k);
        glow(ctx, x, y - 10, 16, '255,160,64', 0.25);
      }
    },

    drawStage(ctx, t) {
      // The floor: dark stone with a red carpet on top.
      tileSprite(ctx, STONE, STONE_PAL, -120, 4, 240, 76);
      rect(ctx, -120, 0, 240, 5, '#8a1428');
      rect(ctx, -120, 0, 240, 1, '#c03048');
      for (let x = -116; x < 120; x += 10) rect(ctx, x, 2, 4, 1, '#d8a030');   // gold trim
      rect(ctx, -120, 5, 240, 2, '#2a0810');
      // Candles at the two ends of the floor.
      for (const x of [-114, -106, 106, 114]) candle(ctx, x, 0, x % 4 ? 6 : 9, t, x);

      // The side cushions: floating velvet pillows with gold tassels.
      for (const p of this.platforms) {
        if (!p.soft || p.wheel) continue;
        rect(ctx, p.x, p.y, p.w, 7, '#6a2078');
        rect(ctx, p.x, p.y, p.w, 2, '#9a40a8');
        rect(ctx, p.x + 2, p.y + 7, p.w - 4, 1, '#3a0c48');
        rect(ctx, p.x - 1, p.y + 2, 2, 5, '#d8a030');
        rect(ctx, p.x + p.w - 1, p.y + 2, 2, 5, '#d8a030');
      }

      // The roulette wheel: a flat disc of red and black pockets that turns,
      // with a gold rim and a glow of demon magic under it (it floats).
      const p = this.platforms[3];
      const mx = p.x + p.w / 2, top = p.y;
      glow(ctx, mx, top + 12, 18, '176,64,255', 0.5 + 0.15 * Math.sin(t / 8));
      rect(ctx, mx - 24, top + 5, 48, 5, '#5a3a08');     // the side of the disc
      rect(ctx, mx - 24, top + 5, 48, 1, '#d8a030');
      ctx.save();
      ctx.translate(mx, top + 5);
      ctx.scale(1, 0.24);
      const N = 16, spin = this.spin || 0;
      for (let k = 0; k < N; k++) {
        const a0 = spin + (k / N) * Math.PI * 2, a1 = spin + ((k + 1) / N) * Math.PI * 2;
        ctx.fillStyle = k === 0 ? '#20a040' : k % 2 ? '#c01828' : '#18141c';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 23, a0, a1);
        ctx.fill();
      }
      ctx.strokeStyle = '#d8a030';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
      circle(ctx, 0, 0, 6, '#d8a030');
      // The little white ball rolling the other way.
      circle(ctx, Math.cos(-spin * 1.7) * 18, Math.sin(-spin * 1.7) * 18, 2.5, '#ffffff');
      ctx.restore();
      rect(ctx, mx - 1, top - 1, 2, 5, '#f0c040');      // the spindle
    },
  });
})();
