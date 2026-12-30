/* =====================================================================
   art.js: the ASCII pictures, and the tools that draw them.

   How drawing works in this game:
   A picture is a GRID: a list of rows, each row a list of cells.
   Each cell is one character plus an optional CSS class for its color:
       { ch: 'O', cls: 'c-bon' }
   We build a grid from plain text, draw characters into it (Toy Bonnie in
   the hallway, Mangle in a vent...), then turn the grid into HTML with
   toHtml() and drop it into a <pre> block on the page.

   Like ASCII FNAF: Line 2, this game uses a small font (on request), so
   the pictures are big and detailed in the same space: the office is
   56 characters wide and 20 tall, a camera picture 60 by 16.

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
// one part of a drawing, like a hat, a bow tie or a bib, on top of the mask it already has.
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
  tfr: [' [_] ', '(o^o)', ' >=< '],        // Toy Freddy: shiny, rosy cheeks, black hat and bow tie
  tbn: ['/\\ /\\', '(o o)', ' >w< '],      // Toy Bonnie: bright blue, green eyes, red bow tie
  pup: [' .-. ', '(O O)', ' \\_/ '],       // the Puppet: white mask, purple tear lines
  tch: [' \\|/ ', '(o>o)', '|LET|'],       // Toy Chica: yellow, pink cheeks, LET'S PARTY bib
  bb: [' -+- ', '(o o)', '/HI!\\'],        // Balloon Boy: propeller cap, striped shirt
  wfr: [' [_] ', '(o *)', ' >v< '],        // Withered Freddy: torn, an eye missing
  mng: ['_/\\_ ', '(o -0)', '\\/\\/'],     // Mangle: white and pink, two heads
  wfx: ['/\\_/\\', '(@ x)', ' \\v/J'],     // Withered Foxy: an eye patch, a hook
  wch: [' \\|/ ', '(o o)', '|>V<|'],       // Withered Chica: no hands, jaw hanging open
  gtf: [' [_] ', '(. .)', ' >=< '],        // Golden Toy Freddy: gold, empty eyes
  en2: [' .-. ', '(O O)', ' ### '],        // Endo-02: a bare metal skull
  jj: [' -+- ', '(o o)', '/JJ!\\'],        // JJ: like BB, purple
  wbn: ['|\\ /|', '[* o]', ' vvv '],       // Withered Bonnie: no face, one red glint
  sfr: [' [_] ', '(O O)', ' >=< '],        // Shadow Freddy: purple-black, white eyes
  mmm: [' o o ', '(o_o)', ' ### '],        // Mini Music Man: tiny, cymbals
  sbb: [' -+- ', '(O O)', '/ ? \\'],       // Shadow BB: black, white eyes
  wgf: [' [_] ', '(. .)', ' >v< '],        // Withered Golden Freddy: gold, torn, empty eyes
  rwq: ['/\\ /\\', '(O O)', ' VVV '],      // RWQFSFASXC (Shadow Bonnie): black, white eyes and grin
};
// Which line of the icon is the face (the middle one for everyone).
const FACE_ROW = {};
// The icons' accent masks (same idea as the drawings' masks: one letter per character).
const ICON_ACCENTS = {
  tfr: [' xxx', ' b^b', ' xxx'], tbn: ['', ' g g', ' rrr'], pup: ['', ' w w', ' vvv'], tch: ['', ' coc', 'wwwww'],
  bb: [' rrr', ' b b', ' rrr'], wfr: ['', ' c r'], mng: [' pp', ' w  w'], wfx: ['', ' y x', '    G'],
  wch: ['', ' c c', ' coc'], gtf: [' xxx', ' x x', ' xxx'], en2: ['', ' r r'], jj: [' rrr', ' b b', ' rrr'],
  wbn: ['', ' r'], sfr: ['', ' w w'], mmm: [' k k', ' w w'], sbb: ['', ' w w'], wgf: [' xxx', ' x x'], rwq: ['', ' w w', ' www'],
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

// ---------- camera rooms ----------
// A camera picture is 60 wide and 16 tall: a border around 58 x 14 of room.
const CAM_W = 60, CAM_H = 16;
const art = s => s.split('\n').slice(1);   // a drawing written on its own lines: drop the first empty line

// The rooms are drawn by hand: up to 14 lines of 58 characters (frame() adds the border).
const ROOM_ART = {
  party1: String.raw`
 ~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~
   .---------.                              .---------.
   | PARTY 1 |                              |  :) :D  |
   '---------'                              '---------'


      /\     /\     /\     /\     /\     /\     /\
   __[__]___[__]___[__]___[__]___[__]___[__]___[__]__
   |________________________________________________|
     ||                                          ||
                                                      `,
  party2: String.raw`
 ~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~
   .---------.                              .---------.
   | PARTY 2 |                              |  ^_^ o  |
   '---------'                              '---------'


      /\     /\     /\     /\     /\     /\     /\
   __[__]___[__]___[__]___[__]___[__]___[__]___[__]__
   |________________________________________________|
     ||                                          ||
                                                      `,
  party3: String.raw`
 ~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~
      .--------------.                  .---------.
      | LET'S PARTY! |                  | PARTY 3 |
      '--------------'                  '---------'



   /\    /\    /\    /\    /\    /\    /\    /\
 _[__]__[__]__[__]__[__]__[__]__[__]__[__]__[__]_______
 |____________________________________________________|
   ||                                              ||
                                                      `,
  party4: String.raw`
 ~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~
   .---------.         .---------------.
   | PARTY 4 |         |  CELEBRATE!   |
   '---------'         '---------------'



   /\    /\    /\    /\    /\    /\    /\    /\
 _[__]__[__]__[__]__[__]__[__]__[__]__[__]__[__]_______
 |____________________________________________________|
   ||                                              ||
                                                      `,
  main: String.raw`
 ======================================================
  |    .------.                          .------.    |
  |    | EXIT |                          | RULES|    |
  |    '------'                          '------'    |
  |                                                  |
  |        .---------------------------------.       |
  |        |  ==> PARTY ROOMS / YOUR OFFICE  |       |
  |        '---------------------------------'       |
  |                                                  |
 ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##
   ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##
 ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##`,
  parts: String.raw`
 ======================================================
  | [ ] [ ] [ ] |     PARTS & SERVICE      | [ ] [ ] |
  |_____________|                          |_________|
  | [ ] [ ] [ ] |                          | [ ] [ ] |
  |_____________|                          |_________|




 ______________________________________________________
 |  ..  ..  ..  ..  ..  ..  ..  ..  ..  ..  ..  ..  .|
 |____________________________________________________|`,
  stage: String.raw`
  *   .    *    *  SHOW STAGE  *    *    .    *   .   *
   .-------------------------------------------------.
   |  *     .     *     .     *     .     *     .  * |
   |                                                 |
   |                                                 |
   |                                                 |
   |                                                 |
   |                                                 |
   |_________________________________________________|
  /___________________________________________________\
 |_____________________________________________________|
    ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~`,
  game: String.raw`
 ======================================================
   .------.  .------.               .------.  .------.
   |[====]|  |[====]|   GAME AREA   |[====]|  |[====]|
   | :::: |  | :::: |               | :::: |  | :::: |
   |  ()  |  |  ()  |               |  ()  |  |  ()  |
   |______|  |______|               |______|  |______|



 ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##
   ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##
 ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##`,
  prize: String.raw`
 ======================================================
     .------------.                .------------.
     |   PRIZES   |                |  * * * *   |
     '------------'                '------------'
    [==] [==] [==]                  [==] [==] [==]



 ______________________________________________________
 |____________________________________________________|`,
  kids: String.raw`
 ~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~
     .--------------.
     |  KID'S COVE  |
     '--------------'
                                        o   o    o
                                       \|/ \|/  \|/
                                        |   |    |


 ::::::::::::::::::::::::::::::::::::::::::::::::::::::
  ()    ()    ()    ()    ()    ()    ()    ()    ()
 ::::::::::::::::::::::::::::::::::::::::::::::::::::::`,
};
// Colors for parts of the hand-drawn rooms: [first row, first column, last row, last column, class].
const ROOM_TINTS = {
  party1: [[1, 1, 1, 58, 'streamer'], [2, 3, 4, 13, 'poster'], [2, 44, 4, 54, 'drawing'], [7, 1, 8, 58, 'hat']],
  party2: [[1, 1, 1, 58, 'streamer'], [2, 3, 4, 13, 'poster'], [2, 44, 4, 54, 'drawing'], [7, 1, 8, 58, 'hat']],
  party3: [[1, 1, 1, 58, 'streamer'], [2, 6, 4, 21, 'poster'], [2, 40, 4, 50, 'poster'], [8, 1, 9, 58, 'hat']],
  party4: [[1, 1, 1, 58, 'streamer'], [2, 3, 4, 13, 'poster'], [2, 23, 4, 39, 'poster'], [8, 1, 9, 58, 'hat']],
  main: [[2, 7, 4, 14, 'exit'], [2, 42, 4, 49, 'poster'], [6, 11, 8, 45, 'sign'], [10, 1, 12, 58, 'floor']],
  parts: [[2, 20, 2, 43, 'sign'], [11, 1, 13, 58, 'room']],
  stage: [[1, 1, 1, 58, 'star'], [3, 4, 3, 54, 'star'], [12, 1, 12, 58, 'streamer']],
  game: [[3, 4, 5, 9, 'screen'], [3, 14, 5, 19, 'screen'], [3, 36, 5, 41, 'screen'], [3, 46, 5, 51, 'screen'], [3, 23, 3, 33, 'sign'], [10, 1, 12, 58, 'floor']],
  prize: [[2, 6, 4, 19, 'poster'], [2, 38, 4, 51, 'star'], [5, 4, 5, 55, 'hat']],
  kids: [[1, 1, 1, 58, 'streamer'], [2, 6, 4, 21, 'poster'], [5, 40, 7, 50, 'balloon'], [10, 1, 12, 58, 'floor']],
};
// The camera picture of a room, with its colors, before anyone is drawn into it.
function roomGrid(room) {
  const g = grid(frame(art(ROOM_ART[room]).concat(Array(14).fill('')).slice(0, CAM_H - 2), CAM_W - 2), CAM_W, 'room');
  for (const [r1, c1, r2, c2, cls] of ROOM_TINTS[room] || []) paint(g, r1, c1, r2, c2, cls);
  return g;
}

// The vent cameras (CAM 5 and 6) are MAPS of a vent, drawn by code: VENT_STEPS boxes from the far end
// to the opening into your office, with who is in each (their face), and the vent cover's state.
// VENT_BOXES holds each section's [row, column]; the duct zigzags down toward your office.
const VENT_BOXES = [[2, 6], [5, 18], [8, 30], [11, 42]];
const VENT_FACE = { tch: '(o>o)', mng: '(o-0)', en2: '(O O)' };
function ventGrid(side, cover, who) {
  const g = grid(frame(Array(CAM_H - 2).fill(''), CAM_W - 2), CAM_W, 'room');
  write(g, 1, 3, (side === 'L' ? 'LEFT' : 'RIGHT') + ' AIR VENT', 'dim');
  VENT_BOXES.forEach(([r, c], i) => {
    write(g, r, c, i === VENT_STEPS - 1 ? '[ OPENING ]' : `[ SECT. ${i + 1} ]`);
    if (i < VENT_STEPS - 1) for (let k = 1; k <= 2; k++) write(g, r + k, c + 5 + k * 3, '\\', 'pipe');
  });
  const [lr, lc] = VENT_BOXES[VENT_STEPS - 1];
  write(g, lr + 2, lc, cover ? '[= COVER: ON =]' : '[  cover: off ]', cover ? 'door' : 'dim');
  write(g, lr, lc + 11, '-> YOU', 'sign');
  // Who's in each section: their face, above its box.
  for (const [id, step] of who) {
    const [r, c] = VENT_BOXES[step];
    write(g, r - 1, c + 3, VENT_FACE[id], 'c-' + id + (step === VENT_STEPS - 1 ? ' blink' : ''));
  }
  return g;
}

// Where everyone stands on the cameras, as [row, column] of their drawing's top-left corner.
// Toy Freddy, Toy Bonnie and Toy Chica on the stage; the withered ones in Parts & Service (and wherever
// Withered Freddy and Chica walk to); Mangle in Kid's Cove; BB and JJ in the game area.
const CAM_SPOTS = {
  stage: { tbn: [4, 10], tfr: [4, 25], tch: [4, 40] },
  parts: { wbn: [5, 4], wfx: [5, 16], wfr: [5, 30], wch: [5, 44] },
  kids: { mng: [5, 20] },
  game: { bb: [8, 22], jj: [8, 32] },
};
// Where Withered Freddy and Withered Chica stand in each room they walk through.
const WALK_SPOTS = {
  main: { wfr: [5, 14], wch: [5, 36] }, party1: { wfr: [4, 16], wch: [4, 34] }, party2: { wfr: [4, 16], wch: [4, 34] },
  party3: { wfr: [5, 22], wch: [5, 34] }, party4: { wfr: [5, 18], wch: [5, 34] }, parts: { wfr: [5, 30], wch: [5, 44] },
  stage: { wfr: [4, 16], wch: [4, 34] }, game: { wfr: [5, 16], wch: [5, 34] }, prize: { wfr: [5, 16], wch: [5, 34] },
  kids: { wfr: [5, 4], wch: [5, 48] },
};
const MMM_SPOT = [11, 2];      // Mini Music Man, peeking in at the bottom left of every camera while he follows you
const BOX_SPOT = [6, 24];      // the music box on CAM 11

// ---------- the characters' drawings ----------
// Each character has some of: `cam` (on a camera), `hall` (in the hallway), `vent` (at a vent opening),
// `desk` (under the desk), `office` (in your office) and `scare` (the jumpscare, shown big).
// eyes() adds the eye color.
const FREDDY_CAM = String.raw`
 _ ___ _
(_)|_|(_)
 ( o o )
  \_^_/
  />=<\ `;
const FREDDY_HALL = String.raw`
   _____
  |_____|
 _|_____|_
(_)     (_)
 / o   o \
|    ^    |
|  |vvv|  |
 \  '-'  /
  />=<\ `;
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
const SLUMPED = String.raw`
       ___
     _|___|_
 (_)         (_)
 /   .     .   \
 |      ^      |
 |    |vvv|    |
 \_____________/
 /_____>=<_____\
 |             |
 |_____________|`;
const SPRITES = {
  tfr: {
    cam: eyes(art(FREDDY_CAM.replace('( o o )', '(@o o@)')), 'b', 'o'),
    hall: eyes(art(FREDDY_HALL.replace('/ o   o \\', '/@o   o@\\')), 'b', 'o'),
    scare: eyes(art(FREDDY_SCARE.replace('|  O   O  |', '| @O   O@ |')), 'b'),
  },
  tbn: {
    cam: eyes(art(String.raw`
 /\ /\
 \ \/ /
( o o )
 \_w_/
 />=<\ `), 'g', 'o'),
    hall: eyes(art(String.raw`
  /\    /\
  \ \  / /
   \ \/ /
  /      \
 |  O  O  |
 | @ ww @ |
  \______/
   />==<\ `), 'g'),
    scare: eyes(art(String.raw`
     /\         /\
    /  \       /  \
    |   \_____/   |
    /             \
   |   (O)   (O)   |
   |  @    w    @  |
   |    \_____/    |
    \             /
     '-----------'
         >==<`), 'g'),
  },
  pup: {
    scare: eyes(art(String.raw`
        .-----------.
       /             \
      |   (O)   (O)   |
      |    |     |    |
      |    |     |    |
      |  @    ^    @  |
      |    \_____/    |
       \             /
        '-----------'
          /|     |\ `), 'w'),
  },
  tch: {
    cam: eyes(art(String.raw`
  \ | /
 .-----.
( o   o )
 \  V  /
 |PARTY|`), 'c', 'o'),
    vent: eyes(art(String.raw`
   \|/
 .-----.
( O   O )
 \  V  /
 |PARTY|`), 'c'),
    scare: eyes(art(String.raw`
        \  |  /
      .---------.
     /  O     O  \
    | @   /^\   @ |
    |    |vvv|    |
    |     \_/     |
     \  _____  /
      '-------'
    |LET'S PARTY!|
    '------------'`), 'c'),
  },
  bb: {
    cam: eyes(art(String.raw`
  -+-
 (o o)
 /HI!\ `), 'b', 'o'),
    desk: eyes(art(String.raw`
  -+-
 (o o)
 /###\ `), 'b', 'o'),
    scare: eyes(art(String.raw`
          ---+---
        .---------.
       /  O     O  \
      |      ^      |
      |  \_______/  |
       \           /
     .--'---------'--.
     |  H  E  L  L  O |
     '----------------'`), 'b'),
  },
  wfr: {
    cam: eyes(art(FREDDY_CAM.replace('( o o )', '( o * )').replace('(_)|_|(_)', '(_)|_|( )')), 'c', 'o*'),
    hall: eyes(art(FREDDY_HALL.replace('/ o   o \\', '/ o   * \\').replace('(_)     (_)', '(_)     ( )')), 'c', 'o*'),
    scare: eyes(art(FREDDY_SCARE.replace('|  O   O  |', '|  O   *  |').replace('(   )   _______   (   )', '(   )   _______   ( x )')), 'c'),
  },
  mng: {
    cam: eyes(art(String.raw`
 _/\_  .o
(o -0)/ |
 \/\/\/\/`), 'w', 'o0'),
    vent: eyes(art(String.raw`
 _/\_  .o
(O -0)/ |
 \/\/\/\/`), 'w', 'O0'),
    // Hanging upside down from your ceiling.
    office: eyes(art(String.raw`
  |  |
  |  |
 /\/\/\
(0- O)
 \/\/
  ''`), 'w', 'O0'),
    scare: eyes(art(String.raw`
          _/\_
    .o   /    \   0.
    | \_( O  -0)_/ |
    |   /\/\/\/\   |
     \_/ |    | \_/
      ~~ |/\/\| ~~
         '----'
    ~  ~  krrzzt  ~  ~`), 'w', 'O0'),
  },
  wfx: {
    cam: eyes(art(String.raw`
 /\_/\
(@   x)
 \ v /|
 |\/\/| J`), 'y', '@'),
    // In the hallway: far away, halfway, and right in front of you.
    hall1: eyes(art(String.raw`
 /\ /\
(@  x)`), 'y', '@'),
    hall2: eyes(art(String.raw`
  /\_/\
 (@   x)
  \ vv/
   | |J`), 'y', '@'),
    hall3: eyes(art(String.raw`
  /\     /\
 /  \___/  \
|  @     x  |
|   \/\/\/  |
 \  /\/\/\ /
  '-------'
     |  |   J`), 'y', '@'),
    scare: eyes(art(String.raw`
   /\               /\
  /  \_____________/  \
  |                   |
  |   ( @ )   [ x ]   |
  |         /\        |
  |   |\/\/\/\/\/\|   |
   \  |/\/\/\/\/\/|  /
J__ \_____________/`), 'y', '@'),
  },
  wch: {
    cam: eyes(art(String.raw`
  \ | /
 .-----.
( o   o )
 \ /V\ /
 | \_/ |`), 'c', 'o'),
    hall: eyes(art(String.raw`
   \ | /
  .-----.
 / O   O \
|   /^\   |
|  |   |  |
|   \_/   |
 \_______/
  |     |`), 'c'),
    scare: eyes(art(String.raw`
        \  |  /
      .---------.
     /  O     O  \
    |     /^\     |
    |    |vvv|    |
    |    |   |    |
    |    |^^^|    |
     \    \_/    /
      '---------'`), 'c'),
  },
  gtf: {
    office: art(SLUMPED.replace('/   .     .   \\', '/ @ .     . @ \\')),
  },
  en2: {
    vent: eyes(art(String.raw`
 .-----.
( O   O )
 |#####|`), 'r'),
    scare: eyes(art(String.raw`
       .--------------.
      /                \
     |   (O)      (O)   |
     |                  |
     |     .------.     |
     |    |########|    |
     |    |########|    |
      \    '------'    /
       '--.--------.--'
          |=|====|=|
          |=|====|=|`), 'r'),
  },
  jj: {
    cam: eyes(art(String.raw`
  -+-
 (o o)
 /JJ!\ `), 'b', 'o'),
    desk: eyes(art(String.raw`
  -+-
 (o o)
 /###\ `), 'b', 'o'),
    scare: eyes(art(String.raw`
          ---+---
        .---------.
       /  O     O  \
      |      ^      |
      |  \_______/  |
       \           /
     .--'---------'--.
     |   H  I  !  !   |
     '----------------'`), 'b'),
  },
  wbn: {
    cam: eyes(art(String.raw`
|\  /|
| \/ |
[ *  ]
 \vvv/
 /  ~\ `), 'r', '*'),
    office: eyes(art(String.raw`
  |\      /|
  | \    / |
  |  \  /  |
 /    \/    \
|  .------.  |
|  | *    |  |
|  |  __  |  |
|  '------'  |
 \  vvvvvv  /
  \________/
   /|>==<|~\ `), 'r', '*'),
    scare: eyes(art(String.raw`
     |\             /|
     | \           / |
     |  \         /  |
     |   \_______/   |
    /                 \
   |   .-----------.   |
   |   |  *        |   |
   |   |    ___    |   |
   |   '-----------'   |
    \   vvvvvvvvvvv   /
     \_______________/
          >===<`), 'r', '*'),
  },
  sfr: {
    office: eyes(art(String.raw`
   _____
  |_____|
 _|_____|_
(_) O O (_)
 \   ^   /
  \_____/
  /|   |\ `), 'w'),
    scare: eyes(art(FREDDY_SCARE), 'w'),
  },
  mmm: {
    cam: eyes(art(String.raw`
o o
(o_o)
 ###`), 'w', 'o'),
    scare: eyes(art(String.raw`
     O                 O
    /|\    .-------.  /|\
     |    /  O   O  \  |
     |   |     ^     | |
      \  |  \_____/  |/
       \  \_________/
        \__|#######|
           |#######|
          CLANG! CLANG!`), 'w'),
  },
  sbb: {
    scare: eyes(art(String.raw`
          ---+---
        .---------.
       /  O     O  \
      |      ^      |
      |  \/\/\/\/\  |
       \           /
     .--'---------'--.
     |   ? ? ? ? ?    |
     '----------------'`), 'w'),
  },
  wgf: {
    office: art(SLUMPED),
  },
  // RWQFSFASXC is Shadow Bonnie's official name (owner): a black Toy Bonnie shape with small white eyes
  // and a white, toothy grin. He stands in your office while his name is up.
  rwq: {
    office: eyes(art(String.raw`
  /\      /\
  \ \    / /
   \ \__/ /
   /      \
  | (O)(O) |
  | VVVVVV |
  | ^^^^^^ |
   \______/
    /|  |\
   / |  | \ `), 'w'),
    scare: eyes(art(String.raw`
     /\               /\
    /  \             /  \
    \   \           /   /
     \   \_________/   /
     /                 \
    |    (O)     (O)    |
    |                   |
    |   VVVVVVVVVVVVV   |
    |   ^^^^^^^^^^^^^   |
     \_________________/
        R W Q F S F A S X C`), 'w'),
  },
};
// Golden Toy Freddy and Withered Golden Freddy's jumpscares come from the Freddy one, with empty eyes.
SPRITES.gtf.scare = eyes(art(FREDDY_SCARE.replace('|  O   O  |', '| @.   .@ |')), 'x', '.');
SPRITES.wgf.scare = eyes(art(FREDDY_SCARE.replace('|  O   O  |', '|  .   .  |').replace('(   )   _______   (   )', '(   )   _______   ( x )')), 'x', '.');

// ---------- accurate details ----------
// Black top hats and bow ties on all the Freddys (Shadow Freddy is black already).
for (const id of ['tfr', 'wfr']) {
  for (const k of ['cam', 'hall']) tint(SPRITES[id][k], '>=<_|', 'x');
}
for (const id of ['tfr', 'wfr', 'gtf', 'wgf']) { region(SPRITES[id].scare, 0, 2, 'x', 7, 19); tint(SPRITES[id].scare, '>=<', 'x'); }
region(SPRITES.gtf.office, 0, 1, 'x', 5, 11);
region(SPRITES.wgf.office, 0, 1, 'x', 5, 11);
// Rosy cheeks (the @s on the toys).
for (const id of ['tfr', 'tbn', 'tch']) for (const look of Object.values(SPRITES[id])) tint(look, '@', 'p');
tint(SPRITES.gtf.office, '@', 'p');
tint(SPRITES.gtf.scare, '@', 'p');
// Toy Bonnie's red bow tie; Toy Chica's orange beak and white bib.
for (const look of Object.values(SPRITES.tbn)) tint(look, '>=<', 'r');
for (const look of Object.values(SPRITES.tch)) { tint(look, 'V^', 'o'); }
region(SPRITES.tch.cam, 4, 4, 'w');
region(SPRITES.tch.vent, 4, 4, 'w');
region(SPRITES.tch.scare, 8, 9, 'w');
// BB's and JJ's red propeller caps and striped shirts.
for (const id of ['bb', 'jj']) for (const look of Object.values(SPRITES[id])) { region(look, 0, 0, 'r'); tint(look, '#', 'r'); }
// Withered Foxy's steel hook; the Puppet's purple tear lines.
for (const look of Object.values(SPRITES.wfx)) tint(look, 'J', 'G');
tint(SPRITES.pup.scare, '|', 'v');
// Mangle's pink snout and cheeks.
for (const look of Object.values(SPRITES.mng)) tint(look, '/\\', 'p');
// Withered Bonnie's red bow tie and grey wires; Mini Music Man's gold cymbals.
for (const look of Object.values(SPRITES.wbn)) { tint(look, '>=<', 'r'); tint(look, '~', 'G'); }
region(SPRITES.mmm.cam, 0, 0, 'k');
// Everyone's teeth (v, V, A and ^ rows on the big drawings) are off-white.
for (const id of ['tfr', 'wfr', 'gtf', 'wgf', 'wch', 'sfr']) tint(SPRITES[id].scare, 'v^', 'w');
// Shadow Bonnie's (RWQFSFASXC's) grin: white teeth on the black body.
for (const look of Object.values(SPRITES.rwq)) tint(look, 'V^', 'w');

// ---------- the office ----------
// The middle of the office: 56 wide and 20 tall, drawn BY CODE from pieces placed at [row, column], so
// nothing has to be counted by hand. The dark hallway in the middle (the light shows who's in it), the
// walls with posters, the desk with its fan, and the space under the desk (Balloon Boy and JJ).
// Everyone else is drawn on top. The two vent openings are the pictures on each side (ventPicture).
const OFFICE_W = 56, OFFICE_H = 20;
const HALL_BOX = [1, 17, 10, 38];   // the hallway: rows 1-10, columns 17-38 (aim the light inside it)
const DESK_SPOT = [16, 24];         // under the desk: where Balloon Boy and JJ sit
const SHADOW_SPOTS = [[2, 3], [2, 43], [10, 2], [10, 45]];   // Shadow Freddy's hiding places
const OFFICE_SPOT = [3, 21];        // Withered Bonnie, standing right in front of you
const GOLDEN_SPOT = [6, 20];        // the golden ones, slumped in front of the desk
const MANGLE_SPOT = [0, 40];        // Mangle, hanging from the ceiling on the right
const RWQ_SPOT = [1, 3];            // RWQFSFASXC (Shadow Bonnie), standing by the left wall while his name is up
const OFFICE_PIECES = [
  // [row, column, text, class]
  [0, 0, '='.repeat(OFFICE_W), 'wall'],
  [2, 3, '.---------.', 'poster'],
  [3, 3, '|CELEBRATE|', 'poster'],
  [4, 3, '| (o)(o)  |', 'poster'],
  [5, 3, "'---------'", 'poster'],
  [2, 42, '.--------.', 'drawing'],
  [3, 42, '| :) ^^  |', 'drawing'],
  [4, 42, '| /|\\ \\o/|', 'drawing'],
  [5, 42, "'--------'", 'drawing'],
  [7, 2, '~ - ~ - ~ - ~', 'streamer'],
  [7, 41, '~ - ~ - ~ - ~', 'streamer'],
  [12, 0, '_'.repeat(OFFICE_W), 'room'],
  [13, 0, '|' + ' '.repeat(OFFICE_W - 2) + '|', 'room'],
  [14, 0, '|_______________|' + ' '.repeat(22) + '|_______________|', 'room'],
  [15, 16, '|', 'room'], [16, 16, '|', 'room'], [17, 16, '|', 'room'],
  [15, 39, '|', 'room'], [16, 39, '|', 'room'], [17, 39, '|', 'room'],
  [13, 4, '[ ] [] ::', 'room'],          // clutter on the desk
  [13, 34, '.-. cups', 'room'],
];
for (let r = 18; r <= 19; r++) {
  let floor = '';
  for (let c = 0; c < OFFICE_W; c++) floor += (Math.floor(c / 3) + r) % 2 ? '#' : ' ';
  OFFICE_PIECES.push([r, 0, floor, 'floor']);
}
const FAN_SPOT = [9, 45];           // the desk fan (just for looks: FNAF 2's office has one)
const FAN_FRAMES = [[' .-. ', '(\\|/)', "('-')", '  |  '], [' .-. ', '(-+-)', "('-')", '  |  ']];

// The hallway's walls and far end, drawn into the office picture. `lit`: is a light shining down it?
function drawHall(g, lit) {
  const [r1, c1, r2, c2] = HALL_BOX;
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) g[r][c] = { ch: ' ', cls: '' };
    write(g, r, c1, '|', 'wall1');
    write(g, r, c2, '|', 'wall1');
  }
  if (!lit) return;
  // In the light: the tiled floor narrowing into the distance, and a far doorway.
  for (let r = r1 + 6; r <= r2; r++) for (let c = c1 + 1; c < c2; c++) if ((Math.floor(c / 2) + r) % 2) g[r][c] = { ch: ':', cls: 'floor lit' };
  write(g, r1, c1 + 7, '.------.', 'wall2 lit');
  write(g, r1 + 1, c1 + 7, '|      |', 'wall2 lit');
  write(g, r1 + 2, c1 + 7, '|      |', 'wall2 lit');
  for (let r = r1; r <= r2; r++) { write(g, r, c1 + 1, ':', 'wall2 lit'); write(g, r, c2 - 1, ':', 'wall2 lit'); }
}

// The office for this moment, as a grid (without the visitors: render.js adds those).
function officeGrid(hallIsLit) {
  const g = blank(OFFICE_W, OFFICE_H);
  for (const [r, c, text, cls] of OFFICE_PIECES) write(g, r, c, text, cls);
  for (let r = 1; r <= 11; r++) { write(g, r, 0, '||', 'wall1'); write(g, r, OFFICE_W - 2, '||', 'wall1'); }
  drawHall(g, hallIsLit);
  sprite(g, ...FAN_SPOT, FAN_FRAMES[Math.floor(performance.now() / 120) % 2], 'fan');
  return g;
}

// One side of the office with its air vent: 14 wide and 20 tall. The vent opening is dark unless its
// light is on; then you see whoever is in it. The vent cover, if it's over this vent, shows as a shutter.
const VENT_W = 14, VENT_H = 20, VENT_OPEN = [9, 2, 15, 11];   // the opening: rows 9-15, columns 2-11
function ventPicture(side, lit, covered, who) {
  const g = blank(VENT_W, VENT_H);
  for (let r = 0; r < VENT_H; r++) write(g, r, side === 'L' ? VENT_W - 1 : 0, '|', 'wall1');
  write(g, 0, 0, '='.repeat(VENT_W), 'wall');
  write(g, 2, 2, side === 'L' ? 'LEFT VENT' : 'RIGHT VENT', 'dim');
  const [r1, c1, r2, c2] = VENT_OPEN;
  write(g, r1 - 1, c1 - 1, '.' + '-'.repeat(c2 - c1 + 1) + '.', 'room');
  write(g, r2 + 1, c1 - 1, "'" + '-'.repeat(c2 - c1 + 1) + "'", 'room');
  for (let r = r1; r <= r2; r++) {
    write(g, r, c1 - 1, '|', 'room');
    write(g, r, c2 + 1, '|', 'room');
    for (let c = c1; c <= c2; c++) {
      if (covered) g[r][c] = { ch: (r - r1) % 3 === 2 ? '-' : '=', cls: 'door' };
      else g[r][c] = { ch: lit ? (c % 2 ? '#' : ' ') : ' ', cls: lit ? 'grate lit' : '' };
    }
  }
  if (!covered && lit && who) sprite(g, r1 + 1, c1, SPRITES[who].vent, 'c-' + who);
  for (let r = 17; r <= 19; r++) for (let c = 1; c < VENT_W - 1; c++) if ((Math.floor(c / 3) + r) % 2) g[r][c] = { ch: '#', cls: 'floor' };
  return g;
}
