/* =====================================================================
   main.js: starts everything up. Loaded LAST.

   There is no game loop here: the game only changes when you click,
   or when the bot takes a step (screens.js, runBot). Nothing runs in
   the background while you're on a menu.
   ===================================================================== */

// A hook for testing in the browser console: tabsCards.state is the
// current match.
window.tabsCards = { get state() { return S; }, ui, save };

function boot() {
  loadSave();
  loadAchievements();
  show('title');
  checkAch();   // past play counts: earn whatever your saved stats and cards already prove
}

boot();
