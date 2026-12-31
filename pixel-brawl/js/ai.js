/* =====================================================================
   ai.js: the CPU fighters.

   A CPU doesn't cheat: each frame it fills in the same controls (f.in)
   a player would, and the normal rules in fighter.js do the rest.

   How it thinks, in order:
   1. Off the stage? Get back (jump, glide, up special toward the ledge).
   2. Hanging on a ledge? Pick a way to get up.
   3. Grabbing someone? Throw them. Being grabbed? Mash.
   4. Is an attack about to hit it? Maybe shield or dodge (higher levels
      do this more often).
   5. Is an opponent where one of its moves would hit? Use it. It knows
      where each move hits because it reads the move's hitboxes (see
      moveReach below), so every fighter's CPU uses that fighter's moves.
   6. Otherwise walk/run/jump toward its target (or the Smash Ball).
   Its "level" (1-9, config.js CPU_LEVELS) sets how quickly it reacts,
   how often it shields and how well it picks moves.
   ===================================================================== */

// Where a move can hit, worked out once per move from its hitboxes:
// { x1, x2, y1, y2 } relative to the feet (x forward), and the first active frame.
const reachCache = new WeakMap();
function moveReach(m) {
  if (reachCache.has(m)) return reachCache.get(m);
  let r = null;
  const boxes = (m.hits || []).concat(m.grab ? [m.grab] : []);
  for (const h of boxes) {
    // Hitboxes move with the fighter: add how far the move carries it (roughly).
    let carry = 0;
    if (m.vel) for (const [n, v] of m.vel) if (n <= h.f[0] && v.vx) carry += v.vx * Math.min(8, h.f[0] - n);
    const box = { x1: h.x + carry - h.r, x2: h.x + carry + h.r, y1: h.y - h.r, y2: h.y + h.r, start: h.f[0],
      dmg: h.dmg || 0, kb: (h.bkb || 0) + (h.kbg || 0) };
    if (!r) r = box;
    else {
      r.x1 = Math.min(r.x1, box.x1); r.x2 = Math.max(r.x2, box.x2);
      r.y1 = Math.min(r.y1, box.y1); r.y2 = Math.max(r.y2, box.y2);
      r.start = Math.min(r.start, box.start);
      r.dmg = Math.max(r.dmg, box.dmg); r.kb = Math.max(r.kb, box.kb);
    }
  }
  if (r && m.smash) r.start += 2;
  reachCache.set(m, r);
  return r;
}

// The moves a CPU may choose from, and the controls that start each one.
const GROUND_CHOICES = [
  ['jab', { attack: true }], ['ftilt', { attack: true, x: 'f' }], ['utilt', { attack: true, y: -1 }],
  ['dtilt', { attack: true, y: 1 }], ['fsmash', { attack: true, smash: true, x: 'f' }],
  ['usmash', { attack: true, smash: true, y: -1 }], ['dsmash', { attack: true, smash: true, y: 1 }],
  ['grab', { grab: true }], ['nspec', { special: true }], ['sspec', { special: true, x: 'f' }],
  ['dspec', { special: true, y: 1 }], ['uspec', { special: true, y: -1 }],
];
// While running: the dash attack, plus the moves that don't need a direction
// (Attack with a direction while running always comes out as the dash attack).
const RUN_CHOICES = [['dash', { attack: true, x: 'f' }]].concat(GROUND_CHOICES.filter(([, c]) => !c.x || c.smash || c.special));
const AIR_CHOICES = [
  ['nair', { attack: true }], ['fair', { attack: true, x: 'f' }], ['bair', { attack: true, x: 'b' }],
  ['uair', { attack: true, y: -1 }], ['dair', { attack: true, y: 1 }],
  ['nspec', { special: true }], ['sspec', { special: true, x: 'f' }], ['dspec', { special: true, y: 1 }],
];

function updateCPU(f) {
  const L = CPU_LEVELS[f.cpu.level];
  const ai = f.ai || (f.ai = { wait: 0, plan: null, target: null, hold: null, recent: [], chargeT: 0 });
  const i = blankInput();
  f.in = i;
  if (f.state === 'dead' || f.hitlag > 0 && f.state !== 'move') { keepHolding(f, ai, i); return; }

  // Keep holding Attack while charging a smash.
  if (f.state === 'move' && f.move.smash && ai.chargeT > 0) { ai.chargeT--; i.attack = true; return; }
  // Keep holding Special for moves that charge or hover (neutral specials, copters).
  if (f.state === 'move' && ai.holdSpecial > 0) { ai.holdSpecial--; i.special = true; }

  const main = mainPlatform();
  const target = chooseTarget(f, ai);

  // ----- 1. Respawn platform: hop off soon.
  if (f.state === 'respawn') { if (f.sf > 30 + randInt(0, 40)) i.x = target ? Math.sign(target.x - f.x) || 1 : 1; return; }

  // ----- 2. Ledge: pick a get-up option after a short wait.
  if (f.state === 'ledge') {
    if (f.ledgeT > 10 + L.react) {
      const r = Math.random();
      const L2 = f.ledge;
      if (r < 0.4) i.x = -L2.side;
      else if (r < 0.6) i.attack = true;
      else if (r < 0.8) i.jump = true;
      else i.shield = true;
    }
    return;
  }

  // ----- 3. Grabs.
  if (f.state === 'grabbing') {
    if (f.sf > 8 + randInt(0, 10)) {
      const ts = f.grabbed;
      const nearEdge = main && (Math.abs(f.x - main.x) < 50 || Math.abs(f.x - (main.x + main.w)) < 50);
      const backToEdge = main && ((f.face > 0 && f.x - main.x < 60) || (f.face < 0 && main.x + main.w - f.x < 60));
      if (ts && ts.dmg > 100 && backToEdge) i.x = -f.face;
      else if (ts && ts.dmg > 100 && nearEdge) i.x = f.face;
      else i[['x', 'y'][randInt(0, 1)]] = pick([-1, 1]);
      if (Math.random() < 0.3) { i.x = 0; i.y = 0; i.attack = f.sf % 8 === 0; }
    }
    return;
  }
  if (f.state === 'held') { if (Math.random() < 0.1 + L.aggro * 0.3) i.attack = f.sf % 2 === 0; return; }

  if (['hitstun', 'down', 'dizzy', 'getup', 'land', 'jumpsquat'].includes(f.state)) {
    if (f.state === 'down' && f.sf > 14) i.jump = Math.random() < 0.2;
    if (f.state === 'jumpsquat') i.jump = ai.fullHop !== false;
    return;
  }

  // ----- 4. Off the stage: recover.
  // In the middle of an attack (or falling helpless), only steer back toward
  // the stage. Pressing Jump or Special now would do nothing, and because a
  // button only counts when it's first pressed, holding it until the attack
  // ends would waste the double jump and the up special.
  if (main && !f.ground && isOffstage(f, main)) {
    if (f.state === 'move' || f.state === 'helpless') { i.x = f.x < main.x + main.w / 2 ? 1 : -1; return; }
    recover(f, ai, i, main);
    return;
  }

  if (f.state === 'move') {
    // Mid-move: drift toward the target, and keep jab chains going.
    if (target && !f.ground) i.x = Math.sign(target.x - f.x) * 0.6;
    if (f.move.next && target && Math.abs(target.x - f.x) < 30 && Math.random() < L.aggro) i.attack = f.sf % 3 === 0;
    if (f.move.rapid && target && Math.abs(target.x - f.x) < 30) i.attack = true;
    return;
  }
  if (f.state === 'shield') {
    // Let go after a while (or grab out of shield when they're close).
    if (target && Math.abs(target.x - f.x) < 22 && f.shieldstun === 0 && Math.random() < L.aggro * 0.5) { i.grab = true; return; }
    if (ai.shieldT > 0) { ai.shieldT--; i.shield = true; }
    return;
  }

  if (ai.wait > 0) ai.wait--;

  // ----- 5. Defend.
  if (target && f.state !== 'dodge' && threatened(f, target) && Math.random() < L.shield) {
    if (f.ground) {
      const r = Math.random();
      if (r < 0.6) { i.shield = true; ai.shieldT = randInt(8, 20); }
      else if (r < 0.8) { i.shield = true; i.y = 1; }
      else { i.jump = true; ai.fullHop = true; }
    } else if (!f.airDodged && Math.random() < 0.4) i.shield = true;
    return;
  }
  // Dodge projectiles flying at it.
  for (const p of G.projs) {
    if (sameTeam(p.owner, f)) continue;
    const dx = f.x - p.x, comes = Math.sign(p.vx) === Math.sign(dx);
    if (comes && Math.abs(dx) < 40 && Math.abs(p.y - (f.y - f.h / 2)) < 20 && Math.random() < L.shield * 0.6) {
      if (f.ground) { if (Math.random() < 0.5) { i.shield = true; ai.shieldT = 10; } else { i.jump = true; ai.fullHop = false; } }
      return;
    }
  }

  // ----- 6. Attack.
  if (target && ai.wait <= 0 && chooseAttack(f, ai, i, target, L)) return;

  // The Smash Ball is worth chasing if no one is close.
  let goal = target;
  if (G.ball && (!target || Math.abs(target.x - f.x) > 60)) goal = { x: G.ball.x, y: G.ball.y + 14, isBall: true };
  if (G.ball && Math.hypot(G.ball.x - f.x, G.ball.y - (f.y - f.h / 2)) < 30) { i.attack = true; i.x = Math.sign(G.ball.x - f.x); return; }

  // ----- 7. Move toward the goal.
  if (goal) approachGoal(f, ai, i, goal, main, L);
}

function keepHolding(f, ai, i) {
  if (f.state === 'move' && f.move.smash && ai.chargeT > 0) i.attack = true;
}

// The closest opponent (sticking with the old one unless another is much closer).
function chooseTarget(f, ai) {
  const opps = opponents(f).filter(o => o.state !== 'respawn' || true);
  if (!opps.length) return null;
  let best = null, bd = Infinity;
  for (const o of opps) {
    let d = Math.hypot(o.x - f.x, (o.y - f.y) * 1.5);
    if (o === ai.target) d *= 0.7;
    if (o.state === 'respawn') d += 200;
    if (d < bd) { bd = d; best = o; }
  }
  ai.target = best;
  return best;
}

function isOffstage(f, main) {
  return f.x < main.x - 4 || f.x > main.x + main.w + 4 || f.y > main.y + 8;
}

// Is the target's attack about to hit f?
function threatened(f, t) {
  if (t.state !== 'move' || !t.move.hits) return false;
  const r = moveReach(t.move);
  if (!r) return false;
  const lead = CPU_LEVELS[f.cpu.level].react;
  // Only moves that haven't finished yet.
  const lastActive = Math.max(...t.move.hits.map(h => h.f[1]));
  if (t.mf > lastActive) return false;
  if (r.start - t.mf > lead + 6) return false;
  const rx = (f.x - t.x) * t.face, ry = f.y - t.y;
  return rx + f.w / 2 > r.x1 - 6 && rx - f.w / 2 < r.x2 + 6 && ry > r.y1 - 6 && ry - f.h < r.y2 + 6;
}

// Picks a move that would hit where the target will be. Fills i and returns true if it attacks.
function chooseAttack(f, ai, i, t, L) {
  if (t.state === 'respawn' || t.invuln > 0 && t.state !== 'hitstun') return false;
  // While running, an attack with a direction is the dash attack, so add it then.
  const choices = !f.ground ? AIR_CHOICES : f.state === 'run' ? RUN_CHOICES : GROUND_CHOICES;
  const moves = f.def.moves;
  const options = [];
  for (const [name, ctl] of choices) {
    let m = moves[name];
    if (!f.ground && moves[name + 'Air']) m = moves[name + 'Air'];
    if (!m) continue;
    const use = (m.ai && m.ai.use) || 'attack';
    if (use === 'never' || use === 'recover') continue;
    if (use === 'buff') { if (Math.random() < 0.004 * L.smart * 10 && Math.abs(t.x - f.x) > 70) options.push({ name, ctl, score: 3 }); continue; }
    if (use === 'counter') { if (t.state === 'move' && threatened(f, t) && Math.random() < L.smart * 0.5) options.push({ name, ctl, score: 20 }); continue; }
    if (use === 'projectile' || (m.ai && m.ai.range)) {
      const range = (m.ai && m.ai.range) || 160;
      const dx = Math.abs(t.x - f.x), dy = Math.abs(t.y - f.y);
      if (dx > 40 && dx < range && dy < 40 && Math.random() < 0.08 + L.aggro * 0.1) {
        options.push({ name, ctl, score: 4 + Math.random() * 4, face: Math.sign(t.x - f.x) });
      }
      if (use === 'projectile') continue;
    }
    const r = moveReach(m);
    if (!r) continue;
    // Where will the target be when this move comes out?
    const lead = Math.min(r.start, 20);
    const tx = t.x + (t.vx + (t.launch ? t.launch.vx : 0)) * lead * 0.8;
    const ty = t.y + (t.vy + (t.launch ? t.launch.vy : 0)) * lead * 0.5;
    const myX = f.x + f.vx * lead * 0.5, myY = f.y + (f.ground ? 0 : f.vy * lead * 0.5);
    for (const dir of [1, -1]) {
      // Moves that use 'b' (back air) face away; others can turn to face.
      let face = ctl.x === 'b' ? -dir : dir;
      if (!f.ground && ctl.x !== 'b' && ctl.x !== 'f' && face !== f.face) continue;  // can't turn in the air
      if (!f.ground && ctl.x === 'f' && face !== f.face) continue;
      if (!f.ground && ctl.x === 'b' && -face !== f.face) continue;
      const rx = (tx - myX) * face, ry = ty - myY;
      const fits = rx + t.w / 2 > r.x1 && rx - t.w / 2 < r.x2 && ry > r.y1 - 2 && ry - t.h < r.y2 + 2;
      if (!fits) continue;
      // Score: damage, plus knockback when they're at a high % (to KO), minus slowness.
      let score = r.dmg * 1.2 - r.start * 0.35 + (t.dmg > 90 ? r.kb * 0.08 : 0) + Math.random() * 6;
      if (name === 'grab' && t.state === 'shield') score += 12;
      if (t.state === 'shield' && name !== 'grab') score -= 6;
      if (ai.recent.includes(name)) score -= 4;   // don't spam the same move
      options.push({ name, ctl, score, face: ctl.x === 'b' ? -face : face });
      break;
    }
  }
  if (!options.length) return false;
  if (Math.random() > L.aggro + 0.15) { ai.wait = randInt(2, L.react); return false; }
  options.sort((a, b) => b.score - a.score);
  const choice = Math.random() < L.smart ? options[0] : pick(options);
  // Fill in the controls.
  const c = choice.ctl;
  const face = choice.face || f.face;
  if (c.attack) i.attack = true;
  if (c.special) i.special = true;
  if (c.grab) i.grab = true;
  if (c.smash) i.smash = true;
  if (c.x === 'f') i.x = face;
  else if (c.x === 'b') i.x = -f.face;
  else if (f.ground && face !== f.face && !c.y) {
    // Turn around first (a tilt turns you; a jab doesn't).
    if (choice.name === 'jab' || choice.name === 'grab' || choice.name === 'nspec') { i.x = face * 0.4; i.attack = false; i.grab = false; i.special = false; return true; }
  }
  if (c.y) i.y = c.y;
  if (choice.name === 'nspec' && f.ground && face !== f.face) { i.x = face * 0.3; i.special = false; return true; }
  if (c.smash) ai.chargeT = t.state === 'hitstun' || t.state === 'down' || t.state === 'dizzy' ? randInt(10, 40) : (Math.random() < 0.3 ? randInt(0, 12) : 0);
  if (c.special) ai.holdSpecial = randInt(10, 40);
  ai.recent.push(choice.name);
  if (ai.recent.length > 3) ai.recent.shift();
  ai.wait = Math.floor(L.react * 0.5);
  return true;
}

// Walk, run and jump toward the goal.
function approachGoal(f, ai, i, g, main, L) {
  const dx = g.x - f.x, dy = g.y - f.y;
  const adx = Math.abs(dx);
  const dir = Math.sign(dx) || f.face;
  // Don't walk off the stage after someone who's offstage: wait at the edge (and edge-guard).
  let tx = g.x;
  if (main && !g.isBall && (g.x < main.x + 6 || g.x > main.x + main.w - 6)) {
    tx = clamp(g.x, main.x + 10, main.x + main.w - 10);
    if (!g.ground && Math.random() < L.edge * 0.05 && Math.abs(f.x - tx) < 20 && g.y > main.y - 40) {
      // Jump off to hit them on the way back (higher levels only).
      i.jump = true; i.x = dir; ai.fullHop = false;
      return;
    }
  }
  const ddx = tx - f.x;
  if (Math.abs(ddx) > 14) {
    i.x = Math.sign(ddx);
    if (Math.abs(ddx) > 50) i.run = true;
  } else if (adx < 14 && f.face !== dir) {
    i.x = dir * 0.3;
  }
  if (f.ground) {
    // The goal is above: jump. Below on a soft platform: drop through.
    if (dy < -36 && adx < 70 && Math.random() < 0.15) { i.jump = true; ai.fullHop = dy < -50; }
    else if (dy > 30 && f.ground.soft && adx < 60 && Math.random() < 0.1) { i.y = 1; i.x = 0; }
    else if (Math.random() < 0.006 * L.aggro * 10) { i.jump = true; ai.fullHop = Math.random() < 0.5; }   // a random hop now and then
  } else {
    if (dy < -30 && f.vy > 0 && f.jumpsLeft > 0 && Math.random() < 0.08) i.jump = true;
    if (dy > 40 && f.vy > 0 && main && f.x > main.x && f.x < main.x + main.w) i.y = 1;   // fast fall onto them
  }
}

// Getting back to the stage.
function recover(f, ai, i, main) {
  const s = f.def.stats;
  const left = f.x < main.x + main.w / 2;
  const ledgeX = left ? main.x : main.x + main.w;
  const toward = left ? 1 : -1;
  i.x = toward;
  const below = f.y - main.y;       // positive: under the stage top
  const far = Math.abs(f.x - ledgeX);
  // Use the double jump when falling.
  if (f.jumpsLeft > 0 && f.vy > 0.5 && (below > -10 || far > 60)) { i.jump = true; return; }
  // Glide toward the stage (Gliscor, Knuckles).
  if (s.glide && f.jumpsLeft === 0 && below < 30 && far > 20) { i.jump = true; return; }
  // Up special when out of jumps and low or far.
  const up = f.def.moves.uspec;
  if (f.jumpsLeft === 0 && f.state !== 'helpless' && f.vy > 0 && (below > -20 || far > 70) && !ai.usedUp) {
    i.special = true;
    i.y = -1;
    i.x = toward * 0.6;
    ai.holdSpecial = 40;
    ai.usedUp = true;
    if (up && up.ai && up.ai.side) { i.y = 0; i.x = toward; }
    return;
  }
  // A side special that recovers (some fighters mark theirs with ai.use 'recover').
  const side = f.def.moves.sspecAir || f.def.moves.sspec;
  if (side && side.ai && side.ai.use === 'recover' && f.jumpsLeft === 0 && far > 60 && below < 0 && !ai.usedSide) {
    i.special = true; i.x = toward; ai.usedSide = true;
  }
}

// Reset per-airtime memory on landing (called every frame; cheap).
function cpuLanded(f) {
  if (f.ai && f.ground) { f.ai.usedUp = false; f.ai.usedSide = false; }
}

/* ----- The duo partner (Tanner): copies the leader a few frames late. ----- */
const DUO_DELAY = 8;
function updatePartner(p) {
  const l = p.leader;
  const hist = l.inputHist;
  const old = hist.length > DUO_DELAY ? hist[hist.length - 1 - DUO_DELAY] : blankInput();
  const i = Object.assign({}, old);
  p.in = i;
  if (p.state === 'dead' || l.state === 'dead') return;
  if (p.state === 'held' || p.state === 'grabbing') { i.attack = Math.random() < 0.3; return; }
  // Too far from the leader: walk or jump back to them.
  const dx = l.x - p.x, dy = l.y - p.y;
  if (Math.abs(dx) > 40 && p.state !== 'move') { i.x = Math.sign(dx); i.run = Math.abs(dx) > 70; }
  if (p.ground && dy < -40 && Math.abs(dx) < 60 && p.state !== 'move' && Math.random() < 0.1) i.jump = true;
  // Offstage and the leader is safe: recover like a CPU.
  const main = mainPlatform();
  if (main && !p.ground && isOffstage(p, main) && p.state !== 'move' && p.state !== 'helpless') {
    p.ai = p.ai || { usedUp: false };   // cpuLanded() resets usedUp when it lands
    recover(p, p.ai, i, main);
  }
}
