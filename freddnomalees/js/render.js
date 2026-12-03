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
  setHtml($('battery'), `<span class="${bat < 25 ? 'low' : ''}">${bat}%</span>`);
  $('contained').textContent = G.contained;
  const pow = Math.ceil(G.power);
  setHtml($('power'), `<span class="${pow < 25 ? 'low' : ''}">${pow}%</span>`);
  $('whereTag').textContent = G.monitor ? 'AT THE CAMERAS' : ROOMS[G.room].name.toUpperCase();

  // The view: the cameras if the monitor is up, otherwise what you see standing there.
  $('camView').hidden = !G.monitor;
  $('walkWrap').hidden = G.monitor;
  if (G.monitor) renderCams();
  else {
    setHtml($('walkArt'), toHtml(walkView({ x: G.x, y: G.y, a: G.a, ir: G.ir, things: walkThings() })));
    setHtml($('walkMap'), walkMapHtml(G.room));
  }
  $('view').classList.toggle('ir', G.ir);
  $('view').classList.toggle('flash', G.flashT > 0);   // the camera flash: a soft glow, no strobing

  // The report panel.
  $('reportPanel').hidden = !G.reporting;
  if (G.reporting) {
    $('reportWhere').textContent = ROOMS[G.room].name.toUpperCase();
    for (const id of KIND_IDS) $('rep-' + id).classList.toggle('needs-ir', !!KINDS[id].ir && !G.ir);
  }

  // The buttons: lit up while on, and what they say about why they can't be used right now.
  $('btnGoggles').classList.toggle('on', G.ir);
  $('stGoggles').textContent = G.ir ? 'ON' : G.monitor ? 'MONITOR UP' : 'OFF';
  $('btnMonitor').classList.toggle('on', G.monitor);
  $('stMonitor').textContent = G.monitor ? 'UP' : inOffice() ? 'AT YOUR DESK' : 'IN THE OFFICE';
  $('btnMonitor').disabled = !G.monitor && !inOffice();
  $('btnReport').classList.toggle('on', G.reporting);
  $('btnReport').disabled = G.monitor;
  for (const id of ['go-up', 'go-down', 'go-left', 'go-right']) $(id).disabled = G.monitor;
  // The office tools.
  $('btnDoor').classList.toggle('on', G.door);
  $('stDoor').textContent = G.door ? 'SHUT' : inOffice() ? 'OPEN' : 'IN THE OFFICE';
  $('btnDoor').disabled = !G.door && (!inOffice() || G.power <= 0);
  $('stFlash').textContent = inOffice() ? `-${FLASH_COST}% POWER` : 'IN THE OFFICE';
  $('btnFlash').disabled = !inOffice() || G.monitor || G.power < FLASH_COST;
  $('btnPA').disabled = G.power < PA_COST;
  $('note').textContent = G.msg || warning() || (G.monitor ? 'Pick a camera. Space puts the monitor down.'
    : inOffice() && G.battery < IR_MAX && !G.ir ? 'Charging the goggles...' : '');
}
// The most urgent thing happening to you right now, for the line under the view (or nothing).
function warning() {
  const hunters = G.anoms.filter(a => a.hunt);
  if (hunters.some(a => a.room === G.room && a.hunt.bangT == null && a.kind !== 'phantom')) {
    const h = hunters.find(a => a.room === G.room && a.hunt.bangT == null && a.kind !== 'phantom');
    if (h.hunt.stunT > 0) return 'It\'s frozen by the flash! Goggles on, then REPORT it!';
    return h.hunt.wait > 0 ? 'Something is IN YOUR OFFICE. Flash it (V), goggles on (G), report it (R)!' : 'IT\'S COMING AT YOU! Goggles on and REPORT it!';
  }
  if (hunters.some(a => a.hunt.bangT != null)) return 'BANG! BANG! Something is at the office door.';
  return '';
}

// ---------- the cameras ----------
function renderCams() {
  // The camera buttons (built for today's rooms), with the one you're watching lit.
  for (const id of camRooms()) $('cam-' + id).setAttribute('aria-current', G.cam === id ? 'true' : 'false');
  $('feedName').textContent = `CAM ${ROOMS[G.cam].cam} · ${ROOMS[G.cam].name.toUpperCase()}`;
  setHtml($('feed'), toHtml(camPicture(G.cam)));
}

// One camera's picture: the room, the animatronics in it, the customers, and static if something
// is wrong there.
function camPicture(room) {
  const g = ROOM_GRIDS[room]();
  const figs = figures().filter(f => f.room === room && !f.phantom && f.spot != null);
  const drawFig = f => {
    const [bottom, col] = ROOMS[room].spots[f.spot].cam;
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
  }
  // The PA playing in this room.
  if (G.pa && G.pa.room === room) write(g, 14, 20, ' ((( HAPPY BIRTHDAY! ))) ', 'sign blink');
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
