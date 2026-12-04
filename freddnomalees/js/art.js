/* =====================================================================
   art.js: every PICTURE in the game, drawn in ASCII.

   How the pictures work: a picture is a GRID, a list of rows, each row
   a list of cells, and each cell is { ch, cls }: one character and the
   CSS class that colors it (style.css has the colors). Drawings are
   stamped into a grid, and toHtml turns the grid into HTML for a <pre>.

   In this file:
     - the grid tools (blank, write, stamp, toHtml...)
     - accent colors (a second color on eyes, bow ties, teeth...)
     - the cast: each animatronic NORMAL, with a "tell" (wrong eyes)
       and TWISTED (the Nightmare and Phantom style the owner asked for:
       torn, burnt, sharp-toothed)
     - customers and furniture
     - the camera pictures of each room
   The first-person walking view is drawn in walk.js.
   ===================================================================== */

// ---------- grid tools ----------
// A few characters mean something special in HTML, so they must be "escaped".
const esc = ch => ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch;

// An empty grid, `w` wide and `h` tall.
const blank = (w, h) => Array.from({ length: h }, () => Array.from({ length: w }, () => ({ ch: ' ', cls: '' })));

// Turn a grid into HTML: colored cells become <span>s, rows are joined with line breaks.
// Cells next to each other with the same color share ONE <span>, which keeps redraws fast.
function toHtml(g) {
  return g.map(row => {
    let html = '', cls = null, run = '';
    for (const c of row) {
      // A space shows no color, so it can join whatever piece it's next to.
      if (c.cls !== cls && c.ch !== ' ') { html += piece(cls, run); cls = c.cls; run = ''; }
      run += esc(c.ch);
    }
    return html + piece(cls, run);
  }).join('\n');
}
const piece = (cls, text) => !text ? '' : cls ? `<span class="${cls}">${text}</span>` : text;

// Write text into a grid, one cell per character, all in one class.
function write(g, r, c, text, cls = '') {
  Array.from(text).forEach((ch, k) => { if (g[r] && g[r][c + k]) g[r][c + k] = { ch, cls }; });
}

// Stamp a drawing (a list of text lines) into grid g with its top-left corner at row r, column c.
// Spaces INSIDE a line are drawn too, so the drawing hides what's behind it; the spaces around it are
// see-through. If the drawing has an accent mask (see below), the cells it marks get a second color.
function stamp(g, r, c, lines, cls) {
  lines.forEach((text, i) => {
    const row = g[r + i];
    if (!row) return;
    const first = text.search(/\S/), last = text.length - 1 - text.split('').reverse().join('').search(/\S/);
    if (first < 0) return;   // an empty line: nothing to draw
    const mask = (lines.accent && lines.accent[i]) || '';
    for (let k = first; k <= last; k++) {
      const extra = ACCENT[mask[k]];
      if (row[c + k]) row[c + k] = { ch: text[k], cls: extra ? `${cls} ${extra}` : cls };
    }
  });
}
// Stamp a drawing so its BOTTOM row sits on row `bottom` and it's centred on column `center`.
// The rooms' spots (data.js) say where feet go, so tall and short drawings line up on the floor.
function standAt(g, bottom, center, lines, cls) {
  const w = Math.max(...lines.map(l => l.length));
  stamp(g, bottom - lines.length + 1, center - Math.floor(w / 2), lines, cls);
}

// A drawing written on its own lines: drop the first (empty) line.
const art = s => s.split('\n').slice(1);

// Put a +----+ border around a w x h grid.
function border(g) {
  const h = g.length, w = g[0].length;
  write(g, 0, 0, '+' + '-'.repeat(w - 2) + '+', 'frame');
  write(g, h - 1, 0, '+' + '-'.repeat(w - 2) + '+', 'frame');
  for (let r = 1; r < h - 1; r++) { write(g, r, 0, '|', 'frame'); write(g, r, w - 1, '|', 'frame'); }
}

// ---------- accent colors ----------
// Most drawings get a second color on a few parts. A MASK is a copy of a drawing's shape, attached as
// drawing.accent: each letter in it colors the character in the same place (the acc-... classes in
// style.css), and a space leaves it in the main color.
const ACCENT = {
  r: 'acc-red', o: 'acc-orange', y: 'acc-yellow', b: 'acc-blue', v: 'acc-violet', p: 'acc-pink',
  k: 'acc-gold', x: 'acc-black', w: 'acc-white', d: 'acc-burnt',
};
// Counting columns for a mask by hand is slow, so these build one instead.
// tint(drawing, 'O', 'b'): every O in the drawing turns blue (good for eyes).
function tint(lines, chars, color) {
  const old = lines.accent || [];
  lines.accent = lines.map((text, i) => Array.from(text).map((ch, k) => chars.includes(ch) ? color : ((old[i] || '')[k] || ' ')).join(''));
  return lines;
}
// region(drawing, firstRow, lastRow, color, firstCol, lastCol): colors every character (not the spaces)
// in one part of a drawing, like a hat or a bow tie.
function region(lines, r1, r2, color, c1 = 0, c2 = 999) {
  const old = lines.accent || [];
  lines.accent = lines.map((text, i) => Array.from(text).map((ch, k) =>
    i >= r1 && i <= r2 && k >= c1 && k <= c2 && ch !== ' ' ? color : ((old[i] || '')[k] || ' ')).join(''));
  return lines;
}
// The "tell": the same drawing with its eyes (O) swapped for red, staring @ eyes. That's how a
// Twisted anomalee looks while it's still SUBTLE, and how any anomalee's eyes glow once it's OBVIOUS.
function withTellEyes(lines) {
  const out = lines.map(text => text.replace(/O/g, '@'));
  out.accent = (lines.accent || []).slice();
  return tint(out, '@', 'r');
}

// ---------- the cast ----------
// Each animatronic has:
//   body     the whole animatronic, standing (cameras, and walking up close)
//   twisted  the anomalee version: Nightmare-style teeth and claws, Phantom-style burns and holes
//   icon     a little 3-line face (menus, and walking when they're a few rooms away)
// `tell` (wrong eyes) is made from `body` by withTellEyes below.
// These are written with String.raw so a backslash stays a backslash. A line can't end with \ right
// before the closing backtick, so such lines get a trailing space.
const SPRITES = {
  fre: {
    // Freddy: boxy, top hat, round ears, bow tie, buttons down his front.
    body: art(String.raw`
     ___
   _|___|_
 n[       ]n
  [ O   O ]
  [  (_)  ]
  [ '---' ]
 /[  >o<  ]\
| [   o   ] |
  [_______]
   [_] [_]`),
    twisted: art(String.raw`
     ___
   _|_#_|_
 n[  .-.  ]n
  [ @/ \@ ]
  [  (_)  ]
  [VVVVVVV]
 /[^^^^^^^]\
|#[ >o< # ]|>
  [_#___#_]
   [/] [\] `),
    icon: [' _|_ ', '[O O]', '[>o<]'],
    twistedIcon: [' _#_ ', '[@ @]', '[VVV]'],
  },
  bon: {
    // Bonnie: tall ears, bow tie, his guitar, and ~ marks because he never stops moving.
    body: art(String.raw`
   .-.  .-.
   | |  | |
   | |  | |
  .' '--' '.
  | O    O |
  |  .ww.  |
  '.______.'
 ~  _>=<_  ~
   /|    |\
  ' [#]====>
    _|  |_`),
    twisted: art(String.raw`
   .-.  .-
   |#|  |/
   | |
  .' '--' '.
  | @    @ |
  |VVVVVVVV|
  '^^^^^^^^'
 ~  _>=<_  ~
   /|  # |\
  ' [#]==/
    _/  \_`),
    icon: ['|\\ /|', '(O O)', ' >=< '],
    twistedIcon: ['|\\ / ', '(@ @)', '|VVV|'],
  },
  chi: {
    // Chica: beak, her LET'S EAT bib, and a cupcake in her hand.
    body: art(String.raw`
    \ | /
  .-------.
 (  O   O  )
 (  >===<  )
  '.-----.'
 .-|LET'S|-.
/  | EAT |  \
|  |_____| (^)
   _|   |_`),
    twisted: art(String.raw`
    \ | /
  .---#---.
 (  @   @  )
 ( >VVVVV< )
 ( >^^^^^< )
 .-|EAT!!|-.
/  |  #  |  \
|  |__#__| (@)
   _/   \_`),
    icon: [' \\|/ ', '(O O)', '(>=<)'],
    twistedIcon: [' \\#/ ', '(@ @)', '(VVV)'],
  },
  fox: {
    // Foxy: pointy ears, an eye patch [=], a long snout, and his hook (J).
    body: art(String.raw`
  /\       /\
 /  \_____/  \
|   O    [=]  |
|     (_)     |
 \  |'''''|  /
  '.|_____|.'
   _/|   |\_
  J  |___|  |
     |   |
    _|   |_`),
    twisted: art(String.raw`
  /\       /
 /# \_____/  \
|   @    [@]  |
|  VVVVVVVVV  |
 \ |^^^^^^^| /
  '.|_#___|.'
   _/|  #|\_
  J  |___|  /
     | # |
    _/   \_`),
    icon: ['/\\_/\\', '(O[=)', ' |w| '],
    twistedIcon: ['/\\_/ ', '(@[@)', '|VVV|'],
  },
};

// Accent colors for the drawings. Normal eyes are blue, pink, violet or gold; red eyes always mean trouble.
const EYE_COLOR = { fre: 'b', bon: 'p', chi: 'v', fox: 'k' };
tint(SPRITES.fre.body, 'O', 'b'); region(SPRITES.fre.body, 0, 1, 'x'); region(SPRITES.fre.body, 6, 6, 'x', 5, 7);
tint(SPRITES.bon.body, 'O', 'p'); region(SPRITES.bon.body, 7, 7, 'x', 5, 7); region(SPRITES.bon.body, 9, 9, 'k', 4, 10);
tint(SPRITES.chi.body, 'O', 'v'); region(SPRITES.chi.body, 3, 3, 'o', 4, 8); region(SPRITES.chi.body, 5, 6, 'w', 4, 8); region(SPRITES.chi.body, 7, 7, 'p', 11, 13);
tint(SPRITES.fox.body, 'O', 'k'); tint(SPRITES.fox.body, '[=]', 'x'); tint(SPRITES.fox.body, 'J', 'w');
// Twisted: red eyes, white teeth, burnt holes (#), and the same hats and bow ties.
for (const id of Object.keys(SPRITES)) {
  const s = SPRITES[id];
  tint(s.twisted, '@', 'r'); tint(s.twisted, 'V^', 'w'); tint(s.twisted, '#', 'd');
  tint(s.icon, 'O', EYE_COLOR[id]);
  tint(s.twistedIcon, '@', 'r'); tint(s.twistedIcon, 'V', 'w'); tint(s.twistedIcon, '#', 'd');
  s.tell = withTellEyes(s.body);
}
region(SPRITES.fre.twisted, 0, 1, 'x'); region(SPRITES.fre.twisted, 7, 7, 'x', 4, 6);
region(SPRITES.bon.twisted, 7, 7, 'x', 5, 7); region(SPRITES.bon.twisted, 9, 9, 'k', 4, 8);
region(SPRITES.chi.twisted, 3, 4, 'w', 3, 9); tint(SPRITES.chi.twisted, '<>', 'o');
tint(SPRITES.fox.twisted, '[]', 'x'); tint(SPRITES.fox.twisted, 'J', 'w');
// Missing, but OBVIOUS: only a pair of red eyes hanging where they should be standing.
const EMPTY_EYES = tint(['@     @'], '@', 'r');

// "Only on camera": on its camera the picture of it breaks up. Its eyes shrink to pin-pricks (.), and
// some of its rows slide sideways, like a bad video signal. `shifts` says how far each row slides
// (a list of column offsets, one per row). In person it looks completely normal.
function glitchedBody(id) {
  const out = SPRITES[id].body.map(text => text.replace(/O/g, '.'));
  out.accent = SPRITES[id].body.accent;
  return out;
}
// Like standAt, but each row is stamped `shifts[i]` columns further right (negative: further left).
function standShifted(g, bottom, center, lines, cls, shifts) {
  const w = Math.max(...lines.map(l => l.length)), top = bottom - lines.length + 1, left = center - Math.floor(w / 2);
  lines.forEach((text, i) => {
    const one = [text];
    one.accent = [(lines.accent || [])[i] || ''];
    stamp(g, top + i, left + (shifts[i] || 0), one, cls);
  });
}

// A character's little face as HTML (menus and end screens). `twisted` picks the anomalee face.
const accentText = (text, mask = '') => Array.from(text).map((ch, k) =>
  ACCENT[mask[k]] ? `<span class="${ACCENT[mask[k]]}">${esc(ch)}</span>` : esc(ch)).join('');
function iconHtml(id, twisted = false) {
  const lines = twisted ? SPRITES[id].twistedIcon : SPRITES[id].icon;
  return `<span class="icon c-${id}" title="${CAST[id].name}">${lines.map((l, i) => accentText(l, (lines.accent || [])[i])).join('\n')}</span>`;
}

// ---------- customers and furniture ----------
// Kids and grown-ups. Grown-ups are a row taller.
const KID = art(String.raw`
 o
/|\
/ \ `);
const ADULT = art(String.raw`
 O
/|\
 |
/ \ `);
// On camera the crowd is seen from further away (and from behind, on the stage): just a head and shoulders.
const CAM_KID = [' o ', '/|\\'];
const CAM_ADULT = [' O ', '/|\\'];
// A dining table (camera picture), and the furniture for walking (walk.js).
const CAM_TABLE = art(String.raw`
_______________
|_____________|
  |         |`);
const WALK_TABLE = art(String.raw`
 _^__^__^_
|_________|
 |       | `);
const WALK_DESK = art(String.raw`
  .-------.
  | [CAM] |
__|_______|__
|___________|
 |  _____  |
 | |_____| | `);

// ---------- the camera pictures ----------
// A camera picture is 60 wide and 16 tall, with a border.
const CAM_W = 60, CAM_H = 16;

// The empty Show Stage: red curtains, a stage edge, a spotlight, the audience's floor.
function stageGrid() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  write(g, 1, 1, '~'.repeat(58), 'curtain');
  write(g, 2, 1, '\\/'.repeat(29), 'curtain');
  for (let r = 3; r <= 11; r++) { write(g, r, 1, ')|', 'curtain'); write(g, r, 57, '|(', 'curtain'); }
  write(g, 3, 20, '*    S H O W    *', 'sign');
  write(g, 12, 1, '='.repeat(58), 'stage-edge');
  for (let r = 13; r <= 14; r++) write(g, r, 1, (r % 2 ? '. ' : ' .').repeat(29), 'floor');
  return g;
}
// The empty Dining Area: party flags and a banner on the back wall, a checkered floor.
function diningGrid() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  write(g, 1, 1, '\\/'.repeat(29), 'party');
  write(g, 2, 3, '[ HAPPY BIRTHDAY! ]', 'sign');
  write(g, 2, 38, '[ PIZZA TIME! ]', 'sign');
  write(g, 3, 1, '_'.repeat(58), 'wall');
  for (let r = 11; r <= 14; r++) write(g, r, 1, (r % 2 ? '.:' : ':.').repeat(29), 'floor');
  return g;
}
// The empty Pirate Cove: Foxy's little stage between purple starry curtains, and the famous sign.
function coveGrid() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  write(g, 1, 1, '~'.repeat(58), 'cove-curtain');
  write(g, 2, 1, ' *  .  '.repeat(9).slice(0, 58), 'cove-curtain');
  for (let r = 3; r <= 11; r++) { write(g, r, 1, ')|)|', 'cove-curtain'); write(g, r, 55, '|(|(', 'cove-curtain'); }
  write(g, 1, 17, ' ~ P I R A T E   C O V E ~ ', 'sign');
  write(g, 12, 1, '='.repeat(58), 'stage-edge');
  write(g, 12, 18, '[ SORRY! OUT OF ORDER ]', 'sign');
  for (let r = 13; r <= 14; r++) write(g, r, 1, (r % 2 ? '. ' : ' .').repeat(29), 'floor');
  return g;
}
const ROOM_GRIDS = { stage: stageGrid, dining: diningGrid, cove: coveGrid };
// Where the dining tables go on camera: [top row, left column]. They're drawn in front of everyone.
const CAM_TABLES = { dining: [[12, 1], [12, 22], [12, 43]] };

// The look of one animatronic, given who it is and what's wrong with it:
//   'body' normal, 'tell' red eyes (SUBTLE twisted, or any OBVIOUS anomalee), 'twisted' the full anomalee.
const lookOf = (id, look) => SPRITES[id][look];

// ---------- your office (sitting at the desk) ----------
// Three walls you turn between, each a 60 x 16 picture like a camera. render.js draws whoever is in the
// office on top. `G` gives the door, the charger and the fuse box their state.
function officeGrid(face) {
  const g = blank(CAM_W, CAM_H);
  border(g);
  if (face === 'front') {
    // The doorway to the Dining Area, straight ahead.
    write(g, 1, 21, '_'.repeat(18), 'wall');
    for (let r = 2; r <= 10; r++) { write(g, r, 21, '|', 'wall'); write(g, r, 38, '|', 'wall'); }
    if (G.door) for (let r = 2; r <= 10; r++) write(g, r, 22, '| | | | | | | | ', 'door-shut');
    else { write(g, 8, 25, '_______  ___', 'prop dim'); write(g, 10, 22, '. . . . . . . . ', 'floor'); }
    // Posters and a clock on the wall around it.
    stamp(g, 2, 3, ['.-------------.', '| CELEBRATE!! |', '|   ( ^o^ )   |', "'-------------'"], 'poster');
    stamp(g, 2, 43, ['  .---.  ', ' | 12  | ', ' |  |_ | ', " '-----' "], 'prop');
    // The desk, the camera monitor on it, the flash.
    write(g, 11, 1, '='.repeat(58), 'prop');
    for (let r = 12; r <= 14; r++) write(g, r, 1, r === 13 ? '|   [__]   |'.padEnd(58, ' ') : '|          |', 'prop');
    stamp(g, 6, 4, ['.---------.', '|  ____   |', '| |CAMS|  |', "'---------'", '   _|_|_'], 'monitor-art');
    stamp(g, 9, 46, ['[o]=-', '|___|'], 'prop');
    write(g, 12, 44, '(FLASH)', 'dim');
  } else if (face === 'left') {
    // The goggle charger, and the employee of the month.
    stamp(g, 3, 5, ['.----------------------.', '|    GOGGLE CHARGER    |', '|                      |', '|                      |', "'----------------------'"], 'prop');
    const bars = Math.round(G.battery / 10);
    write(g, 5, 8, `[${'#'.repeat(bars)}${' '.repeat(10 - bars)}] ${String(Math.round(G.battery)).padStart(3)}%`, G.charging ? 'charge-on' : 'dim');
    write(g, 6, 8, G.charging ? ' (o)=(o) charging ' : ' (no goggles on it) ', G.charging ? 'charge-on' : 'dim');
    stamp(g, 2, 36, ['.-------------------.', '| EMPLOYEE OF THE   |', '|      MONTH        |', '|      ( ._. )      |', "'-------------------'"], 'poster');
    write(g, 11, 1, '_'.repeat(58), 'wall');
    for (let r = 12; r <= 14; r++) write(g, r, 1, (r % 2 ? '. ' : ' .').repeat(29), 'floor');
  } else {
    // The fuse box: reboot the cameras, reset the power. Each shows its state and how long it's been held.
    stamp(g, 2, 24, ['.------------------------------.', '|           FUSE BOX           |', '|                              |', '|                              |', '|                              |', '|                              |', "'------------------------------'"], 'prop');
    const broken = Object.keys(G.broken).length;
    const holdBar = (t, max) => '[' + '#'.repeat(Math.round(10 * t / max)).padEnd(10) + ']';
    write(g, 4, 26, '[1] CAMERAS', 'prop');
    write(g, 4, 39, broken ? `${broken} NO SIGNAL` : 'OK', broken ? 'low blink' : 'charge-on');
    if (broken) write(g, 5, 39, holdBar(G.reboot, REBOOT_TIME), 'prop');
    write(g, 6, 26, '[2] POWER', 'prop');
    write(g, 6, 39, G.tripped ? 'TRIPPED' : 'OK', G.tripped ? 'low blink' : 'charge-on');
    if (G.tripped) write(g, 7, 39, holdBar(G.reset, RESET_TIME), 'prop');
    stamp(g, 3, 4, ['.---------.', '| SAFETY  |', '|  FIRST  |', "'---------'"], 'poster');
    write(g, 11, 1, '_'.repeat(58), 'wall');
    for (let r = 12; r <= 14; r++) write(g, r, 1, (r % 2 ? '. ' : ' .').repeat(29), 'floor');
  }
  return g;
}
