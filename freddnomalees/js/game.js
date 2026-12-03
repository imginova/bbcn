/* =====================================================================
   game.js: the RULES. What happens during a shift, second by second.

   Everything about the shift in progress lives in one object, G
   (short for "game"). update(dt) moves it forward by dt seconds; it's
   called about 60 times a second by the loop in main.js. render.js
   then draws whatever G says. This file never touches the page
   directly, except through the screens.js functions at the endings.

   You're either WALKING around the restaurant (first person) or
   SITTING in your office (like the real games), turning between its
   three walls. G.sitting says which.

   An ANOMALEE is one record in G.anoms:
     { char, kind, room, spot, age, stage, hunt }
       char   who it is (fre, bon, chi...)
       kind   what's wrong: missing, moved, extra, twisted or phantom (the code's names; the player
              sees KINDS[kind].name: Gone, Wrong place, Two of them, Looks wrong, Invisible)
       room   the room it's in (where it has to be reported)
       spot   which spot in that room (the rooms' spots in data.js)
       age    seconds since it appeared
       stage  1 SUBTLE, 2 OBVIOUS
       hunt   null, or (once it's coming for you) where it is and what it's doing:
                { x, y, stepT, stunT, wait, lunge, bangT, back }
              x, y   its place on the walking map (tiles)
              stepT  seconds until it moves to the next room
              stunT  seconds it's frozen by the flash
              wait   (ones waiting in your office) seconds before it lunges, and `lunge` makes it fast
              bangT  seconds of banging on the shut office door before it gives up
              back   { room, spot } where it goes back to if it gives up
   ===================================================================== */

let G = null;                  // the shift in progress (null on the menus)
let cleared = store.get('cleared', []);   // the days you've finished, like [1] once Monday is done
const held = {};               // which keys or buttons are held right now (input.js fills it)

// The office's three walls, left to right. G.face is an index into this list.
const FACES = ['left', 'front', 'right'];
const FRONT = 1;

// ---------- starting a shift ----------
function newShift(dayIndex) {
  const D = DAYS[dayIndex];
  G = {
    day: dayIndex, D, rooms: D.rooms.slice(),
    t: 0, hour: OPEN_HOUR,
    x: 0, y: 0, a: -Math.PI / 2, room: START_ROOM,   // -PI/2 faces "up" the map, toward the door
    sitting: true, face: FRONT,                       // every shift starts sitting at your desk
    monitor: false, cam: D.rooms.find(id => ROOMS[id].cam) || null, broken: {},
    ir: false, battery: IR_MAX, charging: false,
    power: POWER_MAX, tripped: false, door: false, speaker: null, flashT: 0,
    reboot: 0, reset: 0,                              // how long "Reboot cameras" / "Reset power" have been held
    reporting: false, reportCd: 0,
    strikes: 0, reported: 0,
    anoms: [], nextAt: D.firstAt,
    visitAt: D.visitAt[0],
    crowd: {},
    msg: '', msgT: 0,
    humT: 0, whisperT: 0, bandT: 0, bandI: 0, stepT: 0,
    over: false, paused: false,
  };
  buildMap(G.rooms);
  [G.x, G.y] = deskPoint();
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
const deskPoint = () => roomPoint('office', 0, 0.6);   // where your chair is
// Sitting and looking at one wall (and not at the monitor)?
const facing = f => G.sitting && !G.monitor && FACES[G.face] === f;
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
    // At home as normal: nothing wrong, or the anomalee is a copy of them (Two of them, or Invisible).
    if (!A || A.kind === 'extra' || A.kind === 'phantom') out.push({ char: c, room: home, spot: homeSpot, look: 'body' });
    if (!A) continue;
    if (A.hunt) {
      out.push({ char: c, room: A.room, x: A.hunt.x, y: A.hunt.y, look: 'twisted', twisted: true, hot: true, blink: true,
        phantom: A.kind === 'phantom', hunting: true, anom: A });
      continue;
    }
    if (A.kind === 'twisted') out.push({ char: c, room: home, spot: homeSpot, look: obvious ? 'twisted' : 'tell', twisted: true, hot: true, blink: obvious });
    if (A.kind === 'missing' && obvious) out.push({ char: c, room: home, spot: homeSpot, look: 'eyes', hot: true, blink: true });
    if (A.kind === 'moved' || A.kind === 'extra') out.push({ char: c, room: A.room, spot: A.spot, look: obvious ? 'tell' : 'body', hot: true, blink: obvious });
    if (A.kind === 'phantom') out.push({ char: c, room: A.room, spot: A.spot, look: 'twisted', twisted: true, hot: true, phantom: true });
  }
  return out;
}

// A short message under the view for a few seconds ("Reported!", "STRIKE 1"...).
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
  if (G.sitting) return;   // sitting in the office: you turn between walls instead (turnOffice)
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
  if (r === 'office') sitDown();   // walking into the office sits you down at your desk
}

// ---------- sitting in the office ----------
function sitDown() {
  G.sitting = true;
  G.face = FRONT;
  G.room = 'office';
  [G.x, G.y] = deskPoint();
  Object.keys(held).forEach(k => held[k] = false);   // stop walking
}
// Get up and walk out: you're put in the office doorway, facing the Dining Area.
function standUp() {
  if (!G || G.over || !facing('front')) return;
  if (G.door) { sfx.refuse(); return say('The door is shut. Open it (F) first.'); }
  G.sitting = false;
  [G.x, G.y] = doorwayPoint();
  G.a = -Math.PI / 2;
  G.ir = G.ir && !G.charging;
}
// Turn to the wall on your left (-1) or right (+1).
function turnOffice(dir) {
  if (!G || G.over || !G.sitting || G.monitor) return;
  const next = Math.max(0, Math.min(FACES.length - 1, G.face + dir));
  if (next === G.face) return;
  G.face = next;
  G.reboot = G.reset = 0;   // a held fuse box switch is let go when you turn away
  sfx.turn();
  // Finding one waiting by this wall: a sting (once).
  for (const a of G.anoms) {
    if (a.hunt && a.room === 'office' && !a.hunt.seen && officeSide(a.hunt) === FACES[G.face]) { a.hunt.seen = true; sfx.sting(); }
  }
}

// ---------- the IR goggles ----------
// They charge only on the charger (the office's left wall), and you can't wear them while they're on it.
function updateGoggles(dt) {
  if (G.ir) {
    G.battery = Math.max(0, G.battery - IR_DRAIN * dt);
    if (G.battery === 0) { G.ir = false; sfx.gogglesDead(); say('The goggles are out of battery. Put them on the charger in the office.'); }
  } else if (G.charging) {
    G.battery = Math.min(IR_MAX, G.battery + IR_CHARGE * dt);
  }
}
function toggleGoggles() {
  if (!G || G.over) return;
  if (G.ir) { G.ir = false; sfx.gogglesOff(); return; }
  if (G.monitor) return sfx.refuse();
  if (G.charging) {
    // Grabbing them off the charger: only from the charger's wall (they're over there).
    if (!facing('left')) { sfx.refuse(); return say('The goggles are on the charger (turn left).'); }
    G.charging = false;
  }
  if (G.battery < 3) { sfx.refuse(); return say('No battery. Put the goggles on the charger in the office (turn left).'); }
  G.ir = true;
  sfx.gogglesOn();
}
// Put the goggles on the charger, or take them off it (left wall).
function toggleCharger() {
  if (!G || G.over || !facing('left')) return;
  G.charging = !G.charging;
  if (G.charging) G.ir = false;
  sfx.charger(G.charging);
}

// ---------- the monitor (cameras) ----------
function toggleMonitor() {
  if (!G || G.over) return;
  if (!G.monitor) {
    if (!G.sitting) { sfx.refuse(); return say('The camera monitor is on your desk, in the office.'); }
    if (FACES[G.face] !== 'front') { sfx.refuse(); return say('The monitor is on your desk (turn to the front).'); }
    if (G.tripped) { sfx.refuse(); return say('The power is out. Reset it at the fuse box (turn right).'); }
  }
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

// ---------- the office: power, the door, the flash, the speaker, the fuse box ----------
function updateOffice(dt) {
  if (!G.tripped) {
    G.power = Math.max(0, G.power - ((G.door ? DOOR_DRAIN : 0) + (G.monitor ? MONITOR_DRAIN : 0)) * dt);
    if (G.power === 0) tripPower();
  }
  if (G.speaker && G.t >= G.speaker.until) G.speaker = null;
  // The fuse box switches work while held (and you're looking at the fuse box).
  G.reboot = held.reboot && facing('right') && Object.keys(G.broken).length ? G.reboot + dt : 0;
  if (G.reboot >= REBOOT_TIME) { G.broken = {}; G.reboot = 0; sfx.fixed(); say('Cameras rebooted. Every camera is back.'); }
  G.reset = held.reset && facing('right') && G.tripped ? G.reset + dt : 0;
  if (G.reset >= RESET_TIME) { G.tripped = false; G.power = RESET_POWER; G.reset = 0; sfx.fixed(); say(`Power reset. You're back on ${RESET_POWER}%.`); }
  // Time for something to turn up in your office? Only while you're sitting there.
  if (G.sitting && G.t >= G.visitAt) officeVisit();
}
// The power ran out: the door opens, the monitor goes dark, the flash and the speaker stop.
function tripPower() {
  G.tripped = true;
  setDoor(false);
  if (G.monitor) { G.monitor = false; G.reporting = false; }
  sfx.powerOut();
  say('THE POWER TRIPPED. The door is open. Reset it at the fuse box (turn right, hold 2).', 5);
}
// Shut or open the office door. Shut, its doorway becomes a wall (walk.js): nobody gets in.
function setDoor(shut) {
  G.door = shut;
  setDoorTile(shut);
}
function toggleDoor() {
  if (!G || G.over) return;
  if (!G.door) {
    if (!facing('front')) { sfx.refuse(); return say(G.sitting ? 'The door is in front of you (turn to the front).' : 'Sit at your desk to work the door.'); }
    if (G.tripped) { sfx.refuse(); return say('The power is out. Reset it at the fuse box.'); }
  }
  setDoor(!G.door);
  sfx.door(G.door);
}
// The flash: freezes every anomalee in your office, or banging on the door, for FLASH_STUN seconds.
// It's a hand-held camera flash, so it works whichever wall you're facing.
function useFlash() {
  if (!G || G.over) return;
  if (!G.sitting || G.monitor) { sfx.refuse(); return say(G.monitor ? 'Put the monitor down to use the flash.' : 'The flash is in the office.'); }
  if (G.tripped) { sfx.refuse(); return say('The power is out. Reset it at the fuse box.'); }
  if (G.power < FLASH_COST) { sfx.refuse(); return say('Not enough power for the flash.'); }
  G.power -= FLASH_COST;
  G.flashT = 0.35;   // how long the view glows (render.js)
  sfx.flash();
  for (const a of G.anoms) if (a.hunt && (a.room === 'office' || a.hunt.bangT != null)) a.hunt.stunT = FLASH_STUN;
}
// The speaker: play the restaurant's "Happy birthday!" message in the camera's room. Things coming for
// you go there instead for SPEAKER_TIME seconds (but not one already in the room with you).
function useSpeaker() {
  if (!G || G.over || !G.monitor) return;
  if (G.broken[G.cam]) { sfx.refuse(); return say('That camera has no signal. Reboot the cameras first.'); }
  if (G.power < SPEAKER_COST) { sfx.refuse(); return say('Not enough power for the speaker.'); }
  G.power -= SPEAKER_COST;
  G.speaker = { room: G.cam, until: G.t + SPEAKER_TIME };
  sfx.speaker();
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
      const was = a.stage;
      a.stage = a.age < G.D.stage1 ? 1 : 2;
      // Turning OBVIOUS can knock out its room's camera ("NO SIGNAL" until you reboot the cameras).
      if (was === 1 && a.stage === 2 && ROOMS[a.room].cam && Math.random() < CAM_BREAK_CHANCE) {
        G.broken[a.room] = true;
        sfx.camDown();
      }
      if (a.kind === 'phantom' && a.stage === 2) startHunt(a);   // an Invisible one comes for you as soon as it's OBVIOUS
      else if (a.age >= G.D.stage1 + G.D.stage2) timeUp(a);
    }
    if (G.over) return;
  }
}

// Make a new anomalee: pick what kind (from today's chances), then someone it can happen to, then where.
// If the kind doesn't fit right now (no free spot), try again a few times with other picks.
function spawnAnomalee() {
  const kinds = { ...G.D.kinds };
  if (clockHour() < G.D.phantomHour) kinds.phantom = 0;   // no Invisible ones this early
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

// An OBVIOUS anomalee's time is up. Who it goes after decides: the customers (you're fired), or you.
function timeUp(a) {
  const goes = CAST[a.char].goes;
  if (goes === 'you' || (goes === 'both' && Math.random() < HUNT_CHANCE)) return startHunt(a);
  fired('reveal', a);
}

// ---------- coming for you ----------
// It leaves its spot and comes for you. (If you're standing right there, it's already in your room.)
function startHunt(a) {
  const [x, y] = a.spot != null ? roomPoint(a.room, ...ROOMS[a.room].spots[a.spot].walk) : roomPoint(a.room);
  a.hunt = { x, y, stepT: huntStep(a), stunT: 0, wait: 0, lunge: false, bangT: null, back: { room: a.room, spot: a.spot } };
  a.stage = 2;
  a.spot = null;
  if (a.kind !== 'phantom') { sfx.stomp(1); say('Something heavy just stepped off its spot...', 3); }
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
  // Where is it going? To you, unless the speaker is pulling it somewhere else.
  const target = G.speaker && a.room !== G.room ? G.speaker.room : G.room;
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
  if (a.room !== G.room) return;   // waiting where the speaker is playing
  // In your room. One waiting in your office stands still for a moment first; then it comes at you.
  if (h.wait > 0) { h.wait -= dt; return; }
  const dx = G.x - h.x, dy = G.y - h.y, dist = Math.hypot(dx, dy);
  if (dist < HUNT_REACH) return die(a);
  const speed = h.lunge ? OFFICE_LUNGE : a.kind === 'phantom' ? PHANTOM_SPEED : HUNT_SPEED;
  h.x += dx / dist * speed * dt;
  h.y += dy / dist * speed * dt;
}
// It steps into the next room through the doorway it used: 2.2 tiles from the new room's middle, toward
// the old room. Its footsteps are louder the closer that is to you (Invisible ones make no sound walking).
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

// Something is in your office, by the wall you're NOT looking at (left or right): you find it when you
// turn. A creak from that side is the only warning. Only animatronics that go after you (or anyone) do
// this, and only one that isn't out already.
function officeVisit() {
  G.visitAt = G.t + rand(G.D.visitAt[1], G.D.visitAt[2]);
  const free = G.D.cast.filter(c => !anomOf(c) && CAST[c].goes !== 'customers');
  if (!free.length) return;
  const side = FACES[G.face] === 'left' ? 1 : FACES[G.face] === 'right' ? -1 : pick([-1, 1]);
  const [x, y] = roomPoint('office', side * 1.9, 0.4);
  G.anoms.push({ char: pick(free), kind: 'moved', room: 'office', spot: null, age: 0, stage: 2,
    hunt: { x, y, stepT: HUNT_STEP, stunT: 0, wait: OFFICE_WINDOW, lunge: true, bangT: null, back: null } });
  sfx.creak(side);
}
// Which of the office's walls something in the office is by: 'left', 'right' or 'front'.
function officeSide(h) {
  const rel = h.x - G.x;
  return rel < -1.2 ? 'left' : rel > 1.2 ? 'right' : 'front';
}

// ---------- reporting ----------
// You report the room you're in, or, with the monitor up, the room on the camera.
function openReport() {
  if (!G || G.over) return;
  if (G.monitor && G.broken[G.cam]) { sfx.refuse(); return say('No signal on this camera. Reboot the cameras at the fuse box.'); }
  G.reporting = !G.reporting;
}
const reportRoom = () => G.monitor ? G.cam : G.room;
function report(kind) {
  if (!G || G.over || !G.reporting || G.reportCd > 0) return;
  const room = reportRoom(), onCam = G.monitor;
  if (onCam && KINDS[kind].ir) { sfx.refuse(); return say('You can\'t see an Invisible one on a camera. Go there with your goggles on.'); }
  // The one it matches (the oldest, if two do). Wrong place can also be reported as Gone at their home.
  // Ones coming at you don't count here: they're handled below.
  const match = G.anoms.find(a => !a.hunt && a.room === room && a.kind === kind && (!KINDS[kind].ir || G.ir))
    || (kind === 'missing' && G.anoms.find(a => !a.hunt && a.kind === 'moved' && homeRoom(a.char) === room));
  // One coming at you in the room you're in: any report stops it, but only face to face with the goggles on.
  const hunter = !onCam && G.anoms.find(a => a.hunt && a.room === room && a.hunt.bangT == null);
  if (!match && hunter && !G.ir) { sfx.refuse(); return say('It\'s right here! Goggles on (G), THEN report it.'); }
  if (!match && !hunter && KINDS[kind].ir && !G.ir) { sfx.refuse(); return say('Put your goggles on (G) to report an Invisible one.'); }
  G.reportCd = REPORT_COOLDOWN;
  G.reporting = false;
  const got = match || hunter;
  if (got) {
    G.anoms = G.anoms.filter(a => a !== got);
    G.reported++;
    sfx.reported();
    return say(`REPORTED: ${CAST[got.char].name}. Back to normal.`);
  }
  G.strikes++;
  sfx.wrong();
  if (G.strikes >= STRIKES_MAX) return fired('strikes');
  say(`Nothing "${KINDS[kind].name}" in the ${ROOMS[room].name}. That's STRIKE ${G.strikes} of ${STRIKES_MAX}.`, 4);
}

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
  // An Invisible one coming for you whispers, louder as it gets nearer, from its side.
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
