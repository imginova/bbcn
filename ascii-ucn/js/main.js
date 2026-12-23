/* =====================================================================
   main.js: starts the game and runs the GAME LOOP.

   Loaded LAST, after every other file is ready.

   A game loop is the heartbeat of almost every video game:
     1. work out how much time passed since last time (dt)
     2. update the rules by that much time   (game.js: update)
     3. redraw the screen                    (render.js: renderGame)
     4. ask the browser to do it all again on the next frame
   requestAnimationFrame(loop) means "call loop() right before the
   screen next refreshes", usually 60 times a second.
   ===================================================================== */

let speed = 1;   // 1 = normal speed. Raise it to fast-forward when testing (see asciiUcn below).

let lastTime = performance.now();
let sinceRender = 0;
let looping = false;   // is the loop running right now? (see wakeLoop below)

function loop(now) {
  // Seconds since the last frame. Capped at 0.1 so that if the computer stalls, the game doesn't jump
  // ahead by a huge amount in one go.
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (currentScreen === 'game' && G && !G.over) {
    if (!G.paused) update(dt * speed);
    // Redraw about 15 times a second, or straight away if something important changed. (While the
    // flashlight is on, every frame, so the light keeps up with the mouse.)
    sinceRender += dt;
    if (!G.over && (dirty || flashOn() || sinceRender > 1 / 15)) {
      renderGame(now);
      dirty = false;
      sinceRender = 0;
    }
  }
  // Keep going only while a night is being played: on every other screen and while paused, the loop
  // stops itself and costs the computer nothing. wakeLoop() restarts it.
  if (currentScreen === 'game' && G && !G.over && !G.paused) requestAnimationFrame(loop);
  else looping = false;
}

// Start the loop again (when a night starts, and when you unpause). Calling it twice never makes two loops.
function wakeLoop() {
  if (looping) return;
  looping = true;
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

// A testing helper you can use from the browser's developer console:
//   asciiUcn.state          look at everything about the current night
//   asciiUcn.speed = 20     make time pass 20 times faster
//   asciiUcn.state.t = 269  jump to one second before 6 AM
window.asciiUcn = {
  get state() { return G; },
  get speed() { return speed; },
  set speed(v) { speed = Math.max(0.1, Number(v) || 1); },
};

// Each character's color as a CSS class (.c-fre, .c-bon...), made from the `color` in its defChar, so
// adding a character never needs a change to style.css. A black character (outline: true) gets a thin
// white glow around each letter, or it would vanish on the dark background.
function addCharColors() {
  const glow = 'text-shadow: 0 0 1px #fff, 0 0 1px #fff, 0 0 2px #fff;';
  const css = CHARS.map(c => `.c-${c.id} { color: ${c.color || 'var(--fg)'};${c.outline ? ' ' + glow : ''} }`).join('\n');
  const tagEl = document.createElement('style');
  tagEl.textContent = css;
  // prepend puts it BEFORE style.css, so the accent colors in style.css (eyes, hats...) still win over a
  // character's main color on the cells that have both.
  document.head.prepend(tagEl);
}

// Start everything: load what's saved, build the custom night grid and How to play, and show the title.
// (The loop doesn't start yet: startNight in game.js wakes it when a night begins.)
function boot() {
  loadProgress();
  addCharColors();
  $('titleTags').innerHTML = CHARS.map(c => iconHtml(c)).join('');
  $('titleCount').textContent = CHARS.length;
  buildSetup();
  buildHowto();
  renderMute();
  renderInfoMode();
  show('title');
}
boot();
