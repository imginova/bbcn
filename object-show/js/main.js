/* =====================================================================
   main.js: starts everything, and runs the animation LOOP for
   mini-games.

   requestAnimationFrame asks the browser to call `loop` just before it
   next draws the screen (about 60 times a second). The loop only runs
   while a mini-game is on: menus and episodes are redrawn when
   something changes instead, so an open tab costs almost nothing.
   ===================================================================== */

let lastFrame = 0;
let looping = false;

function loop(now) {
  if (!MG) { looping = false; return; }
  // dt = seconds since the last frame. It's capped so a slow frame (or a
  // tab that was in the background) can't make things jump too far at once.
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  mgUpdate(dt);
  renderMinigame();
  requestAnimationFrame(loop);
}

// Starts the loop if it isn't running (called when a mini-game starts).
function wakeLoop() {
  if (looping) return;
  looping = true;
  lastFrame = performance.now();
  requestAnimationFrame(loop);
}

// A way to poke at the game from the browser console while testing,
// e.g. objectShow.S to see the season.
window.objectShow = { get S() { return S; }, get MG() { return MG; } };

function boot() {
  buildCreate();
  buildSetup();
  renderTitle();
  show('title');
}

boot();
