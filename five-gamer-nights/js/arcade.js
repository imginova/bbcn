/* =====================================================================
   arcade.js: Toy Freddy's arcade on CAM 6 (2026-12-02). Four little
   games you play right on the camera picture, each with Toy Freddy's
   high score to beat. Beat it on at least one game before 6 AM, or he
   gets you (threats.js). The owner picked the games: "that one lock
   pick game, flappy bird, midnight motorist, and that mobile game where
   you throw knives at a log". These are simple ASCII versions made from
   scratch, not copies.

   Controls while a game is on: Enter, the up arrow or a click is the
   game's action (pick, flap, throw); the left and right arrows steer
   the car; Backspace stops playing. Leaving the camera stops it too.
   Playing keeps the monitor up, so it costs power like any camera.

   Each game is an object with:
     name      shown on the cabinet
     start()   a fresh game: returns its state
     step(s, dt)    one moment of play; returns false when you've lost
     act(s, key)    the player did something ('go', 'left' or 'right');
                    returns false if that lost the game
     draw(s, g)     draws it into the camera picture g (60 x 16)
   s.score is the score; it's checked against Toy Freddy's after every
   point.
   ===================================================================== */

// Where the four cabinets are in the arcade picture: their first and last column (in the 60-wide picture).
const CABINETS = [['lock', 2, 10], ['flappy', 14, 22], ['drive', 26, 34], ['knife', 38, 46]];

const GAMES = {
  // ---------- lock pick ----------
  // A pin slides back and forth along the lock; press when it's inside the [==] sweet spot. Every pin
  // you set makes the next one faster and the spot smaller. One miss and the lock jams.
  lock: {
    name: 'LOCK PICK',
    start: () => ({ score: 0, x: 0, dir: 1, speed: 14, spot: 20, width: 6 }),
    step(s, dt) {
      s.x += s.dir * s.speed * dt;
      if (s.x <= 0) { s.x = 0; s.dir = 1; }
      if (s.x >= 39) { s.x = 39; s.dir = -1; }
      return true;
    },
    act(s, key) {
      if (key !== 'go') return true;
      if (s.x < s.spot || s.x > s.spot + s.width) return false;
      s.score++;
      s.speed += 2.5;
      s.width = Math.max(2, s.width - 0.5);
      s.spot = Math.floor(rand(0, 40 - s.width));
      sfx.blip();
      return true;
    },
    draw(s, g) {
      write(g, 3, 22, '.--------------.', 'room');
      write(g, 4, 22, '|  ( LOCKED )  |', 'room');
      write(g, 5, 22, "'------()------'", 'room');
      write(g, 8, 10, '[' + '-'.repeat(40) + ']', 'room');
      write(g, 8, 11 + Math.round(s.spot), '='.repeat(Math.round(s.width) + 1), 'screen');
      write(g, 9, 11 + Math.round(s.x), '^', 'acc-yellow');
      write(g, 10, 11 + Math.round(s.x), '|', 'acc-yellow');
    },
  },

  // ---------- flappy ----------
  // A little bird (>) that falls; flap to go up through the gaps in the pipes.
  flappy: {
    name: 'FLAPPY',
    start: () => ({ score: 0, y: 7, vy: 0, pipes: [], next: 0.6 }),
    step(s, dt) {
      s.vy += 28 * dt;
      s.y += s.vy * dt;
      s.next -= dt;
      if (s.next <= 0) { s.pipes.push({ x: 58, gap: Math.floor(rand(2, 9)) }); s.next = 2.1; }
      for (const p of s.pipes) {
        const before = p.x;
        p.x -= 11 * dt;
        if (before >= 12 && p.x < 12) { s.score++; sfx.blip(); }   // it just went past the bird
        if (Math.abs(p.x - 12) < 1.2 && (s.y < p.gap || s.y > p.gap + 5)) return false;
      }
      s.pipes = s.pipes.filter(p => p.x > 0);
      return s.y >= 1 && s.y <= 14;
    },
    act(s, key) { if (key === 'go') { s.vy = -9; sfx.flap(); } return true; },
    draw(s, g) {
      for (const p of s.pipes) for (let r = 1; r <= 14; r++) {
        if (r < p.gap || r > p.gap + 5) write(g, r, Math.round(p.x), '#', 'acc-green');
      }
      write(g, Math.round(s.y), 12, '>', 'acc-yellow');
    },
  },

  // ---------- motorist ----------
  // A car at night on a three-lane road. Cars come the other way: change lanes to dodge them.
  drive: {
    name: 'MOTORIST',
    start: () => ({ score: 0, lane: 1, cars: [], next: 0.5, speed: 8 }),
    step(s, dt) {
      s.next -= dt;
      if (s.next <= 0) {
        const lane = Math.floor(rand(0, 3));
        s.cars.push({ lane, y: 0 });
        // The further you get, the more often two cars come side by side (one lane left free).
        if (Math.random() < Math.min(0.6, s.score / 30)) s.cars.push({ lane: (lane + pick([1, 2])) % 3, y: 0 });
        s.next = Math.max(0.4, 1.1 - s.score * 0.025);
      }
      s.speed = 8 + s.score * 0.4;
      for (const car of s.cars) {
        car.y += s.speed * dt;
        if (car.lane === s.lane && car.y > 10 && car.y < 14) return false;
      }
      const passed = s.cars.filter(car => car.y >= 15).length;
      if (passed) { s.score += passed; sfx.blip(); }
      s.cars = s.cars.filter(car => car.y < 15);
      return true;
    },
    act(s, key) {
      if (key === 'left') s.lane = Math.max(0, s.lane - 1);
      if (key === 'right') s.lane = Math.min(2, s.lane + 1);
      return true;
    },
    draw(s, g) {
      for (let r = 1; r <= 14; r++) {
        write(g, r, 16, '|', 'room');
        write(g, r, 43, '|', 'room');
        if (r % 3 === Math.floor(performance.now() / 120) % 3) { write(g, r, 25, ':', 'dim'); write(g, r, 34, ':', 'dim'); }
      }
      const laneCol = lane => 18 + lane * 9;
      for (const car of s.cars) write(g, Math.round(car.y), laneCol(car.lane), '[##]', 'acc-red');
      write(g, 12, laneCol(s.lane), '[^^]', 'acc-sky');
      write(g, 13, laneCol(s.lane), 'o  o', 'acc-sky');
    },
  },

  // ---------- knife ----------
  // A log spins; throw knives into it. Hit a knife that's already stuck there and it's over. Every
  // 10 knives the log breaks and a faster one comes.
  knife: {
    name: 'KNIFE',
    start: () => ({ score: 0, rot: 0, speed: 3, dir: 1, knives: [], turnT: 2 }),
    step(s, dt) {
      s.rot = (s.rot + s.dir * s.speed * dt + 20) % 20;
      s.turnT -= dt;
      if (s.turnT <= 0) { s.dir = Math.random() < 0.5 ? -s.dir : s.dir; s.turnT = rand(1, 3); }
      return true;
    },
    act(s, key) {
      if (key !== 'go') return true;
      const slot = Math.round(s.rot) % 20;
      if (s.knives.includes(slot)) return false;
      s.knives.push(slot);
      s.score++;
      sfx.blip();
      if (s.knives.length >= 10) { s.knives = []; s.speed += 1.5; }   // the log breaks: a new, faster one
      return true;
    },
    draw(s, g) {
      // The log, seen side-on: 20 slots across, the one in front of you in the middle (column 30).
      for (let k = -9; k <= 9; k++) {
        const slot = (Math.round(s.rot) + k + 20) % 20, col = 30 + k * 2;
        write(g, 5, col, '=', 'acc-orange');
        write(g, 6, col, '#', 'acc-orange');
        if (s.knives.includes(slot)) { write(g, 7, col, '|', 'acc-grey'); write(g, 8, col, 'T', 'acc-grey'); }
      }
      write(g, 12, 30, '|', 'acc-grey');
      write(g, 13, 30, 'T', 'acc-grey');
    },
  },
};

// ---------- setting up a night ----------
function newArcade() {
  // game: which game is on (null in the menu); s: its state; best: your best score tonight on each;
  // overUntil: a "GAME OVER" screen shows until then (seconds).
  G.arc = { game: null, s: null, best: { lock: 0, flappy: 0, drive: 0, knife: 0 }, overUntil: 0, lastScore: 0, won: {} };
}

// Is the arcade in front of you right now (the monitor up on CAM 6)?
const atArcade = () => G.cam && G.tab === 'cams' && G.camRoom === 'arcade' && G.tfr.level > 0;

// ---------- each moment ----------
function updateArcade(dt) {
  const A = G.arc;
  if (!A.game) return;
  if (!atArcade()) { endGame(); return; }   // you looked away: the game's over
  if (!GAMES[A.game].step(A.s, dt)) endGame();
  checkScore();
}

// Start game `id` (from a click on its cabinet).
function startGame(id) {
  const A = G.arc;
  A.game = id;
  A.s = GAMES[id].start();
  A.overUntil = 0;
  sfx.blip();
  dirty = true;
}
function endGame() {
  const A = G.arc;
  if (!A.game) return;
  A.best[A.game] = Math.max(A.best[A.game], A.s.score);
  A.lastScore = A.s.score;
  A.overUntil = G.t + 1.5;
  A.game = null;
  A.s = null;
  sfx.fail();
  dirty = true;
}
// After every point: did you just beat Toy Freddy's high score? With SP Toy Freddy (data.js) one isn't
// enough: he's only happy once you've beaten his score on all four games (A.won lists which).
function checkScore() {
  const A = G.arc, T = G.tfr;
  if (!A.game || T.beaten || A.s.score <= tfrScore(A.game) || A.won[A.game]) return;
  A.won[A.game] = true;
  const done = Object.keys(A.won).length, need = spOn('tfr') ? CABINETS.length : 1;
  sfx.record();
  if (done < need) {
    say('Toy Freddy', `Okay, that's my ${GAMES[A.game].name} score... but you've got ${need - done} more to go!`, 'tfr');
    return;
  }
  T.beaten = true;
  say('Toy Freddy', `Aw, you beat my ${need > 1 ? 'scores' : GAMES[A.game].name + ' score'}! Fair and square... I guess.`, 'tfr');
  earn();
}

// ---------- controls ----------
// A key from input.js. Returns true if the arcade used it (so it does nothing else).
function arcadeKey(k) {
  if (!G || !atArcade()) return false;
  const A = G.arc;
  if (!A.game) return false;
  if (k === 'Backspace') { endGame(); return true; }
  const key = (k === 'Enter' || k === 'ArrowUp') ? 'go' : k === 'ArrowLeft' ? 'left' : k === 'ArrowRight' ? 'right' : null;
  if (!key) return false;
  if (!GAMES[A.game].act(A.s, key)) endGame();
  checkScore();
  dirty = true;
  return true;
}
// A click on the arcade picture (tools.js). In the menu, a click on a cabinet starts its game; during
// a game, a click is the action (for the car: the left or right half of the picture steers).
function clickArcade(r, c) {
  const A = G.arc;
  if (!G.tfr || G.tfr.level === 0) return false;
  if (A.game) {
    const key = A.game === 'drive' ? (c < CAM_W / 2 ? 'left' : 'right') : 'go';
    if (!GAMES[A.game].act(A.s, key)) endGame();
    checkScore();
    dirty = true;
    return true;
  }
  if (G.t < A.overUntil) return true;
  const cab = CABINETS.find(([, from, to]) => c >= from - 0.5 && c <= to + 0.5 && r <= 12);
  if (!cab) return false;
  startGame(cab[0]);
  return true;
}

// ---------- drawing (called by render.js on CAM 6) ----------
// In the menu: the arcade room with each cabinet's name, Toy Freddy's score and yours. During a game:
// the whole picture is the game.
function drawArcade(g) {
  const A = G.arc;
  if (A.game) {
    const s = A.s, name = GAMES[A.game].name;
    for (let r = 1; r < CAM_H - 1; r++) for (let c = 1; c < CAM_W - 1; c++) g[r][c] = { ch: ' ', cls: '' };
    write(g, 1, 2, `${name}   SCORE ${s.score}`, 'screen');
    write(g, 1, 38, `TOY FREDDY ${tfrScore(A.game)}`, 'c-tfr');
    GAMES[A.game].draw(s, g);
    const help = A.game === 'drive' ? '<- -> or click a side: steer' : 'Enter, up or click: ' + (A.game === 'flappy' ? 'flap' : A.game === 'knife' ? 'throw' : 'pick');
    write(g, 14, 2, help + ' · Backspace: stop', 'dim');
    return;
  }
  // Clear the room's own sign under the cabinets, so the scores can go there.
  for (let r = 9; r <= 13; r++) write(g, r, 1, ' '.repeat(45));
  if (G.t < A.overUntil) { write(g, 10, 10, `  GAME OVER · SCORE ${A.lastScore}  `, 'acc-red blink'); return; }
  for (const [id, from] of CABINETS) {
    write(g, 9, from, GAMES[id].name.padEnd(9).slice(0, 9), 'sign');
    write(g, 10, from, `TF  ${tfrScore(id)}`, 'c-tfr');
    write(g, 11, from, `YOU ${A.best[id]}`, A.best[id] > tfrScore(id) ? 'acc-green' : 'dim');
  }
  const goal = spOn('tfr') ? `Beat ALL FOUR TF scores by 6 AM! (${Object.keys(G.arc.won).length}/4)` : 'Click a cabinet. Beat a TF score by 6 AM!';
  write(g, 13, 2, G.tfr.beaten ? 'High score beaten! Toy Freddy is happy.' : goal, G.tfr.beaten ? 'acc-green' : 'acc-yellow');
}
