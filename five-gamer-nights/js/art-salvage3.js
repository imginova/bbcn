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
// Redrawn on request (2026-12-15, "make all the new characters more accurate design wise"; the owner
// picked the official FNAF looks, the Angel as Frickbear's 3's black figure with white wings, and
// Watermelon Chica like her 2024 vinyl figure). Each drawing's comment says what it's based on.
Object.assign(ICONS, {
  rwq: ['/\\ /\\', '(o o)', ' WWW '],     // RWQFSFASXC: Toy Bonnie's shape, all shadow, white eyes and teeth
  tfx: ['/\\_/\\', '(o o)', ' >o< '],     // Toy Foxy: white, a pink muzzle and cheeks, a pink bow tie
  wmc: [' \\|/ ', '(o o)', '\\vVv/'],     // Watermelon Chica: a leaf tuft, a striped melon-rind head, a toothy beak
  vfr: [' _H_ ', '(o o)', ' >=< '],       // Virtua Freddy: a green hologram of little Freddy in his top hat
  cmr: ['.===.', '|o o|', '()_()'],       // Chica's Magic Rainbow: a smiling rainbow resting on two clouds
  mhr: ['|| ||', '(o o)', '>[*]<'],       // Mal-hare: a golden rabbit, purple eyes, purple bow tie and vest
  wrb: ['/\\ /\\', '(o o)', ' \\_/@'],    // the White Rabbit: all white, hollow black eyes, his gold watch
  nmr: ['.---.', '(o|o)', 'VVVVV'],       // Nightmarionette: a white mask with tear streaks over sharp teeth
  sct: ['~  |\\', '(o o)', '[|||]'],      // Scrap Trap: a wire where one ear was, a half ear, buck teeth
  omc: [' __/ ', '(o>==', '~~~~~'],       // Old Man Consequences: a red crocodile with a fishing rod, over dark water
  ang: ['\\. ./', '\\o o/', ' |_| '],     // the Angel: a black figure between two white wings
});
Object.assign(ICON_ACCENTS, {
  rwq: ['', ' w w ', ' www '],
  tfx: ['p   p', 'pyxyp', ' ppp '],
  wmc: [' ggg ', 'gpxpg', 'rwwwr'],
  vfr: ['', ' w w ', ''],
  cmr: ['rkkkr', 'bxbxb', 'w   w'],
  mhr: ['', ' v v ', 'vvyvv'],
  wrb: ['', ' x x ', ' xxxk'],
  nmr: ['wwwww', 'wxvxw', 'wwwww'],
  sct: ['r    ', ' w w ', ' www '],
  omc: ['  G  ', ' g GG', 'bbbbb'],
  ang: ['w   w', 'wwxww', ''],
});

// ---------- the drawings ----------
Object.assign(SPRITES, {
  // RWQFSFASXC (Shadow Bonnie): a pitch-black shadow of TOY Bonnie (tall pointed ears, a round head with
  // big round cheeks, a plump body), lit only by two white pupils and a white grin, with a faint purple
  // edge; he glitches (# % break up his outline).
  rwq: {
    body: art(String.raw`
   /\    /\
  /  \  /  \
  \  /__\  /
  .'      '.
 (  O    O  )
 (  .WWWW.  )
  '-.____.-'
  #/|    |\%
 % |      | #
   |______|
   [_]  [_]`),
    scare: art(String.raw`
      /\              /\
     /  \            /  \
    /    \          /    \
    \     \________/     /
  #. \                  / .%
   .'                    '.
  (     .---.    .---.     )
  (    (  O  )  (  O  )    )
  (     '---'    '---'     )
   \   .--------------.   /
    \  |WWWWWWWWWWWWWW|  /
     \ |MMMMMMMMMMMMMM| /
  %#  '-.____________.-'  #%`),
  },
  // Toy Foxy (Mangle before she was taken apart, FNAF 2): a white fox with pointed ears, yellow eyes with
  // lashes, pink cheeks and a pink muzzle, pink lips round sharp teeth, a pink bow tie and a pink belly.
  tfx: {
    body: art(String.raw`
   /\     /\
  /  \___/  \
 | 'O     O' |
 | *  .-.  * |
  \  (VVV)  /
   '-.>o<.-'
   _/|   |\_
  /  | o |  \
     |___|
     |   |
    (_) (_)`),
    cam: art(String.raw`
  /\     /\
 /  \___/  \
| 'O     O' |
| *  .-.  * |
 \  (VVV)  /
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
   |  '( O )'    '( O )'    |
   | *   '-'  .--.  '-'   * |
   |         (    )         |
   |    .--------------.    |
   |   /VVVVVVVVVVVVVVVV\   |
   |  |                  |  |
    \  \^^^^^^^^^^^^^^^^/  /
     '-.'--------------'.-'
         >===( o )===<`),
  },
  // Watermelon Chica (like her 2024 vinyl figure): Chica's shape, but green and striped like a melon rind
  // all over: a leaf tuft on top, pink brows, big black eye sockets with pink pupils, an open beak full of
  // teeth, her cream LET'S EAT bib with seeds, and pink feet. The : are the dark rind stripes.
  wmc: {
    body: art(String.raw`
     \|/
   .-:::-.
  /:~   ~:\
 |:(O):(O):|
 |: \vVv/ :|
  \:.\_/.:/
  .':---:'.
 /:|LET'S|:\
|: | EAT |:|
   |::_::|
   (_) (_)`),
    door: art(String.raw`
   \|/
 .-:::-.
/:~   ~:\
|(O):(O)|
|:\vVv/:|
 \:\_/:/
 |LET'S|
 | EAT |
 |::_::|
 (_) (_)`),
    scare: art(String.raw`
              \ | /
               \|/
        .-::::::::::::::-.
      .':::::::::::::::::::'.
     /::  ~~~~      ~~~~  ::\
    |:: .------.  .------. ::|
    |:: |  (O) |  | (O)  | ::|
    |:: '------'  '------' ::|
    |::     .----------.   ::|
    |::    / VVVVVVVVVV \  ::|
     \::   \ ^^^^^^^^^^ / ::/
      '-::  '----------' ::-'`),
  },
  // Virtua Freddy (FNaF World): a see-through green hologram of FNaF World's little Freddy: a big round
  // head, small round ears, a top hat, a bow tie and a small round body, drawn as outlines only.
  vfr: {
    body: art(String.raw`
     _||_
    |____|
  ()______()
 /          \
|   O    O   |
|    .==.    |
 \  '----'  /
  '-.>==<.-'
   /      \
  (________)
   ()    ()`),
    // The glitch he leaves on a camera: a flicker of his hologram face.
    off: art(String.raw`
 ()_()
(O  O)
 '=='`),
    scare: art(String.raw`
            .------.
            |      |
          __|______|__
     .-. /            \ .-.
    (   )              (   )
     '-|   .--.    .--.  |-'
       |  ( O  )  (  O ) |
       |   '--'    '--'  |
       |      .----.     |
       |     ( vVVv )    |
        \     '----'    /
         '-.___>==<__.-'`),
  },
  // Chica's Magic Rainbow (FNaF World): a rainbow arch resting on two white clouds, with a cartoon face:
  // round black eyes, rosy cheeks and a wide smile with two buck teeth. Its bands (= ~ :) go red, yellow
  // and blue from the outside in.
  cmr: {
    body: art(String.raw`
      .========.
    .=~~~~~~~~~~=.
   /=~::::::::::~=\
  |=~:/        \:~=|
  |=~:| O    O |:~=|
  |=~:| *\__/* |:~=|
  |=~:|  |''|  |:~=|
 .-'--'-.    .-'--'-.
(________)  (________)`),
    // The little version that chases your mouse (render.js).
    chase: art(String.raw`
.=~~=.
|O''O|`),
    scare: art(String.raw`
           .==============.
       .===~~~~~~~~~~~~~~~~===.
     .==~~~::::::::::::::::~~~==.
    /=~~:::                :::~~=\
   |=~~::    .--.    .--.    ::~~=|
   |=~~::   (  O )  ( O  )   ::~~=|
   |=~~::  *  '--'    '--'  * ::~~=|
   |=~~::    \            /   ::~~=|
   |=~~::     '--.____.--'    ::~~=|
   |=~~::         |''|        ::~~=|
 .-'---'-.                  .-'---'-.
(_________)                (_________)`),
  },
  // Mal-hare (Glitchtrap, FNaF VR: Help Wanted): a slim golden rabbit suit with long upright ears, purple
  // eyes, a pale muzzle and a wide grin with two buck teeth, a purple bow tie and a dark purple vest
  // (with stars, as Frickbear's 3 draws it).
  mhr: {
    body: art(String.raw`
   /|  |\
   ||  ||
  .'----'.
  | O  O |
  | .''. |
  | \||/ |
  '.____.'
 _/>[==]<\_
/ |[*  *]| \
  |[____]|
  _|    |_`),
    scare: art(String.raw`
         /|          |\
        / |          | \
        | |          | |
     .--' '----------' '--.
    /                      \
   |    .--.        .--.    |
   |   ( O  )      (  O )   |
   |    '--'  .--.  '--'    |
   |       .-'    '-.       |
   |      (  \_||_/  )      |
    \      '--------'      /
     '-.____>======<____.-'`),
  },
  // The White Rabbit (FNaF World): FNaF World's little Toy Bonnie shape (a big head, long ears, a small
  // body), all in white, with hollow black eyes and a dark mouth. He keeps time on your nights, so he
  // holds up a gold pocket watch (on request, "give white rabbit the clock").
  wrb: {
    body: art(String.raw`
    /\  /\
   / /  \ \
   \ \  / /
  .-'----'-.
 (  O    O  )
 (  .-''-.  )
  '. \__/ .'
    '-..-'  .--.
   /|    |\( 12 )
    |____|  '--'
    (_)(_)`),
    scare: art(String.raw`
        /\          /\
       /  \        /  \
      /    \      /    \
      \     \____/     /
    .-'                '-.
   /                      \
  |    .----.    .----.    |
  |   /######\  /######\   |
  |   \##O###/  \###O##/   |
  |    '----'    '----'    |
  |        .--------.      |
  |        \########/      |
   \        '------'      /
    '-.______________.-'
          .------.
         (  12  )  tick, tock...
          '------'`),
  },
  // Nightmarionette (Nightmarionne, FNAF 4): a towering, skeletal nightmare puppet: black, with the
  // Puppet's white stripes on its long arms, long tendrils from its back, a white mask with black eye
  // holes and white pinprick pupils, dark tear streaks, and a wide grin of sharp teeth.
  nmr: {
    body: art(String.raw`
\\  .-----.  //
 \\/ O   O \//
  ||  | |  ||
  || VVVVV ||
   \\^^^^^//
  /|=======|\
 /=|       |=\
/= |=======| =\
W  |       |  W
   |=======|
   |_|   |_|`),
    cam: art(String.raw`
\  .-----.  /
 \/ O   O \/
  |  | |  |
  | VVVVV |
   \^^^^^/
 /|=======|\
/=|       |=\
= |=======| =
W |       | W
  |=======|
  |_|   |_|`),
    scare: art(String.raw`
  \\\     .-------------.     ///
   \\\ .-'               '-. ///
    \\/   .---.     .---.   \//
     |   ( #O# )   ( #O# )   |
     |    '-|-'     '-|-'    |
     |      |         |      |
     |  .-----------------.  |
     |  |VVVVVVVVVVVVVVVVV|  |
     |  |                 |  |
     |  |^^^^^^^^^^^^^^^^^|  |
      \ '-----------------' /
       '-._______________.-'`),
  },
  // Scrap Trap (FNAF 6): Springtrap rebuilt, olive and tan and full of holes: a boxy mask with a square
  // muzzle and buck teeth, huge round eye sockets with small glowing pupils, half his left ear gone and
  // only a stub of the right one with a red wire poking out, and his left forearm missing below the
  // elbow (wires hang there). His left is on the right as you look at him.
  sct: {
    body: art(String.raw`
  ~     |\
  |_    | |
 .-'----'-'.
 |(O)   (O)|
 |   .__.  |
 |   [||]  |
 '.________.'
 /|%     ~|~
| |   %   |
  |_______|
  [_]   [_]`),
    scare: art(String.raw`
     ~        ___
     |       |   \
     |_      |    |
   .-'-'-----'----'-.
  /  %%              \
 |   .-----.  .-----. |
 |  (   O   )(   O   )|
 |   '-----'  '-----' |
 |       .------.   % |
 |       | |  | |     |
 |       '------'     |
  \ %    [||||||]    /
   '-.____________.-'`),
  },
  // Old Man Consequences (FNaF World): an all-red, 8-bit crocodile-like figure sitting side-on at the
  // edge of a black lake, holding a fishing rod far bigger than he is.
  omc: {
    body: art(String.raw`
            /
           /
   ____   /
  /  O \_/__
 | .-=======
 |/  | /
 |___|/
~~~~~~~~~~~~~~`),
    scare: art(String.raw`
        ________
     .-'   .--. '-.______________
    /     ( O  )                 '.
   |       '--'   .--------------'
   |      VVVVVVVVVVVVVVVVVVVVV/
   |      ^^^^^^^^^^^^^^^^^^^^^\
    \               '-----------.
     '-.______________________.-'
  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`),
  },
  // The Angel (Night 6; Frickbear's 3's final being, on request): a huge jet-black figure, shown from the
  // chest up, between two great white wings, with blank glowing white eyes. Her halo (the attack) is
  // separate.
  ang: {
    // Swooping down into your office.
    office: art(String.raw`
\\\\\\              //////
 \\\\\\   .----.   //////
  \\\\\\ / O  O \ //////
   \\\\\\|      |//////
    \\\\\|      |/////
     \\\\/      \////
      \\|        |//
        |        |
        '--------'`),
    // Glaring in a doorway.
    door: art(String.raw`
\\ .--. //
\\/O  O\//
 \|    |/
 \|    |/
  |    |
 /      \
 |      |
 |      |
 '------'`),
    scare: art(String.raw`
\\\\\\\\\\       .---------.       //////////
 \\\\\\\\\\    .'           '.    //////////
  \\\\\\\\\\  /   .--.  .--.  \  //////////
   \\\\\\\\\\|   (  O )( O  )  |//////////
    \\\\\\\\\|    '--'  '--'   |/////////
     \\\\\\\\|                 |////////
      \\\\\\\/                 \///////
       \\\\\/                   \/////
           /                     \
          |                       |
          '-----------------------'`),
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
  // RWQFSFASXC: white eyes and teeth, the glitches dark.
  for (const d of [S.rwq.body, S.rwq.scare]) tint(tint(tint(d, 'O', 'w'), 'WM', 'w'), '#%', 'x');
  // Toy Foxy: pink ears, cheeks, muzzle and bow tie, yellow eyes, white teeth, a pink belly.
  for (const d of [S.tfx.body, S.tfx.cam]) {
    tint(tint(tint(tint(d, 'O', 'y'), '*', 'p'), 'V', 'w'), "'", 'x');
    region(d, 0, 0, 'p'); region(d, 3, 4, 'p', 4, 9); tint(d, 'V', 'w'); region(d, 5, 5, 'p', 4, 7); region(d, 7, 7, 'p', 5, 7);
  }
  tint(tint(tint(S.tfx.scare, 'O', 'y'), '*', 'p'), 'V^', 'w'); region(S.tfx.scare, 0, 1, 'p'); region(S.tfx.scare, 5, 6, 'p', 12, 17); region(S.tfx.scare, 12, 12, 'p');
  // Watermelon Chica: dark rind stripes, pink brows and pupils in black sockets, white teeth, a cream bib,
  // a green leaf tuft.
  for (const d of [S.wmc.body, S.wmc.door, S.wmc.scare]) { tint(d, ':', 'g'); tint(d, '~', 'p'); tint(d, 'O', 'p'); tint(d, '()', 'x'); tint(d, 'vV^', 'w'); }
  region(S.wmc.body, 0, 0, 'g'); region(S.wmc.door, 0, 0, 'g'); region(S.wmc.scare, 0, 1, 'g');
  region(S.wmc.body, 7, 8, 'w', 4, 8); region(S.wmc.door, 6, 7, 'w', 1, 7);
  region(S.wmc.body, 10, 10, 'p'); region(S.wmc.door, 9, 9, 'p');
  region(S.wmc.scare, 5, 7, 'x', 8, 23); tint(S.wmc.scare, 'O', 'p');
  // Virtua Freddy: a hologram all in green, with white eyes.
  for (const d of [S.vfr.body, S.vfr.off, S.vfr.scare]) tint(d, 'O', 'w');
  // Chica's Magic Rainbow: red, yellow and blue bands, black eyes, pink cheeks, white teeth and clouds.
  for (const d of [S.cmr.body, S.cmr.chase, S.cmr.scare]) { tint(d, '=', 'r'); tint(d, '~', 'k'); tint(d, ':', 'b'); tint(d, 'O', 'x'); tint(d, '*', 'p'); tint(d, "'", 'w'); }
  region(S.cmr.body, 7, 8, 'w'); region(S.cmr.scare, 10, 11, 'w');
  // Mal-hare: purple eyes, a pale muzzle and white teeth, a purple bow tie and vest with yellow stars.
  for (const d of [S.mhr.body, S.mhr.scare]) tint(d, 'O', 'v');
  region(S.mhr.body, 4, 5, 'w', 4, 7); region(S.mhr.body, 7, 9, 'v', 2, 9); tint(S.mhr.body, '*', 'y');
  region(S.mhr.scare, 9, 9, 'w', 12, 15); region(S.mhr.scare, 11, 11, 'v', 12, 19);
  // The White Rabbit: hollow black eyes and a dark mouth.
  tint(S.wrb.body, 'O', 'x'); region(S.wrb.body, 6, 6, 'x', 5, 8);
  tint(tint(S.wrb.scare, '#', 'x'), 'O', 'x');
  // His pocket watch: gold, with a white face.
  region(S.wrb.body, 7, 9, 'k', 11, 17); region(S.wrb.body, 8, 8, 'w', 13, 14);
  region(S.wrb.scare, 14, 16, 'k', 0, 17); region(S.wrb.scare, 15, 15, 'w', 12, 13);
  // Nightmarionette: a white mask with black eye holes, white pupils, purple tear streaks and white teeth;
  // white stripes and claws on the arms.
  for (const d of [S.nmr.body, S.nmr.cam]) { region(d, 0, 4, 'w', 3, 11); tint(d, 'O', 'w'); region(d, 2, 2, 'v', 5, 8); tint(d, '=W', 'w'); }
  region(S.nmr.scare, 0, 11, 'w', 6, 28); tint(S.nmr.scare, '#', 'x'); tint(S.nmr.scare, 'O', 'w'); region(S.nmr.scare, 4, 5, 'v', 10, 22);
  // Scrap Trap: small glowing pupils, white buck teeth, scorch marks, grey wires, a red wire at the ear.
  for (const d of [S.sct.body, S.sct.scare]) { tint(d, 'O', 'w'); tint(d, '%', 'x'); tint(d, '~', 'G'); }
  region(S.sct.body, 0, 0, 'r', 0, 3); region(S.sct.body, 5, 5, 'w', 5, 8);
  region(S.sct.scare, 0, 0, 'r', 0, 6); region(S.sct.scare, 11, 11, 'w', 9, 16); region(S.sct.scare, 9, 9, 'w', 9, 16);
  // Old Man Consequences: all red, a glowing eye, a grey rod, blue-black water, white teeth.
  for (const d of [S.omc.body, S.omc.scare]) { tint(d, 'O', 'g'); tint(d, '~', 'b'); tint(d, 'V^', 'w'); }
  region(S.omc.body, 0, 6, 'G', 8, 13); tint(S.omc.body, '=', 'G');
  // The Angel: white wings and glowing white eyes on a black figure; a gold halo.
  for (const d of [S.ang.office, S.ang.door, S.ang.scare]) { tint(d, 'O', 'w'); tint(d, '\\/', 'w'); }
  tint(S.ang.halo, '.-()\'', 'k');
  // In a dark doorway only the eyes show.
  S.wmc.door.eyes = { at: findAll(S.wmc.door, 'O'), color: 'p' };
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
