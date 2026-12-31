/* =====================================================================
   stages/secret-lab.js: TEST TUBE'S LAB (Test Tube's home stage, from
   Inanimate Insanity).

   Her secret underground laboratory, where she builds her inventions:
   a steel floor, two lab benches to stand on, and a glass transport
   tube in the middle whose lift platform rides up and down. Behind
   everything are pipes, shelves of bottles and blinking computers.
   Hazard: the bubbling potion vat on the left side bursts now and then.
   It warns you first (it bubbles hard and a "!" flashes), then a
   fountain of green potion splashes anyone standing near it.
   Everything is inside (() => { ... })() so its names stay private.
   ===================================================================== */
(() => {
  const VAT_WAIT = [900, 1500];   // frames between bursts (15 to 25 s)
  const VAT_WARN = 90;            // 1.5 s of warning
  const VAT_BURST = 40;           // how long the fountain lasts
  const VAT_X = -104;             // the middle of the vat
  const VAT_REACH = 30;           // how far to each side the splash reaches

  // The lift platform rides between these heights (y gets smaller going up).
  const LIFT_MID = -86, LIFT_RANGE = 26, LIFT_PERIOD = 360;   // one trip up and down every 6 s

  const FLOOR = ['oooooooooooooooo', 'sSSSSSSosSSSSSSo', 'sSSSSSSosSSSSSSo', 'sSSSSSSosSSSSSSo', 'oooooooooooooooo',
    'SSSSoSSSSSSSoSSS', 'SSSSoSSSSSSSoSSS', 'SSSSoSSSSSSSoSSS'];
  const FLOOR_PAL = { o: '#22262e', s: '#7a8494', S: '#5a6272' };

  addStage({
    id: 'secretlab', name: "Test Tube's Lab", series: 'Inanimate Insanity', fighter: 'testtube',
    platforms: [
      { x: -124, y: 0, w: 248, h: 90, ledge: true },
      { x: -96, y: -44, w: 50, soft: true },    // left lab bench
      { x: 46, y: -44, w: 50, soft: true },     // right lab bench
      { x: -18, y: LIFT_MID, w: 36, soft: true, lift: true },   // the transport-tube lift
    ],
    blast: { l: -330, r: 330, t: -300, b: 210 },
    cam: { l: -250, r: 250, t: -210, b: 110 },
    spawns: [[-60, 0], [60, 0], [-25, 0], [25, 0]],
    respawn: [0, -140],
    music: {
      // An ORIGINAL tune in the style of Inanimate Insanity's quirky, upbeat
      // background music, for a mischievous little lab: bouncy A minor with a
      // "mad scientist" E major chord at the end of each phrase, plucky
      // square lead over an octave-hopping bass. The melody isn't from the show.
      bpm: 128, leadWave: 'square', bassWave: 'triangle', vol: 0.7,
      lead:
        'A4 . C5 E5 . D5 C5 . A4 - - . F4 . A4 . G4 . C5 E5 . G5 E5 . D5 - B4 . G#4 . B4 . ' +
        'C5 . E5 A5 . G5 E5 . F5 - E5 . C5 . A4 . D5 . F5 D5 . C5 B4 . G#4 - - - E4 . . . ' +
        'E5 . . E5 D5 . C5 . C5 . A4 . C5 D5 . . E5 . . E5 G5 . E5 . D5 - - . B4 . . . ' +
        'A4 . B4 C5 . D5 E5 . F5 . E5 . D5 . C5 . B4 . C5 . D5 . G#4 . A4 - - - . . . .',
      bass:
        'A2 . A3 . A2 . E3 . F2 . F3 . F2 . C3 . C3 . C4 . C3 . G3 . E2 . E3 . E2 . B2 . ' +
        'A2 . A3 . A2 . E3 . F2 . F3 . F2 . C3 . D3 . D4 . D3 . A3 . E2 . E3 . G#2 . B2 . ' +
        'A2 . A3 . A2 . E3 . F2 . F3 . F2 . C3 . C3 . C4 . C3 . G3 . G2 . G3 . G2 . D3 . ' +
        'A2 . A3 . A2 . E3 . F2 . F3 . F2 . C3 . E2 . E3 . E2 . G#2 . A2 . E3 . A2 . . .',
      drums: 'k . h . s . h h k . h k s . h . k . h . s . h h k . h . s h s s',
    },

    start() {
      this.vat = { next: randInt(VAT_WAIT[0], VAT_WAIT[1]), warn: 0, burst: 0, hit: new Set() };
      const lift = this.platforms.find(p => p.lift);
      lift.y = LIFT_MID;
    },

    update(t) {
      // The lift rides up and down smoothly (a sine wave). The engine carries
      // anyone standing on it, because we change p.y here.
      const lift = this.platforms.find(p => p.lift);
      lift.y = Math.round((LIFT_MID + Math.sin((t / LIFT_PERIOD) * Math.PI * 2) * LIFT_RANGE) * 4) / 4;

      const v = this.vat;
      if (!v) return;
      if (v.burst > 0) {
        v.burst--;
        // Splash everyone near the vat once per burst.
        for (const f of G.fighters) {
          if (f.state === 'dead' || v.hit.has(f.uid)) continue;
          if (Math.abs(f.x - VAT_X) < VAT_REACH + f.w / 2 && f.y > -70 && f.y - f.h < 4) {
            v.hit.add(f.uid);
            if (hitFighter(f, { dmg: 7, ang: 80, bkb: 45, kbg: 40 }, VAT_X, null) === 'hit') {
              spawnFx('poison', f.x, f.y - f.h, {});
              sfx.play('pop');
            }
          }
        }
        if (v.burst === 0) v.next = t + randInt(VAT_WAIT[0], VAT_WAIT[1]);
      } else if (v.warn > 0) {
        v.warn--;
        if (v.warn % 20 === 0) sfx.play('charge');
        if (v.warn === 0) { v.burst = VAT_BURST; v.hit = new Set(); sfx.play('explode'); shake(3); }
      } else if (t >= v.next) {
        v.warn = VAT_WARN;
      }
    },

    // The back wall, pipes, shelves and computers, in screen pixels. The wall
    // is drawn once into a hidden canvas (layerCanvas) because it never changes.
    drawBack(ctx, cam, t) {
      const wall = layerCanvas('secretlab-wall', VIEW_W, VIEW_H, c => {
        const g = c.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#0e1a24');
        g.addColorStop(1, '#1c3038');
        c.fillStyle = g;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
        // Wall panels.
        c.fillStyle = '#16262e';
        for (let x = 0; x < VIEW_W; x += 32) c.fillRect(x, 0, 1, VIEW_H);
        for (let y = 20; y < VIEW_H; y += 48) c.fillRect(0, y, VIEW_W, 1);
      });
      ctx.drawImage(wall, 0, 0);
      const py = (cam.y + 50) * 0.15;
      // Far pipes (scroll slowly: parallax).
      const fx = -cam.x * 0.15;
      for (const [y, col, hi] of [[28, '#2c4a52', '#4a7078'], [60, '#4a3a2c', '#7a6048']]) {
        rect(ctx, 0, y - py, VIEW_W, 6, col);
        rect(ctx, 0, y + 1 - py, VIEW_W, 1, hi);
        for (let k = 0; k < 6; k++) {
          const x = ((k * 83 + fx) % 480 + 480) % 480 - 40;
          rect(ctx, x, y - 2 - py, 4, 10, '#1c2a30');   // pipe joints
        }
      }
      // Shelves with bottles, and computers with blinking lights (nearer).
      const nx = -cam.x * 0.3;
      const bottle = ['#a24ee0', '#3ad040', '#3a8cff', '#ff4030', '#ffb830'];
      for (let k = -1; k < 6; k++) {
        const x = Math.round(nx + k * 96), y = Math.round(84 - py * 1.5);
        // Shelf with bottles.
        rect(ctx, x, y, 44, 3, '#5a4030');
        for (let b = 0; b < 5; b++) {
          const bx = x + 3 + b * 8, h = 6 + ((k + b) % 3) * 2;
          rect(ctx, bx, y - h, 5, h, '#9cc4d4');
          rect(ctx, bx + 1, y - h + 3, 3, h - 3, bottle[(k * 3 + b + 10) % 5]);
        }
        // A computer.
        const cx = x + 54;
        rect(ctx, cx, y - 26, 30, 22, '#202830');
        rect(ctx, cx + 2, y - 24, 26, 15, '#0a2a1c');
        // A wiggly readout line on its screen.
        for (let s = 0; s < 24; s += 2) rect(ctx, cx + 3 + s, y - 17 + Math.round(Math.sin((s + t * 0.2 + k * 5) / 3) * 3), 2, 1, '#40ff90');
        for (let s = 0; s < 4; s++) rect(ctx, cx + 4 + s * 6, y - 7, 3, 2, (t / 15 + s + k) % 4 < 1 ? '#ff4030' : '#40ff90');
      }
    },

    drawStage(ctx, t) {
      // The transport tube: glass walls from the ceiling down to the floor,
      // drawn first so the lift platform appears inside it.
      ctx.save();
      ctx.globalAlpha = 0.25;
      rect(ctx, -22, -220, 44, 220, '#9ce8ff');
      ctx.globalAlpha = 0.6;
      rect(ctx, -22, -220, 2, 220, '#cff4ff');
      rect(ctx, 20, -220, 2, 220, '#cff4ff');
      rect(ctx, -15, -220, 1, 220, '#ffffff');
      ctx.restore();
      rect(ctx, -26, -4, 52, 4, '#3a4450');      // the tube's base ring
      rect(ctx, -26, -4, 52, 1, '#7a8494');

      // The floor: steel tiles with a yellow-and-black safety stripe on top.
      tileSprite(ctx, FLOOR, FLOOR_PAL, -124, 3, 248, 87);
      for (let x = -124; x < 124; x += 8) {
        rect(ctx, x, 0, 4, 3, '#ffcc20');
        rect(ctx, x + 4, 0, 4, 3, '#22262e');
      }

      // Lab benches: a steel top with legs and some glassware on it.
      for (const p of this.platforms) {
        if (!p.soft || p.lift) continue;
        rect(ctx, p.x + 4, p.y + 4, 3, 40, '#3a4450');
        rect(ctx, p.x + p.w - 7, p.y + 4, 3, 40, '#3a4450');
        rect(ctx, p.x, p.y, p.w, 5, '#22262e');
        rect(ctx, p.x + 1, p.y + 1, p.w - 2, 2, '#a8b4c4');
        // A beaker and a flask on top (behind the fighters' feet).
        const bx = p.x + (p.x < 0 ? 8 : p.w - 16);
        rect(ctx, bx, p.y - 8, 7, 8, '#9cc4d4');
        rect(ctx, bx + 1, p.y - 4, 5, 4, p.x < 0 ? '#3ad040' : '#3a8cff');
        circle(ctx, bx + 20 * (p.x < 0 ? 1 : -1) + 3, p.y - 4, 4, '#9cc4d4');
        circle(ctx, bx + 20 * (p.x < 0 ? 1 : -1) + 3, p.y - 3, 3, '#ff4030');
      }

      // The lift: a metal disc with lights, and the cable above it.
      const lift = this.platforms.find(p => p.lift);
      rect(ctx, -1, -220, 2, lift.y + 220, '#3a4450');
      rect(ctx, lift.x, lift.y, lift.w, 5, '#22262e');
      rect(ctx, lift.x + 1, lift.y + 1, lift.w - 2, 2, '#c0ccd8');
      for (let k = 0; k < 4; k++) rect(ctx, lift.x + 5 + k * 8, lift.y + 3, 2, 1, (t / 10 + k) % 4 < 2 ? '#40ff90' : '#1a6a40');

      // The potion vat (scenery you can walk through), with its bubbles.
      const v = this.vat || { warn: 0, burst: 0 };
      const vx = VAT_X - 14, vy = -22;
      rect(ctx, vx - 1, vy - 1, 30, 23, '#22262e');
      rect(ctx, vx, vy, 28, 22, '#5a6272');
      rect(ctx, vx + 2, vy + 2, 24, 4, '#7a8494');
      rect(ctx, vx + 2, vy + 6, 24, 2, '#3ad43a');
      const busy = v.warn > 0 ? 3 : 1;   // bubbles faster while it's about to burst
      for (let k = 0; k < 4; k++) {
        const ph = (t * busy + k * 13) % 26;
        circle(ctx, vx + 5 + k * 6, vy + 4 - ph * 0.5, 1.5 + (ph % 3) * 0.3, ph % 2 ? '#9af59a' : '#3ad43a');
      }
      rect(ctx, vx + 3, vy + 10, 22, 2, '#3a4450');
      rect(ctx, vx + 3, vy + 16, 22, 2, '#3a4450');
      if (v.warn > 0 && Math.floor(v.warn / 8) % 2) pxText(ctx, '!', VAT_X - 4, vy - 24, 12, { color: '#ff3030', shadow: '#000' });
    },

    // The fountain is drawn over the fighters so it looks like it splashes them.
    drawFront(ctx, t) {
      const v = this.vat;
      if (!v || v.burst <= 0) return;
      const k = 1 - v.burst / VAT_BURST;               // 0 at the start of the burst, 1 at the end
      const h = 70 * Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5) * (1 - k * 0.6);
      ctx.save();
      ctx.globalAlpha = 0.85;
      rect(ctx, VAT_X - 6, -22 - h, 12, h, '#3ad43a');
      rect(ctx, VAT_X - 3, -22 - h, 4, h, '#e4b8ff');
      for (let j = 0; j < 8; j++) {
        const a = j * 0.8 + t * 0.1, d = VAT_REACH * k;
        circle(ctx, VAT_X + Math.cos(a) * d, -22 - h + Math.abs(Math.sin(a)) * h * 0.8, 3, j % 2 ? '#9af59a' : '#3ad43a');
      }
      ctx.restore();
    },
  });
})();
