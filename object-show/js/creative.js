/* =====================================================================
   creative.js: the CREATIVE challenges, where you make something and
   JUDGES score it:

     ASCII Art Contest (Charm + Smarts): draw to a theme on a small grid.
     Slogan Writing (Charm + Smarts): type a slogan for a silly product.
     Cooking Contest (Smarts + Luck): pick 4 ingredients and a way to cook.
     Fashion Show (Charm + Speed): pick an outfit, then strut the runway.

   The judges are the host plus two guests: eliminated contestants if
   there are any, otherwise famous objects from outside the show. Each
   judge has a TASTE (one loves symmetry, one loves rhymes...), shown
   before you start, so you can aim for it. A judge who knows you leans
   your way if they like you, and against you if they don't
   (JUDGE_BIAS in config.js).

   Every judge gives 0-10:  1.5 + 4 x (how good it is overall)
                          + 4 x (how well it fits their taste)
                          + your stat for the challenge + their lean
   The three scores out of 30 become your score out of 100. Computer
   objects get simulated scores, nudged by each judge's lean too.
   ===================================================================== */

// ---------------------------------------------------------------------
// Judges (shared by all four)
// ---------------------------------------------------------------------

// Picks the three judges and gives each a different taste from `tastes`.
function pickJudges(m, tastes) {
  const guests = shuffle(S.cast.filter(c => !c.alive && !c.isPlayer && !m.ids.includes(c.id))).slice(0, 2);
  const inShow = new Set(S.cast.map(c => c.object));
  for (const o of shuffle(OBJECTS)) {
    if (guests.length >= 2) break;
    if (!inShow.has(o.name)) guests.push({ name: o.name, sym: o.sym, color: o.color, celeb: true });
  }
  const picks = shuffle(Object.keys(tastes)).slice(0, 3);
  return [{ name: HOST.name, sym: HOST.sym, color: 'yellow', host: true }, ...guests].map((who, i) => ({ who, taste: picks[i % picks.length] }));
}

// How much a judge leans for or against a contestant (only judges who are
// in the cast know anyone).
const judgeLean = (j, c) => j.who.id !== undefined && S.cast[j.who.id] === j.who ? S.rel[j.who.id][c.id] * JUDGE_BIAS : 0;

function judgeNm(j) {
  return `<b class="o-${j.who.color}"><span class="nsym">${esc(j.who.sym)}</span>${esc(j.who.name)}</b>${j.who.celeb ? ' <span class="dim">(guest star)</span>' : ''}`;
}

// The "who's judging" box shown while you work.
function judgesIntro(m, tastes) {
  return '<span class="dim">JUDGES:</span>\n' + m.g.judges.map(j => {
    const lean = judgeLean(j, m.me);
    const note = lean >= 1 ? ' <span class="good">(likes you)</span>' : lean <= -1 ? ' <span class="bad">(not a fan of yours)</span>' : '';
    return `  ${judgeNm(j)} ${esc(tastes[j.taste].label)}${note}`;
  }).join('\n');
}

// Scores the player's piece. `feats` holds 0-1 for each taste, `general` is
// 0-1 for how good it is overall, `notes` are extra comments (like "burnt!").
// Also works out every computer object's score, then shows the judging.
function judgeWork(m, feats, general, tastes, notes) {
  const g = m.g, me = m.me;
  const stat = (effStat(me, m.kind) - 5) * 0.25;
  g.cards = g.judges.map(j => {
    const f = clamp(feats[j.taste] || 0, 0, 1);
    const lean = judgeLean(j, me);
    const score = clamp(Math.round((1.5 + 4 * general + 4 * f + stat + lean) * 10) / 10, 0, 10);
    const said = tastes[j.taste].says[f >= 0.66 ? 2 : f >= 0.33 ? 1 : 0];
    return { j, score, said, lean };
  });
  m.others.forEach(c => {
    const base = simScore(c, m.kind) / 10;
    const total = g.judges.reduce((sum, j) => sum + clamp(base + gauss() * 0.7 + judgeLean(j, c), 0, 10), 0);
    m.aiScores[c.id] = Math.round(total / 30 * 100);
  });
  g.raw = g.cards.reduce((sum, x) => sum + x.score, 0) / 30 * 100;
  g.notes = notes || [];
  g.stage = 'judged';
  $('mgType').blur();
}

// The judging screen, after you finish.
function judgedHtml(m) {
  const g = m.g;
  let h = '<span class="hl">THE JUDGES SAY...</span>\n\n';
  for (const n of g.notes) h += `${n}\n`;
  if (g.notes.length) h += '\n';
  for (const c of g.cards) {
    const lean = c.lean >= 1 ? ' <span class="good">(a friend of yours)</span>' : c.lean <= -1 ? ' <span class="bad">(doesn\'t like you)</span>' : '';
    h += `${judgeNm(c.j)}${lean}: <b class="hl">${c.score.toFixed(1)}</b>/10\n   ${c.said}\n`;
  }
  h += `\nTOTAL: <b class="hl">${g.cards.reduce((s, x) => s + x.score, 0).toFixed(1)}</b>/30\n\n`;
  h += '<span class="pick-name submit-btn" data-key="finish">[ FINISH ]</span>  <span class="dim">(or press SPACE)</span>';
  return h;
}

// Every creative game: once judged, SPACE or FINISH ends it.
function judgedKey(m, name) {
  if (m.g.stage === 'judged' && (name === 'act' || name === 'finish')) { mgEnd({ raw: m.g.raw }); return true; }
  return m.g.stage === 'judged';
}

const timeLeft = (m, len) => Math.max(0, len - m.t).toFixed(0);
const submitBtn = text => `<span class="pick-name submit-btn" data-key="submit">[ ${text} ]</span>`;

// ---------------------------------------------------------------------
// ASCII Art Contest
// ---------------------------------------------------------------------

const ART_W = 20, ART_H = 9;
const ART_PAL = ['#', '@', '*', 'o', '+', '=', '-', '|', '/', '\\', '~', '^', '.', ' '];
const ART_THEMES = ['a monster', 'your dream house', 'the host', 'a rocket ship', 'a flower', 'yourself', 'a pizza', 'the Recycle Bin', 'a storm', 'a robot', 'a castle', 'a happy face'];
// Mirror images for symmetry: / flips to \ and back.
const ART_MIRROR = { '/': '\\', '\\': '/' };

const ART_TASTES = {
  symmetry: { label: 'loves symmetry', says: ['"It\'s so lopsided..."', '"Nicely balanced. Mostly."', '"Perfectly balanced. Gorgeous!"'] },
  busy:     { label: 'loves busy, detailed art', says: ['"There\'s barely anything here."', '"Some nice detail."', '"So much going on! I love it!"'] },
  simple:   { label: 'loves simple, clean art', says: ['"Way too much going on."', '"Clean-ish. I like it."', '"Simple. Elegant. Perfect."'] },
  bold:     { label: 'loves bold, heavy lines (# and @)', says: ['"So faint, I can barely see it."', '"Some strong lines in there."', '"BOLD! Now that\'s art!"'] },
  flowing:  { label: 'loves curves and flow (/ \\ ~ o)', says: ['"Too stiff and blocky."', '"I see a little flow."', '"It flows like a river!"'] },
};

function artFeatures(canvas) {
  const cells = canvas.flat();
  const filled = cells.filter(ch => ch !== ' ');
  const n = filled.length, total = ART_W * ART_H;
  const cov = n / total;
  const distinct = new Set(filled).size;
  let mirrored = 0;
  for (let y = 0; y < ART_H; y++) for (let x = 0; x < ART_W; x++) {
    const ch = canvas[y][x];
    if (ch !== ' ' && canvas[y][ART_W - 1 - x] === (ART_MIRROR[ch] || ch)) mirrored++;
  }
  const share = chars => n ? filled.filter(ch => chars.includes(ch)).length / n : 0;
  const feats = {
    symmetry: n ? mirrored / n : 0,
    busy: clamp(cov / 0.5, 0, 1) * 0.6 + Math.min(1, distinct / 8) * 0.4,
    simple: !n ? 0 : (cov < 0.1 ? cov / 0.1 : cov <= 0.35 ? 1 : clamp(1 - (cov - 0.35) / 0.4, 0, 1)) * (distinct <= 3 ? 1 : 0.6),
    bold: Math.min(1, share('#@') * 1.5),
    flowing: Math.min(1, share('/\\~o') * 1.8),
  };
  // An empty canvas is worth nothing; a bit of everything is worth a lot.
  const general = clamp(cov / 0.15, 0, 1) * (0.5 + 0.5 * Math.min(1, distinct / 4));
  return { feats, general };
}

GAMES.art = {
  help: 'Draw to the theme! Pick a character from the palette, then click (or drag over) squares to paint. Keyboard: arrows move, SPACE paints, 1 and 2 change the character, 4 submits. Press SUBMIT when you\'re done.',
  pads: 'arrowsact',
  cols: 46,
  init(m) {
    m.g = { canvas: Array.from({ length: ART_H }, () => Array(ART_W).fill(' ')), pal: 0, cx: 10, cy: 4, theme: pick(ART_THEMES), judges: pickJudges(m, ART_TASTES), stage: 'make', len: CREATIVE_TIME };
  },
  tick(m) { if (m.g.stage === 'make' && m.t >= m.g.len) artSubmit(m); },
  key(m, name, down) {
    const g = m.g;
    if (!down || judgedKey(m, name)) return;
    if (name === 'submit' || name === 'n4') return artSubmit(m);
    const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[name];
    if (dir) { g.cx = clamp(g.cx + dir[0], 0, ART_W - 1); g.cy = clamp(g.cy + dir[1], 0, ART_H - 1); }
    else if (name === 'act') g.canvas[g.cy][g.cx] = ART_PAL[g.pal];
    else if (name === 'n1') g.pal = (g.pal - 1 + ART_PAL.length) % ART_PAL.length;
    else if (name === 'n2') g.pal = (g.pal + 1) % ART_PAL.length;
    else if (name.startsWith('pal:')) g.pal = Number(name.slice(4));
    else if (name.startsWith('cell:')) {
      const [x, y] = name.slice(5).split(',').map(Number);
      g.canvas[y][x] = ART_PAL[g.pal];
      g.cx = x; g.cy = y;
    }
  },
  draw(m) {
    const g = m.g;
    if (g.stage === 'judged') return artCanvas(g, false) + '\n\n' + judgedHtml(m);
    let h = `THEME: <b class="hl">draw ${esc(g.theme)}</b>   <span class="dim">TIME ${timeLeft(m, g.len)}</span>\n\n`;
    h += artCanvas(g, true) + '\n';
    h += ART_PAL.map((ch, i) => `<span class="pick-name${i === g.pal ? ' sel' : ''}" data-key="pal:${i}">${ch === ' ' ? 'erase' : esc(ch)}</span>`).join(' ') + '\n\n';
    h += submitBtn('SUBMIT') + '\n\n' + judgesIntro(m, ART_TASTES);
    return h;
  },
};

// The canvas, two characters wide per square so it looks square. While
// drawing, every square can be clicked and the cursor square is outlined.
function artCanvas(g, editable) {
  const rows = ['+' + '-'.repeat(ART_W * 2) + '+'];
  for (let y = 0; y < ART_H; y++) {
    let row = '|';
    for (let x = 0; x < ART_W; x++) {
      const ch = g.canvas[y][x];
      const shown = ch === ' ' ? (editable ? '<span class="dim">·</span>' : ' ') : esc(ch);
      row += editable ? `<span class="art-cell${x === g.cx && y === g.cy ? ' sel' : ''}" data-key="cell:${x},${y}">${shown} </span>` : `${shown} `;
    }
    rows.push(row + '|');
  }
  rows.push(rows[0]);
  return rows.join('\n');
}

function artSubmit(m) {
  const { feats, general } = artFeatures(m.g.canvas);
  const notes = general === 0 ? ['<span class="bad">The canvas is empty!</span>'] : [];
  judgeWork(m, feats, general, ART_TASTES, notes);
}

// ---------------------------------------------------------------------
// Slogan Writing
// ---------------------------------------------------------------------

const PRODUCTS = [
  { name: 'a self-folding sock', words: ['sock', 'fold'] },
  { name: 'invisible ketchup', words: ['ketchup', 'invisible', 'see'] },
  { name: 'a talking toaster', words: ['toast', 'talk'] },
  { name: 'glow-in-the-dark soap', words: ['glow', 'soap', 'dark', 'clean'] },
  { name: 'a rocket-powered skateboard', words: ['rocket', 'skate', 'board', 'fast'] },
  { name: 'square bubbles', words: ['square', 'bubble'] },
  { name: 'a pillow that sings', words: ['pillow', 'sing', 'sleep', 'song'] },
  { name: 'spicy ice cream', words: ['spicy', 'ice', 'cream', 'hot', 'cold'] },
  { name: 'a pencil that never breaks', words: ['pencil', 'break', 'write', 'point'] },
  { name: 'a lamp that tells jokes', words: ['lamp', 'light', 'joke', 'laugh'] },
  { name: 'a backpack with legs', words: ['backpack', 'pack', 'leg', 'walk', 'carry'] },
  { name: 'cereal that eats itself', words: ['cereal', 'eat', 'breakfast', 'crunch'] },
];
const HYPE_WORDS = ['best', 'ever', 'amazing', 'ultimate', 'new', 'now', 'wow', 'super', 'never', 'always', 'only', 'awesome', 'incredible'];

const SLOGAN_TASTES = {
  rhyme:        { label: 'loves a rhyme', says: ['"No rhyme? No time."', '"A little rhyme, how fine."', '"It rhymes! It chimes! Ten times!"'] },
  alliteration: { label: 'loves alliteration (words starting with the same letter)', says: ['"Where\'s the snap? The sizzle?"', '"Some solid sounds."', '"Perfectly playful phrasing!"'] },
  short:        { label: 'loves short, catchy slogans', says: ['"Too long! I stopped reading."', '"Catchy enough."', '"Short and sweet. Love it."'] },
  onbrand:      { label: 'wants the product mentioned', says: ['"Wait, what are we selling?"', '"I get what it\'s for."', '"Crystal clear. I\'d buy it!"'] },
  hype:         { label: 'loves big energy (! and words like best, ever, now)', says: ['"So... sleepy."', '"Some energy in there."', '"WOW! I\'m PUMPED!"'] },
};

function sloganFeatures(text, product) {
  const words = (text.toLowerCase().match(/[a-z']+/g) || []).map(w => w.replace(/'/g, ''));
  const n = words.length;
  const long = [...new Set(words.filter(w => w.length >= 3))];
  // Rhymes: two different words that end the same way.
  let rhymes = 0;
  for (let i = 0; i < long.length; i++) for (let j = i + 1; j < long.length; j++) {
    const k = Math.min(3, long[i].length - 1, long[j].length - 1);
    if (long[i].slice(-k) === long[j].slice(-k)) rhymes++;
  }
  // Alliteration: the most words starting with the same letter.
  const starts = {};
  words.filter(w => w.length >= 3).forEach(w => { starts[w[0]] = (starts[w[0]] || 0) + 1; });
  const most = Math.max(0, ...Object.values(starts));
  const brand = product.words.filter(p => words.some(w => w.startsWith(p) || (w.length >= 4 && p.startsWith(w)))).length;
  const hype = words.filter(w => HYPE_WORDS.includes(w)).length + (text.includes('!') ? 1 : 0);
  const feats = {
    rhyme: Math.min(1, rhymes * 0.6),
    alliteration: most >= 4 ? 1 : most === 3 ? 0.75 : most === 2 ? 0.35 : 0,
    short: !n ? 0 : n <= 6 ? 1 : clamp(1 - (n - 6) / 6, 0, 1),
    onbrand: Math.min(1, brand / 1.5),
    hype: Math.min(1, hype * 0.35),
  };
  const length = !n ? 0 : n <= 2 ? 0.4 : n <= 12 ? 1 : clamp(1 - (n - 12) / 10, 0.2, 1);
  const general = length * (n ? new Set(words).size / n : 0);
  return { feats, general, words: n, rhymes, most, brand, hype };
}

GAMES.slogan = {
  help: 'Type a slogan for the product in the box, then press ENTER (or SUBMIT). Check what each judge loves first!',
  pads: 'type',
  cols: 46,
  init(m) {
    m.g = { product: pick(PRODUCTS), text: '', judges: pickJudges(m, SLOGAN_TASTES), stage: 'make', len: CREATIVE_TIME };
  },
  start() { const box = $('mgType'); box.value = ''; box.placeholder = 'your slogan...'; box.focus(); },
  tick(m) { if (m.g.stage === 'make' && m.t >= m.g.len) sloganSubmit(m); },
  input(m, text) { if (m.g.stage === 'make') m.g.text = text.slice(0, 120); },
  key(m, name, down) {
    if (!down || judgedKey(m, name)) return;
    if (name === 'submit') sloganSubmit(m);
  },
  draw(m) {
    const g = m.g;
    const said = g.text.trim() ? `"${esc(g.text.trim())}"` : '<span class="dim">(start typing in the box below)</span>';
    if (g.stage === 'judged') return `${said}\n\n` + judgedHtml(m);
    const f = sloganFeatures(g.text, g.product);
    const tick = ok => ok ? '<span class="good">yes</span>' : '<span class="dim">no</span>';
    let h = `SELL THIS: <b class="hl">${esc(g.product.name)}</b>   <span class="dim">TIME ${timeLeft(m, g.len)}</span>\n\n${said}\n\n`;
    h += `<span class="dim">words ${f.words} · rhyme ${tick(f.rhymes)} · alliteration ${tick(f.most >= 3)} · mentions it ${tick(f.brand)} · energy ${tick(f.hype)}</span>\n\n`;
    h += submitBtn('SUBMIT') + '\n\n' + judgesIntro(m, SLOGAN_TASTES);
    return h;
  },
};

function sloganSubmit(m) {
  const g = m.g;
  if (g.stage !== 'make') return;
  const { feats, general } = sloganFeatures(g.text, g.product);
  judgeWork(m, feats, general, SLOGAN_TASTES, g.text.trim() ? [] : ['<span class="bad">You didn\'t write anything!</span>']);
}

// ---------------------------------------------------------------------
// Cooking Contest
// ---------------------------------------------------------------------

const FLAVORS = ['sweet', 'salty', 'sour', 'spicy', 'savory', 'crunchy', 'cheesy', 'fresh'];
const INGREDIENTS = [
  ['Chocolate', ['sweet']], ['Honey', ['sweet']], ['Strawberry', ['sweet', 'fresh']], ['Ice Cream', ['sweet']],
  ['Pickle', ['sour', 'crunchy']], ['Lemon', ['sour', 'fresh']], ['Chili', ['spicy']], ['Hot Sauce', ['spicy', 'sour']],
  ['Cheese', ['cheesy', 'savory']], ['Bacon', ['salty', 'savory']], ['Pretzel', ['salty', 'crunchy']], ['Mushroom', ['savory']],
  ['Popcorn', ['salty', 'crunchy']], ['Garlic', ['savory', 'spicy']], ['Mint', ['fresh']], ['Peanuts', ['salty', 'crunchy']],
  ['Marshmallow', ['sweet']], ['Tomato', ['fresh', 'sour']], ['Noodles', ['savory']], ['Cinnamon', ['sweet', 'spicy']],
].map(([name, flavors]) => ({ name, flavors }));
// Each way of cooking brings out some flavors (and Blend loses the crunch).
const METHODS = [
  { name: 'Bake', done: 'Baked', likes: ['sweet', 'cheesy'] }, { name: 'Fry', done: 'Fried', likes: ['crunchy', 'salty'] },
  { name: 'Grill', done: 'Grilled', likes: ['savory', 'spicy'] }, { name: 'Blend', done: 'Blended', likes: ['sweet', 'fresh'] },
  { name: 'Serve raw', done: 'Raw', likes: ['fresh', 'sour'] },
];
// Flavors that go together (+) or clash (-).
const FLAVOR_PAIRS = [
  ['sweet', 'salty', 2], ['sweet', 'sour', 1], ['sweet', 'spicy', 1], ['savory', 'cheesy', 2], ['salty', 'crunchy', 1],
  ['fresh', 'sour', 1], ['spicy', 'savory', 1], ['sweet', 'savory', -1], ['cheesy', 'sour', -2], ['fresh', 'cheesy', -1], ['sweet', 'cheesy', -1],
];
const COOK_TASTES = {};
for (const f of FLAVORS) COOK_TASTES[f] = { label: `loves ${f} food`, says: [`"Where's the ${f}?"`, `"A little ${f}. Nice."`, `"So ${f}! Exactly what I wanted!"`] };

function cookFeatures(picked, method) {
  const flavors = new Set(picked.flatMap(i => i.flavors));
  if (method.name === 'Fry') flavors.add('crunchy');
  if (method.name === 'Blend') flavors.delete('crunchy');
  let harmony = 0;
  for (const [a, b, v] of FLAVOR_PAIRS) {
    if (flavors.has(a) && flavors.has(b)) harmony += (a === 'sweet' && b === 'savory' && flavors.has('salty')) ? 0 : v;
  }
  harmony += method.likes.filter(f => flavors.has(f)).length;
  const feats = {};
  for (const f of FLAVORS) feats[f] = Math.min(1, picked.filter(i => i.flavors.includes(f)).length / 2 + (flavors.has(f) ? 0.2 : 0));
  return { feats, general: clamp((harmony + 2) / 8, 0, 1), harmony };
}

GAMES.cook = {
  help: 'Click 4 ingredients and a way to cook, then COOK. Some flavors go together (sweet + salty), some clash (cheese + sour). Check what the judges love! Keyboard: arrows + SPACE pick, 1 and 2 change how to cook, 4 cooks.',
  pads: 'arrowsact',
  cols: 46,
  init(m) {
    m.g = { pantry: shuffle(INGREDIENTS).slice(0, 12), picked: [], method: 0, cursor: 0, judges: pickJudges(m, COOK_TASTES), stage: 'make', len: 45 };
  },
  tick(m) { if (m.g.stage === 'make' && m.t >= m.g.len) cookSubmit(m); },
  key(m, name, down) {
    const g = m.g;
    if (!down || judgedKey(m, name)) return;
    if (name === 'submit' || name === 'n4') return cookSubmit(m);
    const step = { left: -1, up: -3, right: 1, down: 3 }[name];
    if (step) g.cursor = (g.cursor + step + g.pantry.length) % g.pantry.length;
    else if (name === 'act') cookToggle(g, g.pantry[g.cursor]);
    else if (name.startsWith('ing:')) { g.cursor = Number(name.slice(4)); cookToggle(g, g.pantry[g.cursor]); }
    else if (name.startsWith('how:')) g.method = Number(name.slice(4));
    else if (name === 'n1' || name === 'n2') g.method = (g.method + (name === 'n2' ? 1 : -1) + METHODS.length) % METHODS.length;
  },
  draw(m) {
    const g = m.g;
    const dish = g.picked.length ? g.picked.map(i => esc(i.name)).join(' + ') : '<span class="dim">(nothing yet)</span>';
    if (g.stage === 'judged') return `YOUR DISH: <b class="hl">${METHODS[g.method].done}</b> ${dish}\n\n` + judgedHtml(m);
    let h = `PICK 4 INGREDIENTS (${g.picked.length}/4)   <span class="dim">TIME ${timeLeft(m, g.len)}</span>\n\n`;
    g.pantry.forEach((ing, i) => {
      const on = g.picked.includes(ing);
      const label = `${on ? '[x]' : '[ ]'} ${ing.name.padEnd(11)}`;
      h += `<span class="pick-name${on ? ' good' : ''}${i === g.cursor ? ' sel' : ''}" data-key="ing:${i}" title="${ing.flavors.join(', ')}">${esc(label)}</span>` + (i % 3 === 2 ? '\n' : ' ');
      if (i % 3 === 2) h += '<span class="dim">' + g.pantry.slice(i - 2, i + 1).map(x => x.flavors.join('/').slice(0, 15).padEnd(16)).join('') + '</span>\n';
    });
    h += '\nCOOK IT: ' + METHODS.map((md, i) => `<span class="pick-name${i === g.method ? ' sel' : ''}" data-key="how:${i}">${md.name}</span>`).join('  ');
    h += `\n\nDISH: ${dish}\n\n` + submitBtn('COOK!') + '\n\n' + judgesIntro(m, COOK_TASTES);
    return h;
  },
};

function cookToggle(g, ing) {
  if (g.picked.includes(ing)) g.picked = g.picked.filter(x => x !== ing);
  else if (g.picked.length < 4) g.picked.push(ing);
}

function cookSubmit(m) {
  const g = m.g;
  if (g.stage !== 'make') return;
  const method = METHODS[g.method];
  const { feats, general } = cookFeatures(g.picked, method);
  let score = general * (g.picked.length / 4);
  const notes = [];
  if (g.picked.length < 4) notes.push(`<span class="bad">Only ${g.picked.length} ingredient${g.picked.length === 1 ? '' : 's'}? The judges wanted 4.</span>`);
  // Kitchen accidents happen; lucky cooks have fewer.
  if (chance(0.15 - m.me.stats.lck * 0.012)) { score *= 0.5; notes.push('<span class="bad">Oh no, you burnt it a little!</span>'); }
  judgeWork(m, feats, score, COOK_TASTES, notes);
}

// ---------------------------------------------------------------------
// Fashion Show
// ---------------------------------------------------------------------

const STYLES = ['classy', 'sporty', 'cute', 'edgy', 'silly', 'sparkly'];
// [name, how it's drawn, styles]
const WARDROBE = {
  Hat: [['No hat', ' ', []], ['Top hat', 'Π', ['classy']], ['Crown', '♛', ['sparkly', 'classy']], ['Cap', '⌐', ['sporty']], ['Bow', '∞', ['cute']], ['Antenna', 'Y', ['silly']], ['Spikes', '^', ['edgy']]],
  Outfit: [['Suit', '[▓]', ['classy']], ['Ball gown', '/▒\\', ['classy', 'sparkly']], ['Jersey', '|#|', ['sporty']], ['Pajamas', '(~)', ['cute', 'silly']], ['Leather jacket', '<█>', ['edgy']], ['Clown suit', '{o}', ['silly']], ['Sequins', '<*>', ['sparkly']]],
  Extra: [['Nothing', ' ', []], ['Sunglasses', '8', ['edgy', 'classy']], ['Scarf', '~', ['cute', 'classy']], ['Bling', '$', ['sparkly']], ['Flower', '✿', ['cute']], ['Foam finger', '☝', ['sporty']], ['Rubber chicken', '¿', ['silly']]],
};
const WARD_ROWS = Object.keys(WARDROBE);
const FASHION_TASTES = {};
for (const s of STYLES) FASHION_TASTES[s] = { label: `loves ${s} looks`, says: [`"Not ${s} at all."`, `"A little ${s}. Cute."`, `"So ${s}! Iconic!"`] };
const RUNWAY = 36, POSE_SPOTS = [9, 18, 27];

GAMES.fashion = {
  help: 'Pick a hat, an outfit and an extra (click them, or arrows + SPACE), then WALK THE RUNWAY (or press 4). On the runway, press SPACE as you reach each X to strike a pose.',
  pads: 'arrowsact',
  cols: 46,
  init(m) {
    m.g = { choice: { Hat: 0, Outfit: 0, Extra: 0 }, row: 0, judges: pickJudges(m, FASHION_TASTES), stage: 'make', len: 60, pos: 0, poses: [], walkT: 0 };
  },
  tick(m, dt) {
    const g = m.g;
    if (g.stage === 'make' && m.t >= g.len) fashionWalk(m);
    if (g.stage !== 'walk') return;
    g.pos += 11 * dt;
    // A pose spot you walked past without posing counts as a miss.
    while (g.poses.length < POSE_SPOTS.length && g.pos > POSE_SPOTS[g.poses.length] + 2.5) g.poses.push(0);
    if (g.pos >= RUNWAY) fashionSubmit(m);
  },
  key(m, name, down) {
    const g = m.g;
    if (!down || judgedKey(m, name)) return;
    if (g.stage === 'walk') {
      if (name !== 'act' || g.poses.length >= POSE_SPOTS.length) return;
      // Speed + Charm makes the pose window wider.
      const d = Math.abs(g.pos - POSE_SPOTS[g.poses.length]);
      const win = 1 + effStat(m.me, 'fashion') * 0.12;
      g.poses.push(d <= win ? clamp(1 - d / (win * 1.6), 0.4, 1) : 0);
      return;
    }
    if (name === 'submit' || name === 'n4') return fashionWalk(m);
    if (name === 'up') g.row = (g.row + WARD_ROWS.length - 1) % WARD_ROWS.length;
    else if (name === 'down') g.row = (g.row + 1) % WARD_ROWS.length;
    else if (name === 'left' || name === 'right' || name === 'act') {
      const r = WARD_ROWS[g.row], len = WARDROBE[r].length;
      g.choice[r] = (g.choice[r] + (name === 'left' ? -1 : 1) + len) % len;
    } else if (name.startsWith('wear:')) {
      const [r, i] = name.slice(5).split(',');
      g.choice[r] = Number(i);
      g.row = WARD_ROWS.indexOf(r);
    }
  },
  draw(m) {
    const g = m.g;
    const look = fashionFigure(m);
    if (g.stage === 'judged') return look + '\n\n' + judgedHtml(m);
    if (g.stage === 'walk') {
      let track = '';
      for (let x = 0; x <= RUNWAY; x++) {
        const posed = POSE_SPOTS.indexOf(x);
        track += Math.round(g.pos) === x ? `<span class="${entCls(m.me)}">${esc(m.me.sym)}</span>`
          : posed >= 0 ? `<span class="${posed < g.poses.length ? (g.poses[posed] ? 'good' : 'bad') : 'hl'}">X</span>` : '=';
      }
      return `<span class="hl">STRUT!</span> Press SPACE on each X.\n\n${look}\n\n${track}\n\nPOSES: ${g.poses.map(p => p ? '<span class="good">WORK IT</span>' : '<span class="bad">miss</span>').join(' ')}`;
    }
    let h = `GET DRESSED   <span class="dim">TIME ${timeLeft(m, g.len)}</span>\n\n${look}\n\n`;
    WARD_ROWS.forEach((r, ri) => {
      h += `${ri === g.row ? '>' : ' '} ${r.padEnd(7)}` + WARDROBE[r].map((item, i) =>
        `<span class="pick-name${g.choice[r] === i ? ' sel' : ''}" data-key="wear:${r},${i}" title="${item[2].join(', ') || 'no style'}">${esc(item[0])}</span>`).join(' ') + '\n';
    });
    const styles = fashionStyles(g);
    h += `\n<span class="dim">Your look: ${Object.keys(styles).length ? Object.entries(styles).map(([s, n]) => `${s} x${n}`).join(', ') : 'no style yet'}</span>\n\n`;
    h += submitBtn('WALK THE RUNWAY') + '\n\n' + judgesIntro(m, FASHION_TASTES);
    return h;
  },
};

// Your object, dressed up, in ASCII.
function fashionFigure(m) {
  const g = m.g, it = r => WARDROBE[r][g.choice[r]][1];
  const sym = `<span class="${entCls(m.me)}">${esc(m.me.sym)}</span>`;
  return `   ${esc(it('Hat'))}\n ${esc(it('Extra'))}(${sym})\n  ${esc(it('Outfit').padEnd(3))}\n   / \\`;
}

// How many of each style your three pieces have.
function fashionStyles(g) {
  const count = {};
  for (const r of WARD_ROWS) for (const s of WARDROBE[r][g.choice[r]][2]) count[s] = (count[s] || 0) + 1;
  return count;
}

function fashionWalk(m) {
  if (m.g.stage === 'make') { m.g.stage = 'walk'; m.g.pos = 0; }
}

function fashionSubmit(m) {
  const g = m.g;
  if (g.stage !== 'walk') return;
  const styles = fashionStyles(g);
  // A look where the pieces share a style is "put together".
  const together = Math.min(1, Math.max(0, ...Object.values(styles)) / 3);
  const runway = g.poses.reduce((a, b) => a + b, 0) / POSE_SPOTS.length;
  const feats = {};
  for (const s of STYLES) feats[s] = Math.min(1, (styles[s] || 0) / 2);
  judgeWork(m, feats, together * 0.5 + runway * 0.5, FASHION_TASTES, [`Runway: ${Math.round(runway * 100)}% · Put-together look: ${Math.round(together * 100)}%`]);
}
