/* =====================================================================
   stages/flipnote-casino.js: FLIPNOTE CASINO (the Gambling Guy's home stage).

   The whole stage looks like a page in Flipnote Studio: pale lined paper
   with a red margin, and everything drawn in wobbly blue ink. There are
   rows of slot machines in the back, two casino tables to stand on, and
   a hanging CASINO sign at the top.

   Hazard: the GIANT slot machine in the background spins every few
   seconds. Now and then (every 25 to 40 seconds) it lands on 7 7 7,
   flashes JACKPOT, and a shower of coins falls on the stage. The coins
   only hurt a little, and they fall from high up, so there's time to move.
   ===================================================================== */
(() => {
  const JACKPOT_WAIT = [1500, 2400];   // frames between jackpots (25 to 40 s)
  const SPIN_EVERY = 240;              // the big machine spins every 4 s for show
  const SPIN_LEN = 60;
  const COIN_HIT = { dmg: 3, ang: 80, bkb: 20, kbg: 30, fx: 'coin' };

  const INK = '#2f55dc', INK_LIGHT = '#8aa4ea', PAPER = '#fbf8ec', RED = '#e8303a';

  // The reel pictures, 5 x 5 (same as the Gambling Guy's): triangle, circle,
  // dollar, cross, and the 7 that only shows up for a jackpot.
  const SYMBOLS = [
    ['..b..', '.b.b.', '.b.b.', 'b...b', 'bbbbb'],
    ['.rrr.', 'r...r', 'r...r', 'r...r', '.rrr.'],
    ['.nnnn', 'n.n..', '.nnn.', '..n.n', 'nnnn.'],
    ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'],
    ['rrrrr', '...r.', '..r..', '.r...', '.r...'],
  ];
  const SEVEN = 4;
  const SYM_PAL = { b: '#2a5ae8', r: '#e02a2a', n: '#18a048', x: '#202028' };

  // Any three reels that are NOT three of a kind (the machine's normal spins).
  function noWin() {
    let a;
    do a = [randInt(0, 3), randInt(0, 3), randInt(0, 3)];
    while (a[0] === a[1] && a[1] === a[2]);
    return a;
  }

  /* ----- Hand-drawn lines -----
     A straight line looks too neat for Flipnote, so each line bends a tiny
     bit in the middle. The bend comes from a "seed" number instead of
     Math.random(), so the same line wobbles the same way every frame
     (otherwise the whole stage would jitter). */
  function inkLine(ctx, x1, y1, x2, y2, color, bend) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2 + bend, (y1 + y2) / 2 - bend, x2, y2);
    ctx.stroke();
  }
  function sketchBox(ctx, x, y, w, h, color, seed) {
    const j = n => ((Math.abs(seed * 31 + n * 17) % 7) - 3) * 0.4;
    inkLine(ctx, x + j(1), y, x + w, y + j(2), color, j(3));
    inkLine(ctx, x + w, y + j(4), x + w + j(5), y + h, color, j(6));
    inkLine(ctx, x + w, y + h, x + j(7), y + h + j(8), color, j(9));
    inkLine(ctx, x, y + h, x + j(10), y + j(11), color, j(12));
  }

  // A small slot machine in the back row (just scenery).
  function smallMachine(ctx, x, base, k, t) {
    const top = base - 40;
    rect(ctx, x, top, 26, 40, '#ffffff');
    sketchBox(ctx, x, top, 26, 40, INK_LIGHT, k);
    sketchBox(ctx, x + 3, top + 10, 20, 9, INK_LIGHT, k + 3);
    // Three little reel blobs that change now and then.
    for (let r = 0; r < 3; r++) {
      const c = ['#9ab0f0', '#f0a8a8', '#a8dcb8'][(Math.floor(t / 50) + k + r) % 3];
      rect(ctx, x + 5 + r * 6, top + 12, 4, 5, c);
    }
    inkLine(ctx, x + 27, top + 18, x + 30, top + 8, INK_LIGHT, 0.5);
    circle(ctx, x + 30, top + 7, 2, '#f0a8a8');
    inkLine(ctx, x + 4, top + 28, x + 22, top + 28, INK_LIGHT, 0.3);
  }

  // The giant hazard machine in the background.
  function bigMachine(ctx, cx, top, st, t) {
    const w = 104, h = 92, x = Math.round(cx - w / 2), y = Math.round(top);
    const win = st.win > 0;
    rect(ctx, x, y, w, h, '#ffffff');
    sketchBox(ctx, x, y, w, h, INK, 1);
    sketchBox(ctx, x + 2, y + 2, w - 4, h - 4, INK_LIGHT, 2);
    // A row of lights on top: they chase slowly, and flash fast for a jackpot.
    for (let k = 0; k < 9; k++) {
      const on = win ? Math.floor(t / 4) % 2 === k % 2 : Math.floor(t / 20) % 3 === k % 3;
      circle(ctx, x + 12 + k * 10, y + 8, 3, on ? (win ? '#f8c820' : RED) : '#f4dede');
      ctx.strokeStyle = INK; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + 12 + k * 10, y + 8, 3, 0, Math.PI * 2); ctx.stroke();
    }
    // The reels: they spin (flick through pictures), then stop left to right.
    const reels = st.reels || [2, 2, 2];
    for (let r = 0; r < 3; r++) {
      const bx = x + 14 + r * 27, by = y + 20;
      rect(ctx, bx, by, 22, 24, win && Math.floor(t / 6) % 2 ? '#fff2a8' : '#ffffff');
      sketchBox(ctx, bx, by, 22, 24, INK, r + 5);
      const stillSpinning = st.spin > 0 && st.spin > (2 - r) * 12;
      const sym = stillSpinning ? (Math.floor(t / 3) + r) % 4 : reels[r];
      drawSprite(ctx, SYMBOLS[sym], SYM_PAL, bx + 11, by + 19, false, { scale: 3 });
    }
    if (win && Math.floor(t / 8) % 2) pxText(ctx, 'JACKPOT!', x + w / 2, y + 50, 8, { align: 'center', color: RED });
    else pxText(ctx, 'LET\'S GO', x + w / 2, y + 52, 6, { align: 'center', color: INK_LIGHT });
    // The coin tray and the lever.
    sketchBox(ctx, x + 22, y + 70, 60, 12, INK, 9);
    inkLine(ctx, x + w + 1, y + 50, x + w + 10, y + 26, INK, 1);
    circle(ctx, x + w + 10, y + 24, 5, RED);
    rect(ctx, x + w + 8, y + 21, 2, 2, '#ffb0b0');
  }

  addStage({
    id: 'casino', name: 'Flipnote Casino', series: 'raxdflipnote', fighter: 'gambler',
    platforms: [
      { x: -124, y: 0, w: 248, h: 80, ledge: true },
      { x: -92, y: -44, w: 52, soft: true },
      { x: 40, y: -44, w: 52, soft: true },
      { x: -26, y: -86, w: 52, soft: true },
    ],
    blast: { l: -340, r: 340, t: -300, b: 220 },
    cam: { l: -260, r: 260, t: -210, b: 120 },
    spawns: [[-70, 0], [70, 0], [-30, 0], [30, 0]],
    respawn: [0, -130],
    music: {
      // An original tune in the style of Flipnote Studio's own background
      // music (cheerful, bouncy, a bit jazzy) mixed with casino lounge swing:
      // F major, a I-vi-ii-V chord loop, a walking bassline and light drums.
      bpm: 128, leadWave: 'triangle', bassWave: 'triangle', vol: 0.7,
      lead: 'A4 . C5 A4 F4 . G4 A4 D5 - . A4 F4 . D4 . G4 . Bb4 D5 C5 . Bb4 A4 G4 - - . E4 F4 G4 . ' +
            'A4 . C5 F5 E5 . C5 A4 F5 - D5 . A4 . F4 A4 D5 . C5 Bb4 A4 . G4 . C5 - - - . . . . ' +
            'D5 . F5 D5 Bb4 . C5 D5 C5 - A4 . E4 . A4 C5 Bb4 . A4 G4 D5 - Bb4 . A4 - G4 . E4 . C4 . ' +
            'F4 A4 C5 . A4 C5 F5 . E5 . D5 . A4 - . . G4 . A4 Bb4 C5 . E5 . F5 - - . . . . .',
      bass: 'F2 . A2 . C3 . A2 . D2 . F2 . A2 . F2 . G2 . Bb2 . D3 . Bb2 . C2 . E2 . G2 . E2 . ' +
            'F2 . A2 . C3 . A2 . D2 . F2 . A2 . F2 . Bb2 . D3 . F3 . D3 . C2 . E2 . G2 . E2 . ' +
            'Bb2 . D3 . F3 . D3 . A2 . C3 . E3 . C3 . G2 . Bb2 . D3 . Bb2 . C2 . E2 . G2 . E2 . ' +
            'F2 . A2 . C3 . A2 . D2 . F2 . A2 . F2 . G2 . D3 . C3 . E2 . F2 . C3 . F2 . . .',
      drums: 'k . h h s . h . k . h k s . h h',
    },

    start() {
      this.reels = noWin();
      this.spin = 0;
      this.spinNext = SPIN_EVERY;
      this.jackNext = randInt(JACKPOT_WAIT[0], JACKPOT_WAIT[1]);
      this.jackpotSpin = false;
      this.win = 0;
      this.coins = [];
    },

    update(t) {
      // 1. The big machine's spins. A spin that starts after jackNext ends on 7 7 7.
      if (this.spin > 0) {
        this.spin--;
        if (this.spin % 12 === 0 && this.spin < 36) sfx.play('pop');
        if (this.spin === 0) {
          if (this.jackpotSpin) { this.reels = [SEVEN, SEVEN, SEVEN]; this.win = 180; sfx.play('ball'); }
          else this.reels = noWin();
        }
      } else if (this.win === 0 && t >= this.spinNext) {
        this.spin = SPIN_LEN;
        this.jackpotSpin = t >= this.jackNext;
        this.spinNext = t + SPIN_EVERY;
      }
      // 2. A jackpot: coins drop from high above for a while.
      if (this.win > 0) {
        this.win--;
        if (this.win < 150 && this.win % 6 === 0) this.coins.push({ x: rand(-130, 130), y: -300, vy: 1, spin: randInt(0, 9) });
        if (this.win % 30 === 0) sfx.play('coin');
        if (this.win === 0) { this.jackNext = t + randInt(JACKPOT_WAIT[0], JACKPOT_WAIT[1]); this.spinNext = t + SPIN_EVERY; }
      }
      // 3. Falling coins: speed up to a top speed, hurt whoever they touch.
      for (const c of this.coins) {
        c.vy = Math.min(3.5, c.vy + 0.08);
        c.y += c.vy;
        for (const f of G.fighters) {
          if (c.dead || f.state === 'dead') continue;
          if (Math.abs(f.x - c.x) < f.w / 2 + 3 && c.y > f.y - f.h - 3 && c.y < f.y + 2) {
            c.dead = true;
            hitFighter(f, COIN_HIT, c.x, null);
          }
        }
        // Coins vanish when they land on the ground (or fall past it).
        if ((c.y >= 0 && Math.abs(c.x) <= 124) || c.y > 240) {
          c.dead = true;
          if (c.y < 20) spawnFx('spark', c.x, 0, { size: 0.5 });
        }
      }
      this.coins = this.coins.filter(c => !c.dead);
    },

    // The paper, the back row of machines and the giant machine, in screen pixels.
    drawBack(ctx, cam, t) {
      const paper = layerCanvas('casino-paper', VIEW_W, VIEW_H, c => {
        c.fillStyle = PAPER;
        c.fillRect(0, 0, VIEW_W, VIEW_H);
      });
      ctx.drawImage(paper, 0, 0);
      // Faint blue ruled lines and the red margin line, scrolling a little (parallax).
      const oy = ((-cam.y * 0.15) % 12 + 12) % 12;
      for (let y = oy; y < VIEW_H; y += 12) rect(ctx, 0, Math.round(y), VIEW_W, 1, '#d4e0f6');
      rect(ctx, Math.round(30 - cam.x * 0.15), 0, 1, VIEW_H, '#f2b4b4');
      // The giant machine is farthest away, so it scrolls the slowest.
      bigMachine(ctx, VIEW_W / 2 - cam.x * 0.25, 22 - (cam.y + 50) * 0.2, this, t);
      // The back row of little machines, scrolling a bit faster.
      const base = VIEW_H - 46 - (cam.y + 50) * 0.3, span = 64 * 8, sx = -cam.x * 0.4;
      for (let k = 0; k < 8; k++) {
        const x = ((k * 64 + sx) % span + span) % span - 64;
        if (Math.abs(x + 13 - VIEW_W / 2 + cam.x * 0.25) < 70) continue;   // keep the giant machine clear
        smallMachine(ctx, x, base, k, t);
      }
    },

    // The floor, the tables and the sign, in world pixels.
    drawStage(ctx, t) {
      // The floor: white paper with diagonal blue hatching, outlined in ink.
      rect(ctx, -124, 0, 248, 80, '#ffffff');
      ctx.save();
      ctx.beginPath();
      ctx.rect(-124, 6, 248, 74);
      ctx.clip();
      for (let x = -124 - 80; x < 124; x += 8) inkLine(ctx, x, 80, x + 80, 0, '#c2d2f4', 0);
      ctx.restore();
      sketchBox(ctx, -124, 0, 248, 80, INK, 4);
      inkLine(ctx, -122, 4, 122, 4, INK, 0.6);
      // Stacks of chips along the front edge.
      for (let k = 0; k < 6; k++) {
        const x = -100 + k * 40;
        for (let j = 0; j < 3; j++) {
          rect(ctx, x - 4, 16 - j * 3, 8, 3, (k + j) % 2 ? RED : '#2a5ae8');
          rect(ctx, x - 4, 16 - j * 3, 8, 1, '#ffffff');
        }
      }
      for (const p of this.platforms) {
        if (!p.soft) continue;
        if (p.y > -60) {
          // A casino table: a padded top, legs down to the floor, cards and chips on it.
          rect(ctx, p.x, p.y, p.w, 6, '#dfe8fb');
          sketchBox(ctx, p.x, p.y, p.w, 6, INK, p.x);
          inkLine(ctx, p.x + 8, p.y + 6, p.x + 6, 0, INK, 0.5);
          inkLine(ctx, p.x + p.w - 8, p.y + 6, p.x + p.w - 6, 0, INK, -0.5);
          rect(ctx, p.x + 12, p.y - 3, 5, 3, '#ffffff');
          sketchBox(ctx, p.x + 12, p.y - 3, 5, 3, INK, 7);
          rect(ctx, p.x + 32, p.y - 2, 6, 2, RED);
          rect(ctx, p.x + 33, p.y - 4, 6, 2, '#2a5ae8');
        } else {
          // The hanging CASINO sign (strings go up off the top of the screen).
          inkLine(ctx, p.x + 6, p.y, p.x + 6, p.y - 200, INK_LIGHT, 0);
          inkLine(ctx, p.x + p.w - 6, p.y, p.x + p.w - 6, p.y - 200, INK_LIGHT, 0);
          rect(ctx, p.x, p.y, p.w, 12, '#ffffff');
          sketchBox(ctx, p.x, p.y, p.w, 12, INK, 11);
          pxText(ctx, 'CASINO', p.x + p.w / 2, p.y + 3, 6, { align: 'center', color: Math.floor(t / 30) % 2 ? RED : '#2a5ae8' });
        }
      }
    },

    // The jackpot coins, drawn over the fighters so you can always see them.
    drawFront(ctx, t) {
      for (const c of this.coins || []) {
        const w = Math.abs(Math.cos((t + c.spin) / 4)) * 5 + 1;
        rect(ctx, c.x - w / 2 - 1, c.y - 5, w + 2, 10, '#a87810');
        rect(ctx, c.x - w / 2, c.y - 4, w, 8, '#f8c820');
        rect(ctx, c.x - w / 4, c.y - 3, Math.max(1, w / 2), 4, '#fff2a8');
      }
    },
  });
})();
