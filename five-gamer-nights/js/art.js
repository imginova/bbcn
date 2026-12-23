/* =====================================================================
   art.js: the ASCII pictures, and the tools that draw them.

   How drawing works in this game:
   A picture is a GRID: a list of rows, each row a list of cells.
   Each cell is one character plus an optional CSS class for its color:
       { ch: 'O', cls: 'c-bon' }
   We build a grid from plain text, draw characters into it (Bonnie in
   a doorway, Freddy in the office...), then turn the grid into HTML
   with toHtml() and drop it into a <pre> block on the page.

   Every drawing is plain ASCII on purpose: fancy symbols come from
   other fonts with different widths and would knock the columns out
   of line. The drawings are written with String.raw`...`, which keeps
   backslashes exactly as typed (in a normal string \ is special).
   One catch: a drawing can't END with \ right before the closing `,
   because \` means "a backtick character, not the end". Those lines get
   a space after the \ (spaces at the end of a line are never drawn).

   The characters are drawn as full animatronics, not little chibi
   heads (on request, 2026-12-01: "instead of the chibi designs could
   you make actual versions of the character"), and the cameras work
   like ASCII FNAF: Line 2's (on request: "redo the cameras similar to
   line 2"): a bigger 60 x 16 picture in a smaller font, halls drawn
   with depth, and rooms with colored lights and signs.

   The look of each character follows the owner's art direction:
     Freddy  slightly boxy, a little tall, and imposing in the right
             lighting (in your office he's a dark shape until the
             flashlight lands on him)
     Bonnie  basic proportions with his guitar, a little lanky, made
             zany with movement lines (the ~ marks)
     Chica   fat, her bib doubling as an apron, and a cupcake with a
             thousand-yard stare (._.)
     Foxy    a pirate: eyepatch and hook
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
// Cells next to each other with the same color share ONE <span> (like Line 2): the camera pictures
// color almost every character now, and a <span> per character would make every redraw slow.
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

// Draw a straight line of character `ch` from (r1, c1) to (r2, c2): one cell per row or column,
// whichever there are more of (a simple version of what drawing programs call Bresenham's line).
function line(g, r1, c1, r2, c2, ch, cls) {
  const n = Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1));
  for (let i = 0; i <= n; i++) {
    const r = Math.round(r1 + (r2 - r1) * i / (n || 1)), c = Math.round(c1 + (c2 - c1) * i / (n || 1));
    if (g[r] && g[r][c]) g[r][c] = { ch, cls };
  }
}

// Put a +----+ border around some lines of text.
const frame = (inner, w) => [
  '+' + '-'.repeat(w) + '+',
  ...inner.map(line => '|' + line.padEnd(w).slice(0, w) + '|'),
  '+' + '-'.repeat(w) + '+',
];

// ---------- accent colors ----------
// Most drawings get a second color on a few parts (eyes, hats, bow ties, beaks...).
// A MASK is a copy of a drawing's shape, attached as drawing.accent. Each letter in it colors the
// character in the same place in the drawing (the colors are the acc-... classes in style.css); a space
// leaves it in the character's main color. sprite() reads the mask, so the color shows wherever the
// drawing is used.
const ACCENT = {
  r: 'acc-red', o: 'acc-orange', y: 'acc-yellow', g: 'acc-green', b: 'acc-blue', v: 'acc-violet',
  p: 'acc-pink', k: 'acc-gold', c: 'acc-sky', x: 'acc-black', w: 'acc-white', G: 'acc-grey',
  E: 'acc-blue door-eyes',   // glowing blue eyes, for Freddy standing in the dark
};
// Drawing a whole mask by hand means counting every column, so these three build one instead
// (the same helpers as Line 2). Each adds to the mask the drawing already has, and returns the drawing.
// tint(drawing, 'O', 'b'): every O in the drawing turns blue (good for eyes).
function tint(lines, chars, color) {
  const old = lines.accent || [];
  lines.accent = lines.map((line, i) => Array.from(line).map((ch, k) => chars.includes(ch) ? color : ((old[i] || '')[k] || ' ')).join(''));
  return lines;
}
// region(drawing, firstRow, lastRow, color, firstCol, lastCol): colors every character (not the spaces) in
// one part of a drawing, like a hat, a bow tie or a bib.
function region(lines, r1, r2, color, c1 = 0, c2 = 999) {
  const old = lines.accent || [];
  lines.accent = lines.map((line, i) => Array.from(line).map((ch, k) =>
    i >= r1 && i <= r2 && k >= c1 && k <= c2 && ch !== ' ' ? color : ((old[i] || '')[k] || ' ')).join(''));
  return lines;
}
// Where a character is in a drawing: [row, column] of every place it appears (used to find the eyes).
const findAll = (lines, ch) => lines.flatMap((line, r) => Array.from(line).map((x, c) => x === ch ? [r, c] : null).filter(Boolean));

// ---------- menu icons ----------
// A tiny 3-line face of each character, used on the title, the custom night screen and the end
// screens. Written as normal strings, so a backslash is typed \\ (two of them make one).
// An eyepatch or hook on a character's RIGHT side is on the LEFT as you look at them.
const ICONS = {
  fre: ['n[_]n', '[o^o]', '[>o<]'],          // Freddy: ears and a little top hat, nose, black bow tie
  bon: ['|| ||', '(o o)', '~>=<~'],          // Bonnie: long upright ears, red bow tie, zany movement lines
  chi: [' \\|/ ', '(o>o)', '|EAT|'],         // Chica: head tuft, orange beak, her LET'S EAT bib
  fox: ['/\\_/\\', '(# o)', 'J\\vv/'],       // Foxy: pointed ears, eyepatch, sharp teeth, hook
  pup: ['.---.', '(o o)', '@\\_/@'],         // the Puppet: white mask, black eyes, red cheeks and lips
};
// Accent masks for the icons (see "accent colors" above).
const ICON_ACCENTS = {
  fre: [' xxx', ' bxb', ' xxx'],          // Freddy: black hat, nose and bow tie, blue eyes
  bon: ['', ' r r', ' rrr'],              // Bonnie: red eyes, red bow tie
  chi: ['', ' vov', ' www'],              // Chica: violet eyes, orange beak, white bib
  fox: ['', ' x y', 'G ww'],              // Foxy: black eyepatch, yellow eye, grey hook, white teeth
  pup: ['', ' x x', 'rrrrr'],             // the Puppet: black eyes, red cheeks and lips
};
// One line of text as HTML, with the characters its accent mask marks wrapped in their color.
const accentText = (line, mask = '') => Array.from(line).map((ch, k) =>
  ACCENT[mask[k]] ? `<span class="${ACCENT[mask[k]]}">${esc(ch)}</span>` : esc(ch)).join('');
const iconLines = id => ICONS[id].map((line, i) => accentText(line, (ICON_ACCENTS[id] || [])[i]));
// The 3-line icon as HTML, in the character's color.
const iconHtml = (c, extra = '') => `<span class="icon c-${c.id}${extra}" title="${c.name}">${iconLines(c.id).join('\n')}</span>`;
// Just the face line, for places with room for only one line, like the "Best:" line.
const faceHtml = c => `<span class="face-mini c-${c.id}" title="${c.name}">${iconLines(c.id)[1]}</span>`;

// ---------- camera rooms ----------
// A camera picture is 60 wide and 16 tall: a border around 58 x 14 of room (it used to be 40 x 11;
// it shows in a smaller font, so it takes about the same space on the screen).
const CAM_W = 60, CAM_H = 16;
const art = s => s.split('\n').slice(1);   // a drawing written on its own lines: drop the first empty line

// The two halls (CAM 4 and 5) are DRAWN BY CODE, like Line 2's: frames shrinking toward a dark doorway
// at the far end, a lamp hanging from each beam, posters on the walls and a checkered floor. The far end
// leans to one side (HALL_SKEW), as if the camera hangs high in a corner looking down the hall.
// HALL_RECTS: the picture's edge, then the frames from nearest to farthest, as [left, top, right, bottom].
const HALLS = ['whall', 'ehall'];
const HALL_RECTS = [[0, 0, 59, 15], [5, 1, 54, 14], [14, 3, 45, 12], [21, 5, 38, 10]];
const HALL_SKEW = { whall: 2, ehall: -2 };   // columns each frame is pushed (the west hall leans right)
// The frame `k` steps down the hall, with its skew applied.
const hallRect = (room, k) => {
  const [l, t, r, b] = HALL_RECTS[k], s = HALL_SKEW[room] * Math.max(0, k - 1);   // the near frame stays put
  return [l + s, t, r + s, b];
};
// What hangs on each hall's walls: [row, column (counted from the near frame's left edge), lines].
const HALL_POSTERS = {
  whall: [[4, 2, ['.-----.', '| GAME|', '|OVER?|', "'-----'"]], [4, 43, ['.----.', '| 1UP|', "'----'"]]],
  ehall: [[4, 2, ['.----.', '|LETS|', '|EAT!|', "'----'"]], [10, 41, ['  /\\  ', ' /WET\\ ', '/FLOOR\\']]],
};
function hallGrid(room) {
  const g = blank(CAM_W, CAM_H);
  const [l1, t1, r1, b1] = hallRect(room, 1), [l2, t2, r2, b2] = hallRect(room, 2), [l3, t3, r3, b3] = hallRect(room, 3);
  // The floor first: black and white tiles, closer together toward the far end, so everything else
  // draws over them.
  for (let r = b3; r <= b1; r++) {
    const near = r > b2;
    for (let c = l1 + 1; c < r1; c++) {
      if ((c + r) % (near ? 4 : 3) === 0) g[r][c] = { ch: near ? '#' : ':', cls: 'floor' };
    }
  }
  // The far end: a dark doorway, a red EXIT sign over it.
  line(g, t3, l3, t3, r3, '_', 'wall3');
  line(g, t3 + 1, l3, b3, l3, '|', 'wall3');
  line(g, t3 + 1, r3, b3, r3, '|', 'wall3');
  write(g, t3 + 1, Math.round((l3 + r3) / 2) - 2, 'EXIT', 'exit');
  // The middle frame: a beam with a lamp hanging under it.
  line(g, t2, l2, t2, r2, '=', 'wall2');
  line(g, t2 + 1, l2, b2, l2, '|', 'wall2');
  line(g, t2 + 1, r2, b2, r2, '|', 'wall2');
  write(g, t2 + 1, Math.round((l2 + r2) / 2) - 1, '\\_/', 'lamp');
  // Posters (and the wet floor sign) on the near walls.
  for (const [r, c, lines] of HALL_POSTERS[room]) lines.forEach((text, i) => write(g, r + i, l1 + c, text, 'poster'));
  // The near frame: a thicker beam, its lamp flickering like a failing bulb.
  line(g, t1, l1, t1, r1, '#', 'wall1');
  line(g, t1 + 1, l1, b1, l1, '[', 'wall1');
  line(g, t1 + 1, r1, b1, r1, ']', 'wall1');
  write(g, t1 + 1, Math.round((l1 + r1) / 2) - 2, '\\___/', 'lamp flicker');
  // The border around the picture.
  line(g, 0, 0, 0, CAM_W - 1, '-', 'wall');
  line(g, CAM_H - 1, 0, CAM_H - 1, CAM_W - 1, '-', 'wall');
  line(g, 0, 0, CAM_H - 1, 0, '|', 'wall');
  line(g, 0, CAM_W - 1, CAM_H - 1, CAM_W - 1, '|', 'wall');
  return g;
}
// Where someone stands in a hall, `k` frames away (1 = near, 2 = middle, 3 = far): the bottom-middle of
// their drawing goes on that frame's floor. `w` and `h` are the drawing's size; `nudge` moves them sideways
// so two people in the same hall don't hide each other completely.
function hallSpot(room, k, w, h, nudge = 0) {
  const [l, , r, b] = hallRect(room, k);
  return [b - h + (k === 1 ? 1 : 0), Math.round((l + r) / 2 - w / 2) + nudge];
}

// The other rooms are drawn by hand: 14 lines of 58 characters (frame() adds the border). A few rows that
// are the same pattern over and over (curtains, floor tiles) are built with .repeat() instead of typed out.
const floorRows = ['.:'.repeat(29), ':.'.repeat(29)];   // a checkered floor
const ROOM_ART = {
  // The show stage: curtains on both sides, the sign along the top, the stage edge at the bottom.
  // Freddy, Bonnie and Chica stand on it (11 rows tall, from row 1 to row 11).
  stage: [
    '||||||    *  .  FIVE  GAMER  NIGHTS  LIVE!  .  *    ||||||',
    ...[5, 4, 3, 2, 2, 2, 2, 2, 2, 2, 2].map(n => '|'.repeat(n) + ' '.repeat(58 - 2 * n) + '|'.repeat(n)),
    '|________________________________________________________|',
    " ''''''''''''''''''''''''''''''''''''''''''''''''''''''''",
  ],
  dining: [
    '   o   .   ~   H A P P Y    B I R T H D A Y !   ~   .   o',
    '     ^         ^         ^           ^         ^         ^',
    '    [=]       [=]       [=]         [=]       [=]       [=]',
    ' .-------------------------.   .-------------------------.',
    ' |  o    o    o    o    o  |   |  o    o    o    o    o  |',
    " '-------------------------'   '-------------------------'",
    '    ||                   ||       ||                   ||',
    '', '', '', '', '',
    ...floorRows,
  ],
  // Pirate Cove: the sign, the starry curtain (Foxy peeks through the gap in the middle), the platform.
  cove: [
    ' .------------------------------------------------------.',
    ' |   *   ~   ~    P I R A T E    C O V E    ~   ~   *   |',
    " '------------------------------------------------------'",
    ...Array.from({ length: 8 }, (_, i) => '    ' + (i % 3 === 1 ? '||*|||||||*|||||||*|||||' : '|'.repeat(24)) + '  ' +
      (i % 3 === 1 ? '|||||*|||||||*|||||||*||' : '|'.repeat(24))),
    ' ========================================================',
    '              [  SORRY!   OUT  OF  ORDER   :(  ]',
    floorRows[0],
  ],
  arcade: [
    ' .-------.   .-------.   .-------.   .-------.   .-------.',
    ' |[#####]|   |[#####]|   |[#####]|   |[#####]|   |[#####]|',
    ' |[#####]|   |[#####]|   |[#####]|   |[#####]|   |[#####]|',
    ' |_______|   |_______|   |_______|   |_______|   |_______|',
    ' | +  oo |   | +  oo |   | +  oo |   | +  oo |   | +  oo |',
    ' |_______|   |_______|   |_______|   |_______|   |_______|',
    ' |       |   |       |   |       |   |       |   |       |',
    " '-------'   '-------'   '-------'   '-------'   '-------'",
    '',
    '   INSERT COIN                          HI-SCORE  999999',
    '', '',
    ...floorRows,
  ],
  // The prize corner: shelves of prizes, and the music box in the middle (the Puppet's).
  prize: [
    ' ==================                    ==================',
    '  [] [?] (@) [] []                      [] [?] (@) [] [] ',
    ' ==================                    ==================',
    '  [?] [] [] (@) []                      (@) [] [] [?] [] ',
    ' ==================                    ==================',
    '   P R I Z E S !                          P R I Z E S !',
    '',
    '                  .----------------------.',
    '                  |  ~ ~  MUSIC BOX  ~ ~ |',
    '                  |======================|',
    '                  |                      |',
    '                  |                      |',
    "                  '----------------------'",
    floorRows[1],
  ],
  // Backstage (CAM 8, 2026-12-15): a shelf of spare heads staring at the camera, a parts locker on the
  // right, toolboxes on the floor. Springtrap and Endo-01 start here.
  backstage: [
    ' ========================================================',
    '  [o o]  [o.o]  [o_o]  [-.-]  [o o]     B A C K S T A G E',
    ' ========================================================',
    '  |#|                                              .----.',
    '  |#|                                              |[==]|',
    '  |#|                                              |[==]|',
    '  |#|                                              |[==]|',
    "  |#|                                              '----'",
    '',
    '  .-------.                                  .---------.',
    '  | TOOLS |                                  |  PARTS  |',
    "  '-------'                                  '---------'",
    floorRows[0],
    floorRows[1],
  ],
  // The kitchen (CAM 9): pots on the stove, the big oven, a sign on the wall. Chester starts here, and
  // Glamrock Chica sometimes does too (she can't stay away from the food).
  kitchen: [
    ' .------------------------------------------------------.',
    ' |  K I T C H E N    *   E M P L O Y E E S   O N L Y    |',
    " '------------------------------------------------------'",
    '   (~)  (~)  (~)                          .----------.',
    '  .---..---..---.                         |  [OVEN]  |',
    '  |___||___||___|                         |[########]|',
    '                                          |[########]|',
    "                                          '----------'",
    '',
    '',
    '',
    ' []==[]==[]==[]==[]==[]==[]==[]==[]==[]==[]==[]==[]==[]==',
    '[]..[]..[]..[]..[]..[]..[]..[]..[]..[]..[]..[]..[]..[]..[',
    ' []==[]==[]==[]==[]==[]==[]==[]==[]==[]==[]==[]==[]==[]==',
  ],
  // The party room (CAM 10): a disco ball, streamers, two party tables. Roxy starts here.
  party: [
    '    *    .    *    P A R T Y    R O O M    *    .    *',
    '                          \\ | /',
    '                         --(@)--',
    '                          / | \\',
    '  ~v~v~v~v~v~v~v~v~                    ~v~v~v~v~v~v~v~v~',
    '',
    '',
    '  .--------.                                .--------.',
    '  | ()  () |                                | ()  () |',
    "  '--------'                                '--------'",
    '   ||    ||                                  ||    ||',
    floorRows[0],
    floorRows[1],
    floorRows[0],
  ],
};
// Bits of each room that get their own color (signs light up, curtains are velvet, screens glow...),
// as [first row, first column, last row, last column, class], counted inside the border.
const ROOM_TINTS = {
  stage: [[0, 10, 0, 47, 'sign flicker'], [0, 0, 11, 5, 'curtain'], [0, 52, 11, 57, 'curtain'], [12, 0, 13, 57, 'wall1']],
  dining: [[0, 0, 0, 57, 'sign'], [1, 0, 2, 57, 'party'], [12, 0, 13, 57, 'floor']],
  cove: [[1, 2, 1, 55, 'sign'], [3, 4, 10, 53, 'cove-curtain'], [12, 14, 12, 47, 'exit'], [13, 0, 13, 57, 'floor']],
  arcade: [[1, 1, 2, 57, 'screen flicker'], [9, 0, 9, 57, 'sign'], [12, 0, 13, 57, 'floor']],
  prize: [[1, 0, 1, 57, 'party'], [3, 0, 3, 57, 'party'], [5, 0, 5, 57, 'sign'], [8, 18, 8, 41, 'sign'], [13, 0, 13, 57, 'floor']],
  backstage: [[1, 39, 1, 57, 'sign'], [1, 0, 1, 37, 'wall1'], [12, 0, 13, 57, 'floor']],
  kitchen: [[1, 2, 1, 55, 'sign'], [3, 2, 3, 16, 'screen'], [4, 42, 6, 53, 'party'], [11, 0, 13, 57, 'floor']],
  party: [[0, 0, 0, 57, 'sign flicker'], [1, 20, 3, 34, 'screen flicker'], [4, 0, 4, 57, 'party'], [11, 0, 13, 57, 'floor']],
};
// A room's picture, with its colors.
function roomGrid(room) {
  if (HALLS.includes(room)) return hallGrid(room);
  const g = grid(frame(ROOM_ART[room], CAM_W - 2), CAM_W, 'room');
  for (const [r1, c1, r2, c2, cls] of ROOM_TINTS[room] || []) paint(g, r1 + 1, c1 + 1, r2 + 1, c2 + 1, cls);
  return g;
}

// The music box's label line on CAM 7 (it says LOW! when it needs winding), the eyes peeking out from
// inside it while it's low, and the Puppet rising out of it.
const BOX_LABEL = [12, 27];
const BOX_EYES = [11, 28];
const PUPPET_SPOT = [1, 22];

// ---------- the characters' drawings ----------
// Each one is a list of lines. `cam` is the full-size camera version (11 rows tall), `door` fits a
// doorway (10 wide), `office` is drawn in the office, and `scare` is the big jumpscare.
// The accent colors are added after each drawing with tint() and region().
const SPRITES = {
  fre: {
    // Freddy Fazbear as he looks in FNAF 1: boxy and tall, built out of [ ] blocks. A small black top
    // hat, round ears on the corners of his head, black eyebrows (the - marks), blue eyes, a black nose,
    // a muzzle full of teeth, a black bow tie, a lighter belly patch and his microphone (Q).
    cam: art(String.raw`
      ___
    _|___|_
  n[_-___-_]n
   [ O   O ]
   [  (_)  ]
   [ |vvv| ]
   '-.>o<.-'
   /[ .-. ]\
  Q [ | | ] |
    [_'-'_]
    [_] [_]`),
    door: art(String.raw`
    ___
  _|___|_
 n[-___-]n
  [O   O]
  [ (_) ]
  [|vvv|]
  '->o<-'
 /[ .-. ]\
 |[ | | ]|
 Q[ '-' ]|
  [__|__]
  [  |  ]
  [_] [_]`),
    // In your office, looming over the desk. Unlit he's only a dark shape with glowing eyes;
    // the flashlight shows all of him (render.js): ears up on his head, the hat, brows, muzzle and teeth.
    office: art(String.raw`
         ___
  .-.   |   |   .-.
 ( o )__|___|__( o )
  '-[  --   --  ]-'
    [   O   O   ]
    [   .(_).   ]
    [  .-----.  ]
    [  |vvvvv|  ]
    [  '^^^^^'  ]
   /[____>o<____]\
  / |   (   )   | \
 Q  |___(___)___|  \ `),
    // His jumpscare: the head right in your face, jaw dropped open, top and bottom teeth showing.
    scare: art(String.raw`
                _____
   .--.        |     |        .--.
  ( () )_[_____|_____|_____]_( () )
   '--'  [                 ]  '--'
         [  ____     ____  ]
         [  .--.     .--.  ]
         [  ( O)     (O )  ]
         [  '--'     '--'  ]
         [      .(_).      ]
         [ .-------------. ]
         [ |V V V V V V V| ]
         [ |             | ]
         [ |             | ]
         [ |^ ^ ^ ^ ^ ^ ^| ]
         [ '-------------' ]
         [______>=o=<______]`),
  },
  bon: {
    // Bonnie, FNAF 1's purple rabbit: a little lanky, long ears standing straight up, red eyes, a
    // muzzle with two buck teeth (ww) over a grin full of teeth, a red bow tie and his red guitar.
    // The ~ movement lines make him look zany.
    cam: art(String.raw`
    .-.  .-.
    | |  | |
    | |  | |
   .' '--' '.
 ~ | O    O | ~
   | .-ww-. |
   '.\vvvv/.'
  ~  _>=<_   ~
    /|    |\
   ' [#]=====>
     _|  |_`),
    door: art(String.raw`
 .-.  .-.
 | |  | |
 | |  | |
.' '--' '.
| O    O |
| .-ww-. |
'.\vvvv/.'
~ _>=<_ ~
 /|    |\
/ [#]===>
  |    |
 ~|    |~
 _|    |_`),
    // His jumpscare: the buck teeth ([_|_]) and his jaw hanging open.
    scare: art(String.raw`
  ~     .-.       .-.     ~
       |   |     |   |
       |   |     |   |
  ~    |   |     |   |    ~
        \   \___/   /
      .-'           '-.
  ~  /                 \  ~
    |    (O)     (O)    |
    |                   |
 ~  |    .--[_|_]--.    |  ~
    |    \VVVVVVVVV/    |
     \    |       |    /
      \   |^^^^^^^|   /
  ~    '. '-------' .'    ~
         '-._____.-'
           >==o==<    [#]=====>`),
  },
  chi: {
    // Chica, FNAF 1's yellow chicken: big and round, a little tuft on her head (\|/), purple eyes, an
    // open orange beak with teeth in it, and her LET'S EAT!!! bib running down into an apron. She holds
    // Mr. Cupcake: pink, with a candle on top (i) and a face staring at nothing (._.).
    cam: art(String.raw`
      \|/
   .-------.
  /  O   O  \
 |   /vvv\   |
 |   \^^^/   |
  \_________/
 .-'-------'-.
/  | LET'S |  \  _i_
|  | EAT!! |  | (._.)
 \_|_______|_/  \===/
   |__|  |__|`),
    // In a doorway (either one: she sometimes fakes you out), cupcake held out in front.
    door: art(String.raw`
   \|/
 .-----.
/ O   O \
| /vvv\ |
| \^^^/ |
 \_____/
.-------.
||LET'S||
||EAT!!||
||_____||
'-._i_.-'
  (._.)
  \===/`),
    scare: art(String.raw`
            \  |  /
           .-------.
       .--' __   __ '--.
      /   (O)     (O)   \
     |                   |
     |     .-------.     |
     |    /VVVVVVVVV\    |
     |   <           >   |
     |    \^^^^^^^^^/    |
      \    '-------'    /
       '-.___________.-'
     .-------------------.
     |   LET'S  EAT!!!   |      _i_
     |                   |     (._.)
     '-------------------'     \===/`),
  },
  // Foxy, FNAF 1's pirate fox: tall pointed ears, an eyepatch (#) over his right eye, a yellow eye, a
  // long jaw full of sharp teeth, a hook (J) on his right hand. His suit is torn (\/ marks), showing
  // the metal skeleton underneath on his chest, his left hand (E) and his legs, under brown shorts.
  // His Pirate Cove and running poses are further down.
  fox: {
    scare: art(String.raw`
    /\                       /\
   /  \                     /  \
  / /\ \___________________/ /\ \
  |    \___             ___/    |
  |   (#####)          ( o )    |
  |       \     (_)     /       |
  |      .-'-----------'-.      |
  |      |VVVVVVVVVVVVVVV|      |
  |      |               |      |
  |      |^^^^^^^^^^^^^^^|      |
   \      '-._________.-'      /
    '-._____________________.-'
 J___/`),
  },
  // The Puppet: a white mask with black eye holes (tiny white pupils), purple tear lines running down
  // from them, red circle cheeks and red lips, on a thin black body with white stripes on its arms
  // and long fingers.
  pup: {
    // Its face on your office monitor, in one line: red cheeks, black eyes, a red smile.
    peek: art(String.raw`
(@o__o@)`),
    // Rising out of the music box on CAM 7.
    rise: art(String.raw`
    .-------.
   / (O) (O) \
  |   |   |   |
  | (@)   (@) |
   \   \_/   /
    '-------'
   _.-'| |'-._
 _/=/  | |  \=\_`),
    scare: art(String.raw`
          .-----------.
        .'             '.
       /  .---.   .---.  \
      |   ( O )   ( O )   |
      |   '---'   '---'   |
      |    | |     | |    |
      |(@) | |     | | (@)|
      |     v       v     |
      |      .-~~~-.      |
      |      '-___-'      |
       \                 /
        '.             .'
          '-----------'
       //=/=/  | |  \=\=\\ `),
  },
};
// Foxy in Pirate Cove: peeking through the curtain (his good eye and the end of his jaw), then half out.
SPRITES.fox.peek = art(String.raw`
  /\
 /  \__
| (o) \__
|  \VVVV>
 \__\^^^/
  J`);
SPRITES.fox.half = art(String.raw`
  /\        /\
 /  \______/  \
| (##)    ( o) |
|     \(_)/    |
|  .---------. |
|  |VVVVVVVVV> |
 \ |^^^^^^^^^/ /
 .-'---------'-.
J  |  \/  \/ | \
   |__/\/\___|`);
// Foxy running down the West Hall: far away (just his head), halfway, and right outside your door.
SPRITES.fox.far = art(String.raw`
/\_/\
(# o)`);
SPRITES.fox.run = art(String.raw`
  /\___/\
 (#   o )_
  \ VVVVV>
   \^^^^/
  /|\/\/|\
 J |    | E
   [_/\_]
   //  \\
  //    \\ `);
SPRITES.fox.near = art(String.raw`
     /\       /\
    /  \_____/  \
   | (##)   ( o) |
   |    \(_)/    |
   |  .-------.  |
   |  |VVVVVVV>  |
   |  |       |  |
    \ |^^^^^^^/ /
  .--\'-------'/--.
 J   | \/   \/ |  \
     |_/\___/\_|   \
     [__]   [__]    E
      ||     ||`);

// ---------- camera poses ----------
// The extra ways Freddy, Bonnie and Chica can show up on the cameras (on request, 2026-12-02: "a little
// bit of inspiration from Frickbears 3", "positioned in the cams creatively instead of just being
// there"). POSES (below the colors) says which room each one belongs to.
// Freddy, right up against the camera lens: his face fills the corner of the picture.
SPRITES.fre.stare = art(String.raw`
             _____
 .--.       |     |       .--.
( () )[_____|_____|_____]( () )
 '--' [  ____     ____  ] '--'
      [  .--.     .--.  ]
      [  ( O)     (O )  ]
      [  '--'     '--'  ]
      [      .(_).      ]
      [ |vvvvvvvvvvvvv| ]
      [ '-------------' ]`);
// Freddy far away, standing in the dark doorway at the end of a hall: a dark shape with glowing eyes.
SPRITES.fre.far = art(String.raw`
  ___
n_|_|_n
 [o o]
 [_^_]
 [>-<]
 |_ _|`);
// Bonnie mid guitar solo: ears bent, legs apart, guitar across his body.
SPRITES.bon.solo = art(String.raw`
     .-.  .-.
      \ \/ /
     .'    '.
  ~  | O  O |  ~
     |.-ww-.|
   ~ '\vvvv/'  ~
     _/>=<\_
    / |   | \
 [#]==|===|===>
  ~   |   |   ~
    _/     \_`);
// Bonnie sitting on the floor of the dining area, playing for the party.
SPRITES.bon.sit = art(String.raw`
    .-.  .-.
    | |  | |
   .' '--' '.
 ~ | O    O | ~
   | .-ww-. |
   '.\vvvv/.'
  ~ _/>=<\_ ~
 [#]========>
  (__/  \__)`);
// Bonnie right up against the camera, half his face out of the picture.
SPRITES.bon.stare = art(String.raw`
    .-.     .-.
    |  |   |  |
    |  |   |  |
   .'  '---'  '.
  /             \
 |   (O)   (O)   |
 |               |
 |   .-[_|_]-.   |
 |    \vvvvv/    |
  \    '---'    /
   '.         .'
 ~   '-._____.-'  ~
   ~  _>===<_  ~`);
// Chica holding her cupcake up high, like a toast.
SPRITES.chi.cheers = art(String.raw`
  _i_     \|/
 (._.) .-------.
 \===//  O   O  \
    ||   /vvv\   |
    ||   \^^^/   |
     \\_________/
      .-'-------'-.
     /  |LET'S|   \
     |  |EAT!!|   |
      \_|_____|___/
        |__|  |__|`);
// Chica with her cupcake sitting on her head, still staring at nothing.
SPRITES.chi.hat = art(String.raw`
      _i_
     (._.)
     \===/
   .-------.
  /  O   O  \
 |   /vvv\   |
 |   \^^^/   |
  \_________/
 .-'-------'-.
/  |LET'S|   \
|  |EAT!!|   |
 \_|_____|___/
   |__|  |__|`);
// Freddy at a party table, swapping his top hat for a party hat.
SPRITES.fre.party = art(String.raw`
       *
      /*\
     /*  \
   n[-___-]n
    [O   O]
    [ (_) ]
    [|vvv|]
  .-'->o<-'-.
 =====[=]=====
  ||       ||`);
// Chica at a table, a slice of pizza on its way into her beak.
SPRITES.chi.eat = art(String.raw`
       \|/
    .-------.
   /  O   O  \  .
  |   /vvv\  <|\
  |   \^^^/   |:\
   \_________/|::\
  .-'-------'-'---'
 /  |LET'S|     \
===================
 ||             ||`);
// Chica after slipping on the wet floor: flat on her back, feet in the air, seeing stars.
SPRITES.chi.slip = art(String.raw`
   *   \|/  *
    .-------.                ___  ___
   /  @   @  \.------------.|   ||   |
  |   /vvv\   | LET'S EAT!! |   ||   |
  |   \^^^/   |_____________|___||___|
   \_________/'-------------'`);

// ---------- the accent colors ----------
// The { } around this part keep the short names F, B, C, X and P inside it, so they can't clash with
// names in the other scripts (they all share one global scope).
// The numbers are [first row, last row] and [first column, last column], counted from 0 at the top
// left of each drawing.
{
const F = SPRITES.fre, B = SPRITES.bon, C = SPRITES.chi, X = SPRITES.fox, P = SPRITES.pup;
// Freddy: black top hat, eyebrows, nose and bow tie, blue eyes, white teeth, a gold (tan) belly patch
// and a grey microphone.
region(tint(F.cam, 'O', 'b'), 0, 1, 'x'); region(F.cam, 2, 2, 'x', 5, 5); region(F.cam, 2, 2, 'x', 9, 9);
region(F.cam, 4, 4, 'x', 6, 8); region(F.cam, 5, 5, 'w', 6, 8); region(F.cam, 6, 6, 'x', 6, 8);
region(F.cam, 7, 9, 'k', 6, 8); tint(F.cam, 'Q', 'G');
region(tint(F.door, 'O', 'b'), 0, 1, 'x'); region(F.door, 2, 2, 'x', 3, 3); region(F.door, 2, 2, 'x', 7, 7);
region(F.door, 4, 4, 'x', 4, 6); region(F.door, 5, 5, 'w', 4, 6); region(F.door, 6, 6, 'x', 4, 6);
region(F.door, 7, 9, 'k', 4, 6); tint(F.door, 'Q', 'G');
region(tint(F.office, 'O', 'b'), 0, 2, 'x', 6, 14); region(F.office, 3, 3, 'x', 5, 15); region(F.office, 5, 5, 'x', 9, 11);
region(F.office, 6, 8, 'k', 7, 13); region(F.office, 7, 8, 'w', 8, 12); region(F.office, 9, 9, 'x', 9, 11);
region(F.office, 10, 11, 'k', 8, 12); tint(F.office, 'Q', 'G');
region(tint(F.scare, 'O', 'b'), 0, 2, 'x', 15, 21); region(F.scare, 4, 4, 'x', 10, 26); region(F.scare, 8, 8, 'x', 17, 19);
region(F.scare, 10, 13, 'w', 12, 24); region(F.scare, 15, 15, 'x', 16, 20);
region(tint(F.stare, 'O', 'b'), 0, 2, 'x', 12, 18); region(F.stare, 3, 3, 'x', 7, 23); region(F.stare, 7, 7, 'x', 14, 16);
region(F.stare, 8, 8, 'w', 9, 21);
tint(F.far, 'o', 'E');
// Bonnie: red eyes and bow tie, white buck teeth and teeth, a red guitar with a grey neck.
tint(tint(tint(tint(B.stare, 'O', 'r'), 'v', 'w'), '>=<', 'r'), '[_|]', 'w');
for (const d of [B.cam, B.door, B.solo, B.sit]) {
  tint(tint(tint(tint(d, 'O', 'r'), 'w', 'w'), 'v', 'w'), '>=<', 'r');
  const neck = d.findIndex(l => l.includes('[#]'));
  region(d, neck, neck, 'r', d[neck].indexOf('[#]'), d[neck].indexOf('[#]') + 2);
  region(d, neck, neck, 'G', d[neck].indexOf('[#]') + 3);
}
tint(B.scare, 'O', 'r'); region(B.scare, 9, 9, 'w', 12, 16); region(B.scare, 10, 12, 'w', 10, 18);
region(B.scare, 15, 15, 'r', 11, 17); region(B.scare, 15, 15, 'r', 22, 24); region(B.scare, 15, 15, 'G', 25);
// Chica: violet eyes and brows, an orange beak with white teeth, orange feet, a white bib, and a pink
// cupcake with a yellow candle.
region(tint(C.cam, 'O', 'v'), 3, 4, 'o', 5, 9); region(C.cam, 3, 4, 'w', 6, 8); region(C.cam, 7, 9, 'w', 3, 11);
region(C.cam, 10, 10, 'o'); region(C.cam, 7, 9, 'p', 16); region(C.cam, 7, 7, 'y', 18, 18);
region(tint(C.door, 'O', 'v'), 3, 4, 'o', 2, 6); region(C.door, 3, 4, 'w', 3, 5); region(C.door, 7, 9, 'w', 1, 7);
region(C.door, 10, 10, 'p', 3, 5); region(C.door, 11, 12, 'p', 2, 6); region(C.door, 10, 10, 'y', 4, 4);
region(tint(C.scare, 'O', 'v'), 2, 2, 'v', 11, 19); region(C.scare, 5, 9, 'o', 9, 21); region(C.scare, 6, 8, 'w', 11, 19);
region(C.scare, 11, 14, 'w', 5, 25); region(C.scare, 12, 14, 'p', 30); region(C.scare, 12, 12, 'y', 33, 33);
region(tint(C.cheers, 'O', 'v'), 0, 2, 'p', 0, 5); region(C.cheers, 0, 0, 'y', 3, 3); region(C.cheers, 3, 4, 'o', 9, 13);
region(C.cheers, 3, 4, 'w', 10, 12); region(C.cheers, 7, 9, 'w', 8, 14); region(C.cheers, 10, 10, 'o');
region(tint(C.hat, 'O', 'v'), 0, 2, 'p'); region(C.hat, 0, 0, 'y', 7, 7); region(C.hat, 5, 6, 'o', 5, 9);
region(C.hat, 5, 6, 'w', 6, 8); region(C.hat, 9, 11, 'w', 3, 9); region(C.hat, 12, 12, 'o');
region(tint(tint(C.slip, '@', 'v'), '*', 'y'), 3, 4, 'o', 6, 10); region(C.slip, 3, 4, 'w', 7, 9);
region(C.slip, 3, 3, 'w', 15, 27); region(C.slip, 1, 4, 'o', 28);
// Freddy's pink party hat with yellow dots, Chica's pizza (yellow cheese, red pepperoni, orange crust)
// and white bib, and grey tables.
region(tint(F.party, 'O', 'b'), 0, 2, 'p'); tint(F.party, '*', 'y'); region(F.party, 3, 3, 'x', 5, 5); region(F.party, 3, 3, 'x', 9, 9);
region(F.party, 5, 5, 'x', 6, 8); region(F.party, 6, 6, 'w', 6, 8); region(F.party, 7, 7, 'x', 6, 8); region(F.party, 8, 9, 'G');
region(tint(C.eat, 'O', 'v'), 3, 4, 'o', 6, 10); region(C.eat, 3, 4, 'w', 7, 9); region(C.eat, 2, 5, 'y', 14); region(C.eat, 3, 3, 'y', 13, 13);
tint(C.eat, ':', 'r'); region(C.eat, 6, 6, 'o', 14); region(C.eat, 7, 7, 'w', 4, 10); region(C.eat, 8, 9, 'G');
// Foxy: a black eyepatch, a yellow eye, white teeth, a grey hook. Then the grey metal showing through
// his torn suit (chest, left hand, legs) and his brown (orange) shorts.
for (const d of [X.peek, X.half, X.far, X.run, X.near, X.scare]) tint(tint(tint(tint(d, '#', 'x'), 'o', 'y'), 'V^', 'w'), 'J', 'G');
region(X.half, 8, 8, 'G', 4, 12); region(X.half, 9, 9, 'o', 4, 12);
region(X.run, 4, 4, 'G', 4, 7); tint(X.run, 'E', 'G'); region(X.run, 6, 6, 'o'); region(X.run, 7, 8, 'G');
region(X.near, 9, 9, 'G', 6, 14); tint(X.near, 'E', 'G'); region(X.near, 11, 11, 'o'); region(X.near, 12, 12, 'G');
// The Puppet: black eye holes with white pupils, purple tear lines, red cheeks and lips, and a black
// body with white stripes on its arms.
region(P.rise, 1, 1, 'x', 5, 11); tint(P.rise, 'O', 'w'); region(P.rise, 2, 2, 'v', 5, 11);
region(P.rise, 3, 3, 'r', 4, 12); region(P.rise, 4, 4, 'r', 7, 9); region(P.rise, 6, 7, 'x'); tint(P.rise, '=', 'w');
region(P.scare, 2, 4, 'x', 10, 22); tint(P.scare, 'O', 'w'); region(P.scare, 5, 7, 'v', 11, 21);
region(P.scare, 6, 6, 'r', 7, 9); region(P.scare, 6, 6, 'r', 23, 25); region(P.scare, 8, 9, 'r', 13, 19);
region(P.scare, 13, 13, 'x'); tint(P.scare, '=', 'w');
tint(tint(tint(P.peek, '@_', 'r'), 'o', 'x'), '()', 'w');

// In a dark doorway only the eyes show: where the eyes are inside each door drawing, plus their color.
// The flashlight shows the whole drawing.
F.door.eyes = { at: findAll(F.door, 'O'), color: 'b' };
B.door.eyes = { at: findAll(B.door, 'O'), color: 'r' };
C.door.eyes = { at: findAll(C.door, 'O'), color: 'v' };
// Freddy's eyes in the office drawing (render.js draws just these while he's in the dark).
F.office.eyes = findAll(F.office, 'O');
}

// Where Freddy, Bonnie and Chica can be on each camera, and how. Each time one of them walks into a
// room, one of that room's poses is picked at random (updatePoses in game.js) and kept until they leave.
//   at: [row, column]   the top-left of the drawing in the 60 x 16 picture. It can hang off the edge
//                       (a negative column, or past the right side): that part is cut off, as if they
//                       were leaning out of the camera's view.
//   look                which drawing
//   hall: 1             standing at the near end of a hall (hallSpot), next to anyone else there
//   front: true         right up at the camera, so it's drawn in front of everyone else
//   cls                 a different color class ('sil' = a dark shape)
// On the stage Freddy is in the middle, between Bonnie and Chica.
const POSES = {
  fre: {
    stage: [{ at: [2, 20], look: SPRITES.fre.cam }],
    dining: [{ at: [3, 41], look: SPRITES.fre.cam }, { at: [6, 36], look: SPRITES.fre.stare, front: true },
      { at: [5, 39], look: SPRITES.fre.party }],
    whall: [{ hall: 1 }, { at: [5, 30], look: SPRITES.fre.far, cls: 'sil' }],
    ehall: [{ hall: 1 }, { at: [5, 22], look: SPRITES.fre.far, cls: 'sil' }],
  },
  bon: {
    stage: [{ at: [2, 4], look: SPRITES.bon.cam }, { at: [2, 3], look: SPRITES.bon.solo }],
    dining: [{ at: [3, 4], look: SPRITES.bon.cam }, { at: [6, 6], look: SPRITES.bon.sit }],
    whall: [{ hall: 1 }, { at: [2, -2], look: SPRITES.bon.stare, front: true }],
  },
  chi: {
    stage: [{ at: [2, 34], look: SPRITES.chi.cam }, { at: [2, 33], look: SPRITES.chi.cheers }],
    dining: [{ at: [3, 21], look: SPRITES.chi.cam }, { at: [2, 21], look: SPRITES.chi.hat },
      { at: [5, 20], look: SPRITES.chi.eat }],
    ehall: [{ hall: 1 }, { at: [9, 8], look: SPRITES.chi.slip }],
    whall: [{ hall: 1 }, { at: [3, 50], look: SPRITES.chi.cam }],   // peeking in from the right edge
  },
};

// ---------- the office ----------
// The middle of the office: 36 wide and 16 tall. Two posters on the wall with the vent between them (the
// vent crawlers come out of it, threats.js), the desk with the monitor in the middle, and the floor.
// Everything else is drawn on top by render.js.
const OFFICE_ART = art(String.raw`
____________________________________
 .--------.  .---------.  .--------.
 | SINCE  |  |=========|  |HI-SCORE|
 | DAY 1! |  |=========|  | 999999 |
 '--------'  '---------'  '--------'

           .-------------.
           | .---------. |
           | |         | |
           | '---------' |
  _________'-------------'_________
 |                                |
 |________________________________|
   ||                          ||
. . . . . . . . . . . . . . . . . .
 . . . . . . . . . . . . . . . . . .`);

// Where things go in the office, as [row, column] of their top-left corner.
const FREDDY_SPOT = [1, 8];        // Freddy, looming over the desk (20 wide, 12 tall)
const SCREEN_SPOT = [8, 14];       // the monitor's screen: 9 characters wide

// The office for this moment, as a grid (without visitors: render.js adds those).
const officeGrid = () => grid(OFFICE_ART, 36);

// The BACK of the office (turn around: G.back in game.js; added 2026-12-15 on request, "add turning
// around like fb3 and draft night"). Same size as the front: a boarded-up window on the left, a cork
// board of kids' drawings on the right, a low shelf on each side, and a gap in the middle where Blank
// stands (BLK_SPOT; render.js draws him and his scribbles). For now he's the only one back here; more
// are coming in a later update, so leave room.
const BACK_ART = art(String.raw`
____________________________________
 .------.                 .--------.
 |######|                 | ~~  *  |
 |=|  |=|                 |  <3  @ |
 |######|                 | THANKS |
 '------'                 '--------'




 ________                 ________
|________|               |________|
 ||    ||                 ||    ||
 ||    ||                 ||    ||
. . . . . . . . . . . . . . . . . .
 . . . . . . . . . . . . . . . . . .`);
const BLK_SPOT = [3, 8];           // Blank's top-left corner at the back (SPRITES.blk.body, 16 wide counting its indent, 11 tall)
const CRAYON_SPOT = [10, 25];      // his box of crayons, on the right-hand shelf
const backGrid = () => grid(BACK_ART, 36);
