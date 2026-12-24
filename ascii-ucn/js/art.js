/* =====================================================================
   art.js: the shared ASCII pictures (camera rooms, the office, the vent
   and duct maps), and the tools that draw them.

   How drawing works in this game:
   A picture is a GRID: a list of rows, each row a list of cells.
   Each cell is one character plus an optional CSS class for its color:
       { ch: 'O', cls: 'c-bon' }
   We build a grid from plain text, draw characters into it (Bonnie in
   a doorway, Freddles on the desk...), then turn the grid into HTML
   with toHtml() and drop it into a <pre> block on the page.

   Each character's own drawings live with its rules, in its
   chars-...js file.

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
const escText = s => Array.from(s).map(esc).join('');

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

// Drawings are written as String.raw blocks that start with a line break (so they line up nicely in
// the code). art() drops that first empty line and cuts the rest into lines.
const art = s => s.split('\n').slice(1);

// Draw a drawing (a list of text lines) into grid g with its top-left corner at row r, column c,
// in the CSS class `cls`. Spaces INSIDE a line (between its first and last real character) are
// drawn too, so the drawing hides what's behind it; the spaces around it are left see-through.
// If the drawing has an accent mask (lines.accent, see "accent colors" below), the cells it marks get
// a second color on top of `cls`.
function sprite(g, r, c, lines, cls) {
  r = Math.round(r); c = Math.round(c);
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

// Add a class to every cell of a box in the grid (to make a whole area clickable, for example).
function tag(g, r, c, h, w, cls) {
  for (let i = r; i < r + h; i++) for (let k = c; k < c + w; k++) {
    if (g[i] && g[i][k]) g[i][k] = { ch: g[i][k].ch, cls: g[i][k].cls ? g[i][k].cls + ' ' + cls : cls };
  }
}

// Put a +----+ border around some lines of text.
const frame = (inner, w) => [
  '+' + '-'.repeat(w) + '+',
  ...inner.map(line => '|' + line.padEnd(w).slice(0, w) + '|'),
  '+' + '-'.repeat(w) + '+',
];

// How wide and tall a drawing is.
const artW = lines => Math.max(...lines.map(l => l.length));

// ---------- accent colors ----------
// A few drawings get a second color on some cells (eyes, hats, bow ties...). A MASK is a copy of a
// drawing's shape, attached as drawing.accent. Each letter in it colors the character in the same place
// in the drawing (the colors are the acc-... classes in style.css); a space leaves it in the
// character's main color. sprite() reads the mask, so the color shows wherever the drawing is used.
const ACCENT = {
  r: 'acc-red', o: 'acc-orange', y: 'acc-yellow', g: 'acc-green', b: 'acc-blue', v: 'acc-violet',
  p: 'acc-pink', k: 'acc-gold', c: 'acc-sky', l: 'acc-lime', B: 'acc-bonbon', x: 'acc-black',
  w: 'acc-white', G: 'acc-grey', m: 'acc-magenta', n: 'acc-brown',
};
// Give a drawing an accent mask (written like a drawing). Returns the drawing, so it can be used inline.
function accent(lines, maskText) { lines.accent = art(maskText); return lines; }

// One line of text as HTML, with the characters its accent mask marks wrapped in their color.
const accentText = (line, mask = '') => Array.from(line).map((ch, k) =>
  ACCENT[mask[k]] ? `<span class="${ACCENT[mask[k]]}">${esc(ch)}</span>` : esc(ch)).join('');

// ---------- menu icons ----------
// Each character has a tiny 3-line face (`icon` in its chars-...js entry), used on the title, the custom
// night grid, the pause list and the end screens.
const iconLines = c => c.icon.map((line, i) => accentText(line, (c.iconAccent || [])[i]));
const iconHtml = (c, extra = '') => `<span class="icon c-${c.id}${extra}" title="${c.name}">${iconLines(c).join('\n')}</span>`;
// Just the face line, for places with room for only one line.
const faceHtml = c => `<span class="face-mini c-${c.id}" title="${c.name}">${iconLines(c)[1]}</span>`;

// ---------- camera rooms ----------
// The inside of each camera's room: 9 lines of 38 characters (frame() adds the border, so a camera
// picture is 40 wide and 11 tall, and row 0 / column 0 are the border).
const ROOM_ART = {
  stage: String.raw`
 *  .  *  .  *  .  *  .  *  .  *  .  *
 /\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/
 |                                  |
 |                                  |
 |                                  |
 |__________________________________|
 ||    o        o        o        ||
 ||   /|\      /|\      /|\       ||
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
 |  |   | PARTY |    | TIME! |    |  |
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
 |  |                             |  |
 |  |                             |  |
 | /                               \ |
 |/  , , , , , , , , , , , , , , ,  \|
 '------------------------------------'`,
  prize: String.raw`
   .--.   .---.   .--.
   |[]|   | ? |   |[]|    PRIZES!
   '--'   '---'   '--'

          .------------------.
          |  ~ music  box ~  |
          |                  |
          '------------------'
`,
  aud: String.raw`
  .-----------------------------.
  |  F U N T I M E   S H O W !  |
  '-----------------------------'
   )                           (
   )                           (
   )                           (
   )                           (
  _)___________________________(_
 /_______________________________\ `,
  back: String.raw`
 .---. .---. .---.       [ ][ ][ ]
 |o o| |x x| |o -|       [ ][ ][ ]
 '---' '---' '---'       ---------
  heads on a shelf       spare parts



   __     ___      ####        __
  |__|   |___|     ####       |__|
 ------------------------------------`,
  parts: String.raw`
  .----------.             .-------.
  | CHARGING |             |  # #  |
  |   POD    |             |  # #  |
  '----------'             '-------'
  |          |              wires
  |          |            ~~~~~~~~~
  |          |
  '----------'
 ------------------------------------`,
  kitchen: String.raw`
 .--------------------------------.
 |  DRINK STATION ~ fill a cup ~  |
 '--------------------------------'



  ________________________________
 |________________________________|
 ------------------------------------`,
  storage: String.raw`
 .------.  .------.  .------.
 | BOX  |  | BOX  |  | BOX  |   ||
 '------'  '------'  '------'   ||
 .------.  .------.             ||
 | BOX  |  | BOX  |            _||_
 '------'  '------'

  [=====]          [=====]
 ------------------------------------`,
  toy: String.raw`
   .--.  .---.   .-.   .--.
   |[]|  |   |   (_)   |[]|   TOYS!
   '--'  '---'   / \   '--'

      .-----------------------.
      |                       |
      |                       |
      '-----------------------'
 ------------------------------------`,
};
for (const room in ROOM_ART) ROOM_ART[room] = ROOM_ART[room].split('\n').slice(1);
// The camera picture of a room before anyone is drawn in it.
const roomGrid = room => grid(frame(ROOM_ART[room], 38), 40, 'dim');

// The drink taps in the Kitchen (for the Lemonade and Fruit Punch Clowns): [row, column] of each
// tap's top left, in the camera picture. Each tap is 6 wide and 3 tall.
const DRINKS = {
  lemonade: { label: 'LEMN', cls: 'drink-lemon' },   // (4 letters fit on a tap)
  punch:    { label: 'PNCH', cls: 'drink-punch' },
  soda:     { label: 'SODA',  cls: 'drink-soda' },
  water:    { label: 'H2O', cls: 'drink-water' },
};
const TAP_SPOTS = { lemonade: [4, 3], punch: [4, 11], soda: [4, 19], water: [4, 27] };

// ---------- the office ----------
// The middle of the office: 36 wide and 16 tall. Two windows (Phantom Freddy forms in them), a poster,
// the desk with the monitor in the middle, and the floor. The duct opening is on the left wall and the
// vent (with its vent door) on the right. Visitors are drawn on top by render.js.
const OFFICE_ART = art(String.raw`
____________________________________
 .------.                  .------.
 |      |   .----------.   |      |
 |      |   | o  ^  #  |   |      |
 |      |   '----------'   |      |
 '------'                  '------'
           .-------------.
           | .---------. |
           | |         | |
           | '---------' |
  _________'-------------'_________
 |                                |
 |________________________________|
   ||                          ||
. . . . . . . . . . . . . . . . . .
 . . . . . . . . . . . . . . . . .`);
const OFFICE_W = 36, OFFICE_H = 16;

// Where things are in the office, as [row, column] of their top-left corner.
const WINDOW_SPOTS = { L: [2, 2], R: [2, 28] };   // the inside of each window: 6 wide, 3 tall
const SCREEN_SPOT = [8, 14];      // the monitor's screen: 9 characters wide
const FAN_SPOT = [7, 27];         // the desk fan, on the right of the desk
const DUCT_SPOT = [6, 1];         // the duct opening (left wall)
const VENT_SPOT = [6, 29];        // the vent and its vent door (right wall)

const FAN_BLADES = ['--', '\\|', '||', '|/'];

// The office for this moment, as a grid (without the visitors: render.js adds those).
function officeGrid(now) {
  const g = grid(OFFICE_ART, OFFICE_W, '');
  const fanOn = G.fan && !sysOff('fan');
  const blades = fanOn ? FAN_BLADES[Math.floor(now / 70) % 4] : '--';
  sprite(g, FAN_SPOT[0], FAN_SPOT[1], [' .--. ', `( ${blades} )`, " '||' "], fanOn ? 'fan on' : 'fan');
  if (crawlersOn('duct')) write(g, DUCT_SPOT[0], DUCT_SPOT[1], '[###]', G.heater && !sysOff('heater') ? 'heater on' : 'dim');
  if (crawlersOn('vent')) write(g, VENT_SPOT[0], VENT_SPOT[1], G.ventDoor ? '[===]' : '[   ]', G.ventDoor ? 'vent-shut' : 'dim');
  return g;
}

// ---------- the doorways ----------
// Each doorway is a 12 x 16 picture: the door frame, and the door itself when it's shut.
const DOOR_OPEN = art(String.raw`
.----------.
|          |
|          |
|          |
|          |
|          |
|          |
|          |
|          |
|          |
|          |
|          |
|          |
|          |
|          |
'----------'`);
const DOOR_SHUT = art(String.raw`
.----------.
|##########|
|##########|
|##########|
|##########|
|##########|
|##########|
|##=####=##|
|##########|
|##########|
|##########|
|##########|
|##########|
|##########|
|##########|
'----------'`);
const DOOR_W = 12;

// ---------- the VENTS tab: two maps ----------
// Both maps are 3 rows of 5 rooms, drawn as a 40 x 11 picture like a camera's. Each room is a box with
// its name in the top border (END for an opening into your office, and a * on the right vent's three
// snare rooms); inside, the letters of whoever is there (see each crawler's `letter`). The bottom border
// shows what's going on in that room: <)) where the audio lure plays, ZAP where the controlled shock is
// winding up, and [#] where the vent snare is set. Every cell of a box carries "vroom vr-vent-v5" (or
// similar), so a click anywhere in it knows which room it was (input.js).
// Like Five Nights at Frickbear's 3, the ducts don't show crawlers all the time: a letter flashes up
// for DUCT_SHOW seconds after it moves, and for a moment every DUCT_BLINK seconds.
const DUCT_SHOW = 1.5, DUCT_BLINK = 4;
function mapGrid(sys) {
  const m = MAPS[sys], g = blank(40, 11);
  const inner = 5;   // 5 boxes of 7 columns, 1 column apart, fill the 40-column picture
  for (const id in m.rooms) {
    const { r, c } = m.rooms[id];
    const top = 1 + r * 3, left = 1 + c * (inner + 3);
    const end = isEnd(sys, id), snareRoom = sys === 'vent' && m.snares.includes(id);
    const name = end ? 'END' : id.toUpperCase();
    const lines = ['+' + ('-' + name + (snareRoom ? '*' : '') + '-'.repeat(inner)).slice(0, inner) + '+', '|' + ' '.repeat(inner) + '|', '+' + '-'.repeat(inner) + '+'];
    const hit = `vroom vr-${sys}-${id}`;
    lines.forEach((line, i) => write(g, top + i, left, line, hit + (end ? ' end-room' : snareRoom ? '' : ' dim')));
    if (sys === 'duct' && G.lure && G.lure.room === id) write(g, top + 2, left + 1, '<))', hit + ' lure');
    if (sys === 'vent' && G.snare === id) write(g, top + 2, left + 1, '[#]', hit + (sysOff('vents') ? ' dim' : ' zap'));
    if (sys === 'vent' && G.vshock && G.vshock.room === id) write(g, top + 2, left + 1, 'ZAP', hit + ' zap');
    let col = left + 1;
    for (const me of G.insts) {
      if (me.done || col > left + inner) continue;
      // A crawler is shown by its `letter`; a character can also give its own ventPos(me) instead.
      const p = me.def.ventPos ? me.def.ventPos(me) : me.def.sys && me.room ? { sys: me.def.sys, room: me.room, letter: me.def.letter } : null;
      if (!p || p.sys !== sys || p.room !== id) continue;
      if (sys === 'duct' && !end && G.real - (me.movedAt || 0) > DUCT_SHOW && G.real % DUCT_BLINK > 0.6) continue;
      write(g, top + 1, col, p.letter, hit + ' ' + charCls(me));
      col += 2;
    }
    for (let k = 1; k <= inner; k++) if (!g[top + 1][left + k].cls) g[top + 1][left + k].cls = hit;
  }
  return g;
}
