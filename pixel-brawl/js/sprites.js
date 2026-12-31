/* =====================================================================
   sprites.js: the pixel art system, plus small drawing helpers.

   A SPRITE is a picture written as text: a list of rows, one letter per
   pixel. Each letter is looked up in a PALETTE (letter -> color), and
   '.' or ' ' means "see-through". For example a tiny red mushroom:

       const MUSH = [
         '.rrrr.',
         'rwrrwr',
         '.ssss.',
         '.s..s.',
       ];
       const PAL = { r: '#e02020', w: '#ffffff', s: '#f0d0a0' };

   The ANCHOR is the point of the picture that gets placed at the
   fighter's position, which is the middle of their FEET. By default it is
   the middle of the bottom row. A sprite can also be written as
   { rows: [...], ax: 10, ay: 30 } to put the anchor somewhere else
   (ax = column, ay = row, counted from the top-left corner).

   Turning letters into pixels is slow-ish, so each sprite is "baked"
   once into a little hidden canvas and that canvas is reused (a cache).
   ===================================================================== */

// The rows of a sprite, whichever way it was written.
const spriteRows = s => (Array.isArray(s) ? s : s.rows);

// Cache: sprite -> (palette -> baked picture). A WeakMap lets the browser
// forget a sprite's pictures if the sprite itself is ever thrown away.
const spriteCache = new WeakMap();

// Turns a sprite + palette into { canvas, w, h, ax, ay }. `solid` paints every
// pixel one color (used for the white hit flash and glow outlines).
function bakeSprite(s, pal, solid) {
  let byPal = spriteCache.get(s);
  if (!byPal) { byPal = new Map(); spriteCache.set(s, byPal); }
  let bySolid = byPal.get(pal);  // the palette object identifies the colors
  if (!bySolid) { bySolid = new Map(); byPal.set(pal, bySolid); }
  const k = solid || '';
  if (bySolid.has(k)) return bySolid.get(k);

  const rows = spriteRows(s);
  const h = rows.length;
  const w = Math.max(...rows.map(r => r.length));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const c = canvas.getContext('2d');
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = solid || pal[ch];
      if (!color) continue;  // a letter with no color is skipped (shows as a hole)
      c.fillStyle = color;
      c.fillRect(x, y, 1, 1);
    }
  }
  const baked = {
    canvas, w, h,
    ax: Array.isArray(s) || s.ax === undefined ? Math.floor(w / 2) : s.ax,
    ay: Array.isArray(s) || s.ay === undefined ? h : s.ay,
  };
  bySolid.set(k, baked);
  return baked;
}

// Draws sprite s with palette pal so that its anchor lands on (x, y).
// flip = true mirrors it (fighters are drawn facing right; facing left is a mirror).
// opts: { alpha, solid: '#fff' (one-color silhouette), scale }
function drawSprite(ctx, s, pal, x, y, flip, opts) {
  if (!s) return;
  const b = bakeSprite(s, pal, opts && opts.solid);
  const scale = (opts && opts.scale) || 1;
  ctx.save();
  if (opts && opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-scale, scale); else if (scale !== 1) ctx.scale(scale, scale);
  ctx.drawImage(b.canvas, -b.ax, -b.ay);
  ctx.restore();
}

/* ----- Building sprites out of parts -----
   Drawing every pose from scratch is a lot of typing, so a pose can be put
   together from smaller drawings (a head, a body, an arm, a leg):
     compose(24, 26, [[HEAD, 4, 0], [BODY, 2, 12], [ARM, 14, 13, true]])
   makes a 24 x 26 sprite with HEAD's top-left corner at column 4, row 0,
   and so on. Later parts are drawn over earlier ones; '.' is see-through
   and '_' cuts a see-through hole. The 4th value (true) mirrors that part. */
function compose(w, h, parts) {
  const grid = Array.from({ length: h }, () => Array(w).fill('.'));
  for (const [part, x, y, flip] of parts) {
    spriteRows(part).forEach((row, r) => {
      const src = flip ? [...row].reverse().join('') : row;
      for (let c = 0; c < src.length; c++) {
        const ch = src[c];
        if (ch === '.' || ch === ' ') continue;
        const gx = x + c, gy = y + r;
        if (gx >= 0 && gx < w && gy >= 0 && gy < h) grid[gy][gx] = ch === '_' ? '.' : ch;
      }
    });
  }
  return grid.map(r => r.join(''));
}

// The same picture, mirrored left to right.
const mirror = s => spriteRows(s).map(r => [...r].reverse().join(''));

// A sprite with its anchor (the feet point) at column ax instead of the middle;
// for poses that reach far to one side (a spear thrust), so the body doesn't move.
const anchored = (rows, ax, ay) => ({ rows: spriteRows(rows), ax, ay: ay === undefined ? spriteRows(rows).length : ay });

// A filled rectangle (all the stage art is mostly these).
function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// A filled circle (used for shields, glows and effects, not for pixel art).
function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}

// Text in the pixel font. size is in world pixels (8 is the font's natural size).
// opts: { color, align ('left' | 'center' | 'right'), shadow (a color for a 1px drop shadow) }
function pxText(ctx, text, x, y, size, opts) {
  opts = opts || {};
  ctx.save();
  ctx.font = `${size}px 'Press Start 2P', monospace`;
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = 'top';
  if (opts.shadow) {
    ctx.fillStyle = opts.shadow;
    ctx.fillText(text, x + Math.max(1, size / 8), y + Math.max(1, size / 8));
  }
  ctx.fillStyle = opts.color || '#fff';
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Big still pictures (a stage's background, a brick floor) can be drawn ONCE
// into a hidden canvas and then copied each frame, which is much faster than
// drawing hundreds of rectangles every frame. layerCanvas('key', w, h, draw)
// calls draw(ctx) the first time only and returns the canvas after that.
const layerCache = new Map();
function layerCanvas(key, w, h, draw) {
  if (layerCache.has(key)) return layerCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  draw(c);
  layerCache.set(key, canvas);
  return canvas;
}

// Draws a pattern sprite over and over to fill a rectangle (bricks, grass, tiles).
function tileSprite(ctx, s, pal, x, y, w, h) {
  const b = bakeSprite(s, pal);
  for (let ty = 0; ty < h; ty += b.h) {
    for (let tx = 0; tx < w; tx += b.w) {
      const cw = Math.min(b.w, w - tx), ch = Math.min(b.h, h - ty);
      ctx.drawImage(b.canvas, 0, 0, cw, ch, x + tx, y + ty, cw, ch);
    }
  }
}
