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

// Draw everything on the game screen: HUD, then either the office or the monitor, then the buttons.
function renderGame(now) {
  // ----- HUD: which night, clock, power, usage -----
  $('nightTag').textContent = mode === 'run' ? `NIGHT ${nightNo}` : mode === 'story' ? `NIGHT ${nightNo} · REPLAY` : 'CUSTOM NIGHT';
  $('clock').textContent = G.night6 ? '??:?? AM' : clockLabel(G.t);   // Night 6 has no clock to watch (threats3.js)
  const p = Math.max(0, Math.ceil(G.power));
  const pw = $('pw');
  pw.textContent = G.powerOut ? 'OUT' : p + '%';
  pw.classList.toggle('low', p <= 20);          // classList.toggle(name, yes/no) adds or removes a CSS class
  $('pwbar').textContent = bar(Math.min(10, Math.ceil(p / 10)), 10);
  const units = powerUnits();                   // 0 to 6 things using power
  $('usage').textContent = '▮'.repeat(units) + '▯'.repeat(Math.max(0, 6 - units));
  $('usage').classList.toggle('low', units >= 3);
  // Tokens and beartraps (tools.js), and the temperature.
  $('tokens').textContent = Math.floor(G.tokens);
  $('traps').textContent = G.traps ? ' ' + 'TRAP '.repeat(G.traps).trim() : '';
  $('temp').textContent = Math.round(G.temp) + '°';
  $('temp').classList.toggle('low', G.temp >= TEMP_WARN);
  // The caption strip (say() in threats.js) and the beartrap's SNAP!
  const cap = G.caption && G.t < G.caption.until ? G.caption : null;
  setHtml($('caption'), cap ? `<b class="c-${cap.id}">${cap.name}:</b> "${Array.from(cap.text).map(esc).join('')}"` : '');
  render3();   // the rabbit timer, the timeline meter and the overlays (below, threats3.js)
  $('snap').hidden = G.t >= G.snapUntil;
  $('snap').textContent = `SNAP! The beartrap caught ${G.snapWho}!`;
  // Lolbit over the whole view (threats.js, style.css): it hides everything and blocks clicks under it.
  const L = G.lol;
  $('lolbit').hidden = !L.up || G.powerOut;
  if (L.up) {
    setHtml($('lolArt'), toHtml(spriteGrid(SPRITES.lol.box, 'c-lol')));
    $('lolTyped').textContent = 'typed: ' + (L.typed || '_').toUpperCase();
  }

  // ----- the view: office or monitor -----
  $('office').hidden = G.cam;
  $('cams').hidden = !G.cam;
  $('maskView').hidden = !G.mask || G.cam;   // the mask covers the office view, leaving two eye holes
  if (G.cam) renderMonitor(now);
  else renderOffice();

  // The flashlight: a soft circle of light around the pointer (its position comes from input.js).
  const beam = $('beam');
  beam.hidden = !flashOn() || !aim.where;
  beam.style.setProperty('--x', aim.x + 'px');
  beam.style.setProperty('--y', aim.y + 'px');

  // ----- buttons -----
  const off = !powered();
  for (const [side, btn, label] of [['L', 'btnL', 'stL'], ['R', 'btnR', 'stR']]) {
    $(btn).classList.toggle('on', G.doors[side]);
    $(btn).setAttribute('aria-pressed', String(G.doors[side]));
    $(btn).disabled = off;
    $(label).textContent = off ? 'NO POWER' : G.doors[side] ? 'CLOSED' : 'OPEN';
  }
  $('btnCam').classList.toggle('on', G.cam);
  $('btnCam').setAttribute('aria-pressed', String(G.cam));
  $('btnCam').disabled = off;
  // When the music box runs low, a ♪! warning shows on the Camera button (and on CAM 7's map button).
  $('stCam').textContent = off ? 'NO POWER' : G.mask ? 'MASK ON' : G.back ? 'TURNED' : G.cam ? 'UP' : 'DOWN';
  $('camWarn').hidden = !boxLow() || off;
  // The Turn button: which way you're facing, and a warning when Blank is getting too scribbled.
  $('btnTurn').classList.toggle('on', G.back);
  $('btnTurn').setAttribute('aria-pressed', String(G.back));
  $('stTurn').textContent = G.back ? 'BACK' : 'FRONT';
  $('turnWarn').hidden = !(G.blk.level > 0 && G.blk.ink >= BLK_WARN && !G.back);
  $('btnFlash').classList.toggle('on', flashOn());
  $('btnFlash').disabled = off;
  $('stFlash').textContent = off ? 'NO POWER' : flashOn() ? 'ON' : 'HOLD';
  $('btnMask').classList.toggle('on', G.mask);
  $('btnMask').setAttribute('aria-pressed', String(G.mask));
  $('stMask').textContent = G.mask ? 'ON' : G.cam ? 'CAM UP' : 'OFF';
  // The flashlight, when BB has run off with it.
  if (G.t < G.flashGoneUntil || spOn('bb')) $('stFlash').textContent = 'BB TOOK IT';
  // The heater and the fan.
  $('btnHeater').classList.toggle('on', G.heater);
  $('stHeater').textContent = off ? 'NO POWER' : G.heater ? 'ON' : 'OFF';
  $('btnFan').classList.toggle('on', G.fan);
  $('stFan').textContent = off ? 'NO POWER' : fanJammed() ? 'VENT JAMMED' : G.fan ? 'ON' : 'OFF';
  // Anything switched off for a while by JJ, Phantom Chica, Phantom Foxy or the Penguin (threats2.js)
  // says so, with the seconds left.
  for (const [thing, label] of [['L', 'stL'], ['R', 'stR'], ['cam', 'stCam'], ['flash', 'stFlash'], ['fan', 'stFan'], ['mask', 'stMask']]) {
    if (!off && locked(thing)) $(label).textContent = `JAMMED ${Math.ceil(G.locks[thing] - G.t)}s`;
  }
  // A short jumpscare that doesn't end the night (jolt in threats2.js).
  const J = G.jolt && G.t < G.jolt.until ? G.jolt : null;
  $('jolt').hidden = !J;
  if (J) setHtml($('joltArt'), toHtml(spriteGrid(SPRITES[J.id].scare, 'c-' + J.id)));
}

// A drawing on its own, as a grid just big enough for it (for Lolbit's box and the jumpscares).
function spriteGrid(look, cls) {
  const g = blank(Math.max(...look.map(l => l.length)), look.length);
  sprite(g, 0, 0, look, cls);
  return g;
}

// Is the music box low enough to warn about?
const boxLow = () => G.pup.level > 0 && !G.pup.out && G.pup.wind < BOX_LOW;

// ---------- the office ----------
function renderOffice() {
  $('office').classList.toggle('dark', G.powerOut);
  $('office').classList.toggle('back', G.back);
  // Turned around, the doorways aren't shown at all (like Draft Night); `visibility: hidden` keeps
  // their space, so the picture in the middle doesn't jump sideways. The door keys still work.
  for (const side of ['L', 'R']) $('door' + side).style.visibility = G.back ? 'hidden' : '';
  if (G.back) { renderBack(); return; }
  for (const side of ['L', 'R']) {
    setHtml($('door' + side), toHtml(doorGrid(side)));
    $('door' + side).classList.toggle('lit', doorLit(side) && !G.doors[side]);   // the doorway glows in the light
  }
  const g = officeGrid();
  if (!G.powerOut) drawVisitors(g);
  if (!G.powerOut) drawSalvageOffice2(g);   // the second three locations (below)
  setHtml($('officeArt'), toHtml(g));
}

// The back of the office (turned around: G.back). Blank stands in the middle, with his box of crayons
// on the shelf, and each of his scribbles (G.blk.marks, threats2.js) drawn on top of him: up to 3
// characters long, shorter while he's still drawing it or once you've rubbed some of it off.
const CRAYONS = ['acc-red', 'acc-blue', 'acc-green', 'acc-violet'];
function renderBack() {
  const g = backGrid(), B = G.blk;
  if (B.level > 0) {
    const [r0, c0] = BLK_SPOT;
    sprite(g, r0, c0, SPRITES.blk.body, 'c-blk');
    write(g, ...CRAYON_SPOT, '[', 'dim');
    CRAYONS.forEach((cls, k) => write(g, CRAYON_SPOT[0], CRAYON_SPOT[1] + 1 + k * 2, '||', cls));
    write(g, CRAYON_SPOT[0], CRAYON_SPOT[1] + 9, ']', 'dim');
    for (const m of B.marks) {
      const len = Math.max(1, Math.ceil(m.ink / BLK_MARK * 3));
      write(g, r0 + m.r, c0 + m.c, '~%@'.slice(0, len), CRAYONS[m.crayon] + (m.drawing ? ' blink' : ''));
    }
    write(g, 1, 12, `INK ${String(Math.round(B.ink)).padStart(3)}%`, B.ink >= BLK_WARN ? 'c-blk blink' : 'dim');
    // How to clean him, on the empty wall to the right while he has scribbles on.
    if (B.marks.length) ['hold the', 'mouse and', 'rub off', 'scribbles'].forEach((t, k) => write(g, 6 + k, 26, t, 'dim'));
  } else {
    write(g, 7, 11, '(nobody back here)', 'dim');
  }
  setHtml($('officeArt'), toHtml(g));
}

// The second three locations' animatronics in the office (threats2.js has their rules).
function drawSalvageOffice2(g) {
  drawOffice3(g);   // the Angel swooping in (below, threats3.js)
  // Monty's window, on the left wall (over the left poster), with Monty pressed against it.
  if (G.mty.level > 0) {
    WINDOW_ART.forEach((text, i) => write(g, WINDOW_SPOT[0] + i, WINDOW_SPOT[1], text, 'dim'));
    if (G.mty.at) sprite(g, ...MONTY_SPOT, SPRITES.mty.window, 'c-mty');
  }
  // The Penguin on the corner of the desk.
  if (G.pen.level > 0) sprite(g, ...PEN_SPOT, SPRITES.pen.office, 'c-pen');
  // Phantom Chica and her shadow cupcakes; JJ peeking out from under the desk.
  if (G.pch.here) {
    sprite(g, ...PCH_SPOT, SPRITES.pch.office, 'c-pch ghost');
    for (const [r, c] of G.pch.cups) write(g, r, c, SHADOW_CUP, 'c-pch blink');
  }
  if (G.jj.here) sprite(g, ...JJ_SPOT, SPRITES.jj.office, 'c-jj');
  // Candy's countdown on the front of the desk, drawn after them so nobody hides it.
  if (G.cdy.level > 0) {
    const s = Math.max(0, Math.ceil(G.cdy.timer));
    write(g, ...CANDY_SPOT, `CANDY ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, s <= 5 ? 'c-cdy blink' : 'c-cdy');
  }
  // Shadow Freddy: the darkness eats the view from the edges in (S.dark is how much), and he sits on the
  // right, drawn on top of it so you can always find him with the light.
  const S = G.sfr;
  if (S.here) {
    const h = g.length, w = g[0].length;
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      // How far this cell is from the middle: 0 in the middle, 1 at the corners.
      const dx = (c - w / 2) / (w / 2), dy = (r - h / 2) / (h / 2);
      if (Math.sqrt(dx * dx + dy * dy) / Math.SQRT2 > 1 - S.dark) g[r][c] = { ch: ' ', cls: '' };
    }
    if (sfrLit()) sprite(g, ...SFR_SPOT, SPRITES.sfr.office, 'c-sfr lit-up');
    else {
      sprite(g, ...SFR_SPOT, [...SPRITES.sfr.office], 'c-sfr');
      for (const [er, ec] of SPRITES.sfr.office.eyes.at) write(g, SFR_SPOT[0] + er, SFR_SPOT[1] + ec, 'O', 'acc-white door-eyes');
    }
  }
}

// Is the flashlight on Freddy while he's in your office? Anywhere down the middle of him counts.
const freddyLit = () => [2, 5, 8, 10].some(r => [6, 10, 14].some(c => beamOn(FREDDY_SPOT[0] + r, FREDDY_SPOT[1] + c)));

// Whoever is in the office, drawn on top of it.
function drawVisitors(g) {
  drawSalvageOffice(g);   // the salvage locations' animatronics first, so Freddy looms over them
  // The Puppet, out of the box, flickering on your monitor's screen.
  if (G.pup.out && Math.floor(performance.now() / 140) % 4 !== 0) write(g, SCREEN_SPOT[0], SCREEN_SPOT[1], SPRITES.pup.peek[0], 'c-pup');
  // Freddy, looming over the desk. "Imposing in the right lighting" (the owner's direction): in the
  // dark office he's just a dark shape with glowing eyes; the flashlight shows all of him, glowing.
  if (G.fre.inside) {
    const [r, c] = FREDDY_SPOT, body = SPRITES.fre.office;
    if (freddyLit()) {
      sprite(g, r, c, body, 'c-fre lit-up');
    } else {
      sprite(g, r, c, [...body], 'sil');   // [...body] is a copy without the accent colors
      for (const [er, ec] of body.eyes) write(g, r + er, c + ec, 'O', 'acc-blue door-eyes');
    }
  }
}

// The salvage locations' animatronics in the office (threats.js has their rules).
function drawSalvageOffice(g) {
  // Cupcake.toy on the desk, with a speech bubble while one of the owner's clips plays.
  if (G.cpt.level > 0) {
    sprite(g, ...CPT_SPOT, SPRITES.cpt.desk, 'c-cpt');
    if (G.t < G.cpt.talkUntil) write(g, CPT_SPOT[0] - 1, CPT_SPOT[1] - 2, '( ... )', 'c-cpt blink');
  }
  // Funtime Foxy's SHOWTIME countdown, on the front of the desk.
  if (G.ffx.level > 0) {
    const s = Math.max(0, Math.ceil(G.ffx.timer));
    write(g, ...TIMER_SPOT, `SHOWTIME ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, s <= 5 ? 'c-ffx blink' : 'c-ffx');
  }
  // Golden Freddy slumped in front of the desk; Withered Bonnie standing on the left.
  if (G.gfr.inside) sprite(g, ...GFR_SPOT, SPRITES.gfr.office, 'c-gfr');
  if (G.wbo.inside) sprite(g, ...WBO_SPOT, SPRITES.wbo.office, 'c-wbo');
  // Whoever has come out of the vent (between the posters).
  for (const id of Object.keys(VENT_CRAWLERS)) {
    if (G[id].out) sprite(g, ...OFFICE_VENT, SPRITES[id].vent, 'c-' + id);
  }
  // Toy Chica's cupcakes, waiting to be clicked.
  for (const [r, c] of G.tch.cups) write(g, r, c, CUPCAKE, 'c-tch blink');
  // Bonnet, walking across the front of the office.
  const B = G.bnt;
  if (B.walking) sprite(g, B.row, bonnetCol(B), SPRITES.bnt.walk, 'c-bnt');
}

// One door of the office as a grid: 12 wide (10 inside the frame) and 16 tall.
// Shut: a steel shutter. Open: a dark doorway with a dotted floor, plus whoever is standing there.
function doorGrid(side) {
  const W = 10, H = 14;
  const shut = G.doors[side];
  const lines = ['+' + '-'.repeat(W) + '+'];
  for (let r = 0; r < H; r++) {
    let inner;
    if (shut) inner = r % 3 === 2 ? '-'.repeat(W) : '='.repeat(W);   // % is "remainder": every 3rd row
    else if (r === H - 1) inner = ' , , , , ,';
    else inner = ' '.repeat(W);
    lines.push('|' + inner + '|');
  }
  lines.push('+' + '='.repeat(W) + '+');
  const g = grid(lines, W + 2);
  for (let r = 1; r <= H; r++) for (let c = 1; c <= W; c++) g[r][c].cls = shut ? 'door' : 'dim';
  if (G.powerOut) return g;
  // Phantom Foxy rushing in this doorway: a shut door doesn't stop him, so he shows even over the shutter.
  const P = G.pfx;
  if (P.level > 0 && P.phase === 'door' && P.side === side) inDoorway(g, side, 1, 1, SPRITES.pfx.door, 'c-pfx ghost');
  if (shut) return g;
  // Foxy rushing in the left doorway for the last part of his run (game.js).
  if (side === 'L' && foxyRushing()) inDoorway(g, side, 1, 1, SPRITES.fox.door, 'c-fox');
  // Cindy and Chester, standing in the doorway (threats2.js).
  if (G.cnd.step === 4 && G.cnd.side === side) inDoorway(g, side, 1, 1, SPRITES.cnd.door, 'c-cnd');
  if (side === 'R' && G.chs.step === 3) inDoorway(g, side, 1, 1, SPRITES.chs.door, 'c-chs');
  // Whoever is in this doorway. Chica can be at either door (her fake-out); Bonnie is always on the
  // left; Freddy is at the door he laughed from, until he pushes his way in. Later ones are drawn on top.
  const C = G.chi, B = G.bon;
  if (C.level > 0 && atDoor(C) && doorOf(C) === side) inDoorway(g, side, 2, 1, SPRITES.chi.door, 'c-chi');
  if (side === 'L' && B.level > 0 && atDoor(B)) inDoorway(g, side, 2, 1, SPRITES.bon.door, 'c-bon');
  if (G.fre.level > 0 && freddyAtDoor(side)) inDoorway(g, side, 1, 1, SPRITES.fre.door, 'c-fre');
  // The salvage locations' door visitors: Withered Freddy trying to get in, Endo-01 in the "window".
  if (G.wfr.side === side) inDoorway(g, side, 1, 1, SPRITES.wfr.door, 'c-wfr');
  // Endo-01 is short (9 rows), so he starts at row 6 and his feet reach the doorway's floor (row 14).
  // Watermelon Chica blocking a doorway, and the Angel glaring in one (threats3.js).
  if (G.wmc.side === side) inDoorway(g, side, 3, 1, SPRITES.wmc.door, 'c-wmc');
  const K = G.ang.attack;
  if (K && K.type === 'glare' && K.side === side) inDoorway(g, side, 3, 1, SPRITES.ang.door, 'c-ang');
  if (G.end.step === 4 && G.end.side === side) inDoorway(g, side, 6, 1, SPRITES.end.door, 'c-end');
  // Ballora's music coming from this side: one note per step closer (for playing without sound).
  if (G.bal.side === side) for (let i = 0; i < G.bal.step; i++) write(g, 3 + i * 3, 2 + (i % 2) * 5, 'd~', 'c-bal');
  return g;
}

// Someone standing in a doorway. The doorway is dark, so only their two glowing eyes show, unless the
// flashlight is shining into it: then you see all of them.
function inDoorway(g, side, row, col, drawing, cls) {
  if (doorLit(side)) { sprite(g, row, col, drawing, cls); return; }
  for (const [r, c] of drawing.eyes.at) g[row + r][col + c] = { ch: 'o', cls: ACCENT[drawing.eyes.color] + ' door-eyes' };
}

// ---------- the monitor ----------
// Someone standing in a hall, `k` frames away (1 = near, 2 = middle, 3 = far), see hallSpot in art.js.
// With SP Endo-01 on (data.js), everyone in a hall looks like him: same drawing, same color.
function inHall(g, room, k, look, cls, nudge = 0) {
  if (spOn('end')) { look = SPRITES.end.cam; cls = 'c-end'; }
  const w = Math.max(...look.map(l => l.length));
  sprite(g, ...hallSpot(room, k, w, look.length, nudge), look, cls);
}
// Draw someone at a fixed spot on a camera, unless SP Endo-01 is disguising everyone in the halls:
// then a hall gets them standing in it like everyone else (inHall).
function onCamAt(g, room, r, c, look, cls) {
  if (spOn('end') && HALLS.includes(room)) inHall(g, room, 1, look, cls);
  else sprite(g, r, c, look, cls);
}

// The monitor: its tabs (tools.js), then whichever one is showing: the cameras, the vent map or the shop.
function renderMonitor(now) {
  const vents = ventsOn();
  for (const b of document.querySelectorAll('#tabs button')) {
    const t = b.dataset.tab;
    b.hidden = t === 'vents' && !vents;
    b.setAttribute('aria-current', String(t === G.tab));
  }
  $('camPane').hidden = G.tab === 'shop';
  $('shopPane').hidden = G.tab !== 'shop';
  if (G.tab === 'shop') { renderShop(); return; }
  if (G.tab === 'vents') {
    $('feedName').textContent = 'VENTS · CLICK TO PLAY A LURE';
    setHtml($('feed'), toHtml(ventGrid()));
    $('wind').hidden = $('shockRow').hidden = true;
    return;
  }
  renderFeed(now);
}

// The SHOP tab: each item with its price (and whether you can buy it).
function renderShop() {
  setHtml($('shopList'), SHOP.map(item => {
    const why = cantBuy(item);
    return `<button type="button" class="shop-item" data-buy="${item.id}"${why ? ' disabled' : ''}>
      <b>${item.name}</b><span class="dim">${item.desc}</span>
      <span class="price">${priceOf(item)} tokens · ${G.stock[item.id]} left${why ? ' · ' + why : ''}</span></button>`;
  }).join('') + `<p class="dim">You have <b>${Math.floor(G.tokens)}</b> tokens.</p>` + coinPicker());
}
// While you have a death coin (tools.js): one button per animatronic on tonight, to use it on.
function coinPicker() {
  if (!G.deathCoins) return '';
  return `<p class="eyebrow">Death coin${G.deathCoins > 1 ? 's: ' + G.deathCoins : ''} · pick who goes</p><div class="coin-picks">` +
    coinTargets().map(c => `<button type="button" class="mini-card" data-banish="${c.id}">${iconHtml(c)}<b>${c.name}</b></button>`).join('') +
    '</div>';
}

// The salvage locations' animatronics on the cameras, the coin, and the shock's flash.
function drawSalvageCams(g, room, now) {
  // CAM 6: Toy Freddy's arcade (arcade.js draws the games), with him by the last cabinet.
  if (room === 'arcade' && G.tfr.level > 0) {
    if (!G.arc.game) sprite(g, 3, 47, SPRITES.tfr.cam, 'c-tfr');
    drawArcade(g);
    if (G.arc.game) return;   // a game fills the whole picture
  }
  const halls = { whall: 'L', ehall: 'R' };
  // Circus Baby down the west hall: far, halfway, then close (stages 1 to 3).
  const B = G.bab;
  if (room === 'whall' && B.stage > 0 && B.stage <= BABY_STAGES) inHall(g, room, 4 - B.stage, SPRITES.bab[['', 'far', 'mid', 'near'][B.stage]], 'c-bab');
  // Funtime Freddy in the hall on his side; his hand is empty while Bon-Bon is out attacking.
  const F = G.ffr;
  if (F.level > 0 && halls[room] === F.side) inHall(g, room, 1, F.attack ? SPRITES.ffr.camAlone : SPRITES.ffr.cam, 'c-ffr', room === 'whall' ? -13 : 13);
  // Endo-01 on his way: in a hall he stands at its near end, elsewhere on the right of the room.
  const E = G.end;
  if (E.level > 0 && endoRoom(E) === room) {
    if (halls[room]) inHall(g, room, 1, SPRITES.end.cam, 'c-end', room === 'whall' ? 12 : -12);
    else sprite(g, 3, 46, SPRITES.end.cam, 'c-end');
  }
  // Mangle: hanging from the ceiling of whichever room she's crossing.
  if (G.mng.room === room) onCamAt(g, room, 1, room === 'arcade' ? 30 : 22, SPRITES.mng.cam, 'c-mng');
  drawSalvageCams2(g, room);   // the second three locations (below)
  // A coin to pick up (tools.js).
  if (G.coin && G.coin.room === room) write(g, ...COIN_SPOTS[room], '($)', 'acc-gold blink');
  // The shock: a crackle of sparks across the picture.
  if (now < G.zapUntil) for (let i = 0; i < 40; i++) write(g, 1 + Math.floor(Math.random() * 14), 1 + Math.floor(Math.random() * 58), pick(['*', '~', '+']), 'acc-sky');
}

// The second three locations' animatronics on the cameras (threats2.js has their rules). In a hall they
// stand at its near end (inHall, nudged sideways so they don't hide each other); elsewhere each has its
// own spot in the picture.
function drawSalvageCams2(g, room) {
  const halls = { whall: 'L', ehall: 'R' };
  const place = (look, cls, col, nudge) => halls[room] ? inHall(g, room, 1, look, cls, nudge) : sprite(g, 3, col, look, cls);
  drawCams3(g, room, place);   // Toy Foxy, Virtua Freddy's glitch, Nightmarionette, a timeline crack (below)
  // (Blank used to stand here in the dining area; since the turn-around he's behind you: renderBack.)
  // Glamrock Freddy, charging in the room he picked.
  const F = G.gfd;
  if (F.room === room) { onCamAt(g, room, 2, 34, SPRITES.gfd.cam, 'c-gfd'); write(g, 14, 36, 'CHARGING...', 'c-gfd blink'); }
  // Springtrap, Chester, Glamrock Chica and Roxy on their way.
  const S = G.spr;
  if (S.level > 0 && sprRoom(S) === room) place(SPRITES.spr.cam, 'c-spr', 16, 0);
  const C = G.chs;
  if (C.level > 0 && C.step < 3 && CHS_ROUTE[C.step] === room) place(SPRITES.chs.cam, 'c-chs', 30, -12);
  if (G.gch.level > 0 && G.gch.room === room) place(SPRITES.gch.cam, 'c-gch', 44, 12);
  const R = G.rxy;
  // After a shuffle she's in a different spot in the same room, so you can tell she moved.
  if (R.level > 0 && rxyRoom(R) === room) place(SPRITES.rxy.cam, 'c-rxy', R.shuffled ? 6 : 23, R.shuffled ? 8 : -6);
  // Moon down a hall: far, halfway, then close.
  const M = G.snm;
  if (M.stage > 0 && M.stage <= SNM_STAGES && M.side === room) inHall(g, room, 4 - M.stage, SPRITES.snm[['', 'far', 'mid', 'near'][M.stage]], 'c-snm' + (snmLit() ? ' shone' : ''), 6);
  // A slice of pizza someone just put here.
  if (G.pizza && G.pizza.room === room && G.t < G.pizza.until) write(g, 12, 28, '<|PIZZA|>', 'acc-orange blink');
}

// The camera screen: the room picture (or static), whoever is in it, the music box and its wind
// bar (on CAM 7), and the map with its warning.
function renderFeed(now) {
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
    // Freddy, Bonnie and Chica, if they're in this room, each in the pose they picked when they walked
    // in (POSES in art.js). Switched off (level 0), they never move, so they stay on the stage all night.
    // Anyone right up at the camera (`front`) is drawn last, in front of the others. Anyone standing in a
    // hall stands at its near end, side by side with anyone else there (nudged so they don't hide each other).
    const B = G.bon, C = G.chi, here = [];
    if (freddyRoom() === room) here.push('fre');
    if (!atDoor(B) && B.route[B.step] === room) here.push('bon');
    if (!atDoor(C) && C.route[C.step] === room) here.push('chi');
    const posed = here.map(id => [id, poseOf(id, room)]).sort((a, b) => !!a[1].front - !!b[1].front);
    let standing = 0;
    for (const [id, pose] of posed) {
      if (pose.hall || (spOn('end') && HALLS.includes(room))) inHall(g, room, pose.hall || 1, SPRITES[id].cam, 'c-' + id, [0, 15, -15][standing++]);
      else sprite(g, ...pose.at, pose.look, pose.cls || 'c-' + id);
    }
    // Foxy: peeking out of Pirate Cove, half out, gone, or running down the West Hall.
    // While the light is on the cove he glows ("shone").
    const X = G.fox;
    if (room === 'cove' && X.level > 0) {
      const lit = foxyLit() ? ' shone' : '';
      if (X.phase === 'run') write(g, 7, 25, '(empty)', 'dim');
      else if (X.stage === 1) sprite(g, 5, 25, SPRITES.fox.peek, 'c-fox' + lit);
      else if (X.stage === 2) sprite(g, 3, 22, SPRITES.fox.half, 'c-fox' + lit);
    }
    // Running at you: far down the hall, then halfway, then right outside your door, a third of
    // his run each.
    if (room === 'whall' && X.phase === 'run') {
      const k = 3 - Math.min(2, Math.floor((FOXY_RUN - X.runT) / FOXY_RUN * 3));   // 3 = far, 1 = near
      inHall(g, room, k, SPRITES.fox[['', 'near', 'run', 'far'][k]], 'c-fox');
    }
    // The Puppet's box on CAM 7: closed, or open with the Puppet rising out of it.
    if (room === 'prize' && G.pup.level > 0) {
      if (G.pup.out) sprite(g, ...PUPPET_SPOT, SPRITES.pup.rise, 'c-pup');
      else if (G.pup.wind < BOX_LOW) {
        write(g, ...BOX_LABEL, '(_LOW!_)', 'c-pup blink');
        write(g, ...BOX_EYES, 'o    o', 'acc-white door-eyes');   // something peeking out from inside the box
      }
      else write(g, ...BOX_LABEL, '(______)', 'dim');
    }
    drawSalvageCams(g, room, now);
  }
  setHtml($('feed'), toHtml(g));

  // The wind bar and button only appear on CAM 7, on nights with the Puppet; the shock row on nights
  // with someone it works on.
  const onBox = room === 'prize' && G.pup.level > 0;
  $('wind').hidden = !onBox;
  $('shockRow').hidden = !['mng', 'bab', 'spr', 'gfd'].some(id => G[id].level > 0);
  $('btnShock').disabled = !powered() || G.shockCd > 0;
  // Glamrock Chica's Pizza (threats2.js).
  $('pizzaRow').hidden = !(G.gch.level > 0);
  $('btnPizza').disabled = G.pizzaCd > 0;
  if (onBox) {
    const w = Math.round(G.pup.wind);
    $('windBar').textContent = bar(Math.round(w / 5), 20) + ' ' + String(w).padStart(3) + '%';
    $('windBar').classList.toggle('low', w < BOX_LOW);
  }
  // The map: highlight the camera you're on, and show ♪! on CAM 7 when the music box is low.
  // Also a ! where Toy Foxy is, or where the Angel cracked the timeline (threats3.js).
  for (const b of document.querySelectorAll('#map button')) {
    b.setAttribute('aria-current', String(b.dataset.room === room));
    const here = b.dataset.room;
    const box = here === 'prize' && boxLow();
    const alert = G.tfx.room === here || (G.ang.attack && G.ang.attack.type === 'crack' && G.ang.attack.room === here);   // threats3.js
    const warn = b.querySelector('.mw');
    warn.textContent = (box ? ' ♪!' : '') + (alert ? ' !' : '');
    warn.className = 'mw' + (box || alert ? ' warn' : '');
  }
}

// ---------- the 2026-12-15 update (threats3.js) ----------
// In the office: the Angel swooping in (she's drawn over everything).
function drawOffice3(g) {
  const K = G.ang.attack;
  if (K && K.type === 'swoop') sprite(g, 3, 6, SPRITES.ang.office, 'c-ang');
}
// On the cameras: Toy Foxy, Virtua Freddy's glitch, Nightmarionette (closer with each stage) and a crack in
// the timeline. `place` puts someone in a room (a hall gets them standing in it).
function drawCams3(g, room, place) {
  if (G.tfx.room === room) place(SPRITES.tfx.cam, 'c-tfx', 38, 14);
  const V = G.vfr;
  if (V.room === room) sprite(g, V.r, V.c, SPRITES.vfr.off, 'c-vfr');
  const N = G.nmr;
  if (N.level > 0 && N.room === room) {
    sprite(g, 3, 6 + N.stage * 3, SPRITES.nmr.cam, 'c-nmr');
    write(g, 14, 2, 'STAGE ' + '#'.repeat(N.stage) + '.'.repeat(NMR_STAGES - N.stage), 'c-nmr');
  }
  const K = G.ang.attack;
  if (K && K.type === 'crack' && K.room === room) {
    for (let i = 0; i < 9; i++) write(g, 2 + i, 20 + (i % 3) * 2 + i, '/', 'c-ang blink');
    write(g, 13, 20, ' TIMELINE CRACKED: SHOCK IT! ', 'c-ang blink');
  }
}
// Everything that isn't drawn into a picture: the rabbit timer and the timeline meter in the HUD, the
// blackout, the rainbow, the halo and the fishing game.
function render3() {
  const W = G.wrb;
  $('rabbit').hidden = W.level === 0;
  if (W.level > 0) {
    $('rabbitTime').textContent = Math.max(0, Math.ceil(W.time)) + 's';
    $('rabbitTime').classList.toggle('low', W.time < 10);
  }
  $('tlMeter').hidden = !G.night6;
  if (G.night6) {
    $('tl').textContent = Math.floor(G.tl) + '%';
    $('tlBar').textContent = bar(Math.floor(G.tl / 10), 10);
  }
  // RWQFSFASXC: the view goes black, except a hole where the flashlight points (style.css).
  const dark = rwqDarkNow() && !G.powerOut;
  $('blackout').hidden = !dark;
  if (dark) {
    $('blackout').classList.toggle('lit', flashOn() && !!aim.where);
    $('blackout').style.setProperty('--bx', aim.x + 'px');
    $('blackout').style.setProperty('--by', aim.y + 'px');
  }
  // Chica's Magic Rainbow, chasing the pointer.
  const C = G.cmr;
  $('rainbow').hidden = !C.on;
  if (C.on) {
    setHtml($('rainbow'), toHtml(spriteGrid(SPRITES.cmr.chase, 'c-cmr')));
    $('rainbow').style.left = C.x + 'px';
    $('rainbow').style.top = C.y + 'px';
  }
  // The Angel's halo, flying from the edge toward the middle of the view.
  const K = G.ang.attack;
  const halo = K && K.type === 'halo';
  $('halo').hidden = !halo;
  if (halo) {
    const p = Math.min(1, haloProgress());
    setHtml($('haloArt'), toHtml(spriteGrid(SPRITES.ang.halo, 'c-ang')));
    $('halo').style.left = (K.from === 'L' ? 5 + 40 * p : 95 - 40 * p) + '%';
    $('halo').style.top = (10 + 35 * p) + '%';
  }
  // Old Man Consequences' fishing game: the line, the fish (><>) and the catch zone [ ].
  const O = G.omc;
  $('fishing').hidden = !O.up;
  if (O.up) {
    const W2 = 30, fish = Math.round(O.fishX * (W2 - 1));
    const line = Array.from({ length: W2 }, (_, i) => i === fish ? '<span class="c-omc">&gt;&lt;&gt;</span>'.slice(0) : (i / W2 >= OMC_ZONE[0] && i / W2 <= OMC_ZONE[1] ? '<span class="acc-green">=</span>' : '~'));
    $('fishLine').innerHTML = line.join('') + `  ${Math.max(0, Math.ceil(O.until - G.t))}s`;
    $('fishLeft').textContent = OMC_FISH - O.caught;
  }
}
