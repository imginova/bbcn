/* =====================================================================
   render.js: drawing the fight on the canvas.

   Every frame, in this order:
   1. the stage's background (drawn in SCREEN pixels, 384 x 216),
   2. the world, through the camera: platforms, fighters, projectiles,
      the Smash Ball, effects, and the stage's foreground,
   3. the HUD on top (damage %, stocks, the timer, "GO!", "GAME!").
   The camera zooms out to fit every fighter, like Smash's.
   It only reads the game state (G); it never changes the rules.
   ===================================================================== */

const canvas = () => $('game');
let gctx = null;

// Moves the camera so every fighter fits on screen.
function updateCamera(snap) {
  const st = G.stage;
  const pts = [];
  for (const f of G.fighters) {
    if (f.state === 'dead') continue;
    // Fighters flying far away don't drag the camera all the way out.
    pts.push([clamp(f.x, st.blast.l + 60, st.blast.r - 60), clamp(f.y - f.h / 2, st.blast.t + 60, st.blast.b - 40)]);
  }
  if (!pts.length) pts.push([0, -40]);
  let x1 = Math.min(...pts.map(p => p[0])) - 60, x2 = Math.max(...pts.map(p => p[0])) + 60;
  // Extra room at the bottom, so the damage boxes don't cover fighters on the floor.
  let y1 = Math.min(...pts.map(p => p[1])) - 50, y2 = Math.max(...pts.map(p => p[1])) + 62;
  const w = Math.max(x2 - x1, 170), h = Math.max(y2 - y1, 96);
  const zoom = clamp(Math.min(VIEW_W / w, VIEW_H / h), Math.max(ZOOM_MIN, st.minZoom || 0), ZOOM_MAX);
  // Keep the view inside the stage's camera box.
  const c = st.cam;
  const hw = VIEW_W / 2 / zoom, hh = VIEW_H / 2 / zoom;
  let cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  cx = c.r - c.l > hw * 2 ? clamp(cx, c.l + hw, c.r - hw) : (c.l + c.r) / 2;
  cy = c.b - c.t > hh * 2 ? clamp(cy, c.t + hh, c.b - hh) : (c.t + c.b) / 2;
  const k = snap ? 1 : 0.08;
  G.cam.x = lerp(G.cam.x, cx, k);
  G.cam.y = lerp(G.cam.y, cy, k);
  G.cam.zoom = lerp(G.cam.zoom, zoom, snap ? 1 : 0.05);
}

// World point -> screen point (in view pixels, 384 x 216).
function toScreen(x, y) {
  return [(x - G.cam.x) * G.cam.zoom + VIEW_W / 2, (y - G.cam.y) * G.cam.zoom + VIEW_H / 2];
}

function renderFight() {
  const cv = canvas();
  if (!gctx) { gctx = cv.getContext('2d'); }
  const ctx = gctx;
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cv.width, cv.height);

  // 1. Background, in screen pixels.
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  if (G.stage.drawBack) G.stage.drawBack(ctx, G.cam, G.t);

  // 2. The world, through the camera.
  const z = G.cam.zoom * RES;
  const sx = G.shake ? rand(-G.shake, G.shake) : 0, sy = G.shake ? rand(-G.shake, G.shake) : 0;
  ctx.setTransform(z, 0, 0, z, RES * VIEW_W / 2 - z * G.cam.x + sx * RES, RES * VIEW_H / 2 - z * G.cam.y + sy * RES);
  if (G.stage.drawStage) G.stage.drawStage(ctx, G.t);

  // Player 1 is drawn last so you can always see yourself.
  const order = G.fighters.slice().sort((a, b) => (a.cpu ? 0 : 1) - (b.cpu ? 0 : 1));
  for (const f of order) if (f.state !== 'dead') drawFighter(ctx, f);
  for (const p of G.projs) drawProjectile(ctx, p);
  if (G.ball) drawBall(ctx, G.ball);
  for (const e of G.fx) if (e.type !== 'ko') drawFx(ctx, e);
  for (const f of order) if (f.state !== 'dead') drawFighterOverlay(ctx, f);
  if (G.stage.drawFront) G.stage.drawFront(ctx, G.t);

  // 3. The HUD, in screen pixels.
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  for (const e of G.fx) if (e.type === 'ko') drawKoBurst(ctx, e);
  drawOffscreen(ctx);
  drawHud(ctx);
}

/* ----- Fighters ----- */

// Sprites to try when a fighter doesn't have the one a state asks for.
const POSE_FALLBACK = { idle2: 'idle', walk1: 'idle', walk2: 'walk1', walk3: 'walk1', walk4: 'walk2',
  run1: 'walk1', run2: 'walk2', run3: 'run1', run4: 'run2', jump: 'idle', fall: 'jump', crouch: 'idle',
  land: 'crouch', hurt: 'idle', tumble: 'hurt', down: 'hurt', helpless: 'fall', ledge: 'fall',
  shield: 'crouch', dodge: 'crouch', grab: 'idle', held: 'hurt', dizzy: 'hurt', taunt: 'idle', glide: 'fall', djump: 'jump' };

function findSprite(f, name) {
  let n = name;
  for (let k = 0; k < 6 && n; k++) {
    const s = spriteFor(f, n);
    if (s) return s;
    n = POSE_FALLBACK[n];
  }
  return spriteFor(f, 'idle');
}

function anim(f, name) {
  const d = f.def;
  const list = d.anims[name] || [name + '1', name + '2', name + '3', name + '4'].filter(n => spriteFor(f, n));
  if (!list.length) return name;
  return list[Math.floor((G.t + f.uid * 7) / d.stats.animSpeed) % list.length];
}

// The name of the sprite to show right now.
function poseName(f) {
  switch (f.state) {
    case 'move': {
      let name = 'idle';
      for (const [n, s] of f.move.pose || []) if (f.mf >= n) name = s;
      return name;
    }
    case 'idle': return anim(f, 'idle');
    case 'walk': return anim(f, 'walk');
    case 'run': return anim(f, 'run');
    case 'crouch': case 'jumpsquat': return 'crouch';
    case 'land': return 'land';
    case 'air': return f.gliding ? 'glide' : f.djumpT > 0 && spriteFor(f, 'djump') ? 'djump' : f.vy < 0 ? 'jump' : 'fall';
    case 'tumble': return 'tumble';
    case 'hitstun': return f.tumble ? 'tumble' : 'hurt';
    case 'helpless': return 'helpless';
    case 'down': return 'down';
    case 'dizzy': return 'dizzy';
    case 'shield': return 'shield';
    case 'dodge': return f.dodge && f.dodge.kind === 'air' ? 'fall' : 'dodge';
    case 'grabbing': return 'grab';
    case 'held': return 'held';
    case 'ledge': return 'ledge';
    case 'getup': return 'crouch';
    default: return 'idle';
  }
}

function drawFighter(ctx, f) {
  const spr = findSprite(f, poseName(f));
  let x = f.x, y = f.y;
  if (f.hitlag > 0 && f.state === 'hitstun') x += rand(-1.5, 1.5);   // shake while frozen by a hit
  const flip = f.face < 0;

  // A shadow on the ground under fighters that are standing.
  if (f.ground) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(Math.round(x - f.w / 2), Math.round(f.y), f.w, 2);
  }
  if (f.state === 'respawn') {
    // The respawn platform.
    const hue = (G.t * 4) % 360;
    rect(ctx, x - 14, y, 28, 3, `hsl(${hue},90%,65%)`);
    rect(ctx, x - 10, y + 3, 20, 2, `hsl(${(hue + 60) % 360},90%,55%)`);
  }

  // Final Smash ready: a glowing outline that pulses.
  if (f.finalReady || (f.isPartner && f.leader.finalReady)) {
    const a = 0.5 + 0.4 * Math.sin(G.t / 4);
    const col = `hsl(${(G.t * 6) % 360},100%,60%)`;
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) drawSprite(ctx, spr, f.pal, x + ox, y + oy, flip, { solid: col, alpha: a });
  }

  let alpha = 1;
  if (f.invuln > 0 && f.state !== 'respawn' && Math.floor(G.t / 3) % 2) alpha = 0.45;
  if (f.state === 'dodge' && f.intang > 0) alpha = 0.55;
  drawSprite(ctx, spr, f.pal, x, y, flip, { alpha });

  // White flashes: being hit, charging a smash, super armor.
  const charging = f.state === 'move' && f.move.smash && f.charge > 0 && Math.floor(G.t / 4) % 2;
  if (f.flash > 0 || charging || (f.state === 'hitstun' && f.hitlag > 0)) drawSprite(ctx, spr, f.pal, x, y, flip, { solid: '#ffffff', alpha: 0.6 });
  if (f.status.poison && G.t % 20 < 10) drawSprite(ctx, spr, f.pal, x, y, flip, { solid: '#a040ff', alpha: 0.35 });
  if (f.status.burn && G.t % 20 < 10) drawSprite(ctx, spr, f.pal, x, y, flip, { solid: '#ff6020', alpha: 0.35 });

  if (f.state === 'move' && f.move.draw) f.move.draw(ctx, f, f.mf);
}

// Things drawn over everyone: shields, dizzy stars, speech bubbles, the P1/CPU tag.
function drawFighterOverlay(ctx, f) {
  const cx = f.x, cy = f.y - f.h / 2;
  const color = SLOT_COLORS[f.slot];
  if (f.state === 'shield') {
    const r = (f.h * 0.55 + 4) * (0.35 + 0.65 * f.shield / SHIELD_MAX);
    ctx.save();
    ctx.globalAlpha = 0.45;
    circle(ctx, cx, cy, r, color);
    ctx.globalAlpha = 0.7;
    circle(ctx, cx - r * 0.35, cy - r * 0.35, r * 0.2, '#ffffff');
    ctx.restore();
  }
  if (f.state === 'dizzy') {
    for (let k = 0; k < 3; k++) {
      const a = G.t / 10 + k * 2.1;
      rect(ctx, cx + Math.cos(a) * 8 - 1, f.y - f.h - 4 + Math.sin(a) * 2 - 1, 3, 3, '#ffe040');
    }
  }
  if (f.sayT > 0 && f.sayText) drawBubble(ctx, f.x, f.y - f.h - 8, f.sayText);
  // The tag over the head: "P1" for you, "CPU" for the computer. The partner has none.
  if (!f.isPartner) {
    const label = f.cpu ? 'CPU' : 'P' + (f.slot + 1);
    const ty = f.y - f.h - 10;
    pxText(ctx, label, f.x, ty - 6, 5, { align: 'center', color, shadow: '#000' });
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(f.x - 2, ty); ctx.lineTo(f.x + 2, ty); ctx.lineTo(f.x, ty + 3); ctx.fill();
  }
}

// A white speech bubble with a little tail, centred above (x, y).
function drawBubble(ctx, x, y, text) {
  const size = 5;
  ctx.save();
  ctx.font = `${size}px 'Press Start 2P', monospace`;
  const w = Math.ceil(ctx.measureText(text).width) + 8;
  const bx = Math.round(x - w / 2), by = Math.round(y - 12);
  rect(ctx, bx - 1, by - 1, w + 2, 11, '#000');
  rect(ctx, bx, by, w, 9, '#fff');
  rect(ctx, x - 2, by + 9, 4, 2, '#fff');
  rect(ctx, x - 1, by + 11, 2, 1, '#000');
  ctx.restore();
  pxText(ctx, text, x, by + 2, size, { align: 'center', color: '#000' });
}

/* ----- Projectiles, Smash Ball, effects ----- */

function drawProjectile(ctx, p) {
  if (p.draw) { p.draw(ctx, p); return; }
  const owner = p.owner;
  const name = p.frames ? p.frames[Math.floor(p.t / 4) % p.frames.length] : p.sprite;
  const spr = name ? spriteFor(owner, name) : null;
  if (spr) drawSprite(ctx, spr, owner.pal, p.x, p.y + Math.floor(spriteRows(spr).length / 2), p.face < 0);
  else circle(ctx, p.x, p.y, p.r, p.color || '#ffd040');
}

function drawBall(ctx, b) {
  const pulse = 1 + 0.08 * Math.sin(b.t / 5);
  const r = b.r * pulse;
  // A rainbow glow, then the ball with its cross pattern.
  ctx.save();
  ctx.globalAlpha = 0.35;
  circle(ctx, b.x, b.y, r + 4, `hsl(${(b.t * 5) % 360},100%,60%)`);
  ctx.globalAlpha = 1;
  circle(ctx, b.x, b.y, r, b.hitT > 0 ? '#ffffff' : '#ffb21f');
  circle(ctx, b.x, b.y, r * 0.75, '#ff5a2a');
  rect(ctx, b.x - r, b.y - 1, r * 2, 2, '#ffe9a0');
  rect(ctx, b.x - 1, b.y - r, 2, r * 2, '#ffe9a0');
  circle(ctx, b.x - r * 0.4, b.y - r * 0.4, r * 0.18, '#ffffff');
  ctx.restore();
}

function drawFx(ctx, e) {
  const k = e.t / e.life;          // 0 at the start, 1 at the end
  const s = e.size || 1;
  ctx.save();
  ctx.globalAlpha = 1 - k * 0.8;
  switch (e.type) {
    case 'spark': case 'bigspark': {
      const big = e.type === 'bigspark';
      const n = big ? 8 : 6, len = (big ? 12 : 7) * s * (0.6 + k);
      ctx.strokeStyle = big ? '#ff6040' : '#fff6a0';
      ctx.lineWidth = big ? 2 : 1.5;
      ctx.beginPath();
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2 + e.x;
        ctx.moveTo(e.x + Math.cos(a) * len * 0.3, e.y + Math.sin(a) * len * 0.3);
        ctx.lineTo(e.x + Math.cos(a) * len, e.y + Math.sin(a) * len);
      }
      ctx.stroke();
      circle(ctx, e.x, e.y, (big ? 5 : 3) * s * (1 - k), '#ffffff');
      break;
    }
    case 'smoke': case 'dust':
      circle(ctx, e.x - 3 * k * 4, e.y - 2 - k * 3, (2 + k * 4) * s, '#e8e0d0');
      circle(ctx, e.x + 3 * k * 4, e.y - 2 - k * 3, (2 + k * 4) * s, '#d8d0c0');
      break;
    case 'fire':
      circle(ctx, e.x, e.y - k * 10, (4 - k * 3) * s, '#ff8020');
      circle(ctx, e.x, e.y - k * 10, (2 - k * 1.5) * s, '#ffe060');
      break;
    case 'zap':
      ctx.strokeStyle = '#ffff80';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let j = 0; j < 4; j++) {
        const a = j * 1.6 + e.t;
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(a) * 5 * s, e.y + Math.sin(a) * 5 * s);
        ctx.lineTo(e.x + Math.cos(a + 0.5) * 10 * s, e.y + Math.sin(a + 0.5) * 10 * s);
      }
      ctx.stroke();
      break;
    case 'coin': {
      const w = Math.abs(Math.cos(e.t / 4)) * 4 + 1;
      rect(ctx, e.x - w / 2, e.y - e.t * 0.6 - 4, w, 8, '#ffd23f');
      rect(ctx, e.x - w / 4, e.y - e.t * 0.6 - 3, Math.max(1, w / 2), 6, '#fff0a0');
      break;
    }
    case 'heal':
      rect(ctx, e.x - 1, e.y - k * 14 - 4, 2, 6, '#50ff80');
      rect(ctx, e.x - 3, e.y - k * 14 - 2, 6, 2, '#50ff80');
      break;
    case 'poison':
      circle(ctx, e.x + Math.sin(e.t / 3) * 3, e.y - k * 12, 2, '#b050ff');
      break;
    case 'ring':
      ctx.strokeStyle = e.color || '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 4 + k * 24 * s, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'shine': case 'star': {
      const r = (e.type === 'shine' ? 10 : 5) * s * (1 - k * 0.5);
      ctx.fillStyle = e.color || '#ffffff';
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - r); ctx.lineTo(e.x + r * 0.25, e.y); ctx.lineTo(e.x, e.y + r); ctx.lineTo(e.x - r * 0.25, e.y);
      ctx.moveTo(e.x - r, e.y); ctx.lineTo(e.x, e.y + r * 0.25); ctx.lineTo(e.x + r, e.y); ctx.lineTo(e.x, e.y - r * 0.25);
      ctx.fill();
      break;
    }
    case 'text':
      pxText(ctx, e.text, e.x, e.y - e.t * 0.3, e.fontSize || 6, { align: 'center', color: e.color || '#fff', shadow: '#000' });
      break;
    default:
      if (e.drawFn) e.drawFn(ctx, e, k);
  }
  ctx.restore();
}

// The big KO burst at the edge of the screen.
function drawKoBurst(ctx, e) {
  let [x, y] = toScreen(e.x, e.y);
  x = clamp(x, 0, VIEW_W); y = clamp(y, 0, VIEW_H);
  const k = e.t / e.life;
  ctx.save();
  ctx.globalAlpha = 1 - k;
  const colors = ['#ffffff', '#ffe060', '#ff6040', '#4080ff'];
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2;
    const len = 30 + 140 * Math.min(1, k * 3) * (0.6 + 0.4 * Math.sin(j * 7));
    ctx.strokeStyle = colors[j % colors.length];
    ctx.lineWidth = 4 - k * 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

// Fighters off the edge of the screen get a bubble at the edge showing where they are.
function drawOffscreen(ctx) {
  for (const f of G.fighters) {
    if (f.state === 'dead') continue;
    const [x, y] = toScreen(f.x, f.y - f.h / 2);
    if (x > -4 && x < VIEW_W + 4 && y > -4 && y < VIEW_H + 4) continue;
    const bx = clamp(x, 14, VIEW_W - 14), by = clamp(y, 14, VIEW_H - 40);
    circle(ctx, bx, by, 12, '#000');
    circle(ctx, bx, by, 11, SLOT_COLORS[f.slot]);
    circle(ctx, bx, by, 9, '#1a1d40');
    const spr = findSprite(f, poseName(f));
    const sc = 14 / Math.max(14, spriteRows(spr).length);
    drawSprite(ctx, spr, f.pal, bx, by + 7 * sc + 1, f.face < 0, { scale: sc });
  }
}

/* ----- HUD ----- */

// Damage colors: white at 0%, then yellow, orange, red, dark red (like Smash).
function dmgColor(d) {
  const stops = [[0, [255, 255, 255]], [40, [255, 236, 120]], [80, [255, 160, 60]], [120, [255, 70, 60]], [200, [170, 20, 30]]];
  let a = stops[0], b = stops[stops.length - 1];
  for (let k = 0; k < stops.length - 1; k++) if (d >= stops[k][0] && d <= stops[k + 1][0]) { a = stops[k]; b = stops[k + 1]; }
  const t = b[0] === a[0] ? 0 : clamp((d - a[0]) / (b[0] - a[0]), 0, 1);
  const c = a[1].map((v, n) => Math.round(lerp(v, b[1][n], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function drawHud(ctx) {
  const mains = G.fighters.filter(f => !f.isPartner);
  const n = mains.length;
  const pw = Math.min(92, (VIEW_W - 16) / n);
  const x0 = (VIEW_W - pw * n) / 2;
  mains.forEach((f, k) => {
    const x = x0 + k * pw, y = VIEW_H - 34;
    const color = SLOT_COLORS[f.slot];
    ctx.save();
    ctx.globalAlpha = 0.75;
    rect(ctx, x + 2, y, pw - 4, 32, '#0b0d24');
    ctx.globalAlpha = 1;
    rect(ctx, x + 2, y, pw - 4, 2, color);
    ctx.restore();
    // The portrait.
    const por = f.def.portrait || f.def.sprites.idle;
    const ph = spriteRows(por).length;
    const sc = Math.min(1, 22 / ph);
    drawSprite(ctx, por, f.pal, x + 15, y + 4 + ph * sc, false, { scale: sc, alpha: f.stocks > 0 || f.state !== 'dead' ? 1 : 0.3 });
    pxText(ctx, f.def.short || f.def.name, x + 28, y + 4, 4, { color: '#cfd3ff' });
    // Damage %, shaking right after a hit.
    const shakeX = f.state === 'hitstun' && f.hitlag > 0 ? rand(-1, 1) : 0;
    const out = f.state === 'dead' && f.stocks <= 0;
    const txt = out ? '--' : Math.floor(f.dmg) + '%';
    pxText(ctx, txt, x + 28 + shakeX, y + 11, 9, { color: out ? '#666' : dmgColor(f.dmg), shadow: '#000' });
    // Stocks.
    if (G.rules.mode === 'stock') {
      for (let s = 0; s < Math.min(f.stocks, 6); s++) rect(ctx, x + 28 + s * 6, y + 25, 4, 4, color);
    } else {
      const score = f.stats.kos - f.stats.falls - f.stats.sds;
      pxText(ctx, (score >= 0 ? '+' : '') + score, x + 28, y + 24, 5, { color: '#fff' });
    }
    if (f.partner) pxText(ctx, (f.def.duo.short || 'P2') + ' ' + (f.partner.state === 'dead' ? '--' : Math.floor(f.partner.dmg) + '%'), x + 52, y + 25, 4, { color: '#cfd3ff' });
    if (f.finalReady && Math.floor(G.t / 8) % 2) pxText(ctx, 'FINAL!', x + pw / 2, y - 7, 5, { align: 'center', color: '#ffe040', shadow: '#000' });
  });

  // Timer.
  if (G.rules.mode === 'time') {
    const left = Math.max(0, G.timeLeft);
    const m = Math.floor(left / 3600), s = Math.floor(left / 60) % 60;
    pxText(ctx, `${m}:${String(s).padStart(2, '0')}`, VIEW_W / 2, 6, 8, { align: 'center', color: left < 600 ? '#ff6060' : '#fff', shadow: '#000' });
  }

  // 3, 2, 1, GO!  and  GAME!
  if (G.count > 0) {
    const n2 = Math.ceil(G.count / 50) - 1;
    const label = n2 > 0 ? String(n2) : 'GO!';
    pxText(ctx, label, VIEW_W / 2, VIEW_H / 2 - 20, 24, { align: 'center', color: n2 > 0 ? '#ffffff' : '#ffd23f', shadow: '#b2391f' });
  }
  if (G.over) {
    pxText(ctx, G.overText || 'GAME!', VIEW_W / 2, VIEW_H / 2 - 22, 26, { align: 'center', color: '#ffd23f', shadow: '#b2391f' });
  }
  if (G.finalT > 0) {
    ctx.save();
    ctx.globalAlpha = G.finalT / 80;
    rect(ctx, 0, 0, VIEW_W, VIEW_H, '#ffffff');
    ctx.restore();
  }
}

// A fighter's portrait drawn into a small canvas (menus use this).
function drawPortrait(cv, def, alt, opts) {
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, cv.width, cv.height);
  const pose = (opts && opts.pose) || 'idle';
  const spr = (opts && opts.full) ? (def.sprites[pose] || def.sprites.idle) : (def.portrait || def.sprites.idle);
  const rows = spriteRows(spr);
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const sc = Math.max(1, Math.floor(Math.min((cv.width - 4) / w, (cv.height - 4) / h)));
  drawSprite(c, spr, altPalette(def, alt || 0), cv.width / 2, cv.height - Math.floor((cv.height - h * sc) / 2), false, { scale: sc });
}
