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
  $('dayTag').textContent = `${G.D.name.toUpperCase()} · DAY ${G.day + 1} OF ${DAYS.length}`;
  $('clock').textContent = clockText();
  setHtml($('strikes'), Array.from({ length: STRIKES_MAX }, (_, i) => i < G.strikes ? '<span class="low">X</span>' : '<span class="dim">_</span>').join(' '));
  const bat = Math.round(G.battery);
  setHtml($('battery'), `<span class="${bat < GOGGLE_MIN * 2 ? 'low' : ''}">${bat}%</span>`);
  const pow = Math.ceil(G.power);
  setHtml($('power'), G.power <= 0 ? '<span class="low blink">OUT</span>' : `<span class="${pow < 25 ? 'low' : ''}">${pow}%</span>`);
  $('reportedCount').textContent = G.reported;
  $('whereTag').textContent = G.monitor ? (G.infrared ? 'CAMERAS · INFRARED' : 'CAMERAS') : G.goggles ? 'OFFICE · GOGGLES ON' : 'OFFICE';

  // The view: the cameras if the monitor is up, otherwise your office.
  $('camView').hidden = !G.monitor;
  $('officeArt').hidden = G.monitor;
  if (G.monitor) renderCams();
  else setHtml($('officeArt'), toHtml(officePicture()));
  $('view').classList.toggle('ir', G.goggles || (G.monitor && G.infrared));

  renderReport();

  // The buttons: which are on, which can't be used right now.
  const noPower = G.power <= 0;
  for (const side of ['L', 'R']) {
    $('btnDoor' + side).classList.toggle('on', G.doors[side]);
    $('stDoor' + side).textContent = G.doors[side] ? 'SHUT' : 'OPEN';
    $('btnDoor' + side).disabled = noPower && !G.doors[side];
    $('btnShock' + side).disabled = noPower;
  }
  $('btnGoggles').classList.toggle('on', G.goggles);
  $('stGoggles').textContent = G.goggles ? 'ON' : G.battery < GOGGLE_MIN ? 'CHARGING' : 'OFF';
  $('btnMonitor').classList.toggle('on', G.monitor);
  $('stMonitor').textContent = G.monitor ? 'UP' : noPower ? 'NO POWER' : 'DOWN';
  $('btnMonitor').disabled = noPower && !G.monitor;
  const camsOk = G.monitor && camsWork();
  $('btnReport').disabled = !camsOk;
  $('btnReport').classList.toggle('on', G.reporting);
  $('btnInfrared').disabled = !camsOk;
  $('btnInfrared').classList.toggle('on', G.infrared);
  $('stInfrared').textContent = G.infrared ? 'ON' : 'OFF';
  $('btnPA').disabled = !camsOk || !ROOMS[G.cam].guests;
  $('note').textContent = G.msg || G.caption || warning() || (G.monitor
    ? `Pick a camera. ${keyName('report')} reports what's wrong on it, ${keyName('infrared')} is infrared, ${keyName('pa')} clears the room. ${keyName('monitor')} puts it down.`
    : `${keyName('doorL')} / ${keyName('doorR')} doors · ${keyName('shockL')} / ${keyName('shockR')} shock a doorway · ${keyName('goggles')} goggles · ${keyName('monitor')} cameras`);
}
// The most urgent thing you can SEE happening right now, for the line under the view (or nothing).
function warning() {
  if (G.power <= 0) return 'The power is out. Hold on until 5 PM.';
  if (G.camsCut) {
    // Which door Bonnie is coming through (he can pick either).
    const b = G.majors.find(m => m.at === 'phase' || m.at === 'through'), side = b && b.door === 'R' ? 'right' : 'left';
    return G.goggles ? `Watch the ${side} door. Shock it (${keyName(side === 'left' ? 'shockL' : 'shockR')}) the moment he's through!` : `The cameras are dead. Something is at the ${side} door... goggles on (${keyName('goggles')})?`;
  }
  if (G.majors.some(m => m.at === 'door' && !MAJOR[m.char].unseen)) return 'Something is IN THE DOORWAY. Shut the door!';
  if (G.majors.some(m => m.at === 'run')) return 'Something is RUNNING down the hall at you. Shut a door!';
  return '';
}

// ---------- your office ----------
// The office picture (officeGrid in art.js) with the shut doors, whoever is in a doorway and the shock
// sparks on top. In the goggles everything turns green and the anomalees glow white hot: the Freddy
// anomalee coming for you, and Bonnie coming through the door, only show up then.
function officePicture() {
  const g = officeGrid();
  const ir = G.goggles;
  for (const side of ['L', 'R']) if (G.doors[side]) drawDoorBars(g, side);
  if (ir) for (const row of g) for (const c of row) if (c.ch !== ' ') c.cls = c.cls === 'door-shut' ? 'ir-wall1' : 'ir-wall2';
  for (const m of G.majors) {
    // (Foxy running down a hall isn't in the office yet: he's on that hall's camera.)
    if (m.mode !== 'you' || !m.at || m.at === 'run') continue;
    const M = MAJOR[m.char], d = OFFICE_DOORS[m.door], S = SPRITES[m.char].twisted;
    if (m.at === 'door') {
      if (M.unseen && !ir) continue;
      standAt(g, DOOR_FLOOR, d.middle, S, ir ? 'ir-hot' : `c-${m.char} glare`);
      continue;
    }
    // Phasing through the shut door: only the goggles can see it. Behind the bars, then half through
    // them, then through and in your office (shock him!).
    if (!ir) continue;
    if (m.at === 'phase' && m.phaseStage === 0) {
      standAt(g, DOOR_FLOOR, d.middle, S, 'ir-cold');
      drawDoorBars(g, m.door, 'ir-wall1', true);
    } else if (m.at === 'phase') standAt(g, DOOR_FLOOR, d.middle, S, 'ir-warm phantom');
    else standAt(g, CAM_H - 2, d.middle + (m.door === 'L' ? 4 : -4), S, 'ir-hot');
  }
  for (const side of ['L', 'R']) if (G.sparks[side] > 0) drawSparks(g, side);
  return g;
}

// ---------- the cameras ----------
function renderCams() {
  for (const id of camRooms()) {
    $('cam-' + id).setAttribute('aria-current', G.cam === id ? 'true' : 'false');
    $('cam-' + id).classList.toggle('broken', G.camsCut);
  }
  $('feedName').textContent = `CAM ${ROOMS[G.cam].cam} · ${ROOMS[G.cam].name.toUpperCase()}${G.infrared ? ' · INFRARED' : ''}`;
  setHtml($('feed'), toHtml(camsWork() ? camPicture(G.cam) : noSignal()));
}
// Bonnie cut the cameras: static, and NO SIGNAL.
function noSignal() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  for (let r = 1; r < CAM_H - 1; r++) for (let c = 1; c < CAM_W - 1; c++) if (Math.random() < 0.35) g[r][c] = { ch: pick(['.', ':', '~', '-']), cls: 'static' };
  write(g, 7, 20, '  NO SIGNAL  ', 'static-warn');
  return g;
}

// One camera's picture: the room, the animatronics in it, the customers and the tables, and static if
// something is wrong there. On the infrared setting it's a heat picture: animatronics cold, customers
// warm, and phantoms and anomalees white hot.
function camPicture(room) {
  const g = ROOM_GRIDS[room]();
  const ir = G.infrared;
  if (ir) for (const row of g) for (const c of row) if (c.ch !== ' ') c.cls = 'ir-prop';
  // Who to draw: never an anomalee that can't be seen on its way to you, and phantoms and the hiding
  // Foxy only on infrared.
  const figs = figures().filter(f => f.room === room && !(f.major && f.major.mode === 'you' && MAJOR[f.char].unseen) && showsOnCam(f));
  const clsOf = f => ir ? (f.phantom || f.major ? 'ir-hot' : 'ir-cold') : `c-${f.char}${f.blink ? ' glare' : ''}`;
  const drawFig = f => {
    const [bottom, col] = ROOMS[room].spots[f.spot];
    if (f.piece) return standAt(g, bottom, col, f.piece === 'head' && f.blink ? PIECES.headTell : PIECES[f.piece], clsOf(f));
    if (f.look === 'eyes') return standAt(g, bottom - 6, col, EMPTY_EYES, clsOf(f));
    standAt(g, bottom, col, SPRITES[f.char][f.look], clsOf(f) + (f.phantom ? ' phantom' : ''));
    if (f.cord) drawCord(g, bottom - 2, col - 6, ir ? 'ir-prop' : 'cord');
  };
  // People at the back first, then the crowd and the tables in front of them, then anyone at the front.
  figs.filter(f => ROOMS[room].spots[f.spot][0] <= 11).forEach(drawFig);
  if (crowdHere(room)) {
    for (const p of G.crowd[room] || []) {
      const [head, col] = ROOMS[room].crowd[p.i];
      stamp(g, head, col - 1, p.adult ? CAM_ADULT : CAM_KID, ir ? 'ir-warm' : `cust-${p.color}`);
    }
  }
  drawTables(g, room, ir);
  figs.filter(f => ROOMS[room].spots[f.spot][0] > 11).forEach(drawFig);
  // Signs on the picture: a cleared room, a reported Freddy, Chica weakening on infrared, how wound up
  // the hiding Foxy is (on infrared).
  if (ROOMS[room].guests && clearedNow(room)) write(g, 14, 19, ` [ AREA CLEARED ${Math.ceil(G.cleared[room] - G.t)} s ] `, 'sign');
  for (const m of G.majors) {
    if (m.room !== room) continue;
    if (MAJOR[m.char].style === 'charge' && !m.at && ir) {
      const bar = ` FOXY [${'#'.repeat(Math.min(10, Math.round(10 * m.charge))).padEnd(10)}] `;
      write(g, 13, 30 - Math.floor(bar.length / 2), bar, m.charge >= 2 / 3 ? 'sign blink' : 'ir-hot');
    }
    if (m.mode !== 'guests') continue;
    if (m.flagged) { const sign = ` [ REPORTED: CLEAR THE AREA (${keyName('pa')}) ] `; write(g, 1, 30 - Math.floor(sign.length / 2), sign, 'sign blink'); }
    if (MAJOR[m.char].weaken && ir) {
      const bar = m.weak ? ' [ WEAKENED: REPORT HER ] ' : ` WEAKENING [${'#'.repeat(Math.round(10 * m.weakT / WEAKEN_TIME)).padEnd(10)}] `;
      write(g, 1, 30 - Math.floor(bar.length / 2), bar, m.weak ? 'sign blink' : 'ir-hot');
    }
  }
  // Static: a phantom always shakes the signal a little (more once it's OBVIOUS); anything else OBVIOUS
  // adds one line of it.
  let lines = 0;
  for (const f of figures()) {
    if (f.room !== room || (f.irOnly && !ir)) continue;   // (the hiding Foxy gives nothing away without infrared)
    lines += f.phantom ? (f.blink ? 3 : 1) : f.blink ? 1 : 0;
  }
  for (let i = 0; i < lines; i++) {
    const r = 1 + Math.floor(Math.random() * (CAM_H - 2));
    for (let c = 1; c < CAM_W - 1; c++) if (Math.random() < 0.5) g[r][c] = { ch: pick(['~', '-', '=', ':', '.']), cls: 'static' };
  }
  // The border again, on top, so nothing is drawn over the frame.
  border(g);
  return g;
}
// The dining tables, each with two plates of pizza. While Chica has her Consume anomaly, the plates
// empty one by one, and once it's OBVIOUS she's munching loudly enough to read.
function drawTables(g, room, ir) {
  const tables = CAM_TABLES[room] || [];
  if (!tables.length) return;
  const eating = G.anoms.find(a => a.kind === 'consume' && a.room === room);
  let eaten = 0;
  if (eating) {
    const [s1, s2] = anomTimes(eating), plates = tables.length * PLATE_COLS.length;
    eaten = Math.min(plates, 1 + Math.floor(eating.t / ((s1 + s2) / plates)));
  }
  let n = 0;
  for (const [r, c] of tables) {
    stamp(g, r, c, CAM_TABLE, ir ? 'ir-prop' : 'prop');
    for (const dc of PLATE_COLS) {
      const empty = n < eaten;
      write(g, r, c + dc, empty ? '( )' : '(@)', ir ? 'ir-prop' : empty ? 'dim' : 'pizza');
      n++;
    }
  }
  if (eating && eating.stage === 1) {
    const [bottom, col] = ROOMS[room].spots[eating.spot];
    write(g, bottom - 10, col - 7, ' *munch munch* ', 'sign');
  }
}

// ---------- the report panel ----------
function renderReport() {
  $('reportPanel').hidden = !G.reporting;
  if (!G.reporting) return;
  $('reportWhere').textContent = ROOMS[G.cam].name.toUpperCase();
  const anomTab = G.reportTab === 'anomaly';
  $('tabAnomaly').setAttribute('aria-selected', anomTab ? 'true' : 'false');
  $('tabMajor').setAttribute('aria-selected', anomTab ? 'false' : 'true');
  $('repAnomaly').hidden = !anomTab;
  $('repMajor').hidden = anomTab;
  // Phantom needs the infrared setting: dashed until it's on. (Today's buttons are made by startDay in
  // screens.js, so a button can be missing on a day nobody can have that anomaly.)
  $('rep-phantom')?.classList.toggle('needs-ir', !G.infrared);
  // Dissect: how many of Bonnie's pieces you've found so far (once you've found one).
  const cut = G.anoms.find(a => a.kind === 'dissect');
  const found = cut ? cut.pieces.filter(p => p.found).length : 0;
  if ($('dissectFound')) $('dissectFound').textContent = found ? `Pieces found: ${found} of 3.` : KINDS.dissect.desc;
}
