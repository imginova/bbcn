/* =====================================================================
   art.js: the ASCII pictures, and the tools that draw them.

   How drawing works in this game:
   A picture is a GRID: a list of rows, each row a list of cells.
   Each cell is one character plus an optional CSS class for its color:
       { ch: 'O', cls: 'c-grf' }
   We build a grid from plain text, draw characters into it (Dreadbear in
   a doorway, a pumpkin on a camera...), then turn the grid into HTML
   with toHtml() and drop it into a <pre> block on the page.

   Like the other expanded games, this one uses the small font of ASCII
   FNAF: Line 2, so the pictures can have more detail: each way you face
   in the office is 84 characters wide and 20 tall, a camera 60 by 16.

   Every drawing is plain ASCII on purpose: fancy symbols come from
   other fonts with different widths and would knock the columns out
   of line. The drawings are written with String.raw`...`, which keeps
   backslashes exactly as typed (in a normal string \ is special).
   One catch: a drawing can't END with \ right before the closing `,
   because \` means "a backtick character, not the end". Those lines get
   a space after the \ (spaces at the end of a line are never drawn).
   ===================================================================== */

// A few characters mean something special in HTML, so they must be "escaped".
const esc = ch => ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch;

// Turn lines of text into a grid of cells, each line padded or cut to exactly `w` characters.
function grid(lines, w, cls = '') {
  return lines.map(line => Array.from(line.padEnd(w).slice(0, w)).map(ch => ({ ch, cls })));
}

// An empty grid, `w` wide and `h` tall.
const blank = (w, h) => Array.from({ length: h }, () => Array.from({ length: w }, () => ({ ch: ' ', cls: '' })));

// Turn a grid back into HTML: colored cells become <span>s, rows are joined with line breaks.
// Cells next to each other with the same color share ONE <span>, so the browser has far fewer pieces
// to build on every redraw (Line 2 found a <span> per character made the game chug).
function toHtml(g) {
  return g.map(row => {
    let html = '', cls = null, run = '';
    for (const c of row) {
      // A space shows no color, so it can join whatever piece it's next to (fewer pieces again).
      if (c.cls !== cls && c.ch !== ' ') { html += piece(cls, run); cls = c.cls; run = ''; }
      run += esc(c.ch);
    }
    return html + piece(cls, run);
  }).join('\n');
}
// One run of same-colored text: plain, or wrapped in a <span> with its class.
const piece = (cls, text) => !text ? '' : cls ? `<span class="${cls}">${text}</span>` : text;

// Draw a drawing (a list of text lines) into grid g with its top-left corner at row r, column c,
// in the CSS class `cls`. Spaces INSIDE a line (between its first and last real character) are
// drawn too, so the drawing hides what's behind it; the spaces around it are left see-through.
// If the drawing has an accent mask (lines.accent, see "accent colors" below), the cells it marks get
// a second color on top of `cls`.
function sprite(g, r, c, lines, cls) {
  lines.forEach((line, i) => {
    const row = g[r + i];
    if (!row) return;
    const first = line.search(/\S/), last = line.length - 1 - line.split('').reverse().join('').search(/\S/);
    if (first < 0) return;   // an empty line: nothing to draw
    const mask = (lines.accent && lines.accent[i]) || '';
    for (let k = first; k <= last; k++) {
      const extra = ACCENT[mask[k]];
      if (row[c + k]) row[c + k] = { ch: line[k], cls: extra ? `${cls} ${extra}` : cls };
    }
  });
}

// In the dark you only see someone's glowing eyes: draw just the eye characters (o, O, @ and *) of a
// drawing, as bright white o's.
function eyesOnly(g, r, c, lines) {
  lines.forEach((line, i) => Array.from(line).forEach((ch, k) => {
    if ('oO@*'.includes(ch) && g[r + i] && g[r + i][c + k]) g[r + i][c + k] = { ch: 'o', cls: 'night-eyes' };
  }));
}

// Write text into a grid, one cell per character, all in one class.
function write(g, r, c, text, cls = '') {
  Array.from(text).forEach((ch, k) => { if (g[r] && g[r][c + k]) g[r][c + k] = { ch, cls }; });
}

// Color the cells of grid g from (r1, c1) to (r2, c2) with class `cls`, keeping their characters.
function paint(g, r1, c1, r2, c2, cls) {
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (g[r] && g[r][c]) g[r][c].cls = cls;
}

// Put a +----+ border around some lines of text.
const frame = (inner, w) => [
  '+' + '-'.repeat(w) + '+',
  ...inner.map(line => '|' + line.padEnd(w).slice(0, w) + '|'),
  '+' + '-'.repeat(w) + '+',
];

// ---------- accent colors ----------
// Most drawings get a second color on a few parts (eyes, mostly). A MASK is a copy of a drawing's shape,
// attached as drawing.accent: each letter colors the character in the same place (the colors are the
// acc-... classes in style.css); a space leaves it in the character's main color.
const ACCENT = {
  r: 'acc-red', o: 'acc-orange', y: 'acc-yellow', g: 'acc-green', b: 'acc-blue', v: 'acc-violet',
  p: 'acc-pink', k: 'acc-gold', c: 'acc-sky', x: 'acc-black', w: 'acc-white', G: 'acc-grey',
};
// Most masks only color the eyes, so instead of drawing a whole mask by hand, eyes(drawing, 'r')
// builds one that colors every eye character (@, O and *) with letter `color`. It returns the drawing.
function eyes(lines, color, chars = '@O*') {
  lines.accent = lines.map(line => Array.from(line).map(ch => chars.includes(ch) ? color : ' ').join(''));
  return lines;
}
// tint(drawing, chars, color): like eyes(), but on top of the mask it already has, for a second color.
function tint(lines, chars, color) {
  const old = lines.accent || [];
  lines.accent = lines.map((line, i) => Array.from(line).map((ch, k) => chars.includes(ch) ? color : ((old[i] || '')[k] || ' ')).join(''));
  return lines;
}
// region(drawing, firstRow, lastRow, color, firstCol, lastCol): colors every character (not the spaces) in
// one part of a drawing, like a hat or a flower crown, on top of the mask it already has.
function region(lines, r1, r2, color, c1 = 0, c2 = 999) {
  const old = lines.accent || [];
  lines.accent = lines.map((line, i) => Array.from(line).map((ch, k) =>
    i >= r1 && i <= r2 && k >= c1 && k <= c2 && ch !== ' ' ? color : ((old[i] || '')[k] || ' ')).join(''));
  return lines;
}

// ---------- menu icons ----------
// A tiny 3-line face of each character, used on the title, the custom night screen and the end
// screens. Written as normal strings, so a backslash is typed \\ (two of them make one).
const ICONS = {
  jib: [' /^\\ ', '(o o)', '[JIB]'],      // Jack in the Box: a jester's hat on a spring
  grf: ['/\\_/\\', '(@ x)', ' \\v/ '],    // Grimm Foxy: a dark, grim fox
  plb: [' .^. ', '(o.o)', ' (_) '],       // Plush Babies: little plush dolls
  job: ['^\\ /^', '(O O)', ' VVV '],      // Jack-O Bonnie: a burning jack-o-lantern Bonnie
  vhp: [' n_n ', '(o o)', ' vVv '],       // Vampire Helpy: a little bear with fangs
  pkb: ['/\\)/\\', '(^ ^)', ' \'-\' '],   // Pumpkin Bonnie: a pumpkin head with ears poking out
  drb: [' ___ ', '=(o o)=', ' |#| '],     // Dreadbear: Frankenstein bolts
  spb: [' .-. ', '(x.x)', ' /#\\ '],      // Scrap Plushbabies: a scrappy doll
  dkf: [' [_] ', '(O O)', ' >=< '],       // Drawkill Freddy: an ink sketch of Freddy
  ctc: ['*\\|/*', '(o>o)', '|##|'],       // Catrina Toy Chica: flower crown and sugar-skull paint
  mpb: [' /\\/\\', '(@.@)', ' (_) '],     // Masked Plush Babies: a plush in a Bonnie mask
  gif: [' [_] ', '(* *)', ' >=< '],       // Golden Ignited Freddy: burnt gold, glowing eyes
  pgf: ['/\\_/\\', '(o o)', ' \\v/ '],    // Purple Grimm Foxy
  hgt: ['/\\ /\\', '(o o)', ' \\w/ '],    // Hard Mode Glitchtrap: a glitchy rabbit
  ghp: [' /\\/\\', '(o o)', ' |_| '],     // Glitchtrap Handpuppet: a little hand puppet rabbit
  bit: ['##  ##', '#@##@#', ' #### '],    // 8-bit Grimm Foxy: big blocky pixels
  dvf: ['\\/ \\/', '(o o)', ' >=< '],     // Devil Freddy: little horns
};
// Which line of the icon is the face (the middle one for everyone).
const FACE_ROW = {};
// The icons' accent masks (same idea as the drawings' masks: one letter per character).
const ICON_ACCENTS = {
  jib: [' ryr ', ' w w '], grf: ['', ' r x'], plb: ['', ' w w'], job: ['o   o', ' y y ', ' ooo '], vhp: ['', ' r r', ' www'],
  pkb: ['  g  ', ' y y'], drb: ['', 'G w w G'], spb: ['', ' w w'], dkf: ['', ' w w'], ctc: ['p   p', ' w w', 'pppp'],
  mpb: ['', ' r r'], gif: [' xxx', ' r r', ' xxx'], pgf: ['', ' y y'], hgt: ['', ' g g'], ghp: ['', ' g g'],
  bit: ['', ' r  r '], dvf: ['rr rr', ' r r', ' xxx'],
};
// A text with every character escaped for HTML (see esc above).
const escText = s => Array.from(s).map(esc).join('');
// One line of text as HTML, with the characters its accent mask marks wrapped in their color.
const accentText = (line, mask = '') => Array.from(line).map((ch, k) =>
  ACCENT[mask[k]] ? `<span class="${ACCENT[mask[k]]}">${esc(ch)}</span>` : esc(ch)).join('');
const iconLines = id => ICONS[id].map((line, i) => accentText(line, (ICON_ACCENTS[id] || [])[i]));
// The 3-line icon as HTML, in the character's color.
const iconHtml = (c, extra = '') => `<span class="icon c-${c.id}${extra}" title="${c.name}">${iconLines(c.id).join('\n')}</span>`;
// Just the face line, for places with room for only one line, like the "Best:" line.
const faceHtml = c => `<span class="face-mini c-${c.id}" title="${c.name}">${iconLines(c.id)[FACE_ROW[c.id] ?? 1]}</span>`;

// ---------- the maze cameras ----------
// A camera picture is 60 wide and 16 tall: a border around 58 x 14 of maze. Every camera has walls of
// corn at the top and dirt at the bottom (drawn by mazeGrid below), plus its own landmark, written as
// pieces placed at [row, column, text, class] so nothing has to be counted by hand.
const CAM_W = 60, CAM_H = 16;
const art = s => s.split('\n').slice(1);   // a drawing written on its own lines: drop the first empty line
const MAZE_PIECES = {
  gate: [
    [1, 14, '.========================.', 'wood'],
    [2, 14, '|   ~  C O R N  M A Z E ~  |', 'sign'],
    [3, 14, "'=|====================|='", 'wood'],
    [4, 16, '|', 'wood'], [5, 16, '|', 'wood'], [6, 16, '|', 'wood'], [7, 16, '|', 'wood'],
    [4, 37, '|', 'wood'], [5, 37, '|', 'wood'], [6, 37, '|', 'wood'], [7, 37, '|', 'wood'],
    [8, 18, 'ENTER  IF  YOU  DARE', 'dim'],
  ],
  scare: [
    [4, 3, '  _===_', 'straw'], [5, 3, '  (x x)', 'straw'], [6, 3, '---|#|---', 'straw'],
    [7, 3, '   |#|', 'straw'], [8, 3, '   / \\', 'straw'], [9, 3, '   | |', 'wood'],
  ],
  crib: [
    [3, 44, '.----------.', 'wood'], [4, 44, '|||||||||||', 'wood'], [5, 44, '|||CORN||||', 'wood'],
    [6, 44, '|||||||||||', 'wood'], [7, 44, '|||||||||||', 'wood'], [8, 44, "'----------'", 'wood'],
  ],
  cross: [
    [9, 20, '.------.  .------.', 'wood'], [10, 20, '|<-EXIT|  |EXIT->|', 'sign'], [11, 20, "'---+--'  '--+---'", 'wood'],
  ],
  patch: [
    [9, 4, '(o)  (O)   (o)', 'pumpkin'], [10, 2, '(O)  (o)  (O)  (o)', 'pumpkin'],
    [9, 44, '(o)   (O)', 'pumpkin'], [10, 46, '(o)  (O)', 'pumpkin'],
  ],
  hay: [
    [5, 1, '[####][####]', 'hay'], [6, 1, '[####][####]', 'hay'], [7, 4, '[####]', 'hay'],
    [6, 44, '[#####][####]', 'hay'], [7, 44, '[#####][####]', 'hay'],
  ],
  tractor: [
    [3, 45, '    __||_', 'rust'], [4, 45, ' .-|  |  \\__', 'rust'], [5, 45, '|  |__|_____|', 'rust'],
    [6, 45, '|(@)     (O)|', 'rust'], [7, 45, "'-'-------'-'", 'rust'],
  ],
};
function mazeGrid(room) {
  const g = grid(frame(Array(CAM_H - 2).fill(''), CAM_W - 2), CAM_W, 'room');
  // The corn walls along the top: tassels (Y) over stalks (|), with a gap here and there.
  for (let c = 1; c < CAM_W - 1; c++) {
    const gap = room === 'gate' ? c > 15 && c < 40 : (c + room.length * 7) % 23 < 2;
    if (gap) continue;
    write(g, 1, c, c % 3 === 1 ? 'Y' : ' ', 'tassel');
    if (room !== 'gate' || c <= 13 || c >= 41) { write(g, 2, c, c % 3 === 1 ? '|' : c % 3 === 2 ? '|' : ' ', 'corn'); write(g, 3, c, c % 3 === 0 ? ' ' : '|', 'corn dark'); }
  }
  // The dirt path along the bottom.
  for (let r = 12; r <= 14; r++) for (let c = 1; c < CAM_W - 1; c++) if ((c * 7 + r * 3) % 5 === 0) write(g, r, c, r === 12 ? '.' : ',', 'dirt');
  for (const [r, c, text, cls] of MAZE_PIECES[room] || []) write(g, r, c, text, cls);
  return g;
}

// Where everyone stands on the cameras, as [row, column] of their drawing's top-left corner.
// The walkers each have their own spot so they never overlap; Devil Freddy stands by the entrance.
const WALK_SPOT = { grf: [4, 13], ctc: [4, 21], job: [4, 29], drb: [4, 37] };
const GATE_SPOT = { grf: [4, 18], ctc: [4, 27], job: [4, 4], drb: [9, 4] };
const DEVIL_SPOT = [3, 40];
const PUMPKIN_SPOT = [9, 24];
// Two Masked Plush Babies sit on every camera but the entrance, each wearing someone's mask (owner).
const MASK_SPOTS = { scare: [[10, 14], [10, 46]], crib: [[10, 6], [10, 40]], cross: [[9, 4], [9, 50]],
  patch: [[10, 36], [6, 50]], hay: [[9, 20], [10, 48]], tractor: [[10, 6], [10, 40]] };
const MASK_TOPS = [' _n_ ', '/\\/\\ ', ' \\|/ ', '/\\ /\\'];   // Freddy, Bonnie, Chica and Foxy masks

// ---------- the characters' drawings ----------
// Each character has some of: `cam` (on a camera), `door` (in a doorway), `win` (at a window), `spot`
// (a Plush Baby), `poster` (Vampire Helpy) and `scare` (the jumpscare, shown big). eyes() adds the eye color.
const FOX_DOOR = String.raw`
   /\         /\
  /  \_______/  \
  |             |
  |  (@)   (x)  |
  |      vv     |
   \  |\/\/\/| /
    \ |/\/\/\|/
     '-------'
     /|     |\
    / |     | \
      |     |`;
const FOX_SCARE = String.raw`
   /\                 /\
  /  \_______________/  \
  |                     |
  |    ( @ )   [ x ]    |
  |          /\         |
  |   |\/\/\/\/\/\/\|   |
  |   |             |   |
   \  |/\/\/\/\/\/\/|  /
    \_______________ _/
           |   |`;
const FREDDY_SCARE = String.raw`
          _______
         |       |
       __|_______|__
   .-.               .-.
  (   )   _______   (   )
   '-'   /       \   '-'
        |  O   O  |
        |    ^    |
        |  .___.  |
        |  |vvv|  |
        |  |^^^|  |
         \ '---' /
          \_____/
           >===<`;
const BONNIE_SCARE = String.raw`
     /\         /\
    /  \       /  \
    |   \_____/   |
    /             \
   |   (O)   (O)   |
   |       w       |
   |    \VVVVV/    |
   |     \^^^/     |
    \             /
     '-----------'`;
const PLUSH = String.raw`
 .^.
(o.o)
 (_)`;
const SPRITES = {
  jib: {
    // His box at the back of the office, and him popped out of it.
    box: art(String.raw`
 .--------------.
 |  *  JACK  *  |==O
 |  ~~~~~~~~~~  |  |
 | ?  ?  ?  ?   |
 |______________|`),
    popped: eyes(art(String.raw`
    /^\ /^\
   (  o o  )
    \ \_/ /
     )   (
     |/\/|
     |\/\|`), 'w', 'o'),
    scare: eyes(art(String.raw`
        *         *
       /^\   *   /^\
      /   \ /^\ /   \
     (_____)   (_____)
       .-------------.
      /   (O)   (O)   \
     |        ^        |
     |   \_________/   |
      \               /
       '-----. .-----'
             )|(
             )|(
             )|(
       .-----'-'-----.
       |   J A C K   |`), 'w'),
  },
  grf: {
    cam: eyes(art(String.raw`
 /\_/\
( @ x )
 \ vv/
 /|  |\ `), 'r', '@'),
    door: eyes(art(FOX_DOOR), 'r', '@'),
    scare: eyes(art(FOX_SCARE), 'r', '@'),
  },
  plb: {
    spot: eyes(art(PLUSH), 'w', 'o'),
    scare: eyes(art(String.raw`
       .---^---.
      /         \
     |  (O) (O)  |
     |     .     |
     |   \___/   |
      \_________/
     /|  _____  |\
    / | (_____) | \
      |_________|
       hee hee hee`), 'w'),
  },
  job: {
    cam: eyes(art(String.raw`
 ^   ^
 |\ /|
(O   O)
 \VVV/
  / \ `), 'y'),
    door: eyes(art(String.raw`
  ^  ^     ^  ^
  |\ |     | /|
  | \|_____|/ |
  |           |
 /  (O)   (O)  \
|   /\     /\   |
|               |
 \  \VVVVVVV/  /
  \  \^^^^^/  /
   '---------'
    /|     |\ `), 'y'),
    scare: eyes(art(String.raw`
   ^  ^           ^  ^
   |\ |           | /|
   | \|___________|/ |
   |                 |
  /    (O)     (O)    \
 |     /\       /\     |
 |                     |
 |   \VVVVVVVVVVVVV/   |
  \   \^^^^^^^^^^^/   /
   \_________________/
     ^  ^  ^  ^  ^  ^`), 'y'),
  },
  vhp: {
    // His face over a poster.
    poster: eyes(art(String.raw`
  n____n
 ( o  o )
  \ vv /
   '--'`), 'r', 'o'),
    scare: eyes(art(String.raw`
    .--.           .--.
   (    )_________(    )
    '--'           '--'
     /   (O)   (O)   \
    |        ^        |
    |    \  vvv  /    |
     \    '-----'    /
   /\ '-------------' /\
  /  \   V A M P   /  \
 '----'-----------'----'`), 'r'),
  },
  pkb: {
    // His pumpkin on the camera at three moods (calm, awake, about to burst), and him out of it.
    calm: art(String.raw`
   _)_
 .'   '.
 | - - |
  '._.'`),
    awake: eyes(art(String.raw`
   _)_
 .'   '.
 | o o |
  '._.'`), 'y', 'o'),
    angry: eyes(art(String.raw`
 /\_)_/\
 .'   '.
 | @ @ |
  'vVv'`), 'r', '@'),
    out: eyes(art(String.raw`
 /\ _) /\
( .'  '. )
  | @ @ |
  'vVvV'
  /|##|\=)
   |  |`), 'r', '@'),
    scare: eyes(art(String.raw`
     /\               /\
    /  \     _)_     /  \
    |   \ .'     '. /   |
         /         \
        |   (@) (@)  |
        |            |
        |  \/\/\/\/  |
         \  \/\/\/  /
          '._____.'    _
            /|##|\____(_)
           / |##| \   bone guitar`), 'r', '@'),
  },
  drb: {
    cam: eyes(art(String.raw`
 .---.
=(o o)=
 |___|
 /|#|\ `), 'g', 'o'),
    door: eyes(art(String.raw`
    .-------.
   /_________\
 =|  O     O  |=
  |     ^     |
  |  |=====|  |
  |  '-----'  |
   \_________/
   /|#######|\
  / |#######| \
    |___|___|
    |   |   |`), 'g'),
    scare: eyes(art(String.raw`
       .-------------.
      /_______________\
   ==|                 |==
     |   (O)     (O)   |
     |        ^        |
     |   |=========|   |
     |   |#########|   |
     |   '---------'   |
      \_______________/
       /|###########|\
      / |###########| \ `), 'g'),
  },
  spb: {
    unit: ['(o.o)'],
    scare: eyes(art(String.raw`
   (o.o)    (o.o)    (o.o)
      (O.O)      (O.O)
   (o.o)   .-----.   (o.o)
          / (O)(O)\
         |   ___   |
         |  /###\  |
          \_______/
   (o.o)  /|#####|\  (o.o)
      (O.O)      (O.O)`), 'w', 'oO'),
  },
  dkf: {
    win: eyes(art(String.raw`
 [___]
(O   O)
 \ ^ /
 />=<\ `), 'w'),
    scare: eyes(art(FREDDY_SCARE.replace('(   )   _______   (   )', '( / )   _______   ( \\ )')), 'w'),
  },
  ctc: {
    cam: eyes(art(String.raw`
*\ | /*
(o\/o)
 \ V /
 /|##|\ `), 'w', 'o'),
    win: eyes(art(String.raw`
*\ | /*
.-----.
(O\ /O)
 \ V /
 |###|`), 'w'),
    scare: eyes(art(String.raw`
     *   \  |  /   *
       .---------.
      /  O     O  \
     | \/       \/ |
     |    /^\      |
     |   |vvv|     |
     |    \_/      |
      \  _____  /
       '-------'
     |  C A T R I N A  |`), 'w'),
  },
  mpb: {
    scare: eyes(art(String.raw`
        /\        /\
       /  \______/  \
      |   MASK  MASK |
      |   (@)    (@) |
      |              |
       \   \____/   /
        '----------'
          .-.  .-.
         (o.o)(o.o)
          (_)  (_)`), 'r', '@'),
  },
  gif: {
    win: eyes(art(String.raw`
 [___]
(*   *)
 \ ^ /
 />=<\ `), 'r', '*'),
    scare: eyes(art(FREDDY_SCARE.replace('|  O   O  |', '|  *   *  |')), 'r', '*'),
  },
  pgf: {
    win: eyes(art(String.raw`
 /\_/\
( o o )
 \ v /
 /| |\ `), 'y', 'o'),
    scare: eyes(art(FOX_SCARE.replace('( @ )   [ x ]', '( @ )   ( @ )')), 'y', '@'),
  },
  hgt: {
    // His glitchy face flashing over the camera when he switches it.
    glitch: eyes(art(String.raw`
 /\  /\
 \ \/ /
( o  o )
 \ ww /
 #%&#%&`), 'g', 'o'),
  },
  ghp: {
    // The little hand puppet on your monitor's screen once the cameras are locked.
    screen: eyes(art(String.raw`
 /\/\
(o  o)
 |__| `), 'g', 'o'),
  },
  bit: {
    // Running at the screen: big blocky 8-bit pixels.
    run: eyes(art(String.raw`
##      ##
###    ###
##########
##@####@##
 ########
  ##  ##`), 'r', '@'),
    scare: eyes(art(String.raw`
####            ####
######        ######
####################
####################
####@@@######@@@####
####@@@######@@@####
####################
  ######    ######
  ################
    ############
      ##    ##`), 'r', '@'),
  },
  dvf: {
    // Devil Freddy outside the entrance, holding up tonight's schedule.
    cam: eyes(art(String.raw`
 \/   \/
 (_)_(_)
 ( o o )   .-----.
  \_^_/    |=====|
  />=<\----|=====|
 /|   |    |=====|
  |___|    '-----'
  |   |`), 'r', 'o'),
  },
  heat: {
    scare: art(String.raw`
          .---.
          |   |
          | | |   120
          | | |
          | | |   110
          |###|
          |###|   100
          |###|
         /#####\
        |#######|
         \#####/
           '-'
   you passed out from the heat`),
  },
};

// ---------- accurate details ----------
// Black top hats and bow ties on the Freddys; Catrina's pink flowers and painted face.
for (const id of ['dkf', 'gif']) tint(SPRITES[id].win, '>=<_[]', 'x');
for (const look of Object.values(SPRITES.ctc)) { tint(look, '*', 'p'); tint(look, 'V^', 'o'); tint(look, '#', 'w'); }
// Jack-O Bonnie's flames (his ears and the ^ row) and burning teeth.
for (const look of Object.values(SPRITES.job)) { tint(look, '^', 'o'); tint(look, 'V', 'y'); }
// Dreadbear's bolts and stitches; the tractor-red on Vampire Helpy's fangs.
for (const look of Object.values(SPRITES.drb)) tint(look, '=', 'G');
for (const look of Object.values(SPRITES.vhp)) tint(look, 'v', 'w');
// Pumpkin Bonnie's stalk and his purple ears.
for (const look of [SPRITES.pkb.calm, SPRITES.pkb.awake, SPRITES.pkb.angry, SPRITES.pkb.out]) { tint(look, ')', 'g'); tint(look, '/\\', 'v'); }
// The jester's colours on the Jack in the Box.
tint(SPRITES.jib.box, '*', 'y'); tint(SPRITES.jib.box, '?', 'r'); tint(SPRITES.jib.box, 'O=', 'G');
tint(SPRITES.jib.popped, '^', 'y');
// Devil Freddy's horns and his schedule board.
tint(SPRITES.dvf.cam, '\\/', 'r'); region(SPRITES.dvf.cam, 2, 6, 'w', 10, 20);

// ---------- the office ----------
// The office is ONE wide room you look around by moving the mouse to the edges of the screen (on request:
// "like in Frickbears"): the left wall (a window and the left door), the front (desk, monitor, fan) and the
// right wall (the right door and a window), side by side in a picture PANO_W wide. You only see VIEW_W
// columns of it at a time; G.pan says which (0 = looking all the way left). Behind you is a separate
// picture of the back wall (Shift turns around). Everything is drawn BY CODE from pieces placed at
// [row, column], so nothing has to be counted by hand; render.js then draws whoever is there on top.
// It was made more compact on request (2026-12-31): each wall used to be a full 84 columns with lots of
// empty wall, so getting from one door to the other took a long pan. Now the walls are SIDE_W and the
// front FRONT_W wide, and the side walls' posters hang under their windows.
const VIEW_W = 84, VIEW_H = 20;
const SIDE_W = 58, FRONT_W = 64;
const PANO_W = SIDE_W * 2 + FRONT_W;
const PAN_MAX = PANO_W - VIEW_W;      // the furthest right you can look
// Where each part of the room starts in the wide picture.
const SECTION = { left: 0, front: SIDE_W, right: SIDE_W + FRONT_W };
// Where you look at the start of a night: the desk, right in the middle of the view.
const FRONT_PAN = SECTION.front + FRONT_W / 2 - VIEW_W / 2;
// The side walls: each has a window and a door. [first row, first column, last row, last column] of the
// INSIDE of the window and of the doorway (counted inside that wall's own part of the picture), the
// top-left corner of the poster on that wall (12 wide, 6 tall), and where the window's name goes.
const SIDE = {
  L: { win: [4, 2, 9, 31], door: [3, 37, 15, 54], poster: [11, 2], label: [11, 17] },
  R: { win: [4, 26, 9, 55], door: [3, 3, 15, 20], poster: [11, 44], label: [11, 28] },
};
// Where the four window visitors stand inside a window (columns from its left edge), so they never overlap.
const WIN_SLOT = { pgf: 0, gif: 8, dkf: 15, ctc: 23 };
// The posters on the front and back walls (top-left corners). Each poster is 12 wide and 6 tall.
const FRONT_POSTER = { frontL: [2, 1], frontR: [2, 51] };
const BACK_POSTER = [2, 6];
const POSTER_TEXT = {
  frontL: ['CORN MAZE', ' OPEN ALL', '  NIGHT!'], frontR: ['  LOST?', ' STAY IN', 'YOUR ROOM'],
  left: ['NO', 'RUNNING'], right: ['HAPPY', 'HARVEST'], back: [' PUMPKIN', '  PIE', ' $2.99'],
};
// Front: the monitor on the desk, the space under the desk, and the Plush Babies' spots there.
const MONITOR_BOX = [5, 22];          // the monitor's top-left corner (it's 20 wide, 8 tall)
const SCREEN_SPOT = [7, 25];          // the inside of its screen (14 wide, 3 tall)
const PLB_PLACE = {                   // where a Plush Baby sits at each of PLB_SPOTS (inside its part of the room)
  desk: [10, 10], under: [14, 29], back: [12, 66],
  winL: [6, SIDE.L.win[1] + 12], doorL: [11, SIDE.L.door[1] + 7],
  winR: [6, SIDE.R.win[1] + 12], doorR: [11, SIDE.R.door[1] + 7],
};
const FAN_SPOT = [9, 45];
const FAN_FRAMES = [[' .-. ', '(\\|/)', "('-')", '  |  '], [' .-. ', '(-+-)', "('-')", '  |  ']];
const JIB_SPOT = [8, 33];             // the Jack in the Box's box, on the back wall's floor

// The spots the flashlight can be aimed at (on request: "aim with the mouse"): [first row, first column,
// last row, last column] in the wide picture (or, for 'back', in the back wall's picture). Pointing the
// light anywhere inside one lights that whole spot: a window, a doorway, the top of the desk or under it.
const withFrame = ([r1, c1, r2, c2], dc) => [r1 - 1, c1 - 1 + dc, r2 + 1, c2 + 1 + dc];   // a box plus its frame, moved over
const LIGHT_SPOTS = {
  winL: withFrame(SIDE.L.win, SECTION.left), doorL: withFrame(SIDE.L.door, SECTION.left),
  desk: [9, SECTION.front + 3, 12, SECTION.front + 20], under: [14, SECTION.front + 22, 16, SECTION.front + 41],
  doorR: withFrame(SIDE.R.door, SECTION.right), winR: withFrame(SIDE.R.win, SECTION.right),
};
const BACK_LIGHT_SPOTS = { back: [10, 60, 16, 74] };
// Which of those spots a point (row r, column c) is in, or null.
const spotAt = (spots, r, c) => Object.keys(spots).find(id => {
  const [r1, c1, r2, c2] = spots[id];
  return r >= r1 && r <= r2 && c >= c1 && c <= c2;
}) || null;

// A poster frame (12 wide, 6 tall) with up to 3 lines of text.
function poster(g, r, c, lines, cls = 'poster') {
  write(g, r, c, '.----------.', cls);
  for (let i = 1; i <= 4; i++) write(g, r + i, c, '|' + ((lines[i - 1] || '').padEnd(10).slice(0, 10)) + '|', cls);
  write(g, r + 5, c, "'----------'", cls);
}
// The floor: two rows of tiles near the bottom.
function drawFloor(g) {
  const w = g[0].length;
  for (let r = 17; r <= 18; r++) {
    let floor = '';
    for (let c = 0; c < w; c++) floor += (Math.floor(c / 3) + r) % 2 ? '#' : ' ';
    write(g, r, 0, floor, 'floor');
  }
}

// FRONT: posters, the monitor on the desk, the fan, the space under the desk.
function frontGrid(fanOn, screenLines, screenCls) {
  const g = blank(FRONT_W, VIEW_H);
  write(g, 0, 0, '='.repeat(FRONT_W), 'wall');
  write(g, 1, 28, '\\_____/', 'lamp');
  for (const [id, [r, c]] of Object.entries(FRONT_POSTER)) poster(g, r, c, POSTER_TEXT[id]);
  // The monitor.
  const [mr, mc] = MONITOR_BOX;
  write(g, mr, mc, '.------------------.', 'room');
  write(g, mr + 1, mc, '| .--------------. |', 'room');
  for (let i = 2; i <= 4; i++) write(g, mr + i, mc, '| |              | |', 'room');
  write(g, mr + 5, mc, "| '--------------' |", 'room');
  write(g, mr + 6, mc, "'-------.  .-------'", 'room');
  write(g, mr + 7, mc + 6, '[________]', 'room');
  screenLines.forEach((line, i) => write(g, SCREEN_SPOT[0] + i, SCREEN_SPOT[1] + Math.floor((14 - line.length) / 2), line, screenCls));
  // The desk: its top, the two sets of drawers, and the dark gap under it in the middle.
  write(g, 13, 2, '[' + '='.repeat(58) + ']', 'desk');
  for (let r = 14; r <= 16; r++) {
    write(g, r, 2, '|' + (r === 15 ? '  [====]  [==]    ' : ' '.repeat(18)) + '|', 'desk');
    write(g, r, 42, '|' + (r === 15 ? '    [==]  [====]  ' : ' '.repeat(18)) + '|', 'desk');
  }
  write(g, 12, 4, 'c_|', 'room');             // a coffee cup
  write(g, 12, 53, '[] ::', 'room');          // clutter
  sprite(g, ...FAN_SPOT, FAN_FRAMES[fanOn ? Math.floor(performance.now() / 90) % 2 : 0], fanOn ? 'fan on' : 'fan');
  drawFloor(g);
  return g;
}

// A side wall: the window (corn outside, dark unless lit), the door (shut, or a doorway that's dark
// unless lit) and a poster.
function sideGrid(side, winLit, doorLit, shut) {
  const g = blank(SIDE_W, VIEW_H);
  const S = SIDE[side];
  write(g, 0, 0, '='.repeat(SIDE_W), 'wall');
  // The window.
  const [wr1, wc1, wr2, wc2] = S.win;
  write(g, wr1 - 1, wc1 - 1, '+' + '-'.repeat(wc2 - wc1 + 1) + '+', 'wood');
  write(g, wr2 + 1, wc1 - 1, '+' + '-'.repeat(wc2 - wc1 + 1) + '+', 'wood');
  for (let r = wr1; r <= wr2; r++) {
    write(g, r, wc1 - 1, '|', 'wood');
    write(g, r, wc2 + 1, '|', 'wood');
    if (winLit) for (let c = wc1; c <= wc2; c++) if (c % 3 === 0) write(g, r, c, r === wr1 ? 'Y' : '|', r === wr1 ? 'tassel lit' : 'corn lit');
  }
  write(g, ...S.label, side === 'L' ? 'LEFT WINDOW' : 'RIGHT WINDOW', 'dim');
  // The door: a frame, then either the shut door or the doorway.
  const [dr1, dc1, dr2, dc2] = S.door;
  write(g, dr1 - 1, dc1 - 1, '.' + '-'.repeat(dc2 - dc1 + 1) + '.', 'wood');
  for (let r = dr1; r <= dr2 + 1; r++) { write(g, r, dc1 - 1, '|', 'wood'); write(g, r, dc2 + 1, '|', 'wood'); }
  for (let r = dr1; r <= dr2 + 1; r++) for (let c = dc1; c <= dc2; c++) {
    if (shut) g[r][c] = { ch: (r - dr1) % 3 === 2 ? '-' : '=', cls: 'door' };
    else if (doorLit) g[r][c] = r > dr2 - 3 ? { ch: (c + r) % 2 ? '.' : ' ', cls: 'dirt lit' } : (c === dc1 || c === dc2) ? { ch: '|', cls: 'corn lit' } : g[r][c];
  }
  write(g, dr1 - 2, dc1 + 2, side === 'L' ? 'LEFT DOOR (A)' : 'RIGHT DOOR (D)', shut ? 'door' : 'dim');
  if (shut) write(g, dr1 + 6, dc1 + 5, '[ SHUT ]', 'door');
  // The poster, hanging under the window.
  poster(g, ...S.poster, POSTER_TEXT[side === 'L' ? 'left' : 'right'].map(l => ' ' + l));
  drawFloor(g);
  return g;
}

// The wide office: the three parts pasted side by side, with a corner line where the walls meet.
function panoGrid(left, front, right) {
  const g = blank(PANO_W, VIEW_H);
  for (const [part, c0] of [[left, SECTION.left], [front, SECTION.front], [right, SECTION.right]]) {
    part.forEach((row, r) => row.forEach((cell, c) => { g[r][c0 + c] = cell; }));
  }
  for (const c of [SECTION.front - 1, SECTION.right]) for (let r = 1; r <= 16; r++) write(g, r, c, '|', 'wall1');
  drawFloor(g);   // once across the whole room, so the tiles don't restart where the walls meet
  return g;
}
// The VIEW_W columns of a wide picture starting at column c0: the part of the room you're looking at.
const cropGrid = (g, c0) => g.map(row => row.slice(c0, c0 + VIEW_W));

// The back wall: a poster, shelves of junk, and the Jack in the Box on the floor.
function backGrid() {
  const g = blank(VIEW_W, VIEW_H);
  write(g, 0, 0, '='.repeat(VIEW_W), 'wall');
  poster(g, ...BACK_POSTER, POSTER_TEXT.back);
  write(g, 3, 58, '|=================|', 'wood');
  write(g, 4, 58, '| [box]  o  [===] |', 'room');
  write(g, 5, 58, '|=================|', 'wood');
  write(g, 6, 58, '| ::  [==]  (o) ~ |', 'room');
  write(g, 7, 58, '|=================|', 'wood');
  write(g, 2, 21, 'Y  Y  Y', 'tassel');      // a bundle of dried corn on the wall
  write(g, 3, 21, '|\\ | /|', 'corn');
  write(g, 4, 22, '\\|||/', 'corn');
  drawFloor(g);
  return g;
}
