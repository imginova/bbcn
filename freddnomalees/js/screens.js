/* =====================================================================
   screens.js: switching between SCREENS, and filling in the ones
   that aren't the shift itself: the title (with the work week), the
   shift notes before a day, pause, How to play, and the endings
   (DEAD, FIRED and 6 PM).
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
// The work week: one row per day. Built days can be played (with a gold ✓ once done); the rest say
// what they'll bring and "coming soon".
function buildTitle() {
  $('trio').innerHTML = ['fre', 'bon', 'chi'].map(id => iconHtml(id)).join('') +
    '<span class="arrow">&rarr;</span>' + ['fre', 'bon', 'chi'].map(id => iconHtml(id, true)).join('');
  $('week').innerHTML = DAYS.map((d, i) => {
    const done = cleared.includes(i + 1) ? ' <span class="tick">&#10003;</span>' : '';
    const what = d.built ? d.memo.split('.')[0] + '.' : `Opens ${d.opens}. New: ${d.newCast}.`;
    return `<button type="button" class="day${d.built ? '' : ' soon'}" data-day="${i}" ${d.built ? '' : 'disabled'}>
      <b>Day ${i + 1} · ${d.name}${done}</b><span class="dim">${what}</span>${d.built ? '' : '<span class="soon-tag">coming soon</span>'}</button>`;
  }).join('');
}

// ---------- the shift notes ----------
// Before each day: a note from the manager saying what's new, and the rules in short.
function openMemo(i) {
  memoDay = i;
  const D = DAYS[i];
  $('memoTitle').textContent = `${D.name.toUpperCase()} · DAY ${i + 1}`;
  $('memoText').textContent = D.memo;
  $('memoCast').innerHTML = D.cast.map(id => iconHtml(id)).join('');
  // Who goes after whom, once their time runs out (their temperament, `goes` in data.js), and how each one hunts.
  $('memoGoes').innerHTML = D.cast.map(id => `<li><b class="c-${id}">${CAST[id].name}</b> ${GOES_TEXT[CAST[id].goes]}. <span class="dim">${CAST[id].trait}</span></li>`).join('');
  show('memo');
}

// ---------- the shift ----------
function startDay(i) {
  sfx.init();
  clearTimeout(scareTimer);
  newShift(i);
  // One camera button per open room with a camera.
  $('camButtons').innerHTML = camRooms().map(id =>
    `<button type="button" id="cam-${id}" data-cam="${id}">CAM ${ROOMS[id].cam}<br><span class="mw">${ROOMS[id].short}</span></button>`).join('');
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
function showScare(a) {
  $('scare').hidden = false;
  $('scare').classList.remove('fired');
  $('scareArt').hidden = false;
  $('scareArt').className = `art scare-big shake c-${a.char}`;
  setHtml($('scareArt'), toHtml(grid(SPRITES[a.char].twisted)));
  $('scareText').hidden = true;
  clearTimeout(scareTimer);
  scareTimer = setTimeout(() => {
    $('scareArt').classList.remove('shake');
    $('scareTitle').textContent = 'DEAD';
    const where = ROOMS[a.room].name;
    $('scareMsg').textContent = a.kind === 'phantom'
      ? `An invisible ${CAST[a.char].name} reached you in the ${where}. You never saw it coming (without your goggles, nobody does).`
      : a.hunt && a.hunt.lunge ? `${CAST[a.char].name} was waiting in your office, by the wall you weren't looking at.`
      : `${CAST[a.char].name} got you in the ${where}.`;
    $('scareStats').textContent = statsLine();
    $('scareText').hidden = false;
  }, SCARE_TIME * 1000);
}
// FIRED: a red stamp. No jumpscare, the manager is scary enough.
function showFired(why, a) {
  $('scare').hidden = false;
  $('scare').classList.add('fired');
  if (a) {
    $('scareArt').hidden = false;
    $('scareArt').className = `art c-${a.char}`;
    setHtml($('scareArt'), toHtml(grid(SPRITES[a.char].twisted)));
  } else $('scareArt').hidden = true;
  $('scareTitle').textContent = 'FIRED';
  $('scareMsg').textContent = why === 'reveal'
    ? `${CAST[a.char].name} showed itself to the customers in the ${ROOMS[a.room].name}. Somebody got hurt. Nobody's coming back to this restaurant, and neither are you.`
    : `Three false reports. Management has "concerns" about you. Please hand in your goggles on the way out.`;
  $('scareStats').textContent = statsLine();
  $('scareText').hidden = false;
}
const statsLine = () => `You made it to ${clockText()} and reported ${G.reported} anomalee${G.reported === 1 ? '' : 's'}.`;
// A drawing (lines of text) as a grid, so toHtml can color it with its accents.
function grid(lines) {
  const w = Math.max(...lines.map(l => l.length));
  const g = blank(w, lines.length);
  stamp(g, 0, 0, lines, '');
  return g;
}

// 6 PM: the shift is over.
function showWin() {
  const next = DAYS[G.day + 1];
  $('winTitle').textContent = `${G.D.name.toUpperCase()} IS DONE`;
  $('winText').textContent = `6:00 PM. The doors are locked and you're still employed. You reported ${G.reported} anomalee${G.reported === 1 ? '' : 's'} with ${G.strikes} strike${G.strikes === 1 ? '' : 's'}.`;
  $('winNext').textContent = !next ? 'That was the whole week.'
    : next.built ? `Tomorrow is ${next.name}.` : `Next up: ${next.name}, when ${next.opens} opens with ${next.newCast}. That day is coming soon.`;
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
