/* =====================================================================
   screens.js: DRAWING every screen. It reads the season (S), the
   player's design (ME) and the settings, and writes HTML into the page.
   It never changes the rules; season.js does that.

     show(name)        switch screens
     renderTitle()     title screen
     buildCreate() / renderCreate()   "Your object"
     buildSetup() / renderSetup()     season settings and cast
     renderShow()      the season: one function per phase, plus the cast list
     showMinigame() / renderMinigame()   a mini-game
     openInspect(id)   a contestant's card
   ===================================================================== */

let currentScreen = 'title';

// What the player designed on the "Your object" screen (saved in the browser).
const ME_DEFAULT = {
  name: 'Sparky', object: 'Lightbulb', sym: '★', color: 'yellow', pers: 'friendly',
  catch: 'Let\'s light this up!', bio: '',
  stats: { str: 5, spd: 5, smt: 5, cha: 5, lck: 5 },
  good: 'talent', bad: 'arena', tags: ['electronic', 'bright'],
};
const ME = Object.assign({}, ME_DEFAULT, store.get('me', {}));
ME.stats = fitBudget(Object.assign({}, ME_DEFAULT.stats, ME.stats));

// How many stat points are spent, and how many are left to spend.
const statsSpent = stats => STATS.reduce((sum, s) => sum + stats[s.id], 0);

// The season settings (also saved).
const SETTINGS = Object.assign({
  size: CAST_DEFAULT, format: 'solo', teamCount: 'auto', mergeAt: 8, mode: 'save',
  up: UP_DEFAULT, rejoins: 1, rejoinType: 'challenge',
}, store.get('settings', {}));

// The proposed cast on the setup screen (catalogue object names).
let CAST_NAMES = [];

let revealTimer = null, ffTimer = null; // timers for the vote reveal and fast-forward
let ffLines = [];                       // the fast-forward log (not saved)
let targetId = null;                    // who's picked in the social "target" list
let aboutId = null;                     // who you'd gossip about

// Only replaces an element's HTML when it actually changed, so redrawing
// every frame doesn't rebuild the page (or lose a hovered button).
function setHtml(el, html) {
  if (el._html !== html) { el.innerHTML = html; el._html = html; }
}

const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

function show(name) {
  currentScreen = name;
  for (const s of ['title', 'create', 'setup', 'show', 'mg']) $('scr-' + s).hidden = s !== name;
  renderTop();
}

function renderTop() {
  if (S && (currentScreen === 'show' || currentScreen === 'mg') && S.ep) {
    const live = alive().length;
    $('topInfo').textContent = `EP ${S.ep} · ${live}/${S.cast.length} LEFT · VOTE: ${MODES[S.settings.mode].short}${teamsActive() ? ' · TEAMS' : ''}`;
  } else $('topInfo').textContent = '';
}

// An ASCII frame around a title, like:
//   +==============================+
//   | EPISODE 4: ROCK BOTTOM       |
//   +==============================+
function titleCard(top, title) {
  const text = `${top}: ${String(title).toUpperCase()}`;
  const w = Math.max(text.length + 4, 26);
  const line = '+' + '='.repeat(w - 2) + '+';
  return `<pre class="ascii title-card">${line}\n|${esc((' ' + text).padEnd(w - 2))}|\n${line}</pre>`;
}

function hostSays(text) {
  return `<div class="host"><span class="who"><span class="sym">${HOST.sym}</span> ${HOST.name}:</span> ${text}</div>`;
}

// ---------------------------------------------------------------------
// Title
// ---------------------------------------------------------------------

function renderTitle() {
  $('btnContinue').hidden = !store.get('season', null);
  $('titleStrip').innerHTML = shuffle(OBJECTS).slice(0, 14).map(o => `<span class="sym o-${o.color}">${esc(o.sym)}</span>`).join('');
  const rec = store.get('records', null);
  $('records').textContent = rec && rec.seasons ? `Seasons played: ${rec.seasons} · Won: ${rec.wins} · Best finish: ${ordinal(rec.best)}` : '';
}

// ---------------------------------------------------------------------
// A contestant's card (used for the preview, the setup cast and in-game)
// ---------------------------------------------------------------------

function cardHtml(c) {
  const p = c.pers ? PERSONALITIES[c.pers] : null;
  const bars = STATS.map(s => {
    const v = c.stats[s.id];
    return `${s.short} ${'■'.repeat(v)}${'·'.repeat(Math.max(0, 10 - v))} ${String(v).padStart(2)}`;
  }).join('\n');
  return `<div class="card-head"><div class="big-sym o-${c.color}"><span class="sym">${esc(c.sym)}</span></div>
      <div><div class="card-name o-${c.color}">${esc(c.name)}</div><div class="card-sub">${esc(c.object)}${p ? ' · ' + p.name : ''}</div></div></div>
    ${c.catch ? `<p class="card-quote">"${esc(c.catch)}"</p>` : ''}
    ${c.quirk ? `<p class="card-bio">${esc(c.quirk)}</p>` : ''}
    ${c.bio ? `<p class="card-bio">${esc(c.bio)}</p>` : ''}
    <pre class="statbars">${bars}</pre>
    <div class="chips">${c.good.map(k => `<span class="chip good">+ ${KINDS[k].name}</span>`).join('')}${c.bad.map(k => `<span class="chip bad">- ${KINDS[k].name}</span>`).join('')}</div>
    ${c.tags.length ? `<div class="chips">${c.tags.map(t => `<span class="chip">${esc(TAGS[t] ? TAGS[t].label : t)}</span>`).join('')}</div>` : ''}`;
}

// ---------------------------------------------------------------------
// "Your object"
// ---------------------------------------------------------------------

const SYM_PICKS = ['★', '☺', '♥', '✦', '✧', '◉', '◘', '♢', '♤', '♧', 'Φ', 'λ', 'π', 'Σ', 'Ξ', '¿', '‽', '@', '$', '%', '&', '?', '#', '~'];

function buildCreate() {
  $('symPicks').innerHTML = SYM_PICKS.map(s => `<button type="button" class="pick" data-act="pickSym" data-sym="${esc(s)}">${esc(s)}</button>`).join('');
  $('meColors').innerHTML = COLORS.map(c => `<button type="button" class="swatch o-${c}" data-act="pickColor" data-color="${c}" aria-label="${c}">■</button>`).join('');
  $('mePers').innerHTML = PERSONALITY_ORDER.map(k => `<option value="${k}">${PERSONALITIES[k].name}: ${PERSONALITIES[k].desc}</option>`).join('');
  $('meStats').innerHTML = STATS.map(s => `<div class="stat-row"><label for="st-${s.id}">${s.name}</label><input type="range" id="st-${s.id}" min="${STAT_MIN}" max="${STAT_MAX}" step="1"><output id="sv-${s.id}"></output><span class="hint">${s.desc}</span></div>`).join('');
  const kindOpts = KIND_ORDER.map(k => `<option value="${k}">${KINDS[k].name} (${kindStatText(k)})</option>`).join('');
  $('meGood').innerHTML = kindOpts;
  $('meBad').innerHTML = kindOpts;
  $('meTags').innerHTML = TAG_ORDER.map(t => `<button type="button" class="tag" data-act="pickTag" data-tag="${t}">${t}</button>`).join('');
}

// Puts ME into the form.
function fillCreate() {
  $('meName').value = ME.name;
  $('meObject').value = ME.object;
  $('meSym').value = ME.sym;
  $('mePers').value = ME.pers;
  $('meCatch').value = ME.catch;
  $('meBio').value = ME.bio;
  for (const s of STATS) $('st-' + s.id).value = ME.stats[s.id];
  $('meGood').value = ME.good;
  $('meBad').value = ME.bad;
  renderCreate();
}

// Reads the form back into ME and saves it. `e` is the input event, if any:
// when a stat slider is pushed past the point budget, it stops at the
// highest value the points left allow.
function readCreate(e) {
  const moved = e && e.target && e.target.id && e.target.id.startsWith('st-') ? e.target : null;
  if (moved) {
    const id = moved.id.slice(3);
    const others = statsSpent(ME.stats) - ME.stats[id];
    const most = Math.min(STAT_MAX, STAT_BUDGET - others);
    if (Number(moved.value) > most) moved.value = most;
  }
  ME.name = $('meName').value;
  ME.object = $('meObject').value;
  ME.sym = firstChar($('meSym').value) || '';
  ME.pers = $('mePers').value;
  ME.catch = $('meCatch').value;
  ME.bio = $('meBio').value;
  for (const s of STATS) ME.stats[s.id] = Number($('st-' + s.id).value);
  ME.good = $('meGood').value;
  ME.bad = $('meBad').value;
  store.set('me', ME);
  renderCreate();
}

function renderCreate() {
  for (const s of STATS) $('sv-' + s.id).textContent = ME.stats[s.id];
  const left = STAT_BUDGET - statsSpent(ME.stats);
  $('statPoints').innerHTML = `<b class="${left > 0 ? 'hl' : 'dim'}">${left}</b> of ${STAT_BUDGET} points left`;
  document.querySelectorAll('#symPicks .pick').forEach(b => b.classList.toggle('on', b.dataset.sym === ME.sym));
  document.querySelectorAll('#meColors .swatch').forEach(b => b.classList.toggle('on', b.dataset.color === ME.color));
  document.querySelectorAll('#meTags .tag').forEach(b => b.classList.toggle('on', ME.tags.includes(b.dataset.tag)));
  $('mePreview').innerHTML = cardHtml(playerContestant(ME)) +
    (ME.good === ME.bad ? '<p class="bad">Your strength and weakness are the same, so they cancel out.</p>' : '');
}

// ---------------------------------------------------------------------
// Season setup
// ---------------------------------------------------------------------

function buildSetup() {
  $('setSize').min = CAST_MIN;
  $('setSize').max = CAST_MAX;
  let up = '';
  for (let n = UP_MIN; n <= UP_MAX; n++) up += `<option value="${n}">${n}</option>`;
  $('setUp').innerHTML = up;
  $('setMode').innerHTML = MODE_ORDER.map(m => `<label><input type="radio" name="mode" value="${m}"><span>${MODES[m].name}<span class="hint">${MODES[m].desc}</span></span></label>`).join('');
}

function renderSetup() {
  const st = SETTINGS;
  $('setSize').value = st.size;
  $('setSizeVal').textContent = st.size;
  document.querySelectorAll('input[name="format"]').forEach(r => { r.checked = r.value === st.format; });
  document.querySelectorAll('input[name="mode"]').forEach(r => { r.checked = r.value === st.mode; });
  let merge = '';
  for (let n = 4; n <= st.size - 2; n++) merge += `<option value="${n}">${n} left</option>`;
  $('setMerge').innerHTML = merge;
  st.mergeAt = clamp(st.mergeAt, 4, st.size - 2);
  $('setMerge').value = st.mergeAt;
  // Bigger casts can have more teams: up to one per TEAM_MIN_SIZE objects.
  let teams = `<option value="auto">Auto (${teamCountAuto(st.size)})</option>`;
  for (let n = TEAM_COUNT_MIN; n <= teamCountMax(st.size); n++) teams += `<option value="${n}">${n}</option>`;
  $('setTeams').innerHTML = teams;
  if (st.teamCount !== 'auto') st.teamCount = clamp(Number(st.teamCount) || TEAM_COUNT_MIN, TEAM_COUNT_MIN, teamCountMax(st.size));
  $('setTeams').value = String(st.teamCount);
  $('setUp').value = st.up;
  $('setRejoins').value = st.rejoins;
  $('setRejoinType').value = st.rejoinType;
  $('teamFields').hidden = st.format !== 'teams';
  $('upField').hidden = st.format === 'teams';
  $('setRejoinType').disabled = st.rejoins === 0;

  // Keep the proposed cast the right size.
  const want = st.size - 1;
  if (CAST_NAMES.length > want) CAST_NAMES = CAST_NAMES.slice(0, want);
  while (CAST_NAMES.length < want) {
    const name = swapCastName(CAST_NAMES, ME);
    if (!name) break;
    CAST_NAMES.push(name);
  }
  const p = playerContestant(ME);
  $('setupCast').innerHTML =
    `<div class="cast-tile me-tile"><span class="sym o-${p.color}">${esc(p.sym)}</span><button class="name" data-act="inspectMe">${esc(p.name)} (you)</button></div>` +
    CAST_NAMES.map((n, i) => {
      const o = OBJECTS.find(x => x.name === n);
      return `<div class="cast-tile"><span class="sym o-${o.color}">${esc(o.sym)}</span><button class="name" data-act="inspectObj" data-name="${esc(n)}">${esc(n)}</button><button class="mini-btn" data-act="swapCast" data-i="${i}" title="Swap for someone else" aria-label="Swap ${esc(n)}">↻</button></div>`;
    }).join('');
}

function readSetup() {
  const st = SETTINGS;
  st.size = Number($('setSize').value);
  const f = document.querySelector('input[name="format"]:checked');
  if (f) st.format = f.value;
  const m = document.querySelector('input[name="mode"]:checked');
  if (m) st.mode = m.value;
  st.teamCount = $('setTeams').value === 'auto' ? 'auto' : Number($('setTeams').value);
  st.mergeAt = Number($('setMerge').value) || st.mergeAt;
  st.up = Number($('setUp').value);
  st.rejoins = Number($('setRejoins').value);
  st.rejoinType = $('setRejoinType').value;
  store.set('settings', st);
  renderSetup();
}

// ---------------------------------------------------------------------
// The season
// ---------------------------------------------------------------------

function renderShow() {
  if (!S) return;
  const phase = S.phase;
  const body = {
    social: socialHtml, intro: introHtml, results: resultsHtml, elim: elimHtml, ballot: ballotHtml,
    reveal: revealHtml, ff: ffHtml, rejoin: rejoinHtml, returned: returnedHtml, finale: finaleHtml, done: doneHtml,
    teamform: teamformHtml,
  }[phase];
  setHtml($('showBody'), body ? body() : '');
  setHtml($('castPanel'), castPanelHtml());
  renderTop();
  scheduleTimers();
}

// Starts the reveal and fast-forward timers when they're needed.
function scheduleTimers() {
  if (S.phase === 'reveal' && S.cur.revealed < S.cur.vote.order.length && !revealTimer) {
    revealTimer = setTimeout(() => {
      revealTimer = null;
      if (S && S.phase === 'reveal') { S.cur.revealed++; renderShow(); }
    }, S.cur.revealed === 0 ? 400 : REVEAL_STEP);
  }
  if (S.phase === 'ff' && !ffTimer) {
    ffTimer = setTimeout(() => {
      ffTimer = null;
      if (!S || S.phase !== 'ff' || currentScreen !== 'show') return;
      const r = autoEpisode();
      if (r) ffLines.push(r);
      renderShow();
    }, FF_STEP);
  }
}

function stopTimers() {
  clearTimeout(revealTimer); revealTimer = null;
  clearTimeout(ffTimer); ffTimer = null;
}

// ----- Social -----

function socialHtml() {
  const c = S.cur;
  let h = titleCard(`EPISODE ${S.ep}`, c.title);
  const last = S.history[S.history.length - 1];
  if (last) h += `<p class="dim">Last time: ${nm(byId(last.out))} was sent to ${BIN}.</p>`;
  // What happened off screen (drama.js). Seasons saved before this existed have none.
  if (c.events && c.events.length) h += `<div class="section"><h3>MEANWHILE, OFF SCREEN...</h3><ul class="feed">${c.events.map(n => `<li>${n}</li>`).join('')}</ul></div>`;
  h += `<div class="section"><h3>GOSSIP</h3>${c.news.length ? `<ul class="feed">${c.news.map(n => `<li>${n}</li>`).join('')}</ul>` : '<p class="dim">A quiet day. Suspiciously quiet.</p>'}</div>`;
  if (c.confessionals && c.confessionals.length) {
    h += `<div class="section"><h3>CONFESSIONALS</h3>${c.confessionals.map(x =>
      `<div class="conf"><span class="rec">[● REC]</span> ${nm(byId(x.id))}: <i>"${x.text}"</i></div>`).join('')}</div>`;
  }

  // Someone comes up to you (answering is free).
  const e = c.encounter;
  if (e && byId(e.from).alive) {
    h += `<div class="box alert section"><h3>${nm(byId(e.from))} COMES UP TO YOU</h3><p>"${e.text}"</p>`;
    h += e.result ? `<p>${e.result}</p>` : `<div class="btn-row">${e.answers.map((a, i) => `<button class="btn" data-act="reply" data-i="${i}">${esc(a)}</button>`).join('')}</div><p class="hint">Answering is free.</p>`;
    h += '</div>';
  }

  if (S.invite && byId(S.invite.from).alive) {
    h += `<div class="box alert section">${nm(byId(S.invite.from))} wants to team up with you in an alliance. (Answering is free.)
      <div class="btn-row"><button class="btn" data-act="inviteYes">Accept</button><button class="btn" data-act="inviteNo">Decline</button></div></div>`;
  }

  const others = alive().filter(o => !o.isPlayer).sort((a, b) => a.name.localeCompare(b.name));
  if (targetId === null || !others.some(o => o.id === targetId)) targetId = others[0].id;
  const aboutOptions = others.filter(o => o.id !== targetId);
  if (!aboutOptions.some(o => o.id === aboutId)) aboutId = aboutOptions.length ? aboutOptions[0].id : null;
  const al = allianceOf(PLAYER);
  h += `<div class="section box"><h3>YOUR MOVE · ${c.actionsLeft} LEFT</h3>`;
  if (c.actionsLeft > 0) {
    const favs = fanFavorites(); // being seen with these helps in viewer votes (viewers.js)
    h += `<div class="target-row"><label for="actTarget">With:</label><select id="actTarget">${others.map(o =>
      `<option value="${o.id}"${o.id === targetId ? ' selected' : ''}>${esc(o.sym)} ${esc(o.name)} (${relLabel(S.rel[o.id][PLAYER])})${al && al.members.includes(o.id) ? ' ♦ ally' : ''}${favs.has(o.id) ? ' ★ fan favorite' : ''}</option>`).join('')}</select>
      <button class="btn small" data-act="inspectTarget">Card</button>
      <span class="hint">${PERSONALITIES[byId(targetId).pers].name}${favs.has(targetId) ? ' · <span class="hl">★ fan favorite: being friendly with them wins you saves</span>' : ''}</span></div>
      <div class="sub-label">SAY SOMETHING</div>
      <div class="action-grid">${DIALOGUE_ORDER.map(k =>
        `<button class="btn" data-act="say" data-key="${k}">${DIALOGUE[k].name}<span class="act-hint">${esc(DIALOGUE[k].hint)}</span></button>`).join('')}</div>
      <div class="target-row about-row"><label for="actAbout">Gossip about:</label><select id="actAbout">${others.filter(o => o.id !== targetId).map(o =>
        `<option value="${o.id}"${o.id === aboutId ? ' selected' : ''}>${esc(o.sym)} ${esc(o.name)}</option>`).join('')}</select></div>
      <div class="sub-label">OR DO SOMETHING</div>
      <div class="action-grid">
        <button class="btn" data-act="act" data-type="ally">Ally<span class="act-hint">Vote together</span></button>
        <button class="btn" data-act="act" data-type="drama">Drama<span class="act-hint">+fans, +haters, they hate you</span></button>
        <button class="btn" data-act="act" data-type="campaign">Campaign<span class="act-hint">+fans (no target)</span></button>
      </div>`;
  } else h += '<p class="dim">No moves left this episode.</p>';
  if (al) h += `<p>Your alliance <i>${esc(al.name)}</i>: ${al.members.filter(m => m !== PLAYER).map(m => nm(byId(m))).join(', ')} <button class="btn small" data-act="leaveAlliance">Leave</button></p>`;
  h += '</div>';
  h += tokensBox('social');
  if (c.spy) h += `<div class="section box"><h3>SPY GLASS: WHO THEY'D VOTE OUT</h3><ul class="feed">${c.spy.map(l => `<li>${l}</li>`).join('')}</ul></div>`;
  if (c.actionLog.length) h += `<div class="section"><h3>WHAT YOU DID</h3><ul class="feed">${c.actionLog.map(l => `<li>${l}</li>`).join('')}</ul></div>`;
  h += `<div class="btn-row"><button class="btn big" data-act="toChallenge">On to the challenge</button></div>`;
  return h;
}

// ----- Tokens (tokens.js) -----

// Your tokens, with a button for each one you can use right now. `when` is
// which screen this is: 'social', 'up' (you're up for elimination),
// 'ballot', 'out' (in the bin) or 'gone' (just eliminated).
function tokensBox(when) {
  const p = me(), mine = p.tokens || [];
  if (!mine.length) return when === 'social' ? '<p class="dim">Tokens: none yet. Come first in a challenge to win one!</p>' : '';
  const counts = {};
  mine.forEach(k => { counts[k] = (counts[k] || 0) + 1; });
  let h = '<div class="section box tokens"><h3>YOUR TOKENS</h3>';
  for (const key of Object.keys(counts)) {
    const t = TOKENS[key];
    const usable = t.when === when && tokenUsable(key);
    h += `<div class="token-row">${tokenName(key)}${counts[key] > 1 ? ` x${counts[key]}` : ''} <span class="dim">${esc(t.desc)}</span>`;
    if (usable) h += ' ' + tokenButtons(key);
    h += '</div>';
  }
  return h + '</div>';
}

// Can this token be used right now (beyond being the right screen)?
function tokenUsable(key) {
  if (key === 'swap') return teamsActive();
  if (key === 'disband') return S.alliances.length > 0;
  if (key === 'win') return !tokenActive(me(), 'win');
  if (key === 'double') return !tokenActive(me(), 'double');
  if (key === 'shield') return !tokenActive(me(), 'shield');
  if (key === 'swapvote') return !S.cur.swapVote && S.cur.nominees.length > 1;
  if (key === 'immunity') return S.cur.nominees.length > 1 || S.cur.nominees[0] === PLAYER;
  return true;
}

// The button(s) for using a token: some need you to pick a team, an alliance
// or an object.
function tokenButtons(key) {
  const b = (arg, text) => `<button class="btn small" data-act="token" data-token="${key}" data-arg="${arg}">${text}</button>`;
  if (key === 'swap') return S.teams.map((t, i) => i === me().team ? '' : b(i, 'Join ' + esc(t.name.replace('Team ', '')))).join(' ');
  if (key === 'disband') return S.alliances.map((al, i) => b(i, 'Break up ' + esc(al.name))).join(' ');
  if (key === 'swapvote') return S.cur.nominees.filter(n => n !== PLAYER).map(n => b(n, 'Swap with ' + esc(byId(n).name))).join(' ');
  if (key === 'revenge') return alive().filter(o => !o.isPlayer).map(o => b(o.id, esc(o.sym) + ' ' + esc(o.name))).join(' ');
  return b('', 'Use it');
}

// ----- Forming teams -----

function teamformHtml() {
  let h = titleCard('SEASON START', 'pick your team');
  h += hostSays(`Welcome, contestants! There are <b class="hl">${S.teams.length} teams</b> this season. Walk to the base of the team you want to join. Choose wisely... and quickly, before the bases fill up!`);
  h += `<div class="section">${S.teams.map(t => `<div class="team-name o-${t.color}">${esc(t.name)}</div>`).join('')}</div>`;
  h += '<p class="dim">Everyone else picks too: they tend to go where their friends are. Your Speed decides how fast you walk.</p>';
  return h + `<div class="btn-row"><button class="btn big" data-act="teamformPlay">Start walking</button></div>`;
}

// ----- Challenge intro -----

function statLine(kind) {
  const k = KINDS[kind], p = me();
  let note = p.good.includes(kind) ? ' <span class="good">(your strength, +2)</span>' : p.bad.includes(kind) ? ' <span class="bad">(your weakness, -2)</span>' : '';
  if (p.hurt && p.hurt.ep === S.ep && k.stats.includes(p.hurt.stat)) note += ` <span class="bad">(hurt, -${HURT})</span>`;
  if (p.boost && p.boost.ep === S.ep && k.stats.includes(p.boost.stat)) note += ` <span class="good">(practiced, +${PRACTICE})</span>`;
  const both = k.stats.length > 1 ? ' (the average of both)' : '';
  let social = k.social ? '<br><span class="dim">In this one, what the others think of you matters: friends go easy on you, enemies come after you.</span>' : '';
  if (k.creative) social = '<br><span class="dim">Get creative! The host and two guest judges score your work, each with their own taste. A judge who likes you leans your way.</span>';
  return `Uses <b>${kindStatText(kind, true)}</b>. Yours counts as <b class="hl">${effStat(p, kind)}</b>${both}${note}.${social}`;
}

function introHtml() {
  const c = S.cur, k = KINDS[c.kind];
  let h = titleCard(`EPISODE ${S.ep}`, c.title);
  h += hostSays(`Today's challenge is <b class="hl">${k.name}</b>! ${k.host}`);
  if (c.twist) h += `<div class="box alert section"><b class="hl">TWIST: ${TWISTS[c.twist].name}!</b> ${esc(TWISTS[c.twist].desc)}</div>`;
  h += `<p>${statLine(c.kind)}</p>`;
  h += teamsActive()
    ? `<p class="dim">The team with the lowest average score is up for elimination.</p>${teamsHtml()}`
    : `<p class="dim">The bottom ${Math.min(S.settings.up, alive().length - 1)} are up for elimination.</p>`;
  h += `<div class="btn-row"><button class="btn big" data-act="playChallenge">Start the challenge</button></div>`;
  return h;
}

function teamsHtml() {
  return S.teams.map((t, i) => {
    const members = alive().filter(o => o.team === i);
    if (!members.length) return '';
    return `<div class="team-name o-${t.color}">${esc(t.name)}${me().team === i ? ' (yours)' : ''}</div><div>${members.map(nm).join(' ')}</div>`;
  }).join('');
}

// ----- Results -----

function resultsHtml() {
  const c = S.cur;
  let h = titleCard(c.type === 'rejoin' ? 'REJOIN RESULTS' : `EPISODE ${S.ep}`, KINDS[c.kind].name);
  if (c.type === 'ep' && c.teamScores) {
    h += '<div class="section"><h3>TEAM SCORES</h3>';
    S.teams.forEach((t, i) => {
      if (c.teamScores[i] === null) return;
      const tag = i === c.winTeam ? ' <span class="good">WINS</span>' : i === c.loseTeam ? ' <span class="bad">LOSES</span>' : '';
      const spirit = c.teamSpirit ? c.teamSpirit[i] : 0;
      const spiritText = spirit ? ` <span class="${spirit > 0 ? 'good' : 'bad'}">(team spirit ${spirit > 0 ? '+' : ''}${spirit})</span>` : '';
      h += `<div><span class="o-${t.color}">${esc(t.name)}</span> scored <b>${c.teamScores[i]}</b>${spiritText}${tag}</div>`;
    });
    h += '</div>';
  }
  const up = new Set(c.nominees || []);
  h += `<div class="section board-wrap"><table class="board"><thead><tr><th>#</th><th>CONTESTANT</th>${c.teamScores ? '<th>TEAM</th>' : ''}<th class="num">SCORE</th><th></th></tr></thead><tbody>`;
  c.ranking.forEach((id, i) => {
    const o = byId(id), s = c.scores[id];
    const cls = (o.isPlayer ? 'me-row ' : '') + (up.has(id) ? 'up-row' : '');
    h += `<tr class="${cls}"><td class="num">${i + 1}</td><td>${nm(o)}</td>${c.teamScores ? `<td class="o-${S.teams[o.team].color}">${esc(S.teams[o.team].name.replace('Team ', ''))}</td>` : ''}<td class="num">${s}</td><td class="barcell">${'█'.repeat(Math.round(s / 100 * 14))}</td></tr>`;
  });
  h += '</tbody></table></div>';
  if (c.type === 'rejoin') {
    h += `<p class="big-news win">${nm(byId(c.ranking[0]))} wins the rejoin!</p>`;
    h += `<div class="btn-row"><button class="btn big" data-act="rejoinBack">Bring them back</button></div>`;
  } else {
    const top = byId(c.ranking[0]);
    h += `<p>${nm(top)} came first${(c.winTokens || []).includes(top.id) ? ' (thanks to a Win Token)' : ''} and wins a ${c.tokenWon ? tokenName(c.tokenWon) : 'token'}${c.tokenWon2 ? ` and a ${tokenName(c.tokenWon2)} (Double Prize!)` : ''}!${top.isPlayer && c.tokenWon ? ` <span class="dim">${esc(TOKENS[c.tokenWon].desc)}</span>` : ''}</p>`;
    if (c.revengeUp !== undefined) h += `<p>${nm(byId(c.revengeUp))} is up because of a ${tokenName('revenge')}.</p>`;
    h += `<p><b>Up for elimination:</b> ${c.nominees.map(id => nm(byId(id))).join(', ')}</p>`;
    h += `<div class="btn-row"><button class="btn big" data-act="toElim">To the elimination</button></div>`;
  }
  return h;
}

// ----- Elimination -----

function modesHtml(sel, purpose) {
  const desc = {
    out: MODES,
    back: { save: { desc: 'Viewers vote for who comes back. Fans matter.' }, contest: { desc: 'The objects still in the game vote for who comes back.' }, viewer: { desc: 'Viewers vote for who comes back. Fans matter, haters hurt.' }, likes: { desc: 'The most-liked one comes back.' } },
    win: { save: { desc: 'Viewers vote for the winner. Fans matter.' }, contest: { desc: 'The jury (every eliminated object) votes for the winner.' }, viewer: { desc: 'Viewers vote for the winner. Fans matter, haters hurt.' }, likes: { desc: 'The most-liked one wins.' } },
  }[purpose];
  return `<div class="section"><h3>HOST'S CHOICE: HOW DO WE VOTE?</h3><div class="modes">${MODE_ORDER.map(m =>
    `<button class="mode${m === sel ? ' on' : ''}" data-act="setMode" data-mode="${m}"><b>${MODES[m].name}</b><span>${desc[m].desc}</span></button>`).join('')}</div></div>`;
}

function nomineeLine(o) {
  return `<div>${nm(o)} <span class="dim">· fans</span> <span class="good">${fmt(o.fans)}</span> <span class="dim">· haters</span> <span class="bad">${fmt(o.haters)}</span>${o.isPlayer ? '' : ` <span class="dim">·</span> <span class="${relClass(S.rel[o.id][PLAYER])}">${relLabel(S.rel[o.id][PLAYER]).toLowerCase()} with you</span>`}</div>`;
}

function elimHtml() {
  const c = S.cur;
  let h = titleCard('ELIMINATION', c.title);
  if (c.nominees.length === 1) {
    h += hostSays(`Only ${nm(byId(c.nominees[0]))} is left on the losing team. No vote needed!`);
    return h + `<div class="btn-row"><button class="btn big danger" data-act="startVote">Into the bin</button></div>`;
  }
  h += hostSays(`${c.nominees.length} objects are up for elimination. One of them is going to ${BIN}.`);
  h += `<div class="section">${c.nominees.map(id => nomineeLine(byId(id))).join('')}</div>`;
  if (c.tokenLog && c.tokenLog.length) h += `<ul class="feed">${c.tokenLog.map(l => `<li>${l}</li>`).join('')}</ul>`;
  if (c.nominees.includes(PLAYER)) h += tokensBox('up');
  h += modesHtml(c.mode, 'out');
  h += `<div class="btn-row"><button class="btn big" data-act="startVote">Start the vote</button></div>`;
  return h;
}

// ----- Ballot (you vote) -----

function ballotOptions() {
  const c = S.cur;
  if (c.type === 'ep') return c.nominees.filter(id => id !== PLAYER);
  if (c.type === 'rejoin') return c.cands;
  return c.finalists;
}

function ballotHtml() {
  const c = S.cur, options = ballotOptions();
  const q = c.type === 'ep' ? 'Who should go to the bin?' : c.type === 'rejoin' ? 'Who should come back?' : 'You\'re on the jury. Who deserves to win?';
  let h = titleCard('YOUR VOTE', c.title) + hostSays(q);
  const al = allianceOf(PLAYER);
  if (al && c.type === 'ep') {
    const t = allianceTarget(al, options);
    if (t !== null && t !== undefined) h +=`<p>Your alliance <i>${esc(al.name)}</i> is voting for ${nm(byId(t))}.</p>`;
  }
  if (c.type === 'ep') {
    if (tokenActive(me(), 'double')) h += `<p class="good">Your ${tokenName('double')} is on: this vote counts twice.</p>`;
    else h += tokensBox('ballot');
  }
  h += `<div class="ballot">${options.map(id => {
    const o = byId(id), r = S.rel[id][PLAYER];
    return `<button data-act="ballot" data-id="${id}">${nm(o)}<span class="why"><span class="${relClass(r)}">${relLabel(r)}</span> with you · ${o.wins} win${o.wins === 1 ? '' : 's'}</span></button>`;
  }).join('')}</div>`;
  return h;
}

// ----- Reveal -----

function revealHtml() {
  const c = S.cur, v = c.vote, purpose = v.purpose;
  const head = purpose === 'out'
    ? (v.mode === 'save' ? 'THE VIEWERS\' SAVES' : v.mode === 'viewer' ? 'VOTES TO ELIMINATE' : v.mode === 'likes' ? 'LIKES & DISLIKES' : 'THE CONTESTANTS\' VOTES')
    : purpose === 'back' ? 'WHO COMES BACK?' : 'AND THE WINNER IS...';
  const unit = v.mode === 'contest' ? 'vote' : v.mode === 'likes' ? (purpose === 'out' ? 'dislike' : 'like') : purpose === 'out' && v.mode === 'save' ? 'save' : 'vote';
  let h = titleCard(c.type === 'finale' ? 'THE FINALE' : c.type === 'rejoin' ? 'REJOIN VOTE' : 'ELIMINATION', head);
  // Tokens computer objects used right before the vote (tokens.js).
  if (c.tokenNews && c.tokenNews.length) h += `<ul class="feed section">${c.tokenNews.map(l => `<li>${l}</li>`).join('')}</ul>`;
  if (v.swapped) h += `<p class="hl">SWAP VOTE: ${nm(byId(v.swapped[0]))} and ${nm(byId(v.swapped[1]))} traded their votes!</p>`;
  const max = Math.max(1, ...v.order.map(id => v.counts[id] || 0));
  h += '<div class="reveal">';
  v.order.forEach((id, i) => {
    const isResult = i === v.order.length - 1;
    if (i >= c.revealed) { h += `<div class="reveal-row pending"><span>???</span><span></span><span>...</span></div>`; return; }
    const n = v.counts[id] || 0;
    let tag;
    if (purpose === 'out') tag = isResult ? '<span class="bad tagline2">ELIMINATED</span>' : `<span class="good tagline2">${v.mode === 'save' ? 'SAVED' : 'SAFE'}</span>`;
    else if (purpose === 'back') tag = isResult ? '<span class="good tagline2">IS BACK!</span>' : '<span class="dim tagline2">STAYS IN THE BIN</span>';
    else tag = isResult ? '<span class="good tagline2">WINNER!</span>' : '<span class="dim tagline2">RUNNER-UP</span>';
    let count = v.auto ? 'no vote needed' : `${fmt(n)} ${unit}${n === 1 ? '' : 's'}`;
    if (v.likes && purpose === 'out') count = `${fmt(v.likes[id])} likes · ${count}`;
    if (tokenActive(byId(id), 'shield') && purpose === 'out') count += ' (shielded)';
    h += `<div class="reveal-row${isResult ? ' result' + (purpose === 'out' ? '' : ' win') : ''}"><span class="nm">${nm(byId(id))}</span><span class="vbar"><span class="vb">${v.auto ? '' : '█'.repeat(Math.max(1, Math.round(n / max * 20)))} </span><span class="dim">${count}</span></span>${tag}${v.mode !== 'contest' && !v.auto ? `<span class="why-row">${viewerReasons(byId(id))}</span>` : ''}</div>`;
  });
  h += '</div>';

  if (c.revealed < v.order.length) return h + `<div class="btn-row"><button class="btn" data-act="revealAll">Reveal all</button></div>`;

  const r = byId(v.result);
  if (v.tie) h += '<p class="dim">It was a tie, so the viewers broke it.</p>';
  if (v.prizeToken) h += `<p class="hl">Most liked: ${nm(byId(v.prize))} wins a prize, a ${tokenName(v.prizeToken)}!</p>`;
  if (!c.exitLine) c.exitLine = pick(EXIT_LINES);
  if (purpose === 'out') {
    h += `<p class="big-news out">${r.isPlayer ? 'You have been eliminated!' : `${nm(r)} is eliminated!`}</p>`;
    h += `<p>${nm(r)}: ${esc(c.exitLine)} <span class="dim">(launched into ${BIN})</span></p>`;
    if (r.isPlayer) {
      const more = S.rejoinIdx < S.rejoinAt.length;
      h += `<p>The show goes on without you. The season will fast-forward ${more ? 'to the next <b>rejoin</b>, where you might get back in' : 'to the finale'}.</p>`;
      if (hasToken(me(), 'rejoin')) h += `<p class="good">You have a ${tokenName('rejoin')}: you can use it on the next screen to climb right back in!</p>`;
      if (hasToken(me(), 'revenge') && !S.revenge) h += tokensBox('gone');
      else if (S.revenge && S.revenge.from === PLAYER) h += `<p class="hl">Revenge: ${nm(byId(S.revenge.target))} will be up next episode.</p>`;
    }
  } else if (purpose === 'back') {
    h += `<p class="big-news win">${r.isPlayer ? 'YOU are coming back!' : `${nm(r)} is coming back!`}</p>`;
  } else {
    h += `<p class="big-news win">${nm(r)} WINS THE SEASON!</p>`;
  }
  if (v.mode === 'contest' && v.ballots.length) {
    h += `<details><summary>Who voted for whom</summary><div class="ballots">${v.ballots.map(([a, b]) => `<div>${nm(byId(a))} → ${nm(byId(b))}</div>`).join('')}</div></details>`;
  }
  const next = purpose === 'out' ? (r.isPlayer ? 'Watch the rest' : 'Next episode') : purpose === 'back' ? 'Continue' : 'Final standings';
  return h + `<div class="btn-row"><button class="btn big" data-act="afterReveal">${next}</button></div>`;
}

// ----- Fast-forward -----

function ffHtml() {
  let h = titleCard('FAST FORWARD', 'live from the bin');
  h += `<p>You're out, but the show goes on. Episodes play by themselves until ${S.rejoinIdx < S.rejoinAt.length ? 'the next rejoin' : 'the finale'}.</p>`;
  h += `<div class="ff-log" id="ffLog">${ffLines.map(r => `<div>${r.line}${r.news.map(n => `<div class="ff-news">${n}</div>`).join('')}</div>`).join('') || '<div class="dim">Rolling...</div>'}</div>`;
  h += tokensBox('out');
  h += `<div class="btn-row"><button class="btn" data-act="ffSkip">Skip ahead</button></div>`;
  return h;
}

// ----- Rejoin -----

function rejoinHtml() {
  const c = S.cur;
  let h = titleCard('REJOIN', c.title);
  h += hostSays(`${c.cands.length} object${c.cands.length === 1 ? ' is' : 's are'} in ${BIN}. One of them gets a second chance!`);
  h += `<div class="section"><h3>IN THE BIN</h3><div>${c.cands.map(id => nm(byId(id))).join(' ')}</div></div>`;
  const playing = c.cands.includes(PLAYER);
  if (c.how === 'challenge') {
    h += `<p>The rejoin challenge is <b class="hl">${KINDS[c.kind].name}</b>. Whoever wins comes back.</p>`;
    if (playing) h += `<p>${statLine(c.kind)}</p><div class="btn-row"><button class="btn big" data-act="rejoinPlay">Play for your spot</button></div>`;
    else h += `<div class="btn-row"><button class="btn big" data-act="rejoinWatch">Watch the rejoin</button></div>`;
  } else {
    h += modesHtml(c.mode, 'back');
    h += `<div class="btn-row"><button class="btn big" data-act="startVote">Start the vote</button></div>`;
  }
  return h;
}

function returnedHtml() {
  const r = byId(S.cur.returner);
  let h = titleCard('REJOIN', S.cur.title);
  h += `<p class="big-news win">${r.isPlayer ? 'YOU\'RE BACK IN THE GAME!' : `${nm(r)} climbs out of ${BIN}!`}</p>`;
  if (r.isPlayer) h += '<p>Second chances don\'t come twice. Make it count.</p>';
  else if (!me().alive) h += '<p class="dim">Not you this time. Back to fast-forward...</p>';
  return h + `<div class="btn-row"><button class="btn big" data-act="nextStep">Next episode</button></div>`;
}

// ----- Finale -----

function finaleHtml() {
  const c = S.cur;
  let h = titleCard('THE FINALE', 'final two');
  h += hostSays('Two objects. One prize. This is it!');
  h += `<div class="finalists">${c.finalists.map(id => {
    const o = byId(id);
    return `<div class="card">${cardHtml(o)}<dl class="kv"><dt>Wins</dt><dd>${o.wins}</dd><dt>Times up</dt><dd>${o.timesUp}</dd><dt>Fans</dt><dd class="good">${fmt(o.fans)}</dd><dt>Haters</dt><dd class="bad">${fmt(o.haters)}</dd></dl></div>`;
  }).join('')}</div>`;
  h += modesHtml(c.mode, 'win');
  h += `<div class="btn-row"><button class="btn big" data-act="startVote">Crown the winner</button></div>`;
  return h;
}

// ----- Season over -----

function doneHtml() {
  const w = byId(S.winner), p = me();
  let h = titleCard('SEASON OVER', 'final standings');
  h += `<p class="big-news win">${w.isPlayer ? 'YOU WON THE SEASON!' : `${nm(w)} wins!`}</p>`;
  if (!w.isPlayer) h += `<p>You finished <b class="hl">${ordinal(p.place)}</b> out of ${S.cast.length}.</p>`;
  const rows = S.cast.slice().sort((a, b) => a.place - b.place);
  h += `<div class="section board-wrap"><table class="board"><thead><tr><th>PLACE</th><th>CONTESTANT</th><th class="num">OUT IN</th><th class="num">WINS</th><th class="num">TIMES UP</th></tr></thead><tbody>${rows.map(o =>
    `<tr class="${o.isPlayer ? 'me-row' : ''}"><td class="num">${ordinal(o.place)}</td><td>${nm(o)}${o.returned ? ' <span class="dim">(rejoined)</span>' : ''}</td><td class="num">${o.place <= 2 ? '-' : 'EP ' + o.elimEp}</td><td class="num">${o.wins}</td><td class="num">${o.timesUp}</td></tr>`).join('')}</tbody></table></div>`;
  h += `<div class="btn-row"><button class="btn big" data-act="rematch">New season, same settings</button><button class="btn" data-act="newGame">Change my object</button><button class="btn" data-act="toTitle">Title</button></div>`;
  return h;
}

// ----- The cast panel -----

function castRow(o) {
  const al = allianceOf(PLAYER);
  const ally = al && al.members.includes(o.id) && !o.isPlayer ? '<span class="ally-mark" title="In your alliance">♦</span>' : '';
  let right;
  if (o.isPlayer) right = '<span class="r hl">YOU</span>';
  else if (!o.alive) right = `<span class="r dim">${o.place ? ordinal(o.place) : 'out EP ' + o.elimEp}</span>`;
  else { const r = S.rel[o.id][PLAYER]; right = `<span class="r ${relClass(r)}">${relLabel(r)}</span>`; }
  const tok = !o.isPlayer && o.tokens && o.tokens.length ? `<span class="token" title="Has ${o.tokens.length} token${o.tokens.length > 1 ? 's' : ''}">¤${o.tokens.length > 1 ? o.tokens.length : ''}</span>` : '';
  return `<button class="crow${o.alive ? '' : ' gone'}" data-act="inspect" data-id="${o.id}"><span class="sym o-${o.color}">${esc(o.sym)}</span><span class="n">${esc(o.name)}</span>${tok}${ally}${right}</button>`;
}

function castPanelHtml() {
  const p = me(), al = allianceOf(PLAYER), live = alive();
  let h = `<h3>CAST · ${live.length}/${S.cast.length} LEFT</h3>`;
  const tokens = (p.tokens || []).map(k => TOKENS[k].name).join(', ');
  h += `<div class="you-box">${nm(p)}${p.alive ? '' : ' <span class="bad">(in the bin)</span>'}<br>Fans <span class="good">${fmt(p.fans)}</span> · Haters <span class="bad">${fmt(p.haters)}</span> · Wins ${p.wins}${al ? `<br>Alliance: <i>${esc(al.name)}</i>` : ''}${tokens ? `<br>Tokens: <span class="token">${esc(tokens)}</span>` : ''}</div>`;
  h += '<div class="dim" style="font-size:11px">How each object feels about you. Click for their card.</div>';
  if (teamsActive()) {
    S.teams.forEach((t, i) => {
      const members = live.filter(o => o.team === i);
      if (members.length) h += `<div class="team-name o-${t.color}">${esc(t.name)}</div>` + members.map(castRow).join('');
    });
  } else h += live.map(castRow).join('');
  const gone = out().sort((a, b) => (a.place || 0) - (b.place || 0) || b.elimEp - a.elimEp);
  if (gone.length) h += `<div class="team-name dim">IN THE BIN</div>` + gone.map(castRow).join('');
  return h;
}

// ---------------------------------------------------------------------
// A contestant's card, in a pop-up
// ---------------------------------------------------------------------

function openInspect(c) {
  let h = `<div class="card">${cardHtml(c)}`;
  if (S && S.cast[c.id] === c) {
    const team = c.team !== null && teamsActive() ? S.teams[c.team] : null;
    const al = allianceOf(c.id);
    const status = c.place ? `Finished ${ordinal(c.place)}` : c.alive ? 'Still in the game' : `In ${BIN} (out in episode ${c.elimEp})`;
    h += `<dl class="kv"><dt>Status</dt><dd>${status}</dd>${team ? `<dt>Team</dt><dd class="o-${team.color}">${esc(team.name)}</dd>` : ''}${al ? `<dt>Alliance</dt><dd>${esc(al.name)}</dd>` : ''}
      <dt>Fans</dt><dd class="good">${fmt(c.fans)}</dd><dt>Haters</dt><dd class="bad">${fmt(c.haters)}</dd><dt>Wins</dt><dd>${c.wins}</dd><dt>Times up</dt><dd>${c.timesUp}</dd>`;
    if (!c.isPlayer) { const r = S.rel[c.id][PLAYER]; h += `<dt>About you</dt><dd class="${relClass(r)}">${relLabel(r)} (${r > 0 ? '+' : ''}${r})</dd>`; }
    h += `<dt>Viewers</dt><dd>${viewerReasons(c)}</dd>`;
    if (c.hurt && c.hurt.ep === S.ep) h += `<dt>Hurt</dt><dd class="bad">${STATS.find(s => s.id === c.hurt.stat).name} -${HURT} this episode</dd>`;
    h += '</dl>';
    const others = alive().filter(o => o !== c && !o.isPlayer);
    if (others.length) {
      const sorted = others.slice().sort((a, b) => S.rel[c.id][b.id] - S.rel[c.id][a.id]);
      const label = c.isPlayer ? 'Likes you most' : 'Likes most';
      if (c.isPlayer) {
        const fans = others.slice().sort((a, b) => S.rel[b.id][PLAYER] - S.rel[a.id][PLAYER]);
        h += `<dl class="kv"><dt>${label}</dt><dd>${fans.slice(0, 3).map(nm).join(', ')}</dd><dt>Likes you least</dt><dd>${fans.slice(-3).reverse().map(nm).join(', ')}</dd></dl>`;
      } else {
        h += `<dl class="kv"><dt>${label}</dt><dd>${sorted.slice(0, 3).map(nm).join(', ')}</dd><dt>Likes least</dt><dd>${sorted.slice(-3).reverse().map(nm).join(', ')}</dd></dl>`;
      }
    }
  }
  $('inspectBody').innerHTML = h + '</div>';
  $('inspect').hidden = false;
}

// A catalogue object's card (from the setup screen), with its base stats.
function inspectObject(name) {
  const o = OBJECTS.find(x => x.name === name);
  const { good, bad } = kindsFor(o.tags);
  openInspect({ name: o.name, object: 'Stats wobble by up to 1 each season', sym: o.sym, color: o.color, tags: o.tags, stats: o.stats, pers: null, good, bad, quirk: o.quirk, catch: '', bio: '' });
}

// ---------------------------------------------------------------------
// Mini-games
// ---------------------------------------------------------------------

function padsHtml(type) {
  if (type === 'act') return '<button class="pad wide" data-key="act">GO</button>';
  if (type === 'lr') return '<button class="pad wide" data-key="left">◄</button><button class="pad wide" data-key="right">►</button>';
  if (type === 'arrows') return ['left', 'up', 'down', 'right'].map(k => `<button class="pad" data-key="${k}">${ARROW_SYM[k]}</button>`).join('');
  if (type === 'arrowsact') return padsHtml('arrows') + '<button class="pad" data-key="act">GO</button>';
  return ''; // typing uses the text box; quiz answers and Hot Potato names are tapped directly
}

function showMinigame() {
  stopTimers();
  show('mg');
  const k = KINDS[MG.kind], p = MG.me;
  if (k) {
    $('mgTitle').textContent = k.name + (MG.twist ? ': ' + TWISTS[MG.twist].name : '');
    const note = p.good.includes(MG.kind) ? ' (strength +2)' : p.bad.includes(MG.kind) ? ' (weakness -2)' : '';
    $('mgStat').innerHTML = `Uses ${kindStatText(MG.kind, true)} · yours: <b class="hl">${effStat(p, MG.kind)}</b>${note} · ${MG.ids.length} playing`;
  } else {
    // Not a challenge (forming teams): just show how fast you walk.
    $('mgTitle').textContent = 'Pick Your Team';
    $('mgStat').innerHTML = `Walking speed: Speed <b class="hl">${moveSpeed(p)}</b> · ${MG.ids.length} objects`;
  }
  $('mgHelp').textContent = (MG.twist ? `TWIST: ${TWISTS[MG.twist].desc} ` : '') + MG.def.help;
  $('mgView').style.setProperty('--cols', MG.def.cols || 44);
  $('mgView')._html = null;
  $('mgType').hidden = MG.def.pads !== 'type';
  $('mgType').value = '';
  $('mgPads').innerHTML = padsHtml(MG.def.pads);
  $('mgDone').hidden = true;
  renderMinigame();
}

function renderMinigame() {
  if (!MG) return;
  setHtml($('mgView'), MG.def.draw(MG));
  setHtml($('mgSide'), MG.def.side ? MG.def.side(MG) : '');
  const count = $('mgCount');
  count.hidden = MG.phase !== 'count';
  if (!count.hidden) count.textContent = Math.max(1, Math.ceil(MG.count));
  if (MG.phase === 'over' && $('mgDone').hidden) {
    const sc = MG.scores[PLAYER];
    $('mgDone').innerHTML = MG.def.doneHtml ? MG.def.doneHtml(MG)
      : `<div class="big-news">FINISHED!</div><div>Your score: <b class="hl">${sc}</b> / 100</div><div>Place: <b>${ordinal(MG.place)}</b> of ${MG.ids.length}</div><div class="btn-row" style="justify-content:center"><button class="btn big" data-act="mgContinue">See the results</button></div>`;
    $('mgDone').hidden = false;
  }
}
