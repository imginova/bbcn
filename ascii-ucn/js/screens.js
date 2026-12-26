/* =====================================================================
   screens.js: switching between screens, and everything that is not
   the night itself: the custom night grid, the win screen, the
   jumpscare and game over, the pause panel, How to play, and the
   sound and captions buttons.

   Showing and hiding works through the HTML `hidden` attribute:
   element.hidden = true hides it, element.hidden = false shows it.
   ===================================================================== */

let currentScreen = 'title';   // which screen is showing: 'title', 'setup', 'game' or 'win'
let sel = 0;            // which card is highlighted on the custom night screen
let scareTimer = 0;     // the timer that swaps the jumpscare for the Game Over text

// Show one screen and hide the others.
function show(name) {
  currentScreen = name;
  for (const s of ['title', 'setup', 'game', 'win', 'draft']) $('scr-' + s).hidden = s !== name;
  if (name === 'setup') { renderSetup(); fitInfo(); }
  if (name === 'game') dirty = true;
}

function showPause(visible) {
  if (visible) buildPauseWho();
  $('btnQuit').textContent = draft ? 'Quit to the draft' : 'Quit to setup';
  $('pause').hidden = !visible;
}

// Stop whatever night is on (and hide the game over screen).
function leaveNight() {
  hideScare();
  if (G) { G.over = true; sfx.humOff(); sfx.duck(false); sfx.silence(false); }
}
// Leave the night (or the game over screen) and go back to the custom night.
function goSetup() {
  leaveNight();
  show('setup');
}
// The two buttons on the 6 AM and game over screens: their words (with the key in a <kbd>).
function endButtons(win, primary, secondary) {
  $(win ? 'btnAgainWin' : 'btnRetry').innerHTML = primary + ' <kbd>Enter</kbd>';
  $(win ? 'btnLevelsWin' : 'btnLevelsLose').innerHTML = secondary + ' <kbd>C</kbd>';
}

// ---------- jumpscare and game over ----------
// First the jumpscare (shaking) for 1.5 seconds, then the Game Over message and buttons.
// There is no flashing strobe on purpose, to keep the scare easy on the eyes.
// `extra` is another animation class, like 'lunge' (the Mimic's Jackie jumpscare flies at you).
function showScare(message, artHtml, shake = true, extra = '') {
  const art = $('scareArt');
  $('loseMsg').innerHTML = message;
  $('scareTitle').textContent = 'GAME OVER';
  endButtons(false, 'Retry', 'Change levels');   // (a Draft night changes these: draftCaught)
  art.innerHTML = artHtml;
  art.hidden = false;
  $('scareMsg').hidden = true;
  $('scare').hidden = false;
  art.className = 'art' + (shake ? ' shake' : '') + (extra ? ' ' + extra : '');
  clearTimeout(scareTimer);
  scareTimer = setTimeout(() => {
    art.className = 'art';
    art.hidden = true;
    $('scareMsg').hidden = false;
    $('btnRetry').focus({ preventScroll: true });
  }, 1500);
}
function hideScare() {
  clearTimeout(scareTimer);
  $('scare').hidden = true;
}

// ---------- 6 AM ----------
// `challenge` is the PRESETS entry tonight matched (or null); `firstTime` says it just earned its ✓.
// `earned` says which marks tonight's win counts for ({ coin, fast }), `newMarks` which are new.
function showWin(sum, isBest, challenge, firstTime, earned = {}, newMarks = []) {
  $('winEyebrow').textContent = 'Shift complete';
  endButtons(true, 'Play again', 'Change levels');
  $('winMsg').textContent = `You made it to morning with ${Math.max(0, Math.ceil(G.power))}% power and ${G.coins} Fazcoins left.`;
  $('winLevels').innerHTML = CHARS.filter(c => levels[c.id] > 0)
    .map(c => `<span>${faceHtml(c)} ${levelText(levels[c.id]).trim()}${spOn(c.id) ? ' ' + spLabel(c.id) : ''}</span>`).join('') +
    `<span class="dim">total ${sum} / ${MAX_SCORE()}</span>`;
  $('winBest').innerHTML = isBest ? '<b>New best.</b> This is the hardest night you have survived.' : bestText();
  if (challenge) {
    $('winBest').innerHTML += `<br><span class="tick">✓</span> ${firstTime ? 'Challenge complete' : 'Challenge beaten again'}: <b>${challenge.name}</b>`;
    for (const kind in MARK_INFO) {
      if (earned[kind]) $('winBest').innerHTML += `<br>${markHtml(kind)} ${MARK_INFO[kind].name}${newMarks.includes(kind) ? ': <b>new mark!</b>' : ' (already marked)'}`;
    }
  }
  show('win');
}

// ---------- the custom night grid ----------
// One card per character, in game order, like Ultimate Custom Night's. How each one works isn't on its
// card: it shows in the info box above the grid when you hover over the card (showInfo below).
// Characters with an SP version get a small SP switch in the card's top left.
function buildSetup() {
  $('rows').innerHTML = CHARS.map((c, i) => `
    <div class="card" data-i="${i}">
      ${c.sp ? `<button type="button" class="sp" data-sp="${c.id}" title="Switch ${c.name} to the SP version">SP</button>` : ''}
      <small class="kills" id="kills${i}"></small>
      ${iconHtml(c, ' big')}
      <span class="nm">${c.name}</span>
      <span class="ctrl">
        <button type="button" class="step" data-i="${i}" data-d="-1" aria-label="Lower ${c.name} level">−</button>
        <b class="lv" id="lv${i}"></b>
        <button type="button" class="step" data-i="${i}" data-d="1" aria-label="Raise ${c.name} level">+</button>
      </span>
    </div>`).join('');
  // The challenges, in groups, each button with the points it's worth. The empty <span class="tick">
  // gets its ✓ in renderSetup() once that challenge is beaten.
  let html = '';
  let group = null;
  PRESETS.forEach((p, i) => {
    const g = p.special ? 'Special challenges' : 'Challenges';
    if (g !== group) { group = g; html += `<span class="lab${p.special ? ' special' : ''}" id="lab-${p.special ? 'sp' : 'ch'}">${g}</span>`; }
    html += `<button type="button" data-preset="${i}" class="${p.special ? 'special' : ''}"><span class="tick" id="tick${i}"></span>${p.name} <span class="dim">${presetPoints(p)}</span><span class="marks" id="marks${i}"></span></button>`;
  });
  // What the marks mean.
  html += `<p class="dim marks-key">${Object.keys(MARK_INFO).map(k => `${markHtml(k)} ${MARK_INFO[k].text.toLowerCase()}`).join(' · ')}</p>`;
  $('presets').innerHTML = html;
}
// One mark as HTML. The death coin one is a crossed-out skull (no death coin); 1× is time never sped
// up; the purple ✓✓ is both in one night.
const markHtml = kind => `<span class="mark mark-${kind}" title="${MARK_INFO[kind].text}">${MARK_INFO[kind].sym}</span>`;

// Update the numbers, score and selected card on the custom night screen.
function renderSetup() {
  document.querySelectorAll('#rows .card').forEach((card, i) => {
    const c = CHARS[i];
    card.classList.toggle('sel', i === sel);
    card.classList.toggle('off', levels[c.id] === 0);
    card.classList.toggle('x', levels[c.id] === LEVEL_X);
    const sp = card.querySelector('.sp');
    if (sp) {
      sp.classList.toggle('on', !!spPicked[c.id]);
      sp.setAttribute('aria-pressed', String(!!spPicked[c.id]));
      sp.textContent = spLabel(c.id) || 'SP';   // SP3 for a character with several SP versions
    }
    $('lv' + i).textContent = levelText(levels[c.id]);
    const n = kills[c.id] || 0;
    $('kills' + i).textContent = n ? '☠' + n : '';
  });
  showInfo();
  const picked = matchingPreset();
  PRESETS.forEach((p, i) => {
    const done = cleared.includes(clearKey(p));
    $('tick' + i).textContent = done ? '✓ ' : '';
    setHtml($('marks' + i), Object.keys(MARK_INFO).filter(k => hasMark(k, p)).map(markHtml).join(''));
    $('tick' + i).parentElement.classList.toggle('done', done);
    $('tick' + i).parentElement.classList.toggle('picked', p === picked);
  });
  const count = special => {
    const list = PRESETS.filter(p => !!p.special === special);
    const marked = Object.keys(MARK_INFO).map(k => ` · ${MARK_INFO[k].sym} ${list.filter(p => hasMark(k, p)).length}`).join('');
    return `${list.filter(p => cleared.includes(clearKey(p))).length}/${list.length}${marked}`;
  };
  if ($('lab-ch')) $('lab-ch').textContent = `Challenges ${count(false)}`;
  if ($('lab-sp')) $('lab-sp').textContent = `Special challenges ${count(true)}`;
  $('presetFlavor').innerHTML = picked ? `<b>${picked.name}</b> · ${FLAVOR[picked.name] || ''}` : '';
  const on = CHARS.filter(c => levels[c.id] > 0).length;
  $('scoreLine').innerHTML = `Tonight's score: <b>${nightScore()} / ${MAX_SCORE()}</b> <span class="dim">· ${on} of ${CHARS.length} on</span>`;
  $('bestLine').innerHTML = bestText();
}

// ---------- the info box (how a character works) ----------
let hoverCard = null;   // which card the mouse is over (its number in CHARS), or null
// Two ways to show a character (the Simple / Stats switch above the info box, on request):
//   simple  how it works, in words (its `desc`)
//   stats   the numbers at its current level: how often it acts, how long you get, and so on (its
//           stats(lv) list), plus the facts every character has
let infoMode = store.get('infoMode', 'simple');
function charInfo(c) {
  const n = kills[c.id] || 0;
  const tally = n ? ` <span class="kills">☠ Got you ${n === 1 ? 'once' : n + ' times'}</span>` : '';
  const head = `<b>${c.name.toUpperCase()} · ${c.where}</b> <span class="dim">(${c.game})</span>${tally}`;
  if (infoMode === 'stats') return head + statsHtml(c);
  const sp = c.sp ? `<br><span class="sp-text${spPicked[c.id] ? ' on' : ''}"><b>${spLabel(c.id) || 'SP'}:</b> ${c.sp}</span>` : '';
  const mim = c.mimic ? '' : ' <span class="dim">· the Mimic can\'t copy</span>';
  return `${head}${mim}<br>${c.desc}${sp}`;
}
// The Stats view: a small table. A character that's OFF shows its numbers at level 10, as an example.
function statsHtml(c) {
  const level = levels[c.id] || 10;
  const lv = effLevel(level);
  const rows = [
    ['Level', `${levelText(levels[c.id]).trim()}${levels[c.id] ? '' : ' (numbers below are for level 10)'} · plays like ${lv.toFixed(1)}`],
    ...(c.stats ? c.stats(lv) : []),
    ['Fazcoin when fended off', c.noCoins ? 'no' : c.spNoCoins && spPicked[c.id] ? 'no (with SP on)' : 'yes'],
    ['The Mimic can copy it', c.mimic ? 'yes' : 'no'],
    ...(c.sp ? [['SP version', spPicked[c.id] ? (c.spCount ? spLabel(c.id) : 'ON') : 'off']] : []),
  ];
  return '<table class="stats">' + rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('') + '</table>';
}
function setInfoMode(mode) {
  infoMode = mode;
  store.set('infoMode', mode);
  renderInfoMode();
  fitInfo();
  if (G && !$('pause').hidden) showPauseInfo(null);
}
function renderInfoMode() {
  document.querySelectorAll('.info-mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === infoMode)));
}
// Number formats for stats(): seconds, a range of seconds, a chance as a percent.
const secs = x => `${(Math.round(x * 10) / 10).toFixed(1)} s`;
const secsRange = ([lo, hi]) => `${Math.round(lo)} to ${Math.round(hi)} s`;
const pct = x => `${Math.round(clamp(x, 0, 1) * 100)}%`;
function showInfo() { $('info').innerHTML = charInfo(CHARS[hoverCard ?? sel]); }
// Make the info box as tall as its longest text, so the grid under it never jumps around.
function fitInfo() {
  const box = $('info');
  if (box.offsetParent === null) return;
  box.style.minHeight = '';
  let tallest = 0;
  for (const c of CHARS) { box.innerHTML = charInfo(c); tallest = Math.max(tallest, box.offsetHeight); }
  box.style.minHeight = tallest + 'px';
  showInfo();
}
function setHover(i) {
  if (i === hoverCard) return;
  hoverCard = i;
  showInfo();
}
// Move the highlight with the arrow keys (up and down jump a whole row of the grid).
function moveSel(dx, dy) {
  const across = getComputedStyle($('rows')).gridTemplateColumns.split(' ').length;
  let next = sel + dx + dy * across;
  if (dx) next = (next + CHARS.length) % CHARS.length;
  if (next < 0 || next >= CHARS.length) return;
  sel = next;
  hoverCard = null;
  renderSetup();
  document.querySelectorAll('#rows .card')[sel].scrollIntoView({ block: 'nearest' });
}

// ---------- the pause screen: who's on tonight ----------
function buildPauseWho() {
  const on = CHARS.map((c, i) => i).filter(i => levels[CHARS[i].id] > 0);
  $('pauseWho').innerHTML = on.map(i => {
    const c = CHARS[i];
    const out = G.removed.includes(c.id);
    return `<div class="card${out ? ' off' : ''}" data-i="${i}">
      ${iconHtml(c)}
      <b class="lv">${out ? 'OUT' : levelText(levels[c.id])}${spOn(c.id) ? '<small>' + spLabel(c.id) + '</small>' : ''}</b>
    </div>`;
  }).join('');
  showPauseInfo(null);
}
function showPauseInfo(i) {
  $('pauseInfo').innerHTML = i === null ? 'Hover over one (or tap it) to see how it works.' : charInfo(CHARS[i]);
}

// ---------- changing levels ----------
// Fill in every level (and SP switch) from a challenge in PRESETS.
function applyPreset(p) {
  for (const c of CHARS) levels[c.id] = clampLevel(p.levels[c.id] || 0);
  spPicked = {};
  for (const id in presetSp(p)) spPicked[id] = presetSp(p)[id];
  saveLevels();
  sfx.click();
  renderSetup();
}
// Change a character's level by d (+1 or -1). From X, − goes back to 20.
function changeLevel(i, d) {
  const id = CHARS[i].id;
  levels[id] = levels[id] === LEVEL_X ? (d < 0 ? MAX_LEVEL : LEVEL_X) : clampLevel(levels[id] + d);
  saveLevels();
  sel = i;
  sfx.click();
  renderSetup();
}
function setAllLevels(value) {
  for (const c of CHARS) levels[c.id] = clampLevel(value);
  saveLevels();
  sfx.click();
  renderSetup();
}
function toggleSp(id) {
  // A character with several SP versions (spCount) counts up instead: off, SP1, SP2... back to off.
  const count = CHAR[id].spCount || 1;
  spPicked[id] = count > 1 ? ((spPicked[id] || 0) + 1) % (count + 1) : !spPicked[id];
  if (!spPicked[id]) delete spPicked[id];
  saveLevels();
  sfx.click();
  sel = CHARS.findIndex(c => c.id === id);
  renderSetup();
}

// The "Best:" line: the hardest night survived.
function bestText() {
  if (!best) return 'No night survived yet.';
  const on = CHARS.filter(c => (best.levels[c.id] || 0) > 0);
  return `Best: survived ${on.length} characters, <b>total ${best.sum} / ${MAX_SCORE()}</b>`;
}

// ---------- How to play ----------
// The general rules are written in index.html; each character's own rules come from its `desc`.
function buildHowto() {
  $('howChars').innerHTML = CHARS.map(c => `<li><b class="c-${c.id}">${c.name}</b> <span class="dim">(${c.where})</span>: ${c.desc}</li>`).join('');
}
function openHowto() {
  if (currentScreen === 'game' && G && !G.over && !G.paused) setPaused(true);   // don't die while reading
  $('howto').hidden = false;
  $('btnHowClose').focus({ preventScroll: true });
}
function closeHowto() { $('howto').hidden = true; }

// ---------- sound and captions buttons ----------
function renderMute() {
  $('btnMute').textContent = sfx.muted ? 'Sound off' : 'Sound on';
  $('btnMute').setAttribute('aria-pressed', String(sfx.muted));
  $('btnCC').textContent = captionsOn ? 'Captions on' : 'Captions off';
  $('btnCC').setAttribute('aria-pressed', String(captionsOn));
}
function toggleMute() {
  sfx.init();
  sfx.toggleMute();
  renderMute();
}
function toggleCaptions() {
  captionsOn = !captionsOn;
  store.set('captions', captionsOn);
  renderMute();
  dirty = true;
}

// ---------- Draft night (run.js has the rules) ----------
// The draft screen: with no run, the difficulty buttons and New run; with a run, the night's cards, the
// lineup, the shop between nights and Start night.
let draftHover = null;   // the id of the card or lineup face the mouse is over (for the info box)
function showDraft() {
  leaveNight();
  abandonArmed = false;
  draftHover = null;
  show('draft');
  renderDraft();
}
const rarityTag = id => `<span class="rar rar-${rarityOf(id)}">${RARITIES[rarityOf(id)].name} · ${pointsOf(id)}</span>`;
function renderDraft() {
  const R = draftRun;
  $('draftNew').hidden = !!R;
  $('draftRunBox').hidden = !R;
  $('btnDraftAbandon').hidden = !R;
  $('btnDraftAbandon').innerHTML = abandonArmed ? 'Really give up the run? <kbd>X</kbd>' : 'Abandon run <kbd>X</kbd>';
  const rec = draftRecords;
  $('draftRecords').innerHTML = `Runs ${rec.runs || 0} · won ${rec.wins || 0} · furthest night ${rec.bestNight || 0}` +
    RUN_DIFF_ORDER.map(d => ` · ${RUN_DIFFS[d].name} ${((rec.diffs || {})[d] || {}).wins || 0}`).join('');
  if (!R) {
    $('draftTitle').textContent = 'DRAFT NIGHT';
    $('draftSub').textContent = 'Pick a difficulty and start a run.';
    $('draftDiffs').innerHTML = RUN_DIFF_ORDER.map((d, i) => `<button type="button" data-diff="${d}" aria-pressed="${d === draftDiff}">` +
      `${RUN_DIFFS[d].name} <kbd>${i + 1}</kbd><br><span class="dim">goal ${RUN_DIFFS[d].goal} · everyone at level ${RUN_DIFFS[d].level}</span></button>`).join('');
    $('btnDraftStart').innerHTML = 'New run <kbd>Enter</kbd>';
    return;
  }
  const d = RUN_DIFFS[R.diff], have = lineupPoints(), adding = R.picked.reduce((s, id) => s + pointsOf(id), 0);
  $('draftTitle').textContent = `NIGHT ${R.night}`;
  $('draftSub').innerHTML = `${d.name} · everyone at level ${d.level} · lives ${'♥'.repeat(R.lives)}<span class="dim">${'♡'.repeat(Math.max(0, MAX_LIVES - R.lives))}</span>` +
    ` · lineup <b>${have}${adding ? ` + ${adding}` : ''}</b> / ${d.goal} points` +
    (have + adding >= d.goal ? ' · <b class="coin">enough to win: survive tonight!</b>' : '');
  // The cards. A taken card is highlighted; 1 to 5 take them too.
  $('draftCards').innerHTML = R.offer.length ? R.offer.map((id, i) => {
    const c = CHAR[id];
    return `<button type="button" class="draft-card rar-${rarityOf(id)}${R.picked.includes(id) ? ' taken' : ''}" data-card="${id}">` +
      `<kbd>${i + 1}</kbd>${iconHtml(c, ' big')}<span class="nm">${c.name}</span>${rarityTag(id)}` +
      `<span class="dim">${R.picked.includes(id) ? 'TAKEN' : 'take'}</span></button>`;
  }).join('') : '<p class="dim">Nobody left to offer: everyone is in your lineup.</p>';
  $('draftLineup').innerHTML = lineupChars().length
    ? lineupChars().map(id => `<span class="draft-face rar-${rarityOf(id)}" data-who="${id}">${faceHtml(CHAR[id])} ${CHAR[id].name}</span>`).join('')
    : '<span class="dim">Nobody yet. Take some cards!</span>';
  // The shop between nights.
  $('runShop').innerHTML = `<p class="coins">You have <b class="coin">$${R.coins}</b> in Paychecks</p>` +
    Object.keys(RUN_SHOP).map(key => {
      const it = RUN_SHOP[key], why = cantBuy(key);
      const state = why === 'owned' ? 'OWNED' : why === 'bought' ? 'BOUGHT' : why === 'full' ? 'FULL' : `$${runPrice(key)}`;
      return `<button type="button" data-runshop="${key}"${why ? ' disabled' : ''}><span><b>${it.name}</b>${it.upgrade ? ' <span class="dim">(whole run)</span>' : ''}<br>` +
        `<span class="dim">${it.desc}</span></span><span class="price">${state}</span></button>`;
    }).join('');
  $('btnDraftStart').innerHTML = `Start night ${R.night} <kbd>Enter</kbd>`;
  const who = draftHover && CHAR[draftHover];
  $('draftInfo').innerHTML = who ? `${rarityTag(who.id)} ${charInfo(who)}` : 'Point at a card to see how that character works. Take as many as you like: they stay for the whole run.';
}
// 6 AM on a Draft night. `info` comes from draftNightWon (run.js).
function showDraftWin(info) {
  const won = draft.result === 'won';
  $('winEyebrow').textContent = won ? 'Run complete!' : `Night ${info.night} survived`;
  $('winMsg').textContent = won
    ? `You won the run (${RUN_DIFFS[info.diff].name}) on night ${info.night}, with a lineup worth ${info.points} points (goal ${info.goal}).`
    : `Your lineup is worth ${info.points} of the ${info.goal} points you need.`;
  $('winLevels').innerHTML = info.lineup.filter(id => CHAR[id]).map(id => `<span class="rar-${rarityOf(id)}">${faceHtml(CHAR[id])} ${pointsOf(id)}</span>`).join('');
  $('winBest').innerHTML = won ? '<b>Run won!</b>' : `You earned <b class="coin">$${info.pay}</b> in Paychecks for the shop.`;
  endButtons(true, won ? 'New run' : `Pick for night ${info.night + 1}`, 'Title');
  if (won) sfx.chime();
  show('win');
}
// Caught on a Draft night: change the game over screen to say what happens to the run.
function draftCaught() {
  const lives = draftNightLost();
  $('scareTitle').textContent = lives ? 'CAUGHT' : 'RUN OVER';
  $('loseMsg').innerHTML += lives
    ? `<br><b>${lives} ${lives === 1 ? 'life' : 'lives'} left.</b> Play the night again.`
    : '<br><b>No lives left: the run is over.</b>';
  endButtons(false, lives ? 'Retry the night' : 'New run', 'Title');
}
