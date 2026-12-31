/* =====================================================================
   stages/twins-room.js: THE TWINS' ROOM (Tan & Tanner's home stage).

   Tan and Tanner's bedroom, cut out like a doll's house so it floats in
   the dark: a wooden floor with a rug, a bed (a soft platform on the
   left), a desk with a gaming setup (a soft platform on the right), and
   a wall shelf (a soft platform high in the middle). Behind them are
   posters, a window at night and a colour-changing LED strip.

   Hazard: now and then a remote-control car zooms across the floor. It
   beeps and a "!" flashes at the edge first, so you can jump over it.
   Everything is inside (() => { ... })() so its names stay private.
   ===================================================================== */
(() => {
  // The RC car: waits, warns for 70 frames, then drives across the floor.
  const CAR_WAIT = [1500, 2400];   // frames between cars (25 to 40 s)
  const CAR_SPEED = 2.6;
  const FLOOR = { x: -136, w: 272 };

  // Wood planks for the floor's front edge.
  const PLANK = ['oooooooooooooooo', 'bBBBBBBbbBBBBBBb', 'bBBBBBBbbBBBBBBb', 'oooooooooooooooo', 'BBBbbBBBBBBBBbbB', 'BBBbbBBBBBBBBbbB'];
  const PLANK_PAL = { o: '#3a2210', b: '#9a6232', B: '#b87a40' };

  addStage({
    id: 'twinsroom', name: "The Twins' Room", series: 'DiEM Archive', fighter: 'tantanner',
    platforms: [
      { x: FLOOR.x, y: 0, w: FLOOR.w, h: 80, ledge: true },   // the floor
      { x: -116, y: -26, w: 64, soft: true },                // the bed
      { x: 52, y: -30, w: 60, soft: true },                  // the desk
      { x: -28, y: -72, w: 56, soft: true },                 // the wall shelf
    ],
    blast: { l: -350, r: 350, t: -300, b: 220 },
    cam: { l: -270, r: 270, t: -210, b: 120 },
    spawns: [[-60, 0], [60, 0], [-20, 0], [20, 0]],
    respawn: [0, -130],
    music: {
      // An ORIGINAL laid-back "bedroom lo-fi" loop, in the style of the chill
      // beats internet cartoons and TikToks use: slow swing tempo, soft
      // triangle waves, jazzy seventh chords (Fmaj7 - Em7 - Dm7 - G7, ending
      // on C) and a boom-bap drum pattern. No real tune is copied.
      bpm: 92, leadWave: 'triangle', bassWave: 'triangle', vol: 0.7,
      lead: 'A4 . C5 E5 - . D5 C5 B4 - - . G4 . A4 B4 C5 . A4 F4 - . A4 C5 D5 - - - . . . . ' +
            'E5 . D5 C5 - A4 . C5 D5 . B4 G4 - . E4 G4 F4 . A4 C5 D5 . C5 A4 G4 - - . . . . . ' +
            'C5 - . A4 C5 - E5 . D5 - . B4 G4 - - . A4 . F4 A4 C5 - . D5 B4 - - - . . G4 . ' +
            'E5 - D5 - C5 - A4 . B4 . G4 . B4 D5 - . C5 . A4 . F4 . A4 . G4 . E4 . C5 - - .',
      bass: 'F2 . F3 . C3 . A2 . E2 . E3 . B2 . G2 . D2 . D3 . A2 . F2 . G2 . G3 . D3 . B2 . ' +
            'F2 . F3 . C3 . A2 . E2 . E3 . B2 . G2 . D2 . D3 . A2 . F2 . C3 . G2 . C3 . E3 .',
      drums: 'k . h . s . h k . k h . s . h h',
    },

    start() { this.car = null; this.carNext = randInt(CAR_WAIT[0], CAR_WAIT[1]); },

    update(t) {
      if (!this.car && t >= this.carNext) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.car = { x: -dir * (FLOOR.w / 2 + 30), dir, warn: 70, hit: new Set() };
      }
      const c = this.car;
      if (!c) return;
      if (c.warn > 0) {
        // Beep beep! (two short beeps while it warns)
        if (c.warn === 70 || c.warn === 50) sfx.tone(1100, 0.08, { type: 'square', vol: 0.12 });
        c.warn--;
        return;
      }
      c.x += c.dir * CAR_SPEED;
      // It only hits fighters standing (or very low) on the floor.
      for (const f of G.fighters) {
        if (f.state === 'dead' || c.hit.has(f.uid)) continue;
        if (Math.abs(f.x - c.x) < 8 + f.w / 2 && f.y > -8 && f.y < 4) {
          c.hit.add(f.uid);
          if (hitFighter(f, { dmg: 7, ang: 70, bkb: 55, kbg: 45 }, c.x - c.dir * 20, null) === 'hit') {
            spawnFx('spark', c.x, -4, { size: 1.2 });
          }
        }
      }
      if (Math.abs(c.x) > FLOOR.w / 2 + 60) { this.car = null; this.carNext = t + randInt(CAR_WAIT[0], CAR_WAIT[1]); }
    },

    // The bedroom wall, in screen pixels. Things on the wall scroll a bit
    // slower than the floor (parallax), so the room has some depth.
    drawBack(ctx, cam, t) {
      const wall = layerCanvas('twinsroom-wall', VIEW_W, VIEW_H, c => {
        // Dark outside the room, then the wall with soft vertical stripes.
        c.fillStyle = '#12101c';
        c.fillRect(0, 0, VIEW_W, VIEW_H);
        c.fillStyle = '#3c4a7a';
        c.fillRect(0, 0, VIEW_W, VIEW_H);
        c.fillStyle = '#36436e';
        for (let x = 0; x < VIEW_W; x += 16) c.fillRect(x, 0, 8, VIEW_H);
      });
      ctx.drawImage(wall, 0, 0);
      const px = -cam.x * 0.3, py = -(cam.y + 50) * 0.3;
      // The window: night sky, a moon and twinkling stars.
      const wx = Math.round(VIEW_W / 2 - 34 + px), wy = Math.round(30 + py);
      rect(ctx, wx - 3, wy - 3, 74, 56, '#e8e0d0');
      rect(ctx, wx, wy, 68, 50, '#1a1a40');
      rect(ctx, wx, wy + 30, 68, 20, '#24224e');
      circle(ctx, wx + 50, wy + 14, 7, '#f8f0c0');
      circle(ctx, wx + 53, wy + 12, 6, '#1a1a40');
      for (let k = 0; k < 7; k++) {
        if ((Math.floor(t / 20) + k) % 5 === 0) continue;
        rect(ctx, wx + 6 + k * 9, wy + 5 + (k * 13) % 22, 1, 1, '#ffffff');
      }
      // City lights far away.
      for (let k = 0; k < 8; k++) rect(ctx, wx + 4 + k * 8, wy + 40 - (k % 3) * 4, 5, 10 + (k % 3) * 4, '#14142e');
      for (let k = 0; k < 6; k++) rect(ctx, wx + 6 + k * 10, wy + 43, 1, 1, '#ffd860');
      rect(ctx, wx + 33, wy, 2, 50, '#e8e0d0');
      rect(ctx, wx, wy + 24, 68, 2, '#e8e0d0');
      // Curtains.
      rect(ctx, wx - 10, wy - 6, 9, 62, '#7a3a6a');
      rect(ctx, wx + 69, wy - 6, 9, 62, '#7a3a6a');
      rect(ctx, wx - 10, wy - 6, 2, 62, '#5a2a4e');
      rect(ctx, wx + 76, wy - 6, 2, 62, '#5a2a4e');
      // Posters: "LOCK IN" on the left, a game poster on the right.
      const lx = Math.round(40 + px), ly = Math.round(44 + py);
      rect(ctx, lx, ly, 44, 56, '#101018');
      rect(ctx, lx + 2, ly + 2, 40, 52, '#f04848');
      pxText(ctx, 'LOCK', lx + 22, ly + 12, 8, { align: 'center', color: '#ffffff', shadow: '#600' });
      pxText(ctx, 'IN', lx + 22, ly + 24, 8, { align: 'center', color: '#ffffff', shadow: '#600' });
      rect(ctx, lx + 10, ly + 40, 24, 3, '#ffe060');
      const rx = Math.round(VIEW_W - 86 + px), ry = Math.round(40 + py);
      rect(ctx, rx, ry, 46, 60, '#101018');
      rect(ctx, rx + 2, ry + 2, 42, 56, '#2a2a5a');
      circle(ctx, rx + 23, ry + 24, 12, '#ff9a20');
      circle(ctx, rx + 23, ry + 24, 7, '#ffe060');
      rect(ctx, rx + 8, ry + 42, 30, 4, '#50e0a0');
      rect(ctx, rx + 12, ry + 49, 22, 3, '#50e0a0');
      // The LED strip along the top of the wall slowly changes colour.
      const hue = (t * 0.6) % 360;
      const ledY = Math.round(10 + py * 0.5);
      ctx.save();
      ctx.globalAlpha = 0.25;
      rect(ctx, 0, ledY, VIEW_W, 10, `hsl(${hue},90%,60%)`);
      ctx.restore();
      rect(ctx, 0, ledY + 3, VIEW_W, 2, `hsl(${hue},100%,72%)`);
    },

    drawStage(ctx, t) {
      // The floor: a wooden top, a rug, and plank boards on the cut edge.
      tileSprite(ctx, PLANK, PLANK_PAL, FLOOR.x, 5, FLOOR.w, 20);
      rect(ctx, FLOOR.x, 25, FLOOR.w, 55, '#2a1a10');
      rect(ctx, FLOOR.x, 25, FLOOR.w, 2, '#1a0e06');
      rect(ctx, FLOOR.x, 0, FLOOR.w, 5, '#c88a4c');
      rect(ctx, FLOOR.x, 0, FLOOR.w, 1, '#e8b070');
      rect(ctx, -60, 0, 120, 3, '#6a4ab0');
      for (let x = -58; x < 60; x += 8) rect(ctx, x, 1, 4, 1, '#9a7ae0');

      // The bed (left): legs, frame, mattress, two pillows (blue and pink,
      // one for each twin) and a blanket.
      const bed = this.platforms[1];
      rect(ctx, bed.x + 2, bed.y, 4, -bed.y, '#5a3418');
      rect(ctx, bed.x + bed.w - 6, bed.y, 4, -bed.y, '#5a3418');
      rect(ctx, bed.x, bed.y + 4, bed.w, 8, '#7a4a24');
      rect(ctx, bed.x - 4, bed.y - 14, 6, 26, '#7a4a24');
      rect(ctx, bed.x, bed.y, bed.w, 5, '#f0ece4');
      rect(ctx, bed.x + 20, bed.y - 1, bed.w - 20, 7, '#3a6cdc');
      rect(ctx, bed.x + 20, bed.y - 1, bed.w - 20, 1, '#6a9cff');
      rect(ctx, bed.x + 3, bed.y - 4, 8, 4, '#6a9cff');
      rect(ctx, bed.x + 11, bed.y - 4, 8, 4, '#f27ab4');

      // The desk (right): legs, top, a PC tower with RGB fans underneath,
      // and a monitor, keyboard and headphones on top.
      const desk = this.platforms[2];
      rect(ctx, desk.x + 2, desk.y, 3, -desk.y, '#2a2a30');
      rect(ctx, desk.x + desk.w - 5, desk.y, 3, -desk.y, '#2a2a30');
      rect(ctx, desk.x, desk.y, desk.w, 4, '#3a3a44');
      rect(ctx, desk.x, desk.y, desk.w, 1, '#6a6a78');
      const pcx = desk.x + desk.w - 22;
      rect(ctx, pcx, desk.y + 8, 14, desk.y * -1 - 8, '#18181e');
      const rgb = `hsl(${(t * 2) % 360},100%,60%)`;
      circle(ctx, pcx + 7, desk.y + 14, 3, rgb);
      circle(ctx, pcx + 7, desk.y + 22, 3, rgb);
      rect(ctx, desk.x + 14, desk.y - 22, 30, 18, '#101014');
      rect(ctx, desk.x + 16, desk.y - 20, 26, 14, '#2a8aff');
      rect(ctx, desk.x + 18, desk.y - 18, 10, 2, '#8ad0ff');
      rect(ctx, desk.x + 18, desk.y - 14, 18, 2, '#5ab0ff');
      rect(ctx, desk.x + 27, desk.y - 4, 4, 4, '#101014');
      rect(ctx, desk.x + 12, desk.y - 2, 22, 2, rgb);
      rect(ctx, desk.x + 4, desk.y - 6, 6, 6, '#e03050');
      // A gaming chair on the floor in front of the desk.
      rect(ctx, desk.x - 12, -24, 12, 16, '#e03050');
      rect(ctx, desk.x - 12, -24, 12, 2, '#101014');
      rect(ctx, desk.x - 14, -10, 16, 4, '#101014');
      rect(ctx, desk.x - 7, -6, 2, 6, '#101014');

      // The wall shelf (middle, high): brackets and the twins' stuff.
      const sh = this.platforms[3];
      rect(ctx, sh.x, sh.y, sh.w, 4, '#a87040');
      rect(ctx, sh.x, sh.y, sh.w, 1, '#d8a060');
      rect(ctx, sh.x + 6, sh.y + 4, 3, 8, '#5a3418');
      rect(ctx, sh.x + sh.w - 9, sh.y + 4, 3, 8, '#5a3418');
      rect(ctx, sh.x + 4, sh.y - 10, 3, 10, '#d04040');
      rect(ctx, sh.x + 7, sh.y - 12, 3, 12, '#4080d0');
      rect(ctx, sh.x + 10, sh.y - 9, 3, 9, '#40b060');
      rect(ctx, sh.x + 24, sh.y - 4, 8, 4, '#d8a830');
      rect(ctx, sh.x + 26, sh.y - 10, 4, 6, '#f0c840');
      rect(ctx, sh.x + 40, sh.y - 8, 8, 8, '#f6f3ee');
      rect(ctx, sh.x + 42, sh.y - 6, 1, 1, '#141218');
      rect(ctx, sh.x + 45, sh.y - 6, 1, 1, '#141218');

      // The RC car and its warning.
      const c = this.car;
      if (c && c.warn > 0) {
        if (Math.floor(c.warn / 6) % 2) pxText(ctx, '!', c.dir > 0 ? FLOOR.x + 2 : FLOOR.x + FLOOR.w - 10, -16, 10, { color: '#ff3030', shadow: '#000' });
      } else if (c) {
        ctx.save();
        ctx.translate(Math.round(c.x), 0);
        ctx.scale(c.dir, 1);
        rect(ctx, -8, -7, 16, 5, '#e02a2e');
        rect(ctx, -4, -10, 8, 3, '#a01a20');
        rect(ctx, -2, -9, 4, 2, '#8ad0ff');
        rect(ctx, -6, -14, 1, 6, '#202028');
        circle(ctx, -5, -2, 2, '#141418');
        circle(ctx, 5, -2, 2, '#141418');
        rect(ctx, 7, -6, 1, 2, '#ffe060');
        ctx.restore();
      }
    },
  });
})();
