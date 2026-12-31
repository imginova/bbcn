/* =====================================================================
   combat.js: hitting, getting hit, shields, grabs, projectiles, effects
   and the Smash Ball.

   Every frame, after all fighters have moved (fighter.js), resolveHits()
   looks at every ACTIVE hitbox (a circle that only exists on certain
   frames of a move) and checks if it touches another fighter's HURTBOX
   (the rectangle of their body). If it does, applyHit() works out the
   damage, the knockback (how far they fly) and the hitstun (how long
   they can't act).
   ===================================================================== */

// Does circle (cx, cy, r) touch fighter t's body rectangle?
function touches(cx, cy, r, t) {
  const left = t.x - t.w / 2, right = t.x + t.w / 2, top = t.y - t.h, bottom = t.y;
  const nx = clamp(cx, left, right), ny = clamp(cy, top, bottom);
  return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r;
}

// Fighters on the same team never hit each other (a duo partner is on its leader's team).
const teamOf = f => (f.leader ? f.leader.slot : f.slot);
const sameTeam = (a, b) => teamOf(a) === teamOf(b);
const inWin = (n, win) => win && n >= win[0] && n <= win[1];

// Everyone still fighting who isn't on me's team.
function opponents(me) {
  return G.fighters.filter(o => o.state !== 'dead' && !sameTeam(me, o));
}

// The Smash knockback formula (see config.js). Returns knockback "points".
function knockbackOf(h, t, dmg) {
  const w = t.def.stats.weight;
  let p = t.dmg, d = dmg;
  if (h.wkb !== undefined) { p = 10; d = h.wkb; }   // set knockback: as if the target were at 10%
  return ((p / 10 + (p * d) / 20) * (200 / (w + 100)) * 1.4 + 18) * ((h.kbg === undefined ? 100 : h.kbg) / 100)
    + (h.bkb === undefined ? 0 : h.bkb);
}

/* applyHit: attacker a (may be null for stage hazards) hits target t with
   hitbox h. dirFace is which way "forward" points for the hit (1 right, -1 left).
   Returns 'hit', 'shield', 'armor' or 'miss'. */
function applyHit(a, t, h, dirFace, opts) {
  opts = opts || {};
  let dmg = h.dmg || 0;
  if (a && a.move && a.move.smash && !opts.proj) dmg *= 1 + SMASH_CHARGE_MUL * (a.charge / SMASH_CHARGE);
  if (opts.mul) dmg *= opts.mul;
  if (a && a.nextHitMul !== 1 && !opts.noMul) { dmg *= a.nextHitMul; a.nextHitMul = 1; }
  dmg = Math.round(dmg * 10) / 10;

  // Blocked by a shield?
  if (t.state === 'shield' && !h.noShield) {
    t.shield -= dmg * SHIELD_DMG + (h.shieldDmg || 0);
    t.shieldstun = Math.floor(dmg * 0.6 + 2);
    t.vx = dirFace * Math.min(2.2, 0.4 + dmg * 0.1);
    const lag = Math.floor(hitlagFor(dmg) * 0.67);
    t.hitlag = lag;
    if (a && !opts.proj) a.hitlag = lag;
    sfx.play('shieldHit');
    if (t.shield <= 0) shieldBreak(t);
    return 'shield';
  }

  // Super armor: small hits only add damage.
  if (t.state === 'move' && t.move.armor && inWin(t.mf, t.move.armor) && dmg <= t.move.armor[2]) {
    t.dmg = Math.min(999, t.dmg + dmg);
    t.flash = 6;
    if (a && !opts.proj) a.hitlag = hitlagFor(dmg);
    sfx.hit(0.2);
    return 'armor';
  }

  t.dmg = Math.min(999, t.dmg + dmg);
  const kb = knockbackOf(h, t, dmg);

  // The launch angle.
  let ang = h.ang === undefined ? 361 : h.ang;
  if (ang === 361) ang = t.ground && kb < 60 ? 0 : SAKURAI_ANGLE;
  const speed = kb * KB_SPEED;
  let vx = Math.cos(rad(ang)) * speed * dirFace;
  let vy = -Math.sin(rad(ang)) * speed;
  if (t.ground && vy > 0) vy = -vy * 0.6;   // a spike on someone standing bounces them up

  // Let go of anything the target was doing.
  releaseGrab(t);
  t.move = null;
  t.fastFall = false;
  t.charge = 0;
  t.state = 'hitstun';
  t.sf = 0;
  t.hitstun = Math.max(6, Math.floor(kb * HITSTUN));
  t.tumble = kb > TUMBLE_KB;
  t.launch = { vx, vy };
  t.vx = 0;
  t.vy = 0;
  if (t.ground && vy > -1.6 && !t.tumble) t.launch.vy = 0;   // weak hits keep you on your feet
  else t.ground = null;
  t.face = dirFace === 0 ? t.face : -dirFace;

  // Hitlag: both fighters freeze for a moment.
  const lag = Math.floor(hitlagFor(dmg) * (h.hitlag || 1));
  t.hitlag = lag;
  if (a && !opts.proj) a.hitlag = lag;

  // Who gets the KO if this sends them flying.
  if (a) {
    const owner = a.leader || a;
    t.lastHitBy = owner;
    t.lastHitT = G.t;
    owner.stats.dealt += dmg;
  }
  if (h.status) applyStatus(t, h.status[0], h.status[1]);

  // Effects.
  const fx = h.fx || (kb > 150 ? 'bigspark' : 'spark');
  spawnFx(fx, opts.hx !== undefined ? opts.hx : t.x, opts.hy !== undefined ? opts.hy : t.y - t.h / 2, { size: clamp(dmg / 6, 0.6, 3) });
  if (h.sfx) sfx.play(h.sfx);
  sfx.hit(kb / 220);
  if (kb > 140) shake(Math.min(8, kb / 40));
  return 'hit';
}

// A hit from something that isn't a move (a stage hazard, a hook): pushes the
// target away from fromX. attacker can be null.
function hitFighter(target, h, fromX, attacker) {
  if (!target || target.state === 'dead' || target.invuln > 0 || target.intang > 0) return 'miss';
  const dir = Math.sign(target.x - fromX) || 1;
  return applyHit(attacker || null, target, h, dir, { hx: target.x, hy: target.y - target.h / 2 });
}

// The shield shatters: the fighter pops up and is dizzy for a while.
function shieldBreak(t) {
  t.shield = SHIELD_MAX * 0.4;
  t.state = 'dizzy';
  t.stunT = SHIELD_BREAK_STUN;
  t.ground = null;
  t.vy = -5;
  t.sf = 0;
  sfx.play('shieldBreak');
  spawnFx('ring', t.x, t.y - t.h / 2, { size: 2 });
}

// Status effects: 'poison' and 'burn' (damage over time), 'slow', 'stun' (dizzy).
function applyStatus(t, kind, frames) {
  if (kind === 'stun') {
    if (t.state === 'dead') return;
    releaseGrab(t);
    t.move = null;
    t.state = 'dizzy';
    t.stunT = frames;
    t.sf = 0;
    return;
  }
  t.status[kind] = Math.max(t.status[kind] || 0, frames);
}

// Poison/burn/slow count down every frame (called from fighter.js).
function tickStatus(f) {
  for (const k of Object.keys(f.status)) {
    f.status[k]--;
    if ((k === 'poison' || k === 'burn') && f.status[k] % POISON_TICK === 0) {
      // Gliscor's Poison Heal: poison heals instead of hurting.
      if (k === 'poison' && f.def.poisonHeal) heal(f, 1, true);
      else { f.dmg = Math.min(999, f.dmg + 1); spawnFx(k === 'burn' ? 'fire' : 'poison', f.x, f.y - f.h, {}); }
    }
    if (f.status[k] <= 0) delete f.status[k];
  }
}

// Heals some damage (never below 0%).
function heal(me, n, quiet) {
  me.dmg = Math.max(0, me.dmg - n);
  spawnFx('heal', me.x, me.y - me.h, {});
  if (!quiet) sfx.play('heal');
}

/* ----- Grabs ----- */

// Lets go of a grab (from either side).
function releaseGrab(f) {
  if (f.grabbed) {
    const t = f.grabbed;
    f.grabbed = null;
    if (t.heldBy === f) {
      t.heldBy = null;
      if (t.state === 'held') { t.state = t.ground ? 'idle' : 'air'; t.sf = 0; }
    }
  }
  if (f.heldBy) {
    const g = f.heldBy;
    f.heldBy = null;
    if (g.grabbed === f) {
      g.grabbed = null;
      if (g.state === 'grabbing' || (g.state === 'move' && (g.move.throw || g.move.pummel))) { g.state = g.ground ? 'idle' : 'air'; g.move = null; }
    }
  }
}

// a grabs t.
function startGrab(a, t) {
  releaseGrab(t);
  a.state = 'grabbing';
  a.move = null;
  a.sf = 0;
  a.grabbed = t;
  a.holdT = GRAB_HOLD(t.dmg);
  a.vx = 0;
  t.state = 'held';
  t.heldBy = a;
  t.move = null;
  t.launch = null;
  t.vx = t.vy = 0;
  t.face = -a.face;
  sfx.play('grab');
}

// Breaking free: both fighters are pushed apart.
function breakGrab(a) {
  const t = a.grabbed;
  releaseGrab(a);
  if (!t) return;
  a.state = a.ground ? 'idle' : 'air';
  t.state = t.ground ? 'idle' : 'air';
  a.vx = -a.face * 1.6;
  t.vx = a.face * 1.6;
  t.intang = 10;
}

/* ----- Resolving hits each frame ----- */

function resolveHits() {
  const live = G.fighters.filter(f => f.state !== 'dead');

  for (const a of live) {
    if (a.state !== 'move' || a.hitlag > 0) continue;
    const m = a.move;

    // Grab boxes.
    if (m.grab && inWin(a.mf, m.grab.f)) {
      const gx = a.x + m.grab.x * a.face, gy = a.y + m.grab.y;
      for (const t of live) {
        if (t === a || sameTeam(a, t) || t.invuln > 0 || t.intang > 0) continue;
        if (['held', 'ledge', 'respawn', 'getup'].includes(t.state) || t.heldBy) continue;
        if (!t.ground && t.state === 'hitstun' && t.tumble) continue;
        if (touches(gx, gy, m.grab.r, t)) { startGrab(a, t); break; }
      }
      if (a.state === 'grabbing') continue;
    }

    if (!m.hits) continue;
    for (let i = 0; i < m.hits.length; i++) {
      const h = m.hits[i];
      if (!inWin(a.mf, h.f)) continue;
      const hx = a.x + h.x * a.face, hy = a.y + h.y;
      const key = h.id === undefined ? i : h.id;

      // The Smash Ball can be hit too.
      if (G.ball && !a.hitList.has('ball:' + key) && dist(hx, hy, G.ball.x, G.ball.y) < h.r + G.ball.r) {
        a.hitList.add('ball:' + key);
        hitBall(a, h.dmg || 1, a.face);
      }

      for (const t of live) {
        if (t === a || sameTeam(a, t)) continue;
        const tk = t.uid + ':' + key;
        if (a.hitList.has(tk)) continue;
        if (t.invuln > 0 || t.intang > 0 || t.state === 'respawn') continue;
        if (t.state === 'held' && t.heldBy === a) continue;   // you can't hit the one you're holding
        if (!touches(hx, hy, h.r, t)) continue;
        a.hitList.add(tk);
        // Counters: t was ready for it.
        if (t.state === 'move' && t.move.counter && inWin(t.mf, t.move.counter.f)) {
          triggerCounter(t, a, h.dmg || 0);
          a.hitlag = 12;
          continue;
        }
        applyHit(a, t, h, h.reverse ? -a.face : a.face, { hx, hy });
        if (m.hit) m.hit(a, t, h);
        if (a.state !== 'move') break;   // the hook may have ended the move
      }
      if (a.state !== 'move') break;
    }
  }
}

// t countered attacker a.
function triggerCounter(t, a, dmg) {
  const then = t.move.counter.then;
  t.face = Math.sign(a.x - t.x) || t.face;
  t.vars.counterDmg = dmg;
  t.vars.counterFoe = a;
  doMove(t, then);
  t.intang = Math.max(t.intang, 12);
  spawnFx('shine', t.x, t.y - t.h / 2, { size: 1.5 });
  sfx.play('shield');
}

const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

/* ----- Projectiles ----- */

let projId = 0;
// Fires a projectile from fighter `me` (see the PROJECTILES notes in registry.js).
function spawnProjectile(me, spec) {
  const p = Object.assign({
    vx: 0, vy: 0, grav: 0, life: 90, r: 5, dmg: 5, ang: 361, bkb: 20, kbg: 30,
    bounce: 0, pierce: false, reflectable: true, maxHits: 1, hits: 0, mul: 1,
  }, spec);
  p.uid = ++projId;
  p.owner = me;
  p.face = me.face;
  p.x = me.x + (spec.x || 0) * me.face;
  p.y = me.y + (spec.y || 0);
  p.vx = (spec.vx || 0) * me.face;
  p.t = 0;
  p.hitSet = new Set();
  G.projs.push(p);
  return p;
}

function updateProjectiles() {
  for (const p of G.projs) {
    p.t++;
    if (p.tick) p.tick(p);
    if (p.dead) continue;
    p.vy += p.grav;
    const prevY = p.y;
    p.x += p.vx;
    p.y += p.vy;
    if (p.vx) p.face = Math.sign(p.vx);
    // Platforms: bounce on top, vanish in walls.
    if (!p.ghost) {
      for (const pl of G.stage.platforms) {
        if (p.x < pl.x || p.x > pl.x + pl.w) continue;
        if (p.vy >= 0 && prevY <= pl.y && p.y >= pl.y) {
          if (p.bounce) { p.y = pl.y; p.vy = -p.bounce; }
          else if (p.slide) { p.y = pl.y; p.vy = 0; }
          else { p.dead = true; spawnFx('smoke', p.x, p.y, {}); }
        } else if (!pl.soft && p.y > pl.y + 2 && p.y < pl.y + (pl.h || 0)) {
          p.dead = true;
          spawnFx('smoke', p.x, p.y, {});
        }
      }
    }
    if (--p.life <= 0) p.dead = true;
    if (Math.abs(p.x) > 900 || p.y > 600 || p.y < -700) p.dead = true;
    if (p.dead) continue;

    // The Smash Ball.
    if (G.ball && !p.hitSet.has('ball') && dist(p.x, p.y, G.ball.x, G.ball.y) < p.r + G.ball.r) {
      p.hitSet.add('ball');
      hitBall(p.owner, p.dmg, p.face);
      if (!p.pierce) { p.dead = true; continue; }
    }

    for (const t of G.fighters) {
      if (t.state === 'dead' || sameTeam(p.owner, t) || p.hitSet.has(t.uid)) continue;
      if (t.invuln > 0 || t.intang > 0 || t.state === 'respawn') continue;
      // Reflectors (Mario's Cape and friends) turn it around.
      if (p.reflectable && t.state === 'move' && t.move.reflect && inWin(t.mf, t.move.reflect.f)) {
        const R = t.move.reflect;
        if (dist(p.x, p.y, t.x + R.x * t.face, t.y + R.y) < R.r + p.r) {
          p.vx = -p.vx * 1.2;
          p.vy = -p.vy * 0.5;
          p.owner = t;
          p.mul *= 1.5;
          p.life = Math.max(p.life, 60);
          p.hitSet.clear();
          spawnFx('shine', p.x, p.y, {});
          sfx.play('shield');
          continue;
        }
      }
      if (!touches(p.x, p.y, p.r, t)) continue;
      p.hitSet.add(t.uid);
      if (t.state === 'move' && t.move.counter && inWin(t.mf, t.move.counter.f)) {
        triggerCounter(t, p.owner, p.dmg);
        p.dead = true;
        break;
      }
      const res = applyHit(p.owner, t, p, p.face || 1, { proj: true, mul: p.mul, noMul: true, hx: p.x, hy: p.y });
      if (p.hitHook) p.hitHook(p, t, res);
      if (++p.hits >= p.maxHits && !p.pierce) { p.dead = true; break; }
    }
  }
  G.projs = G.projs.filter(p => !p.dead);
}

/* ----- Effects (sparks, smoke...) and speech bubbles ----- */

// spawnFx('spark', x, y, { size, life, color, vx, vy, text })
function spawnFx(type, x, y, opts) {
  opts = opts || {};
  G.fx.push(Object.assign({ type, x, y, t: 0, life: FX_LIFE[type] || 20, size: 1, vx: 0, vy: 0 }, opts));
}
const FX_LIFE = { spark: 12, bigspark: 20, smoke: 24, dust: 16, fire: 20, zap: 14, coin: 40, heal: 30,
  ring: 24, shine: 14, poison: 24, ko: 60, star: 30, text: 50 };

function updateFx() {
  for (const e of G.fx) { e.t++; e.x += e.vx; e.y += e.vy; }
  G.fx = G.fx.filter(e => e.t < e.life);
}

// A speech bubble over a fighter's head, e.g. say(me, "LET'S GO GAMBLING!", 70).
function say(me, text, frames) {
  me.sayText = text;
  me.sayT = frames || 60;
}

// Shakes the camera.
function shake(n) { G.shake = Math.max(G.shake, n); }

/* ----- The Smash Ball ----- */

function updateBall() {
  if (!G.rules.ball) return;
  if (!G.ball) {
    if (G.t >= G.ballNext && !G.fighters.some(f => f.finalReady || (f.state === 'move' && f.moveName === 'final'))) {
      const c = G.stage.cam;
      G.ball = { x: rand(c.l + 60, c.r - 60), y: c.t + 30, vx: rand(-1, 1), vy: 0.5, hp: BALL_HP, r: 8, t: 0, hitT: 0 };
    }
    return;
  }
  const b = G.ball;
  b.t++;
  if (b.hitT > 0) b.hitT--;
  // Drift around lazily, staying inside the camera area.
  b.vx += Math.cos(b.t / 70) * 0.02;
  b.vy += Math.sin(b.t / 55) * 0.02;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > BALL_SPEED * 2) { b.vx *= 0.95; b.vy *= 0.95; }
  b.x += b.vx;
  b.y += b.vy;
  const c = G.stage.cam;
  if (b.x < c.l + 20 || b.x > c.r - 20) b.vx = -b.vx;
  if (b.y < c.t + 20 || b.y > -20) b.vy = -b.vy;
  b.x = clamp(b.x, c.l + 20, c.r - 20);
  b.y = clamp(b.y, c.t + 20, -20);
}

function hitBall(a, dmg, dir) {
  const b = G.ball;
  if (!b || !a) return;
  b.hp -= dmg;
  b.vx = dir * 2;
  b.vy = -1;
  b.hitT = 8;
  spawnFx('spark', b.x, b.y, { size: 1 });
  sfx.hit(0.3);
  if (b.hp <= 0) {
    const owner = a.leader || a;
    owner.finalReady = true;
    G.ball = null;
    G.ballNext = G.t + randInt(BALL_WAIT[0], BALL_WAIT[1]);
    spawnFx('ring', b.x, b.y, { size: 3 });
    sfx.play('ball');
  }
}
