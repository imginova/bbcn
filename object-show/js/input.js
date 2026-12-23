/* =====================================================================
   input.js: everything the player DOES: clicks, taps and keys.

   Almost every button has a data-act="something" attribute. Instead of
   giving each button its own listener, one listener on the whole page
   looks for the nearest data-act and runs ACTIONS[something]. That way
   buttons that screens.js draws later work too, with no extra wiring.
   ===================================================================== */

const ACTIONS = {
  // ----- Title -----
  newGame() { fillCreate(); show('create'); },
  continue() {
    const saved = store.get('season', null);
    if (!saved) return renderTitle();
    S = saved;
    ffLines = [];
    show('show');
    renderShow();
  },
  howto() { $('howto').hidden = false; },
  closeHowto() { $('howto').hidden = true; },
  toTitle() { stopTimers(); renderTitle(); show('title'); },

  // ----- Your object -----
  pickSym(el) { $('meSym').value = el.dataset.sym; readCreate(); },
  pickColor(el) { ME.color = el.dataset.color; readCreate(); },
  pickTag(el) {
    const t = el.dataset.tag;
    if (ME.tags.includes(t)) ME.tags = ME.tags.filter(x => x !== t);
    else if (ME.tags.length < 3) ME.tags.push(t);
    readCreate();
  },
  toSetup() {
    readCreate();
    if (!ME.name.trim()) { $('meName').focus(); return; }
    if (!CAST_NAMES.length) CAST_NAMES = randomCastNames(SETTINGS.size - 1, ME);
    // If the player took a symbol or name that's already in the cast, swap that object out.
    CAST_NAMES = CAST_NAMES.map(n => {
      const o = OBJECTS.find(x => x.name === n);
      return o.sym === firstChar(ME.sym) || n.toLowerCase() === ME.name.trim().toLowerCase() ? swapCastName(CAST_NAMES, ME) || n : n;
    });
    renderSetup();
    show('setup');
  },
  toCreate() { fillCreate(); show('create'); },

  // ----- Setup -----
  rerollCast() { CAST_NAMES = randomCastNames(SETTINGS.size - 1, ME); renderSetup(); },
  swapCast(el) {
    const name = swapCastName(CAST_NAMES, ME);
    if (name) CAST_NAMES[Number(el.dataset.i)] = name;
    renderSetup();
  },
  inspectObj(el) { inspectObject(el.dataset.name); },
  inspectMe() { openInspect(playerContestant(ME)); },
  startSeason() {
    readSetup();
    newSeason(SETTINGS, ME, CAST_NAMES);
    ffLines = [];
    targetId = null;
    show('show');
    renderShow();
  },
  rematch() {
    CAST_NAMES = randomCastNames(SETTINGS.size - 1, ME);
    newSeason(SETTINGS, ME, CAST_NAMES);
    ffLines = [];
    targetId = null;
    show('show');
    renderShow();
  },

  // ----- Cards -----
  inspect(el) { openInspect(byId(Number(el.dataset.id))); },
  inspectTarget() { if (targetId !== null) openInspect(byId(targetId)); },
  closeInspect() { $('inspect').hidden = true; },

  // ----- Social -----
  act(el) {
    if (S.cur.actionsLeft <= 0) return;
    const type = el.dataset.type;
    doAction(type, type === 'campaign' ? undefined : targetId);
  },
  say(el) {
    if (S.cur.actionsLeft <= 0) return;
    doAction('say', targetId, { key: el.dataset.key, about: aboutId === null ? undefined : aboutId });
  },
  reply(el) { replyEncounter(Number(el.dataset.i)); },
  // Using a token (tokens.js). data-arg is the team, alliance or object it's used on.
  token(el) {
    const key = el.dataset.token, arg = Number(el.dataset.arg);
    const line = {
      win: useWin, spy: useSpy, double: useDouble, immunity: useImmunity, shield: useShield, rejoin: useRejoin,
      swap: () => useSwapTeam(arg), disband: () => useDisband(arg), swapvote: () => useSwapVote(arg), revenge: () => useRevenge(arg),
    }[key]();
    if (!line) return;
    if (key === 'rejoin') {
      // Back in the game: this episode becomes a normal one for you.
      S.cur.actionsLeft = ACTIONS_PER_EP;
      S.cur.actionLog = [line];
      S.phase = 'social';
      stopTimers();
    } else if (S.phase === 'social') S.cur.actionLog.push(line);
    else S.cur.tokenLog = (S.cur.tokenLog || []).concat(line);
    save();
  },
  teamformPlay() {
    startMinigame('teamform', S.cast.map(c => c.id), () => { finishTeamform(); show('show'); renderShow(); });
  },
  leaveAlliance() { doFreeAction('leave'); },
  inviteYes() { doFreeAction('accept'); },
  inviteNo() { doFreeAction('decline'); },
  toChallenge() { S.phase = 'intro'; save(); },

  // ----- Challenge -----
  playChallenge() {
    startMinigame(S.cur.kind, alive().map(c => c.id), scores => { finishChallenge(scores); show('show'); renderShow(); });
  },
  toElim() { S.phase = 'elim'; save(); },

  // ----- Votes -----
  setMode(el) { S.cur.mode = el.dataset.mode; save(); },
  startVote() {
    if (playerVotes()) { S.phase = 'ballot'; save(); }
    else runCurrentVote(null);
  },
  ballot(el) { runCurrentVote([PLAYER, Number(el.dataset.id)]); },
  revealAll() { S.cur.revealed = S.cur.vote.order.length; },
  afterReveal() {
    stopTimers();
    afterReveal();
    window.scrollTo(0, 0);
  },

  // ----- Fast-forward, rejoins -----
  ffSkip() {
    stopTimers();
    for (let guard = 0; S.phase === 'ff' && guard < 200; guard++) {
      const r = autoEpisode();
      if (r) ffLines.push(r);
    }
  },
  rejoinPlay() {
    startMinigame(S.cur.kind, S.cur.cands.slice(), scores => { finishChallenge(scores); show('show'); renderShow(); });
  },
  rejoinWatch() {
    const scores = {};
    S.cur.cands.forEach(id => { scores[id] = simScore(byId(id), S.cur.kind); });
    finishChallenge(scores);
  },
  rejoinBack() { rejoinChallengeDone(); },
  nextStep() { nextStep(); window.scrollTo(0, 0); },

  // ----- Mini-games -----
  mgContinue() { mgContinue(); },
  mgSkip() { mgSkip(); },
};

// One click listener for the whole page.
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || !ACTIONS[el.dataset.act]) return;
  e.preventDefault();
  ACTIONS[el.dataset.act](el);
  // Redraw whatever screen we're on (most actions change something on it).
  if (currentScreen === 'show' && S) renderShow();
});

// Clicking the dark area around a pop-up closes it.
for (const id of ['inspect', 'howto']) {
  $(id).addEventListener('click', e => { if (e.target === $(id)) $(id).hidden = true; });
}

// ----- Forms -----
$('createForm').addEventListener('input', readCreate);
$('createForm').addEventListener('submit', e => e.preventDefault());
$('setupForm').addEventListener('input', readSetup);
$('setupForm').addEventListener('change', readSetup);
$('setupForm').addEventListener('submit', e => e.preventDefault());
// The social "With:" and "Gossip about:" lists live inside #showBody, which is
// redrawn, so listen on the body. Picking someone new redraws (their
// personality shows next to the list).
$('showBody').addEventListener('change', e => {
  if (e.target.id === 'actTarget') { targetId = Number(e.target.value); renderShow(); }
  if (e.target.id === 'actAbout') aboutId = Number(e.target.value);
});

// ----- Keys -----
// Turns a key into one of the mini-game's key names.
function keyName(e) {
  switch (e.code) {
    case 'ArrowLeft': case 'KeyA': return 'left';
    case 'ArrowRight': case 'KeyD': return 'right';
    case 'ArrowUp': case 'KeyW': return 'up';
    case 'ArrowDown': case 'KeyS': return 'down';
    case 'Space': case 'Enter': case 'NumpadEnter': return 'act';
    case 'Digit1': case 'Numpad1': return 'n1';
    case 'Digit2': case 'Numpad2': return 'n2';
    case 'Digit3': case 'Numpad3': return 'n3';
    case 'Digit4': case 'Numpad4': return 'n4';
  }
  return null;
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('inspect').hidden = true; $('howto').hidden = true; return; }
  if (currentScreen !== 'mg' || !MG) return;
  // In the Spelling Bee (and Slogan Writing), letters go into the text box,
  // not the game. ENTER there means "submit".
  if (e.target === $('mgType')) {
    if (e.key === 'Enter') { e.preventDefault(); mgKey('submit', true); }
    return;
  }
  if (MG.phase === 'over' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); ACTIONS.mgContinue(); return; }
  const name = keyName(e);
  if (!name) return;
  e.preventDefault(); // stop arrows and Space from scrolling the page
  if (e.repeat) return; // holding a key is handled by `held`, not by repeats (no free mashing)
  mgKey(name, true);
});

document.addEventListener('keyup', e => {
  const name = keyName(e);
  if (name && MG) mgKey(name, false);
});

// If the window loses focus while a key is held, let go of everything.
window.addEventListener('blur', () => { for (const k in held) held[k] = false; });

// ----- Touch / mouse buttons under the mini-game, and tappable quiz answers -----
function padDown(e) {
  const el = e.target.closest('[data-key]');
  if (!el || !MG) return;
  e.preventDefault();
  el.classList.add('down');
  mgKey(el.dataset.key, true);
}
function padUp(e) {
  const el = e.target.closest('[data-key]');
  if (!el || !MG) return;
  el.classList.remove('down');
  mgKey(el.dataset.key, false);
}
for (const id of ['mgPads', 'mgView']) {
  $(id).addEventListener('pointerdown', padDown);
  $(id).addEventListener('pointerup', padUp);
  $(id).addEventListener('pointerleave', padUp, true);
  $(id).addEventListener('pointercancel', padUp);
}

// Dragging across the ASCII Art canvas paints every square you pass over.
let painting = false;
$('mgView').addEventListener('pointerdown', e => { painting = !!e.target.closest('[data-key^="cell:"]'); });
window.addEventListener('pointerup', () => { painting = false; });
$('mgView').addEventListener('pointerover', e => {
  const cell = painting && e.target.closest('[data-key^="cell:"]');
  if (cell && MG) mgKey(cell.dataset.key, true);
});

// The Spelling Bee's text box.
$('mgType').addEventListener('input', () => {
  if (MG && MG.phase === 'play' && MG.def.input) MG.def.input(MG, $('mgType').value);
});
