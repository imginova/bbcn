/* =====================================================================
   input.js: everything the player DOES: keys, clicks and taps.

   Each listener just calls a function from game.js or screens.js.
   ===================================================================== */

// A shortcut: run `fn` when the element with this id is clicked. The () => fn() stops the click event
// itself being passed into fn by accident.
const onClick = (id, fn) => $(id).addEventListener('click', () => fn());

// ---------- title, shift notes, endings ----------
$('week').addEventListener('click', e => {
  const b = e.target.closest('button[data-day]');
  if (b && !b.disabled) { sfx.init(); openMemo(+b.dataset.day); }
});
onClick('btnClockIn', () => startDay(memoDay));
onClick('btnMemoBack', goTitle);
onClick('btnRetry', () => startDay(G.day));
onClick('btnScareTitle', goTitle);
onClick('btnNextDay', () => openMemo(G.day + 1));
onClick('btnWinTitle', goTitle);
onClick('btnResume', () => setPaused(false));
onClick('btnQuit', goTitle);
onClick('btnHowto', () => setHowto(true));
onClick('btnHowtoClose', () => setHowto(false));
onClick('btnMute', () => { sfx.init(); sfx.setMuted(!sfx.muted); renderMute(); });

// ---------- the shift's buttons ----------
onClick('btnGoggles', toggleGoggles);
onClick('btnMonitor', toggleMonitor);
onClick('btnReport', openReport);
onClick('btnPause', () => setPaused(true));
onClick('btnDoor', toggleDoor);
onClick('btnFlash', useFlash);
onClick('btnPA', useAnnouncement);
$('camButtons').addEventListener('click', e => {
  const b = e.target.closest('button[data-cam]');
  if (b) setCam(b.dataset.cam);
});
$('reportPanel').addEventListener('click', e => {
  const b = e.target.closest('button[data-kind]');
  if (b) report(b.dataset.kind);
  if (e.target.closest('#btnReportCancel')) G.reporting = false;
});
// The walking buttons work while HELD, like the keys. pointerdown/up cover the mouse and fingers;
// pointerleave and pointercancel let go if the pointer slides off the button.
const WALK_BUTTONS = { 'go-up': 'fwd', 'go-down': 'back', 'go-left': 'left', 'go-right': 'right' };
for (const [id, dir] of Object.entries(WALK_BUTTONS)) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); sfx.init(); held[dir] = true; });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { held[dir] = false; });
}

// ---------- keys ----------
// Which held key walks which way. e.code names the physical key, so it works on any keyboard layout.
const WALK_KEYS = {
  KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyQ: 'sl', KeyE: 'sr',
};
document.addEventListener('keydown', e => {
  sfx.init();
  if (e.code === 'KeyM') { sfx.setMuted(!sfx.muted); renderMute(); return; }
  if (!$('howto').hidden) { if (e.code === 'Escape') setHowto(false); return; }
  if (currentScreen === 'memo' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); return startDay(memoDay); }
  if (currentScreen !== 'game' || !G) return;
  if (G.over) { if (e.code === 'Enter' && !$('scareText').hidden) startDay(G.day); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (e.code === 'Escape' && G.reporting) { G.reporting = false; return; }
    return setPaused(!G.paused);
  }
  if (G.paused) return;
  if (WALK_KEYS[e.code]) { held[WALK_KEYS[e.code]] = true; e.preventDefault(); return; }
  if (e.repeat) return;   // holding a key down repeats it; for toggles we only want the first press
  if (e.code === 'KeyG') return toggleGoggles();
  if (e.code === 'KeyR') return openReport();
  if (e.code === 'KeyF') return toggleDoor();
  if (e.code === 'KeyV') return useFlash();
  if (e.code === 'KeyX') return useAnnouncement();
  if (e.code === 'Space' || e.code === 'KeyC') { e.preventDefault(); return toggleMonitor(); }
  const n = e.code.startsWith('Digit') ? +e.code.slice(5) : 0;
  if (n && G.reporting) return report(KIND_IDS[n - 1]);
  if (n && G.monitor) return setCam(camRooms()[n - 1]);
});
document.addEventListener('keyup', e => { if (WALK_KEYS[e.code]) held[WALK_KEYS[e.code]] = false; });

// Switching to another tab or window pauses the shift (and lets go of every key, since we'd never
// see them being released).
window.addEventListener('blur', () => { if (currentScreen === 'game') setPaused(true); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (currentScreen === 'game') setPaused(true); sfx.sleep(); } else sfx.wake();
});
