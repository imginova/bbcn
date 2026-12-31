/* =====================================================================
   stages/mushroom.js: MUSHROOM KINGDOM (Mario's home stage).

   A brick-and-grass hill with three floating ?-block platforms, green
   pipes at the sides, and now and then a Bullet Bill that flies across
   the stage (it warns you first with a flashing "!" at the edge).
   This file is also THE EXAMPLE to copy when making a new stage.
   Everything is inside (() => { ... })() so its names stay private.
   ===================================================================== */
(() => {
  // Bullet Bill: waits, warns for 60 frames, then flies across at head height.
  const BILL_WAIT = [1200, 2100];   // frames between Bills (20 to 35 s)
  const BILL_SPEED = 2.4;

  const BRICK = ['oooooooo', 'bBBBoBBB', 'bBBBoBBB', 'oooooooo', 'BBoBBBBo', 'BBoBBBBo', 'oooooooo', 'BBBBoBBB'];
  const BRICK_PAL = { o: '#5a2008', b: '#d0703a', B: '#b05424' };
  const QBLOCK = [
    'oooooooooooooooo',
    'oyyyyyyyyyyyyyyo',
    'oywyyywwwwyyywyo',
    'oyyyywwyywwyyyyo',
    'oyyyywwyywwyyyyo',
    'oyyyyyyyywwyyyyo',
    'oyyyyyyywwyyyyyo',
    'oyyyyyywwyyyyyyo',
    'oyyyyyyyyyyyyyyo',
    'oyyyyyywwyyyyyyo',
    'oywyyyyyyyyyywyo',
    'oooooooooooooooo',
  ];
  const QBLOCK_PAL = { o: '#5a2008', y: '#f8b020', w: '#fff0c0' };

  addStage({
    id: 'mushroom', name: 'Mushroom Kingdom', series: 'Super Mario', fighter: 'mario',
    platforms: [
      { x: -128, y: 0, w: 256, h: 90, ledge: true },
      { x: -88, y: -46, w: 48, soft: true },
      { x: 40, y: -46, w: 48, soft: true },
      { x: -24, y: -88, w: 48, soft: true },
    ],
    blast: { l: -340, r: 340, t: -300, b: 220 },
    cam: { l: -260, r: 260, t: -210, b: 120 },
    spawns: [[-70, 0], [70, 0], [-30, 0], [30, 0]],
    respawn: [0, -130],
    music: {
      // An ORIGINAL tune written in the style of the Mario games' overworld music
      // (a bouncy major-key melody with short, jumpy notes and an "oom-pah"
      // calypso-style bass), but the melody itself isn't from any Mario game.
      // 16 bars: the main tune twice (bars 1-8), then a softer middle part.
      bpm: 140, leadWave: 'square', bassWave: 'triangle', vol: 0.8,
      lead:
        'C5 . E5 G5 . E5 C5 . A4 . C5 E5 - . D5 C5 F4 . A4 C5 . D5 C5 A4 G4 - . B4 D5 . G5 . ' +
        'E5 . G5 E5 . C5 D5 E5 F5 - E5 D5 C5 . A4 . B4 . D5 G5 - F5 E5 D5 C5 - - . G4 . C5 . ' +
        'A5 . . G5 F5 . . E5 E5 - D5 . C5 . . . D5 . F5 . A5 . G5 F5 G5 - - . . . D5 . ' +
        'C5 . F5 A5 . G5 F5 . E5 . G5 B4 . . E5 . F5 . E5 D5 . C5 B4 . G4 . A4 B4 C5 D5 . .',
      // One bar each: C Am F G | C F G C | F C Dm G | F Em Dm G.
      bass:
        'C3 . G3 C3 . G3 E3 . A2 . E3 A2 . E3 C3 . F2 . C3 F2 . C3 A2 . G2 . D3 G2 . D3 B2 . ' +
        'C3 . G3 C3 . G3 E3 . F2 . C3 F2 . C3 A2 . G2 . D3 G2 . D3 B2 . C3 . G3 C3 . G3 E3 . ' +
        'F2 . C3 F2 . C3 A2 . C3 . G3 C3 . G3 E3 . D3 . A3 D3 . A3 F3 . G2 . D3 G2 . D3 B2 . ' +
        'F2 . C3 F2 . C3 A2 . E3 . B3 E3 . B3 G3 . D3 . A3 D3 . A3 F3 . G2 . D3 G2 . D3 B2 .',
      drums: 'k . h k s . h . k . h . s . h h',
    },

    start() { this.bill = null; this.billNext = randInt(BILL_WAIT[0], BILL_WAIT[1]); },

    update(t) {
      if (!this.bill && t >= this.billNext) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.bill = { x: -dir * 330, y: -14 - randInt(0, 1) * 34, dir, warn: 60, hit: new Set() };
      }
      const b = this.bill;
      if (!b) return;
      if (b.warn > 0) { b.warn--; return; }
      b.x += b.dir * BILL_SPEED;
      for (const f of G.fighters) {
        if (f.state === 'dead' || b.hit.has(f.uid)) continue;
        if (Math.abs(f.x - b.x) < 10 + f.w / 2 && f.y - f.h < b.y + 6 && f.y > b.y - 6) {
          b.hit.add(f.uid);
          if (hitFighter(f, { dmg: 12, ang: 45, bkb: 60, kbg: 80 }, b.x - b.dir * 20, null) === 'hit') {
            spawnFx('smoke', b.x, b.y, { size: 2 });
            sfx.play('explode');
          }
        }
      }
      if (Math.abs(b.x) > 360) { this.bill = null; this.billNext = t + randInt(BILL_WAIT[0], BILL_WAIT[1]); }
    },

    // The sky, far hills and clouds, in screen pixels. They scroll slower than
    // the stage (parallax), which makes them look far away.
    drawBack(ctx, cam, t) {
      const sky = layerCanvas('mushroom-sky', VIEW_W, VIEW_H, c => {
        const g = c.createLinearGradient(0, 0, 0, VIEW_H);
        g.addColorStop(0, '#5c94fc');
        g.addColorStop(1, '#a8d0ff');
        c.fillStyle = g;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
      });
      ctx.drawImage(sky, 0, 0);
      // Clouds drift slowly on their own as well.
      const cx = -cam.x * 0.1 + t * 0.05;
      for (let k = 0; k < 6; k++) {
        const x = ((k * 97 + cx) % 480 + 480) % 480 - 48, y = 22 + (k % 3) * 18;
        rect(ctx, x, y + 4, 40, 8, '#ffffff');
        rect(ctx, x + 8, y, 22, 6, '#ffffff');
        rect(ctx, x + 4, y + 12, 32, 2, '#d8e8ff');
      }
      // Rounded green hills.
      const hx = -cam.x * 0.25;
      for (let k = -1; k < 5; k++) {
        const x = hx + k * 130, base = VIEW_H - 40 - (cam.y + 50) * 0.2;
        circle(ctx, x + 40, base + 30, 50, '#2c9a3c');
        circle(ctx, x + 40, base + 30, 44, '#40b848');
        rect(ctx, x + 30, base - 8, 3, 3, '#1c6a28');
        rect(ctx, x + 48, base - 2, 3, 3, '#1c6a28');
      }
    },

    drawStage(ctx, t) {
      // Grass top, bricks below.
      tileSprite(ctx, BRICK, BRICK_PAL, -128, 4, 256, 86);
      rect(ctx, -128, 0, 256, 5, '#48c040');
      rect(ctx, -128, 0, 256, 1, '#a0f080');
      for (let x = -126; x < 128; x += 7) rect(ctx, x, 5, 3, 2, '#2c8a2c');
      // Pipes at each end (just scenery).
      for (const side of [-1, 1]) {
        const px = side < 0 ? -122 : 102;
        rect(ctx, px, -26, 20, 26, '#1c8a28');
        rect(ctx, px + 3, -26, 4, 26, '#70e070');
        rect(ctx, px - 2, -32, 24, 8, '#1c8a28');
        rect(ctx, px + 1, -32, 4, 8, '#70e070');
        rect(ctx, px - 2, -32, 24, 1, '#0c4a14');
      }
      // ?-block platforms, three blocks each.
      for (const p of this.platforms) {
        if (!p.soft) continue;
        for (let x = 0; x < p.w; x += 16) drawSprite(ctx, QBLOCK, QBLOCK_PAL, p.x + x + 8, p.y + 12, false);
      }
      // Bullet Bill and its warning.
      const b = this.bill;
      if (b && b.warn > 0) {
        if (Math.floor(b.warn / 6) % 2) pxText(ctx, '!', b.dir > 0 ? -250 : 244, b.y - 6, 12, { color: '#ff3030', shadow: '#000' });
      } else if (b) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(b.dir, 1);
        rect(ctx, -10, -6, 14, 12, '#202028');
        circle(ctx, 4, 0, 6, '#202028');
        rect(ctx, -12, -7, 3, 14, '#101014');
        rect(ctx, 2, -3, 3, 3, '#ffffff');
        rect(ctx, -8, -5, 8, 2, '#50505a');
        ctx.restore();
      }
    },
  });
})();
