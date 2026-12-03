/* =====================================================================
   game.js: the RULES. What happens during a shift, second by second.

   Everything about the shift in progress lives in one object, G
   (short for "game"). update(dt) moves it forward by dt seconds; it's
   called about 60 times a second by the loop in main.js. render.js
   then draws whatever G says. This file never touches the page
   directly, except through the screens.js functions at the endings.

   An ANOMALEE is one record in G.anoms:
     { char, kind, room, spot, age, stage, hunt }
       char   who it is (fre, bon, chi...)
       kind   what's wrong: missing, moved, extra, twisted or phantom
       room   the room it's in (where you have to report it)
       spot   which spot in that room (the rooms' spots in data.js)
       age    seconds since it appeared
       stage  1 SUBTLE, 2 OBVIOUS
       hunt   null, or (once it's coming for you) where it is and what it's doing:
                { x, y, stepT, stunT, wait, lunge, bangT, back }
              x, y   its place on the walking map (tiles)
              stepT  seconds until it moves to the next room
              stunT  seconds it's frozen by the flash
              wait   (office visitors) seconds before it lunges, and `lunge` makes it fast
              bangT  seconds of banging on the shut office door before it gives up
              back   { room, spot } where it goes back to if it gives up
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
    power: OFFICE_POWER, door: false, pa: null, flashT: 0,
    reporting: false, reportCd: 0,
    strikes: 0, contained: 0,
    anoms: [], nextAt: D.firstAt,
    visitAt: D.visitAt[0], visitDue: false,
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
// Are you inside the office (not in its doorway)? The monitor, the charger and the tools are there.
const inOffice = () => roomAt(G.x, G.y) === 'office';
// The cameras open today, in camera number order.
const camRooms = () => G.rooms.filter(id => ROOMS[id].cam).sort((a, b) => ROOMS[a].cam - ROOMS[b].cam);
// How many rooms apart two rooms are on the grid (1 = next door).
const roomsApart = (a, b) => Math.abs(ROOMS[a].pos[0] - ROOMS[b].pos[0]) + Math.abs(ROOMS[a].pos[1] - ROOMS[b].pos[1]);

// Spots in a room nobody is using: not someone's home, and no anomalee standing there.
function freeSpots(room) {
  const homes = G.D.cast.filter(c => homeRoom(c) === room).map(c => CAST[c].home[1]);
  return ROOMS[room].spots.map((_, i) => i)
    .filter(i => !homes.includes(i) && !G.anoms.some(a => a.room === room && a.spot === i));
}

// Everyone who should be DRAWN, as the cameras and the walking view see them. Each figure is
// { char, room, spot (or x, y), look, hot, blink, phantom, hunting }:
//   look     'body' normal, 'tell' red eyes, 'twisted' the full anomalee, 'eyes' just floating eyes
//   hot      an anomalee (white hot in the goggles)
//   blink    OBVIOUS: its eyes blink
//   phantom  only the goggles can see it
//   hunting  it's out and coming for you (it has no spot: it's drawn at x, y)
function figures() {
  const out = [];
  for (const c of G.D.cast) {
    const A = anomOf(c), [home, homeSpot] = CAST[c].home;
    const obvious = A && A.stage === 2;
    // At home as normal: nothing wrong, or the anomalee is a copy of them (an Extra or a Phantom).
    if (!A || A.kind === 'extra' || A.kind === 'phantom') out.push({ char: c, room: home, spot: homeSpot, look: 'body' });
    if (!A) continue;
    if (A.hunt) {
      out.push({ char: c, room: A.room, x: A.hunt.x, y: A.hunt.y, look: 'twisted', twisted: true, hot: true, blink: true,
        phantom: A.kind === 'phantom', hunting: true });
      continue;
    }
    if (A.kind === 'twisted') out.push({ char: c, room: home, spot: homeSpot, look: obvious ? 'twisted' : 'tell', twisted: true, hot: true, blink: obvious });
    if (A.kind === 'missing' && obvious) out.push({ char: c, room: home, spot: homeSpot, look: 'eyes', hot: true, blink: true });
    if (A.kind === 'moved' || A.kind === 'extra') out.push({ char: c, room: A.room, spot: A.spot, look: obvious ? 'tell' : 'body', hot: true, blink: obvious });
    if (A.kind === 'phantom') out.push({ char: c, room: A.room, spot: A.spot, look: 'twisted', twisted: true, hot: true, phantom: true });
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
  G.flashT = Math.max(0, G.flashT - dt);
  // A new hour: the chime. At 6 PM the shift is over.
  if (G.t >= shiftLength()) return winShift();
  if (clockHour() !== G.hour) { G.hour = clockHour(); sfx.hour(); }

  updateWalking(dt);
  updateGoggles(dt);
  updateOffice(dt);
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
  } else if (inOffice()) {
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
  if (!G.monitor && !inOffice()) { sfx.refuse(); return say('The camera monitor is on your desk, in the office.'); }
  G.monitor = !G.monitor;
  if (G.monitor) G.ir = false;   // you can't look at a screen through heat goggles
  G.reporting = false;
  sfx.monitor(G.monitor);
  // Putting the monitor down is when something may be standing in your office (see officeVisit).
  if (!G.monitor && G.visitDue) officeVisit();
}
function setCam(id) {
  if (!G || !G.monitor || !camRooms().includes(id)) return;
  if (G.cam !== id) sfx.cam();
  G.cam = id;
}

// ---------- the office: power, the door, the flash, the PA ----------
function updateOffice(dt) {
  if (G.door) {
    G.power = Math.max(0, G.power - DOOR_DRAIN * dt);
    if (G.power === 0) { setDoor(false); sfx.powerOut(); say('OFFICE POWER IS OUT. The door is open, and the flash and PA are dead.', 5); }
  }
  if (G.pa && G.t >= G.pa.until) G.pa = null;
  // Time for something to turn up in your office? It happens the next time you put the monitor down.
  if (!G.visitDue && G.t >= G.visitAt) G.visitDue = true;
}
// Shut or open the office door. Shut, its doorway becomes a wall (walk.js): nobody gets in, and you
// can't get out either.
function setDoor(shut) {
  G.door = shut;
  setDoorTile(shut);
}
function toggleDoor() {
  if (!G || G.over) return;
  if (!G.door) {
    if (!inOffice()) { sfx.refuse(); return say('Be inside the office to shut its door.'); }
    if (G.power <= 0) { sfx.refuse(); return say('No office power for the door.'); }
  }
  setDoor(!G.door);
  sfx.door(G.door);
}
// The flash: freezes every anomalee in your office, or banging on the door, for FLASH_STUN seconds.
function useFlash() {
  if (!G || G.over) return;
  if (!inOffice() || G.monitor) { sfx.refuse(); return say(G.monitor ? 'Put the monitor down to use the flash.' : 'The flash is on your desk, in the office.'); }
  if (G.power < FLASH_COST) { sfx.refuse(); return say('Not enough office power for the flash.'); }
  G.power -= FLASH_COST;
  G.flashT = 0.35;   // how long the view glows (render.js)
  sfx.flash();
  for (const a of G.anoms) if (a.hunt && (a.room === 'office' || a.hunt.bangT != null)) a.hunt.stunT = FLASH_STUN;
}
// The PA: a "Happy birthday!" announcement in the room on camera. Hunters on their way go there
// instead of to you for PA_TIME seconds (but not one that's already in the room with you).
function useAnnouncement() {
  if (!G || G.over || !G.monitor) return;
  if (G.power < PA_COST) { sfx.refuse(); return say('Not enough office power for the PA.'); }
  G.power -= PA_COST;
  G.pa = { room: G.cam, until: G.t + PA_TIME };
  sfx.pa();
  say(`"Happy birthday from Freddy and friends!" plays in the ${ROOMS[G.cam].name}.`);
}

// ---------- anomalees appearing and growing ----------
function updateAnomalees(dt) {
  // Time for a new one?
  if (G.t >= G.nextAt) {
    G.nextAt = G.t + rand(G.D.gap[0], G.D.gap[1]);
    if (G.anoms.length < G.D.maxAt) spawnAnomalee();
  }
  for (const a of G.anoms.slice()) {
    if (a.hunt) updateHunter(a, dt);
    else {
      a.age += dt;
      a.stage = a.age < G.D.stage1 ? 1 : 2;
      if (a.kind === 'phantom' && a.stage === 2) startHunt(a);   // a phantom comes for you as soon as it's OBVIOUS
      else if (a.age >= G.D.stage1 + G.D.stage2) timeUp(a);
    }
    if (G.over) return;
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
    G.anoms.push({ char: c, kind, room, spot, age: 0, stage: 1, hunt: null });
    sfx.spawn();
    return;
  }
}

// An OBVIOUS anomalee's time is up. Its temperament decides: the customers (you're fired), or you.
function timeUp(a) {
  const goes = CAST[a.char].goes;
  if (goes === 'you' || (goes === 'both' && Math.random() < HUNT_CHANCE)) return startHunt(a);
  fired('reveal', a);
}

// ---------- hunting ----------
// It leaves its spot and comes for you. (If you're standing right there, it's already in your room.)
function startHunt(a) {
  const [x, y] = a.spot != null ? roomPoint(a.room, ...ROOMS[a.room].spots[a.spot].walk) : roomPoint(a.room);
  a.hunt = { x, y, stepT: huntStep(a), stunT: 0, wait: 0, lunge: false, bangT: null, back: { room: a.room, spot: a.spot } };
  a.stage = 2;
  a.spot = null;
  if (a.kind !== 'phantom') { sfx.stomp(1); say(`Something heavy just stepped off its spot...`, 3); }
}
const huntStep = a => a.kind === 'phantom' ? PHANTOM_STEP : HUNT_STEP;

function updateHunter(a, dt) {
  const h = a.hunt;
  if (h.stunT > 0) { h.stunT -= dt; return; }   // frozen by the flash
  // Banging on the shut office door: if it opens, in it comes; if not, it gives up after DOOR_GIVE_UP.
  if (h.bangT != null) {
    if (!G.door) { h.bangT = null; return enterRoom(a, 'office'); }
    const before = h.bangT;
    h.bangT -= dt;
    if (Math.ceil(h.bangT) !== Math.ceil(before)) sfx.bang();   // one bang a second
    if (h.bangT <= 0) giveUp(a);
    return;
  }
  // Where is it going? To you, unless an announcement is pulling it somewhere else.
  const target = G.pa && a.room !== G.room ? G.pa.room : G.room;
  if (a.room !== target) {
    if ((h.stepT -= dt) > 0) return;
    h.stepT = huntStep(a);
    const next = nextRoomToward(a.room, target);
    if (next === 'office' && G.door) {
      // The door is shut: it walks up to it and bangs, standing just outside.
      const [rr, rc] = ROOMS[a.room].pos, [or, oc] = ROOMS.office.pos;
      [h.x, h.y] = roomPoint(a.room, (oc - rc) * 2.2, (or - rr) * 2.2);
      h.bangT = DOOR_GIVE_UP;
      sfx.bang();
      return;
    }
    return enterRoom(a, next);
  }
  if (a.room !== G.room) return;   // waiting where the announcement is playing
  // In your room. An office visitor stands still for a moment first; then it comes at you.
  if (h.wait > 0) { h.wait -= dt; return; }
  const dx = G.x - h.x, dy = G.y - h.y, dist = Math.hypot(dx, dy);
  if (dist < HUNT_REACH) return die(a);
  const speed = h.lunge ? OFFICE_LUNGE : a.kind === 'phantom' ? PHANTOM_SPEED : HUNT_SPEED;
  h.x += dx / dist * speed * dt;
  h.y += dy / dist * speed * dt;
}
// It steps into the next room through the doorway it used: 2.2 tiles from the new room's middle, toward
// the old room. Its footsteps are louder the closer that is to you (phantoms make no sound walking).
function enterRoom(a, room) {
  const [fr, fc] = ROOMS[a.room].pos, [tr, tc] = ROOMS[room].pos;
  a.room = room;
  [a.hunt.x, a.hunt.y] = roomPoint(room, (fc - tc) * 2.2, (fr - tr) * 2.2);
  if (a.kind !== 'phantom') sfx.stomp([1, 0.55, 0.3, 0.15][Math.min(roomsApart(room, G.room), 3)]);
}
// Shut out: it goes back to where it was, SUBTLE again. It's still an anomalee you need to report.
function giveUp(a) {
  a.room = a.hunt.back.room;
  a.spot = a.hunt.back.spot;
  a.hunt = null;
  a.age = 0;
  a.stage = 1;
  sfx.giveUp();
  say(`${CAST[a.char].name} gave up at the door and went back. It's still out there.`, 4);
}
// The next room on the shortest way from one room to another, through doorways between open rooms.
// This is a "breadth-first search": look at every room 1 step away, then 2 steps, and so on, remembering
// where each one was reached from; then walk back from the goal to find the first step.
function nextRoomToward(from, to) {
  const near = id => G.rooms.filter(o => roomsApart(o, id) === 1);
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

// Something is in your office: you put the monitor down and it's just THERE. Only animatronics that
// go after you (or anyone) do this, and only one at a time.
function officeVisit() {
  G.visitDue = false;
  G.visitAt = G.t + rand(G.D.visitAt[1], G.D.visitAt[2]);
  const free = G.D.cast.filter(c => !anomOf(c) && CAST[c].goes !== 'customers');
  if (!free.length) return;
  // It stands in whichever front corner of the office is further from you.
  const [cx] = roomPoint('office'), side = G.x < cx ? 1 : -1;
  const [x, y] = roomPoint('office', side * 1.8, -1.2);
  G.anoms.push({ char: pick(free), kind: 'moved', room: 'office', spot: null, age: 0, stage: 2,
    hunt: { x, y, stepT: HUNT_STEP, stunT: 0, wait: OFFICE_WINDOW, lunge: true, bangT: null, back: null } });
  sfx.sting();
}

// ---------- reporting ----------
function openReport() {
  if (!G || G.over || G.monitor) return;
  G.reporting = !G.reporting;
}
// Report that `kind` of anomalee in the room you're standing in.
function report(kind) {
  if (!G || G.over || !G.reporting || G.reportCd > 0) return;
  const room = G.room;
  // The one it matches (the oldest, if two do). A MOVED one can also be reported as MISSING from home.
  // Hunters don't count here: they're handled below.
  const match = G.anoms.find(a => !a.hunt && a.room === room && a.kind === kind)
    || (kind === 'missing' && G.anoms.find(a => !a.hunt && a.kind === 'moved' && homeRoom(a.char) === room));
  // A hunter in the room with you: any report contains it, but only with the goggles on.
  const hunter = G.anoms.find(a => a.hunt && a.room === room && a.hunt.bangT == null);
  if (!match && hunter && !G.ir) { sfx.refuse(); return say('It\'s right here! Goggles on (G), THEN report it.'); }
  if (!match && !hunter && KINDS[kind].ir && !G.ir) { sfx.refuse(); return say(`Put your IR goggles on (G) to report a ${KINDS[kind].name.toUpperCase()} one.`); }
  G.reportCd = REPORT_COOLDOWN;
  G.reporting = false;
  const got = match || hunter;
  if (got) {
    G.anoms = G.anoms.filter(a => a !== got);
    G.contained++;
    sfx.contained();
    return say(`CONTAINED: ${anomaleeName(got)}. Back to normal.`);
  }
  G.strikes++;
  sfx.wrong();
  if (G.strikes >= STRIKES_MAX) return fired('strikes');
  say(`Nothing ${KINDS[kind].name.toUpperCase()} in the ${ROOMS[room].name}. That's STRIKE ${G.strikes} of ${STRIKES_MAX}.`, 4);
}
// What an anomalee is called on the endings and messages, like "Twisted Bonnie".
const anomaleeName = a => `${a.hunt && a.kind !== 'phantom' ? 'Hunting' : ANOMALEE_TITLE[a.kind]} ${CAST[a.char].name}`;

// ---------- sounds that depend on where you are ----------
function updateSounds(dt) {
  // The band plays all day. It's loud on the stage, quieter further away, and slightly out of tune
  // while something on the stage is OBVIOUSLY wrong.
  if ((G.bandT -= dt) <= 0) {
    G.bandT = BAND_BEAT;
    const note = BAND_SONG[G.bandI++ % BAND_SONG.length];
    const far = roomsApart(G.room, 'stage');
    const wrong = G.anoms.some(a => a.stage === 2 && (a.room === 'stage' || homeRoom(a.char) === 'stage') && a.kind !== 'phantom');
    if (note && G.rooms.includes('stage')) sfx.bandNote(note, [0.05, 0.022, 0.009, 0.004][Math.min(far, 3)], wrong);
  }
  // The hum of an OBVIOUS anomalee in this room.
  if ((G.humT -= dt) <= 0) {
    G.humT = HUM_EVERY;
    if (G.anoms.some(a => a.stage === 2 && a.kind !== 'phantom' && a.room === G.room)) sfx.hum();
  }
  // A hunting phantom close by whispers, louder as it gets nearer, from its side.
  if ((G.whisperT -= dt) <= 0) {
    G.whisperT = 1.1;
    for (const a of G.anoms) {
      if (a.kind !== 'phantom' || !a.hunt || a.room !== G.room) continue;
      const dist = Math.hypot(a.hunt.x - G.x, a.hunt.y - G.y);
      const side = Math.atan2(a.hunt.y - G.y, a.hunt.x - G.x) - G.a;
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
  showScare(a);
}
// You lost your job. `why` is 'reveal' (an anomalee showed itself to customers) or 'strikes'.
function fired(why, a) {
  G.over = true;
  sfx.fired();
  showFired(why, a);
}
