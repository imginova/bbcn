/* =====================================================================
   screens.js: switching between screens, and everything that is not
   the night itself: the title (with the story nights), the custom night
   setup, the win screen, the jumpscare and game over, the pause panel,
   How to play and the sound button.

   Showing and hiding works through the HTML `hidden` attribute:
   element.hidden = true hides it, element.hidden = false shows it.
   ===================================================================== */

let currentScreen = 'title';   // which screen is showing: 'title', 'setup', 'game', 'win', 'walk' or 'mendo'
let sel = 0;            // which card is selected on the custom night screen
let scareTimer = 0;     // the timer that swaps the jumpscare for the Game Over text
let deathVoice = null;  // the death line playing on the game over screen (stopped when you leave it)

// Show one screen and hide the others.
function show(name) {
  currentScreen = name;
  for (const s of ['title', 'setup', 'game', 'win', 'walk', 'mendo']) $('scr-' + s).hidden = s !== name;
  if (name !== 'game') sfx.silence(false);   // an SP Ballora night (data.js) is over: sound comes back
  if (name === 'title') renderTitle();
  if (name === 'setup') { buildSetup(); renderSetup(); }   // rebuilt each time: someone may have just unlocked
  if (name === 'game') dirty = true;
}

// ---------- title (and the story nights) ----------
// The big button carries on with the run (salvage.js): the next night, location or Mendo shop. Under
// it, one button per night to replay the ones you've beaten, with just the band. Nothing is reset here
// (only the Reset progress button does that).
function renderTitle() {
  $('btnContinue').innerHTML = (!run ? 'Start: Night 1'
    : run.phase === 'done' ? 'New run: Night 1'
    : `Continue: ${nextStepName()}`) + ' <kbd>Enter</kbd>';
  $('nightPicker').innerHTML = '<span class="lab dim">Replay</span>' + NIGHTS.map((_, i) => {
    const n = i + 1, open = n < storyNight;   // only nights already beaten
    return `<button type="button" data-night="${n}"${open ? '' : ' disabled'}>Night ${n}${open ? '' : ' · locked'}</button>`;
  }).join('');
  // The difficulty (salvage.js): changes the levels on the story's nights, and the salvage quota.
  $('diffPicker').innerHTML = '<span class="lab dim">Difficulty</span>' + DIFFICULTIES.map(d =>
    `<button type="button" data-diff="${d.id}"${d === difficulty ? ' class="picked" aria-pressed="true"' : ''}>${d.name} · quota ${d.quota}</button>`).join('');
  // Once a whole run is finished, the custom night opens (on request: it's "for after you beat the game";
  // 2026-12-14, "open it after one full run"). Finishing a run is what beats Night 5, so anyone who had it
  // open before still has it.
  const open = customOpen();
  $('btnPlay').disabled = !open;
  $('btnPlay').textContent = open ? 'Custom night' : 'Custom night · finish a run';
  // How the run is going, and the New run button (only while a run is under way).
  $('salvageNote').hidden = !run;
  if (run) $('salvageNote').textContent = run.phase === 'done'
    ? `Weeks survived: ${runsDone}. Start another run any time.`
    : `This run: Night ${Math.min(run.night, NIGHTS.length)}, ${run.at} of ${RUN_LOCATIONS} locations salvaged, ${run.salvaged.length} animatronics, $${run.money}.`;
  $('btnNewRun').hidden = !run || run.phase === 'done' || (run.night === 1 && run.at === 0);
}
// Is the custom night open? After a whole run (runsDone, salvage.js), or Night 5 beaten (the same thing,
// for saves from before runs were counted).
const customOpen = () => runsDone > 0 || storyNight > NIGHTS.length;

// ---------- New run ----------
// On request (2026-12-14, "the ability to restart a run without resetting the game"): starts the run over
// from Night 1, with a fresh pick of locations. Only the run (its night, salvages, money and upgrades) is
// replaced; the story progress, replays, the custom night, ✓s, unlocks and the kill tally all stay. Like
// Reset progress, it needs a second click within a few seconds.
let newRunArmed = 0;
function newRunClick() {
  const b = $('btnNewRun');
  if (!newRunArmed || performance.now() - newRunArmed > 4000) {
    newRunArmed = performance.now();
    b.textContent = 'Click again to start the run over from Night 1';
    b.classList.add('danger');
    setTimeout(() => { if (newRunArmed && performance.now() - newRunArmed > 4000) { newRunArmed = 0; b.textContent = 'New run'; b.classList.remove('danger'); } }, 4100);
    return;
  }
  newRunArmed = 0;
  b.textContent = 'New run';
  b.classList.remove('danger');
  newRun();
  sfx.click();
  renderTitle();
}
// The title's big button: carry on with the run (salvage.js).
const titleContinue = () => continueRun();

// The pause panel also lists who is on right now (level above 0), as small cards, at their level right
// now (on story nights some wake up or get busier later). Pointing at one shows how it works in
// #pauseInfo underneath, like the custom night screen does. The secret route's friends (in SETUP since
// they joined the custom night) and the Angel (not in SETUP) are listed too when they're on (2026-12-15).
function showPause(visible) {
  $('pause').hidden = !visible;
  if (!visible) return;
  const levelNow = c => (G[c.id] || {}).level || 0;
  const on = [...SETUP, ANGEL].filter(c => levelNow(c) > 0);   // SETUP has the secret friends too
  $('pauseRoster').innerHTML = on.length
    ? on.map(c => `<div class="mini-card" data-id="${c.id}">${iconHtml(c)}<b>${c.name}</b><span class="lvtag">LV ${levelNow(c)}</span></div>`).join('')
    : '<p class="dim">Nobody is on tonight.</p>';
  $('pauseInfo').innerHTML = on.length ? '<span class="dim">Point at someone to see how they work.</span>' : '';
  $('btnQuit').textContent = mode === 'custom' ? 'Quit to setup' : 'Quit to title';
}

// The text that explains one character: name, where it comes from, how to stop it and its kill tally.
// Used by the info box on the custom night screen and on the pause panel.
// On the custom night screen a locked one stays a secret: just how to unlock it.
// `i` is a place in SETUP, or an id (the pause panel uses ids, so it can show the secret friends too).
function whoHtml(i, secret = false) {
  const c = typeof i === 'number' ? SETUP[i] : byId[i], n = kills[c.id] || 0;
  if (secret && !isUnlocked(c)) {
    const loc = LOCATIONS.find(l => l.members.includes(c));
    return '<b>???</b> <span class="dim">· LOCKED</span><br>' + (loc
      ? `Salvage them at <b>${loc.name}</b> and survive the night after to unlock them here.`
      : SECRETS.includes(c) ? 'A secret. Find them on a run and survive the night after to unlock them here.'
      : 'Beat a story night with them in it to unlock them here.');
  }
  return `<b class="c-${c.id}">${c.name.toUpperCase()}</b> <span class="dim">· ${c.where}${c.price ? ' · salvage $' + c.price : ''}</span><br>${c.desc}` +
    (SP[c.id] ? `<br><b class="sp-tag">SP${spPicked[c.id] ? ' ON' : ''}</b> <span class="dim">${SP[c.id]}</span>` : '') +
    (n ? `<br><span class="kills">☠ Got you ${n === 1 ? 'once' : n + ' times'}</span>` : '');
}

// The SP switch on a custom night card (SP in data.js): picks or unpicks that character's SP version.
function toggleSp(id) {
  if (!SP[id]) return;
  spPicked = { ...spPicked, [id]: !spPicked[id] };
  if (!spPicked[id]) delete spPicked[id];
  store.set('sp', spPicked);
  sfx.toggle(!!spPicked[id]);
  renderSetup();
  renderWho();
}

// Leave the night (or the game over or win screen): back to the title after a story night, or to
// the level picker after a custom night.
function leaveNight() {
  hideScare();
  if (G) { G.over = true; sfx.humOff(); }
  show(mode === 'custom' ? 'setup' : 'title');
}

// ---------- jumpscare and game over ----------
// First the jumpscare (shaking) for 1.5 seconds, then the Game Over message and buttons, and the
// character says one of its death lines (`id` says whose; see VOICE-SCRIPT.md).
// There is no flashing strobe on purpose, to keep the scare easy on the eyes.
function showScare(message, artHtml, id) {
  const art = $('scareArt'), cover = $('scare');
  $('loseMsg').innerHTML = message;
  $('btnLevelsLose').innerHTML = mode === 'custom' ? 'Change levels <kbd>C</kbd>' : 'Title <kbd>C</kbd>';
  art.innerHTML = artHtml;
  art.hidden = false;
  $('scareMsg').hidden = true;
  cover.hidden = false;
  art.classList.add('shake');     // the shake animation is defined in style.css
  clearTimeout(scareTimer);
  // setTimeout(fn, 1500) runs fn once, 1500 milliseconds from now.
  scareTimer = setTimeout(() => {
    art.classList.remove('shake');
    art.hidden = true;
    $('scareMsg').hidden = false;
    $('btnRetry').focus({ preventScroll: true });
    deathVoice = sfx.deathLine(id);
  }, 1500);
}

function hideScare() {
  clearTimeout(scareTimer);
  if (deathVoice) { deathVoice.stop(); deathVoice = null; }
  $('scare').hidden = true;
}

// ---------- 6 AM ----------
// A line naming who the night just won unlocked on the custom night (newlyUnlocked, game.js), or ''.
const unlockLine = () => newlyUnlocked.length
  ? `<br><span class="tick">NEW</span> Unlocked on the custom night: ${newlyUnlocked.map(c => `<b class="c-${c.id}">${c.name}</b>`).join(', ')}`
  : '';
// After a custom night. `challenge` is the PRESETS entry tonight matched (or null); `firstTime` says it
// just earned its ✓.
function showWin(sum, isBest, challenge, firstTime) {
  $('winTitle').textContent = 'Shift complete';
  $('winMsg').textContent = `You made it to morning with ${Math.max(0, Math.ceil(G.power))}% power left.`;
  $('winLevels').innerHTML =
    SETUP.filter((c, i) => levels[i] > 0).map(c => `<span>${faceHtml(c)} ${levels[SETUP.indexOf(c)]}</span>`).join('') +
    `<span class="dim">total ${sum} / ${MAX_SCORE}</span>`;
  $('winBest').innerHTML = isBest ? '<b>New best.</b> This is the hardest night you have survived.' : bestText();
  if (challenge) {
    $('winBest').innerHTML += `<br><span class="tick">✓</span> ${firstTime ? 'Challenge complete' : 'Challenge beaten again'}: <b>${challenge.name}</b>`;
  }
  $('winBest').innerHTML += unlockLine();
  $('btnAgainWin').innerHTML = 'Play again <kbd>Enter</kbd>';
  $('btnLevelsWin').innerHTML = 'Change levels <kbd>C</kbd>';
  show('win');
}

// After replaying story night n (from the title's night buttons): just a well done. The run's own
// nights have their 6 AM screen in salvage.js (runNightWon).
function showStoryWin(n) {
  $('winTitle').textContent = `Night ${n} replayed`;
  $('winMsg').textContent = `You made it to morning with ${Math.max(0, Math.ceil(G.power))}% power left.`;
  $('winLevels').innerHTML = '';
  $('winBest').innerHTML = 'A replay doesn\'t move your run on: carry on from the title.' + unlockLine();
  $('btnAgainWin').innerHTML = 'Replay again <kbd>Enter</kbd>';
  $('btnLevelsWin').innerHTML = 'Title <kbd>C</kbd>';
  show('win');
}

// The big button on the win screen: the run's next step (salvage.js), another go at the same replay or
// custom night, or the title once the run is over.
function winNext() {
  if (mode === 'run') { if (run.phase === 'done') show('title'); else continueRun(); return; }
  startNight();
}

// ---------- custom night (level picker) ----------
// A grid of cards, one per character in SETUP, like the Custom Night screens in the real games: each
// card has the face, the name and the level with − and +. How a character works is shown in the info
// box under the grid (#who) when you point at its card. Runs once at start-up; renderSetup() then
// fills in the numbers.
// The `...${}...` strings are "template literals": ${something} drops a value into the text.
let hoverCard = -1;   // the card the mouse is over (-1: none, so the info box shows the selected one)
function buildSetup() {
  // One card per character, `i` being its place in SETUP (and in `levels`).
  // A locked one (not met on a night you won yet) shows as a dark silhouette with ???.
  const card = c => {
    const i = SETUP.indexOf(c);
    if (!isUnlocked(c)) return `
    <div class="lvrow locked" data-i="${i}">
      <small class="kills" id="kills${i}"></small>
      ${iconHtml(c, ' big sil')}
      <b class="name">???</b>
      <span class="ctrl"><b class="lv locked-tag" id="lv${i}">LOCKED</b></span>
    </div>`;
    // Characters with an SP version (SP in data.js) get an SP switch in the card's top left corner.
    const spButton = SP[c.id] ? `<button type="button" class="sp" data-sp="${c.id}" aria-pressed="false" title="SP ${c.name}: ${SP[c.id]}">SP</button>` : '';
    return `
    <div class="lvrow" data-i="${i}">
      <small class="kills" id="kills${i}"></small>
      ${spButton}
      ${iconHtml(c, ' big')}
      <b class="name">${c.name}</b>
      <span class="ctrl">
        <button type="button" class="step" data-i="${i}" data-d="-1" aria-label="Lower ${c.name} level">−</button>
        <b class="lv" id="lv${i}"></b>
        <button type="button" class="step" data-i="${i}" data-d="1" aria-label="Raise ${c.name} level">+</button>
      </span>
    </div>`;
  };
  // Each group (GROUPS in data.js) gets its name as a heading across the grid, then its cards.
  // The secret friends come last, in a group of their own (not in GROUPS, so the title doesn't show them);
  // its name stays ??? until one of them is unlocked, so it doesn't give the secret away.
  const secretGroup = { name: SECRETS.some(isUnlocked) ? 'Secret friends' : '???', members: SECRETS };
  $('rows').innerHTML = [...GROUPS, secretGroup].map(g => `<p class="group-name">${g.name}</p>` + g.members.map(card).join('')).join('');
  // The challenge buttons, each with the points it's worth. The empty <span class="tick"> gets its ✓
  // in renderSetup() once that challenge is beaten.
  $('presets').innerHTML = '<span class="lab" id="presetsLab">Challenges</span>' +
    PRESETS.map((p, i) => `<button type="button" data-preset="${i}"><span class="tick" id="tick${i}"></span>${p.name} <span class="dim">${presetPoints(p)}</span></button>`).join('');
}

// Update the numbers, score and selected card on the custom night screen.
function renderSetup() {
  document.querySelectorAll('.lvrow').forEach(row => {
    const i = Number(row.dataset.i);   // its place in SETUP (the cards are in group order)
    row.classList.toggle('sel', i === sel);
    row.classList.toggle('off', levels[i] === 0);
  });
  // The SP switches: lit up when picked.
  document.querySelectorAll('.lvrow .sp').forEach(b => {
    const on = !!spPicked[b.dataset.sp];
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  levels.forEach((lv, i) => {
    if (!isUnlocked(SETUP[i])) return;   // a locked card just says LOCKED
    // 5 shows as "05"; 0 means switched off, so it just says OFF.
    $('lv' + i).textContent = lv === 0 ? 'OFF' : String(lv).padStart(2, '0');
  });
  // Each character's kill tally (kills, in game.js) in its card's corner. Nothing is shown until it
  // has got you at least once; the info box spells it out.
  SETUP.forEach((c, i) => {
    const n = kills[c.id] || 0;
    $('kills' + i).textContent = n ? `☠${n}` : '';
  });
  renderWho();
  // A ✓ on every challenge you've survived, and how many that is.
  const picked = matchingPreset();
  PRESETS.forEach((p, i) => {
    const done = cleared.includes(clearKey(p));
    $('tick' + i).parentElement.classList.toggle('locked', !presetUnlocked(p));
    $('tick' + i).textContent = done ? '✓ ' : '';
    $('tick' + i).parentElement.classList.toggle('done', done);
    $('tick' + i).parentElement.classList.toggle('picked', p === picked);
  });
  $('presetsLab').textContent = `Challenges ${cleared.length}/${PRESETS.length}`;
  $('presetFlavor').innerHTML = picked ? `<b>${picked.name}</b> · ${FLAVOR[picked.name] || ''}` : '';
  $('scoreLine').innerHTML = `Tonight's score: <b>${nightScore()} / ${MAX_SCORE}</b>`;
  $('bestLine').innerHTML = bestText();
}

// The info box under the grid: the card the mouse is over, or else the selected card.
function renderWho() {
  $('who').innerHTML = whoHtml(hoverCard >= 0 ? hoverCard : sel, true);
}

// Can challenge p be played yet? Only once everyone in it is unlocked.
const presetUnlocked = p => p.levels.every((lv, i) => !lv || isUnlocked(SETUP[i]));
// Who in challenge p is still locked (for the message when you try it).
const presetLockedCount = p => p.levels.filter((lv, i) => lv && !isUnlocked(SETUP[i])).length;

// Fill in every level from a challenge in PRESETS (if everyone in it is unlocked).
function applyPreset(p) {
  if (!presetUnlocked(p)) {
    sfx.deny();
    $('presetFlavor').innerHTML = `<b>${p.name}</b> · Locked: ${presetLockedCount(p)} of its characters still need beating on a night first.`;
    return;
  }
  levels = p.levels.map(clampLevel);
  store.set('levels', levels);
  sfx.click();
  renderSetup();
}

// Change level number i by d (+1 or -1).
function changeLevel(i, d) {
  if (!isUnlocked(SETUP[i])) { sel = i; sfx.deny(); renderSetup(); return; }   // locked: stays at 0
  levels[i] = clampLevel(levels[i] + d);
  store.set('levels', levels);
  sel = i;
  sfx.click();
  renderSetup();
}

function setAllLevels(value) {
  levels = levels.map((lv, i) => isUnlocked(SETUP[i]) ? clampLevel(value) : 0);   // only the unlocked ones
  store.set('levels', levels);
  sfx.click();
  renderSetup();
}

// The "Best:" line: the levels of the hardest custom night survived. `??` means "use the right side if
// the left side is missing" (a best score saved before a character existed has no level for it).
function bestText() {
  if (!best) return 'No custom night survived yet.';
  // Only the ones that were on (with 23 characters the full list would be very long).
  const parts = SETUP.map((c, i) => best.levels[i] ? `${faceHtml(c)} ${best.levels[i]}` : '').filter(Boolean).join(' · ');
  return `Best: survived on ${parts} <b>(total ${best.sum} / ${MAX_SCORE})</b>`;
}

// ---------- Reset progress ----------
// On request (2026-12-03, "reset progress"; the owner chose "everything"): a button on the title that
// wipes every bit of progress, back to a brand-new game. Only the sound and difficulty settings stay.
// The game never wipes progress by itself; this is the player's own choice, and it needs a second click
// within a few seconds, so a stray click can't do it.
const PROGRESS_KEYS = ['night', 'levels', 'best', 'kills', 'cleared', 'unlocked', 'salvage', 'salvageRuns', 'sp',
  'secretEndings', 'hardRun', 'hardSecret'];
let resetArmed = 0;   // the time the first click happened (0: not clicked)
function resetProgress() {
  const b = $('btnReset');
  if (!resetArmed || performance.now() - resetArmed > 4000) {
    resetArmed = performance.now();
    b.textContent = 'Are you sure? Click again to wipe everything';
    b.classList.add('danger');
    setTimeout(() => { if (resetArmed && performance.now() - resetArmed > 4000) disarmReset(); }, 4100);
    return;
  }
  for (const key of PROGRESS_KEYS) store.remove(key);
  location.reload();   // start over with a fresh game, exactly as on a first visit
}
function disarmReset() {
  resetArmed = 0;
  $('btnReset').textContent = 'Reset progress';
  $('btnReset').classList.remove('danger');
}

// ---------- How to play ----------
function openHowto() {
  if (currentScreen === 'game' && G && !G.over && !G.paused) setPaused(true);   // don't die while reading
  renderHints();
  $('howto').hidden = false;
  $('btnHowClose').focus({ preventScroll: true });
}

function closeHowto() { $('howto').hidden = true; }

// The secret route's hints in How to play (the owner: "hints on how to find them will appear in how to
// play directly after beating a run, and if you complete a hard run it will be the only thing on the how
// to play screen until you complete your first secret ending run").
const SECRET_HINTS = [
  'In your <b>first</b> location, one wall isn\'t really there. Something white is waiting behind it, and it\'s late.',
  'In your <b>second</b>, find a locked door. Then ask Mendo: he loves a quiz, and he has the key.',
  'In your <b>third</b>, the place\'s own trick is hiding someone: deep in a ball pit, at the end of a vent, behind rubble that gives way, or up stairs nobody uses. Some places use two tricks at once.',
  'Your last stop is always <b>Flipside</b>. Walk through the glitches, four layers down. An old man is fishing there.',
  'Miss one and the trail goes cold. Find all four, survive Night 5... and keep going.',
];
function renderHints() {
  const after = runsDone > 0, onlyHints = !!store.get('hardRun', false) && secretEndings === 0;
  $('secretHints').hidden = !after;
  $('howtoList').hidden = onlyHints;
  if (after) $('secretHints').innerHTML = `<p class="eyebrow">${onlyHints ? 'Only one thing matters now' : 'Something is hidden'}</p><ol>` +
    SECRET_HINTS.map(h => `<li>${h}</li>`).join('') + '</ol>';
}

// ---------- sound button ----------
function renderMute() {
  $('btnMute').textContent = sfx.muted ? 'Sound off' : 'Sound on';
  $('btnMute').setAttribute('aria-pressed', String(sfx.muted));
}

function toggleMute() {
  sfx.init();
  sfx.toggleMute();
  renderMute();
}

// ---------- voices button ----------
// Switches the owner's voice recordings off and on (sfx.toggleVoices in sound.js). The other sounds,
// and the captions, stay.
function renderVoices() {
  $('btnVoices').textContent = sfx.voicesOn ? 'Voices on' : 'Voices off';
  $('btnVoices').setAttribute('aria-pressed', String(sfx.voicesOn));
}

function toggleVoices() {
  sfx.toggleVoices();
  renderVoices();
}
