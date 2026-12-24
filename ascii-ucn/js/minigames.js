/* =====================================================================
   minigames.js: the GAMES tab on the monitor (on request, 2026-12-23).
   Four little games you play right on the monitor, and every point you
   score earns a Fazcoin (more the longer a run lasts: see the long-run
   bonus below). They're the four games Toy Freddy brings to
   his arcade in Five Gamer Nights (Lock Pick, Flappy, Motorist and
   Knife throw), made smaller to fit this game's 40 x 11 camera picture.
   Here there are no high scores to beat: just coins.

   The catch: playing keeps the monitor up, so it uses power like the
   cameras, and you can't watch the office (or the cameras) while you
   play. Leaving the tab or lowering the monitor PAUSES the game (come
   back and press Enter or click to carry on); the night ending stops it.

   Controls while a game is on: Enter, the up arrow or a click on the
   picture is the game's action (pick, flap, throw); the left and right
   arrows (or clicking the left or right half) steer the car in
   Motorist; Backspace or the Stop button quits.

   Each game is an object with:
     name           shown on the list and the picture
     how            a one-line "how to play" for the menu (27 characters at most)
     help           the controls, shown under the picture
     start()        a fresh game: returns its STATE (an object with
                    everything about this one game, like s.score)
     step(s, dt)    one moment of play (dt = seconds since the last
                    one); returns false when you've lost
     act(s, key)    the player did something: 'go', 'left' or 'right';
                    returns false if that lost the game
     draw(s, g)     draws the game into the picture g (40 x 11)
   A game calls minigamePoint(s) for every point, which also pays the
   Fazcoin.
   ===================================================================== */

// The size of the picture: the same as a camera picture (feedGrid in render.js).
const MG_W = 40, MG_H = 11;

// The LONG-RUN BONUS (on request, 2026-12-23: "have games give more coins for keeping it going long
// enough", then "every 10 times you get a point, or every round for games that have those"): the
// further one run of a game goes, the more each point pays. A run starts at x1, and the bonus goes up by
// one every MG_BONUS_EVERY points, up to MG_BONUS_MAX. A game with ROUNDS counts those instead: it keeps
// s.rounds (Knife throw: one round per log). Losing, quitting or looking away ends the run, so the next
// one starts at x1 again.
const MG_BONUS_EVERY = 10;   // points for each step up
const MG_BONUS_MAX = 5;      // the most it can reach: x5
const minigameBonus = s => Math.min(MG_BONUS_MAX, 1 + (s.rounds ?? Math.floor(s.score / MG_BONUS_EVERY)));

// One point: the score goes up and you get Fazcoins (earnCoin in game.js plays the coin sound):
// one, times the long-run bonus. s.coins adds up what this run has paid.
function minigamePoint(s) {
  const pay = minigameBonus(s);
  s.score++;
  s.coins = (s.coins || 0) + pay;
  earnCoin(pay);
  minigameBonusChime(s, pay);
}
// A rising chime when the bonus has just gone up (after a point, or after a round ends).
function minigameBonusChime(s, before) {
  if (minigameBonus(s) > before) [0, 1, 2].forEach(i => sfx.tone(660 + i * 220, 0.1, { type: 'square', vol: 0.08, delay: i * 0.08 }));
}

const MINIGAMES = {
  // ---------- lock pick ----------
  // A pin slides back and forth along the lock; press when it's inside the [===] sweet spot. Every pin
  // you set makes the next one faster and the spot smaller. One miss and the lock jams.
  // The track is 36 cells long (columns 2 to 37). The pin counts as being where it's DRAWN (its rounded
  // position), so what you see is exactly what counts.
  lock: {
    name: 'LOCK PICK',
    how: 'stop the pin on the [===]',
    help: 'Enter, up or click: pick',
    start: () => ({ score: 0, x: 0, dir: 1, speed: 13, spot: 18, width: 5 }),
    step(s, dt) {
      s.x += s.dir * s.speed * dt;
      if (s.x <= 0) { s.x = 0; s.dir = 1; }
      if (s.x >= 35) { s.x = 35; s.dir = -1; }
      return true;
    },
    act(s, key) {
      if (key !== 'go') return true;
      const pin = Math.round(s.x), w = Math.round(s.width);
      if (pin < s.spot || pin > s.spot + w) return false;   // missed the spot: the lock jams
      minigamePoint(s);
      s.speed = Math.min(34, s.speed + 2.2);    // faster each pin, but never too fast to see
      s.width = Math.max(2, s.width - 0.5);     // and a smaller spot (at least 3 cells wide)
      s.spot = Math.floor(rand(0, 36 - Math.round(s.width)));
      return true;
    },
    draw(s, g) {
      write(g, 1, 12, '.--------------.', 'dim');
      write(g, 2, 12, '|  ( LOCKED )  |', 'dim');
      write(g, 3, 12, "'------()------'", 'dim');
      write(g, 7, 1, '[' + '-'.repeat(36) + ']', 'dim');
      write(g, 7, 2 + s.spot, '='.repeat(Math.round(s.width) + 1), 'acc-green');
      write(g, 8, 2 + Math.round(s.x), '^', 'acc-yellow');
      write(g, 9, 2 + Math.round(s.x), '|', 'acc-yellow');
    },
  },

  // ---------- flappy ----------
  // A little bird (>) that falls; flap to go up through the gaps in the pipes. It hovers until your first
  // flap, so you're never caught off guard. Each gap is 4 rows tall.
  flappy: {
    name: 'FLAPPY',
    how: 'flap through the pipes',
    help: 'Enter, up or click: flap (the first flap starts it)',
    start: () => ({ score: 0, y: 5, vy: 0, pipes: [], next: 0.8, ready: false }),
    step(s, dt) {
      if (!s.ready) return true;                 // waiting for the first flap
      s.vy = Math.min(12, s.vy + 22 * dt);        // gravity pulls it down (but not faster than 12 rows a second)
      s.y += s.vy * dt;
      s.next -= dt;
      if (s.next <= 0) { s.pipes.push({ x: MG_W - 1, gap: Math.floor(rand(1, 7)) }); s.next = 2; }
      const row = Math.round(s.y);
      for (const p of s.pipes) {
        const before = p.x;
        p.x -= 10 * dt;
        if (before >= 7.5 && p.x < 7.5) minigamePoint(s);   // it just went past the bird (column 8)
        if (Math.round(p.x) === 8 && (row < p.gap || row > p.gap + 3)) return false;   // hit the pipe
      }
      s.pipes = s.pipes.filter(p => p.x > -1);
      return row >= 0 && row <= MG_H - 1;         // flew off the top or fell off the bottom
    },
    act(s, key) {
      if (key === 'go') {
        s.ready = true;
        s.vy = -7;
        sfx.tone(700, 0.06, { type: 'triangle', vol: 0.08, slide: 300 });   // a little "flap"
      }
      return true;
    },
    draw(s, g) {
      for (const p of s.pipes) for (let r = 0; r < MG_H; r++) {
        if (r < p.gap || r > p.gap + 3) write(g, r, Math.round(p.x), '#', 'acc-green');
      }
      write(g, Math.round(s.y), 8, '>', 'acc-yellow');
      if (!s.ready) write(g, 10, 12, 'flap to start!', 'dim blink');
    },
  },

  // ---------- motorist ----------
  // A car at night on a three-lane road. Cars come the other way: change lanes to dodge them. When two
  // come side by side, one lane is always left free.
  drive: {
    name: 'MOTORIST',
    how: 'dodge the cars: <- ->',
    help: 'Left / right arrows or click a side: steer',
    start: () => ({ score: 0, lane: 1, cars: [], next: 0.6, speed: 6, road: 0 }),
    step(s, dt) {
      s.next -= dt;
      if (s.next <= 0) {
        const lane = Math.floor(rand(0, 3));
        s.cars.push({ lane, y: -0.4 });
        // The further you get, the more often two cars come side by side (one lane left free).
        if (Math.random() < Math.min(0.6, s.score / 30)) s.cars.push({ lane: (lane + pick([1, 2])) % 3, y: -0.4 });
        // The next car comes sooner the further you get, but never less than 6 rows behind this one, so
        // there's always time to cross two lanes between them (that's what keeps it fair when it's fast).
        s.next = Math.max(6 / s.speed, 1.2 - s.score * 0.025);
      }
      s.speed = Math.min(14, 6 + s.score * 0.3);   // rows per second, faster as you go
      s.road += s.speed * dt;                       // moves the dashes down the road
      for (const car of s.cars) {
        car.y += s.speed * dt;
        // Your car fills rows 8 and 9: a car drawn on either of them in your lane is a crash.
        const row = Math.round(car.y);
        if (car.lane === s.lane && (row === 8 || row === 9)) return false;
      }
      for (const car of s.cars) if (car.y >= MG_H) minigamePoint(s);   // it went past you
      s.cars = s.cars.filter(car => car.y < MG_H);
      return true;
    },
    act(s, key) {
      if (key === 'left') s.lane = Math.max(0, s.lane - 1);
      if (key === 'right') s.lane = Math.min(2, s.lane + 1);
      return true;
    },
    draw(s, g) {
      // The road: edges in columns 7 and 32, lanes starting at columns 10, 18 and 26, dashes between them.
      for (let r = 0; r < MG_H; r++) {
        write(g, r, 7, '|', 'dim');
        write(g, r, 32, '|', 'dim');
        if ((r - Math.floor(s.road)) % 3 === 0) { write(g, r, 15, ':', 'dim'); write(g, r, 24, ':', 'dim'); }
      }
      const laneCol = lane => 10 + lane * 8;
      for (const car of s.cars) write(g, Math.round(car.y), laneCol(car.lane), '[##]', 'acc-red');
      write(g, 8, laneCol(s.lane), '[^^]', 'acc-sky');
      write(g, 9, laneCol(s.lane), 'o  o', 'acc-sky');
    },
  },

  // ---------- knife throw ----------
  // A log spins; throw knives into it. Hit a knife that's already stuck there and it's over. Every
  // 10 knives the log breaks and a faster one comes. The log has 20 slots; the one in front of your knife
  // (the middle column) is where the next knife goes.
  knife: {
    name: 'KNIFE THROW',
    how: 'miss the other knives',
    help: 'Enter, up or click: throw',
    start: () => ({ score: 0, rounds: 0, rot: 0, speed: 3, dir: 1, knives: [], turnT: 2 }),
    step(s, dt) {
      s.rot = (s.rot + s.dir * s.speed * dt + 20) % 20;
      s.turnT -= dt;
      if (s.turnT <= 0) { s.dir = Math.random() < 0.5 ? -s.dir : s.dir; s.turnT = rand(1, 3); }   // sometimes it turns
      return true;
    },
    act(s, key) {
      if (key !== 'go') return true;
      const slot = Math.round(s.rot) % 20;
      if (s.knives.includes(slot)) return false;   // clang: hit another knife
      s.knives.push(slot);
      minigamePoint(s);
      if (s.knives.length >= 10) {   // the log breaks: a new, faster one, and the next round (the bonus goes up)
        const before = minigameBonus(s);
        s.knives = [];
        s.speed = Math.min(8, s.speed + 1.2);
        s.rounds++;
        minigameBonusChime(s, before);
      }
      return true;
    },
    draw(s, g) {
      // The log, seen side-on: 19 of its 20 slots across, the one in front of you in the middle (column 20).
      for (let k = -9; k <= 9; k++) {
        const slot = (Math.round(s.rot) + k + 20) % 20, col = 20 + k * 2;
        write(g, 1, col, '=', 'acc-orange');
        write(g, 2, col, '#', 'acc-orange');
        if (s.knives.includes(slot)) { write(g, 3, col, '|', 'acc-grey'); write(g, 4, col, 'T', 'acc-grey'); }
      }
      write(g, 8, 20, '|', 'acc-grey');
      write(g, 9, 20, 'T', 'acc-grey');
      write(g, 10, 1, `LOG ${s.knives.length}/10`, 'dim');
    },
  },
};
// The order they're listed in on the tab.
const MINIGAME_ORDER = ['lock', 'flappy', 'drive', 'knife'];

// ---------- the state ----------
// Everything about the GAMES tab tonight lives in G.mg, made the first time it's needed (so a new night,
// which makes a new G, always starts with no game on):
//   game        which game is being played (null on the menu)
//   held        true while that game is paused (you left the tab or lowered the monitor)
//   s           that game's state
//   last        the game played last (Enter on the menu plays it again)
//   best        your best score on each game tonight
//   overUntil   a GAME OVER screen shows until then (G.real seconds)
//   lastScore   the score of the game that just ended
function minigameState() {
  if (!G.mg) G.mg = { game: null, s: null, last: null, best: {}, overUntil: 0, lastScore: 0 };
  return G.mg;
}
// Is the GAMES tab in front of you right now (the monitor up, on that tab, with power)?
const onGamesTab = () => !!G && G.cam && G.tab === 'games' && !G.powerOut;
// Is a game being played right now?
const playingMinigame = () => !!G && !!G.mg && !!G.mg.game;

// ---------- each moment (update in game.js calls this) ----------
function updateMinigame(dt) {
  if (!playingMinigame()) return;
  const M = G.mg;
  // Leaving the tab or lowering the monitor PAUSES the game (on request, 2026-12-23: it used to end it):
  // it waits, score and bonus kept, until you come back and press Enter or click (see minigameAct).
  if (!onGamesTab()) { M.held = true; return; }
  if (M.held) return;
  if (!MINIGAMES[M.game].step(M.s, dt)) stopMinigame(true);
  dirty = true;   // redraw every frame while playing, so fast things move smoothly
}

// Start game `id` (from the list on the tab, or Enter on the menu).
function startMinigame(id) {
  if (!onGamesTab() || G.paused || G.over || !MINIGAMES[id]) return;
  const M = minigameState();
  M.game = id;
  M.last = id;
  M.s = MINIGAMES[id].start();
  M.held = false;
  M.overUntil = 0;
  sfx.click();
  dirty = true;
}
// Stop the game. `lost` = you lost (a buzz and the GAME OVER screen); otherwise you quit or looked away.
function stopMinigame(lost) {
  const M = G && G.mg;
  if (!M || !M.game) return;
  M.best[M.game] = Math.max(M.best[M.game] || 0, M.s.score);
  M.lastScore = M.s.score;
  M.lastCoins = M.s.coins || 0;
  M.overUntil = lost ? G.real + 1.5 : 0;
  M.game = null;
  M.s = null;
  M.held = false;
  if (lost) sfx.deny();
  dirty = true;
}

// ---------- controls ----------
// The player did something: 'go', 'left' or 'right'. On the menu (after the GAME OVER screen), 'go'
// plays the last game again.
function minigameAct(key) {
  if (!onGamesTab() || G.paused || G.over) return;
  const M = minigameState();
  if (!M.game) {
    if (key === 'go' && M.last && G.real >= M.overUntil) startMinigame(M.last);
    return;
  }
  // Paused (you looked away): any action just carries on, so it never counts as a flap or a throw.
  if (M.held) { M.held = false; sfx.click(); dirty = true; return; }
  if (!MINIGAMES[M.game].act(M.s, key)) stopMinigame(true);
  dirty = true;
}
// A key from input.js. Returns true if the GAMES tab used it, so it does nothing else.
// e.key names: 'Enter', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Backspace'.
const MINIGAME_KEYS = { Enter: 'go', ArrowUp: 'go', ArrowLeft: 'left', ArrowRight: 'right', Backspace: 'stop' };
function minigameKey(k) {
  if (!onGamesTab() || !MINIGAME_KEYS[k]) return false;
  if (MINIGAME_KEYS[k] === 'stop') stopMinigame(false);
  else minigameAct(MINIGAME_KEYS[k]);
  return true;
}
// A click on the game picture. `across` is how far across the picture it was, from 0 (left) to 1 (right):
// in Motorist the left half steers left and the right half steers right; in the others it's the action.
function minigameClick(across) {
  const M = G && G.mg;
  if (M && M.game === 'drive') minigameAct(across < 0.5 ? 'left' : 'right');
  else minigameAct('go');
}

// ---------- drawing (renderGamesTab in render.js calls this) ----------
// The picture: the game being played, the GAME OVER screen, or the menu.
function minigameGrid() {
  const M = minigameState(), g = blank(MG_W, MG_H);
  const center = (r, text, cls) => write(g, r, Math.floor((MG_W - text.length) / 2), text, cls);
  if (M.game) {
    MINIGAMES[M.game].draw(M.s, g);
    if (M.held) {
      // A blank box over the middle of the game (each line padded to 32 characters), with the message in it.
      const line = text => text.padStart(Math.floor((32 + text.length) / 2)).padEnd(32);
      center(4, line(''), '');
      center(5, line('PAUSED'), 'acc-yellow');
      center(6, line('Enter or click to carry on'), 'acc-green');
      center(7, line(''), '');
    }
    return g;
  }
  if (G.real < M.overUntil) {
    center(3, 'GAME OVER', 'alert');
    center(5, `SCORE ${M.lastScore}   +${M.lastCoins} $`, 'coin');
    center(7, `Best tonight: ${M.best[M.last] || 0}`, 'dim');
    return g;
  }
  center(0, 'F A Z - G A M E S', 'acc-yellow');
  MINIGAME_ORDER.forEach((id, i) => {
    write(g, 2 + i, 1, MINIGAMES[id].name.padEnd(12), '');
    write(g, 2 + i, 13, MINIGAMES[id].how, 'dim');
  });
  center(6, 'Every point = 1 Fazcoin ($)', 'coin');
  center(7, `+1 bonus every ${MG_BONUS_EVERY} points (up to x${MG_BONUS_MAX})`, 'coin');
  center(8, 'The monitor stays up: it uses power!', 'dim');
  if (M.last) center(10, `Enter: play ${MINIGAMES[M.last].name} again`, 'acc-green');
  else center(10, 'Pick a game above', 'acc-green');
  return g;
}
