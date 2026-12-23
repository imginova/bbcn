/* =====================================================================
   main.js: the GAME LOOP, and starting everything up.

   Loaded LAST, so everything it uses already exists.
   ===================================================================== */

// speed: how fast time runs. 1 is normal; tests can set window.frednomalies.speed = 20 to fast-forward.
let speed = 1;
let looping = false;           // is the loop running right now?
let lastFrame = 0;

// The loop: about 60 times a second the browser calls it (requestAnimationFrame). Each time it moves
// the shift forward by the time that passed, then redraws. It only runs during a shift: on the menus,
// after an ending or while paused it stops itself, so an open copy of the game costs nothing.
function loop(now) {
  if (currentScreen !== 'game' || !G || G.over || G.paused) { looping = false; return; }
  const dt = Math.min(0.1, (now - lastFrame) / 1000);   // never more than 0.1 s at once, even after a hiccup
  lastFrame = now;
  update(dt * speed);
  renderGame();
  requestAnimationFrame(loop);
}
// Start the loop again (after starting a shift or un-pausing), unless it's already running.
function wakeLoop() {
  if (looping) return;
  looping = true;
  lastFrame = performance.now();
  requestAnimationFrame(loop);
}

// A hook for testing from the browser's console: frednomalies.state is the shift in progress.
window.frednomalies = {
  get state() { return G; },
  get speed() { return speed; },
  set speed(s) { speed = s; },
};

function boot() {
  buildTitle();
  renderKeyLabels();
  renderMute();
  show('title');
}
boot();
