// main.js: starts the game and turns key presses and button taps into game actions.
// Arrow keys or WASD walk and move the cursor. Z, Space or Enter is A (talk, confirm).
// X or Backspace is B (cancel). Esc or M opens the menu (or cancels, when a menu is open).

const KEYMAP = {
  ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down",
  ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right",
  z: "a", Z: "a", " ": "a", Enter: "a", x: "b", X: "b", Backspace: "b", Escape: "menu", m: "menu", M: "menu",
};
let lastStep = 0;
document.addEventListener("keydown", e => {
  let k = KEYMAP[e.key];
  if (!k) return;
  e.preventDefault();
  if (k === "menu" && topLayer()) k = "b";
  // Walking repeats while a key is held, but not faster than one step every 120 ms.
  if (k in DIRS && !topLayer() && !UI.battle) {
    const now = performance.now();
    if (now - lastStep < 120) return;
    lastStep = now;
  } else if (e.repeat) return;
  handleKey(k);
});

// On-screen buttons (for phones): each has data-k="up", "a", and so on.
document.addEventListener("pointerdown", e => {
  const btn = e.target.closest("[data-k]");
  if (btn) { e.preventDefault(); handleKey(btn.dataset.k); return; }
  const opt = e.target.closest("[data-opt]");
  if (opt) { e.preventDefault(); clickMenu(+opt.dataset.opt); return; }
  // Summary screen: page tabs and moves can be tapped.
  const page = e.target.closest("[data-spage]");
  if (page) { e.preventDefault(); summaryClick("page", +page.dataset.spage); return; }
  const smove = e.target.closest("[data-smove]");
  if (smove) { e.preventDefault(); summaryClick("move", +smove.dataset.smove); return; }
  if (e.target.closest("#textbox") && topLayer() && topLayer().kind === "text") { e.preventDefault(); handleKey("a"); }
});

// Saves automatically when the tab is hidden, so closing the tab doesn't lose progress.
document.addEventListener("visibilitychange", () => { if (document.hidden && G && G.party.length && !UI.battle) saveGame(); });

function boot() {
  const hasSave = store.get(SAVE_KEY, null);
  $("map").hidden = false;
  $("map").innerHTML = TITLE_ART;
  const opts = hasSave ? ["Continue", "New game"] : ["New game"];
  choose(opts, i => {
    if (hasSave && i === 0 && loadGame()) { showPlaceName(curMap().name); draw(); return; }
    if (hasSave) return choose(["Yes, start over", "No"], j => j === 0 ? startNew() : boot(), { title: "Start a new game? Your old save will be replaced when you next save.", cancel: 1 });
    startNew();
  }, { title: "THE JUAN50 JUAN" });
}
function startNew() {
  newGame();
  draw();
  say(["MOM: Wake up, sleepyhead! Today's the day!", "Professor Cedar wants to see you at his lab. Go on!",
    "(Walk with the arrow keys or WASD. Talk with Z, Space or Enter. Open the menu with Esc or M.)"]);
}

const TITLE_ART = [
  "",
  "   _____ _            ",
  "  |_   _| |_  ___     ",
  "    | | | ' \\/ -_)    ",
  "    |_| |_||_\\___|    ",
  "     _                ___  ___     _ ",
  "  _ | |_  _ __ _ _ _ | __|/ _ \\ _ | |_  _ __ _ _ _ ",
  " | || | || / _` | ' \\|__ \\ (_) | || | || / _` | ' \\",
  "  \\__/ \\_,_\\__,_|_||_|___/\\___/ \\__/ \\_,_\\__,_|_||_|",
  "",
  "        A doubles Pokemon adventure",
].map(l => esc(l)).join("\n");

boot();
