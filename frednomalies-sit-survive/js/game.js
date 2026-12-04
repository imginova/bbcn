/* =====================================================================
   game.js: the RULES. What happens during a shift, second by second.

   Everything about the shift in progress lives in one object, G
   (short for "game"). update(dt) moves it forward by dt seconds; it's
   called about 60 times a second by the loop in main.js. render.js
   then draws whatever G says. This file never touches the page
   directly, except through the screens.js functions at the endings.

   You never leave your desk. Two kinds of trouble come up:

   A normal ANOMALY is one record in G.anoms:
     { char, kind, room, spot, t, stage, pieces }
       char    who it is (fre, bon, chi)
       kind    what's wrong: missing, moved, clone, phantom, dissect or consume (the code's names; the
               player sees KINDS[kind].name: Disappear, Move, Clone, Phantom, Dissect, Consume)
       room    the room it's in (for Disappear: the room it's missing from)
       spot    which spot in that room (the rooms' spots in data.js)
       t       seconds since it appeared
       stage   0 SUBTLE, 1 OBVIOUS
       pieces  (Dissect) Bonnie's three pieces: [{ part, room, spot, found }]
     Report it right and it's fixed. Leave it too long and a customer notices it: a strike.

   An ANOMALEE (a major anomaly) is one record in G.majors: a twisted copy of an animatronic that
   moves around on its own (the normal one stays on the stage). How each one behaves is MAJOR in
   data.js.
     { char, mode, speed, room, spot, t, stepT, arrived, hurtT, obvious, flagged, weak, weakT, at, door, route, routeI }
       mode    'guests' (after the customers) or 'you'
       speed   how much faster than normal it is, from its AI level today (aiSpeed in config.js)
       room    where it is now (null once it's at your door)
       stepT   seconds until its next move
       arrived (guests) it has reached the guest rooms
       hurtT   (guests) seconds it has spent near customers; at MAJOR.hurt someone gets hurt (FIRED)
       flagged (guests) reported, waiting for the PA (Freddy)
       weak    (guests) weakened by the infrared camera, so it can be reported (Chica)
       at      (you) null while walking, then 'door' (in the doorway), 'phase' (Bonnie coming through
               the shut door; `phaseStage` 0 or 1) and 'through' (he's in: shock him!)
       door    (you) the door it's coming to, 'L' or 'R' (Bonnie picks one at random)
       route   (you) the rooms it walks through to get to that door (MAJOR[char].routes[door])
       routeI  (you) how far along its route it is
   ===================================================================== */

let G = null;                  // the shift in progress (null on the menus)
let cleared = store.get('cleared', []);   // the days you've finished, like [1] once Monday is done
const AWAY = ['missing', 'moved', 'dissect', 'consume'];   // anomalies that take the animatronic off the stage
const SIDE_PAN = { L: -0.8, R: 0.8 };   // where a sound from each door comes from (left or right speaker)

// ---------- starting a shift ----------
function newShift(dayIndex) {
  const D = DAYS[dayIndex];
  G = {
    day: dayIndex, D, t: 0, hour: OPEN_HOUR, over: false, paused: false,
    power: POWER_MAX, strikes: 0, reported: 0,
    doors: { L: false, R: false },     // shut?
    sparks: { L: 0, R: 0 },            // seconds a shock's sparks still show in that doorway
    goggles: false, battery: GOGGLE_MAX,
    monitor: false, cam: 'stage', infrared: false,
    reporting: false, reportTab: 'anomaly', reportCd: 0,
    anoms: [], majors: [],
    nextAnom: D.firstAt, nextMajor: D.majorFirst,
    cleared: {},                       // room -> the time its customers come back after the PA cleared it
    camsCut: false,                    // Bonnie cut the cameras
    crowd: makeCrowd(D),
    msg: '', msgT: 0,                  // the line of text under the view
    caption: '', captionT: 0,          // what a sound was, written out (for playing with the sound off)
    humT: 0,
  };
}
// Customers in each guest room, at random places, in random colors (about a third are grown-ups).
function makeCrowd(D) {
  const crowd = {};
  for (const id of ROOM_IDS) {
    if (!ROOMS[id].guests) continue;
    const places = ROOMS[id].crowd.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, D.crowd);
    crowd[id] = places.map(i => ({ i, adult: Math.random() < 0.35, color: 1 + Math.floor(Math.random() * CUSTOMER_COLORS) }));
  }
  return crowd;
}

// ---------- small helpers ----------
const clockHour = () => OPEN_HOUR + Math.floor(G.t / HOUR_SECONDS);
const shiftLength = () => (CLOSE_HOUR - OPEN_HOUR) * HOUR_SECONDS;
const camRooms = () => ROOM_IDS.slice().sort((a, b) => ROOMS[a].cam - ROOMS[b].cam);
const anomOf = c => G.anoms.find(a => a.char === c);
const camsWork = () => !G.camsCut && G.power > 0;
// Are there customers in this room right now? (Not if it has none, or the PA cleared it.)
const crowdHere = room => ROOMS[room].guests && !((G.cleared[room] || 0) > G.t);
// An animatronic's AI level today (0 to 20), and how much faster than normal that makes it.
const aiLevel = c => G.D.ai?.[c] ?? 1;   // (a day without `ai` plays at AI 1)
const aiFactor = c => aiSpeed(aiLevel(c));
// The average speed-up of these animatronics, leaving out any at AI 0: how much sooner the next
// anomaly (or anomalee) comes out.
function aiAverage(ids) {
  const on = ids.filter(c => aiLevel(c) > 0);
  return on.length ? on.reduce((sum, c) => sum + aiFactor(c), 0) / on.length : 1;
}
function say(text, seconds = 3.5) { G.msg = text; G.msgT = seconds; }
function caption(text, seconds = 1.5) { G.caption = text; G.captionT = seconds; }

// Everyone who is standing somewhere right now, for drawing them and for finding a free spot:
// { char, room, spot, look, blink, phantom, piece, major, anom }
//   look   'body' (normal), 'tell' (red eyes), 'twisted' (an anomalee) or 'eyes' (only a pair of red eyes)
//   blink  its red eyes glare (it's OBVIOUS)
function figures() {
  const out = [];
  // The band on the stage, unless an anomaly has taken one of them away.
  for (const c of G.D.cast) {
    const a = anomOf(c), [room, spot] = CAST[c].home;
    if (!a || !AWAY.includes(a.kind)) out.push({ char: c, room, spot, look: 'body' });
    else if (a.kind === 'missing' && a.stage === 1) out.push({ char: c, room, spot, look: 'eyes', blink: true, anom: a });
  }
  for (const a of G.anoms) {
    const blink = a.stage === 1;
    if (a.kind === 'moved' || a.kind === 'clone' || a.kind === 'consume') out.push({ char: a.char, room: a.room, spot: a.spot, look: blink ? 'tell' : 'body', blink, anom: a });
    else if (a.kind === 'phantom') out.push({ char: a.char, room: a.room, spot: a.spot, look: 'twisted', phantom: true, blink, anom: a });
    else if (a.kind === 'dissect') for (const p of a.pieces) out.push({ char: a.char, room: p.room, spot: p.spot, piece: p.part, blink, anom: a });
  }
  for (const m of G.majors) {
    if (m.room) out.push({ char: m.char, room: m.room, spot: m.spot, look: 'twisted', blink: m.obvious, major: m });
  }
  return out;
}
// A free spot in a room (or null if every spot is taken).
function freeSpot(room) {
  const taken = new Set(figures().filter(f => f.room === room).map(f => f.spot));
  const free = ROOMS[room].spots.map((_, i) => i).filter(i => !taken.has(i));
  return free.length ? pick(free) : null;
}
const hasFree = room => freeSpot(room) != null;

// ---------- the clock ----------
function update(dt) {
  if (!G || G.over || G.paused) return;
  G.t += dt;
  if (G.msgT > 0 && (G.msgT -= dt) <= 0) G.msg = '';
  if (G.captionT > 0 && (G.captionT -= dt) <= 0) G.caption = '';
  G.reportCd = Math.max(0, G.reportCd - dt);
  for (const side of ['L', 'R']) G.sparks[side] = Math.max(0, G.sparks[side] - dt);
  // A new hour: the chime. At 5 PM the shift is over.
  if (G.t >= shiftLength()) return winShift();
  if (clockHour() !== G.hour) { G.hour = clockHour(); sfx.hour(); }

  updatePower(dt);
  updateGoggles(dt);
  updateAnoms(dt);
  if (G.over) return;
  updateMajors(dt);
  if (G.over) return;
  updateHum(dt);
}

// ---------- power ----------
function updatePower(dt) {
  if (G.power <= 0) return;
  let drain = 0;
  if (G.doors.L) drain += DOOR_DRAIN;
  if (G.doors.R) drain += DOOR_DRAIN;
  if (G.monitor) drain += MONITOR_DRAIN + (G.infrared ? INFRARED_DRAIN : 0);
  G.power -= drain * dt;
  if (G.power <= 0) powerOut();
}
// Out of power: the doors slide open, the monitor dies, and nothing in the office works until 5 PM.
// (The goggles have their own battery, so they still work.)
function powerOut() {
  G.power = 0;
  G.doors.L = G.doors.R = false;
  G.monitor = G.infrared = G.reporting = false;
  sfx.powerOut();
  say('The power is OUT. The doors are open and the cameras are dead. Hold on until 5 PM...', 6);
}

// ---------- your desk: doors, shocks, goggles, monitor ----------
function toggleDoor(side) {
  if (!G || G.over || G.paused) return;
  if (!G.doors[side] && G.power <= 0) { sfx.refuse(); return say('No power: the doors won\'t close.'); }
  G.doors[side] = !G.doors[side];
  sfx.door(G.doors[side], SIDE_PAN[side]);
}
// Shock a doorway: sparks fly, and an anomalee that has come through that door runs off.
function shock(side) {
  if (!G || G.over || G.paused) return;
  if (G.power < SHOCK_COST) { sfx.refuse(); return say('No power for the shock.'); }
  G.power -= SHOCK_COST;
  G.sparks[side] = SHOCK_SHOW;
  sfx.zap(SIDE_PAN[side]);
  const m = G.majors.find(m => m.mode === 'you' && m.door === side && m.at === 'through');
  if (m) { removeMajor(m); sfx.giveUp(); say(`ZAP! ${CAST[m.char].name} ran off, back into the dark.`); }
  else if (G.majors.some(m => m.mode === 'you' && m.door === side && m.at === 'phase')) say('Too early: he isn\'t through the door yet.');
}
function updateGoggles(dt) {
  if (G.goggles) {
    G.battery -= GOGGLE_DRAIN * dt;
    if (G.battery <= 0) { G.battery = 0; G.goggles = false; sfx.gogglesDead(); say('The goggles ran out. Let them charge.'); }
  } else G.battery = Math.min(GOGGLE_MAX, G.battery + GOGGLE_CHARGE * dt);
}
// The goggles show heat, and they're the only way to see some anomalees. You can't wear them and look
// at the monitor at once, so putting them on puts the monitor down.
function toggleGoggles() {
  if (!G || G.over || G.paused) return;
  if (!G.goggles && G.battery < GOGGLE_MIN) { sfx.refuse(); return say('The goggles need to charge a bit first.'); }
  G.goggles = !G.goggles;
  if (G.goggles && G.monitor) { G.monitor = G.infrared = G.reporting = false; sfx.monitor(false); }
  G.goggles ? sfx.gogglesOn() : sfx.gogglesOff();
}
function toggleMonitor() {
  if (!G || G.over || G.paused) return;
  if (!G.monitor && G.power <= 0) { sfx.refuse(); return say('No power for the cameras.'); }
  if (G.goggles) { G.goggles = false; sfx.gogglesOff(); }
  G.monitor = !G.monitor;
  if (!G.monitor) G.reporting = G.infrared = false;
  sfx.monitor(G.monitor);
}
function setCam(id) {
  if (!G || G.over || G.paused || !G.monitor || !ROOMS[id]) return;
  if (G.cam !== id) sfx.cam();
  G.cam = id;
  G.reporting = false;
}
// The infrared setting: the camera shows heat. Phantoms only show up on it, and it weakens Chica.
function toggleInfrared() {
  if (!G || G.over || G.paused) return;
  if (!G.monitor) return say(`Put the monitor up first (${keyName('monitor')}).`);
  if (!camsWork()) { sfx.refuse(); return say('The cameras are down.'); }
  G.infrared = !G.infrared;
  sfx.infrared(G.infrared);
}
// The PA: "Please clear the area!" The customers in the room on the camera leave for a while (an
// anomalee can't hurt anybody while they're gone), and a reported Freddy anomalee there goes back in.
function usePA() {
  if (!G || G.over || G.paused) return;
  if (!G.monitor) return say('Put the monitor up and pick the room to clear.');
  if (!camsWork()) { sfx.refuse(); return say('The cameras are down.'); }
  if (!ROOMS[G.cam].guests) { sfx.refuse(); return say('There are no customers in here to clear.'); }
  G.cleared[G.cam] = G.t + PA_CLEAR_TIME;
  sfx.pa();
  const m = G.majors.find(m => m.mode === 'guests' && m.arrived && m.room === G.cam && MAJOR[m.char].afterReport === 'pa');
  if (m && m.flagged) {
    removeMajor(m);
    G.reported++;
    say(`Area cleared. The ${CAST[m.char].name} anomalee went back in.`);
  } else if (m) say(`The customers are leaving, but ${CAST[m.char].name} ignores the PA. Report him first (MAJOR tab).`);
  else say(`Clearing the ${ROOMS[G.cam].name}. The customers will be back in ${PA_CLEAR_TIME} s.`);
}

// ---------- normal anomalies ----------
function updateAnoms(dt) {
  for (const a of G.anoms.slice()) {
    a.t += dt;
    const [s1, s2] = anomTimes(a);
    if (a.stage === 0 && a.t >= s1) a.stage = 1;
    if (a.t >= s1 + s2) { noticed(a); if (G.over) return; }
  }
  if (G.t >= G.nextAnom) {
    if (G.anoms.length < G.D.maxAt) spawnAnom();
    G.nextAnom = G.t + rand(...G.D.gap) / aiAverage(G.D.cast);
  }
  // Bonnie's pieces count as found once you've seen them on a camera.
  if (G.monitor && camsWork()) {
    for (const a of G.anoms) if (a.kind === 'dissect') for (const p of a.pieces) if (p.room === G.cam) p.found = true;
  }
}
// How long it stays SUBTLE, then OBVIOUS. Consume gets the customers' attention quicker, and so does
// an animatronic with a higher AI level.
function anomTimes(a) {
  const k = (a.kind === 'consume' ? CONSUME_SPEED : 1) / aiFactor(a.char);
  return [G.D.stage1 * k, G.D.stage2 * k];
}
// A new anomaly: someone without one gets one of their own kinds, somewhere it fits.
function spawnAnom() {
  const free = G.D.cast.filter(c => aiLevel(c) > 0 && !anomOf(c));
  if (!free.length) return;
  const c = pick(free), kind = pick(CAST[c].kinds);
  const a = { char: c, kind, t: 0, stage: 0, room: CAST[c].home[0], spot: null };
  if (kind === 'moved' || kind === 'clone' || kind === 'phantom') {
    const rooms = ELSEWHERE.filter(hasFree);
    if (!rooms.length) return;
    a.room = pick(rooms);
    a.spot = freeSpot(a.room);
  } else if (kind === 'consume') {
    // Chica sits down at the dining tables and starts on the kids' pizza.
    a.room = 'dining';
    a.spot = freeSpot('dining');
    if (a.spot == null) return;
  } else if (kind === 'dissect') {
    // Bonnie falls apart: his head, body and legs each end up in a different room.
    const rooms = ELSEWHERE.filter(hasFree).sort(() => Math.random() - 0.5).slice(0, 3);
    if (rooms.length < 3) return;
    a.pieces = rooms.map((r, i) => ({ part: PIECE_IDS[i], room: r, spot: freeSpot(r), found: false }));
  }
  G.anoms.push(a);
  sfx.spawn();
}
// Left too long: a customer noticed. A strike, and it sorts itself out.
function noticed(a) {
  G.anoms.splice(G.anoms.indexOf(a), 1);
  strike(`A customer noticed ${CAST[a.char].name} (${KINDS[a.kind].name}) and complained. Strike!`, a);
}
function strike(text) {
  G.strikes++;
  sfx.wrong();
  say(text, 4);
  if (G.strikes >= STRIKES_MAX) fired('strikes');
}

// ---------- reporting ----------
// R opens the report panel for the room on the camera. Its ANOMALY tab is for normal anomalies, its
// MAJOR tab for anomalees going after the customers.
function openReport() {
  if (!G || G.over || G.paused) return;
  if (!G.monitor) return say(`Put the monitor up (${keyName('monitor')}) and report from a camera.`);
  if (!camsWork()) { sfx.refuse(); return say('The cameras are down.'); }
  G.reporting = !G.reporting;
  G.reportTab = 'anomaly';
}
function setReportTab(tab) { if (G && G.reporting) G.reportTab = tab; }
// Does this anomaly count as being in this room, for a report?
function reportHere(a, room) {
  if (a.kind === 'missing') return CAST[a.char].home[0] === room;
  if (a.kind === 'dissect') return room === CAST[a.char].home[0] || a.pieces.some(p => p.room === room);
  return a.room === room;
}
function report(kind) {
  if (!G || !G.reporting || G.reportCd > 0 || !KINDS[kind]) return;
  const room = G.cam;
  if (KINDS[kind].ir && !G.infrared) { sfx.refuse(); return say(`You can't see a phantom without the infrared setting (${keyName('infrared')}).`); }
  G.reportCd = REPORT_COOLDOWN;
  G.reporting = false;
  const a = G.anoms.find(a => a.kind === kind && reportHere(a, room));
  if (!a) return strike(`There's no ${KINDS[kind].name} in the ${ROOMS[room].name}. Strike!`);
  if (kind === 'dissect' && !a.pieces.every(p => p.found)) return strike('You haven\'t found all 3 of Bonnie\'s pieces yet. Strike!');
  G.anoms.splice(G.anoms.indexOf(a), 1);
  G.reported++;
  sfx.reported();
  say(`Reported: ${CAST[a.char].name}, ${KINDS[kind].name}. Back to normal.`);
}
// The MAJOR tab: pick who's acting up in the room on the camera.
function reportMajor(c) {
  if (!G || !G.reporting || G.reportCd > 0 || !MAJOR[c]) return;
  const M = MAJOR[c], name = CAST[c].name;
  if (M.goes === 'you') { sfx.refuse(); return say(`${name}'s anomalee only comes after you. It isn't hurting business: deal with it yourself.`); }
  // (Wherever it is, Backstage too: one on its way to the customers can be reported before it gets there.)
  const m = G.majors.find(m => m.char === c && m.mode === 'guests' && m.room === G.cam);
  if (m && M.weaken && !m.weak) { sfx.refuse(); return say(`${name} is too strong to report. Weaken her with the infrared setting (${keyName('infrared')}) first.`); }
  if (m && m.flagged) { sfx.refuse(); return say(`Already reported. Now clear the area with the PA (${keyName('pa')})!`); }
  G.reportCd = REPORT_COOLDOWN;
  G.reporting = false;
  if (!m) return strike(`No ${name} anomalee is after the customers in the ${ROOMS[G.cam].name}. Strike!`);
  sfx.reported();
  if (M.afterReport === 'pa') { m.flagged = true; return say(`Reported! Now clear the area with the PA (${keyName('pa')}) before ${name} hurts someone.`, 5); }
  removeMajor(m);
  G.reported++;
  say(`Reported: the ${name} anomalee. She went back in.`);
}

// ---------- anomalees (major anomalies) ----------
function updateMajors(dt) {
  if (G.t >= G.nextMajor) {
    if (G.majors.length < G.D.majorMax) spawnMajor();
    G.nextMajor = G.t + rand(...G.D.majorGap) / aiAverage(G.D.majors);
  }
  for (const m of G.majors.slice()) {
    m.t += dt;
    m.mode === 'guests' ? updateGuestMajor(m, dt) : updateHunter(m, dt);
    if (G.over) return;
  }
}
// One comes out Backstage. A 'both' one flips a coin: the customers or you. One coming after you picks
// one of its doors (Bonnie has two).
function spawnMajor() {
  const options = G.D.majors.filter(c => aiLevel(c) > 0 && !G.majors.some(m => m.char === c));
  if (!options.length || !hasFree('backstage')) return;
  const c = pick(options), M = MAJOR[c], speed = aiFactor(c);
  const mode = M.goes === 'both' ? (Math.random() < 0.5 ? 'guests' : 'you') : M.goes;
  const door = mode === 'you' ? pick(Object.keys(M.routes)) : null;
  G.majors.push({
    char: c, mode, speed, room: 'backstage', spot: freeSpot('backstage'), t: 0,
    stepT: (mode === 'guests' ? M.arrive : M.step) / speed, arrived: false, hurtT: 0, obvious: false,
    flagged: false, weak: false, weakT: 0, at: null, door, route: door && M.routes[door], routeI: 0, rattleT: 0,
  });
  sfx.emerge();
  sfx[M.start]();
}
function removeMajor(m) {
  G.majors.splice(G.majors.indexOf(m), 1);
  // Bonnie gone: the cameras come back.
  if (G.camsCut && !G.majors.some(o => o.at === 'phase' || o.at === 'through')) { G.camsCut = false; sfx.camsBack(); }
}
function moveTo(m, room) {
  const spot = freeSpot(room);
  if (spot == null) return false;
  m.room = room;
  m.spot = spot;
  return true;
}
// After the customers: it walks to a guest room and roams between them. Near customers its clock runs;
// when it runs out, someone gets hurt and you're fired.
function updateGuestMajor(m, dt) {
  const M = MAJOR[m.char];
  // Chica: looking at her on the infrared camera weakens her. This comes first so it also works while
  // she's still Backstage on her way to the customers (it used to only work once she got there).
  if (M.weaken && !m.weak && G.monitor && G.infrared && camsWork() && G.cam === m.room) {
    m.weakT += dt;
    if (m.weakT >= WEAKEN_TIME) { m.weak = true; sfx.weakened(); say(`${CAST[m.char].name} is weakened! Report her now (${keyName('report')}, then the MAJOR tab).`, 5); }
  }
  if (!m.arrived) {
    if ((m.stepT -= dt) <= 0) {
      if (moveTo(m, pick(M.guestRooms.filter(hasFree)) || M.guestRooms[0])) { m.arrived = true; m.wanderT = rand(...M.wander) / m.speed; }
      else m.stepT = 1;   // nowhere free yet: try again in a second
    }
    return;
  }
  if (crowdHere(m.room)) m.hurtT += dt;
  // A higher AI level gets to the customers quicker.
  if (!m.obvious && m.hurtT >= M.warn / m.speed) m.obvious = true;
  if (m.hurtT >= M.hurt / m.speed) return fired('hurt', m);
  // Not reported yet: every so often it moves on to another guest room.
  if (!m.flagged && (m.wanderT -= dt) <= 0) {
    const next = M.guestRooms.filter(r => r !== m.room && hasFree(r));
    if (next.length) moveTo(m, pick(next));
    m.wanderT = rand(...M.wander) / m.speed;
  }
}
// After you: it walks its route to one of your doors, then waits in the doorway.
function updateHunter(m, dt) {
  const M = MAJOR[m.char], pan = SIDE_PAN[m.door], side = m.door === 'L' ? 'left' : 'right';
  if (m.at == null) {
    if ((m.stepT -= dt) > 0) return;
    m.routeI++;
    const near = m.routeI / m.route.length;
    if (m.routeI < m.route.length) {
      if (!moveTo(m, m.route[m.routeI])) { m.routeI--; m.stepT = 1; return; }
      m.stepT = M.step / m.speed;
      if (M.unseen) { sfx.rattle(0.3 + 0.5 * near, pan); caption(`*rattle, rattle* (${side})`); }
      else sfx.stomp(0.3 + 0.4 * near, pan);
      return;
    }
    // Into the doorway.
    m.room = m.spot = null;
    m.at = 'door';
    m.doorT = M.window;
    if (!M.unseen) sfx.arrive(pan);
    return;
  }
  if (m.at === 'door') {
    // Shut the door on him: the Freddy anomalee gives up and goes; Bonnie starts phasing through it.
    if (G.doors[m.door]) {
      if (M.phase) return startPhase(m);
      removeMajor(m);
      sfx.giveUp();
      return say(`Something gave up at the ${side} door and left.`);
    }
    if (M.unseen && (m.rattleT -= dt) <= 0) { sfx.rattle(1, pan); caption(`*RATTLE RATTLE* (${side} doorway)`); m.rattleT = 1; }
    if ((m.doorT -= dt) <= 0) die(m);
    return;
  }
  if (m.at === 'phase') {
    // Opening the door while he's phasing just lets him straight in.
    if (!G.doors[m.door]) { m.at = 'through'; m.throughT = M.shockWindow; return; }
    if ((m.phaseT -= dt) <= 0) {
      m.phaseStage++;
      if (m.phaseStage >= 2) { m.at = 'through'; m.throughT = M.shockWindow; }
      else m.phaseT = M.phase;
    }
    return;
  }
  if (m.at === 'through' && (m.throughT -= dt) <= 0) die(m);
}
// Bonnie, shut out: he cuts the cameras and starts coming through the door itself.
function startPhase(m) {
  m.at = 'phase';
  m.phaseStage = 0;
  m.phaseT = MAJOR[m.char].phase;
  G.camsCut = true;
  G.infrared = G.reporting = false;
  sfx.camsCut();
  say('The cameras just went dead...', 4);
}

// ---------- sounds that keep playing ----------
// An OBVIOUS anomaly or anomalee hums while you watch its camera.
function updateHum(dt) {
  if ((G.humT -= dt) > 0) return;
  G.humT = HUM_EVERY;
  if (G.monitor && camsWork() && figures().some(f => f.room === G.cam && f.blink && !(f.phantom && !G.infrared))) sfx.hum();
}

// ---------- pause ----------
function setPaused(p) {
  if (!G || G.over) return;
  G.paused = p;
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
function die(m) {
  G.over = true;
  sfx.scream();
  showScare(m);
}
// You lost your job. `why` is 'hurt' (an anomalee hurt a customer) or 'strikes'.
function fired(why, m) {
  G.over = true;
  sfx.fired();
  showFired(why, m);
}
