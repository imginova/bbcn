/* =====================================================================
   main.js: starts the game and runs the fight, 60 times a second.

   G holds everything about the fight that's going on: the fighters,
   the stage, projectiles, effects, the camera, the clock (G.t, in
   frames). step() advances the fight by exactly one frame; the loop
   calls it as many times as real time asks for (so the game runs at
   the same speed on fast and slow screens).

   The loop only runs during a fight: on the menus and while paused it
   stops itself, so an open tab costs almost nothing.
   ===================================================================== */

let G = null;
let paused = false;
let loopRunning = false;
let lastTime = 0, acc = 0;
// window.pixelBrawl.speed = 10 fast-forwards (for testing).
let speed = 1;

// Starts a fight from a setup made by makeFightSetup (screens.js).
function startFight(fs) {
  lastSetup = fs;
  const stage = STAGES[fs.stage];
  // Platforms are copied so moving ones start from the same place every fight.
  stage.platforms = (stage.basePlatforms || (stage.basePlatforms = stage.platforms.map(p => Object.assign({}, p)))).map(p => Object.assign({}, p));
  G = {
    t: 0, stage, rules: fs.rules, fighters: [], projs: [], fx: [],
    cam: { x: 0, y: -50, zoom: 1 }, shake: 0, finalT: 0,
    count: 200, over: false, overT: 0, timeLeft: fs.rules.time * 3600,
    ball: null, ballNext: randInt(BALL_WAIT[0], BALL_WAIT[1]),
  };
  G.ledges = ledgesOf(stage);
  fs.players.forEach((p, k) => {
    const [sx, sy] = stage.spawns[k % stage.spawns.length];
    const f = makeFighter(FIGHTERS[p.fighter], p.slot, {
      cpu: p.cpu, level: p.level, alt: p.alt, stocks: fs.rules.mode === 'stock' ? fs.rules.stocks : 99,
      x: sx, y: sy, face: sx > 0 ? -1 : 1,
    });
    G.fighters.push(f);
    if (f.def.duo) G.fighters.push(makePartner(f));
  });
  // Everyone starts standing on whatever is under them.
  for (const f of G.fighters) {
    f.vy = 1;
    for (let k = 0; k < 120 && !f.ground; k++) moveFighter(f);
    f.state = 'idle';
  }
  if (stage.start) stage.start(G);
  updateCamera(true);
  show('fight');
  paused = false;
  $('pause').hidden = true;
  sfx.wake();
  music.play(stage.music);
  wakeLoop();
}

function endFight() {
  music.stop();
  if (G) G.ended = true;
}

function setPaused(p) {
  if (!G || G.over || currentScreen !== 'fight') return;
  paused = p;
  $('pause').hidden = !p;
  if (p) { music.stop(); keysDown.clear(); }
  else { music.play(G.stage.music); wakeLoop(); }
}

/* ----- One frame of the fight ----- */
function step() {
  G.t++;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - 0.4);
  if (G.finalT > 0) G.finalT--;

  // Countdown: 3, 2, 1, GO! Nobody can move until it's done.
  if (G.count > 0) {
    G.count--;
    if (G.count % 50 === 0 && G.count > 0) sfx.play(G.count === 50 ? 'go' : 'count');
  }
  const frozen = G.count > 50 || G.over;

  // 1. Controls.
  for (const f of G.fighters) {
    if (f.isPartner) continue;
    if (frozen) f.in = blankInput();
    else if (f.cpu) updateCPU(f);
    else f.in = readPlayerInput(f);
    f.inputHist.push(f.in);
    if (f.inputHist.length > 30) f.inputHist.shift();
  }
  for (const f of G.fighters) {
    if (!f.isPartner) continue;
    if (frozen) f.in = blankInput(); else updatePartner(f);
  }

  // 2. The stage (moving platforms, hazards).
  if (G.stage.update) {
    const before = G.stage.platforms.map(p => ({ x: p.x, y: p.y }));
    G.stage.update(G.t);
    carryFighters(before);
  }

  // 3. Fighters, projectiles, hits.
  for (const f of G.fighters) { updateFighter(f); cpuLanded(f); }
  updateProjectiles();
  resolveHits();
  updateBall();
  updateFx();

  // 4. Blast zones.
  const b = G.stage.blast;
  for (const f of G.fighters) {
    if (f.state === 'dead') continue;
    const out = f.x < b.l || f.x > b.r || f.y > b.b || (f.y - f.h < b.t && (f.state === 'hitstun' || f.launch));
    if (out) {
      koFighter(f);
      if (!f.isPartner && f.stocks <= 0) f.outAt = G.t;
    }
    // Don't float away above the top when not launched.
    if (f.y - f.h < b.t) f.y = b.t + f.h;
  }

  // 5. Is the fight over?
  if (!G.over) {
    if (G.rules.mode === 'time' && G.count <= 0) G.timeLeft--;
    const alive = G.fighters.filter(f => !f.isPartner && (f.stocks > 0));
    const humansLeft = G.fighters.some(f => !f.isPartner && !f.cpu && f.stocks > 0);
    if ((G.rules.mode === 'stock' && (alive.length <= 1 || !humansLeft && alive.length <= 1)) ||
        (G.rules.mode === 'time' && G.timeLeft <= 0)) {
      G.over = true;
      G.overT = 0;
      G.overText = G.rules.mode === 'time' ? 'TIME!' : 'GAME!';
      sfx.play('game');
      music.stop();
    }
  } else if (++G.overT > 150) {
    endFight();
    showResults();
    return;
  }

  updateCamera(false);
}

/* ----- The loop ----- */
function wakeLoop() {
  if (loopRunning) return;
  loopRunning = true;
  lastTime = performance.now();
  acc = 0;
  requestAnimationFrame(loop);
}

function loop(now) {
  if (currentScreen !== 'fight' || paused || !G || G.ended) {
    loopRunning = false;
    if (paused) pollPausedPad();
    return;
  }
  acc += Math.min(100, now - lastTime) * speed;
  lastTime = now;
  // Slow motion for the last hit of the game, like Smash.
  const frameMs = 1000 / FPS * (G.over && G.overT < 40 ? 3 : 1);
  let n = 0;
  while (acc >= frameMs && n < 60 * Math.max(1, speed)) {
    step();
    acc -= frameMs;
    n++;
    if (currentScreen !== 'fight') break;
  }
  if (currentScreen === 'fight') renderFight();
  requestAnimationFrame(loop);
}

// While paused, keep checking the gamepad's start button (slowly, every 200 ms).
function pollPausedPad() {
  if (!paused) return;
  pollPadPause();
  if (paused) setTimeout(pollPausedPad, 200);
}

// Hidden tab: pause, and let the sound engine sleep.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (currentScreen === 'fight' && G && !G.over) setPaused(true); sfx.sleep(); }
  else sfx.wake();
});

/* ----- The test hook: window.pixelBrawl lets tests (and curious people) look inside. ----- */
window.pixelBrawl = {
  get G() { return G; },
  get speed() { return speed; },
  set speed(v) { speed = v; },
  step, startFight, makeFightSetup, FIGHTERS, STAGES,
};

/* ----- Start-up ----- */
function boot() {
  wireMenus();
  updateSoundButton();
  drawTitleArt();
  // The pixel font may load after the first drawing; redraw when it's ready.
  if (document.fonts && document.fonts.load) document.fonts.load("8px 'Press Start 2P'").then(drawTitleArt).catch(() => {});
  show('title');
}
boot();
