/* =====================================================================
   fighter.js: what a fighter IS and what it does every frame.

   A fighter is always in exactly one STATE, like 'idle', 'run', 'air',
   'move' (doing an attack), 'shield', 'hitstun' (just got hit), 'ledge'
   (hanging on an edge)... updateFighter() runs the code for the current
   state once per frame: it reads the controls (f.in), decides whether
   to start something new, and changes the speed. physics.js then moves
   the fighter, and combat.js checks the hits.

   The controls come from input.js for the player and from ai.js for
   CPUs, always in the same shape (f.in), so the rules are the same for
   everyone.
   ===================================================================== */

let fighterUid = 0;

// An empty set of controls.
const blankInput = () => ({ x: 0, y: 0, jump: false, attack: false, special: false, shield: false,
  grab: false, taunt: false, smash: false, run: false });

// Makes a fighter from its definition. opts: { cpu, level, alt, stocks, x, y, face }
function makeFighter(def, slot, opts) {
  const s = def.stats;
  const f = {
    def, slot, uid: ++fighterUid,
    cpu: opts.cpu ? { level: opts.level || 3 } : null,
    alt: opts.alt || 0,
    pal: altPalette(def, opts.alt || 0),
    x: opts.x || 0, y: opts.y || 0, vx: 0, vy: 0, face: opts.face || 1,
    w: s.w, h: s.h,
    dmg: 0, stocks: opts.stocks || 3,
    state: 'idle', sf: 0, ground: null,
    jumpsLeft: s.jumps, airDodged: false, fastFall: false, dropT: 0, noSoft: false,
    move: null, moveName: '', mf: 0, hitList: new Set(), charge: 0,
    launch: null, hitstun: 0, tumble: false, hitlag: 0, lag: 0,
    shield: SHIELD_MAX, shieldstun: 0, intang: 0, invuln: 0,
    ledge: null, ledgeCD: 0, ledgeT: 0,
    grabbed: null, heldBy: null, holdT: 0,
    stunT: 0, deadT: 0, dodge: null,
    status: {}, nextHitMul: 1, vars: {}, flash: 0,
    in: blankInput(), prev: blankInput(), pr: {}, inputHist: [],
    finalReady: false, sayText: null, sayT: 0,
    stats: { kos: 0, falls: 0, sds: 0, dealt: 0 },
    lastHitBy: null, lastHitT: -9999,
  };
  return f;
}

// Makes the partner of a duo fighter (Tan & Tanner): same moves, its own body.
function makePartner(leader) {
  const def = leader.def;
  const p = makeFighter(def, leader.slot, { cpu: false, alt: leader.alt, stocks: 1, x: leader.x - 14 * leader.face, y: leader.y, face: leader.face });
  def._duoPals = def._duoPals || [];
  if (!def._duoPals[leader.alt]) {
    const extra = def.duo.alts ? def.duo.alts[leader.alt % def.duo.alts.length] : {};
    def._duoPals[leader.alt] = Object.assign({}, altPalette(def, leader.alt), def.duo.palette, extra);
  }
  p.pal = def._duoPals[leader.alt];
  p.isPartner = true;
  p.leader = leader;
  leader.partner = p;
  if (def.duo.w) p.w = def.duo.w;
  if (def.duo.h) p.h = def.duo.h;
  return p;
}

// Which sprite a fighter shows for a name (a duo partner can have its own versions).
// f.asPartner: the leader took over the partner's body (see swapToPartner).
function spriteFor(f, name) {
  const d = f.def;
  if ((f.isPartner || f.asPartner) && d.duo.sprites && d.duo.sprites[name]) return d.duo.sprites[name];
  return d.sprites[name];
}

// A duo's leader was KO'd but the partner is still fighting: the player (or
// CPU) takes over the partner instead of losing a stock. The leader's fighter
// object stays the one with the controls, stocks and stats, so it simply moves
// into the partner's body (position, damage, what it was doing, its colors),
// and the partner is the one that disappears. The stock is only lost when the
// last one of the pair is KO'd.
function swapToPartner(f) {
  const p = f.partner;
  releaseGrab(f);
  releaseGrab(p);
  const b = G.stage.blast;
  spawnFx('ko', clamp(f.x, b.l + 4, b.r - 4), clamp(f.y, b.t + 4, b.b - 4), { dir: Math.atan2(f.y - G.cam.y, f.x - G.cam.x) });
  sfx.play('ko');
  shake(4);
  for (const k of ['x', 'y', 'vx', 'vy', 'face', 'dmg', 'state', 'sf', 'ground', 'move', 'moveName', 'mf', 'hitList', 'charge',
    'launch', 'hitstun', 'tumble', 'hitlag', 'lag', 'shield', 'shieldstun', 'intang', 'invuln', 'ledge', 'ledgeT', 'ledgeCD',
    'jumpsLeft', 'airDodged', 'fastFall', 'dropT', 'dodge', 'stunT', 'status', 'flash', 'nextHitMul', 'pal', 'w', 'h',
    'lastHitBy', 'lastHitT']) f[k] = p[k];
  f.vars = {};
  f.asPartner = true;
  p.state = 'dead';
  p.deadT = 0;
  p.move = null;
  p.launch = null;
  p.ground = null;
  p.status = {};
  // The other fighters stop holding on to (or aiming at) the one that's gone.
  for (const o of G.fighters) {
    if (o.ai && o.ai.target === p) o.ai.target = f;
    if (o.lastHitBy === p) o.lastHitBy = f;
  }
  spawnFx('text', f.x, f.y - f.h - 8, { text: 'SWITCH!', color: '#ffe060' });
}

/* ----- Starting moves ----- */

// Starts move `name` (an air version 'nameAir' is used in the air if the fighter has one).
function doMove(f, name) {
  let m = f.def.moves[name];
  if (!f.ground && f.def.moves[name + 'Air']) { name += 'Air'; m = f.def.moves[name]; }
  if (!m) {
    if (name === 'taunt' || name === 'final' || name === 'getup') m = DEFAULT_MOVES[name];
    if (!m) return false;
  }
  f.move = m;
  f.moveName = name;
  f.mf = -1;
  f.state = 'move';
  f.sf = 0;
  f.charge = 0;
  f.hitList = new Set();
  f.fastFall = false;
  if (m.start) m.start(f);
  return true;
}

// Moves every fighter can do even if its file leaves them out.
const DEFAULT_MOVES = {
  taunt: { len: 50, pose: [[0, 'taunt']], ai: { use: 'never' } },
  getup: { len: 26, pose: [[0, 'crouch'], [8, 'ftilt1'], [18, 'idle']], intang: [0, 10],
    hits: [{ f: [9, 12], x: 12, y: -10, r: 10, dmg: 9, ang: 361, bkb: 60, kbg: 20 }] },
  final: { len: 90, pose: [[0, 'taunt']], intang: [0, 90], ai: { use: 'attack' },
    hits: [{ f: [30, 40], x: 0, y: -14, r: 60, dmg: 30, ang: 50, bkb: 90, kbg: 90 }],
    sfx: [[0, 'final'], [30, 'explode']] },
};

// The direction of a special: neutral, side, up or down.
function specialName(f) {
  const x = f.in.x, y = f.in.y;
  if (y < -0.4 && -y >= Math.abs(x) * 0.8) return 'uspec';
  if (y > 0.4 && y >= Math.abs(x)) return 'dspec';
  if (Math.abs(x) > 0.3) { f.face = Math.sign(x); return 'sspec'; }
  return 'nspec';
}

// A special was pressed: the Final Smash if it's ready, otherwise the right special.
function startSpecial(f) {
  if (f.finalReady && !f.isPartner) {
    f.finalReady = false;
    G.finalT = 40;
    shake(4);
    return doMove(f, 'final');
  }
  // The partner copies the leader's buttons a moment later; it mustn't turn the
  // leader's Final Smash press into a normal special of its own.
  if (f.isPartner && (f.leader.finalReady || (f.leader.state === 'move' && f.leader.moveName === 'final'))) return false;
  return doMove(f, specialName(f));
}

/* ----- Things you can start from the ground or the air ----- */

function groundActions(f) {
  const i = f.in, pr = f.pr;
  if (pr.special) return startSpecial(f);
  if (pr.grab || (i.shield && pr.attack)) return doMove(f, 'grab');
  if (pr.attack) {
    if (i.smash) {
      if (Math.abs(i.x) >= Math.abs(i.y) && i.x !== 0) { f.face = Math.sign(i.x); return doMove(f, 'fsmash'); }
      if (i.y < -0.3) return doMove(f, 'usmash');
      if (i.y > 0.3) return doMove(f, 'dsmash');
      return doMove(f, 'fsmash');
    }
    if (f.state === 'run' && Math.abs(i.x) > 0.3) return doMove(f, 'dash');
    if (i.y < -0.5 && -i.y >= Math.abs(i.x)) return doMove(f, 'utilt');
    if (i.y > 0.5 && i.y >= Math.abs(i.x)) return doMove(f, 'dtilt');
    if (Math.abs(i.x) > 0.5) { f.face = Math.sign(i.x); return doMove(f, 'ftilt'); }
    return doMove(f, 'jab');
  }
  if (pr.jump) { f.state = 'jumpsquat'; f.sf = 0; return true; }
  if (i.shield) { startShield(f); return true; }
  if (pr.taunt) return doMove(f, 'taunt');
  return false;
}

function airActions(f) {
  const i = f.in, pr = f.pr;
  if (pr.special) return startSpecial(f);
  if (pr.attack || pr.grab) {
    const fwd = i.x * f.face;
    if (i.y < -0.5 && -i.y >= Math.abs(i.x)) return doMove(f, 'uair');
    if (i.y > 0.5 && i.y >= Math.abs(i.x)) return doMove(f, 'dair');
    if (fwd > 0.3) return doMove(f, 'fair');
    if (fwd < -0.3) return doMove(f, 'bair');
    return doMove(f, 'nair');
  }
  if (pr.jump && f.jumpsLeft > 0) { doubleJump(f); return true; }
  if (pr.shield && !f.airDodged) { startDodge(f, 'air'); return true; }
  return false;
}

function doubleJump(f) {
  const s = f.def.stats;
  f.jumpsLeft--;
  f.vy = -s.djump;
  f.vx = f.in.x * s.air;
  if (f.in.x) f.face = Math.sign(f.in.x);
  f.fastFall = false;
  f.djumpT = 16;
  f.state = 'air';
  sfx.play('djump');
  spawnFx('dust', f.x, f.y, {});
}

function startShield(f) {
  f.state = 'shield';
  f.sf = 0;
  f.vx *= 0.5;
  sfx.play('shield');
}

// kind: 'spot', 'roll' or 'air'.
function startDodge(f, kind) {
  const d = kind === 'spot' ? SPOT_DODGE : kind === 'roll' ? ROLL : AIR_DODGE;
  f.state = 'dodge';
  f.sf = 0;
  f.dodge = { kind, len: d.len, intang: d.intang, dir: Math.sign(f.in.x) || 0 };
  if (kind === 'air') {
    f.airDodged = true;
    const mag = Math.hypot(f.in.x, f.in.y);
    if (mag > 0.3) { f.vx = (f.in.x / mag) * AIR_DODGE.speed; f.vy = (f.in.y / mag) * AIR_DODGE.speed; f.dodge.directed = true; }
    else { f.vx *= 0.3; f.vy = Math.min(f.vy, 0.5); }
  }
  sfx.play('dodge');
}

/* ----- Landing and leaving the ground (called by physics.js) ----- */

function landed(f) {
  const s = f.def.stats;
  f.jumpsLeft = s.jumps;
  f.airDodged = false;
  f.fastFall = false;
  f.gliding = false;
  const vyBefore = f.vy + (f.launch ? f.launch.vy : 0);
  f.vy = 0;
  if (f.state === 'hitstun' || f.state === 'tumble') {
    // Hit the floor hard while flying: bounce. Otherwise lie down (tumble) or keep sliding.
    if (f.launch && f.launch.vy > 3 && f.state === 'hitstun') {
      f.launch.vy = -f.launch.vy * 0.55;
      f.ground = null;
      spawnFx('dust', f.x, f.y, { size: 1.5 });
      return;
    }
    if (f.tumble || f.state === 'tumble') {
      f.state = 'down'; f.sf = 0; f.launch = null; f.hitstun = 0;
      spawnFx('dust', f.x, f.y, {});
      sfx.play('land');
      return;
    }
    if (f.launch) f.launch.vy = 0;
    return;
  }
  if (f.state === 'move') {
    const m = f.move;
    if (m.landInto) { doMove(f, m.landInto); return; }
    if (m.air || f.moveName.endsWith('Air') || m.helpless) {
      const auto = m.autocancel && m.autocancel.some(w => inWin(f.mf, w));
      setLag(f, auto ? 2 : (m.land || (m.helpless ? HELPLESS_LAND : LAND_LAG + 4)));
      if (m.end) m.end(f);
      f.move = null;
      sfx.play('land');
      return;
    }
    return;   // a ground move that went through the air keeps going
  }
  if (f.state === 'dodge' && f.dodge.kind === 'air') { setLag(f, f.dodge.directed ? 10 : 4); return; }
  if (f.state === 'helpless') { setLag(f, HELPLESS_LAND); sfx.play('land'); return; }
  if (f.state === 'dizzy') return;
  if (f.state === 'air' || f.state === 'respawn') {
    setLag(f, vyBefore > 2.5 ? LAND_LAG : 2);
    spawnFx('dust', f.x, f.y, { size: 0.7 });
    sfx.play('land');
  }
}

// Landing lag: a few frames where the fighter can't act.
function setLag(f, frames) {
  f.state = 'land';
  f.sf = 0;
  f.lag = frames;
}

function leftGround(f) {
  if (['idle', 'walk', 'run', 'crouch', 'land'].includes(f.state)) {
    f.state = 'air';
    f.jumpsLeft = f.def.stats.jumps - 1;
  }
}

/* =====================================================================
   updateFighter: runs once per frame for every fighter.
   ===================================================================== */

function updateFighter(f) {
  // Which buttons were PRESSED this frame (down now, up last frame)?
  const i = f.in, p = f.prev;
  f.pr = {
    jump: i.jump && !p.jump, attack: i.attack && !p.attack, special: i.special && !p.special,
    shield: i.shield && !p.shield, grab: i.grab && !p.grab, taunt: i.taunt && !p.taunt,
    down: i.y > 0.5 && p.y <= 0.5, up: i.y < -0.5 && p.y >= -0.5,
    left: i.x < -0.5 && p.x >= -0.5, right: i.x > 0.5 && p.x <= 0.5,
  };
  // A button pressed during hitlag still counts once the freeze ends ("buffering").
  if (f.hitlag > 0) {
    for (const k of ['jump', 'attack', 'special', 'shield', 'grab']) if (f.pr[k]) f.buffer = { k, t: 10 };
  } else if (f.buffer) {
    f.pr[f.buffer.k] = true;
    if (--f.buffer.t <= 0 || f.state !== 'hitstun') f.buffer = null;
  }
  f.prev = Object.assign({}, i);

  if (f.state === 'dead') { updateDead(f); return; }

  if (f.invuln > 0) f.invuln--;
  if (f.intang > 0) f.intang--;
  if (f.ledgeCD > 0) f.ledgeCD--;
  if (f.dropT > 0) f.dropT--;
  if (f.sayT > 0) f.sayT--;
  if (f.flash > 0) f.flash--;
  if (f.djumpT > 0) f.djumpT--;
  if (f.state !== 'shield' && f.shield < SHIELD_MAX) f.shield = Math.min(SHIELD_MAX, f.shield + SHIELD_REGEN);

  if (f.hitlag > 0) { f.hitlag--; return; }   // frozen for a moment after a hit

  tickStatus(f);
  if (f.state === 'dead') return;
  if (f.def.passive) f.def.passive(f);
  f.sf++;

  const handler = STATES[f.state];
  if (handler) handler(f);

  if (['ledge', 'held', 'dead', 'getup', 'respawn'].includes(f.state)) return;

  // Gravity for everything in the air (moves handle their own).
  if (!f.ground && f.state !== 'move' && f.state !== 'dodge') applyGravity(f, 1);

  // Move (physics.js adds the launch speed from being hit on top of the fighter's own speed).
  moveFighter(f);
  if (f.launch) {
    // Wear the launch off.
    const sp = Math.hypot(f.launch.vx, f.launch.vy);
    if (sp <= KB_DECAY) f.launch = null;
    else { const k = (sp - KB_DECAY) / sp; f.launch.vx *= k; f.launch.vy *= k; }
    if (f.launch && f.ground) {
      f.launch.vx = approach(f.launch.vx, 0, f.def.stats.traction * 1.5);
      if (Math.abs(f.launch.vx) < 0.1) f.launch = null;
    }
  }

  // Grab a ledge?
  if (!f.ground && ['air', 'helpless', 'tumble'].includes(f.state) || (f.state === 'move' && !f.ground && f.move.helpless)) {
    if (f.state !== 'move' || f.mf > 8) {
      const L = findLedge(f);
      if (L) grabLedge(f, L);
    }
  }
}

// Gravity, with a top falling speed (faster while fast-falling).
function applyGravity(f, mul) {
  const s = f.def.stats;
  const slow = f.status.slow ? SLOW_MUL : 1;
  f.vy += s.gravity * mul;
  const cap = (f.fastFall ? s.fastFall : s.fall) * (f.status.slow ? 0.8 : 1);
  if (f.vy > cap) f.vy = cap;
  if (f.gliding && f.vy > s.glide.fall) f.vy = s.glide.fall;
  void slow;
}

// Steering in the air.
function airDrift(f, mul) {
  const s = f.def.stats;
  const top = s.air * (f.status.slow ? SLOW_MUL : 1);
  if (Math.abs(f.in.x) > 0.15) {
    const target = f.in.x * top;
    if (Math.sign(target) !== Math.sign(f.vx) || Math.abs(f.vx) < Math.abs(target)) f.vx = approach(f.vx, target, s.airAcc * mul);
    else f.vx = approach(f.vx, target, s.airFric * mul);
  } else {
    f.vx = approach(f.vx, 0, s.airFric * mul);
  }
}

function friction(f) {
  f.vx = approach(f.vx, 0, f.def.stats.traction);
}

/* ----- One function per state ----- */

const STATES = {
  idle: groundState, walk: groundState, run: groundState, crouch: groundState,

  jumpsquat(f) {
    friction(f);
    const s = f.def.stats;
    if (f.pr.attack && f.in.y < -0.5) { doMove(f, 'usmash'); return; }   // up smash out of a jump
    if (f.pr.special && f.in.y < -0.4) { startSpecial(f); return; }      // up special out of a jump
    if (f.sf >= s.jumpSquat) {
      f.ground = null;
      f.state = 'air';
      f.sf = 0;
      f.vy = -(f.in.jump ? s.jump : s.shortHop);
      if (Math.abs(f.in.x) > 0.2) f.vx = clamp(f.vx + f.in.x * 0.6, -s.air * 1.2, s.air * 1.2);
      f.jumpsLeft = s.jumps - 1;
      sfx.play('jump');
      spawnFx('dust', f.x, f.y, { size: 0.6 });
    }
  },

  land(f) {
    friction(f);
    if (f.sf >= f.lag) f.state = 'idle';
  },

  air(f) {
    if (airActions(f)) return;
    const s = f.def.stats;
    airDrift(f, 1);
    if (f.pr.down && f.vy > -1.5) { f.fastFall = true; f.vy = Math.max(f.vy, s.fastFall * 0.8); }
    // Gliding (Gliscor, Knuckles): hold jump while falling once your jumps are used.
    f.gliding = !!(s.glide && f.in.jump && f.jumpsLeft === 0 && f.vy >= 0 && !f.fastFall);
    if (f.gliding) {
      if (Math.abs(f.in.x) > 0.3 && Math.sign(f.in.x) !== f.face && f.sf % 12 === 0) f.face = Math.sign(f.in.x);
      f.vx = approach(f.vx, f.face * s.glide.speed, 0.15);
    }
  },

  tumble(f) {
    // Falling after a strong hit: you can act again, but you're spinning.
    if (airActions(f)) return;
    airDrift(f, 0.7);
  },

  helpless(f) {
    airDrift(f, 0.6);
  },

  move(f) { updateMove(f); },

  hitstun(f) {
    f.hitstun--;
    if (f.ground) friction(f);
    if (f.hitstun <= 0) {
      f.state = f.ground ? 'idle' : (f.tumble ? 'tumble' : 'air');
      f.sf = 0;
    }
  },

  down(f) {
    friction(f);
    // Lying on the floor; get up after a moment, or sooner if you press something.
    const any = f.pr.attack || f.pr.jump || f.pr.shield || f.pr.special || Math.abs(f.in.x) > 0.5;
    if (f.sf >= KNOCKDOWN || (f.sf > 10 && any)) {
      f.state = 'idle';
      f.intang = 12;
    }
  },

  dizzy(f) {
    if (f.ground) friction(f);
    if (--f.stunT <= 0) { f.state = f.ground ? 'idle' : 'air'; f.sf = 0; }
  },

  shield(f) {
    friction(f);
    f.shield -= SHIELD_DRAIN;
    if (f.shield <= 0) { shieldBreak(f); return; }
    if (f.shieldstun > 0) { f.shieldstun--; return; }
    if (f.pr.jump) { f.state = 'jumpsquat'; f.sf = 0; return; }
    if (f.pr.attack || f.pr.grab) { doMove(f, 'grab'); return; }
    if (f.pr.down) { startDodge(f, 'spot'); return; }
    if (f.pr.left || f.pr.right) { startDodge(f, 'roll'); return; }
    if (!f.in.shield) setLag(f, SHIELD_DROP);
  },

  dodge(f) {
    const d = f.dodge;
    if (inWin(f.sf, d.intang)) f.intang = Math.max(f.intang, 1);
    if (d.kind === 'roll') {
      f.vx = f.sf >= 4 && f.sf <= 20 ? d.dir * ROLL.speed : approach(f.vx, 0, 0.5);
      if (f.sf === d.len) f.face = -d.dir || f.face;
    } else if (d.kind === 'spot') {
      friction(f);
    } else {
      // Air dodge: glide in the chosen direction, slowing down, then fall.
      if (d.directed) { f.vx *= 0.9; f.vy *= 0.9; if (f.sf > 14) applyGravity(f, 0.6); }
      else { airDrift(f, 0.6); applyGravity(f, 0.7); }
    }
    if (f.sf >= d.len) { f.state = f.ground ? 'idle' : 'air'; f.dodge = null; f.sf = 0; }
  },

  grabbing(f) {
    friction(f);
    const t = f.grabbed;
    if (!t || t.heldBy !== f) { f.state = 'idle'; return; }
    holdPosition(f, t);
    if (--f.holdT <= 0) { breakGrab(f); return; }
    if (f.sf < 6) return;
    const x = f.in.x * f.face, y = f.in.y;
    if (y < -0.5) doMove(f, 'uthrow');
    else if (y > 0.5) doMove(f, 'dthrow');
    else if (x > 0.5) doMove(f, 'fthrow');
    else if (x < -0.5) doMove(f, 'bthrow');
    else if (f.pr.attack) doMove(f, 'pummel');
  },

  held(f) {
    // Mash buttons to break out sooner.
    const g = f.heldBy;
    if (!g) { f.state = f.ground ? 'idle' : 'air'; return; }
    if (f.pr.attack || f.pr.special || f.pr.jump || f.pr.shield || f.pr.left || f.pr.right) g.holdT -= 4;
  },

  ledge(f) {
    const L = f.ledge;
    f.vx = f.vy = 0;
    f.ledgeT++;
    f.x = L.x + L.side * (f.w / 2 + 1);
    f.y = L.y + f.h - 3;
    f.face = -L.side;
    if (f.ledgeT > LEDGE_HANG) { dropLedge(f); return; }
    if (f.ledgeT < 8) return;
    const toward = f.in.x * -L.side;
    if (f.pr.jump) {
      // Ledge jump.
      f.state = 'air'; f.sf = 0; f.ledge = null; f.ledgeCD = LEDGE_REGRAB;
      f.vy = -f.def.stats.jump * 1.05;
      f.vx = -L.side * 0.8;
      f.jumpsLeft = f.def.stats.jumps - 1;
      sfx.play('jump');
    } else if (f.pr.attack) {
      climb(f, 'attack');
    } else if (f.pr.shield) {
      climb(f, 'roll');
    } else if ((toward > 0.5 && (f.pr.left || f.pr.right)) || f.pr.up) {
      climb(f, 'normal');
    } else if ((toward < -0.5 && (f.pr.left || f.pr.right)) || f.pr.down) {
      dropLedge(f);
    }
  },

  getup(f) {
    // Climbing up from a ledge (invincible); then the chosen option.
    if (f.sf === 12) {
      const L = f.ledge;
      f.x = L.x - L.side * (f.w / 2 + 3);
      f.y = L.y;
      f.ground = L.p;
      f.ledge = null;
      if (f.getupKind === 'attack') { doMove(f, 'getup'); f.intang = 10; }
      else if (f.getupKind === 'roll') { f.in.x = -L.side; startDodge(f, 'roll'); f.dodge.dir = -L.side; }
      else { f.state = 'idle'; f.intang = 4; }
    }
  },

  respawn(f) {
    // Standing on the respawn platform: leave by moving, jumping or attacking.
    f.vx = f.vy = 0;
    f.invuln = Math.max(f.invuln, RESPAWN_INVULN);
    const go = Math.abs(f.in.x) > 0.5 || f.pr.down || f.pr.jump || f.pr.attack || f.pr.special || f.pr.shield;
    if (f.sf > 20 && (go || f.sf >= RESPAWN_PLATFORM)) {
      f.state = 'air';
      f.ground = null;
      f.jumpsLeft = f.def.stats.jumps;
      f.sf = 0;
      if (f.pr.jump) doubleJump(f);
    }
  },
};

// Standing, walking, running and crouching.
function groundState(f) {
  if (!f.ground) { f.state = 'air'; return; }
  if (groundActions(f)) return;
  const s = f.def.stats, x = f.in.x;
  const slow = f.status.slow ? SLOW_MUL : 1;
  if (f.pr.down && f.ground.soft) {
    // Drop through a soft platform.
    f.ground = null;
    f.dropT = 10;
    f.state = 'air';
    f.jumpsLeft = s.jumps - 1;
    f.vy = 1;
    return;
  }
  if (f.in.y > 0.6 && Math.abs(x) < 0.5) {
    f.state = 'crouch';
    friction(f);
    return;
  }
  if (Math.abs(x) > 0.2) {
    const dir = Math.sign(x);
    if (f.state === 'run' && dir !== f.face) {
      // Turning around while running: skid first.
      f.vx = approach(f.vx, 0, s.traction * 2);
      if (Math.abs(f.vx) < 0.3) f.face = dir;
      return;
    }
    f.face = dir;
    if (f.in.run || f.state === 'run') {
      if (f.state !== 'run') { f.state = 'run'; f.sf = 0; spawnFx('dust', f.x - dir * 6, f.y, { size: 0.6 }); }
      f.vx = approach(f.vx, dir * s.run * slow, f.sf < s.dashFrames ? 0.5 : 0.25);
    } else {
      f.state = 'walk';
      f.vx = approach(f.vx, x * s.walk * slow, 0.2);
    }
  } else {
    if (f.state !== 'idle') { f.state = 'idle'; f.sf = 0; }
    friction(f);
  }
}

// Runs the current move for one frame.
function updateMove(f) {
  const m = f.move;
  f.mf++;
  // Smash attacks: holding Attack pauses at the charge frame (up to 1 second).
  if (m.smash && f.mf === (m.chargeAt || 4) && f.in.attack && f.charge < SMASH_CHARGE) {
    f.charge++;
    f.mf--;
    if (f.charge % 12 === 1) sfx.play('charge');
    if (f.ground) friction(f);
    return;
  }
  const mf = f.mf;
  if (m.vel) for (const [n, v] of m.vel) if (n === mf) {
    if (v.vx !== undefined) f.vx = v.add ? f.vx + v.vx * f.face : v.vx * f.face;
    if (v.vy !== undefined) { f.vy = v.add ? f.vy + v.vy : v.vy; if (v.vy < 0) { f.ground = null; } }
  }
  if (m.proj) for (const [n, spec] of m.proj) if (n === mf) spawnProjectile(f, spec);
  if (m.sfx) for (const [n, name] of m.sfx) if (n === mf) sfx.play(name);
  if (m.throw && mf === m.throw.f && f.grabbed) {
    const t = f.grabbed;
    releaseGrab(f);
    t.state = 'idle';
    applyHit(f, t, m.throw, m.throw.back ? -f.face : f.face, {});
    sfx.play('throw');
  }
  if (m.pummel && mf === m.pummel.f && f.grabbed) {
    f.grabbed.dmg = Math.min(999, f.grabbed.dmg + m.pummel.dmg);
    f.grabbed.flash = 4;
    sfx.hit(0.1);
  }
  if (m.intang && inWin(mf, m.intang)) f.intang = Math.max(f.intang, 1);
  if (m.tick) m.tick(f, mf);
  if (f.state !== 'move' || f.move !== m) return;   // the hook started something else

  // Hold the grabbed fighter in front during pummels and throws.
  if (f.grabbed) holdPosition(f, f.grabbed);

  // Chains (jab -> jab2) and rapid moves.
  if (m.next && f.pr.attack && inWin(mf, m.nextWin || [4, m.len])) { doMove(f, m.next); return; }
  if (m.rapid && f.in.attack && mf >= m.len - 1) { doMove(f, m.rapid); return; }
  if (m.iasa && mf >= m.iasa) {
    if (f.ground ? groundActions(f) : airActions(f)) return;
  }

  // Movement during the move.
  if (f.ground) {
    if (!m.vel || !m.vel.some(([n]) => n <= mf && mf - n < 2)) f.vx = approach(f.vx, 0, f.def.stats.traction * (m.slide ? 0.3 : 1));
  } else {
    airDrift(f, m.drift === undefined ? 1 : m.drift);
    if (!(m.noGravity && inWin(mf, m.noGravity))) {
      if (f.pr.down && f.vy > -1.5 && m.air) f.fastFall = true;
      applyGravity(f, m.gravity === undefined ? 1 : m.gravity);
    }
  }

  if (mf >= m.len) endMove(f);
}

function endMove(f) {
  const m = f.move;
  if (m.end) m.end(f);
  if (f.move !== m) return;
  f.move = null;
  f.sf = 0;
  if (f.grabbed) { f.state = 'grabbing'; return; }
  if (f.ground) f.state = 'idle';
  else f.state = m.helpless ? 'helpless' : 'air';
}

// Keeps a grabbed fighter in front of the grabber.
function holdPosition(g, t) {
  t.x = g.x + g.face * (g.w / 2 + t.w / 2 - 3);
  t.y = g.y - (g.ground ? 0 : 2);
  t.vx = t.vy = 0;
  t.face = -g.face;
  t.ground = g.ground;
}

/* ----- Ledges ----- */

function grabLedge(f, L) {
  f.state = 'ledge';
  f.ledge = L;
  f.ledgeT = 0;
  f.move = null;
  f.launch = null;
  f.vx = f.vy = 0;
  f.fastFall = false;
  f.gliding = false;
  f.jumpsLeft = f.def.stats.jumps;   // grabbing a ledge gives your jumps back
  f.airDodged = false;
  f.intang = Math.max(f.intang, LEDGE_INTANG);
  sfx.play('ledge');
}

function dropLedge(f) {
  f.state = 'air';
  f.sf = 0;
  f.ledge = null;
  f.ledgeCD = LEDGE_REGRAB;
  f.jumpsLeft = f.def.stats.jumps - 1;
  f.vy = 1;
}

function climb(f, kind) {
  f.state = 'getup';
  f.sf = 0;
  f.getupKind = kind;
  f.intang = Math.max(f.intang, 14);
}

/* ----- KOs and respawning ----- */

// Called when a fighter flies past a blast zone.
function koFighter(f) {
  if (f.state === 'dead') return;
  // Tan & Tanner: losing the leader while the partner is still fighting just
  // switches over to the partner (the KO still counts for whoever hit him).
  if (!f.isPartner && f.partner && f.partner.state !== 'dead' && f.partner.state !== 'respawn') {
    if (f.lastHitBy && G.t - f.lastHitT < 480 && f.lastHitBy !== f) f.lastHitBy.stats.kos++;
    swapToPartner(f);
    return;
  }
  releaseGrab(f);
  // Explosion at the edge where they left.
  const b = G.stage.blast;
  spawnFx('ko', clamp(f.x, b.l + 4, b.r - 4), clamp(f.y, b.t + 4, b.b - 4), { dir: Math.atan2(f.y - G.cam.y, f.x - G.cam.x) });
  sfx.play('ko');
  shake(6);
  f.state = 'dead';
  f.deadT = 0;
  f.move = null;
  f.launch = null;
  f.ground = null;
  f.status = {};
  f.finalReady = f.isPartner ? false : f.finalReady;

  if (f.isPartner) return;   // a duo partner doesn't cost a stock
  f.stocks--;
  f.stats.falls++;
  if (f.lastHitBy && G.t - f.lastHitT < 480 && f.lastHitBy !== f) f.lastHitBy.stats.kos++;
  else f.stats.sds++;
  // The partner goes down with its leader.
  if (f.partner && f.partner.state !== 'dead') { f.partner.state = 'dead'; f.partner.deadT = 0; releaseGrab(f.partner); }
}

function updateDead(f) {
  f.deadT++;
  if (f.isPartner) return;   // comes back with its leader
  if (f.stocks <= 0 || G.over) return;
  if (f.deadT >= RESPAWN_WAIT) respawn(f);
}

function respawn(f) {
  const [rx, ry] = G.stage.respawn;
  const side = (G.fighters.filter(o => !o.isPartner).indexOf(f) % 2 ? 1 : -1) * 20;
  Object.assign(f, {
    x: rx + side, y: ry, vx: 0, vy: 0, dmg: 0, state: 'respawn', sf: 0, ground: null,
    launch: null, hitstun: 0, move: null, shield: SHIELD_MAX, invuln: RESPAWN_INVULN,
    jumpsLeft: f.def.stats.jumps, lastHitBy: null, status: {}, nextHitMul: 1, vars: {},
    // Back in its own body, in case it had switched to the partner's.
    asPartner: false, pal: altPalette(f.def, f.alt), w: f.def.stats.w, h: f.def.stats.h,
  });
  f.face = f.x > 0 ? -1 : 1;
  if (f.partner) {
    const p = f.partner;
    Object.assign(p, { x: f.x - 12 * f.face, y: ry, vx: 0, vy: 0, dmg: 0, state: 'respawn', sf: 0, ground: null,
      launch: null, move: null, invuln: RESPAWN_INVULN, status: {}, vars: {}, face: f.face });
  }
}
