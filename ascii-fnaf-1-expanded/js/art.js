/* =====================================================================
   art.js: the ASCII pictures, and the tools that draw them.

   How drawing works in this game:
   A picture is a GRID: a list of rows, each row a list of cells.
   Each cell is one character plus an optional CSS class for its color:
       { ch: 'O', cls: 'c-bon' }
   We build a grid from plain text, draw characters into it (Bonnie in
   the hall, Cupcake on a shelf...), then turn the grid into HTML with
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
  bon: ['/\\ /\\', '(o o)', ' >w< '],      // Bonnie: tall ears, red eyes, a red bow tie
  chi: [' \\|/ ', '(o>o)', '|EAT|'],       // Chica: feathers, orange beak, LET'S EAT bib
  phg: [' ___ ', '[(o)]', '|___|'],        // Phone Guy: the phone on your desk
  fre: [' [_] ', '(o^o)', ' >=< '],        // Freddy: black top hat and bow tie
  hbn: ['/\\ /\\', '(O O)', ' ??? '],      // Hallucination Bonnie: hollow, see-through
  fox: ['/\\_/\\', '(@ @)', ' \\v/J'],     // Foxy: yellow eyes, a hook
  end: [' .-. ', '(O O)', ' ### '],        // Endo-01: a bare metal skull
  cup: [' ,^, ', '(o.o)', '\\===/'],       // Cupcake: pink frosting, a candle
  dfx: ['/\\_/\\', '(O O)', ' \\v/J'],     // Dark Foxy: like Foxy, darker, hollow white eyes
  sug: ['/\\_/\\', '(o.o)', ' >^< '],      // Sugar: an orange cat
  gol: [' [_] ', '(. .)', ' >=< '],        // Golden Freddy: gold, dark empty eyes
  pfr: [' [_] ', '(O^O)', ' >=< '],        // Purple Freddy: purple, glowing white eyes
  spk: ['U _ U', '(o.o)', ' (w) '],        // Sparky: a floppy-eared dog
};
// Which line of the icon is the face (the middle one for everyone but Phone Guy's phone).
const FACE_ROW = {};
// The icons' accent masks (same idea as the drawings' masks: one letter per character).
const ICON_ACCENTS = {
  bon: ['', ' r r', ' rrr'], chi: ['', ' coc', 'wwwww'], phg: ['', ' rrr'], fre: [' xxx', ' c c', ' xxx'],
  hbn: ['', ' w w', ' www'], fox: ['', ' y y', '    G'], end: ['', ' r r'], cup: [' ,y', ' b b'],
  dfx: ['', ' w w', '    G'], sug: ['', ' g g'], gol: ['', ' x x'], pfr: [' xxx', ' w w', ' xxx'], spk: ['', ' x x'],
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

// The two long halls are DRAWN BY CODE, not by hand (the same idea as Line 2's halls): frames shrinking
// toward the far end, with lamps, posters on the walls and the checkered floor. The far end leans to
// one side (HALL_SKEW), as if the camera hangs high in a corner looking down the hall.
// HALL_RECTS: the picture's edge, then the frames from nearest to farthest, as [left, top, right, bottom].
const HALL_RECTS = [[0, 0, 59, 15], [5, 1, 54, 14], [14, 3, 45, 12], [21, 5, 38, 10]];
const HALL_SKEW = { whall: 2, ehall: -2 };   // columns each frame is pushed (the West Hall leans right)
const hallRect = (room, k) => {
  const [l, t, r, b] = HALL_RECTS[k], s = HALL_SKEW[room] * Math.max(0, k - 1);   // the near frame stays put
  return [l + s, t, r + s, b];
};
// Draw a straight line of character `ch` from (r1, c1) to (r2, c2): one cell per row or column,
// whichever there are more of.
function line(g, r1, c1, r2, c2, ch, cls) {
  const n = Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1));
  for (let i = 0; i <= n; i++) {
    const r = Math.round(r1 + (r2 - r1) * i / (n || 1)), c = Math.round(c1 + (c2 - c1) * i / (n || 1));
    if (g[r] && g[r][c]) g[r][c] = { ch, cls };
  }
}
function hallGrid(room) {
  const g = blank(CAM_W, CAM_H);
  const [l1, t1, r1, b1] = hallRect(room, 1), [l2, t2, r2, b2] = hallRect(room, 2), [l3, t3, r3, b3] = hallRect(room, 3);
  // The checkered floor first, so everything else draws over it: bigger squares close up.
  for (let r = b3; r <= b1; r++) {
    const near = r > b2, size = near ? 3 : 2;
    for (let c = l1 + 1; c < r1; c++) if ((Math.floor(c / size) + r) % 2) g[r][c] = { ch: near ? '#' : ':', cls: 'floor' };
  }
  // Posters and kids' drawings on the side walls.
  write(g, t2 + 1, l1 + 2, '.--.', 'poster');
  write(g, t2 + 2, l1 + 2, '|:)|', 'poster');
  write(g, t2 + 3, l1 + 2, "'--'", 'poster');
  write(g, t2 + 1, r1 - 5, '.--.', 'poster');
  write(g, t2 + 2, r1 - 5, '|^^|', 'poster');
  write(g, t2 + 3, r1 - 5, "'--'", 'poster');
  // Party streamers along the ceiling.
  for (let c = l1 + 2; c < r1 - 1; c++) write(g, t1 + 1, c, c % 4 < 2 ? '~' : '-', 'streamer');
  // The far end: a dark doorway with a sign over it.
  line(g, t3, l3, t3, r3, '_', 'wall3');
  line(g, t3 + 1, l3, b3, l3, '|', 'wall3');
  line(g, t3 + 1, r3, b3, r3, '|', 'wall3');
  write(g, t3 + 1, Math.round((l3 + r3) / 2) - 2, 'EXIT', 'exit');
  // The middle frame, with a lamp hanging under it.
  line(g, t2, l2, t2, r2, '=', 'wall2');
  line(g, t2 + 1, l2, b2, l2, '|', 'wall2');
  line(g, t2 + 1, r2, b2, r2, '|', 'wall2');
  write(g, t2 + 1, Math.round((l2 + r2) / 2) - 1, '\\_/', 'lamp');
  // The near frame, its lamp flickering like a failing bulb.
  line(g, t1, l1, t1, r1, '#', 'wall1');
  line(g, t1 + 1, l1, b1, l1, '[', 'wall1');
  line(g, t1 + 1, r1, b1, r1, ']', 'wall1');
  write(g, t1 + 2, Math.round((l1 + r1) / 2) - 2, '\\___/', 'lamp flicker');
  // The border around the picture.
  line(g, 0, 0, 0, CAM_W - 1, '-', 'wall');
  line(g, CAM_H - 1, 0, CAM_H - 1, CAM_W - 1, '-', 'wall');
  line(g, 0, 0, CAM_H - 1, 0, '|', 'wall');
  line(g, 0, CAM_W - 1, CAM_H - 1, CAM_W - 1, '|', 'wall');
  return g;
}

// The other rooms are drawn by hand: up to 14 lines of 58 characters (frame() adds the border).
const ROOM_ART = {
  stage: String.raw`
 *   .    *    FREDDY FAZBEAR'S PIZZA    *    .    *   .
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
    ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~  ~~
                                                        `,
  dining: String.raw`
  ~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-~-
     .-------.                            .--------.
     |CELEBR-|                            | PIZZA! |
     |  ATE! |                            |  (o)   |
     '-------'                            '--------'




   /\    /\    /\    /\    /\    /\    /\    /\    /\
 _[__]__[__]__[__]__[__]__[__]__[__]__[__]__[__]__[__]_
 |____________________________________________________|
   ||    ||    ||    ||    ||    ||    ||    ||    ||   `,
  cove: String.raw`
 *  .   *   .   *   .   *   .   *   .   *   .   *   .   *
      .----------------------------------------------.
      |  *    .    *     PIRATE COVE    *    .    *  |
      |----------------------------------------------|
      | ||||||||||||||||||    ||||||||||||||||||||||| |
      | ||*||||||*||||||||    ||||||*|||||||||*|||||| |
      | ||||||||||||||||||    ||||||||||||||||||||||| |
      | |||||||*||||||||||    ||||||||||||*|||||||||| |
      | ||||||||||||||||||    ||||||||||||||||||||||| |
      | ||||||||||||*|||||    |||*||||||||||||||||||| |
      |______________________________________________|
         .--------------------------.
         |  SORRY!  OUT OF ORDER    |
         '--------------------------'`,
  wcorner: String.raw`
 ------------------------------------------.
                                           |  .------.
   .---------------------.                 |  |RULES |
   |    CELEBRATE!       |                 |  |- - - |
   |  .-.   .-.   .-.    |                 |  |- - - |
   | (o^o) (o o) (o>o)   |                 |  |- - - |
   |   ^     w     V     |                 |  '------'
   '---------------------'                 |
                                           |
                                           |   ==>
 ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##|  YOUR
   ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  | OFFICE
 ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##|
   ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  |`,
  supply: String.raw`
 ======================================================
  | [###] [###] [===] |        .--.          |  ___  |
  |___________________|       /    \         | |   | |
  | [===] [###] [###] |      | MOP  |        | |   | |
  |___________________|       \    /         | |___| |
  | [###] [===] [###] |        '||'          |  ___  |
  |___________________|         ||           | |   | |
  |  ~~  ~~  ~~  ~~   |         ||           | |___| |
  |___________________|        _||_          |_______|
                              [____]
    .------.   .------.
    | BOX  |   | BOX  |
 ___'------'___'------'_________________________________`,
  ecorner: String.raw`
  .------------------------------------------------------
  |
  | .------.          .------------------------.
  | |SAFETY|          |       CELEBRATE!       |
  | |- - - |          |   .-.    .-.    .-.    |
  | |- - - |          |  (o^o)  (o o)  (o>o)   |
  | '------'          |    ^      w      V     |
  |                   '------------------------'
  |
  |  <==
  | YOUR    ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##
  |OFFICE ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##
  |         ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##
  |       ##  ##  ##  ##  ##  ##  ##  ##  ##  ##  ##`,
  backstage: String.raw`
 ======================================================
  |  (O O)    (O O)    (o^o)    (O O)    (o o)  |
  |___________________________________________ |
  |  (O O)    (o>o)    (O O)    (O O)    (O O)  |
  |___________________________________________ |
                          .-----------------.
                          |                 |
                          |   ___________   |
                          |  |           |  |
                          |  |___________|  |
                          '-----------------'
                              ||       ||
 ____________________________/__\_____/__\______________`,
  kitchen: String.raw`





                -CAMERA DISABLED-
                   AUDIO ONLY





`,
  restrooms: String.raw`
 ======================================================
      .------------.                .------------.
      |    BOYS    |                |   GIRLS    |
      |     O      |                |     O      |
      |    /|\     |                |    /|\     |
      |    / \     |                |    /_\     |
      |            |                |            |
      |          o |                | o          |
      |            |                |            |
      |            |                |            |
      '------------'                '------------'
 ::::::::::::::::::::::::::::::::::::::::::::::::::::::
 :  :  :  :  :  :  :  :  :  :  :  :  :  :  :  :  :  :`,
};
// Colors for parts of the hand-drawn rooms: [first row, first column, last row, last column, class].
const ROOM_TINTS = {
  stage: [[1, 1, 1, 58, 'sign'], [3, 4, 3, 54, 'star'], [12, 1, 12, 58, 'streamer']],
  dining: [[1, 1, 1, 58, 'streamer'], [2, 5, 5, 14, 'poster'], [2, 42, 5, 51, 'poster'], [10, 1, 10, 58, 'hat']],
  cove: [[1, 1, 1, 58, 'star'], [3, 7, 3, 52, 'sign'], [5, 8, 10, 51, 'curtain'], [12, 10, 14, 37, 'poster']],
  wcorner: [[3, 4, 8, 26, 'poster'], [2, 46, 7, 53, 'poster'], [10, 45, 12, 52, 'sign'], [11, 1, 14, 43, 'floor']],
  ecorner: [[3, 4, 7, 11, 'poster'], [3, 20, 8, 45, 'poster'], [10, 2, 12, 8, 'sign'], [11, 9, 14, 58, 'floor']],
  supply: [[11, 4, 13, 22, 'poster']],
  backstage: [[2, 3, 4, 47, 'endo'], [6, 27, 11, 45, 'room']],
  kitchen: [[6, 17, 7, 37, 'dim blink']],
  restrooms: [[12, 1, 13, 58, 'floor']],
};
// The camera picture of a room, with its colors, before anyone is drawn into it.
function roomGrid(room) {
  if (room === 'whall' || room === 'ehall') return hallGrid(room);
  const g = grid(frame(art(ROOM_ART[room]).concat(Array(14).fill('')).slice(0, CAM_H - 2), CAM_W - 2), CAM_W, 'room');
  for (const [r1, c1, r2, c2, cls] of ROOM_TINTS[room] || []) paint(g, r1, c1, r2, c2, cls);
  return g;
}

// Where everyone who walks around stands in each room, as [row, column] of their drawing's top-left
// corner: one spot per character, so two in the same room don't cover each other completely.
// (Sugar is smaller, so its spot is lower down.)
const SPOT_OF = { bon: 0, chi: 1, fre: 2, pfr: 3, sug: 4 };
const ROOM_SPOTS = {
  stage:     [[5, 9], [5, 40], [4, 24], [5, 33], [10, 50]],
  dining:    [[5, 9], [5, 41], [5, 24], [5, 32], [9, 50]],
  cove:      [[9, 2], [9, 48], [9, 2], [9, 48], [12, 47]],
  whall:     [[6, 22], [6, 28], [6, 26], [5, 25], [10, 26]],
  ehall:     [[6, 24], [6, 26], [6, 25], [5, 25], [10, 26]],
  wcorner:   [[6, 28], [6, 30], [6, 30], [6, 31], [11, 33]],
  ecorner:   [[8, 46], [8, 47], [8, 47], [8, 48], [11, 48]],
  supply:    [[8, 26], [8, 26], [8, 26], [7, 36], [11, 44]],
  backstage: [[7, 6], [7, 8], [7, 8], [7, 8], [11, 48]],
  kitchen:   [[5, 5], [5, 5], [5, 5], [5, 5], [5, 5]],   // never seen: the camera is broken
  restrooms: [[6, 21], [6, 22], [6, 22], [6, 22], [11, 46]],
};
const spotFor = (room, id) => ROOM_SPOTS[room][SPOT_OF[id]];

// ---------- the characters' drawings ----------
// Each character has some of: `cam` (on a camera), `door` (in your doorway), `office` (in your office)
// and `scare` (the jumpscare, shown big). eyes() adds the eye color.
const SPRITES = {
  fre: {
    cam: eyes(art(String.raw`
 _ ___ _
(_)|_|(_)
 ( o o )
  \_^_/
  />=<\ `), 'c', 'o'),
    door: eyes(art(String.raw`
   _____
  |_____|
 _|_____|_
(_)     (_)
 / o   o \
|    ^    |
|  |vvv|  |
 \  '-'  /
  '-----'
  /|>=<|\
 / |   | \ `), 'c', 'o'),
    scare: eyes(art(String.raw`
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
           >===<`), 'c'),
  },
  bon: {
    cam: eyes(art(String.raw`
 /\ /\
 || ||
( o o )
 \www/
 />=<\ `), 'r', 'o'),
    door: eyes(art(String.raw`
  /\    /\
 |  |  |  |
 |  |  |  |
 /  \__/  \
|  O    O  |
|    ww    |
| |\/\/\/| |
 \________/
    >==<
   /|  |\ `), 'r'),
    scare: eyes(art(String.raw`
     /\         /\
    |  |       |  |
    |  |       |  |
    |  |       |  |
     \  \_____/  /
     /           \
    |   O     O   |
    |      w      |
    |  |\/\/\/\|  |
    |  |/\/\/\/|  |
     \___________/
          >==<`), 'r'),
  },
  chi: {
    cam: eyes(art(String.raw`
  \ | /
 .-----.
( o   o )
 \  V  /
 |EAT!!|`), 'c', 'o'),
    door: eyes(art(String.raw`
   \ | /
  .-----.
 / O   O \
|   /^\   |
|   \_/   |
 \_______/
 |LET'S  |
 | EAT!! |
 '-------'`), 'c'),
    // Her bib says LET'S EAT!!! (three exclamation marks).
    scare: eyes(art(String.raw`
        \  |  /
      .---------.
     /  O     O  \
    |     /^\     |
    |    |vvv|    |
    |     \_/     |
     \  _____  /
      '-------'
    |LET'S EAT!!!|
    '------------'`), 'c'),
  },
  fox: {
    // Peeking out between the curtains (stage 1), half out (stage 2), running down the West Hall.
    peek: eyes(art(String.raw`
 /\
(@ |
 \v|`), 'y'),
    half: eyes(art(String.raw`
 /\_/\
(@   @)
 \ v /|
 |\/\/| J`), 'y'),
    run: eyes(art(String.raw`
 /\_/\ __
(@   @)  \
 \ vv/ \  J
  /  \  \ `), 'y'),
    scare: eyes(art(String.raw`
   /\               /\
  /  \_____________/  \
  |                   |
  |   ( @ )   ( @ )   |
  |         /\        |
  |   |\/\/\/\/\/\|   |
   \  |/\/\/\/\/\/|  /
J__ \_____________/
      SORRY!  ;)`), 'y'),
  },
  end: {
    door: eyes(art(String.raw`
  .------.
 /  O  O  \
|   .--.   |
|  |####|  |
 \  '--'  /
  '-.--.-'
 .--|##|--.
 |  |==|  |
 |  |==|  |
 '  |==|  '
    /  \
   /    \ `), 'r'),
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
  cup: {
    // The same little drawing in the office and on the cameras. His cells get the class `cup-hit` too, so
    // a click on any of them catches him (input.js).
    small: eyes(art(String.raw`
 ,^,
(o.o)
\===/`), 'b', 'o'),
    scare: eyes(art(String.raw`
            ,
           (^)
            |
      .-~~~~~~~~~-.
     (  O       O  )
     (    .---.    )
     (   |VVVVV|   )
      \  |AAAAA|  /
      |\=========/|
      |===========|
      '-----------'`), 'b'),
  },
  sug: {
    cam: eyes(art(String.raw`
 /\_/\
( o.o )
 > ^ <`), 'g', 'o'),
    scare: eyes(art(String.raw`
     /\                 /\
    /  \_______________/  \
   /                       \
  |    .---.       .---.    |
  |   ( O  )       ( O  )   |
  |    '---'   ^   '---'    |
  |  ---      /_\      ---  |
  |  ---   \/\/ \/\/   ---  |
   \                       /
    '---------------------'
          MRRROWWW!!`), 'g'),
  },
  gol: {
    // Slumped in front of your desk, head tilted, two empty dark eyes.
    office: art(String.raw`
       ___
     _|___|_
 (_)         (_)
 /   .     .   \
 |      ^      |
 |    |vvv|    |
 \_____________/
 /_____>=<_____\
 |             |
 |_____________|`),
  },
  pfr: {
    cam: eyes(art(String.raw`
 _ ___ _
(_)|_|(_)
 ( O O )
  \_^_/
  />=<\ `), 'w'),
    scare: eyes(art(String.raw`
          _______
         |       |
       __|_______|__
   .-.               .-.
  (   )   _______   (   )
   '-'   /       \   '-'
        | (O) (O) |
        |    ^    |
        |  .___.  |
        |  |vvv|  |
         \ '---' /
          \_____/
           >===<`), 'w'),
  },
  spk: {
    scare: eyes(art(String.raw`
    __                   __
   /  \                 /  \
  |    |   _________   |    |
  |    |  /         \  |    |
   \__/  |  @     @  |  \__/
         |     _     |
     *   |    (_)    |   *
   * | * |  \/\/\/\/ |  * | *
     *    \_________/    *
        BZZT!   BZZZZT!`), 'r'),
  },
  hbn: {
    // Hallucination Bonnie's face, flashing over the view: hollow eyes, see-through.
    flash: eyes(art(String.raw`
    /\         /\
   |  |       |  |
   |  |       |  |
    \  \_____/  /
    /           \
   |   ( )   ( )  |
   |              |
   |   \/\/\/\/   |
    \____________/`), 'w', '()'),
    scare: eyes(art(String.raw`
     /\         /\
    |  |       |  |
    |  |       |  |
    |  |       |  |
     \  \_____/  /
     /           \
    |  (   )  (   ) |
    |                |
    |  |\/\/\/\/\/|  |
    |  |/\/\/\/\/\|  |
     \______________/
        IT'S ME`), 'w', '()'),
  },
};
// Dark Foxy is drawn just like Foxy (owner: "looks similar"), but with hollow white eyes instead of
// yellow ones, and his own darker color. map() makes a copy of each drawing with @ swapped for O.
const darkCopy = lines => eyes(lines.map(l => l.replace(/@/g, 'O')), 'w');
SPRITES.dfx = { peek: darkCopy(SPRITES.fox.peek), half: darkCopy(SPRITES.fox.half), run: darkCopy(SPRITES.fox.run),
  scare: darkCopy(SPRITES.fox.scare.slice(0, 8)) };
// Golden Freddy's jumpscare is Freddy's with dark empty eyes.
SPRITES.gol.scare = eyes(SPRITES.fre.scare.map(l => l.replace(/O/g, '.')), 'x', '.');

// ---------- accurate details ----------
// Freddy, Golden Freddy and Purple Freddy: a black top hat and bow tie.
for (const look of [SPRITES.fre.cam, SPRITES.pfr.cam]) { region(look, 0, 1, 'x', 2, 6); tint(look, '>=<', 'x'); }
region(SPRITES.fre.door, 0, 2, 'x', 2, 8);
tint(SPRITES.fre.door, '>=<', 'x');
for (const look of [SPRITES.fre.scare, SPRITES.gol.scare, SPRITES.pfr.scare]) { region(look, 0, 2, 'x', 7, 19); tint(look, '>=<', 'x'); }
region(SPRITES.gol.office, 0, 1, 'x', 5, 11);
tint(SPRITES.gol.office, '>=<', 'x');
// Bonnie and Chica: Bonnie's red bow tie, Chica's orange beak and white bib.
for (const look of [SPRITES.bon.cam, SPRITES.bon.door, SPRITES.bon.scare]) tint(look, '>=<', 'r');
tint(SPRITES.chi.cam, 'V', 'o');
region(SPRITES.chi.cam, 4, 4, 'w');
region(SPRITES.chi.door, 3, 4, 'o', 4, 6);
region(SPRITES.chi.door, 6, 8, 'w');
region(SPRITES.chi.scare, 8, 9, 'w');
region(SPRITES.chi.scare, 3, 5, 'o', 9, 13);
// Foxy's (and Dark Foxy's) hook is steel grey.
for (const id of ['fox', 'dfx']) for (const look of Object.values(SPRITES[id])) tint(look, 'J', 'G');
// Cupcake's candle flame.
region(SPRITES.cup.small, 0, 0, 'y');
region(SPRITES.cup.scare, 0, 1, 'y');
// Everyone's teeth (the rows of v, V and A) are off-white.
for (const look of [SPRITES.fre.door, SPRITES.fre.scare, SPRITES.gol.scare, SPRITES.pfr.scare, SPRITES.cup.scare, SPRITES.chi.scare]) tint(look, 'vVA^', 'w');
// Sparky's sparks are yellow.
tint(SPRITES.spk.scare, '*', 'y');

// ---------- Pirate Cove ----------
// Foxy (or Dark Foxy) between the curtains: [row, column] of each stage's drawing.
const COVE_SPOTS = { 1: [6, 25], 2: [6, 24] };
// The gap in the curtains (rows and columns), drawn dark when nobody is in it.
const COVE_GAP = [5, 25, 10, 28];

// ---------- the office ----------
// The middle of the office: 56 wide and 20 tall, drawn BY CODE from pieces placed at [row, column], so
// nothing has to be counted by hand: posters on the wall, the desk with its monitor and phone, the fan
// (drawn separately because it spins), and the checkered floor. Everyone else is drawn on top.
const OFFICE_W = 56, OFFICE_H = 20;
const OFFICE_PIECES = [
  // [row, column, text, class]
  [0, 0, '='.repeat(OFFICE_W), 'wall'],
  [1, 6, '.--------------.', 'poster'],
  [2, 6, '|  CELEBRATE!  |', 'poster'],
  [3, 6, '| (o)  (o)  (o)|', 'poster'],
  [4, 6, '|  ^    w   V  |', 'poster'],
  [5, 6, "'--------------'", 'poster'],
  [1, 37, '.-----------.', 'drawing'],
  [2, 37, '| :) o  ^^  |', 'drawing'],
  [3, 37, '|/|\\ /|\\ \\o/|', 'drawing'],
  [4, 37, "| kids' art |", 'drawing'],
  [5, 37, "'-----------'", 'drawing'],
  [7, 4, '~ - ~ - ~ - ~ - ~ - ~ - ~ - ~ - ~ - ~ - ~ - ~ - ~ - ~', 'streamer'],
  [9, 16, '.----------------------.', 'room'],
  [10, 16, '|.--------------------.|', 'room'],
  [11, 16, '||                    ||', 'room'],
  [12, 16, "||                    ||", 'room'],
  [13, 16, "|'--------------------'|", 'room'],
  [14, 16, "'----------------------'", 'room'],
  [12, 3, '  _____  ', 'room'],
  [13, 3, ' [=(o)=] ', 'room'],
  [14, 3, ' |_____| ', 'room'],
  [15, 0, '_'.repeat(OFFICE_W), 'room'],
  [16, 0, '|' + ' '.repeat(OFFICE_W - 2) + '|', 'room'],
];
for (let r = 1; r <= 14; r++) OFFICE_PIECES.push([r, 1, '||', 'wall1'], [r, OFFICE_W - 3, '||', 'wall1']);
for (let r = 17; r <= 19; r++) {
  let floor = '';
  for (let c = 0; c < OFFICE_W; c++) floor += (Math.floor(c / 3) + r) % 2 ? '#' : ' ';
  OFFICE_PIECES.push([r, 0, floor, 'floor']);
}
const SCREEN_BOX = [11, 18, 12, 37];   // the monitor's screen (rows 11-12, columns 18-37)
const PHONE_SPOT = [12, 3];            // the phone (it lights up red while Phone Guy is calling)
const FAN_SPOT = [8, 41];              // the desk fan
const GOLDEN_SPOT = [6, 19];           // Golden Freddy, slumped in front of the desk
// The fan: still when it's off, and its blades turning (three pictures in a row) when it's on.
const FAN_FRAMES = [[' .---. ', '( \\|/ )', '(--O--)', '( /|\\ )', " '---' ", '  _|_  '],
  [' .---. ', '( \\ / )', '(- O -)', '( / \\ )', " '---' ", '  _|_  '],
  [' .---. ', '(  |  )', '(--O--)', '(  |  )', " '---' ", '  _|_  ']];

// The office for this moment, as a grid (without the visitors: render.js adds those).
// `fanOn`: is the fan spinning? `ringing`: is the phone ringing?
function officeGrid(fanOn, ringing) {
  const g = blank(OFFICE_W, OFFICE_H);
  for (const [r, c, text, cls] of OFFICE_PIECES) write(g, r, c, text, cls);
  const frameNo = fanOn ? Math.floor(performance.now() / 90) % 3 : 0;
  sprite(g, ...FAN_SPOT, FAN_FRAMES[frameNo], fanOn ? 'fan on' : 'fan');
  if (ringing) paint(g, PHONE_SPOT[0], PHONE_SPOT[1], PHONE_SPOT[0] + 2, PHONE_SPOT[1] + 8, 'ring');
  paint(g, SCREEN_BOX[0], SCREEN_BOX[1], SCREEN_BOX[2], SCREEN_BOX[3], 'screen');
  return g;
}
