/* =====================================================================
   game.js: the RULES. What happens during a shift, second by second.

   Everything about the shift in progress lives in one object, G
   (short for "game"). update(dt) moves it forward by dt seconds; it's
   called about 60 times a second by the loop in main.js. render.js
   then draws whatever G says. This file never touches the page
   directly, except through the screens.js functions at the endings.

   An ANOMALEE is one record in G.anoms:
     { char, kind, room, spot, age, stage }
       char   who it is (fre, bon, chi...)
       kind   what's wrong: missing, moved, extra, twisted or phantom
       room   the room it's in (where you have to report it)
       spot   which spot in that room (the rooms' spots in data.js)
       age    seconds since it appeared
       stage  1 SUBTLE, 2 OBVIOUS (then it reveals itself)
     A phantom that's OBVIOUS also has x, y: it floats toward you.
   ===================================================================== */

let G = null;                  // the shift in progress (null on the menus)
let cleared = store.get('cleared', []);   // the days you've finished, like [1] once Monday is done
const held = {};               // which walking keys or buttons are held right now (input.js fills it)

// ---------- starting a shift ----------
function newShift(dayIndex) {
  const D = DAYS[dayIndex];
  G = {
    day: dayIndex, D, rooms: D.rooms.slice(),
    t: 0, hour: OPEN_HOUR,
    x: 0, y: 0, a: -Math.PI / 2, room: START_ROOM,   // -PI/2 faces "up" the map, toward the door
    monitor: false, cam: D.rooms.find(id => ROOMS[id].cam) || null,
    ir: false, battery: IR_MAX,
    reporting: false, reportCd: 0,
    strikes: 0, contained: 0,
    anoms: [], nextAt: D.firstAt,
    crowd: {},
    msg: '', msgT: 0,
    humT: 0, whisperT: 0, bandT: 0, bandI: 0, stepT: 0,
    over: false, paused: false,
  };
  buildMap(G.rooms);
  [G.x, G.y] = roomPoint(START_ROOM, 0, 0.6);   // at your desk, which is behind you
  // Today's customers: a few random places in each room, kids and grown-ups in mixed colors.
  for (const id of G.rooms) {
    const places = ROOMS[id].crowd.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, D.crowd);
    G.crowd[id] = places.map(i => ({ i, adult: Math.random() < 0.4, color: 1 + Math.floor(Math.random() * CUSTOMER_COLORS) }));
  }
}

// ---------- little questions about the state ----------
const clockHour = () => OPEN_HOUR + Math.floor(G.t / HOUR_SECONDS);
const shiftLength = () => (CLOSE_HOUR - OPEN_HOUR) * HOUR_SECONDS;
const homeRoom = c => CAST[c].home[0];
const anomOf = c => G.anoms.find(a => a.char === c);
// Are you standing at your desk (inside the office, not in its doorway)?
const atDesk = () => roomAt(G.x, G.y) === 'office';
// The cameras open today, in camera number order.
const camRooms = () => G.rooms.filter(id => ROOMS[id].cam).sort((a, b) => ROOMS[a].cam - ROOMS[b].cam);

// Spots in a room nobody is using: not someone's home, and no anomalee standing there.
function freeSpots(room) {
  const homes = G.D.cast.filter(c => homeRoom(c) === room).map(c => CAST[c].home[1]);
  return ROOMS[room].spots.map((_, i) => i)
    .filter(i => !homes.includes(i) && !G.anoms.some(a => a.room === room && a.spot === i));
}

// Everyone who should be DRAWN, as the cameras and the walking view see them. Each figure is
// { char, room, spot (or x, y), look, hot, blink, phantom }:
//   look     'body' normal, 'tell' red eyes, 'twisted' the full anomalee, 'eyes' just floating eyes
//   hot      an anomalee (white hot in the goggles)
//   blink    OBVIOUS: its eyes blink
//   phantom  only the goggles can see it
function figures() {
  const out = [];
  for (const c of G.D.cast) {
    const A = anomOf(c), [home, homeSpot] = CAST[c].home;
    const obvious = A && A.stage === 2;
    if (!A || A.kind === 'extra' || A.kind === 'phantom') out.push({ char: c, room: home, spot: homeSpot, look: 'body' });
    if (!A) continue;
    if (A.kind === 'twisted') out.push({ char: c, room: home, spot: homeSpot, look: obvious ? 'twisted' : 'tell', twisted: true, hot: true, blink: obvious });
    if (A.kind === 'missing' && obvious) out.push({ char: c, room: home, spot: homeSpot, look: 'eyes', hot: true, blink: true });
    if (A.kind === 'moved' || A.kind === 'extra') out.push({ char: c, room: A.room, spot: A.spot, look: obvious ? 'tell' : 'body', hot: true, blink: obvious });
    if (A.kind === 'phantom') out.push({ char: c, room: A.room, spot: A.spot, x: A.x, y: A.y, look: 'twisted', twisted: true, hot: true, phantom: true });
  }
  return out;
}

// A short message under the view for a few seconds ("Contained!", "STRIKE 1"...).
function say(text, seconds = 3) { G.msg = text; G.msgT = seconds; }

// ---------- the clock ----------
function update(dt) {
  if (!G || G.over || G.paused) return;
  G.t += dt;
  if (G.msgT > 0 && (G.msgT -= dt) <= 0) G.msg = '';
  G.reportCd = Math.max(0, G.reportCd - dt);
  // A new hour: the chime. At 6 PM the shift is over.
  if (G.t >= shiftLength()) return winShift();
  if (clockHour() !== G.hour) { G.hour = clockHour(); sfx.hour(); }

  updateWalking(dt);
  updateGoggles(dt);
  updateAnomalees(dt);
  if (G.over) return;
  updateSounds(dt);
}

// ---------- walking ----------
// Forward/back moves along the way you face; stepping sideways moves at a right angle to it.
// cos and sin turn an angle into "how much x" and "how much y".
function updateWalking(dt) {
  if (G.monitor) return;   // you're sitting at the cameras
  const turn = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  G.a += turn * TURN_SPEED * dt;
  const fwd = ((held.fwd ? 1 : 0) - (held.back ? 1 : 0)) * WALK_SPEED * dt;
  const side = ((held.sr ? 1 : 0) - (held.sl ? 1 : 0)) * STRAFE_SPEED * dt;
  if (!fwd && !side) return;
  const dx = Math.cos(G.a) * fwd - Math.sin(G.a) * side;
  const dy = Math.sin(G.a) * fwd + Math.cos(G.a) * side;
  // Move across, then down, separately: if one way is blocked by a wall you still slide along it.
  const blocked = (x, y) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([sx, sy]) => isWall(x + sx * BODY_RADIUS, y + sy * BODY_RADIUS));
  if (!blocked(G.x + dx, G.y)) G.x += dx;
  if (!blocked(G.x, G.y + dy)) G.y += dy;
  const r = roomAt(G.x, G.y);
  if (r) G.room = r;   // in a doorway you still count as being in the room you came from
  if ((G.stepT -= dt) <= 0) { G.stepT = 0.38; sfx.step(); }
}

// ---------- the IR goggles ----------
function updateGoggles(dt) {
  if (G.ir) {
    G.battery = Math.max(0, G.battery - IR_DRAIN * dt);
    if (G.battery === 0) { G.ir = false; sfx.gogglesDead(); say('The goggles are out of battery. Charge them in the office.'); }
  } else if (atDesk()) {
    G.battery = Math.min(IR_MAX, G.battery + IR_CHARGE * dt);
  }
}
function toggleGoggles() {
  if (!G || G.over) return;
  if (G.ir) { G.ir = false; sfx.gogglesOff(); return; }
  if (G.monitor) return sfx.refuse();
  if (G.battery < 3) { sfx.refuse(); return say('No battery. Stand in the office to charge the goggles.'); }
  G.ir = true;
  sfx.gogglesOn();
}

// ---------- the monitor (cameras) ----------
function toggleMonitor() {
  if (!G || G.over) return;
  if (!G.monitor && !atDesk()) { sfx.refuse(); return say('The camera monitor is on your desk, in the office.'); }
  G.monitor = !G.monitor;
  if (G.monitor) G.ir = false;   // you can't look at a screen through heat goggles
  G.reporting = false;
  sfx.monitor(G.monitor);
}
function setCam(id) {
  if (!G || !G.monitor || !camRooms().includes(id)) return;
  if (G.cam !== id) sfx.cam();
  G.cam = id;
}

// ---------- anomalees appearing, growing and revealing themselves ----------
function updateAnomalees(dt) {
  // Time for a new one?
  if (G.t >= G.nextAt) {
    G.nextAt = G.t + rand(G.D.gap[0], G.D.gap[1]);
    if (G.anoms.length < G.D.maxAt) spawnAnomalee();
  }
  for (const a of G.anoms.slice()) {
    a.age += dt;
    const was = a.stage;
    a.stage = a.age < G.D.stage1 ? 1 : 2;
    if (a.kind === 'phantom' && a.stage === 2) movePhantom(a, dt, was === 1);
    if (G.over) return;
    if (a.age >= G.D.stage1 + G.D.stage2) return reveal(a);
  }
}

// Make a new anomalee: pick what kind (from today's chances), then someone it can happen to, then where.
// If the kind doesn't fit right now (no free spot), try again a few times with other picks.
function spawnAnomalee() {
  const kinds = { ...G.D.kinds };
  if (clockHour() < G.D.phantomHour) kinds.phantom = 0;   // no phantoms this early
  for (let tries = 0; tries < 10; tries++) {
    const kind = weightedPick(kinds);
    const free = G.D.cast.filter(c => !anomOf(c));   // each animatronic can only be one anomalee at a time
    if (!kind || !free.length) return;
    const c = pick(free), [home, homeSpot] = CAST[c].home;
    let room = home, spot = homeSpot;
    if (kind === 'moved' || kind === 'extra' || kind === 'phantom') {
      // Somewhere else: any open room with cameras (never your office), on a spot nobody is using.
      const options = camRooms().flatMap(r => freeSpots(r).map(s => [r, s]));
      if (!options.length) continue;
      [room, spot] = pick(options);
    }
    G.anoms.push({ char: c, kind, room, spot, age: 0, stage: 1 });
    sfx.spawn();
    return;
  }
}

// An OBVIOUS phantom comes for you: one room closer every PHANTOM_STEP seconds, then, once it's in your
// room, it floats straight at you.
function movePhantom(a, dt, justTurned) {
  if (justTurned) {
    [a.x, a.y] = roomPoint(a.room, ...ROOMS[a.room].spots[a.spot].walk);
    a.stepT = PHANTOM_STEP;
  }
  if (a.room !== G.room) {
    if ((a.stepT -= dt) > 0) return;
    a.stepT = PHANTOM_STEP;
    const from = a.room;
    a.room = nextRoomToward(from, G.room);
    a.spot = null;
    // It comes in through the doorway it used: 2.2 tiles from the new room's middle, toward the old room.
    const [fr, fc] = ROOMS[from].pos, [tr, tc] = ROOMS[a.room].pos;
    [a.x, a.y] = roomPoint(a.room, (fc - tc) * 2.2, (fr - tr) * 2.2);
    return;
  }
  const dx = G.x - a.x, dy = G.y - a.y, dist = Math.hypot(dx, dy);
  if (dist < PHANTOM_REACH) return die(a);
  a.x += dx / dist * PHANTOM_SPEED * dt;
  a.y += dy / dist * PHANTOM_SPEED * dt;
}
// The next room on the shortest way from one room to another, through doorways between open rooms.
// This is a "breadth-first search": look at every room 1 step away, then 2 steps, and so on, remembering
// where each one was reached from; then walk back from the goal to find the first step.
function nextRoomToward(from, to) {
  const near = id => G.rooms.filter(o => Math.abs(ROOMS[o].pos[0] - ROOMS[id].pos[0]) + Math.abs(ROOMS[o].pos[1] - ROOMS[id].pos[1]) === 1);
  const cameFrom = { [from]: null }, queue = [from];
  while (queue.length) {
    const id = queue.shift();
    if (id === to) break;
    for (const o of near(id)) if (!(o in cameFrom)) { cameFrom[o] = id; queue.push(o); }
  }
  if (!(to in cameFrom) || to === from) return from;
  let step = to;
  while (cameFrom[step] !== from) step = cameFrom[step];
  return step;
}

// Time's up: it reveals itself. If you're right there, it gets you. If not, the customers see it.
function reveal(a) {
  if (roomAt(G.x, G.y) === a.room) return die(a);
  fired('reveal', a);
}

// ---------- reporting ----------
function openReport() {
  if (!G || G.over || G.monitor) return;
  G.reporting = !G.reporting;
}
// Report that `kind` of anomalee in the room you're standing in.
function report(kind) {
  if (!G || G.over || !G.reporting || G.reportCd > 0) return;
  if (KINDS[kind].ir && !G.ir) { sfx.refuse(); return say(`Put your IR goggles on (G) to report a ${KINDS[kind].name.toUpperCase()} one.`); }
  G.reportCd = REPORT_COOLDOWN;
  G.reporting = false;
  const room = G.room;
  // The one it matches (the oldest, if two do). A MOVED one can also be reported as MISSING from home.
  const match = G.anoms.find(a => a.room === room && a.kind === kind)
    || (kind === 'missing' && G.anoms.find(a => a.kind === 'moved' && homeRoom(a.char) === room));
  if (match) {
    G.anoms = G.anoms.filter(a => a !== match);
    G.contained++;
    sfx.contained();
    return say(`CONTAINED: ${anomaleeName(match)}. Back to normal.`);
  }
  G.strikes++;
  sfx.wrong();
  if (G.strikes >= STRIKES_MAX) return fired('strikes');
  say(`Nothing ${KINDS[kind].name.toUpperCase()} in the ${ROOMS[room].name}. That's STRIKE ${G.strikes} of ${STRIKES_MAX}.`, 4);
}
const anomaleeName = a => `${ANOMALEE_TITLE[a.kind]} ${CAST[a.char].name}`;

// ---------- sounds that depend on where you are ----------
function updateSounds(dt) {
  // The band plays all day. It's loud on the stage, quieter further away, and slightly out of tune
  // while something on the stage is OBVIOUSLY wrong.
  if ((G.bandT -= dt) <= 0) {
    G.bandT = BAND_BEAT;
    const note = BAND_SONG[G.bandI++ % BAND_SONG.length];
    const far = Math.abs(ROOMS[G.room].pos[0] - ROOMS.stage.pos[0]) + Math.abs(ROOMS[G.room].pos[1] - ROOMS.stage.pos[1]);
    const wrong = G.anoms.some(a => a.stage === 2 && (a.room === 'stage' || homeRoom(a.char) === 'stage') && a.kind !== 'phantom');
    if (note && G.rooms.includes('stage')) sfx.bandNote(note, [0.05, 0.022, 0.009, 0.004][Math.min(far, 3)], wrong);
  }
  // The hum of an OBVIOUS anomalee in this room.
  if ((G.humT -= dt) <= 0) {
    G.humT = HUM_EVERY;
    if (G.anoms.some(a => a.stage === 2 && a.kind !== 'phantom' && a.room === G.room)) sfx.hum();
  }
  // A phantom close by whispers, louder as it gets nearer, from its side.
  if ((G.whisperT -= dt) <= 0) {
    G.whisperT = 1.1;
    for (const a of G.anoms) {
      if (a.kind !== 'phantom' || a.stage !== 2 || a.room !== G.room) continue;
      const dist = Math.hypot(a.x - G.x, a.y - G.y);
      let side = Math.atan2(a.y - G.y, a.x - G.x) - G.a;
      sfx.whisper(Math.max(0, 1 - dist / 5), Math.max(-1, Math.min(1, Math.sin(side))));
    }
  }
}

// ---------- pausing ----------
function setPaused(p) {
  if (!G || G.over) return;
  G.paused = p;
  Object.keys(held).forEach(k => held[k] = false);   // keys held when pausing would never be seen let go
  showPause(p);
  if (!p) wakeLoop();
}

// ---------- the endings ----------
function winShift() {
  G.over = true;
  const dayNo = G.day + 1;
  // Save that this day is done. The list only ever grows: nothing saved is ever thrown away.
  if (!cleared.includes(dayNo)) { cleared.push(dayNo); store.set('cleared', cleared); }
  sfx.win();
  showWin();
}
// It got you: a jumpscare, then DEAD.
function die(a) {
  G.over = true;
  sfx.scream();
  showScare(a, 'dead');
}
// You lost your job. `why` is 'reveal' (an anomalee showed itself to customers) or 'strikes'.
function fired(why, a) {
  G.over = true;
  sfx.fired();
  showFired(why, a);
}
