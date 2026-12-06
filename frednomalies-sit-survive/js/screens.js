/* =====================================================================
   screens.js: switching between SCREENS, and filling in the ones
   that aren't the shift itself: the title (with the days and the
   custom night), the shift notes before a day, pause, How to play,
   and the endings (DEAD, FIRED and 5 PM).
   ===================================================================== */

// Which screen is showing: 'title', 'memo', 'game' or 'win'. (Not called `screen`, because the browser
// already has a window.screen and the names would clash.)
let currentScreen = 'title';
let memoDay = 0;               // which day the shift notes are for
let scareTimer = null;         // the one-off timer between a jumpscare and the DEAD text

function show(name) {
  currentScreen = name;
  for (const id of ['title', 'memo', 'game', 'win']) $('scr-' + id).hidden = id !== name;
  if (name !== 'game') { $('pause').hidden = true; $('scare').hidden = true; }
}

// ---------- the title ----------
// The days: built ones can be played (with a gold ✓ once done); the rest are "coming soon". Then the
// custom night, which opens after the last day and has characters of its own (the owner is making those).
function buildTitle() {
  $('trio').innerHTML = CAST_IDS.map(id => iconHtml(id)).join('') +
    '<span class="arrow">&rarr;</span>' + CAST_IDS.map(id => iconHtml(id, true)).join('');
  const days = DAYS.map((d, i) => {
    const done = cleared.includes(i + 1) ? ' <span class="tick">&#10003;</span>' : '';
    const what = d.built ? d.memo.split('.')[0] + '.' : 'The cast for this day is on its way.';
    return `<button type="button" class="day${d.built ? '' : ' soon'}" data-day="${i}" ${d.built ? '' : 'disabled'}>
      <b>Day ${i + 1} · ${d.name}${done}</b><span class="dim">${what}</span>${d.built ? '' : '<span class="soon-tag">coming soon</span>'}</button>`;
  });
  days.push(`<button type="button" class="day soon custom" disabled>
    <b>Custom Night</b><span class="dim">Opens after Day ${DAYS.length}, with characters you won't see anywhere else.</span><span class="soon-tag">coming soon</span></button>`);
  $('week').innerHTML = days.join('');
}

// ---------- the shift notes ----------
// Before each day: a note from the manager, then each animatronic's anomalies and how to handle its
// anomalee.
function openMemo(i) {
  memoDay = i;
  const D = DAYS[i];
  $('memoTitle').textContent = `${D.name.toUpperCase()} · DAY ${i + 1}`;
  $('memoText').textContent = D.memo;
  $('memoCast').innerHTML = D.cast.map(id => iconHtml(id)).join('') + '<span class="arrow">&rarr;</span>' + D.majors.map(id => iconHtml(id, true)).join('');
  $('memoGoes').innerHTML = D.cast.map(id => {
    const kinds = CAST[id].kinds.map(k => k === CAST[id].signature ? `<b>${KINDS[k].name}</b> (signature)` : KINDS[k].name).join(', ');
    const major = D.majors.includes(id)
      ? `<br><span class="dim">Anomalee ${GOES_TEXT[MAJOR[id].goes]}. ${MAJOR[id].howTo.join(' ')}</span>` : '';
    // Its AI level today (see "AI levels" in config.js): higher every day.
    const ai = D.ai?.[id] ?? 1;
    return `<li><b class="c-${id}">${CAST[id].name}</b> <span class="dim">(AI ${ai})</span>: ${kinds}.${major}</li>`;
  }).join('');
  show('memo');
}

// ---------- the shift ----------
function startDay(i) {
  sfx.init();
  clearTimeout(scareTimer);
  newShift(i);
  // One camera button per room open today, one ANOMALY report button per kind of anomaly today's cast
  // can have (G.kinds), and one MAJOR report button per anomalee today.
  $('camButtons').innerHTML = camRooms().map(id =>
    `<button type="button" id="cam-${id}" data-cam="${id}">CAM ${ROOMS[id].cam}<br><span class="mw">${ROOMS[id].short}</span></button>`).join('');
  $('repAnomaly').innerHTML = G.kinds.map((k, n) => {
    const desc = k === 'dissect' ? `<span id="dissectFound">${KINDS[k].desc}</span>` : `<span>${KINDS[k].desc}</span>`;
    return `<button type="button" data-kind="${k}" id="rep-${k}"><b>${n + 1} · ${KINDS[k].name}</b>${desc}</button>`;
  }).join('');
  $('repMajor').innerHTML = G.D.majors.map((id, n) => {
    const M = MAJOR[id], cant = M.goes === 'you' || M.paOnly;
    const what = M.goes === 'you' ? 'Only comes after you: can\'t be reported.' : M.paOnly ? 'Reporting won\'t help: clear his room with the PA.'
      : M.weaken ? 'Weaken her on infrared first.' : M.afterReport === 'pa' ? 'Then clear the area with the PA.' : '';
    return `<button type="button" data-major="${id}"${cant ? ' class="cant"' : ''}><b>${n + 1} · <span class="c-${id}">${CAST[id].name}</span></b><span>${what}</span></button>`;
  }).join('');
  $('scare').hidden = true;
  show('game');
  renderGame();
  wakeLoop();
}

function showPause(p) {
  $('pause').hidden = !p;
}

// ---------- the endings ----------
// DEAD: the anomalee's twisted face fills the screen and shakes, then the words come up.
function showScare(m) {
  $('scare').hidden = false;
  $('scare').classList.remove('fired');
  $('scareArt').hidden = false;
  $('scareArt').className = `art scare-big shake c-${m.char}`;
  setHtml($('scareArt'), toHtml(grid(SPRITES[m.char].twisted)));
  $('scareText').hidden = true;
  clearTimeout(scareTimer);
  scareTimer = setTimeout(() => {
    $('scareArt').classList.remove('shake');
    $('scareTitle').textContent = 'DEAD';
    const M = MAJOR[m.char], side = m.door === 'L' ? 'left' : 'right';
    $('scareMsg').textContent = M.style === 'charge'
      ? `Foxy ran in through the open ${side} door. Keep looking at him in Pirate's Cove on the infrared setting, and when he runs, shut a door.`
      : m.at === 'through'
      ? `${CAST[m.char].name} came right through the shut ${side} door. Goggles on, and shock the doorway the moment he's through.`
      : M.unseen
        ? `The ${CAST[m.char].name} anomalee walked in through the ${side} door. You can only see him in the goggles: listen for the rattle and shut that door.`
        : `${CAST[m.char].name} got you through the open ${side} door.`;
    $('scareStats').textContent = statsLine();
    $('scareText').hidden = false;
  }, SCARE_TIME * 1000);
}
// FIRED: a red stamp. No jumpscare, the manager is scary enough.
function showFired(why, m) {
  $('scare').hidden = false;
  $('scare').classList.add('fired');
  if (m) {
    $('scareArt').hidden = false;
    $('scareArt').className = `art c-${m.char}`;
    setHtml($('scareArt'), toHtml(grid(SPRITES[m.char].twisted)));
  } else $('scareArt').hidden = true;
  $('scareTitle').textContent = 'FIRED';
  $('scareMsg').textContent = why === 'hurt'
    ? `The ${CAST[m.char].name} anomalee hurt a customer in the ${ROOMS[m.room].name}. Nobody's coming back to this restaurant, and neither are you.`
    : 'Three strikes. Management has "concerns" about you. Please hand in your goggles on the way out.';
  $('scareStats').textContent = statsLine();
  $('scareText').hidden = false;
}
const statsLine = () => `You made it to ${clockText()} and reported ${G.reported} thing${G.reported === 1 ? '' : 's'}.`;
// A drawing (lines of text) as a grid, so toHtml can color it with its accents.
function grid(lines) {
  const w = Math.max(...lines.map(l => l.length));
  const g = blank(w, lines.length);
  stamp(g, 0, 0, lines, '');
  return g;
}

// 5 PM: the shift is over.
function showWin() {
  const next = DAYS[G.day + 1];
  $('winTitle').textContent = `${G.D.name.toUpperCase()} IS DONE`;
  $('winText').textContent = `${CLOSE_HOUR - 12}:00 PM. The doors are locked and you're still employed. You reported ${G.reported} thing${G.reported === 1 ? '' : 's'} with ${G.strikes} strike${G.strikes === 1 ? '' : 's'}.`;
  $('winNext').textContent = !next ? 'That was the last day. The custom night is next.'
    : next.built ? `Tomorrow is ${next.name}.` : `Next up: ${next.name}. That day is coming soon.`;
  $('btnNextDay').hidden = !(next && next.built);
  show('win');
}

function goTitle() {
  clearTimeout(scareTimer);
  if (G) G.over = true;
  G = null;
  buildTitle();
  show('title');
}

// ---------- How to play, and the sound button ----------
function setHowto(open) { $('howto').hidden = !open; }
function renderMute() { $('btnMute').textContent = sfx.muted ? 'Sound: off' : 'Sound: on'; }

// ---------- the Controls screen (keybinds) ----------
// It covers everything; opening it during a shift pauses the shift first.
function setKeysPanel(open) {
  if (open && currentScreen === 'game' && G && !G.over) setPaused(true);
  rebinding = null;
  $('keysPanel').hidden = !open;
  if (open) renderKeysPanel();
}
// One button per action, showing its key. The one waiting for a new key says so. `note` is a line of
// feedback under the list (a swap, a key that can't be used...).
function renderKeysPanel(note = '') {
  $('keysList').innerHTML = KEY_ACTIONS.map(([id, name]) =>
    `<button type="button" class="bind${rebinding === id ? ' waiting' : ''}" data-bind="${id}"><span>${name}</span>` +
    `<kbd>${rebinding === id ? 'press a key...' : esc(keyName(id))}</kbd></button>`).join('');
  $('keysNote').textContent = note || (rebinding ? 'Press the new key (Esc to cancel).' : 'Click a control, then press the key you want for it.');
}
// Every <kbd data-key="..."> on the page (buttons, shift notes, How to play) shows that action's key.
function renderKeyLabels() {
  for (const k of document.querySelectorAll('kbd[data-key]')) k.textContent = keyName(k.dataset.key);
}
