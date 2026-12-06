/* =====================================================================
   art.js: every PICTURE in the game, drawn in ASCII.

   How the pictures work: a picture is a GRID, a list of rows, each row
   a list of cells, and each cell is { ch, cls }: one character and the
   CSS class that colors it (style.css has the colors). Drawings are
   stamped into a grid, and toHtml turns the grid into HTML for a <pre>.

   In this file:
     - the grid tools (blank, write, stamp, toHtml...)
     - accent colors (a second color on eyes, bow ties, teeth...)
     - the cast: each animatronic NORMAL, with a "tell" (red eyes)
       and TWISTED (its anomalee: torn, burnt, sharp-toothed)
     - Bonnie's three pieces (his Dissect anomaly)
     - customers and furniture
     - the camera pictures of each room, and your office
   (The drawings of the cast and the rooms come from the walking
   version of Freddnomalees, in ../freddnomalees/.)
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
//   body     the whole animatronic, standing
//   twisted  the anomalee version: Nightmare-style teeth and claws, Phantom-style burns and holes
//   icon     a little 3-line face (menus and end screens)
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
    // Foxy: pointy ears, an eye patch [=], a long snout, and his hook (J). (From the walking version.)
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
  bb: {
    // BB: small, a propeller cap, a big smile, a striped shirt, and a balloon on a string.
    body: art(String.raw`
     _|_
   .(___).   ( )
   ( O O )    |
   ( \_/ )    |
  /|=====|\---'
   |=====|
   _|   |_`),
    // His anomalee is only SLIGHTLY different (the owner's guideline): one sharp tooth, and the balloon
    // has floated off, leaving just the string. You have to look closely.
    twisted: art(String.raw`
     _|_
   .(___).
   ( O O )    |
   ( \V/ )    |
  /|=====|\---'
   |=====|
   _|   |_`),
    icon: [' _|_ ', '(O O)', '(\\_/)'],
    twistedIcon: [' _|_ ', '(O O)', '(\\V/)'],
  },
};

// Accent colors for the drawings. Normal eyes are blue, pink or violet; red eyes always mean trouble.
const EYE_COLOR = { fre: 'b', bon: 'p', chi: 'v', fox: 'k', bb: 'b' };
tint(SPRITES.fre.body, 'O', 'b'); region(SPRITES.fre.body, 0, 1, 'x'); region(SPRITES.fre.body, 6, 6, 'x', 5, 7);
tint(SPRITES.bon.body, 'O', 'p'); region(SPRITES.bon.body, 7, 7, 'x', 5, 7); region(SPRITES.bon.body, 9, 9, 'k', 4, 10);
tint(SPRITES.chi.body, 'O', 'v'); region(SPRITES.chi.body, 3, 3, 'o', 4, 8); region(SPRITES.chi.body, 5, 6, 'w', 4, 8); region(SPRITES.chi.body, 7, 7, 'p', 11, 13);
tint(SPRITES.fox.body, 'O', 'k'); tint(SPRITES.fox.body, '[=]', 'x'); tint(SPRITES.fox.body, 'J', 'w');
// BB: red and blue propeller cap, orange stripes, a pink balloon. The anomalee gets the same colors and
// his normal blue eyes (not red ones), so he really does look nearly the same.
for (const s of [SPRITES.bb.body, SPRITES.bb.twisted]) {
  tint(s, 'O', 'b'); region(s, 0, 1, 'k', 0, 9); tint(s, '=', 'o');
}
region(SPRITES.bb.body, 1, 1, 'p', 11, 15);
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

// A character's little face as HTML (menus and end screens). `twisted` picks the anomalee face.
const accentText = (text, mask = '') => Array.from(text).map((ch, k) =>
  ACCENT[mask[k]] ? `<span class="${ACCENT[mask[k]]}">${esc(ch)}</span>` : esc(ch)).join('');
function iconHtml(id, twisted = false) {
  const lines = twisted ? SPRITES[id].twistedIcon : SPRITES[id].icon;
  return `<span class="icon c-${id}" title="${CAST[id].name}">${lines.map((l, i) => accentText(l, (lines.accent || [])[i])).join('\n')}</span>`;
}


// ---------- customers and furniture ----------
// On camera the crowd is seen from a distance (and from behind, on the stage): just a head and shoulders.
const CAM_KID = [' o ', '/|\\'];
const CAM_ADULT = [' O ', '/|\\'];
// A dining table. Its plates are drawn on top by camPicture (render.js): pizza, or empty if Chica ate it.
const CAM_TABLE = art(String.raw`
_______________
|_____________|
  |         |`);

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
// The Party Room: balloons, a banner, presents, and the floor the party guests stand on.
function partyGrid() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  write(g, 1, 1, ' o   O    o  O   o    O  o   O    o  O   o    O  o   O  ', 'party');
  write(g, 2, 1, ' |   |    |  |   |    |  |   |    |  |   |    |  |   |  ', 'dim');
  write(g, 2, 19, "[ IT'S PARTY TIME! ]", 'sign');
  write(g, 3, 1, '_'.repeat(58), 'wall');
  stamp(g, 9, 3, [' _[]_ ', '|____|'], 'party');
  stamp(g, 9, 51, [' _[]_ ', '|____|'], 'party');
  for (let r = 12; r <= 14; r++) write(g, r, 1, (r % 2 ? '+ ' : ' +').repeat(29), 'floor');
  return g;
}
// Backstage: shelves of spare heads, a toolbox, and the door the anomalees come out of.
function backstageGrid() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  write(g, 1, 1, '_'.repeat(58), 'wall');
  write(g, 2, 21, '[ EMPLOYEES ONLY ]', 'sign');
  stamp(g, 3, 2, ['.----------------.', '| (o o)    (o o) |', '|=======@========|', '| (- -)  [####]  |', "'----------------'"], 'prop');
  stamp(g, 3, 40, ['.----------------.', '|  [tools]  (o o)|', '|================|', '| [wires]  (x x) |', "'----------------'"], 'prop');
  for (let r = 13; r <= 14; r++) write(g, r, 1, (r % 2 ? '. ' : ' .').repeat(29), 'floor');
  return g;
}
// A hallway, seen from the office end: the walls close in toward a far wall with a poster on it.
function hallGrid(poster) {
  const g = blank(CAM_W, CAM_H);
  border(g);
  for (let r = 1; r <= 5; r++) { write(g, r, 1 + r * 3, '\\', 'wall'); write(g, r, 58 - r * 3, '/', 'wall'); }
  write(g, 6, 18, '+' + '-'.repeat(22) + '+', 'wall');
  for (let r = 7; r <= 9; r++) { write(g, r, 18, '|', 'wall'); write(g, r, 41, '|', 'wall'); }
  write(g, 8, 30 - Math.floor(poster.length / 2), poster, 'poster');
  write(g, 10, 18, '+' + '-'.repeat(22) + '+', 'wall');
  for (let r = 11; r <= 14; r++) { write(g, r, 18 - (r - 10) * 4, '/', 'floor'); write(g, r, 41 + (r - 10) * 4, '\\', 'floor'); }
  return g;
}
// Pirate's Cove: Foxy's little stage between purple starry curtains (from the walking version, where it
// was out of order; here it has just opened).
function coveGrid() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  write(g, 1, 1, '~'.repeat(58), 'cove-curtain');
  write(g, 2, 1, ' *  .  '.repeat(9).slice(0, 58), 'cove-curtain');
  for (let r = 3; r <= 11; r++) { write(g, r, 1, ')|)|', 'cove-curtain'); write(g, r, 55, '|(|(', 'cove-curtain'); }
  write(g, 1, 16, ' ~ P I R A T E \' S   C O V E ~ ', 'sign');
  write(g, 12, 1, '='.repeat(58), 'stage-edge');
  write(g, 12, 23, '[ NOW OPEN! ]', 'sign');
  for (let r = 13; r <= 14; r++) write(g, r, 1, (r % 2 ? '. ' : ' .').repeat(29), 'floor');
  return g;
}
const ROOM_GRIDS = {
  stage: stageGrid, dining: diningGrid, party: partyGrid, backstage: backstageGrid,
  west: () => hallGrid('CELEBRATE!'), east: () => hallGrid("LET'S PARTY!"), cove: coveGrid,
};
// Power Drain (BB's signature): a plug in the wall and a cord running to his hand, sparking where it
// goes in. Drawn just to the left of him (short, so it doesn't cross Foxy): `right` is the column it
// ends at, `row` the row it runs along.
function drawCord(g, row, right, cls) {
  write(g, row - 3, right - 6, '[::]', cls);
  write(g, row - 2, right - 5, '*', 'zap');
  write(g, row - 1, right - 4, '|', cls);
  write(g, row, right - 4, '\'~~~', cls);
}
// Where the dining tables go on camera: [top row, left column]. They're drawn in front of everyone.
// Each table has two plates on top: (@) a slice of pizza, ( ) an empty plate.
const CAM_TABLES = { dining: [[12, 1], [12, 22], [12, 43]] };
const PLATE_COLS = [3, 10];   // where the two plates sit on a table, from its left edge

// Bonnie's three pieces (his Dissect anomaly): head, body and legs, each small enough to lie in a corner.
const PIECES = {
  head: ['|\\ /|', '(O O)', ' >=< '],
  body: ['  _>=<_  ', ' /|    |\\', "' [#]===>"],
  legs: ['_|  |_'],
};
tint(PIECES.head, 'O', 'p'); region(PIECES.body, 0, 0, 'x', 3, 5); region(PIECES.body, 2, 2, 'k', 2, 8);
PIECES.headTell = withTellEyes(PIECES.head);
const PIECE_IDS = ['head', 'body', 'legs'];

// ---------- your office ----------
// You sit at your desk facing forward, with a doorway on each side (like the real games): the LEFT door
// opens onto the West Hall and the RIGHT door onto the East Hall. render.js draws whoever is in a
// doorway, the shut doors' bars and the sparks of a shock on top.
const OFFICE_DOORS = { L: { left: 2, right: 16, middle: 9 }, R: { left: 43, right: 57, middle: 50 } };
const DOOR_TOP = 1, DOOR_FLOOR = 12;   // the doorways go from row 1 to row 12 (feet stand on row 12)
function officeGrid() {
  const g = blank(CAM_W, CAM_H);
  border(g);
  for (const side of ['L', 'R']) {
    const d = OFFICE_DOORS[side];
    write(g, DOOR_TOP, d.left, '_'.repeat(d.right - d.left + 1), 'wall');
    for (let r = DOOR_TOP + 1; r <= DOOR_FLOOR; r++) { write(g, r, d.left, '|', 'wall'); write(g, r, d.right, '|', 'wall'); }
    write(g, DOOR_FLOOR, d.left + 1, '. . . . . . .', 'floor');
  }
  // The wall between the doorways: a poster and a clock, then your desk with the monitor and a fan.
  stamp(g, 1, 19, ['.--------------.', '|  CELEBRATE!! |', '|   ( ^o^ )    |', "'--------------'"], 'poster');
  stamp(g, 1, 35, [' .---. ', '| 12  |', '|  |_ |', "'-----'"], 'prop');
  stamp(g, 6, 22, ['.-------------.', '|  _________  |', '| |  CAMS   | |', '| |_________| |', "'-------------'"], 'monitor-art');
  stamp(g, 8, 37, [' .-. ', '(-+-)', ' /_\\ '], 'prop');
  write(g, 11, 18, '='.repeat(24), 'prop');
  for (let r = 12; r <= 14; r++) { write(g, r, 19, '|', 'prop'); write(g, r, 40, '|', 'prop'); }
  write(g, 13, 22, '[ DOOR ]  [ SHOCK ]', 'dim');
  return g;
}
// A shut door: steel bars filling the doorway. `barsOnly` draws just the bars, not the gaps between
// them, so something behind the door shows through (only the goggles see that).
function drawDoorBars(g, side, cls = 'door-shut', barsOnly = false) {
  const d = OFFICE_DOORS[side];
  for (let r = DOOR_TOP + 1; r <= DOOR_FLOOR; r++) {
    if (barsOnly) for (let c = d.left + 1; c < d.right; c += 2) g[r][c] = { ch: '|', cls };
    else write(g, r, d.left + 1, '| | | | | | |', cls);
  }
}
// A doorway shock: jagged sparks from top to bottom.
function drawSparks(g, side) {
  const d = OFFICE_DOORS[side];
  for (let r = DOOR_TOP + 1; r <= DOOR_FLOOR; r++) {
    for (let c = d.left + 1; c < d.right; c++) if (Math.random() < 0.3) g[r][c] = { ch: pick(['/', '\\', '*', '~', 'z']), cls: 'zap' };
  }
}
