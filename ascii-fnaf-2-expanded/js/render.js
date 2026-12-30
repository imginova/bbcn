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

// Draw everything on the game screen: HUD, then the office or the monitor, then the buttons.
function renderGame(now) {
  // ----- HUD: night, clock, battery, masks -----
  $('nightTag').textContent = G.night ? `NIGHT ${G.night}` : 'CUSTOM NIGHT';
  $('clock').textContent = clockLabel(G.t);
  const b = Math.ceil(G.battery);
  $('bat').textContent = b + '%';
  $('bat').classList.toggle('low', b <= 20);
  $('batbar').textContent = bar(Math.ceil(b / 10), 10);
  $('stolen').textContent = G.t < G.lightStolenUntil ? 'BB HAS YOUR FLASHLIGHT'
    : masksGone() ? 'JJ HAS YOUR MASKS' : '';

  // ----- the view: office or monitor -----
  $('office').hidden = G.cam;
  $('cams').hidden = !G.cam;
  if (G.cam) renderMonitor(now);
  else renderOffice();
  renderSubtitle();

  // The mask over the view: two eye holes, tinted for the Freddy or the Bonnie mask.
  $('maskView').hidden = !G.mask || G.cam;
  $('maskView').className = 'mask-view ' + (G.mask || '');
  $('maskName').textContent = G.mask === 'freddy' ? 'FREDDY MASK' : G.mask === 'bonnie' ? 'BONNIE MASK' : '';
  // The flashlight's circle of light, around the pointer.
  const beam = $('beam');
  beam.hidden = !beamHeld() || !aim.where;
  beam.style.setProperty('--x', aim.x + 'px');
  beam.style.setProperty('--y', aim.y + 'px');

  // The night card at the start ("NIGHT 3", who's new tonight).
  const intro = introShowing();
  $('intro').hidden = !intro;
  if (intro) setHtml($('intro'), introHtml());
  // A quick face when someone takes your things.
  const mini = now < G.scareUntil;
  $('miniScare').hidden = !mini;
  if (mini) {
    const big = SPRITES[G.scareWho].scare, g = blank(Math.max(...big.map(l => l.length)), big.length);
    sprite(g, 0, 0, big, 'c-' + G.scareWho);
    setHtml($('miniScareArt'), toHtml(g));
  }

  // ----- buttons -----
  const lightOk = !G.cam && !G.mask && G.battery > 0 && G.t >= G.lightStolenUntil;
  const btn = (id, on, state, disabled) => {
    $(id).classList.toggle('on', on);
    $(id).setAttribute('aria-pressed', String(on));
    $(id).disabled = disabled;
    $('st' + id.slice(3)).textContent = state;
  };
  for (const kind of ['freddy', 'bonnie']) {
    const id = kind === 'freddy' ? 'btnFm' : 'btnBm';
    const taken = G.maskTaken[kind];
    btn(id, G.mask === kind, taken ? 'TAKEN' : masksGone() ? 'JJ HAS IT' : G.mask === kind ? 'ON' : G.cam ? 'CAM UP' : 'OFF', taken || masksGone());
  }
  btn('btnCam', G.cam, G.mask ? 'MASK ON' : G.cam ? 'UP' : 'DOWN', false);
  $('camWarn').hidden = !boxLow();
  btn('btnHall', hallLit(), !lightOk ? 'NO LIGHT' : hallLit() ? 'ON' : 'HOLD', !lightOk);
  for (const side of ['L', 'R']) {
    btn('btnV' + side, ventLit(side), !lightOk ? 'NO LIGHT' : ventLit(side) ? 'ON' : 'HOLD', !lightOk);
    btn('btnC' + side, G.cover === side, G.cover === side ? 'COVERED' : 'OPEN', G.cam);
  }
}

// The card shown for the first few seconds of a night, with a tip for each new character.
function introHtml() {
  if (!G.night) return '<h2>CUSTOM NIGHT</h2><p class="eyebrow">12:00 AM</p>';
  const fresh = newOn(G.night), gone = goneOn(G.night);
  return `<h2>NIGHT ${G.night}</h2><p class="eyebrow">12:00 AM</p>` +
    (fresh.length ? '<p>New tonight:</p><ul class="tips">' + fresh.map(c =>
      `<li><b class="c-${c.id}">${c.name}</b> <span class="dim">· ${TIPS[c.id]}</span></li>`).join('') + '</ul>' : '') +
    (gone.length ? `<p class="dim">Taking the night off: ${gone.map(c => c.name).join(', ')}</p>` : '');
}

// RWQFSFASXC's name to type, on the strip above the view, with the letters typed so far lit up.
function renderSubtitle() {
  const R = G.rwq;
  let html = '';
  if (R.active) {
    const done = RWQ_NAME.slice(0, R.typed), left = RWQ_NAME.slice(R.typed);
    html = `<span class="line rwq">TYPE: <b class="typed">${done}</b><span class="todo">${left}</span></span>`;
  }
  setHtml($('subtitle'), html);
}

// ---------- the office ----------
function renderOffice() {
  const lit = hallLit();
  const g = officeGrid(lit);
  drawHallway(g, lit);
  drawOfficeVisitors(g);
  setHtml($('officeArt'), toHtml(g));
  for (const side of ['L', 'R']) {
    const who = ['tch', 'mng', 'en2'].find(id => G[id].level > 0 && G[id].vent === side && G[id].step === VENT_STEPS - 1);
    setHtml($('vent' + side), toHtml(ventPicture(side, ventLit(side), G.cover === side, who)));
  }
}

// Whoever is in the hallway. In the dark you only see their eyes; in the light, all of them.
function drawHallway(g, lit) {
  const [r1, c1] = HALL_BOX;
  const who = [];
  // Withered Foxy, getting bigger the closer he is.
  const X = G.wfx;
  if (X.stage > 0) {
    const look = SPRITES.wfx['hall' + Math.min(X.stage, FOXY_STAGES)];
    const spots = { 1: [r1 + 4, c1 + 8], 2: [r1 + 3, c1 + 7], 3: [r1 + 2, c1 + 5] };
    who.push([look, spots[Math.min(X.stage, FOXY_STAGES)], 'c-wfx']);
  }
  // Withered Freddy and Withered Chica, once they're in the hallway.
  if (G.wfr.level > 0 && G.wfr.room === 'hall') who.push([SPRITES.wfr.hall, [r1 + 1, c1 + 1], 'c-wfr']);
  if (G.wch.level > 0 && G.wch.room === 'hall') who.push([SPRITES.wch.hall, [r1 + 1, c1 + 11], 'c-wch']);
  // Toy Freddy or Toy Bonnie, in the middle.
  if (G.hallToy) who.push([SPRITES[G.hallToy].hall, [r1 + 1, c1 + 5], 'c-' + G.hallToy]);
  for (const [look, [r, c], cls] of who) {
    if (lit) { sprite(g, r, c, look, cls); continue; }
    // In the dark: just two glowing eyes where their eyes are.
    look.forEach((line, i) => Array.from(line).forEach((ch, k) => {
      if ('oO@*'.includes(ch) && g[r + i] && g[r + i][c + k]) g[r + i][c + k] = { ch: 'o', cls: 'hall-eyes' };
    }));
  }
}

// Everyone who can be in the office itself.
function drawOfficeVisitors(g) {
  if (G.gtf.present) sprite(g, ...GOLDEN_SPOT, SPRITES.gtf.office, 'c-gtf');
  if (G.wgf.present) sprite(g, ...GOLDEN_SPOT, SPRITES.wgf.office, 'c-wgf');
  if (G.wbn.present) sprite(g, ...OFFICE_SPOT, SPRITES.wbn.office, 'c-wbn');
  if (G.mng.inside) sprite(g, ...MANGLE_SPOT, SPRITES.mng.office, 'c-mng');
  if (G.sfr.present) sprite(g, ...SHADOW_SPOTS[G.sfr.spot], SPRITES.sfr.office, 'c-sfr' + (G.sfr.shineT > 0 ? ' shone' : ''));
  // RWQFSFASXC (Shadow Bonnie), standing by the wall while his name is up.
  if (G.rwq.active) sprite(g, ...RWQ_SPOT, SPRITES.rwq.office, 'c-rwq');
  // Under the desk: Balloon Boy (you can see him), and JJ (only her eyes, until the light finds her).
  if (G.bb.active) sprite(g, DESK_SPOT[0], DESK_SPOT[1] - 4, SPRITES.bb.desk, 'c-bb');
  if (G.jj.active) {
    if (deskLit() || G.jj.shineT > 0) sprite(g, DESK_SPOT[0], DESK_SPOT[1] + 6, SPRITES.jj.desk, 'c-jj shone');
    else write(g, DESK_SPOT[0] + 1, DESK_SPOT[1] + 8, 'o o', 'hall-eyes');
  }
}

// ---------- the monitor ----------
function renderMonitor(now) {
  const room = G.camRoom;
  $('feedName').textContent = `CAM ${ROOMS[room].cam} · ${ROOMS[room].name}`;
  let g;
  if (now < G.staticUntil) {
    // Static: random characters.
    const chars = ' .:;*#%';
    g = Array.from({ length: CAM_H }, () =>
      Array.from({ length: CAM_W }, () => ({ ch: chars[Math.floor(Math.random() * chars.length)], cls: 'dim' })));
  } else if (isVentCam(room)) {
    const side = room === 'ventL' ? 'L' : 'R';
    const who = ['tch', 'mng', 'en2'].filter(id => G[id].level > 0 && G[id].vent === side).map(id => [id, G[id].step]);
    g = ventGrid(side, G.cover === side, who);
  } else {
    g = roomGrid(room);
    drawRoomVisitors(g, room);
  }
  // Mini Music Man, peeking in at the corner while he follows you.
  if (G.mmm.following && now >= G.staticUntil) sprite(g, ...MMM_SPOT, SPRITES.mmm.cam, 'c-mmm blink');
  setHtml($('feed'), toHtml(g));

  // The wind bar and button on CAM 11; the audio lure button on every camera with a room.
  const onBox = room === 'prize' && G.pup.level > 0;
  $('wind').hidden = !onBox;
  if (onBox) {
    const w = Math.round(G.pup.wind);
    $('windBar').textContent = bar(Math.round(w / 5), 20) + ' ' + String(w).padStart(3) + '%';
    $('windBar').classList.toggle('low', w < BOX_LOW);
  }
  $('btnLure').hidden = isVentCam(room);
  $('btnLure').disabled = G.t < G.lureReady;
  $('stLure').textContent = G.t < G.lureReady ? 'RECHARGING' : 'PLAY';
  // The map: highlight the camera you're on, and show ♪! on CAM 11 when the music box is low.
  for (const b of document.querySelectorAll('#map button')) {
    b.setAttribute('aria-current', String(b.dataset.room === room));
    const warn = b.querySelector('.mw');
    if (warn) warn.textContent = b.dataset.room === 'prize' && boxLow() ? ' ♪!' : '';
  }
}

// Everyone who can be seen in `room`, drawn into its picture.
function drawRoomVisitors(g, room) {
  const spots = CAM_SPOTS[room] || {};
  // The toys on the stage while they're home.
  if (room === 'stage') {
    if (G.tbn.level === 0 || G.hallToy !== 'tbn') sprite(g, ...spots.tbn, SPRITES.tbn.cam, 'c-tbn');
    if (G.tfr.level === 0 || G.hallToy !== 'tfr') sprite(g, ...spots.tfr, SPRITES.tfr.cam, 'c-tfr');
    if (!G.tch.vent) sprite(g, ...spots.tch, SPRITES.tch.cam, 'c-tch');
  }
  // Withered Bonnie and Withered Foxy wait in Parts & Service while they're not out.
  if (room === 'parts') {
    if (!G.wbn.present) sprite(g, ...spots.wbn, SPRITES.wbn.cam, 'c-wbn');
    if (G.wfx.stage === 0) sprite(g, ...spots.wfx, SPRITES.wfx.cam, 'c-wfx');
  }
  // Withered Freddy and Withered Chica, wherever they are.
  for (const id of ['wfr', 'wch']) {
    if (G[id].room === room && WALK_SPOTS[room]) sprite(g, ...WALK_SPOTS[room][id], SPRITES[id].cam, 'c-' + id);
  }
  if (room === 'kids' && !G.mng.vent && !G.mng.inside) sprite(g, ...spots.mng, SPRITES.mng.cam, 'c-mng');
  if (room === 'game') {
    if (!G.bb.active) sprite(g, ...spots.bb, SPRITES.bb.cam, 'c-bb');
    if (G.jj.level > 0 && !G.jj.active) sprite(g, ...spots.jj, SPRITES.jj.cam, 'c-jj');
  }
  // The music box on CAM 11.
  if (room === 'prize' && G.pup.level > 0) {
    const [r, c] = BOX_SPOT;
    if (G.pup.out) sprite(g, r - 1, c, [' .-. ', '(O O)'], 'c-pup');
    write(g, r + 1, c - 2, G.pup.wind < BOX_LOW ? '[_LOW!_]' : '[______]', G.pup.wind < BOX_LOW ? 'c-pup blink' : 'room');
  }
  // Shadow BB's out-of-place thing. Its cells carry `sbb-hit`, so a click on any of them finds it.
  if (G.sbb.active && SBB_THINGS[G.sbb.thing].room === room) {
    const T = SBB_THINGS[G.sbb.thing];
    sprite(g, T.r, T.c, T.lines, 'oddity sbb-hit');
  }
  // The audio lure playing here.
  if (G.lure && G.lure.room === room) write(g, 13, 22, '~ AUDIO PLAYING ~', 'sign');
}
