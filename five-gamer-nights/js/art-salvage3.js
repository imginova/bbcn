/* =====================================================================
   art-salvage3.js: the pictures for the update of 2026-12-15:
     - Flipside's six animatronics (RWQFSFASXC, Toy Foxy, Watermelon
       Chica, Virtua Freddy, Chica's Magic Rainbow, Mal-hare)
     - the secret route's four hidden friends (the White Rabbit,
       Nightmarionette, Scrap Trap, Old Man Consequences)
     - the Angel (Night 6) and her halo
     - Flipside's rooms and furniture, and the glitches you walk through
       to go deeper (art-places.js has its map)

   It works exactly like art-salvage.js and art-salvage2.js: art() turns
   a drawing into lines, tint() / region() add second colors, and eyes are
   the capital letter O (findAll finds them to make them glow). Hand-made
   ASCII fan art of how each character looks, plain ASCII only, and a
   drawing can't END with \ right before the closing backtick.
   ===================================================================== */

// ---------- menu icons (5 wide, 3 tall; normal strings, so \\ is one backslash) ----------
Object.assign(ICONS, {
  rwq: ['|\\ /|', '(o o)', '#WWW#'],     // RWQFSFASXC: a glitched shadow Bonnie, white eyes and teeth
  tfx: ['/\\_/\\', '*o o*', ' >o< '],    // Toy Foxy: white and pink, rosy cheeks, a bow tie
  wmc: ['.---.', '(o.o)', ':.:.:'],      // Watermelon Chica: a watermelon head full of seeds
  vfr: ['/\\_/\\', '[o o]', '\\_=_/'],   // Virtua Freddy: flat, blocky 3D shapes
  cmr: ['.~~~.', '(^o^)', '|   |'],      // Chica's Magic Rainbow: a grinning rainbow on a pole
  mhr: ['|| ||', '(o o)', '>[=]<'],      // Mal-hare: a rabbit in a vest and bow tie
  wrb: ['|| ||', '(o o)', '(@)  '],      // the White Rabbit: tall ears, a pocket watch
  nmr: ['.---.', '(O_O)', 'VVVVV'],      // Nightmarionette: a white mask over a mouth of teeth
  sct: ['| _/ ', '(o%o)', '[VVV]'],      // Scrap Trap: one snapped ear, scrap and teeth
  omc: [' __/ ', '(o o)', '~~~~~'],      // Old Man Consequences: a fishing rod over dark water
  ang: [' --- ', '\\o o/', ' /_\\ '],  // the Angel: a halo, eyes between two wings (for the pause panel on Night 6)
});
Object.assign(ICON_ACCENTS, {
  rwq: ['', ' w w ', 'xwwwx'],
  tfx: ['p   p', 'p y p', ' ppp '],
  wmc: ['ggggg', ' xrx ', 'rxrxr'],
  vfr: ['', ' c c ', ' xxx '],
  cmr: ['rygcb', ' xyx ', ''],
  mhr: ['', ' y y ', ' vxv '],
  wrb: ['', ' r r ', 'kkk '],
  nmr: ['wwwww', 'wxwxw', 'wwwww'],
  sct: ['', ' g g ', ' www '],
  omc: ['  G  ', ' g g ', 'bbbbb'],
  ang: [' yyy ', ' w w ', ''],
});

// ---------- the drawings ----------
Object.assign(SPRITES, {
  // RWQFSFASXC: a glitched, shadowy Bonnie (from FNaF World): a black shape with white eyes and a white
  // grin, its edges breaking up into random characters (# % are the glitches).
  rwq: {
    body: art(String.raw`
   .-.  .-.
   |#|  |%|
   | |  | |
  .'#'--'%'.
  |  O  O  |
  | .WWWW. |
  '.______.'
  #/|    |\%
 % |  #   | #
   |______|
   [_]  [_]`),
    scare: art(String.raw`
       .-.          .-.
       |%|          |#|
       | |          | |
       | |          | |
   #.--' '----------' '--.%
   /                      \
  |     .---.    .---.     |
  |    (  O  )  (  O  )    |
  |     '---'    '---'     |
  |  .------------------.  |
  |  |WWWWWWWWWWWWWWWWWW|  |
  |  |MMMMMMMMMMMMMMMMMM|  |
   \ '------------------' /
  %#'-.______________.-'#%`),
  },
  // Toy Foxy: the shiny white and pink toy fox (FNAF 2's first look at Mangle): rosy cheeks, pink lipstick,
  // a pink bow tie and a white belly.
  tfx: {
    body: art(String.raw`
   /\     /\
  /  \___/  \
 | *O     O* |
 |   \ v /   |
  \  '---'  /
   '-.>o<.-'
   _/|   |\_
  /  | o |  \
     |___|
     |   |
    (_) (_)`),
    cam: art(String.raw`
  /\     /\
 /  \___/  \
| *O     O* |
|   \ v /   |
 \  '---'  /
  '-.>o<.-'
  _/|   |\_
 /  | o |  \
    |___|
    |   |
   (_) (_)`),
    scare: art(String.raw`
     /\                  /\
    /  \                /  \
   /    \______________/    \
   |                        |
   |   ( O )        ( O )   |
   | *   '-'   .--.  '-'  * |
   |          (    )        |
   |    .-------------.     |
   |   /VVVVVVVVVVVVVVV\    |
   |  |                 |   |
    \  \^^^^^^^^^^^^^^^/   /
     '-.'-------------'.-'
         >===( o )===<`),
  },
  // Watermelon Chica: Chica with a watermelon for a head: a green rind, red flesh and black seeds for a
  // face, her LET'S EAT bib underneath.
  wmc: {
    body: art(String.raw`
    .--------.
   /==========\
  |  :  O  O : |
  | :  .--.  : |
  |  : '::' :  |
   \__________/
   .-'------'-.
  / |LET'S |  \
 |  | EAT  |   |
    |______|
    |_|  |_|`),
    door: art(String.raw`
 .------.
/========\
| :O  O: |
|: .--. :|
| :'::': |
 \______/
 |LET'S|
 | EAT |
 |_____|
 |_| |_|`),
    scare: art(String.raw`
        .------------------.
      .'===================='.
     /========================\
    |   :     .--.  .--.   :   |
    | :      (  O )( O  )    : |
    |    :    '--'  '--'  :    |
    |  :   .--------------.  : |
    | :   / : : : : : : : :\ : |
    |   :| : : : : : : : : |:  |
    |  :  \: : : : : : : : /   |
     \ :   '--------------' : /
      '.____________________.'`),
  },
  // Virtua Freddy: Freddy made of flat, old-fashioned 3D shapes: triangles and blocks instead of curves.
  vfr: {
    body: art(String.raw`
    _[__]_
  /\[____]/\
 /__\    /__\
  |  O  O  |
  |  /\/\  |
  |_\____/_|
  /|  /\  |\
 / | /  \ | \
   |/____\|
   /\    /\
  /__\  /__\ `),
    // The glitch he leaves on a camera: something that just looks off.
    off: art(String.raw`
 /\_/\
[ O O ]
 \_=_/`),
    scare: art(String.raw`
          ___[______]___
         /\  [______]  /\
        /  \          /  \
       /____\________/____\
       |                  |
       |   /\        /\   |
       |  /O \      / O\  |
       |  \__/      \__/  |
       |      /\  /\      |
       |    /VVVVVVVV\    |
       |   <          >   |
       |    \^^^^^^^^/    |
        \________________/`),
  },
  // Chica's Magic Rainbow (FNAF 6): a grinning rainbow arch on a pole, with a big happy face.
  cmr: {
    body: art(String.raw`
   .~~~~~~~~.
  /~~~~~~~~~~\
 /~~~/    \~~~\
|~~~| O  O |~~~|
|~~~| \__/ |~~~|
     \    /
      |  |
      |  |
      |  |
     _|__|_`),
    // The little version that chases your mouse (render.js).
    chase: art(String.raw`
.~~~~.
(O^^O)`),
    scare: art(String.raw`
        .~~~~~~~~~~~~~~~~~~.
      .~~~~~~~~~~~~~~~~~~~~~~.
     /~~~~~~~/        \~~~~~~~\
    /~~~~~~~|  .-.  .-. |~~~~~~\
   |~~~~~~~~| ( O )( O )|~~~~~~~|
   |~~~~~~~~|  '-'  '-' |~~~~~~~|
   |~~~~~~~~| .--------.|~~~~~~~|
   |~~~~~~~~|/VVVVVVVVVV\~~~~~~~|
   |~~~~~~~~|\^^^^^^^^^^/~~~~~~~|
             '--------'
                |  |`),
  },
  // Mal-hare: a tall, grinning rabbit mascot in a vest and bow tie, a bit crooked.
  mhr: {
    body: art(String.raw`
    || ||
    || ||
   .''-''.
   | O O |
   | \_/ |
   '.___.'
  _/>[=]<\_
 / |[: :]| \
   |[___]|
    |  |
   _|  |_`),
    scare: art(String.raw`
          ||        ||
          ||        ||
          ||        ||
       .--''--------''--.
      /                  \
     |   .--.      .--.   |
     |  ( O  )    (  O )  |
     |   '--'      '--'   |
     |    .----------.    |
     |   / VVVVVVVVVV \   |
      \  \ ^^^^^^^^^^ /  /
       '-.'----------'.-'
         >===[====]===<`),
  },
  // The White Rabbit: a keeper of time, in a waistcoat, holding up a pocket watch (@).
  wrb: {
    body: art(String.raw`
    || ||
    || ||
   .'| |'.
   | O O |
   |  v  |
   '.___.'
  .-'[=]'-.
 (@)|[: :]|\
    |[___]|
    |  |  |
   _|  |  |_`),
    scare: art(String.raw`
           ||      ||
           ||      ||
           ||      ||
        .--''------''--.
       /                \
      |   .--.    .--.   |
      |  ( O  )  (  O )  |
      |   '--'    '--'   |
      |       \  /       |
      |    .--------.    |
      |   /VVVVVVVVVV\   |
       \  \^^^^^^^^^^/  /
        '-.__________.-'
     .---.
    ( 12  )  tick, tock...
     '---'`),
  },
  // Nightmarionette: a tall nightmare puppet: a cracked white mask with purple tear lines, a mouth of
  // jagged teeth, long clawed fingers and striped arms.
  nmr: {
    body: art(String.raw`
    .-----.
   / O   O \
   |  | |  |
   | VVVVV |
    \^^^^^/
  /|'-----'|\
 /=|       |=\
//=|       |=\\
| \|       |/ |
    |     |
    |_____|`),
    cam: art(String.raw`
   .-----.
  / O   O \
  |  | |  |
  | VVVVV |
   \^^^^^/
 /|'-----'|\
/=|       |=\
=/|       |\=
  |       |
  |       |
  |_______|`),
    scare: art(String.raw`
          .-------------.
       .-'               '-.
      /    .---.   .---.    \
     |    (  O  ) (  O  )    |
     |     '-|-'   '-|-'     |
     |       |       |       |
     |  .-----------------.  |
     |  |VVVVVVVVVVVVVVVVV|  |
     |  |                 |  |
     |  |^^^^^^^^^^^^^^^^^|  |
      \ '-----------------' /
  \\\ '-._______________.-' ///`),
  },
  // Scrap Trap: a burnt heap of a rabbit (FNAF 6's Springtrap after the fire): one ear snapped, scrap
  // plates, wires, and the rotten grin.
  sct: {
    body: art(String.raw`
    |   _/
    |  //
  .-'--'-.
  | O  %O|
  |.-vv-.|
  ||WWWW||
  '.____.'
  /|%  ~|\
 ~ |  % | ~
   |____|
   [_]~[_]`),
    scare: art(String.raw`
       |              ___/
       |             //
       |            //
    .--'------------'--.
   /  %%                \
  |    .--.      .--.    |
  |   ( O  )    (  O )   |
  |    '--'  %   '--'    |
  |  .----------------.  |
  |  |WWWWWWWWWWWWWWWW|  |
  |  |                |  |
  |  |MMMMMMMMMMMMMMMM|  |
   \ '----------------' /
  ~ '-._____%________.-' ~`),
  },
  // Old Man Consequences (FNaF World): a hunched red figure with glowing green eyes, sitting at the
  // bottom of everything with his fishing rod over black water.
  omc: {
    body: art(String.raw`
          __/
    .--. /
   ( O O)/
   /'--'\
  / |  | \
    |__|
  ~~~~~~~~~~~
 ~~~~~~~~~~~~~`),
    scare: art(String.raw`
                          ____/
         .----------.    /
       .'            '. /
      /   .--.  .--.   \
     |   ( O  )(  O )   |
     |    '--'  '--'    |
     |      /    \      |
      \    '------'    /
       '.____________.'
   ~~~~~~~~~~~~~~~~~~~~~~~~~~~
  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`),
  },
  // The Angel (Night 6): a pale figure with a halo and wings, blank glowing eyes.
  ang: {
    // Swooping down into your office.
    office: art(String.raw`
          .----.
         ( ---- )
\\\\      .----.      ////
 \\\\\   / O  O \   /////
  \\\\\  \  --  /  /////
   \\\\\_/'----'\_/////
    \\\\  |    |  ////
     \\\  |    |  ///
          |____|`),
    // Glaring in a doorway.
    door: art(String.raw`
  (----)
  .----.
 / O  O \
 \  --  /
\/'----'\/
\\|    |//
 \|    |/
  |    |
  |____|`),
    scare: art(String.raw`
              .-----------.
             ( ----------- )
\\\\\\\\       .-------.       ////////
 \\\\\\\\    .'         '.    ////////
  \\\\\\\\  /  .--. .--.  \  ////////
   \\\\\\\\|  ( O )( O )  |////////
    \\\\\\\|   '--' '--'  |///////
     \\\\\\|   .-------.  |//////
      \\\\\|  / VVVVVVV \ |/////
           \  \ ^^^^^^^ / /
            '-.'-------'.-'`),
    // Her halo, flying at you (render.js puts it in #halo).
    halo: art(String.raw`
 .-----.
( ----- )
 '-----'`),
  },
});

// Accent colors.
{
  const S = SPRITES;
  // RWQFSFASXC: white eyes and teeth, the glitches flickering.
  for (const d of [S.rwq.body, S.rwq.scare]) tint(tint(tint(d, 'O', 'w'), 'WM', 'w'), '#%', 'x');
  // Toy Foxy: pink ears and cheeks, gold eyes, pink lips and bow tie, a white belly.
  for (const d of [S.tfx.body, S.tfx.cam]) { tint(tint(d, 'O', 'y'), '*', 'p'); region(d, 0, 0, 'p'); region(d, 3, 4, 'p', 4, 8); region(d, 5, 5, 'p', 5, 7); region(d, 7, 7, 'w', 6, 6); }
  tint(tint(S.tfx.scare, 'O', 'y'), '*', 'p'); region(S.tfx.scare, 0, 1, 'p'); region(S.tfx.scare, 8, 10, 'w', 9, 23); region(S.tfx.scare, 12, 12, 'p');
  // Watermelon Chica: a green rind, red flesh, black seeds; a white bib.
  for (const d of [S.wmc.body, S.wmc.door, S.wmc.scare]) { region(d, 0, 2, 'g'); tint(d, ':', 'x'); tint(d, 'O', 'y'); }
  region(S.wmc.body, 7, 8, 'w', 4, 10);
  region(S.wmc.door, 6, 7, 'w', 1, 7);
  // Virtua Freddy: sky blue eyes, a black hat and grin.
  for (const d of [S.vfr.body, S.vfr.off, S.vfr.scare]) tint(d, 'O', 'c');
  region(S.vfr.body, 0, 1, 'x', 4, 9); region(S.vfr.scare, 0, 1, 'x', 13, 20); region(S.vfr.scare, 9, 11, 'w', 11, 22);
  // Chica's Magic Rainbow: the arch in rainbow stripes (red outside to blue inside), a yellow face.
  for (const d of [S.cmr.body, S.cmr.chase, S.cmr.scare]) {
    d.accent = d.map(line => Array.from(line).map((ch, k) => ch !== '~' ? ' ' : 'roygcb'[k % 6]).join(''));
    tint(d, 'O', 'x');
  }
  region(S.cmr.scare, 7, 8, 'w', 13, 22);
  // Mal-hare: gold eyes, a violet vest and black bow tie.
  for (const d of [S.mhr.body, S.mhr.scare]) tint(d, 'O', 'y');
  region(S.mhr.body, 6, 8, 'v', 3, 7); region(S.mhr.body, 6, 6, 'x', 4, 6);
  region(S.mhr.scare, 9, 10, 'w', 11, 22); region(S.mhr.scare, 12, 12, 'v');
  // The White Rabbit: red eyes, a gold watch, a gold waistcoat.
  for (const d of [S.wrb.body, S.wrb.scare]) tint(d, 'O', 'r');
  region(S.wrb.body, 6, 8, 'k', 4, 8); tint(S.wrb.body, '@', 'k');
  region(S.wrb.scare, 10, 11, 'w', 10, 23); region(S.wrb.scare, 13, 15, 'k', 0, 10);
  // Nightmarionette: a white mask with purple tears, white teeth, purple stripes on the arms.
  for (const d of [S.nmr.body, S.nmr.cam, S.nmr.scare]) { tint(d, 'O', 'w'); tint(d, '|', 'v'); tint(d, 'V^', 'w'); tint(d, '=', 'v'); }
  // Scrap Trap: green eyes, white teeth, black scorch marks, grey wires.
  for (const d of [S.sct.body, S.sct.scare]) { tint(d, 'O', 'g'); tint(d, 'WM', 'w'); tint(d, '%', 'x'); tint(d, '~', 'G'); }
  // Old Man Consequences: green eyes, a grey rod, blue water.
  for (const d of [S.omc.body, S.omc.scare]) { tint(d, 'O', 'g'); tint(d, '~', 'b'); tint(d, '/_', 'G'); }
  // The Angel: a gold halo, white eyes and wings.
  for (const d of [S.ang.office, S.ang.door, S.ang.scare]) { tint(d, 'O', 'w'); tint(d, '\\/', 'w'); }
  region(S.ang.office, 0, 1, 'k'); region(S.ang.door, 0, 0, 'k'); region(S.ang.scare, 0, 1, 'k');
  region(S.ang.scare, 8, 9, 'w', 13, 25);
  tint(S.ang.halo, '.-()\'', 'k');
  // In a dark doorway only the eyes show.
  S.wmc.door.eyes = { at: findAll(S.wmc.door, 'O'), color: 'y' };
  S.ang.door.eyes = { at: findAll(S.ang.door, 'O'), color: 'w' };
}

// ---------- Flipside's rooms (the walk screen) ----------
// Seven rooms like every location, in the order of its map's rooms (art-places.js); 6 is the entrance.
// Everything here is a little wrong.
WALK_NAMES.flip = ['Upside Stage', 'Mirror Hall', 'Glitch Arcade', 'Inside-out Kitchen', 'Lost Office', 'The Static Room', 'Entrance'];
WALK_PROPS.flip = [
  art(String.raw`
|  NIGHTS   |
| ZREMAG 5  |
'-----------'`),
  art(String.raw`
.--. .--.
|<>| |<>|
'--' '--'`),
  art(String.raw`
.-----.
|#%#@#|
|_____|`),
  art(String.raw`
 _____
|o   o|
|_____|`),
  art(String.raw`
 .---.
 |[ ]|
_|___|_`),
  art(String.raw`
:.:%:.:
.:#:.:.
:.:.:%:`),
  art(String.raw`
 .-----.
 | ??? |
 '-----'`),
];
// The glitches you walk through to go deeper into Flipside (G), and back up (g): billboards made of
// scrambled characters (art-places.js draws them where those tiles are).
const GLITCH_DOWN_ART = art(String.raw`
#%@#%
%DOWN
@#%#@
%@#%#`);
const GLITCH_UP_ART = art(String.raw`
#%@#%
% UP%
@#%#@
%@#%#`);
