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
  $('nightTag').textContent = mode === 'story' ? `NIGHT ${nightNo}` : 'CUSTOM NIGHT';
  $('clock').textContent = clockLabel(G.t);
  const p = Math.max(0, Math.ceil(G.power));
  const pw = $('pw');
  pw.textContent = G.powerOut ? 'OUT' : p + '%';
  pw.classList.toggle('low', p <= 20);          // classList.toggle(name, yes/no) adds or removes a CSS class
  $('pwbar').textContent = bar(Math.ceil(p / 10), 10);
  const units = powerUnits();                   // 0 to 4 things using power
  $('usage').textContent = '▮'.repeat(units) + '▯'.repeat(4 - units);
  $('usage').classList.toggle('low', units >= 3);

  // ----- the view: office or monitor -----
  $('office').hidden = G.cam;
  $('cams').hidden = !G.cam;
  $('maskView').hidden = !G.mask || G.cam;   // the mask covers the office view, leaving two eye holes
  if (G.cam) renderFeed(now);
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
      for (const [r, c, words] of pose.text || []) write(g, r, c, words, 'screen blink');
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
  }
  setHtml($('feed'), toHtml(g));

  // The wind bar and button only appear on CAM 7, on nights with the Puppet.
  const onBox = room === 'prize' && G.pup.level > 0;
  $('wind').hidden = !onBox;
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
