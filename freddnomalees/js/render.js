/* =====================================================================
   render.js: DRAWS the shift on the page, from what G says.

   It reads G (game.js) and never changes the rules. renderGame() is
   called every frame by the loop in main.js.
   ===================================================================== */

// Replace an element's HTML only when it changed. Rebuilding a picture the browser already shows is
// wasted work, and this keeps the game light even with several copies open.
function setHtml(el, html) { if (el.innerHTML !== html) el.innerHTML = html; }

// The time as "9:00 AM", "12:30 PM"... from the seconds into the shift.
function clockText() {
  const minutes = Math.floor(G.t / HOUR_SECONDS * 60) % 60;
  const h = clockHour(), shown = h > 12 ? h - 12 : h;
  return `${shown}:${String(Math.floor(minutes / 10) * 10).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function renderGame() {
  if (!G) return;
  // The HUD strip along the top.
  $('dayTag').textContent = `${G.D.name.toUpperCase()} · DAY ${G.day + 1} OF 7`;
  $('clock').textContent = clockText();
  setHtml($('strikes'), Array.from({ length: STRIKES_MAX }, (_, i) => i < G.strikes ? '<span class="low">X</span>' : '<span class="dim">_</span>').join(' '));
  const bat = Math.round(G.battery);
  setHtml($('battery'), `<span class="${bat < 25 ? 'low' : ''}">${bat}%${G.charging ? ' +' : ''}</span>`);
  $('reportedCount').textContent = G.reported;
  const pow = Math.ceil(G.power);
  setHtml($('power'), G.tripped ? '<span class="low blink">OUT</span>' : `<span class="${pow < 25 ? 'low' : ''}">${pow}%</span>`);
  $('whereTag').textContent = G.monitor ? 'AT THE CAMERAS' : G.sitting ? `OFFICE · ${['LEFT WALL', 'FRONT', 'RIGHT WALL'][G.face]}` : ROOMS[G.room].name.toUpperCase();

  // The view: the cameras if the monitor is up, the office wall you're facing if you're sitting, or what
  // you see standing in the restaurant.
  $('camView').hidden = !G.monitor;
  $('walkWrap').hidden = G.monitor;
  if (G.monitor) renderCams();
  else {
    const g = G.sitting ? officePicture() : walkView({ x: G.x, y: G.y, a: G.a, ir: G.ir, things: walkThings() });
    setHtml($('walkArt'), toHtml(g));
    setHtml($('walkMap'), walkMapHtml(G.room));
  }
  $('view').classList.toggle('ir', G.ir);
  $('view').classList.toggle('flash', G.flashT > 0);   // the camera flash: a soft glow, no strobing

  // The report panel: for the room you're in, or the room on the camera.
  $('reportPanel').hidden = !G.reporting;
  if (G.reporting) {
    $('reportWhere').textContent = ROOMS[reportRoom()].name.toUpperCase() + (G.monitor ? ' (ON CAMERA)' : '');
    // Choices that can't work from here are dashed: Invisible off camera without goggles, Only on camera in person.
    for (const id of KIND_IDS) {
      $('rep-' + id).classList.toggle('needs-ir', !!KINDS[id].ir && (!G.ir || G.monitor));
      $('rep-' + id).classList.toggle('needs-cam', !!KINDS[id].cam && !G.monitor);
    }
  }

  // Which buttons show: walking, sitting (and which wall), or at the monitor.
  const sit = G.sitting && !G.monitor, wall = FACES[G.face];
  const shown = {
    'go-up': !G.sitting, 'go-down': !G.sitting, 'go-left': !G.monitor, 'go-right': !G.monitor,
    btnGoggles: !G.monitor, btnReport: true, btnPause: true,
    btnMonitor: G.monitor || (sit && wall === 'front'), btnDoor: sit && wall === 'front', btnFlash: sit,
    btnStand: sit && wall === 'front', btnCharger: sit && wall === 'left',
    btnReboot: sit && wall === 'right', btnReset: sit && wall === 'right',
  };
  for (const [id, on] of Object.entries(shown)) $(id).hidden = !on;
  $('btnGoggles').classList.toggle('on', G.ir);
  $('stGoggles').textContent = G.ir ? 'ON' : G.charging ? 'ON CHARGER' : 'OFF';
  $('btnMonitor').classList.toggle('on', G.monitor);
  $('stMonitor').textContent = G.monitor ? 'UP' : G.tripped ? 'NO POWER' : 'AT YOUR DESK';
  $('btnReport').classList.toggle('on', G.reporting);
  $('stReport').textContent = G.monitor ? 'THIS CAMERA' : 'THIS ROOM';
  $('btnDoor').classList.toggle('on', G.door);
  $('stDoor').textContent = G.door ? 'SHUT' : 'OPEN';
  $('btnDoor').disabled = !G.door && G.tripped;
  $('btnFlash').disabled = G.tripped || G.power < FLASH_COST;
  $('btnCharger').classList.toggle('on', G.charging);
  $('stCharger').textContent = G.charging ? 'CHARGING' : 'OFF THE CHARGER';
  $('btnReboot').classList.toggle('on', G.reboot > 0);
  $('btnReset').classList.toggle('on', G.reset > 0);
  $('btnSpeaker').disabled = G.power < SPEAKER_COST || !!G.broken[G.cam];
  if (G.monitor) {
    const isDark = dark(G.cam), isLocked = locked(G.cam);
    $('btnLights').disabled = !!G.broken[G.cam] || (!isDark && G.power < LIGHTS_COST);
    $('btnLights').classList.toggle('on', isDark);
    $('stLights').textContent = isDark ? `OFF ${Math.ceil(G.lights[G.cam] - G.t)} S · TURN ON` : `-${LIGHTS_COST}% power`;
    $('btnLock').disabled = !!G.broken[G.cam] || isLocked || G.power < LOCK_COST;
    $('btnLock').classList.toggle('on', isLocked);
    $('stLock').textContent = isLocked ? `LOCKED ${Math.ceil(G.locked[G.cam] - G.t)} S` : `-${LOCK_COST}% power`;
  }
  $('note').textContent = G.msg || warning() || (G.monitor ? 'Pick a camera. R reports what\'s wrong on it. Space puts the monitor down.'
    : G.charging && G.battery < IR_MAX ? 'The goggles are charging.' : '');
}
// The most urgent thing happening to you right now, for the line under the view (or nothing).
function warning() {
  const near = G.anoms.filter(a => a.hunt && a.room === G.room && a.hunt.bangT == null && a.kind !== 'phantom');
  // One waiting in the office that you haven't turned and seen yet gives no warning but its creak.
  const h = near.find(a => !(a.hunt.wait > 0 && G.sitting && !a.hunt.seen && officeSide(a.hunt) !== FACES[G.face]));
  if (h) {
    if (h.hunt.stunT > 0) return 'It\'s frozen by the flash! Goggles on, then REPORT it!';
    return h.hunt.wait > 0 ? 'Something is IN YOUR OFFICE. Flash it (V), goggles on (G), report it (R)!' : 'IT\'S COMING AT YOU! Goggles on and REPORT it!';
  }
  if (G.anoms.some(a => a.hunt && a.hunt.bangT != null)) return 'BANG! BANG! Something is at the office door.';
  if (G.tripped) return 'The power is out. Turn right and hold "Reset power" at the fuse box.';
  return '';
}

// ---------- the office (sitting at the desk) ----------
// The wall you're facing (officeGrid in art.js), with whatever is in the office by that wall drawn on top.
// In the goggles the room turns green and anything there glows white hot (Invisible ones only show then).
function officePicture() {
  const wall = FACES[G.face], g = officeGrid(wall);
  if (G.ir) for (const row of g) for (const c of row) if (c.ch !== ' ') c.cls = 'ir-wall2';
  for (const a of G.anoms) {
    if (!a.hunt || (a.kind === 'phantom' && !G.ir)) continue;
    const cls = G.ir ? 'ir-hot' : `c-${a.char} glare${a.kind === 'phantom' ? ' phantom' : ''}`;
    // Banging on the shut door: its eyes through the bars.
    if (a.hunt.bangT != null) {
      if (wall === 'front') { write(g, 5, 27, '@    @', G.ir ? 'ir-hot' : 'acc-red glare'); write(g, 1, 26, ' BANG! ', 'low blink'); }
      continue;
    }
    if (a.room !== 'office' || officeSide(a.hunt) !== wall) continue;
    if (wall !== 'front') { standAt(g, 14, wall === 'left' ? 45 : 14, SPRITES[a.char].twisted, cls); continue; }
    // In front of you: in the doorway while it's far, right over your desk once it's close.
    const dist = Math.hypot(a.hunt.x - G.x, a.hunt.y - G.y);
    standAt(g, dist > 2 ? 10 : 15, 30, SPRITES[a.char].twisted, cls);
  }
  return g;
}

// ---------- the cameras ----------
function renderCams() {
  // The camera buttons (built for today's rooms), with the one you're watching lit and broken ones marked.
  for (const id of camRooms()) {
    $('cam-' + id).setAttribute('aria-current', G.cam === id ? 'true' : 'false');
    $('cam-' + id).classList.toggle('broken', !!G.broken[id]);
  }
  $('feedName').textContent = `CAM ${ROOMS[G.cam].cam} · ${ROOMS[G.cam].name.toUpperCase()}`;
  setHtml($('feed'), toHtml(G.broken[G.cam] ? noSignal() : dark(G.cam) ? darkPicture(G.cam) : camPicture(G.cam)));
}
// A room with its lights off: black. All you can make out are the red eyes of something coming for you.
function darkPicture(room) {
  const g = blank(CAM_W, CAM_H);
  border(g);
  for (const a of G.anoms) {
    if (!a.hunt || a.kind === 'phantom' || a.room !== room) continue;
    const [bottom, col] = ROOMS[room].hunt;
    write(g, bottom - 7, col - 3, '@     @', 'acc-red glare');
  }
  write(g, 13, 17, ` LIGHTS OFF (${Math.ceil(G.lights[room] - G.t)} s) `, 'dim');
  if (locked(room)) write(g, 14, 19, ' [ DOORS LOCKED ] ', 'sign');
  return g;
}
// A knocked-out camera: static, and NO SIGNAL.
function noSignal() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  for (let r = 1; r < CAM_H - 1; r++) for (let c = 1; c < CAM_W - 1; c++) if (Math.random() < 0.35) g[r][c] = { ch: pick(['.', ':', '~', '-']), cls: 'static' };
  write(g, 7, 11, '  NO SIGNAL: reboot the cameras at the fuse box  ', 'static-warn');
  return g;
}

// One camera's picture: the room, the animatronics in it, the customers, and static if something
// is wrong there.
function camPicture(room) {
  const g = ROOM_GRIDS[room]();
  const figs = figures().filter(f => f.room === room && !f.phantom && f.spot != null);
  const drawFig = f => {
    const [bottom, col] = ROOMS[room].spots[f.spot].cam;
    if (f.camonly) {
      // Only on camera: pin-prick eyes and a couple of rows slid sideways; once OBVIOUS, every row jumps
      // about each frame and its eyes blink red.
      const shifts = f.obvious ? f.anom.shifts.map(() => Math.random() < 0.45 ? Math.round(rand(-2, 2)) : 0) : f.anom.shifts;
      return standShifted(g, bottom, col, glitchedBody(f.char), `c-${f.char}${f.obvious ? ' glare' : ''}`, shifts);
    }
    const cls = `c-${f.char}${f.blink ? ' glare' : ''}`;
    if (f.look === 'eyes') return standAt(g, bottom - 6, col, EMPTY_EYES, cls);
    standAt(g, bottom, col, lookOf(f.char, f.look), cls);
  };
  // People at the back first, then the crowd and the tables in front of them, then anyone at the front.
  figs.filter(f => ROOMS[room].spots[f.spot].cam[0] <= 11).forEach(drawFig);
  for (const p of G.crowd[room] || []) {
    const [head, col] = ROOMS[room].crowd[p.i].cam;
    stamp(g, head, col - 1, p.adult ? CAM_ADULT : CAM_KID, `cust-${p.color}`);
  }
  for (const [r, c] of CAM_TABLES[room] || []) stamp(g, r, c, CAM_TABLE, 'prop');
  figs.filter(f => ROOMS[room].spots[f.spot].cam[0] > 11).forEach(drawFig);
  // A hunter passing through (not a phantom: cameras can't see those) is drawn big at the front.
  for (const f of figures()) {
    if (!f.hunting || f.phantom || f.room !== room) continue;
    const [bottom, col] = ROOMS[room].hunt;
    standAt(g, bottom, col, SPRITES[f.char].twisted, `c-${f.char} glare`);
    if (f.anom.hunt.eatUntil > G.t) write(g, bottom - 11, col - 7, ' *munch munch* ', 'sign');   // Chica stopping to eat
  }
  // The speaker playing in this room, and its doors locked.
  if (G.speaker && G.speaker.room === room) write(g, 14, 20, ' ((( HAPPY BIRTHDAY! ))) ', 'sign blink');
  if (locked(room)) write(g, 1, 19, ` [ DOORS LOCKED ${Math.ceil(G.locked[room] - G.t)} s ] `, 'sign');
  // Static: a phantom always shakes the signal a little (more once it's OBVIOUS); any other OBVIOUS
  // anomalee adds one line of it.
  let lines = 0;
  for (const a of G.anoms) {
    if (a.room !== room) continue;
    lines += a.kind === 'phantom' ? (a.stage === 2 ? 3 : 1) : a.stage === 2 ? 1 : 0;
  }
  for (let i = 0; i < lines; i++) {
    const r = 1 + Math.floor(Math.random() * (CAM_H - 2));
    for (let c = 1; c < CAM_W - 1; c++) if (Math.random() < 0.5) g[r][c] = { ch: pick(['~', '-', '=', ':', '.']), cls: 'static' };
  }
  if (G.anoms.some(a => a.room === room && a.kind === 'phantom' && a.stage === 2)) write(g, 7, 17, ' !! SIGNAL INTERFERENCE !! ', 'static-warn');
  // The border again, on top: someone peeking in at the very edge is cut off by it, not drawn over it.
  border(g);
  return g;
}

// ---------- the walking view ----------
// Everything that stands in the restaurant, for walkView (walk.js): animatronics and anomalees,
// customers, and furniture.
const WALK_PROPS = { dining: [[-1.2, 1.35, WALK_TABLE], [1.2, 1.35, WALK_TABLE]], office: [[0, 1.95, WALK_DESK]] };
function walkThings() {
  const things = [];
  for (const f of figures()) {
    if (f.phantom && !G.ir) continue;   // a phantom only shows in the goggles
    const [x, y] = f.x != null ? [f.x, f.y] : roomPoint(f.room, ...ROOMS[f.room].spots[f.spot].walk);
    const S = SPRITES[f.char];
    // In the goggles you see the true shape: a twisted one always looks twisted there.
    const near = f.look === 'eyes' ? EMPTY_EYES : G.ir ? (f.twisted ? S.twisted : S.body) : S[f.look];
    const mid = f.look === 'eyes' ? EMPTY_EYES : f.look === 'body' && !(G.ir && f.twisted) ? S.icon : S.twistedIcon;
    things.push({ x, y, look: atDistance(near, mid), cls: `c-${f.char}${f.blink ? ' glare' : ''}${f.phantom ? ' phantom' : ''}`, heat: f.hot ? 'hot' : 'cold' });
  }
  for (const id of G.rooms) {
    for (const p of G.crowd[id] || []) {
      const [x, y] = roomPoint(id, ...ROOMS[id].crowd[p.i].walk);
      const body = p.adult ? ADULT : KID;
      things.push({ x, y, look: d => d < 7 ? body : ['o'], cls: `cust-${p.color}`, heat: 'warm' });
    }
    for (const [dx, dy, look] of WALK_PROPS[id] || []) {
      const [x, y] = roomPoint(id, dx, dy);
      things.push({ x, y, look, cls: 'prop', heat: 'prop' });
    }
  }
  return things;
}
