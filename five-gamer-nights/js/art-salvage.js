/* =====================================================================
   art-salvage.js: the pictures of the salvage locations' animatronics,
   and the furniture in the rooms you walk through to find them.

   This file loads right after art.js, so it uses the same tools:
   art(String.raw`...`) turns a drawing into a list of lines, and
   tint() / region() add a second color on top (eyes, bow ties, bibs...).
   It only ADDS to the objects art.js made (ICONS, ICON_ACCENTS,
   SPRITES); it never makes them again.

   What's in here:
     ICONS / ICON_ACCENTS   the tiny 3-line faces for the menus
     SPRITES.<id>           each animatronic's drawings:
         body      the whole figure, lying or standing in a dark room on
                   the salvage walk (its eyes are always the letter O, so
                   findAll(drawing, 'O') can find them to make them glint)
         scare     the big jumpscare
         vent      a face peeking out of a ceiling vent
         door      standing in a doorway
         cam       how they look on a camera
         ...and a few one-offs (Circus Baby's far / mid / near, Funtime
         Freddy's camAlone, Withered Bonnie's and Golden Freddy's office,
         Bonnet's walk, Cupcake.toy's desk, Lolbit's box)
     SPRITES.heat           not a character: passing out from the heat
     WALK_NAMES / WALK_PROPS  each location's 7 rooms: their names and
                   the furniture drawn in them

   The owner's art direction for this batch:
     the toys     "built like the Funko Snaps but with a little bit more
                  difference in design": chunky and blocky, big heads,
                  short arms and legs, each with its own twist. Since
                  2026-12-15 ("more accurate") they also carry each
                  character's well-known details: Toy Freddy's top hat, mic
                  and rosy cheeks, Toy Bonnie's lashes and guitar, Toy
                  Chica's bib and cupcake, BB's beanie, balloon and sign,
                  Mangle's second metal head
     Lolbit       "chibi"
     Ballora      "awooga": a big cartoony glamorous dancer (huge lashes,
                  big lips, a tutu)
     Circus Baby  "similar proportions, less moving face plates, and kinder
                  design": a gentle smile instead of a scary face
     BB           "little gremlin child"
     the withereds  worn out and torn, with bits of endoskeleton showing
                  (% are torn spots with wires, ~ are loose wires)

   The usual rules: plain ASCII only, and a drawing can't END with \
   right before the closing backtick (those lines get a space after it).
   ===================================================================== */

// ---------- menu icons ----------
// Tiny 3-line faces, every line exactly 5 characters. Normal strings, so a backslash is typed \\.
Object.assign(ICONS, {
  tfr: ['n[_]n', '(o^o)', '*>=<*'],      // Toy Freddy: top hat, rosy cheeks, bow tie
  tbo: ['(\\ /)', '(o.o)', '*>=<*'],     // Toy Bonnie: ears, rosy cheeks, red bow tie
  tch: [' \\|/ ', '(o>o)', 'PARTY'],     // Toy Chica: beak and her LET'S PARTY bib
  cpt: [' _i_ ', '(o.o)', '\\===/'],     // Cupcake.toy: a candle on top, a paper cup below
  bb: ['.-+-.', '(o o)', '(VVV)'],       // BB: propeller beanie and a big toothy grin
  mng: ['/\\_/\\', '(o -)', '%(o)%'],    // Mangle: a fox head, a second little head in a tangle of wires
  bab: ['@---@', '(o o)', '*\\_/*'],     // Circus Baby: red pigtails, rosy cheeks, a kind smile
  ffr: ['n___n', '(o_o)', ' >o< '],      // Funtime Freddy: pink ears, bow tie
  bal: ['.~~~.', '(- -)', ' (=) '],      // Ballora: blue hair, eyes closed, big lips
  ffx: ['/\\_/\\', '(o o)', '*\\v/*'],   // Funtime Foxy: pink ears and cheeks
  lol: ['/\\_/\\', '(o o)', ' LOL '],    // Lolbit: says it all
  bnt: [' | | ', '(o.o)', ' >o< '],      // Bonnet: little ears, red nose, bow tie
  wfr: [' [_] ', '[o^-]', '|/#\\|'],     // Withered Freddy: one eye gone, torn chest
  wbo: ['|\\ /|', '{ o }', '|VvV|'],     // Withered Bonnie: no face, one eye deep inside, bare jaw
  wch: [' \\|/ ', '(o o)', ' \\vv\\'],   // Withered Chica: her jaw hanging crooked
  wfx: ['/\\_ |', '(# o)', 'J\\v v'],    // Withered Foxy: torn ear, eyepatch, hook, missing teeth
  end: ['.---.', '(o o)', '[|||]'],      // Endo-01: a bare metal skull
  gfr: [' [_] ', '(. .)', ' >-< '],      // Golden Freddy: empty eye holes with tiny pupils
});
// Their accent masks (see "accent colors" in art.js).
Object.assign(ICON_ACCENTS, {
  tfr: [' xxx ', ' b b ', 'pxxxp'],      // black hat and bow tie, blue eyes, pink cheeks
  tbo: ['', ' g g ', 'prrrp'],           // green eyes, pink cheeks, red bow tie
  tch: ['', ' bob ', 'wwwww'],           // blue eyes, orange beak, white bib
  cpt: ['  y  ', ' b b ', ' ccc '],      // yellow flame, blue eyes, sky blue cup
  bb: ['rryrr', ' b b ', ' www '],       // red beanie, yellow propeller, blue eyes, white teeth
  mng: ['pp pp', ' y   ', 'rGyGr'],      // pink ears, yellow eye, red wires around a grey head
  bab: ['r   r', ' g g ', 'p   p'],      // red pigtails, green eyes, pink cheeks
  ffr: ['p   p', ' b b ', ' vvv '],      // pink ears, blue eyes, violet bow tie
  bal: ['bbbbb', ' v v ', ' rrr '],      // blue hair, violet eyelids, red lips
  ffx: ['p   p', ' y y ', 'p x p'],      // pink ears and cheeks, gold eyes, black nose
  lol: ['', ' y y ', ' www '],           // yellow eyes, white LOL
  bnt: ['', ' grg ', ' vvv '],           // green eyes, red nose, violet bow tie
  wfr: [' xxx ', ' b   ', ' rGr '],      // black hat, blue eye, red wires on grey metal
  wbo: ['', 'G r G', ' www '],           // grey metal, one red eye, white teeth
  wch: ['', ' v v ', ' oooo'],           // violet eyes, orange broken jaw
  wfx: ['', ' x y ', 'G w w'],           // black eyepatch, yellow eye, grey hook, white teeth
  end: ['', ' r r ', ' www '],           // red eyes, white teeth
  gfr: ['', 'xw wx', ' xxx '],           // black eye holes with white pupils, black bow tie
});

// ======================================================================
// New Freddy Fazbear's: the toys
// ======================================================================
SPRITES.tfr = {
  // Toy Freddy: a shiny round toy bear, built chunky like a toy figure. Black top hat and bow tie,
  // rosy cheeks (the * marks), a lighter belly patch, and his microphone (Q) up in his right hand.
  body: art(String.raw`
      _____
     |     |
    _|_____|_
  n/ _     _ \n
  | ( O   O ) |
  |*   (_)   *|
   \ '-----' /
  __'->=o=<-'__
 /  |  .-.  |  Q
 \_ | (   ) | /|
   (__)   (__)`),
  // On camera he's a gamer: in front of an arcade cabinet, a controller in both hands.
  cam: art(String.raw`
   ___   .--.
  |___|  |##|
 _|___|_ |##|
n( O O )n|__|
 (*(_)*) |o+|
  '>o<'  |  |
 /(   )\ |  |
w[==+==]w|  |
  ( . )  |  |
  (_|_)  |  |
 (_) (_) '--'`),
  // A big shiny round face right in yours: friendly brows, rosy cheeks, a mouth full of teeth,
  // and the microphone still in his hand.
  scare: art(String.raw`
             _________
            |         |
            |_________|
        ____|_________|____
 .--. /                     \ .--.
( () )|   ___         ___   |( () )
 '--' |  ( O )       ( O )  | '--'
      |   '-'   ___   '-'   |
      | **     (___)     ** |
       \  .-------------.  /
        | |V V V V V V V| |   .-.
        | |             | |   (#)
        | |^ ^ ^ ^ ^ ^ ^| |    |
         \'-------------'/    {w}
          '-._________.-'
              >==o==<`),
};

SPRITES.tbo = {
  // Toy Bonnie: shiny blue, tall ears, green eyes with long lashes (\\ //), rosy cheeks, a big grin,
  // a red bow tie and his red guitar slung across his body.
  body: art(String.raw`
    .-.   .-.
    |'|   |'|
    | |   | |
  .-' '---' '-.
 /  \\     //  \
 |   O     O   |
 | *   (v)   * |
  \  \_____/  /
   '-.>=o=<.-'
 [#]==|=====|==>
     (_)  (_)`),
  // Peeking down out of a ceiling vent, lashes and all, ears flopped out to the sides.
  vent: art(String.raw`
[=======]
\\(O O)//
 *\___/* `),
  scare: art(String.raw`
          .-.         .-.
         /   \       /   \
         |   |       |   |
         |   |       |   |
         \   \       /   /
       .-'                 '-.
      /  \\\           ///    \
     |    .--.       .--.    |
     |    (O )       ( O)    |
     |  * '--'  (v)  '--' *  |
     |       .-------.       |
      \     |VVVVVVVVV|     /
       \    |         |    /
        '.  |^^^^^^^^^|  .'
          '-'---------'-'
               >=o=<`),
};

SPRITES.tch = {
  // Toy Chica: a round yellow chicken with head feathers, rosy cheeks, an orange beak, her
  // LET'S PARTY bib, and her pink cupcake (with its own candle and googly eyes) held out to the side.
  body: art(String.raw`
    \ | /
  .-------.
 /  O   O  \
| *  /v\  * |
|    \^/    |
 \_.-----._/
 /|LET'S|\   i
 ||PARTY||-(o.o)
 \|_____|/ \===/
  (__| |__)`),
  // She takes her beak OFF: dark eye sockets with little eyes deep inside, and a metal jaw where the
  // beak was. The bib still says LET'S PARTY, and the cupcake is still smiling at you.
  scare: art(String.raw`
            \  |  /
           .-------.
       .--'         '--.
      /                 \
     |   .---.   .---.   |
     |  ( (O) ) ( (O) )  |
     | * '---'   '---' * |
     |    .---------.    |
     |   / |V|V|V|V| \   |
     |   \ |^|^|^|^| /   |
      \   '---------'   /
       '-.___________.-'
     .-------------------.      ,i,
     |   LET'S PARTY!!   |     (o.o)
     '-------------------'     \===/`),
};

SPRITES.cpt = {
  // Cupcake.toy: a toy cupcake like Toy Chica's. Swirly pink frosting (~), one striped candle, big
  // googly eyes, a grin with buck teeth, and a pleated paper cup. A chatty desk helper, "harmless. Probably."
  body: art(String.raw`
      *
     |=|
 .-~~'^'~~-.
(  O     O  )
(   \_|_/   )
|===========|
 \|||||||||/
  '-------'`),
  // Sitting on your desk, ready to give you "helpful" tips.
  desk: art(String.raw`
 .~i~.
(O w O)
 \===/`),
};

SPRITES.bb = {
  // BB: a little gremlin child. Red and blue propeller beanie, rosy cheeks, a too-big grin, a striped
  // shirt, a balloon on a string in one hand and his little HI sign in the other.
  body: art(String.raw`
     -=+=-   .-.
    .-'|'-.  (_)
   /=======\  |
  |  O   O  | |
  |*\VVVVV/*| |
   \ '---' /  |
  .-'-----'-.-)
 /  |=====|
[HI]|=====|
   (__)(__)`),
  vent: art(String.raw`
[=======]
 *(O O)*
  \VVV/ `),
  // "HELLO!" Then the grin, with his balloon bobbing beside him.
  scare: art(String.raw`
  HELLO!       -=+=-
                 |
.-.       .-------------.
( )    /===================\
'-'   |=====================|
 |    |---------------------|
 |    |    .--.     .--.    |
 |    |    (O )     ( O)    |
      |    '--'     '--'    |
      | *                 * |
       \ \VVVVVVVVVVVVVVV/ /
        \  \^^^^^^^^^^^/  /
         '-.'---------'.-'
              |=====|`),
};

SPRITES.mng = {
  // Mangle: a heap of white and pink parts. Her fox head on the left (one yellow eye, one broken one,
  // pink cheeks, red lipstick (=) and a pink bow tie), the second bare metal head on the right, and
  // a tangle of loose wires (~) and too many limbs in between.
  body: art(String.raw`
  /\_/\      .-.
 (*O -*)~~~~(O |
  \=v=/  ~  \VV/
   >o<   ~ ~'--'
  _/=[]=\/~~~\
 / \_/ \_/  _/\_
<_/ |  |   / |
   _|_ |_ (_ |_`),
  // The same tangle, a bit smaller, for the cameras.
  cam: art(String.raw`
  /\_/\   .-.
 (*O -*)~(O |
  \=v=/ ~\VV/
 _/ >o< \/~\
/ \_/ \_/  \_
\_/ |  |  _/ |
   _|_ |_   _|`),
  // Her fox jaw wide open, lipstick and all, and the metal head hanging off to the side.
  scare: art(String.raw`
      /\        /\
     /  \______/  \
    /              \      .---.
   |   (O)    (-)   |~~~~~( O )
   | *    .--.    * |     \VVV/
   |      '--'      |  ~~~~~|
   |  .==========.  |
   |  |VVVVVVVVVV|  |
   |  |          >  |
   |  |^^^^^^^^^^|  |
    \ '==========' /
     '-.________.-'~%~%~
   ~%~/=[]=>o<=[]=\~%~`),
};

// ======================================================================
// Circus Baby's Entertainment and Rentals
// ======================================================================
SPRITES.bab = {
  // Circus Baby: red pigtails (@), rosy cheeks, a kind smile, a white collar, red buttons and skirt.
  // One smooth face, no plates (the owner asked for "less moving face plates, and kinder design").
  body: art(String.raw`
  @@.-------.@@
 @@ /       \ @@
  @|  O   O  |@
   | *     * |
    \  \_/  /
   .-'vvvvv'-.
  / |  (o)  | \
 o  |  (o)  |  o
   /_________\
     |     |
    _|     |_`),
  // Coming down the west hall: far away...
  far: art(String.raw`
@(O O)@
 /|o|\
  /_\ `),
  // ...halfway...
  mid: art(String.raw`
@@.---.@@
@ |O O| @
  |*u*|
 .-'-'-.
o |(o)| o
  /___\
   | |`),
  // ...and right outside the office: her face fills the view, hands reaching out.
  near: art(String.raw`
@@ .-------. @@
@@@/       \@@@
 @|  O   O  |@
  |         |
  | *     * |
   \  \_/  /
    '-----'
  .--'vvv'--.
 /|   (o)   |\
o |   (o)   | o
  |_________|`),
  scare: art(String.raw`
  @@@   .-----------------.   @@@
 @@@@@ /                   \ @@@@@
  @@@ |                     | @@@
   @  |    .---.   .---.    |  @
      |   (  O  ) (  O  )   |
      |    '---'   '---'    |
      |  *               *  |
      |      .-------.      |
      |     /VVVVVVVVV\     |
       \   |           |   /
        \   \^^^^^^^^^/   /
         '-. '-------' .-'
            '---------'
          .-'   (o)   '-.`),
};

// Funtime Freddy holds Bon-Bon (the blue bunny puppet) on his right hand. On the cameras, an EMPTY hand
// means Bon-Bon is out on his way to a door: that's the player's tell, so camAlone has the hand open
// and empty (fingers spread, \|/) where Bon-Bon was.
const asFunFreddy = String.raw`
     n.-----.n
     / O   O \
    | * (_) * |
     \ '---' /
|\ /| .'>o<'.
(o o)=|  o  |\
 \v/  |  o  | \
      |_____| Q
      |  |  |
      |__|__|
     (__) (__)`;
SPRITES.ffr = {
  body: art(asFunFreddy),
  cam: art(asFunFreddy),
  camAlone: art(String.raw`
     n.-----.n
     / O   O \
    | * (_) * |
     \ '---' /
      .'>o<'.
  \|/=|  o  |\
      |  o  | \
      |_____| Q
      |  |  |
      |__|__|
     (__) (__)`),
  // Funtime Freddy's jaw wide open, Bon-Bon popping up beside him.
  scare: art(String.raw`
    .--.                 .--.
   ( () )_______________( () )
    '--'/               \'--'
       /                 \
      |   .--.     .--.   |
      |   (O )     ( O)   |
      | * '--'     '--' * |
      |       (___)       |  |\ /|
      |  .-------------.  |  (o o)
      |  |V V V V V V V|  |   \v/
      |  |             |  |  (___)
      |  |^ ^ ^ ^ ^ ^ ^|  |
       \ '-------------' /
        '-.___________.-'
           ___>=o=<___`),
};

SPRITES.bal = {
  // Ballora, "awooga": arms in a ring over her head, enormous lashes, big red lips, a tutu, on tiptoe.
  body: art(String.raw`
     .--~~--.
    /  (~~)  \
   / .~~~~~~. \
  | | \\  // | |
  | | O    O | |
  '-|  (==)  |-'
     \______/
      .'\/'.
  ~~~(______)~~~
  '~~~~~~~~~~~~'
       |  |`),
  scare: art(String.raw`
            .~~~~~~~~~~.
         .~~~~~~~~~~~~~~~~.
       .'~~~~~~~~~~~~~~~~~~'.
      /                      \
     |   \\\\\        /////   |
     |   ( O )        ( O )   |
     |    '-'          '-'    |
     |  *                  *  |
     |       .-======-.       |
     |      / VVVVVVVV \      |
     |     <            >     |
      \     \ ^^^^^^^^ /     /
       \     '-======-'     /
        '-.______________.-'
               .'\/'.`),
};

SPRITES.ffx = {
  // Funtime Foxy: white and pink, a showman with arms spread wide ("ta-da!").
  body: art(String.raw`
  /\       /\
 /  \_____/  \
|   O     O   |
|  *  \v/  *  |
 \  '-----'  /
  '-.>=o=<.-'
  _/|  o  |\_
 w  |  o  |  w
    |_____|
    |  |  |
   (__) (__)`),
  // SHOWTIME: a long fox jaw full of teeth.
  scare: art(String.raw`
     /\                    /\
    /  \                 /  \
   /    \_______________/    \
   |                         |
   |   ( O )         ( O )   |
   | *  '-'           '-'  * |
   |          .---.          |
   |     .----'\_/'----.     |
   |    |VVVVVVVVVVVVVVV|    |
   |    |               |    |
    \   |               |   /
     \  |^^^^^^^^^^^^^^^|  /
      '-'---------------'-'
            >===o===<`),
};

SPRITES.lol = {
  // Lolbit, chibi: a huge head on a tiny body, a cat-like w mouth.
  body: art(String.raw`
   /\     /\
  /  '---'  \
 |  O     O  |
 |  *  w  *  |
  '._______.'
     /|o|\
     (_|_)`),
  // Popping up over your screen. The only way to get rid of her is typing L, O, L.
  box: art(String.raw`
.----------------.
| /\  /\  PLEASE |
|( O  O ) STAND  |
| \ ww /  BY...  |
|  type L-O-L    |
'----------------'`),
};

SPRITES.bnt = {
  // Bonnet: a small pink bunny hand puppet (Bon-Bon's pink twin), sleeve and all.
  body: art(String.raw`
   .-.   .-.
   | |   | |
  .' '---' '.
 /  O     O  \
 |  *  o  *  |
  \  \___/  /
   '->=o=<-'
    |     |
    |_____|`),
  // Walking across your office: tiny, ears on top, and the nose (o) to click in the middle.
  walk: art(String.raw`
(\_/)
(OoO)`),
  scare: art(String.raw`
        .--.            .--.
        |  |            |  |
        |  |            |  |
      .-'  '------------'  '-.
     /                        \
    |   .---.          .---.   |
    |  (  O  )        (  O  )  |
    |   '---'          '---'   |
    | **        (oo)        ** |
    |      .------------.      |
    |      |VVVVVVVVVVVV|      |
    |      |            |      |
     \     |^^^^^^^^^^^^|     /
      \    '------------'    /
       '-.________________.-'
              >==oo==<`),
};

// ======================================================================
// Freddy Fazbear's Pizza: the withered band and friends
// ======================================================================
SPRITES.wfr = {
  // Withered Freddy: one ear torn off, his jaw hanging, a hole in his chest (% are torn spots with wires),
  // a bare metal arm and leg.
  body: art(String.raw`
      ___
    _|___|_
  n[__,____]
   [ O   O ]
   [  (_)  ]
   [ |vvv| ]
   '-|^^^|-'
   /[ >o< ]\
  / [%=#=%] |
 m  [_%___]  m
    |=| [_]`),
  door: art(String.raw`
    ___
  _|___|_
 n[  ,  ]
  [O   O]
  [ (_) ]
  [|vvv|]
  '|^^^|'
 /[ >o< ]\
 |[%=#=%]|
 m[__%__]=
  [  |  ]m
  [__|__]
  |=| [_]`),
  scare: art(String.raw`
              _________
             |         |
             |         |
          ___|_________|___
   .--.  [                 ]  %
  ( () )_[    %%           ]_%~
   '--'  [   .--.   .--.   ]  ~
         [   ( O)   (O )   ]
         [   '--'   '--'   ]
         [      (___)  %   ]
         [ .-------------. ]
         [ |V V   V V V V| ]
         [ |             | ]
         [ |             | ]
         [ |^ ^ ^   ^ ^ ^| ]
         [_'-------------'_]`),
};

SPRITES.wbo = {
  // Withered Bonnie: no face at all, just a dark hole with two little eyes and a bare metal jaw.
  // His left arm is gone (wires hang where it was).
  body: art(String.raw`
    .-.  .-.
    | |  | |
   .' '--' '.
   |  .--.  |
   | (O  O) |
   | |%~~%| |
   '.\VVVV/.'
   _.'>==<'._
  / |      | %
  w |__%___| ~
    [=]  [_]`),
  // Standing right there in your office.
  office: art(String.raw`
   .-.    .-.
   | |    | |
   | |    | |
  .' '----' '.
  |   .--.   |
  |  (O  O)  |
  |  |%~~%|  |
  '. \VVVV/ .'
    '.^^^^.'
  _.-'>==<'-._
 /  |      | %
w   |______| ~`),
  scare: art(String.raw`
        .-.         .-.
       |   |       |   |
       |   |       |   |
       |   |       |   |
     .-'   '-------'   '-.
    /     .---------.     \
   |     /  %~~~~~%  \     |
   |    |   (O) (O)   |    |
   |    |  %~%   %~%  |    |
   |    |  .VVVVVVV.  |    |
   |    | <         > |    |
    \   |  '^^^^^^^'  |   /
     \    \_________/    /
      '-.___________.-'
         ~   >===<   ~`),
};

SPRITES.wch = {
  // Withered Chica: her beak hangs wide open and broken, her hands are gone (just wires), and her bib
  // still says LET'S EAT.
  body: art(String.raw`
      \ | /
    .-------.
   /  O   O  \
  |   /vvv\   |
  |  |     |  |
   \_\^^ ^^/_/
  .-'%------'-.
 /  |LET'S|   \
 %  | EAT |   %
 ~ \|_____|__/ ~
    |__|  |__|`),
};

SPRITES.wfx = {
  // Withered Foxy: a torn ear, eyepatch (#), hook (J), missing teeth, and bare metal legs.
  body: art(String.raw`
   /\     /|
  /  \___/ |
 | (##)  ( O)|
 |     \     |
 |  .--------.
  \ |VV V VV>
   \|^^^ ^^/
  .-'------'-.
 J  |  %%  |  \
    |______|
    |=|  |=|`),
  vent: art(String.raw`
[=======]
 /(# O)\
  \VVV/`),
  // Like Foxy's jumpscare, but torn: an ear ripped off, teeth missing, wires poking out.
  scare: art(String.raw`
     /\                      ~
    /  \                   _%_
   /    \_________________/    \
   |       %%                   |
   |  (#####)        ( O )      |
   |     \          ~%~         |
   |      '.________________    |
   |      |V V   V V V   V V\   |
   |      |                  >  |
   |      |^ ^ ^   ^ ^ ^ ^ ^/   |
    \     '-----------------'  /
     '-.____%_______________.-'
 J___/`),
};

SPRITES.end = {
  // Endo-01: a bare endoskeleton. A metal skull, a spine of [#] blocks, ball joints (o).
  body: art(String.raw`
    .-----.
   | (O O) |
    \[|||]/
     '-+-'
   o==[#]==o
   |  [#]  |
   |  [#]  |
   w  =+=  w
     /   \
     |   |
    _o   o_`),
  // Shorter than the others (on request, 2026-12-15: "make endo shorter"): a short spine and short legs,
  // so in the doorway he stands low, on the floor.
  door: art(String.raw`
  .-----.
 | (O O) |
  \[|||]/
   '-+-'
 o==[#]==o
 |  [#]  |
 w  =+=  w
   /   \
  _o   o_`),
  // Walking: one arm swinging forward, legs mid-stride.
  cam: art(String.raw`
   .-----.
  | (O O) |
   \[|||]/
    '-+-'
  o==[#]==o
 /   [#]  |
w    [#]  |
     =+=  w
    /   \
   /     \
  o       o`),
  scare: art(String.raw`
            .-----------.
         .-'             '-.
       .'                   '.
      /    .---.     .---.    \
     |    / (O) \   / (O) \    |
     |    \     /   \     /    |
     |     '---'     '---'     |
      \          /_\          /
       \  .---------------.  /
        | |V|V|V|V|V|V|V|V| |
        | |               | |
        | |^|^|^|^|^|^|^|^| |
         \'---------------'/
          '-=-=-=-=-=-=-=-'
                 [#]`),
};

SPRITES.gfr = {
  // Golden Freddy: an empty gold suit slumped against the wall, arms limp, legs out.
  body: art(String.raw`
      ___
    _|___|_
  n[       ]n
   [ O   O ]
   [  (_)  ]
   [ '---' ]
   '-.>o<.-'
  _/[  o  ]\_
 (_ [  o  ] _)
  __[_____]__
 (__)     (__)`),
  // Slumped on the floor in front of your desk: dark eye holes, a tiny white pupil in each.
  office: art(String.raw`
       ___
     _|___|_
   n[       ]n
    [(.) (.)]
    [  (_)  ]
    [ '---' ]
  __'-.>o<.-'__
 /  [   o   ]  \
(_)_[_______]_(_)
  (____)   (____)`),
  // No teeth, no noise: just that face, much too close, with its mouth hanging open.
  scare: art(String.raw`
              _________
             |         |
             |         |
          ___|_________|___
   .--.  [                 ]  .--.
  ( () )_[                 ]_( () )
   '--'  [  .---.   .---.  ]  '--'
         [ (     ) (     ) ]
         [ (  .  ) (  .  ) ]
         [ (     ) (     ) ]
         [  '---'   '---'  ]
         [      (___)      ]
         [   .---------.   ]
         [   |         |   ]
         [   '---------'   ]
         [______>=o=<______]`),
};

// Not a character: when the office gets too hot, you pass out. A thermometer bursting at the top.
SPRITES.heat = {
  scare: art(String.raw`
      \    \  |  /    /
    *   .  _\_|_/_  .   *
         _/ ^ v ^ \_
           |     |      TOO
           | ### |      HOT!
     120 - | ### |
           | ### |   ~  ~
     100 - | ### |  ~  ~
           | ### |   ~  ~
      80 - | ### |
           | ### |
          .' ### '.
         /  .###.  \
        |  (#####)  |
         \  '###'  /
          '-.___.-'`),
};

// ---------- the accent colors ----------
// Like art.js's accent block: the { } keeps the short names inside it, so they can't clash with names in
// the other scripts. region(drawing, firstRow, lastRow, color, firstCol, lastCol) counts from 0, and
// includes the spaces at the start of a line. A later call paints over an earlier one.
{
const S = SPRITES;
// Toy Freddy: black hat, brows, nose and bow tie, blue eyes, pink cheeks, a gold belly patch and a grey
// microphone; on camera a violet cabinet with a sky blue screen, red buttons, and a grey controller.
region(region(S.tfr.body, 0, 1, 'x'), 2, 3, 'x', 4, 12); tint(tint(S.tfr.body, 'O', 'b'), '*', 'p'); region(S.tfr.body, 5, 5, 'x', 7, 9);
region(S.tfr.body, 7, 7, 'x', 6, 10); region(S.tfr.body, 8, 9, 'k', 6, 10); region(S.tfr.body, 8, 9, 'G', 15, 15);
region(S.tfr.cam, 0, 2, 'x', 0, 7); tint(tint(S.tfr.cam, 'O', 'b'), '*', 'p'); region(S.tfr.cam, 4, 4, 'x', 3, 5); region(S.tfr.cam, 5, 5, 'x', 3, 5);
region(S.tfr.cam, 7, 7, 'G', 1, 7); region(S.tfr.cam, 0, 10, 'v', 9, 12); region(S.tfr.cam, 1, 2, 'c', 10, 11); region(S.tfr.cam, 4, 4, 'r', 10, 11);
region(region(S.tfr.scare, 0, 2, 'x'), 3, 3, 'x', 8, 26); region(S.tfr.scare, 5, 5, 'x', 7, 27); tint(tint(S.tfr.scare, 'O', 'b'), '*', 'p');
region(S.tfr.scare, 7, 8, 'x', 15, 19); region(S.tfr.scare, 10, 12, 'w', 11, 23); region(S.tfr.scare, 15, 15, 'x'); region(S.tfr.scare, 10, 12, 'G', 30, 32);
// Toy Bonnie: pink inner ears, black lashes, green eyes, pink cheeks, a red nose and bow tie, white teeth,
// and a red guitar with a grey neck.
region(S.tbo.body, 1, 1, 'p', 5, 5); region(S.tbo.body, 1, 1, 'p', 11, 11); region(S.tbo.body, 4, 4, 'x', 4, 12);
tint(tint(S.tbo.body, 'O', 'g'), '*', 'p'); region(S.tbo.body, 6, 6, 'r', 7, 9); region(S.tbo.body, 7, 7, 'w', 6, 10);
region(S.tbo.body, 8, 8, 'r', 6, 10); region(S.tbo.body, 9, 9, 'G', 4, 15); region(S.tbo.body, 9, 9, 'r', 1, 3);
region(S.tbo.vent, 0, 0, 'G'); tint(tint(S.tbo.vent, 'O', 'g'), '*', 'p');
region(S.tbo.scare, 6, 6, 'x', 7, 29); tint(tint(S.tbo.scare, 'O', 'g'), '*', 'p'); region(S.tbo.scare, 9, 9, 'r', 16, 18);
region(S.tbo.scare, 11, 13, 'w', 13, 21); region(S.tbo.scare, 15, 15, 'r');
// Toy Chica: blue eyes, pink cheeks, orange beak and feet, white bib, a pink cupcake with a yellow candle;
// in the jumpscare black eye sockets, a grey metal jaw with white teeth, and pink LET'S PARTY letters.
tint(tint(S.tch.body, 'O', 'b'), '*', 'p'); region(S.tch.body, 3, 4, 'o', 5, 7); region(S.tch.body, 6, 8, 'w', 3, 7);
region(S.tch.body, 6, 8, 'p', 11, 15); region(S.tch.body, 6, 6, 'y', 13, 13); region(S.tch.body, 9, 9, 'o');
region(S.tch.scare, 4, 6, 'x', 8, 22); tint(tint(S.tch.scare, 'O', 'b'), '*', 'p');
region(S.tch.scare, 7, 10, 'G', 9, 21); region(S.tch.scare, 8, 9, 'w', 11, 19); region(S.tch.scare, 12, 14, 'w', 5, 25); region(S.tch.scare, 13, 13, 'p', 9, 21);
region(S.tch.scare, 12, 14, 'p', 31, 35); region(S.tch.scare, 12, 12, 'y', 33, 33);
// Cupcake.toy: a yellow flame on a white candle, blue eyes, white buck teeth, a sky blue paper cup.
region(region(S.cpt.body, 0, 0, 'y'), 1, 1, 'w'); tint(S.cpt.body, 'O', 'b'); region(S.cpt.body, 4, 4, 'w', 4, 8); region(S.cpt.body, 5, 7, 'c');
tint(tint(S.cpt.desk, 'i', 'y'), 'O', 'b'); region(S.cpt.desk, 2, 2, 'c');
// BB: yellow propeller, a red and blue beanie, blue eyes, pink cheeks, white teeth, a red and blue striped
// shirt, blue shoes, a white sign, and a red balloon on a grey string.
region(S.bb.body, 0, 0, 'y', 5, 9); region(S.bb.body, 1, 1, 'r', 4, 10); region(S.bb.body, 2, 2, 'b', 3, 11); tint(tint(S.bb.body, 'O', 'b'), '*', 'p');
region(S.bb.body, 4, 4, 'w', 5, 9); region(S.bb.body, 7, 7, 'r', 5, 9); region(S.bb.body, 8, 8, 'b', 5, 9); region(S.bb.body, 8, 8, 'w', 0, 3);
region(S.bb.body, 9, 9, 'b'); region(S.bb.body, 0, 1, 'r', 13, 15); region(S.bb.body, 2, 5, 'G', 14, 14);
region(S.bb.vent, 0, 0, 'G'); tint(tint(S.bb.vent, 'O', 'b'), '*', 'p'); region(S.bb.vent, 2, 2, 'w', 3, 5);
region(S.bb.scare, 0, 1, 'y', 15, 19); region(S.bb.scare, 2, 2, 'r', 6, 28); region(S.bb.scare, 3, 3, 'b', 6, 28);
region(S.bb.scare, 4, 4, 'r', 6, 28); region(S.bb.scare, 5, 5, 'b', 6, 28); region(S.bb.scare, 2, 4, 'r', 0, 2); region(S.bb.scare, 5, 7, 'G', 0, 2);
tint(tint(S.bb.scare, 'O', 'b'), '*', 'p'); region(S.bb.scare, 10, 11, 'w', 10, 24); region(S.bb.scare, 13, 13, 'r'); region(S.bb.scare, 0, 0, 'w', 2, 7);
// Mangle: pink ears, cheeks, nose, bow tie and patches, red lipstick, a grey metal head, sky blue wires,
// red torn spots, yellow eyes, white teeth.
region(S.mng.body, 0, 0, 'p', 0, 7); region(S.mng.body, 0, 3, 'G', 11, 15); region(S.mng.body, 2, 2, 'r', 3, 5); region(S.mng.body, 2, 2, 'p', 4, 4);
region(S.mng.body, 3, 3, 'p', 3, 5); region(S.mng.body, 5, 5, 'p', 1, 5); region(S.mng.body, 4, 4, 'p', 4, 7);
tint(tint(tint(S.mng.body, '~', 'c'), 'O', 'y'), '*', 'p'); region(S.mng.body, 2, 2, 'w', 13, 14);
region(S.mng.cam, 0, 0, 'p', 0, 6); region(S.mng.cam, 0, 2, 'G', 9, 12); region(S.mng.cam, 2, 2, 'r', 3, 5); region(S.mng.cam, 2, 2, 'p', 4, 4);
region(S.mng.cam, 3, 3, 'p', 4, 6); region(S.mng.cam, 4, 4, 'p', 0, 4);
tint(tint(tint(S.mng.cam, '~', 'c'), 'O', 'y'), '*', 'p'); region(S.mng.cam, 2, 2, 'w', 10, 11);
region(S.mng.scare, 0, 1, 'p'); region(S.mng.scare, 2, 4, 'G', 26, 30); region(S.mng.scare, 12, 12, 'G', 6, 18); region(S.mng.scare, 4, 5, 'p', 10, 13);
region(S.mng.scare, 6, 6, 'r', 6, 17); region(S.mng.scare, 10, 10, 'r', 6, 17); region(S.mng.scare, 12, 12, 'p', 11, 13);
tint(tint(tint(tint(S.mng.scare, '~', 'c'), '%', 'r'), 'O', 'y'), '*', 'p'); region(S.mng.scare, 7, 9, 'w', 7, 16);
// Circus Baby: red pigtails, green eyes, pink cheeks, red buttons and skirt.
for (const d of [S.bab.body, S.bab.far, S.bab.mid, S.bab.near, S.bab.scare]) tint(tint(tint(d, '@', 'r'), 'O', 'g'), '*', 'p');
region(S.bab.body, 6, 7, 'r', 7, 9); region(S.bab.body, 8, 8, 'r'); region(S.bab.body, 5, 5, 'w', 6, 10);
region(S.bab.near, 7, 7, 'w', 5, 7);
region(S.bab.far, 2, 2, 'r');
region(S.bab.mid, 4, 4, 'r', 3, 5); region(S.bab.mid, 5, 5, 'r');
region(S.bab.near, 8, 9, 'r', 6, 8); region(S.bab.near, 10, 10, 'r', 3, 11);
region(S.bab.scare, 8, 10, 'w', 13, 21); region(S.bab.scare, 13, 13, 'r', 16, 18);
// Funtime Freddy: pink ears and cheeks and buttons, blue eyes, a violet bow tie, a grey microphone, and
// Bon-Bon in blue with green eyes.
for (const d of [S.ffr.body, S.ffr.cam, S.ffr.camAlone]) {
  tint(tint(tint(tint(d, 'n', 'p'), 'O', 'b'), '*', 'p'), 'Q', 'G');
  region(d, 4, 4, 'v', 8, 10); region(d, 5, 6, 'p', 9, 9);
}
for (const d of [S.ffr.body, S.ffr.cam]) { region(d, 4, 6, 'b', 0, 4); region(d, 5, 5, 'g', 1, 1); region(d, 5, 5, 'g', 3, 3); }
tint(tint(S.ffr.scare, 'O', 'b'), '*', 'p'); region(S.ffr.scare, 1, 1, 'p', 5, 6); region(S.ffr.scare, 1, 1, 'p', 26, 27);
region(S.ffr.scare, 9, 11, 'w', 10, 22); region(S.ffr.scare, 14, 14, 'v', 14, 18);
region(S.ffr.scare, 7, 9, 'b', 29, 33); region(S.ffr.scare, 8, 8, 'g', 30, 30); region(S.ffr.scare, 8, 8, 'g', 32, 32);
// Ballora: blue hair, black lashes, violet eyes and bodice, red lips, a pink tutu.
region(S.bal.body, 1, 1, 'b', 7, 10); region(S.bal.body, 2, 2, 'b', 5, 12); region(S.bal.body, 3, 3, 'x', 5, 12);
tint(S.bal.body, 'O', 'v'); region(S.bal.body, 5, 5, 'r', 7, 10); region(S.bal.body, 7, 7, 'v'); region(S.bal.body, 8, 9, 'p');
region(S.bal.scare, 0, 2, 'b'); region(S.bal.scare, 4, 4, 'x'); tint(tint(S.bal.scare, 'O', 'v'), '*', 'p');
region(S.bal.scare, 8, 8, 'r', 13, 22); region(S.bal.scare, 12, 12, 'r', 13, 22); region(S.bal.scare, 10, 10, 'r', 11, 11);
region(S.bal.scare, 10, 10, 'r', 24, 24); region(S.bal.scare, 9, 11, 'w', 14, 21); region(S.bal.scare, 14, 14, 'v');
// Funtime Foxy: pink ears and cheeks, gold eyes, a black nose, a violet bow tie, gold buttons, white teeth.
region(S.ffx.body, 0, 0, 'p'); tint(tint(S.ffx.body, 'O', 'y'), '*', 'p'); region(S.ffx.body, 3, 3, 'x', 7, 7);
region(S.ffx.body, 5, 5, 'v', 5, 9); region(S.ffx.body, 6, 7, 'k', 7, 7);
region(S.ffx.scare, 0, 1, 'p'); tint(tint(S.ffx.scare, 'O', 'y'), '*', 'p'); region(S.ffx.scare, 6, 6, 'x', 14, 18);
region(S.ffx.scare, 8, 11, 'w', 9, 23); region(S.ffx.scare, 13, 13, 'v');
// Lolbit: yellow eyes, pink cheeks, a white light on her chest; on the pop-up, grey PLEASE STAND BY and
// a bright white "type L-O-L".
tint(tint(S.lol.body, 'O', 'y'), '*', 'p'); region(S.lol.body, 5, 5, 'w', 7, 7);
region(S.lol.box, 2, 2, 'y', 3, 3); region(S.lol.box, 2, 2, 'y', 6, 6); region(S.lol.box, 1, 3, 'G', 10, 15); region(S.lol.box, 4, 4, 'w', 3, 12);
// Bonnet: green eyes, white cheeks, a red nose, a violet bow tie, white teeth.
tint(tint(S.bnt.body, 'O', 'g'), '*', 'w'); region(S.bnt.body, 4, 4, 'r', 7, 7); region(S.bnt.body, 6, 6, 'v', 5, 9);
tint(tint(S.bnt.walk, 'O', 'g'), 'o', 'r');
tint(tint(S.bnt.scare, 'O', 'g'), '*', 'w'); region(S.bnt.scare, 8, 8, 'r', 16, 19); region(S.bnt.scare, 10, 12, 'w', 12, 23); region(S.bnt.scare, 15, 15, 'v');
// The withereds: red torn spots (%), sky blue loose wires (~), grey bare metal.
// Withered Freddy: black hat and bow tie, blue eyes.
region(S.wfr.body, 0, 1, 'x'); tint(tint(S.wfr.body, 'O', 'b'), '%', 'r'); region(S.wfr.body, 7, 7, 'x', 6, 8);
region(S.wfr.body, 8, 8, 'G', 6, 8); region(S.wfr.body, 10, 10, 'G', 4, 6);
region(S.wfr.door, 0, 1, 'x'); tint(tint(S.wfr.door, 'O', 'b'), '%', 'r'); region(S.wfr.door, 7, 7, 'x', 4, 6);
region(S.wfr.door, 8, 8, 'G', 4, 6); region(S.wfr.door, 9, 9, 'G', 9, 9); region(S.wfr.door, 12, 12, 'G', 2, 4);
region(region(S.wfr.scare, 0, 2, 'x'), 3, 3, 'x', 13, 23); tint(tint(tint(S.wfr.scare, 'O', 'b'), '%', 'r'), '~', 'c');
region(S.wfr.scare, 11, 14, 'w', 12, 24);
// Withered Bonnie: a grey metal face hole, red eyes, white teeth, red bow tie.
region(S.wbo.body, 3, 6, 'G', 5, 10); tint(tint(tint(S.wbo.body, 'O', 'r'), '%', 'r'), '~', 'c');
region(S.wbo.body, 6, 6, 'w', 6, 9); region(S.wbo.body, 7, 7, 'r', 6, 9); region(S.wbo.body, 10, 10, 'G', 4, 6);
region(S.wbo.office, 4, 8, 'G', 5, 10); tint(tint(tint(S.wbo.office, 'O', 'r'), '%', 'r'), '~', 'c');
region(S.wbo.office, 7, 8, 'w', 6, 9); region(S.wbo.office, 9, 9, 'r', 6, 9);
region(S.wbo.scare, 5, 12, 'G', 9, 21); tint(tint(tint(S.wbo.scare, 'O', 'r'), '%', 'r'), '~', 'c');
region(S.wbo.scare, 9, 11, 'w', 11, 19); region(S.wbo.scare, 14, 14, 'r', 13, 17);
// Withered Chica: violet eyes, an orange beak (white teeth), a white bib, orange feet.
tint(S.wch.body, 'O', 'v'); region(S.wch.body, 3, 3, 'o', 6, 10); region(S.wch.body, 4, 5, 'o', 5, 11);
region(S.wch.body, 3, 3, 'w', 7, 9); region(S.wch.body, 5, 5, 'w', 6, 10); region(S.wch.body, 7, 9, 'w', 5, 9);
tint(tint(S.wch.body, '%', 'r'), '~', 'c'); region(S.wch.body, 10, 10, 'o');
// Withered Foxy: black eyepatch, yellow eye, white teeth, a grey hook and grey metal legs.
for (const d of [S.wfx.body, S.wfx.vent, S.wfx.scare]) tint(tint(tint(tint(tint(tint(d, '#', 'x'), 'O', 'y'), 'V^', 'w'), 'J', 'G'), '%', 'r'), '~', 'c');
region(S.wfx.body, 10, 10, 'G'); region(S.wfx.vent, 0, 0, 'G');
// Endo-01: red eyes, white teeth, a grey jaw hinge.
for (const d of [S.end.body, S.end.door, S.end.cam, S.end.scare]) tint(d, 'O', 'r');
region(S.end.body, 2, 2, 'w', 6, 8); region(S.end.door, 2, 2, 'w', 4, 6); region(S.end.cam, 2, 2, 'w', 5, 7);
region(S.end.scare, 9, 11, 'w', 11, 25); region(S.end.scare, 13, 13, 'G');
// Golden Freddy: gold is his own color, so only his tiny white pupils, black eye holes and bow tie.
tint(S.gfr.body, 'O', 'w'); region(S.gfr.body, 6, 6, 'x', 6, 8);
region(S.gfr.office, 3, 3, 'x', 5, 11); region(S.gfr.office, 3, 3, 'w', 6, 6); region(S.gfr.office, 3, 3, 'w', 10, 10); region(S.gfr.office, 6, 6, 'x', 7, 9);
region(S.gfr.scare, 6, 10, 'x', 11, 25); region(S.gfr.scare, 8, 8, 'w', 14, 14); region(S.gfr.scare, 8, 8, 'w', 22, 22);
region(S.gfr.scare, 12, 14, 'x', 13, 23); region(S.gfr.scare, 15, 15, 'x', 16, 20);
// The heat: yellow sparks, white broken glass, red mercury, a yellow TOO HOT!, orange heat waves, grey numbers.
region(S.heat.scare, 0, 1, 'y'); region(S.heat.scare, 2, 2, 'w'); tint(tint(S.heat.scare, '#', 'r'), '~', 'o');
region(S.heat.scare, 3, 4, 'y', 24, 27); region(S.heat.scare, 5, 9, 'G', 5, 9);

// In a dark doorway only the eyes show (see the door drawings in art.js).
S.wfr.door.eyes = { at: findAll(S.wfr.door, 'O'), color: 'b' };
S.end.door.eyes = { at: findAll(S.end.door, 'O'), color: 'r' };
}

// ======================================================================
// The salvage walk: each location's rooms
// ======================================================================
// Every location has 7 rooms in the same shape (index: place):
//     [0][1][2]
//     [3][4][5]
//        [6]      6 is always the entrance, where you come in and leave
// WALK_NAMES are their names, WALK_PROPS a small drawing of the furniture in each (at most 6 x 20,
// drawn in the room's color, so they have no accents).
const WALK_NAMES = {
  toys: ['Party Room 1', 'Show Stage', 'Party Room 2', 'Game Area', 'Prize Corner', "Kid's Cove", 'Entrance'],
  circus: ['Circus Control', 'Ballora Gallery', 'Auditorium', 'Parts & Service', 'Breaker Room', 'Scooping Room', 'Entrance'],
  pizza: ['Backstage', 'Show Stage', 'Pirate Cove', 'Parts & Service', 'Dining Area', 'Kitchen', 'Entrance'],
};

const WALK_PROPS = {
  // New Freddy Fazbear's: bright and new, party rooms and games.
  toys: [
    // Party Room 1: a long party table with party hats.
    art(String.raw`
  ^    ^    ^    ^
 [=]  [=]  [=]  [=]
.------------------.
| o    o    o    o |
'------------------'
  ||            ||`),
    // Show Stage: curtains and the stage edge.
    art(String.raw`
|||| TOY  TIME! ||||
|||              |||
||                ||
||________________||
''''''''''''''''''''`),
    // Party Room 2: a bunch of balloons and a stack of presents.
    art(String.raw`
 ()  ()  ()
  \  |  /     _+_
   \ | /     [_|_]
    \|/     [__|__]
     |      [__|__]
   ~~~~~`),
    // Game Area: two arcade cabinets.
    art(String.raw`
.-----.  .-----.
|[###]|  |[###]|
|_____|  |_____|
| +oo |  | +oo |
|     |  |     |
'-----'  '-----'`),
    // Prize Corner: shelves of prizes.
    art(String.raw`
==================
 [] [?] (@) [] [?]
==================
 (@) [] [?] [] ()
==================
  P R I Z E S !`),
    // Kid's Cove: toy blocks and a rule nobody follows.
    art(String.raw`
  KID'S  COVE
 .--. .--. .--.
 |A | |B | |C |
 '--' '--' '--'
  NO RUNNING!`),
    // Entrance: the way out.
    art(String.raw`
  * WELCOME! *
   .--------.
   |  EXIT  |
 .-'--------'-.
 |  |    o |  |
 |__|______|__|`),
  ],
  // Circus Baby's Entertainment and Rentals: control rooms and show rooms, underground.
  circus: [
    // Circus Control: a row of monitors over a control desk.
    art(String.raw`
.----. .----. .----.
|::::| |::::| |::::|
'----' '----' '----'
 __________________
|o o o [===] o o o |
|__________________|`),
    // Ballora Gallery: mirrors and a dance barre.
    art(String.raw`
 .------.  .------.
 |  *   |  |   *  |
 |      |  |      |
 '------'  '------'
====================
  ~  ~  ~  ~  ~  ~`),
    // Funtime Auditorium: a little stage with its sign.
    art(String.raw`
 *  F U N T I M E  *
||||            ||||
|||              |||
||________________||
''''''''''''''''''''`),
    // Parts & Service: spare heads on a shelf.
    art(String.raw`
 (o o) [o_o] (-.-)
====================
 [=] <#> {%} [=]
====================
 ||              ||`),
    // Breaker Room: the breaker panel (one switch is off...).
    art(String.raw`
.--------------.
| [|] [|] [|]  |
| [|] [ ] [|]  |
| [ ] [|] [|]  |
|  POWER  !!   |
'--------------'`),
    // Scooping Room: the scooper hanging from its rail. Best not to stand under it.
    art(String.raw`
====================
       |  |
     __|__|__
     \  ()  /
      \____/
   [ SCOOPER ]`),
    // Entrance: the way out (still circus-striped).
    art(String.raw`
  ~ ~ ~ ~ ~ ~ ~ ~
   .--------.
   |  EXIT  |
 .-'--------'-.
 |  |    o |  |
 |__|______|__|`),
  ],
  // Freddy Fazbear's Pizza: the old place, dusty and falling apart.
  pizza: [
    // Backstage: shelves of spare heads and parts.
    art(String.raw`
====================
 (o o) (o o) (o o)
====================
  [] []  [=]  [] []
====================
   |            |`),
    // Show Stage: the old sign, the curtains, the stage edge.
    art(String.raw`
||| * FREDDY'S * |||
|||              |||
||                ||
||________________||
''''''''''''''''''''`),
    // Pirate Cove: the sign and the starry curtain.
    art(String.raw`
.------------------.
|  PIRATE   COVE   |
'------------------'
 |*|||||||||||||*|
 |||||||*|||||||||
 =================`),
    // Parts & Service: a head on the workbench, loose wires, a toolbox.
    art(String.raw`
  ___        ____
 (o o)  %~% |====|
 '---'      |TOOL|
====================
 ||              ||
 ||              ||`),
    // Dining Area: the birthday banner over a long table.
    art(String.raw`
~ HAPPY BIRTHDAY! ~
.------------------.
| o    o    o    o |
'------------------'
 ||              ||`),
    // Kitchen: pots steaming on the stove, and the oven.
    art(String.raw`
   ~  ~      ~  ~
  .----.    (____)
  |____|    |    |
.------------------.
| (@) (@)  [OVEN]  |
'------------------'`),
    // Entrance: the way out.
    art(String.raw`
   .--------.
   |  EXIT  |
 .-'--------'-.
 |  |      |  |
 |  |    o |  |
 |__|______|__|`),
  ],
};

// ---------------------------------------------------------------------
// Mendo, the shopkeeper (2026-12-03): on request ("add mendo to them as well", as "a shopkeeper in a
// room"), he stands in one room of every location, and walking up to him opens the Mendo shop. A
// friendly repair endoskeleton under a MENDO sign, with a wrench. Not an animatronic you salvage.
SPRITES.mendo = {
  body: art(String.raw`
  .--------.
  | MENDO! |
  '---++---'
     .--.
    ( OO )
     \==/
  o==[##]==o
  |  [##]  T
  w  [##]
     /  \
    _|  |_`),
};
ICONS.mendo = ['.-+-.', '(O O)', ' \=/ '];
ICON_ACCENTS.mendo = ['', ' g g', ''];
{
  const M = SPRITES.mendo.body;
  region(M, 0, 2, 'k');            // the gold sign
  tint(M, 'O', 'g');               // friendly green eyes
  region(M, 7, 7, 'G', 11, 11);    // the wrench
}
