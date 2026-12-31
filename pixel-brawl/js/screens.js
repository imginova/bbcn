/* =====================================================================
   screens.js: the menus (title, fighter select, stage select, results).

   Only one screen shows at a time; show('select') hides the others.
   The picks are kept in `setup` and saved in the browser, so the game
   remembers your last fighter, CPUs and rules.
   ===================================================================== */

let currentScreen = 'title';

function show(name) {
  currentScreen = name;
  for (const s of ['title', 'select', 'stage', 'fight', 'results']) $('scr-' + s).hidden = s !== name;
  window.scrollTo(0, 0);
}

function updateSoundButton() {
  $('btnSound').textContent = 'Sound: ' + (sfx.muted ? 'off' : 'on');
  $('btnMusic').textContent = 'Music: ' + (sfx.musicOff ? 'off' : 'on');
}

/* ----- What the player picked -----
   slots[0] is you; slots 1-3 are CPUs or empty ('off'). */
const DEFAULT_SETUP = {
  slots: [
    { kind: 'player', fighter: 'mario', alt: 0 },
    { kind: 'cpu', fighter: 'random', alt: 1, level: 3 },
    { kind: 'off', fighter: 'random', alt: 2, level: 3 },
    { kind: 'off', fighter: 'random', alt: 3, level: 3 },
  ],
  rules: { mode: 'stock', stocks: 3, time: 3, ball: true },
};
let setup = loadSetup();
let activeSlot = 0;   // which slot the next fighter you click goes to
let lastSetup = null; // the setup of the last fight (for Rematch)

function loadSetup() {
  const saved = store.get('setup', null);
  const s = JSON.parse(JSON.stringify(DEFAULT_SETUP));
  if (saved && saved.slots && saved.slots.length === 4) {
    saved.slots.forEach((sl, k) => Object.assign(s.slots[k], sl));
    Object.assign(s.rules, saved.rules || {});
  }
  // A fighter that no longer exists falls back to random (the save itself is kept).
  s.slots.forEach(sl => { if (sl.fighter !== 'random' && !FIGHTERS[sl.fighter]) sl.fighter = sl.kind === 'player' ? fighterList()[0].id : 'random'; });
  s.slots[0].kind = 'player';
  return s;
}
function saveSetup() { store.set('setup', setup); }

/* ----- Title ----- */

function drawTitleArt() {
  const cv = $('titleArt');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#0d1026';
  c.fillRect(0, 0, cv.width, cv.height);
  // A row of every fighter standing on a strip of ground.
  rect(c, 0, cv.height - 14, cv.width, 14, '#3a2b5a');
  rect(c, 0, cv.height - 14, cv.width, 2, '#7c6bd1');
  const list = fighterList();
  list.forEach((d, k) => {
    const x = (cv.width / (list.length + 1)) * (k + 1);
    drawSprite(c, d.sprites.idle, altPalette(d, 0), x, cv.height - 14, k >= list.length / 2);
  });
}

/* ----- Fighter select ----- */

function goSelect() {
  show('select');
  buildRoster();
  renderSlots();
  renderRules();
}

function buildRoster() {
  const box = $('roster');
  box.innerHTML = '';
  for (const d of fighterList()) {
    const card = document.createElement('div');
    card.className = 'fighter-card';
    card.title = `${d.name} (${d.series})`;
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    drawPortrait(cv, d, 0);
    card.appendChild(cv);
    const name = document.createElement('div');
    name.textContent = d.short || d.name;
    card.appendChild(name);
    // Small colored tags show which slots picked this fighter.
    const tags = document.createElement('div');
    tags.className = 'tags';
    setup.slots.forEach((sl, k) => {
      if (sl.kind !== 'off' && sl.fighter === d.id) {
        const t = document.createElement('span');
        t.className = 'tag';
        t.style.background = SLOT_COLORS[k];
        t.textContent = k === 0 ? 'P1' : 'CPU';
        tags.appendChild(t);
      }
    });
    card.appendChild(tags);
    card.onclick = () => pickFighter(d.id);
    box.appendChild(card);
  }
  // A "random" card.
  const card = document.createElement('div');
  card.className = 'fighter-card';
  card.innerHTML = '<canvas width="64" height="64"></canvas><div>Random</div>';
  const c = card.querySelector('canvas').getContext('2d');
  c.fillStyle = '#0a0c1e'; c.fillRect(0, 0, 64, 64);
  pxText(c, '?', 32, 18, 32, { align: 'center', color: '#ffd23f', shadow: '#b2391f' });
  card.onclick = () => pickFighter('random');
  box.appendChild(card);
}

function pickFighter(id) {
  sfx.play('menu');
  const sl = setup.slots[activeSlot];
  if (id === 'random' && activeSlot === 0) id = pick(fighterList()).id;
  sl.fighter = id;
  if (sl.kind === 'off') sl.kind = 'cpu';
  // Two of the same fighter get different colors.
  if (id !== 'random') {
    const used = setup.slots.filter((o, k) => k !== activeSlot && o.kind !== 'off' && o.fighter === id).map(o => o.alt);
    const n = FIGHTERS[id].alts.length;
    for (let a = 0; a < n; a++) if (!used.includes((sl.alt + a) % n)) { sl.alt = (sl.alt + a) % n; break; }
  }
  // After picking yourself, the next click goes to the first CPU.
  if (activeSlot === 0) activeSlot = 1;
  else activeSlot = 0;
  saveSetup();
  buildRoster();
  renderSlots();
}

function renderSlots() {
  const box = $('slots');
  box.innerHTML = '';
  setup.slots.forEach((sl, k) => {
    const el = document.createElement('div');
    el.className = 'slot' + (sl.kind === 'off' ? ' off' : '') + (k === activeSlot ? ' active' : '');
    const who = document.createElement('div');
    who.className = 'who p' + (k + 1);
    who.textContent = k === 0 ? 'P1 (you)' : sl.kind === 'off' ? 'Empty' : 'CPU ' + k;
    el.appendChild(who);
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const d = FIGHTERS[sl.fighter];
    if (sl.kind !== 'off' && d) drawPortrait(cv, d, sl.alt, { full: true });
    else if (sl.kind !== 'off') { const c = cv.getContext('2d'); pxText(c, '?', 32, 16, 32, { align: 'center', color: '#ffd23f', shadow: '#b2391f' }); }
    el.appendChild(cv);
    const name = document.createElement('div');
    name.textContent = sl.kind === 'off' ? '' : d ? d.name : 'Random';
    el.appendChild(name);
    const ctl = document.createElement('div');
    ctl.className = 'controls';
    const btn = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = e => { e.stopPropagation(); fn(); saveSetup(); renderSlots(); buildRoster(); }; ctl.appendChild(b); };
    if (sl.kind === 'off') {
      btn('Add CPU', () => { sl.kind = 'cpu'; activeSlot = k; });
    } else {
      btn('Pick', () => { activeSlot = k; });
      if (d) btn('Color', () => { sl.alt = (sl.alt + 1) % d.alts.length; });
      if (sl.kind === 'cpu') {
        btn('-', () => { sl.level = Math.max(1, sl.level - 1); });
        const lv = document.createElement('span');
        lv.textContent = 'Lv ' + sl.level;
        ctl.appendChild(lv);
        btn('+', () => { sl.level = Math.min(9, sl.level + 1); });
        if (setup.slots.filter(o => o.kind === 'cpu').length > 1) btn('Remove', () => { sl.kind = 'off'; if (activeSlot === k) activeSlot = 0; });
      }
    }
    el.appendChild(ctl);
    el.onclick = () => { if (sl.kind !== 'off') { activeSlot = k; renderSlots(); } };
    box.appendChild(el);
  });
}

function renderRules() {
  const r = setup.rules;
  $('ruleMode').value = r.mode;
  $('ruleStocks').value = String(r.stocks);
  $('ruleTime').value = String(r.time);
  $('ruleBall').checked = r.ball;
  $('lblStocks').hidden = r.mode !== 'stock';
  $('lblTime').hidden = r.mode !== 'time';
}

/* ----- Stage select ----- */

function goStage() {
  show('stage');
  const box = $('stageList');
  box.innerHTML = '';
  const stages = stageList();
  const add = (st, label, series) => {
    const card = document.createElement('div');
    card.className = 'stage-card';
    const cv = document.createElement('canvas');
    cv.width = 192; cv.height = 108;
    if (st) stageThumb(cv, st);
    else { const c = cv.getContext('2d'); c.fillStyle = '#0a0c1e'; c.fillRect(0, 0, 192, 108); pxText(c, '?', 96, 34, 40, { align: 'center', color: '#ffd23f', shadow: '#b2391f' }); }
    card.appendChild(cv);
    const n = document.createElement('div'); n.textContent = label; card.appendChild(n);
    const s = document.createElement('div'); s.className = 'series'; s.textContent = series; card.appendChild(s);
    card.onclick = () => { sfx.play('menu'); startFight(makeFightSetup(st ? st.id : pick(stages).id)); };
    box.appendChild(card);
  };
  for (const st of stages) {
    const f = FIGHTERS[st.fighter];
    add(st, st.name, (st.series || '') + (f ? ' - ' + (f.short || f.name) : ''));
  }
  add(null, 'Random', 'Any stage');
}

// Draws a little picture of a stage (its background and platforms).
function stageThumb(cv, st) {
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const s = cv.width / VIEW_W;
  const cam = { x: 0, y: -50, zoom: 1 };
  c.setTransform(s, 0, 0, s, 0, 0);
  try {
    if (st.drawBack) st.drawBack(c, cam, 0);
    c.setTransform(s, 0, 0, s, s * (VIEW_W / 2 - cam.x), s * (VIEW_H / 2 - cam.y));
    if (st.drawStage) st.drawStage(c, 0);
  } catch (e) { /* a stage that can't draw a thumbnail just shows what it drew */ }
  c.setTransform(1, 0, 0, 1, 0, 0);
}

// Turns the menu picks into a fight: random fighters chosen, everything filled in.
function makeFightSetup(stageId) {
  const ids = fighterList().map(d => d.id);
  const players = setup.slots
    .map((sl, k) => ({ ...sl, slot: k }))
    .filter(sl => sl.kind !== 'off')
    .map(sl => ({ slot: sl.slot, cpu: sl.kind === 'cpu', level: sl.level, alt: sl.alt,
      fighter: sl.fighter === 'random' || !FIGHTERS[sl.fighter] ? pick(ids) : sl.fighter }));
  // Make sure two of the same fighter have different colors.
  players.forEach((p, k) => {
    const n = FIGHTERS[p.fighter].alts.length;
    while (players.some((o, j) => j < k && o.fighter === p.fighter && o.alt % n === p.alt % n) && n > 1) p.alt = (p.alt + 1) % n;
  });
  return { stage: stageId, players, rules: Object.assign({}, setup.rules) };
}

/* ----- Results ----- */

function showResults() {
  show('results');
  const mains = G.fighters.filter(f => !f.isPartner);
  const score = f => G.rules.mode === 'stock' ? (f.stocks > 0 ? 1000 + f.stocks * 100 - f.dmg / 10 : f.outAt || 0) : f.stats.kos - f.stats.falls - f.stats.sds;
  const ranked = mains.slice().sort((a, b) => score(b) - score(a) || a.dmg - b.dmg);
  const win = ranked[0];
  $('resTitle').textContent = win.cpu ? `${win.def.name} (CPU) wins!` : `You win! (${win.def.name})`;
  const t = $('resTable');
  t.innerHTML = '<tr><th>#</th><th>Fighter</th><th>KOs</th><th>Falls</th><th>SDs</th><th>Damage</th></tr>';
  ranked.forEach((f, k) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${k + 1}</td><td class="p${f.slot + 1}">${f.cpu ? 'CPU' : 'P1'} ${f.def.name}</td>` +
      `<td>${f.stats.kos}</td><td>${f.stats.falls}</td><td>${f.stats.sds}</td><td>${Math.round(f.stats.dealt)}%</td>`;
    t.appendChild(tr);
  });
  // The winner, big, doing their taunt.
  const cv = $('resArt');
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#0d1026';
  c.fillRect(0, 0, cv.width, cv.height);
  rect(c, 0, cv.height - 10, cv.width, 10, '#3a2b5a');
  ranked.forEach((f, k) => {
    const spr = f.def.sprites[k === 0 ? 'taunt' : 'idle'] || f.def.sprites.idle;
    const x = cv.width / 2 + (k === 0 ? 0 : (k % 2 ? -1 : 1) * (60 + Math.floor((k - 1) / 2) * 50));
    drawSprite(c, spr, f.pal, x, cv.height - 10, k > 0 && x > cv.width / 2, { scale: k === 0 ? 2 : 1, alpha: k === 0 ? 1 : 0.6 });
  });
}
