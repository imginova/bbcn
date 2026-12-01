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
function toHtml(g) {
  return g.map(row =>
    row.map(c => c.cls ? `<span class="${c.cls}">${esc(c.ch)}</span>` : esc(c.ch)).join('')
  ).join('\n');
}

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
};

// ---------- menu icons ----------
// A tiny 3-line face of each character, used on the title, the custom night screen and the end
// screens. Written as normal strings, so a backslash is typed \\ (two of them make one).
// An eyepatch or hook on a character's RIGHT side is on the LEFT as you look at them.
const ICONS = {
  fre: [' [_] ', '[o^o]', '|>=<|'],          // Freddy: a boxy head, black top hat and bow tie
  bon: ['|\\ /|', '(o o)', '~>=<~'],         // Bonnie: long ears, a bow tie, and zany movement lines
  chi: [' \\|/ ', '(o>o)', '|EAT|'],         // Chica: orange beak, her LET'S EAT bib
  fox: ['/\\_/\\', '(# o)', 'J\\vv/'],       // Foxy: eyepatch, gold teeth, hook
  pup: ['.---.', '(o o)', '(@v@)'],          // the Puppet: white mask, red cheeks and lips
};
// Accent masks for the icons (see "accent colors" above).
const ICON_ACCENTS = {
  fre: [' xxx', ' b b', ' xxx'],          // Freddy: black hat and bow tie, blue eyes
  bon: ['', ' r r', ' xxx'],              // Bonnie: red eyes, black bow tie
  chi: ['', ' vov'],                      // Chica: violet eyes, orange beak
  fox: ['', ' x y', '  kk'],              // Foxy: black eyepatch, yellow eye, gold teeth
  pup: ['', '', ' rrr'],                  // the Puppet: red cheeks and lips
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
// The inside of each camera's room: 9 lines of 38 characters (frame() adds the border).
const ROOM_ART = {
  stage: String.raw`
 *  .  *  .  *  .  *  .  *  .  *  .  *
 /\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
 |                                  |
 |                                  |
 |                                  |
 |__________________________________|
 ||   FIVE  GAMER  NIGHTS  LIVE!   ||
 ||                                ||
 ''''''''''''''''''''''''''''''''''''`,
  dining: String.raw`
   ^      ^      ^      ^      ^
  [=]    [=]    [=]    [=]    [=]
 .----------.          .----------.
 | o  o  o  |          | o  o  o  |
 '----------'          '----------'

     .----------------------.
     | o  o  o  o  o  o  o  |
     '----------------------'`,
  cove: String.raw`
  .--------------------------------.
  | ~~~~~~~~ OUT OF ORDER ~~~~~~~~ |
  '--------------------------------'
     ||||||||||||||||||||||||||||
     ||||||||||||||||||||||||||||
     ||||||||||||||||||||||||||||
     ||||||||||||||||||||||||||||
     ||||||||||||||||||||||||||||
   ================================`,
  whall: String.raw`
 |\                                 /|
 | \    .-------.    .-------.     / |
 |  |   | GAME  |    | OVER? |    |  |
 |  |   '-------'    '-------'    |  |
 |  |                             |  |
 |  |                             |  |
 | /                               \ |
 |/  . . . . . . . . . . . . . . .  \|
 '------------------------------------'`,
  ehall: String.raw`
 |\                                 /|
 | \         .-----------.         / |
 |  |        | WET FLOOR |        |  |
 |  |        '-----------'        |  |
 |  |            /\               |  |
 |  |           /  \              |  |
 | /           '----'              \ |
 |/  , , , , , , , , , , , , , , ,  \|
 '------------------------------------'`,
  arcade: String.raw`
  .-----.  .-----.  .-----.  .-----.
  |[###]|  |[###]|  |[###]|  |[###]|
  | o.o |  | :-: |  | <*> |  | o.o |
  |_____|  |_____|  |_____|  |_____|
  '-----'  '-----'  '-----'  '-----'


   INSERT COIN           HIGH SCORE
 . . . . . . . . . . . . . . . . . .`,
  prize: String.raw`
   .--.   .---.   .--.
   |[]|   | ? |   |[]|    PRIZES!
   '--'   '---'   '--'

          .------------------.
          |  ~ music  box ~  |
          |                  |
          '------------------'
`,
};
// The String.raw blocks above start with a line break (so they line up nicely in the code);
// .slice(1) drops that first empty line, and split('\n') cuts each into its 9 lines.
for (const room in ROOM_ART) ROOM_ART[room] = ROOM_ART[room].split('\n').slice(1);

// Where people stand in each room: [row, column] of the top-left of their small drawing,
// counted in the framed 40 x 11 camera picture (row 0 and column 0 are the border).
// (On the stage Freddy is in the middle, between Bonnie and Chica.)
const FREDDY_SLOTS = { stage: [3, 17], dining: [7, 30], whall: [5, 16], ehall: [5, 22] };
const BONNIE_SLOTS = { stage: [3, 8], dining: [3, 13], arcade: [6, 15], whall: [5, 6] };
const CHICA_SLOTS = { stage: [3, 25], dining: [3, 21], ehall: [5, 28], whall: [5, 26] };

// ---------- the characters' drawings ----------
// Each one is a list of lines. `cam` is the small camera version, `door` fits a doorway,
// `office` is drawn in the office, and `scare` is the big jumpscare (shown at about 2.2x size).
const art = s => s.split('\n').slice(1);   // same trick as ROOM_ART: drop the first empty line
const SPRITES = {
  fre: {
    cam: art(String.raw`
 [_]
[o^o]
|>=<|`),
    // In a doorway: tall and boxy, built out of [ ] blocks.
    door: art(String.raw`
   ___
  |___|
n[_____]n
[ o   o ]
[   ^   ]
[ |vvv| ]
[ '---' ]
 [_>=<_]
 |     |
 |     |
 |_____|
 |  |  |
 |__|__|`),
    // In your office, looming over the desk. Unlit he's only a dark shape with glowing eyes;
    // the flashlight shows all of him (render.js).
    office: art(String.raw`
       _____
      |     |
    __|_____|__
 .-.[         ].-.
(   [  O   O  ]   )
 '-'[    ^    ]'-'
    [  |vvv|  ]
    [  '---'  ]
   /[___>=<___]\
  / |         | \
 /  |         |  \
    |____|____|`),
    scare: art(String.raw`
         _______
        |       |
      n_|_______|_n
     [             ]
     [  (O)   (O)  ]
     [      ^      ]
     [   .-----.   ]
     [   |vvvvv|   ]
     [   |^^^^^|   ]
     [   '-----'   ]
     [_____>=<_____]
     |             |`),
  },
  bon: {
    cam: art(String.raw`
 |\ /|
~(o o)~
 /[=]>`),
    // In the left doorway: lanky, guitar in hand, shaking with movement lines.
    door: art(String.raw`
 /|  |\
 ||  ||
 /    \
| O  O |
|  ww  |
 \____/
~ >==< ~
 /|  |\
 |[#]==>
 |    |
~/    \~
 |    |
 /    \ `),
    scare: art(String.raw`
  ~   /\         /\   ~
 ~   |  |       |  |   ~
     |  |       |  |
      \  \_____/  /
  ~   /           \   ~
     |   O     O   |
 ~   |      w      |   ~
     |  |\/\/\/\|  |
     |  |/\/\/\/|  |
      \___________/
    ~    >===<  [#]====>`),
  },
  chi: {
    cam: art(String.raw`
  \|/
 (o>o)
(|EAT|)c`),
    // In a doorway (either one: she sometimes fakes you out). Big and round, her bib running down into
    // an apron, and her cupcake held out in front, staring at nothing.
    door: art(String.raw`
  \ | /
 .-----.
/ O   O \
|  /\   |
|  \/   |
 \_____/
(.-----.)
(|LET'S|)
(| EAT |)
(|_____|)
  ,^,
 (._.)
 \===/`),
    scare: art(String.raw`
        \ | /
     .---------.
    /  O     O  \
   |     /\      |
   |     \/      |
    \___________/
  (.-------------.)
  (| LET'S EAT!!! |)
  (|             |)     ,^,
  (|_____________|)    (._.)
                       \===/`),
  },
  // Foxy: eyepatch over his right eye, a hook on his right hand. His camera poses are below.
  fox: {
    scare: art(String.raw`
   /\               /\
  /  \_____________/  \
  |  \                |
  |  (###)   ( o )    |
  |    \    /\        |
  |   |\/\/\/\/\/\|   |
   \  |/\/\/\/\/\/|  /
J__ \_____________/`),
  },
  pup: {
    peek: art(String.raw`
( @  @ )`),
    scare: art(String.raw`
       .---------.
      /           \
     |  ( )   ( )  |
     |   \     /   |
     |  (@)   (@)  |
     |     ___     |
     |    /   \    |
      \   '---'   /
       '---------'
        | | | | |`),
  },
};
// Foxy's camera poses: peeking out of the cove (his good eye), half out, running.
SPRITES.fox.peek = art(String.raw`
 /\
(o|
 \|`);
SPRITES.fox.half = art(String.raw`
  /\_/\
 (#  o )
 |  ^  |
 |/\/\/|`);
SPRITES.fox.run = art(String.raw`
 /\_/\
(#  o)>
 /|  |J`);

// ---------- the accent masks ----------
// Freddy: black hat and bow tie, blue eyes.
SPRITES.fre.cam.accent = [' xxx', ' b b', ' xxx'];
SPRITES.fre.door.accent = art(String.raw`
   xxx
  xxxxx

  b   b



   xxx`);
SPRITES.fre.office.accent = art(String.raw`
       xxxxx
      xxxxxxx
    xxxxxxxxxxx

       b   b



        xxx`);
SPRITES.fre.scare.accent = art(String.raw`
         xxxxxxx
        xxxxxxxxx
       xxxxxxxxxxx

         b     b





           xxx`);
// In a dark doorway only the eyes show: [row, column] of each eye inside the door drawing, plus the
// accent letter for the eyes' color. The flashlight shows the whole drawing.
SPRITES.fre.door.eyes = { at: [[3, 2], [3, 6]], color: 'b' };
// Bonnie: red eyes, black bow tie, a gold guitar.
SPRITES.bon.cam.accent = ['', '  r r', '  kkk'];
SPRITES.bon.door.accent = art(String.raw`



  r  r


  xxxx

  kkkkkk`);
SPRITES.bon.door.eyes = { at: [[3, 2], [3, 5]], color: 'r' };
SPRITES.bon.scare.accent = art(String.raw`





         r     r




         xxxxx  kkkkkkk`);
// Chica: violet eyes, orange beak, a pink cupcake with a yellow candle.
SPRITES.chi.cam.accent = ['', '  vov', '       p'];
SPRITES.chi.door.accent = art(String.raw`


  v   v
   oo
   oo





   y
 ppppp
 ppppp`);
SPRITES.chi.door.eyes = { at: [[2, 2], [2, 6]], color: 'v' };
SPRITES.chi.scare.accent = art(String.raw`


       v     v
         oo
         oo



                         y
                       ppppp
                       ppppp`);
// Foxy: a black eyepatch, a yellow eye, gold teeth.
SPRITES.fox.peek.accent = ['', ' y'];
SPRITES.fox.half.accent = ['', '  x  y'];
SPRITES.fox.run.accent = ['', ' x  y'];
SPRITES.fox.scare.accent = art(String.raw`


     x
     xxxxx     y

      kkkkkkkkkkkkkk
      kkkkkkkkkkkkkk`);
// The Puppet: purple tear stripes, red cheeks and red lips.
SPRITES.pup.scare.accent = art(String.raw`



         v     v
        rrr   rrr

          rrrrr
          rrrrr`);
SPRITES.pup.peek.accent = ['  r  r'];

// ---------- the office ----------
// The middle of the office: 36 wide and 16 tall. Two posters on the wall, the desk with the monitor
// in the middle, and the floor. Everything else is drawn on top by render.js.
const OFFICE_ART = art(String.raw`
____________________________________
 .--------.             .--------.
 | SINCE  |             |HI-SCORE|
 | DAY 1! |             | 999999 |
 '--------'             '--------'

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
const FREDDY_SPOT = [1, 9];        // Freddy, looming over the desk (18 wide, 12 tall)
const SCREEN_SPOT = [8, 14];       // the monitor's screen: 9 characters wide

// The office for this moment, as a grid (without visitors: render.js adds those).
const officeGrid = () => grid(OFFICE_ART, 36);
