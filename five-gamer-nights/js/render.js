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
  $('nightTag').textContent = mode === 'story' ? `NIGHT ${nightNo}` : mode === 'salvage' ? `SALVAGE NIGHT ${run.at + 1}` : 'CUSTOM NIGHT';
  $('clock').textContent = clockLabel(G.t);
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
  $('snap').hidden = G.t >= G.snapUntil;
  $('snap').textContent = `SNAP! The beartrap caught ${G.snapWho}!`;
  // Lolbit over part of the view (threats.js): it blocks clicks under it.
  const L = G.lol;
  $('lolbit').hidden = !L.up || G.powerOut;
  if (L.up) {
    $('lolbit').style.left = L.x + '%';
    $('lolbit').style.top = L.y + '%';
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
  $('stCam').textContent = off ? 'NO POWER' : G.mask ? 'MASK ON' : G.cam ? 'UP' : 'DOWN';
  $('camWarn').hidden = !boxLow() || off;
  $('btnFlash').classList.toggle('on', flashOn());
  $('btnFlash').disabled = off;
  $('stFlash').textContent = off ? 'NO POWER' : flashOn() ? 'ON' : 'HOLD';
  $('btnMask').classList.toggle('on', G.mask);
  $('btnMask').setAttribute('aria-pressed', String(G.mask));
  $('stMask').textContent = G.mask ? 'ON' : G.cam ? 'CAM UP' : 'OFF';
  // The flashlight, when BB has run off with it.
  if (G.t < G.flashGoneUntil) $('stFlash').textContent = 'BB TOOK IT';
  // The heater and the fan.
  $('btnHeater').classList.toggle('on', G.heater);
  $('stHeater').textContent = off ? 'NO POWER' : G.heater ? 'ON' : 'OFF';
  $('btnFan').classList.toggle('on', G.fan);
  $('stFan').textContent = off ? 'NO POWER' : fanJammed() ? 'VENT JAMMED' : G.fan ? 'ON' : 'OFF';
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
  for (const side of ['L', 'R']) {
    setHtml($('door' + side), toHtml(doorGrid(side)));
    $('door' + side).classList.toggle('lit', doorLit(side) && !G.doors[side]);   // the doorway glows in the light
  }
  const g = officeGrid();
  if (!G.powerOut) drawVisitors(g);
  setHtml($('officeArt'), toHtml(g));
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
  if (shut || G.powerOut) return g;
  // Whoever is in this doorway. Chica can be at either door (her fake-out); Bonnie is always on the
  // left; Freddy is at the door he laughed from, until he pushes his way in. Later ones are drawn on top.
  const C = G.chi, B = G.bon;
  if (C.level > 0 && atDoor(C) && doorOf(C) === side) inDoorway(g, side, 2, 1, SPRITES.chi.door, 'c-chi');
  if (side === 'L' && B.level > 0 && atDoor(B)) inDoorway(g, side, 2, 1, SPRITES.bon.door, 'c-bon');
  if (G.fre.level > 0 && freddyAtDoor(side)) inDoorway(g, side, 1, 1, SPRITES.fre.door, 'c-fre');
  // The salvage locations' door visitors: Withered Freddy trying to get in, Endo-01 in the "window".
  if (G.wfr.side === side) inDoorway(g, side, 1, 1, SPRITES.wfr.door, 'c-wfr');
  if (G.end.step === 4 && G.end.side === side) inDoorway(g, side, 1, 1, SPRITES.end.door, 'c-end');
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
function inHall(g, room, k, look, cls, nudge = 0) {
  const w = Math.max(...look.map(l => l.length));
  sprite(g, ...hallSpot(room, k, w, look.length, nudge), look, cls);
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
  if (G.mng.room === room) sprite(g, 1, room === 'arcade' ? 30 : 22, SPRITES.mng.cam, 'c-mng');
  // A coin to pick up (tools.js).
  if (G.coin && G.coin.room === room) write(g, ...COIN_SPOTS[room], '($)', 'acc-gold blink');
  // The shock: a crackle of sparks across the picture.
  if (now < G.zapUntil) for (let i = 0; i < 40; i++) write(g, 1 + Math.floor(Math.random() * 14), 1 + Math.floor(Math.random() * 58), pick(['*', '~', '+']), 'acc-sky');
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
      if (pose.hall) inHall(g, room, pose.hall, SPRITES[id].cam, 'c-' + id, [0, 15, -15][standing++]);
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
  $('shockRow').hidden = !(G.mng.level > 0 || G.bab.level > 0);
  $('btnShock').disabled = !powered() || G.shockCd > 0;
  if (onBox) {
    const w = Math.round(G.pup.wind);
    $('windBar').textContent = bar(Math.round(w / 5), 20) + ' ' + String(w).padStart(3) + '%';
    $('windBar').classList.toggle('low', w < BOX_LOW);
  }
  // The map: highlight the camera you're on, and show ♪! on CAM 7 when the music box is low.
  for (const b of document.querySelectorAll('#map button')) {
    b.setAttribute('aria-current', String(b.dataset.room === room));
    const box = b.dataset.room === 'prize' && boxLow();
    const warn = b.querySelector('.mw');
    warn.textContent = box ? ' ♪!' : '';
    warn.className = 'mw' + (box ? ' warn' : '');
  }
}
