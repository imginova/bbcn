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
  // ----- HUD: night, clock, power, usage, heat -----
  $('nightTag').textContent = G.night ? `NIGHT ${G.night}` : 'CUSTOM NIGHT';
  $('clock').textContent = clockLabel(G.t);
  const p = Math.max(0, Math.ceil(G.power));
  $('pw').textContent = G.powerOut ? 'OUT' : p + '%';
  $('pw').classList.toggle('low', p <= 20);   // classList.toggle(name, yes/no) adds or removes a CSS class
  $('pwbar').textContent = bar(Math.ceil(p / 10), 10);
  const units = powerUnits();
  $('usage').textContent = '▮'.repeat(units) + '▯'.repeat(4 - units);
  $('usage').classList.toggle('low', units >= 3);
  const h = Math.round(G.heat);
  $('heat').textContent = h + '°';
  $('heat').classList.toggle('low', h >= HEAT_HOT);
  $('heat').classList.toggle('warm', h >= HEAT_WARM && h < HEAT_HOT);

  // ----- the view: office or monitor -----
  $('office').hidden = G.cam;
  $('cams').hidden = !G.cam;
  if (G.cam) renderMonitor(now);
  else renderOffice();
  renderSubtitle();

  // The night card at the start ("NIGHT 3", who's new tonight).
  const intro = introShowing();
  $('intro').hidden = !intro;
  if (intro) setHtml($('intro'), introHtml());
  // Hallucination Bonnie: his face and IT'S ME flashing over everything, on and off.
  $('halluc').hidden = !(G.hbn.active && Math.floor(now / 160) % 3 !== 0);
  if (!$('halluc').hidden) {
    const g = blank(30, 12);
    sprite(g, 0, 6, SPRITES.hbn.flash, 'c-hbn');
    write(g, 10, Math.floor(now / 400) % 2 ? 3 : 15, "IT'S ME", 'c-hbn acc-white');
    setHtml($('hallucArt'), toHtml(g));
  }
  // A jumpscare that doesn't end the night (Hallucination Bonnie, Purple Freddy). It's over in a second.
  const mini = now < G.scareUntil;
  $('miniScare').hidden = !mini;
  if (mini) {
    const big = SPRITES[G.scareWho].scare, g = blank(Math.max(...big.map(l => l.length)), big.length);
    sprite(g, 0, 0, big, 'c-' + G.scareWho);
    setHtml($('miniScareArt'), toHtml(g));
  }

  // ----- buttons -----
  const off = !powered();
  const btn = (id, on, state) => {
    $(id).classList.toggle('on', on);
    $(id).setAttribute('aria-pressed', String(on));
    $(id).disabled = off;
    $('st' + id.slice(3)).textContent = off ? 'NO POWER' : state;
  };
  btn('btnL', G.doors.L, G.doors.L ? 'CLOSED' : 'OPEN');
  btn('btnR', G.doors.R, G.doors.R ? 'CLOSED' : 'OPEN');
  btn('btnCam', G.cam, G.cam ? 'UP' : 'DOWN');
  btn('btnFan', G.fan, G.fan ? 'ON' : 'OFF');
}

// The card shown for the first few seconds of a night.
function introHtml() {
  if (!G.night) return '<h2>CUSTOM NIGHT</h2><p class="eyebrow">12:00 AM</p>';
  const names = list => list.map(c => `<b class="c-${c.id}">${c.name}</b>`).join(', ');
  const fresh = newOn(G.night), gone = goneOn(G.night);
  return `<h2>NIGHT ${G.night}</h2><p class="eyebrow">12:00 AM</p>` +
    (fresh.length ? `<p>New tonight: ${names(fresh)}</p>` : '') +
    (gone.length ? `<p class="dim">Taking the night off: ${names(gone)}</p>` : '');
}

// Phone Guy's banner and captions, on their own strip above the view (like ASCII UCN's banner), so you
// see them in the office and on the monitor alike. The strip keeps its height when empty (style.css).
function renderSubtitle() {
  const P = G.phg;
  let html = '';
  if (P.state === 'ring') html = '<span class="line ring blink">☎ RING RING · raise the monitor and MUTE</span>';
  else if (P.state === 'call') {
    html = `<span class="line"><span class="c-phg">PHONE GUY:</span> "${escText(P.caption)}"</span>` +
      ' <span class="dim">· MUTE to hang up</span>';
  }
  setHtml($('subtitle'), html);
}

// ---------- the office ----------
function renderOffice() {
  $('office').classList.toggle('dark', G.powerOut);
  for (const side of ['L', 'R']) setHtml($('door' + side), toHtml(doorGrid(side)));
  const g = officeGrid(G.fan && !G.powerOut, G.phg.state === 'ring');
  if (!G.powerOut) {
    if (G.gol.present) sprite(g, ...GOLDEN_SPOT, SPRITES.gol.office, 'c-gol');
    if (cupIn('office')) drawCupcake(g);
  }
  setHtml($('officeArt'), toHtml(g));
}

// Cupcake at his hiding place, in the picture `g`. His cells carry `cup-hit`, so clicking any of them
// catches him (input.js).
function drawCupcake(g) {
  const s = CUP_SPOTS[G.cup.spot];
  sprite(g, s.r, s.c, SPRITES.cup.small, 'c-cup cup-hit');
}

// One door of the office as a grid: 14 wide (12 inside the frame) and 20 tall.
// Shut: a steel shutter. Open: a dark doorway with a checkered floor, plus whoever is standing there.
function doorGrid(side) {
  const W = 12, H = 18;
  const shut = G.doors[side];
  const lines = ['+' + '-'.repeat(W) + '+'];
  for (let r = 0; r < H; r++) {
    let inner;
    if (shut) inner = r % 3 === 2 ? '-'.repeat(W) : '='.repeat(W);   // % is "remainder": every 3rd row
    else if (r >= H - 2) inner = r % 2 ? ' # # # # # #' : '# # # # # # ';
    else inner = ' '.repeat(W);
    lines.push('|' + inner + '|');
  }
  lines.push('+' + '='.repeat(W) + '+');
  const g = grid(lines, W + 2, 'room');
  for (let r = 1; r <= H; r++) for (let c = 1; c <= W; c++) g[r][c].cls = shut ? 'door' : 'floor';
  if (shut || G.powerOut) return g;
  // Whoever is in this doorway (no lights in this game: you see them as soon as they're there).
  if (side === 'L' && G.bon.level > 0 && G.bon.room === 'door') sprite(g, 6, 1, SPRITES.bon.door, 'c-bon');
  if (side === 'R' && G.chi.level > 0 && G.chi.room === 'door') sprite(g, 7, 1, SPRITES.chi.door, 'c-chi');
  if (side === 'R' && G.fre.step === 4) sprite(g, 5, 1, SPRITES.fre.door, 'c-fre');
  if (G.end.present && G.end.side === side) sprite(g, 5, 1, SPRITES.end.door, 'c-end');
  return g;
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
  } else {
    g = roomGrid(room);
    drawRoomVisitors(g, room, now);
  }
  setHtml($('feed'), toHtml(g));
  $('feed').classList.toggle('zap', now < G.zapUntil);

  // The shock button only on the kitchen camera; the MUTE button while the phone rings or he talks.
  $('btnShockCam').hidden = room !== 'kitchen';
  $('btnShockCam').disabled = !powered();
  $('btnHang').hidden = G.phg.state === 'wait';

  // The map: highlight the camera you're on.
  for (const b of document.querySelectorAll('#map button')) b.setAttribute('aria-current', String(b.dataset.room === room));
}

// Everyone who can be seen in `room`, drawn into its picture.
function drawRoomVisitors(g, room, now) {
  if (room === 'kitchen') {
    // The kitchen camera is broken (sound only), but Sparky's banging shows up as words now and then.
    if (G.spk.active && Math.floor(now / 300) % 3 === 0) write(g, 10, 20 + Math.floor(now / 900) % 3 * 6, '*BANG*', 'c-spk');
    return;
  }
  // Pirate Cove: the curtains, with Foxy (peeking or half out) or Dark Foxy in the gap.
  if (room === 'cove') drawCove(g);
  // Foxy or Dark Foxy running down the West Hall.
  for (const [X, id] of [[G.fox, 'fox'], [G.dfx, 'dfx']]) {
    if (room === 'whall' && X.phase === 'run') sprite(g, 8, 6 + Math.floor((FOXY_RUN - X.runT) / FOXY_RUN * 36), SPRITES[id].run, 'c-' + id);
  }
  // Bonnie, Chica, Freddy, Purple Freddy and Sugar, if they're in this room. Switched off (level 0),
  // Bonnie, Chica and Freddy stand on the stage all night.
  if (G.bon.room === room) sprite(g, ...spotFor(room, 'bon'), SPRITES.bon.cam, 'c-bon');
  if (G.chi.room === room) sprite(g, ...spotFor(room, 'chi'), SPRITES.chi.cam, 'c-chi');
  if (G.fre.step < 4 && FREDDY.route[G.fre.step] === room) sprite(g, ...spotFor(room, 'fre'), SPRITES.fre.cam, 'c-fre');
  if (G.pfr.level > 0 && G.pfr.room === room) sprite(g, ...spotFor(room, 'pfr'), SPRITES.pfr.cam, 'c-pfr' + (G.pfr.stare > 0 ? ' glare' : ''));
  if (G.sug.level > 0 && G.sug.room === room) sprite(g, ...spotFor(room, 'sug'), SPRITES.sug.cam, 'c-sug');
  if (cupIn(room)) drawCupcake(g);
}

// Pirate Cove's curtains and whoever is between them.
function drawCove(g) {
  const X = G.fox, D = G.dfx;
  const [r1, c1, r2, c2] = COVE_GAP;
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) g[r][c] = { ch: ' ', cls: '' };
  if (D.level > 0 && D.present) {
    // Dark Foxy, half out. He glares (and shakes a little) as his anger builds.
    sprite(g, ...COVE_SPOTS[2], SPRITES.dfx.half, 'c-dfx' + (D.anger > 0 ? ' glare' : ''));
    return;
  }
  if (X.level === 0) return;
  if (X.phase === 'run') write(g, 7, 22, ' (empty) ', 'dim');
  else if (X.stage === 1) sprite(g, ...COVE_SPOTS[1], SPRITES.fox.peek, 'c-fox');
  else if (X.stage === 2) sprite(g, ...COVE_SPOTS[2], SPRITES.fox.half, 'c-fox');
}
