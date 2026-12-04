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
onClick('btnDoorL', () => toggleDoor('L'));
onClick('btnDoorR', () => toggleDoor('R'));
onClick('btnShockL', () => shock('L'));
onClick('btnShockR', () => shock('R'));
onClick('btnGoggles', toggleGoggles);
onClick('btnMonitor', toggleMonitor);
onClick('btnReport', openReport);
onClick('btnInfrared', toggleInfrared);
onClick('btnPA', usePA);
onClick('btnPause', () => setPaused(true));
$('camButtons').addEventListener('click', e => {
  const b = e.target.closest('button[data-cam]');
  if (b) setCam(b.dataset.cam);
});
$('reportPanel').addEventListener('click', e => {
  const kind = e.target.closest('button[data-kind]'), major = e.target.closest('button[data-major]');
  if (kind) report(kind.dataset.kind);
  if (major) reportMajor(major.dataset.major);
  if (e.target.closest('#tabAnomaly')) setReportTab('anomaly');
  if (e.target.closest('#tabMajor')) setReportTab('major');
  if (e.target.closest('#btnReportCancel')) G.reporting = false;
});

// ---------- keys ----------
// e.code names the physical key, so it works on any keyboard layout.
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
  if (G.paused || e.repeat) return;   // holding a key repeats it; every action here only wants the first press
  const n = e.code.startsWith('Digit') ? +e.code.slice(5) : 0;
  // The report panel: Tab switches between ANOMALY and MAJOR, the numbers pick.
  if (G.reporting) {
    if (e.code === 'Tab') { e.preventDefault(); return setReportTab(G.reportTab === 'anomaly' ? 'major' : 'anomaly'); }
    if (n) return G.reportTab === 'anomaly' ? report(KIND_IDS[n - 1]) : reportMajor(G.D.majors[n - 1]);
  }
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') return toggleDoor('L');
  if (e.code === 'KeyD' || e.code === 'ArrowRight') return toggleDoor('R');
  if (e.code === 'KeyQ') return shock('L');
  if (e.code === 'KeyE') return shock('R');
  if (e.code === 'KeyG') return toggleGoggles();
  if (e.code === 'KeyR') return openReport();
  if (e.code === 'KeyI') return toggleInfrared();
  if (e.code === 'KeyX') return usePA();
  if (e.code === 'Space' || e.code === 'KeyS') { e.preventDefault(); return toggleMonitor(); }
  if (n && G.monitor) return setCam(camRooms()[n - 1]);
});

// Switching to another tab or window pauses the shift.
window.addEventListener('blur', () => { if (currentScreen === 'game') setPaused(true); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (currentScreen === 'game') setPaused(true); sfx.sleep(); } else sfx.wake();
});
