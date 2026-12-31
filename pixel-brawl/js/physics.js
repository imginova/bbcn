/* =====================================================================
   physics.js: moving fighters and keeping them on (or off) platforms.

   Every fighter is a box: f.w wide and f.h tall, standing on the point
   (f.x, f.y), the middle of its feet. Each frame its speed (f.vx, f.vy)
   is added to its position, and then we check the platforms:
   - SOLID platforms (the main stage) are like bricks: you land on top,
     bump into their sides (walls) and hit your head on their bottom.
   - SOFT platforms can be jumped through from below and dropped
     through by pressing down; you only land on their top.
   Landing uses only the feet point, like Smash, so you can stand right
   at the edge with half your body hanging off.
   ===================================================================== */

// Moves fighter f by its speed and handles platforms.
function moveFighter(f) {
  const plats = G.stage.platforms;
  const prevX = f.x, prevY = f.y;
  // The fighter's own speed plus the launch speed from being hit (which wears off over time).
  const tvx = f.vx + (f.launch ? f.launch.vx : 0);
  const tvy = f.vy + (f.launch ? f.launch.vy : 0);
  let nx = f.x + tvx;
  let ny = f.y + tvy;
  const halfW = f.w * 0.35;   // a slimmer box for walls, so fighters don't snag on corners

  if (f.ground) {
    // Standing: follow the platform's top.
    const p = f.ground;
    ny = p.y;
    if (nx < p.x || nx > p.x + p.w) {
      if (stopsAtEdge(f)) {
        nx = clamp(nx, p.x, p.x + p.w);
        f.vx = 0;
      } else {
        f.ground = null;     // walked off: the fighter will start falling
        leftGround(f);
      }
    }
  } else if (tvy >= 0) {
    // Falling: did the feet cross the top of a platform this frame?
    let best = null;
    for (const p of plats) {
      if (nx < p.x || nx > p.x + p.w) continue;
      const top = p.y;
      const before = prevY - (p.dy || 0);   // where the feet were compared to a moving platform
      if (before > top + 0.5 || ny < top) continue;
      if (p.soft && (f.dropT > 0 || f.noSoft)) continue;
      if (!best || top < best.y) best = p;
    }
    if (best) {
      ny = best.y;
      f.ground = best;
      landed(f);
    }
  }

  // Solid platforms: push the fighter out of walls and ceilings.
  for (const p of plats) {
    if (p.soft) continue;
    const left = nx - halfW, right = nx + halfW, top = ny - f.h, bottom = ny;
    const inside = bottom > p.y + 1 && top < p.y + (p.h || 0) && right > p.x && left < p.x + p.w;
    if (!inside) continue;
    if (prevY - f.h >= p.y + (p.h || 0) - 1 && tvy < 0) {
      // Came from below: bonk the ceiling.
      ny = p.y + p.h + f.h;
      f.vy = 0;
      if (f.launch) f.launch.vy = Math.abs(f.launch.vy) * 0.5;
    } else if (prevX <= p.x + p.w / 2) {
      nx = p.x - halfW;
      hitWall(f, -1);
    } else {
      nx = p.x + p.w + halfW;
      hitWall(f, 1);
    }
  }

  f.x = nx;
  f.y = ny;
}

// Is this fighter in a state that stops at the edge instead of walking off?
// (Smash lets you walk and run off, but shields, rolls and most ground attacks stop.)
function stopsAtEdge(f) {
  if (f.state === 'move') return f.move.edgeStop !== false && !f.move.air;
  return ['shield', 'dodge', 'land', 'jumpsquat', 'crouch', 'grabbing', 'shieldstun', 'down', 'getup', 'dizzy', 'respawn'].includes(f.state);
}

// Bounces a launched fighter off a wall, or lets a gliding/climbing fighter stick.
function hitWall(f, side) {
  f.wallSide = side;
  if (f.launch && Math.abs(f.launch.vx) > 2) {
    f.launch.vx = -f.launch.vx * 0.5;
    f.face = -f.face;
  } else {
    f.vx = 0;
  }
}

// Moving platforms: each frame, after the stage moves its platforms, fighters
// standing on one are carried by how far it moved.
function carryFighters(before) {
  G.stage.platforms.forEach((p, i) => {
    p.dx = p.x - before[i].x;
    p.dy = p.y - before[i].y;
  });
  for (const f of G.fighters) {
    if (f.ground && (f.ground.dx || f.ground.dy)) {
      f.x += f.ground.dx;
      f.y = f.ground.y;
    }
    if (f.state === 'ledge' && f.ledge && f.ledge.p.dx !== undefined) {
      f.x += f.ledge.p.dx || 0;
      f.y += f.ledge.p.dy || 0;
    }
  }
}

// All the ledges (both top corners of every solid platform marked ledge: true).
function ledgesOf(stage) {
  const list = [];
  for (const p of stage.platforms) {
    if (p.soft || !p.ledge) continue;
    list.push({ p, side: -1, get x() { return this.p.x; }, get y() { return this.p.y; } });
    list.push({ p, side: 1, get x() { return this.p.x + this.p.w; }, get y() { return this.p.y; } });
  }
  return list;
}

// Can fighter f grab a ledge right now? Returns the ledge or null.
function findLedge(f) {
  if (f.ledgeCD > 0 || f.vy < -1.5 && f.state !== 'helpless') return null;
  for (const L of G.ledges) {
    // Someone's on it (a teammate, like Tan and Tanner, can share it).
    if (G.fighters.some(o => o !== f && o.state === 'ledge' && o.ledge === L && !sameTeam(o, f))) continue;
    const hx = L.x + L.side * (f.w / 2);
    if (Math.abs(f.x - hx) > LEDGE_REACH_X) continue;
    const top = f.y - f.h;
    if (top < L.y - 16 || top > L.y + 14) continue;
    // Don't grab a ledge you're above and moving away from.
    if (f.y < L.y) continue;
    return L;
  }
  return null;
}

// The main platform (the widest solid one): used by CPUs to know where "the stage" is.
function mainPlatform() {
  let best = null;
  for (const p of G.stage.platforms) if (!p.soft && (!best || p.w > best.w)) best = p;
  return best;
}

// Is point (x, y) over solid ground somewhere below it?
function groundBelow(x, y) {
  return G.stage.platforms.some(p => x >= p.x && x <= p.x + p.w && p.y >= y - 2);
}
