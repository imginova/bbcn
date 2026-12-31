/* =====================================================================
   render.js: DRAWS the night onto the screen.

   These functions only read the game state (G) and update the page;
   they never change the rules. main.js calls renderGame() about 15
   times a second, and right away whenever `dirty` is true.
   ===================================================================== */

// Put new HTML into a page element, but only if it's different from what's already there.
// Turning HTML into page elements is the slowest part of drawing, and most redraws change nothing,
// so this skips them. `el.lastHtml` remembers what we put in last time.
function setHtml(el, html) {
  if (el.lastHtml === html) return;
  el.lastHtml = html;
  el.innerHTML = html;
}

// A bar like [|||||.....] that is `filled` out of `total` long.
const bar = (filled, total) => '[' + '|'.repeat(filled) + '.'.repeat(total - filled) + ']';
// How wide a drawing is: its longest line.
const widthOf = look => Math.max(...look.map(l => l.length));

// Draw everything on the game screen: HUD, then the office or the monitor, then the buttons.
function renderGame(now) {
  // ----- HUD: night, clock, power, heat, noise -----
  $('nightTag').textContent = G.night ? `NIGHT ${G.night}` : 'CUSTOM NIGHT';
  $('clock').textContent = clockLabel(G.t);
  const p = Math.max(0, Math.ceil(G.power));
  $('pow').textContent = p + '%';
  $('pow').classList.toggle('low', p <= 20);
  $('powbar').textContent = bar(Math.min(5, powerUnits()), 5);
  const heat = Math.round(G.heat);
  $('temp').textContent = heat + '°';
  $('temp').classList.toggle('warm', heat >= 85 && heat < HEAT_HOT);
  $('temp').classList.toggle('low', heat >= HEAT_HOT);
  const noise = Math.min(NOISE_FULL, noiseUnits());
  $('noise').textContent = bar(noise, NOISE_FULL);
  $('noise').classList.toggle('low', noise >= CTC_LOUD && active('ctc') && !!sideOf(G.ctc.room));
  $('flips').textContent = active('ghp') ? `CAM FLIPS LEFT: ${G.ghp.left}` : '';
  $('flips').classList.toggle('low', active('ghp') && G.ghp.left <= 5);

  // ----- the view: office or monitor -----
  $('office').hidden = G.cam;
  $('cams').hidden = !G.cam;
  $('viewName').textContent = G.powerOut ? 'THE POWER IS OUT' : G.cam ? '' : lookingAt();
  if (G.cam) renderMonitor(now);
  else renderOffice();

  // The night card at the start ("NIGHT 3", who's new tonight).
  const intro = introShowing();
  $('intro').hidden = !intro;
  if (intro) setHtml($('intro'), introHtml());

  // ----- buttons -----
  const btn = (id, on, state, disabled) => {
    $(id).classList.toggle('on', on);
    $(id).setAttribute('aria-pressed', String(on));
    $(id).disabled = disabled;
    $('st' + id.slice(3)).textContent = state;
  };
  const out = G.powerOut;
  btn('btnDoorL', G.doors.L, G.doors.L ? 'SHUT' : 'OPEN', out);
  btn('btnDoorR', G.doors.R, G.doors.R ? 'SHUT' : 'OPEN', out);
  btn('btnLight', lightOn(), out ? 'NO POWER' : lightOn() ? 'ON' : 'HOLD', out);
  btn('btnFan', G.fan, G.fan ? 'ON' : 'OFF', out);
  btn('btnCam', G.cam, out ? 'NO POWER' : G.cam ? 'UP' : camsLocked() ? 'LOCKED' : active('ghp') ? `${G.ghp.left} LEFT` : 'DOWN', out || (camsLocked() && !G.cam));
  const looking = G.view === 'office' && !G.cam;
  btn('btnLookL', panButton < 0, 'HOLD', !looking || G.pan <= 0);
  btn('btnLookR', panButton > 0, 'HOLD', !looking || G.pan >= PAN_MAX);
  btn('btnTurn', G.view === 'back', G.view === 'back' ? 'TO THE OFFICE' : 'TO THE BACK', false);
  $('jibWarn').hidden = !boxLow();
}

// What you're looking at, over the office picture: the back, or the part of the wide office in the middle
// of the view.
function lookingAt() {
  if (G.view === 'back') return 'BEHIND YOU';
  const middle = G.pan + VIEW_W / 2;
  if (middle < SECTION.front + 8) return 'LEFT WALL · WINDOW AND DOOR';
  if (middle > SECTION.right - 8) return 'RIGHT WALL · DOOR AND WINDOW';
  return 'FRONT · THE DESK';
}

// The card shown for the first few seconds of a night, with a tip for each new character.
function introHtml() {
  if (!G.night) return '<h2>CUSTOM NIGHT</h2><p class="eyebrow">12:00 AM</p>';
  const fresh = newOn(G.night), gone = goneOn(G.night);
  return `<h2>NIGHT ${G.night}</h2><p class="eyebrow">12:00 AM</p>` +
    (fresh.length ? '<p>New tonight:</p><ul class="tips">' + fresh.map(c =>
      `<li><b class="c-${c.id}">${c.name}</b> <span class="dim">· ${TIPS[c.id]}</span></li>`).join('') + '</ul>' : '') +
    (gone.length ? `<p class="dim">Taking the night off: ${gone.map(c => c.name).join(', ')}</p>` : '') +
    (G.night === 1 ? '<p class="dim">Check CAM 1: Devil Freddy holds the schedule of who\'s coming in tonight.</p>' : '');
}

// ---------- the office ----------
// Facing the office, the three parts of the wide room are drawn (each with whoever is there), pasted side
// by side, and cut down to the part you're looking at (G.pan). Facing the back, just the back wall.
function renderOffice() {
  let g;
  if (G.view === 'back') {
    g = backView();
    drawPlush(g, 'back');
    drawHelpy(g, 'back');
  } else {
    const left = sideView('L', litSpot('winL'), litSpot('doorL'));
    const front = frontView();
    const right = sideView('R', litSpot('winR'), litSpot('doorR'));
    for (const [part, name] of [[left, 'left'], [front, 'front'], [right, 'right']]) { drawPlush(part, name); drawHelpy(part, name); }
    g = cropGrid(panoGrid(left, front, right), Math.round(G.pan));
  }
  drawHints(g);
  drawBit(g, VIEW_W, 6);
  setHtml($('officeArt'), toHtml(g));
  $('officeArt').classList.toggle('dark', G.powerOut);   // a power-out darkens it
  // The flashlight's circle of light, around the pointer.
  const beam = $('beam');
  beam.hidden = !lightOn() || aim.where !== 'office';
  beam.style.setProperty('--x', aim.x + 'px');
  beam.style.setProperty('--y', aim.y + 'px');
  // The Wind button and bar, under the view while you face the Jack in the Box.
  const onBox = G.view === 'back' && G.jib.level > 0;
  $('wind').hidden = !onBox;
  if (onBox) {
    const w = Math.round(G.jib.wind);
    $('windBar').textContent = bar(Math.round(w / 5), 20) + ' ' + String(w).padStart(3) + '%';
    $('windBar').classList.toggle('low', w < BOX_LOW);
  }
}

// Facing the desk: the monitor shows a hint, NO POWER, or Glitchtrap Handpuppet once the cameras are locked.
function frontView() {
  if (G.powerOut) return frontGrid(false, ['', 'NO POWER', ''], 'dim');
  if (camsLocked()) {
    const g = frontGrid(G.fan, [], '');
    sprite(g, SCREEN_SPOT[0], SCREEN_SPOT[1] + 1, SPRITES.ghp.screen, 'c-ghp');
    write(g, SCREEN_SPOT[0] + 1, SCREEN_SPOT[1] + 8, 'LOCKED', 'alert');
    return g;
  }
  return frontGrid(G.fan, ['', 'SPACE: CAMS', ''], 'screen');
}

// Facing the back: the Jack in the Box, wound up in his box or popped out of it.
function backView() {
  const g = backGrid();
  const J = G.jib;
  if (J.level === 0) return g;
  const [r, c] = JIB_SPOT;
  sprite(g, r, c, SPRITES.jib.box, 'c-jib' + (boxLow() ? ' blink' : ''));
  if (J.out) sprite(g, r - 6, c + 3, SPRITES.jib.popped, 'c-jib');
  return g;
}

// The hints along the bottom of the view: which way you can still look, and Shift to turn around.
function drawHints(g) {
  const mid = G.view === 'back' ? 'SHIFT: TURN BACK AROUND' : 'SHIFT: TURN AROUND';
  write(g, 19, Math.floor((VIEW_W - mid.length) / 2), mid, 'dim');
  if (G.view === 'back') return;
  if (G.pan > 0) write(g, 19, 1, '<< LOOK LEFT', 'dim');
  if (G.pan < PAN_MAX) write(g, 19, VIEW_W - 14, 'LOOK RIGHT >>', 'dim');
}

// One side wall: whoever is in that doorway (only if the door is open) and at that window. In the dark
// you only see their eyes; the flashlight pointed at the doorway or the window shows all of them. Jack-O
// Bonnie glows by himself.
function sideView(side, winLit, doorLit) {
  const g = sideGrid(side, winLit, doorLit, G.doors[side]);
  const lit = doorLit;
  const [dr1, dc1, dr2, dc2] = SIDE[side].door;
  const [wr1, wc1] = SIDE[side].win;
  const spot = DOOR_SPOT[side];
  if (!G.doors[side]) {
    const here = [];
    if (active('job') && G.job.room === spot) here.push(['job', SPRITES.job.door, true]);
    if (active('drb') && G.drb.room === spot) here.push(['drb', SPRITES.drb.door, false]);
    if (side === 'R' && active('grf') && G.grf.step === GRF_ROUTE.length - 1) here.push(['grf', SPRITES.grf.door, false]);
    for (const [id, look, glows] of here) {
      const c = dc1 + Math.floor((dc2 - dc1 + 1 - widthOf(look)) / 2);
      if (lit || glows) sprite(g, dr1, c, look, `c-${id}${glows ? ' glow' : ''}`);
      else eyesOnly(g, dr1, c, look);
    }
    // The Scrap Plushbabies piled in the doorway, three to a row from the bottom up.
    for (let i = 0; i < G.spb.pile[side]; i++) {
      const r = dr2 - Math.floor(i / 3), c = dc1 + 1 + (i % 3) * 6;
      if (lit) sprite(g, r, c, SPRITES.spb.unit, 'c-spb'); else eyesOnly(g, r, c, SPRITES.spb.unit);
    }
  }
  // The window: Purple Grimm Foxy, Golden Ignited Freddy, Drawkill Freddy charging, Catrina listening.
  const atWin = [];
  if (active('pgf') && G.pgf.side === side) atWin.push('pgf');
  if (active('gif') && G.gif.side === side) atWin.push('gif');
  if (active('dkf') && G.dkf.side === side) atWin.push('dkf');
  if (active('ctc') && G.ctc.room === spot) atWin.push('ctc');
  for (const id of atWin) {
    const look = SPRITES[id].win, c = wc1 + WIN_SLOT[id];
    if (winLit) sprite(g, wr1, c, look, `c-${id}${id === 'dkf' ? ' blink' : ''}`);
    else eyesOnly(g, wr1, c, look);
  }
  return g;
}

// A Plush Baby, if one is in this part of the office (`part`: 'left', 'front', 'right' or 'back'). Out at
// a door or window it's dark, so you only see its eyes until the light finds it; on the desk, under it or
// behind you, the office lamp shows it.
function drawPlush(g, part) {
  const P = G.plb;
  if (P.spot < 0 || PLB_SPOTS[P.spot].view !== part) return;
  const id = PLB_SPOTS[P.spot].id, [r, c] = PLB_PLACE[id];
  const outside = part === 'left' || part === 'right';
  if (outside && !litSpot(id)) eyesOnly(g, r, c, SPRITES.plb.spot);
  else sprite(g, r, c, SPRITES.plb.spot, 'c-plb' + (P.shineT > 0 ? ' shone' : ''));
}

// Vampire Helpy, if he's on a poster in this part of the office. The whole poster gets `vhp-hit`, so a
// click anywhere on it counts (input.js).
function drawHelpy(g, part) {
  const V = G.vhp;
  if (V.poster < 0 || POSTERS[V.poster].view !== part) return;
  const id = POSTERS[V.poster].id;
  const [r, c] = id in FRONT_POSTER ? FRONT_POSTER[id] : id === 'back' ? BACK_POSTER : SIDE[id === 'left' ? 'L' : 'R'].poster;
  for (let i = 1; i <= 4; i++) write(g, r + i, c + 1, ' '.repeat(10), 'poster');
  sprite(g, r + 1, c + 1, SPRITES.vhp.poster, 'c-vhp');
  for (let rr = r; rr <= r + 5; rr++) for (let cc = c; cc <= c + 11; cc++) if (g[rr] && g[rr][cc]) g[rr][cc].cls += ' vhp-hit';
}

// 8-bit Grimm Foxy charging at the screen: he runs in from the left, getting closer the less time is left.
function drawBit(g, w, row) {
  const B = G.bit;
  if (!B.active) return;
  const progress = Math.min(1, (G.t - B.start) / (B.until - B.start));
  sprite(g, row, Math.round(progress * (w / 2 - 6)), SPRITES.bit.run, 'c-bit');
}

// ---------- the monitor ----------
function renderMonitor(now) {
  const room = G.camRoom;
  $('beam').hidden = true;   // on the monitor the light lights the whole camera, so no circle
  $('feedName').textContent = `CAM ${ROOMS[room].cam} · ${ROOMS[room].name}`;
  let g;
  if (now < G.staticUntil) {
    // Static: random characters.
    const chars = ' .:;*#%';
    g = Array.from({ length: CAM_H }, () =>
      Array.from({ length: CAM_W }, () => ({ ch: chars[Math.floor(Math.random() * chars.length)], cls: 'dim' })));
  } else {
    g = mazeGrid(room);
    drawCamVisitors(g, room);
  }
  // Hard Mode Glitchtrap's face flashing over the camera he just switched you to.
  if (now < G.glitchUntil) sprite(g, 5, 26, SPRITES.hgt.glitch, 'c-hgt');
  drawBit(g, CAM_W, 5);
  setHtml($('feed'), toHtml(g));
  $('feed').classList.toggle('flash', litCam(room));
  // Devil Freddy's schedule, under the entrance camera.
  const onGate = room === 'gate';
  $('schedule').hidden = !onGate;
  if (onGate) setHtml($('schedule'), scheduleHtml());
  // The map: highlight the camera you're on.
  for (const b of document.querySelectorAll('#map button')) b.setAttribute('aria-current', String(b.dataset.room === room));
}

// Devil Freddy's schedule: everyone coming in through the entrance tonight, when, and whether they're in.
function scheduleHtml() {
  if (!G.schedule.length) return '<b>DEVIL FREDDY\'S SCHEDULE</b><br><span class="dim">Nobody is coming in tonight.</span>';
  return '<b>DEVIL FREDDY\'S SCHEDULE</b><ul>' + G.schedule.map(e => {
    const c = SETUP.find(s => s.id === e.id);
    return `<li><b class="c-${c.id}">${c.name}</b> <span class="dim">${clockLabel(e.at)}</span>${e.entered ? ' <span class="in">IN THE MAZE</span>' : ''}</li>`;
  }).join('') + '</ul>';
}

// Everyone who can be seen on camera `room`, drawn into its picture.
function drawCamVisitors(g, room) {
  const lit = litCam(room);
  if (room === 'gate') sprite(g, ...DEVIL_SPOT, SPRITES.dvf.cam, 'c-dvf');
  // The Masked Plush Babies, each in someone's mask; the restless one glows red and shakes.
  const M = G.mpb;
  if (M.level > 0 && MASK_SPOTS[room]) {
    MASK_SPOTS[room].forEach(([r, c], i) => {
      const glowing = M.room === room && M.which === i;
      const look = eyes([MASK_TOPS[(i + CAM_ORDER.indexOf(room)) % 4], glowing ? '(@.@)' : '(o.o)', ' (_) '], 'r', '@');
      sprite(g, r, c, look, 'c-mpb' + (glowing ? ' blink' : '') + (glowing && M.shineT > 0 ? ' shone' : ''));
    });
  }
  // Pumpkin Bonnie's pumpkin: calm, awake, about to burst, or him out of it.
  const P = G.pkb;
  if (P.level > 0 && P.room === room) {
    const look = P.out ? SPRITES.pkb.out : P.grow >= PKB_WARN ? SPRITES.pkb.angry : P.grow >= 35 ? SPRITES.pkb.awake : SPRITES.pkb.calm;
    sprite(g, ...PUMPKIN_SPOT, look, 'c-pkb' + (lit ? ' shone' : ''));
  }
  // The walkers.
  const spots = room === 'gate' ? GATE_SPOT : WALK_SPOT;
  if (active('grf') && G.grf.step < GRF_ROUTE.length - 1 && GRF_ROUTE[G.grf.step] === room) sprite(g, ...spots.grf, SPRITES.grf.cam, 'c-grf');
  for (const id of ['ctc', 'job', 'drb']) if (active(id) && G[id].room === room) sprite(g, ...spots[id], SPRITES[id].cam, 'c-' + id);
}
