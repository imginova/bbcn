/* =====================================================================
   stages/route-206.js: ROUTE 206 (Gliscor's home stage).

   Route 206 in Sinnoh (Pokemon Diamond, Pearl and Platinum), where wild
   Gligar live: the long Cycling Road bridge at night, with railings along
   both sides, two sign gantries to stand on, rocky hills and the cliff with
   the mouth of Wayward Cave behind, and a sky full of stars.

   Hazard: now and then a SANDSTORM blows through. "SANDSTORM!" flashes
   first; then for 5 seconds sand streams sideways, nudging anyone in the
   air and chipping 1% off everyone now and then. Gliscor is part Ground
   type, so (like in the Pokemon games) the sand never hurts it; it still
   gets pushed.
   ===================================================================== */
(() => {
  const STORM_WAIT = [1500, 2400];   // frames between storms (25 to 40 s)
  const STORM_WARN = 120;            // frames of warning
  const STORM_LEN = 300;             // frames the sand blows (5 s)
  const STORM_PUSH = 0.05;           // sideways push per frame on fighters in the air
  const STORM_CHIP = 90;             // a 1% chip every this many frames

  // Stars: fixed spots made from a simple formula, so they don't jump around.
  const STARS = Array.from({ length: 70 }, (_, k) => ({
    x: (k * 137.5) % VIEW_W, y: (k * 59.3) % 120, big: k % 9 === 0, tw: k % 5,
  }));

  addStage({
    id: 'route206', name: 'Route 206', series: 'Pokemon', fighter: 'gliscor',
    platforms: [
      { x: -150, y: 0, w: 300, h: 22, ledge: true },     // the bridge deck
      { x: -104, y: -46, w: 54, soft: true },             // left sign gantry
      { x: 50, y: -46, w: 54, soft: true },               // right sign gantry
    ],
    blast: { l: -350, r: 350, t: -300, b: 220 },
    cam: { l: -270, r: 270, t: -210, b: 120 },
    spawns: [[-70, 0], [70, 0], [-30, 0], [30, 0]],
    respawn: [0, -130],
    music: {
      // An ORIGINAL tune in the style of the Sinnoh route music of the Pokemon
      // games (a bright, hopeful major-key march with a steady bouncing bass),
      // but the melody itself isn't from any Pokemon game.
      // Chords, one bar each: D Bm G A | D F#m G A.
      bpm: 132, leadWave: 'square', bassWave: 'triangle', vol: 0.7,
      lead: 'F#4 . A4 . D5 - C#5 . B4 . . F#4 B4 - D5 . D5 - B4 . G4 . A4 B4 C#5 - - . E4 . . . ' +
            'A4 . D5 . F#5 - E5 D5 C#5 - A4 . F#4 . A4 . B4 . D5 . G5 - F#5 E5 E5 - - - . . . . ' +
            'D5 . . A4 F#4 . A4 . B4 - D5 . . . C#5 B4 G4 . B4 . D5 - B4 . A4 - - . C#5 . E5 . ' +
            'F#5 - E5 . D5 . A4 . F#4 - A4 . C#5 - . . B4 . G4 . D5 - C#5 B4 A4 - - - - . . .',
      bass: 'D3 . A3 . D4 . A3 . B2 . F#3 . B3 . F#3 . G2 . D3 . G3 . D3 . A2 . E3 . A3 . C#4 . ' +
            'D3 . A3 . D4 . A3 . F#2 . C#3 . F#3 . C#3 . G2 . D3 . G3 . D3 . A2 . E3 . A3 . E3 .',
      drums: 'k . h . s . h k k . h . s . h h',
    },

    start() { this.storm = null; this.stormNext = randInt(STORM_WAIT[0], STORM_WAIT[1]); this.sand = []; },

    update(t) {
      if (!this.storm && t >= this.stormNext) this.storm = { warn: STORM_WARN, left: STORM_LEN, dir: Math.random() < 0.5 ? 1 : -1 };
      const s = this.storm;
      if (!s) return;
      if (s.warn > 0) { s.warn--; return; }
      s.left--;
      for (const f of G.fighters) {
        if (f.state === 'dead' || f.state === 'respawn') continue;
        // Only fighters in the air get pushed (feet on the deck hold you in place).
        if (!f.ground && f.state !== 'ledge') f.vx += s.dir * STORM_PUSH;
        // The chip: Gliscor is part Ground type, so like in the Pokemon games it is a desert creature and takes no sand damage.
        if (s.left % STORM_CHIP === 0 && f.def.id !== 'gliscor' && f.invuln <= 0 && f.intang <= 0) {
          f.dmg = Math.min(999, f.dmg + 1);
          f.flash = 4;
          spawnFx('dust', f.x, f.y - f.h / 2, { size: 0.6 });
        }
      }
      if (s.left <= 0) { this.storm = null; this.stormNext = t + randInt(STORM_WAIT[0], STORM_WAIT[1]); }
    },

    // The night sky, the moon, mesas and the cave cliff, in screen pixels.
    // Farther things scroll slower (parallax).
    drawBack(ctx, cam, t) {
      const sky = layerCanvas('canyon-sky', VIEW_W, VIEW_H, c => {
        const g = c.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#0a0c28');
        g.addColorStop(0.6, '#24234e');
        g.addColorStop(1, '#4a3050');
        c.fillStyle = g;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
      });
      ctx.drawImage(sky, 0, 0);
      // Stars, some twinkling.
      for (const st of STARS) {
        const on = (Math.floor(t / 20) + st.tw) % 5 !== 0;
        const x = ((st.x - cam.x * 0.03) % VIEW_W + VIEW_W) % VIEW_W;
        rect(ctx, x, st.y, st.big ? 2 : 1, st.big ? 2 : 1, on ? '#ffffff' : '#8890c0');
      }
      // The moon.
      const mx = 300 - cam.x * 0.05, my = 34;
      circle(ctx, mx, my, 15, '#f4ecc8');
      circle(ctx, mx + 4, my - 3, 3, '#ddd2a8');
      circle(ctx, mx - 5, my + 5, 2, '#ddd2a8');
      // Far mesas: flat-topped silhouettes.
      const fx = -cam.x * 0.1, fy = 120 - (cam.y + 50) * 0.1;
      for (let k = -1; k < 6; k++) {
        const x = ((fx + k * 110) % 660 + 660) % 660 - 110;
        rect(ctx, x, fy - 18, 60, 120, '#2a1e3c');
        rect(ctx, x + 6, fy - 24, 40, 8, '#2a1e3c');
        rect(ctx, x + 6, fy - 24, 40, 1, '#4a3a5c');
      }
      // A nearer cliff with a cave mouth.
      const cx = 60 - cam.x * 0.25, cy = 110 - (cam.y + 50) * 0.2;
      rect(ctx, cx - 40, cy - 20, 130, 160, '#3a2630');
      rect(ctx, cx - 30, cy - 30, 100, 12, '#3a2630');
      rect(ctx, cx - 30, cy - 30, 100, 2, '#5e3e44');
      circle(ctx, cx + 22, cy + 18, 16, '#0c0810');
      rect(ctx, cx + 6, cy + 18, 32, 22, '#0c0810');
      // The canyon far below, fading into the dark.
      const by = VIEW_H - 30 - (cam.y + 50) * 0.3;
      rect(ctx, 0, by, VIEW_W, VIEW_H, '#1a1020');
      rect(ctx, 0, by, VIEW_W, 1, '#3a2430');
    },

    drawStage(ctx, t) {
      // Pillars down into the canyon.
      for (const x of [-120, -40, 40, 120]) {
        rect(ctx, x - 6, 22, 12, 220, '#5a5060');
        rect(ctx, x - 6, 22, 3, 220, '#7a7080');
      }
      // Steel truss under the deck.
      rect(ctx, -150, 12, 300, 10, '#3e3848');
      for (let x = -150; x < 150; x += 20) {
        ctx.strokeStyle = '#6a6278';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 13); ctx.lineTo(x + 10, 21); ctx.lineTo(x + 20, 13);
        ctx.stroke();
      }
      // The deck: road surface with a dashed cycling-lane line.
      rect(ctx, -150, 0, 300, 12, '#4a4656');
      rect(ctx, -150, 0, 300, 2, '#8a8698');
      for (let x = -146; x < 150; x += 16) rect(ctx, x, 6, 8, 1, '#e8d890');
      rect(ctx, -150, 11, 300, 1, '#22202a');
      // Railings: posts and a top rail behind the fighters.
      for (let x = -146; x <= 146; x += 12) rect(ctx, x, -10, 2, 10, '#9a94a8');
      rect(ctx, -150, -11, 300, 2, '#c8c2d4');
      rect(ctx, -150, -5, 300, 1, '#7a7488');
      // Sign gantries: a beam on two thin legs, with a lamp that glows.
      for (const p of this.platforms) {
        if (!p.soft) continue;
        rect(ctx, p.x + 2, p.y, 3, -p.y, '#6a6478');
        rect(ctx, p.x + p.w - 5, p.y, 3, -p.y, '#6a6478');
        rect(ctx, p.x, p.y, p.w, 5, '#2e6a48');
        rect(ctx, p.x, p.y, p.w, 1, '#58a878');
        rect(ctx, p.x + 8, p.y + 2, p.w - 16, 1, '#e8f0e0');
        const glow = 0.25 + 0.05 * Math.sin(t / 30);
        ctx.save();
        ctx.globalAlpha = glow;
        circle(ctx, p.x + p.w / 2, p.y + 8, 10, '#ffe8a0');
        ctx.restore();
        rect(ctx, p.x + p.w / 2 - 2, p.y + 5, 4, 2, '#fff4c0');
      }
      // The warning before a sandstorm.
      const s = this.storm;
      if (s && s.warn > 0 && Math.floor(s.warn / 8) % 2) {
        pxText(ctx, 'SANDSTORM!', 0, -120, 10, { align: 'center', color: '#ffcc66', shadow: '#5a2a10' });
      }
    },

    // The blowing sand, drawn over the fighters.
    drawFront(ctx, t) {
      const s = this.storm;
      if (!s || s.warn > STORM_WARN - 30) return;
      // A light haze during the warning, then the full storm.
      const strength = s.warn > 0 ? 0.3 : Math.min(1, s.left / 30, (STORM_LEN - s.left) / 30 + 0.2);
      ctx.save();
      ctx.globalAlpha = 0.18 * strength;
      rect(ctx, G.cam.x - 400, G.cam.y - 300, 800, 600, '#d8a860');
      ctx.globalAlpha = 0.8 * strength;
      for (let k = 0; k < 60; k++) {
        const y = G.cam.y - 130 + ((k * 47) % 260);
        const x = G.cam.x - 300 + (((k * 83) + t * (5 + (k % 3)) * s.dir) % 600 + 600) % 600;
        rect(ctx, x, y, 6 + (k % 3) * 2, 1, k % 2 ? '#f0d090' : '#c89850');
      }
      ctx.restore();
    },
  });
})();
