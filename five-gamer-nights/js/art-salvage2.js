/* =====================================================================
   art-salvage2.js: the pictures of the second batch of salvage
   animatronics (three more locations), and the furniture in those
   locations' rooms.

   This file loads after art-salvage.js and works exactly like it:
   art(String.raw`...`) turns a drawing into a list of lines, and
   tint() / region() add a second color on top (eyes, teeth, bow ties...).
   It only ADDS to objects that already exist (ICONS, ICON_ACCENTS,
   SPRITES, WALK_NAMES, WALK_PROPS); it never makes them again.

   What's in here:
     ICONS / ICON_ACCENTS   the tiny 3-line faces for the menus
     SPRITES.<id>           each animatronic's drawings:
         body      the whole figure in a dark room on the salvage walk
                   (eyes are always the letter O, so findAll(drawing, 'O')
                   can find them to make them glint)
         scare     the big jumpscare head
         cam       how they look on a camera
         door      rushing into a doorway
         office    in (or under, or on) your office desk
         vent      a face peeking out of a vent
         window    a face squashed against the office window
         far / mid / near   Moon creeping down a hall
     SPRITES.fox.door       the band's Foxy, rushing into the left doorway
     WALK_NAMES / WALK_PROPS  each new location's 7 rooms

   The three new locations:
     Fazbear's Frights   a horror attraction full of burnt, rotten leftovers
     Candy's Burgers     a diner with robot cats (and a rat, and a penguin)
     the Pizzaplex       a giant glam-rock mall of a pizza place

   Every design here is our own: each one just fits its name and its job
   ("a rotten rabbit suit", "a glam-rock gator in shades", "a sun and moon
   daycare robot"...), drawn from scratch rather than copied from anywhere.
   Full-size characters, not chibi, funny but still a little creepy.

   The usual rules: plain ASCII only, and a drawing can't END with \
   right before the closing backtick (those lines get a space after it).
   ===================================================================== */

// ---------- menu icons ----------
// Tiny 3-line faces, every line exactly 5 characters. Normal strings, so a backslash is typed \\.
Object.assign(ICONS, {
  // Fazbear's Frights
  spr: ['|| _/', '(o%o)', '[WWW]'],      // Springtrap: one ear bent, a torn snout, a wide grin
  sfr: ['n.-.n', '(o o)', ' \\_/ '],     // Shadow Freddy: just a dark bear shape with white eyes
  pch: [' \\|/ ', '(o o)', '%\\v/%'],    // Phantom Chica: burnt cheeks, jaw hanging open
  jj: ['o.-.o', '(o o)', '/=:=\\'],      // JJ: pigtails, a striped dress
  pfx: ['/%_/\\', '(# o)', 'J\\vv/'],    // Phantom Foxy: a burnt ear, eyepatch, hook
  ned: ['n[=]n', '(o.-)', ' >x< '],      // Nedd Bear: a little hat, a wink, a bow
  // Candy's Burgers and Fries
  cdy: ['o---o', '(o o)', '=\\w/='],     // Candy: round ears, whiskers, a cat mouth
  cnd: ['o>8<o', '(o o)', '=\\w/='],     // Cindy: the same, with a bow on top
  blk: ['/\\_/\\', '(o o)', '(   )'],    // Blank: nothing but eye holes
  rat: ['()_()', '(o o)', '=\\v/='],     // the Rat: round ears, whiskers, one sharp tooth
  chs: ['.---.', '(o o)', '(\\_/)'],     // Chester: a big chimp muzzle and a grin
  pen: [' .-. ', '(o>o)', '/(_)\\'],     // the Penguin: a beak and a white belly
  // the Pizzaplex
  gfd: ['n._.n', '(*.*)', 'Z>o<Z'],      // Glamrock Freddy: star eyes, lightning-bolt shoulders
  mty: ['.^^^.', '[#-#]', 'vVVVv'],      // Monty: a mohawk, shades, a mouth full of teeth
  gch: [' \\*/ ', '(o>o)', ' {=} '],     // Glamrock Chica: a star on her crest, a collar
  rxy: ['/\\~/\\', '(o o)', ' \\v/ '],   // Roxanne Wolf: wolf ears and a swoosh of white hair
  snm: ['\\\\|//', '-o_o-', '//|\\\\'],  // Sun / Moon: a face in a ring of rays
  sec: ['.-=-.', '[o x]', '/|*|\\'],     // Security breach: a flashlight on top, one eye glitched, a badge
});
// Their accent masks (see "accent colors" in art.js).
Object.assign(ICON_ACCENTS, {
  spr: ['', ' yry ', ' www '],           // yellow eyes, a red torn spot, white teeth
  sfr: ['', ' w w ', ''],                // white glowing eyes
  pch: ['', ' w w ', 'xooox'],           // white eyes, an orange beak, burnt black cheeks
  jj: ['', ' v v ', ' r r '],            // violet eyes, red stripes
  pfx: [' x   ', ' x w ', 'G ww '],       // a burnt ear, black eyepatch, pale eye, grey hook, white teeth
  ned: [' xxx ', ' g   ', ' rrr '],      // black hat, green eye, red bow
  cdy: ['', ' y y ', 'w w w'],           // yellow eyes, white whiskers and mouth
  cnd: [' rrr ', ' p p ', 'w w w'],      // red bow, pink eyes, white whiskers
  blk: ['', 'xw wx', ''],                // black eye holes with white pupils
  rat: ['pp pp', ' r r ', 'w w w'],      // pink ears, red eyes, white whiskers and tooth
  chs: ['', ' y y ', ' www '],           // yellow eyes, white grin
  pen: ['', ' wow ', ' www '],           // white eyes, orange beak, white belly
  gfd: ['', ' y y ', 'ypppy'],           // yellow star eyes and bolts, pink bow tie
  mty: [' vvv ', 'xx xx', ' www '],      // purple mohawk, black shades, white teeth
  gch: ['  y  ', ' vov ', ' kkk '],      // yellow star, violet eyes, orange beak, gold collar
  rxy: ['  w  ', ' g g ', '  w  '],      // white hair, green eyes, a white fang
  snm: ['ooooo', 'ob bo', 'ooooo'],      // orange rays, blue eyes
  sec: ['  y  ', ' r r ', '  k  '],      // yellow flashlight, red eyes, gold badge
});

// The band's Foxy (art.js) rushing into the left doorway: leaning in, mouth open, hook out.
// Drawn from the game's own Foxy: eyepatch (#), hook (J), long jaw.
SPRITES.fox.door = art(String.raw`
  /\  /\
 /  \/  \
|(##) (O)|
|    \   |
|.------.|
||VVVVVV>|
|'^^^^^^'|
 \______/
J/|    |\
  |____| \
  /    \
 /      \
/_      \_`);

// ======================================================================
// Fazbear's Frights: The Horror Attraction
// ======================================================================
SPRITES.spr = {
  // Springtrap: a rotten old rabbit suit. One ear bent over, a torn snout (%), a too-wide grin, and
  // the metal skeleton inside ([##]) showing through a hole in his chest.
  body: art(String.raw`
  .-.    ___
  | |   /__/
 _| |__//_
/ O  %  O \
| .-----. |
| |WWWWW| |
 \'^^^^^'/
 .'%[##]'.
/ |%[##]~|\
  |_|  |_|
  [=]  [_]`),
  // Standing on the cameras, arms hanging, very still.
  cam: art(String.raw`
 .-.    __
 | |   /_/
 | |  //
_| |_//_
/O  % O\
|.----.|
||WWWW||
\'^^^^'/
/'%[#]'\
| %[#] |
m|_||_|m`),
  // That grin, much too close. The bent ear flops over the top.
  scare: art(String.raw`
      .--.          ____
      |  |         /___/
      |  |        //
      |  |       //
   ___|  |______//___
  /                  \
 |                    |
 |   .---.    .---.   |
 |  (  O  )  (  O  )  |
 |   '---' %% '---'   |
 | %~%                |
 |  .---------------. |
 |  |VVVVVVVVVVVVVVV| |
 |  |               | |
 |  |^^^^^^^^^^^^^^^| |
  \ '---------------' /
   '-.__%[###]__%__.-'`),
};

SPRITES.sfr = {
  // Shadow Freddy: not really a suit, more a bear-shaped hole in the dark (:::), slumped against the
  // wall. Only his white eyes really show.
  body: art(String.raw`
  n.-------.n
   /       \
  |  O   O  |
  |   (_)   |
   \ ':::' /
 .--'-----'--.
/ ::::::::::: \
| ::::::::::: |
 \_:::::::::_/
  (___)  (___)`),
  // Sitting in your office, right where you'd never put a bear.
  office: art(String.raw`
 n.------.n
  /      \
 |  O  O  |
 |  (__)  |
  \______/
 .'::::::'.
/ :::::::: \
| :::::::: |
 (__)  (__)`),
  // The shadow opens its mouth. Wisps of dark (:) trail off the bottom.
  scare: art(String.raw`
   .--.              .--.
  ( :: )____________( :: )
   '--'/            \'--'
      /              \
     |                |
     |   .--.  .--.   |
     |   (O )  ( O)   |
     |   '--'  '--'   |
     |      (__)      |
     | .------------. |
     | |VVVVVVVVVVVV| |
     | |            | |
     | |            | |
     | |^^^^^^^^^^^^| |
      \'------------'/
       '-.________.-'
   :.  .:  ::  :.  .:`),
};

SPRITES.pch = {
  // Phantom Chica: burnt (% are scorch marks), her beak hanging open, her bib still hopeful.
  body: art(String.raw`
     \ | /
   .-------.
  /  O   O  \
 |  %/vvv\   |
 |   |   |  %|
  \__\^^^/__/
  .-'-----'-.
 /% |EAT!| %\
 |  |____|  |
  \_%| |%|_/
    |_| |_|`),
  // Standing in your office. Was she always there?
  office: art(String.raw`
    \ | /
  .-------.
 /  O   O  \
|  %/vvv\   |
|   \^^^/  %|
 \_________/
 .-'-----'-.
/% |EAT!| %\
|  |____|  |
 |_|    |_|`),
  scare: art(String.raw`
              \  |  /
           .-----------.
       .--'             '--.
      /                     \
     |    (O)        (O)    |
     | %%                    |
     |       .-------.    %  |
     |      /VVVVVVVVV\      |
     |     |           |     |
     |     |           |     |
     |      \^^^^^^^^^/      |
      \  %   '-------'      /
       '-.______%_________.-'
     .-----------------------.
     |%      E A T !!!      %|
     |_______________________|`),
};

SPRITES.jj = {
  // JJ: a small girl animatronic. Pigtails (o), a striped dress, rosy cheeks, and a red balloon.
  body: art(String.raw`
             .-.
   o.---.o  (   )
  o/ O O \o  '-'
   | *u* |    |
    \___/     |
   .-'-'-.   /
  / |=:=| \_/
 o  |:=:|
    |=:=|
   /_____\
    (_) (_)`),
  // Hiding under your desk: only the top of her head and her eyes peek out.
  office: art(String.raw`
o .----. o
 ( O  O )`),
  scare: art(String.raw`
  .-.                         .-.
 (   )  .-----------------.  (   )
  '-' .-'                 '-. '-'
     /                       \
     |   .---.       .---.   |
     |  (  O  )     (  O  )  |
     |   '---'       '---'   |
     |  *                 *  |
     |       .-------.       |
     |      /VVVVVVVVV\      |
     |     |           |     |
      \     \^^^^^^^^^/     /
       \     '-------'     /
        '-._____________.-'
           /=:=:=:=:=:=\ `),
};

SPRITES.pfx = {
  // Phantom Foxy: a burnt, ghostly fox (% are scorch marks). Eyepatch (#), hook (J), teeth missing.
  body: art(String.raw`
   /\      /%
  /  \____/  \
 | (##)  ( O) |
 |  %   \     |
 |  .--------.
  \ |VVVVVVVV>
   \|^^^^^^^/
  .-'---%----'-.
 J  |  %     |  \
    |________|
    |_|    |_|`),
  // Rushing into a doorway, mid-run.
  door: art(String.raw`
  /\  /%
 /  \/  \
|(##) (O)|
| %  \   |
|.------.|
||VV VVV>|
|'^^^ ^^'|
 \__%___/
J/| %  |\
  |____| \
  /    \
 /      \
/_      \_`),
  // Wisps (~) trail off him, like smoke.
  scare: art(String.raw`
  ~   /\                  /\   ~
     /  \________________/  \
    /   %                    \
   |   (#####)      (  O  )   |
   | ~   \    %       '-'   ~ |
   |      .--------------.    |
   |     /VV VVVV VVVV VVV>   |
   |    |                 >   |
   |    |                /    |
   |     \^^^^ ^^^^ ^^^^/   % |
    \  % '--------------'    /
     '-._______%__________.-'
  J__/    ~    ~    ~    ~`),
};

SPRITES.ned = {
  // Nedd Bear: a scruffy little bear with a hat (pink band) and a bow, stitched smile.
  body: art(String.raw`
      _____
    _|_____|_
  n(  O   O  )n
   (   (_)   )
   (  \_v_/  )
    '.>-o-<.'
   _/(  o  )\_
  (_ (  o  ) _)
     (_____)
     (__)(__)`),
  // Peeking out of a vent.
  vent: art(String.raw`
[=======]
 n(O O)n
  \_v_/`),
  scare: art(String.raw`
               _______
             _|=======|_
   .--.   .-'           '-.   .--.
  ( () )_/                 \_( () )
   '--' |                   | '--'
        |   .--.     .--.   |
        |   (O )     ( O)   |
        |   '--'     '--'   |
        | *     (___)     * |
        |  .-------------.  |
        |  |V V V V V V V|  |
        |  |             |  |
        |  |^ ^ ^ ^ ^ ^ ^|  |
         \ '-------------' /
          '-.___________.-'
               _>=o=<_`),
};

// ======================================================================
// Candy's Burgers and Fries
// ======================================================================
SPRITES.cdy = {
  // Candy: a blue-and-white robot cat. Round ears, white whiskers (=), a red bow tie.
  body: art(String.raw`
 .-.       .-.
( . )-----( . )
|  (O)   (O)  |
|=    \w/    =|
 \___________/
   .-'>o<'-.
  / |=====| \
 o  |  :  |  o
    |_____|
    |  |  |
   (__) (__)`),
  scare: art(String.raw`
    .--.                 .--.
   ( () )_______________( () )
   /'--'                 '--'\
  |                           |
  |    .---.         .---.    |
  |   (  O  )       (  O  )   |
  |    '---'    v    '---'    |
==|      .-------------.      |==
==|      |VVVVVVVVVVVVV|      |==
  |      |             |      |
  |      |             |      |
  |      |^^^^^^^^^^^^^|      |
   \     '-------------'     /
    '-.___________________.-'
             __>o<__`),
};

SPRITES.cnd = {
  // Cindy: Candy's sister. A bow on her head, long lashes, a little dress.
  body: art(String.raw`
      >8<
( o )-----( o )
|  \O/   \O/  |
|=    \w/    =|
 \___________/
   .-'-o-'-.
  / /=====\ \
 o /  : :  \ o
  /_________\
     |   |
    (_) (_)`),
  // Standing in a doorway.
  door: art(String.raw`
   >8<
(o)----(o)
| \O/\O/ |
|= \_w_/=|
 \______/
  .-'o'-.
 / /===\ \
o/  :  \o
 /_______\
   |   |
   |   |
  (_) (_)`),
  scare: art(String.raw`
    .--.      >=8=<      .--.
   ( () )_______________( () )
   /'--'                 '--'\
  |    \ | /         \ | /    |
  |    .---.         .---.    |
  |   (  O  )       (  O  )   |
  |    '---'    v    '---'    |
==|  *   .-------------.   *  |==
==|      |VVVVVVVVVVVVV|      |==
  |      |             |      |
  |      |             |      |
  |      |^^^^^^^^^^^^^|      |
   \     '-------------'     /
    '-.___________________.-'
             .--o--.`),
};

SPRITES.blk = {
  // Blank: an unfinished white cat. No colors, no mouth, no details: just two eye holes and a lot of
  // plain, flat surface (the game scribbles over it by code).
  body: art(String.raw`
   /\       /\
  /  \_____/  \
 |             |
 |  (O)   (O)  |
 |             |
  \           /
   '-._____.-'
   .-'     '-.
  / |       | \
 |  |       |  |
    |__| |__|`),
  // Standing perfectly still on a camera.
  cam: art(String.raw`
  /\     /\
 /  \___/  \
|           |
|  (O) (O)  |
|           |
 \         /
  '-.___.-'
  .-'   '-.
 / |     | \
|  |     |  |
   |_| |_|`),
  // Its "mouth" is just a hole nobody finished.
  scare: art(String.raw`
     /\                       /\
    /  \                     /  \
   /    \___________________/    \
  |                               |
  |                               |
  |     .-----.       .-----.     |
  |    (   O   )     (   O   )    |
  |     '-----'       '-----'     |
  |                               |
  |                               |
  |         .-----------.         |
  |        (             )        |
  |         '-----------'         |
   \                             /
    '-.______________________.-'`),
};

SPRITES.rat = {
  // The Rat: a big grey rat on its hind legs. Round ears, beady eyes close together, sharp teeth,
  // and a long tail (~) curling out behind.
  body: art(String.raw`
 .--.     .--.
( .. )---( .. )
 '--/ O O \--'
    |  v  |
  =--\VVV/--=
      \^/
    .-'-'-.
   /|     |\
  w |  #  | w
    |_____|\
   (__) (__)'---~~`),
  // Scurrying along on all fours (seen from the side, head on the right).
  cam: art(String.raw`
           ()
  .-------'  O\_
~~(          ,_>
  '-._____.-'VV
    /_/   /_/`),
  scare: art(String.raw`
  .----.                  .----.
 /      \                /      \
|   ..   |              |   ..   |
 \      /.--------------.\      /
  '----'/                \'----'
       /                  \
      |    .--.    .--.    |
      |    (O )    ( O)    |
      |    '--'    '--'    |
      |        _..._       |
  ====|        ( v )       |====
       \   .-'VVVVVV'-.   /
        \  |V        V|  /
         \ |^        ^| /
          '. \^^^^^^/ .'
             '------'`),
};

SPRITES.chs = {
  // Chester: a brown chimp with big ears, a wide muzzle, and a banjo (a gold drum and a grey neck).
  body: art(String.raw`
     .-----.
  .-/       \-.
 ( |  O   O  | )
  '|  .---.  |'
   | ( VVV ) |
    \ '^^^' /
   .-'-----'-.
  / | .---. | \
 o  |( (#) )=====#
    |_'---'_|
    (__) (__)`),
  // On the cameras, strumming away.
  cam: art(String.raw`
   .-----.
 .-/     \-.
( | O   O | )
 '| .---. |'
  |( VVV )|
   \'^^^'/
  .-'---'-.
 / |.---.|\
o  |(-#-)===#
   |'---'|
   (_) (_)`),
  // Standing in a doorway, banjo first.
  door: art(String.raw`
  .----.
 /      \
(| O  O |)
 |.----.|
 |(VVVV)|
  \^^^^/
 .-'--'-.
/ .---. \
o|(-#-)==#
 |'---'|
 |  |  |
 |__|__|
(__) (__)`),
  scare: art(String.raw`
          .-----------.
       .-'             '-.
      /                   \
 .--.|    ._____._____.    |.--.
( () |     (O)     (O)     | () )
 '--'|     .---------.     |'--'
     |    /   o   o   \    |
     |   | .---------. |   |
     |   | |VVVVVVVVV| |   |
     |   | |         | |   |
     |   | |         | |   |
     |   | |^^^^^^^^^| |   |
      \   \'---------'/   /
       '-. '---------' .-'
          '-----------'`),
};

SPRITES.pen = {
  // The Penguin: small, round, a white belly, a red bow tie and an orange beak.
  body: art(String.raw`
    .---.
   / O O \
   |  v  |
  /|.>o<.|\
 / /     \ \
 \_|     |_/
   |     |
   '-----'
   _/   \_`),
  // Sitting on the corner of your desk, watching.
  office: art(String.raw`
 .-.
(O>O)
/(_)\ `),
  scare: art(String.raw`
           .-----------.
        .-'             '-.
      .'                   '.
     /                       \
     |    .---.     .---.    |
     |   (  O  )   (  O  )   |
     |    '---'     '---'    |
     |      .---------.      |
     |     /VVVVVVVVVVV\     |
     |    <             >    |
     |     \^^^^^^^^^^^/     |
      \     '---------'     /
       '.                 .'
     .-'  '-._________.-'  '-.
    /    (      >o<      )    \ `),
};

// ======================================================================
// The Mega Pizzaplex
// ======================================================================
SPRITES.gfd = {
  // Glamrock Freddy: a rock-star bear. Twinkling star eyes (<O>), lightning bolts (Z) on his
  // shoulders and boots, a star on his chest, and a microphone (Q) in his hand.
  body: art(String.raw`
   n.-------.n
   / <O> <O> \
   |   (_)   |
    \ '---' /
 _/ZZ '>o<' ZZ\_
 |  |   *   |  |
 Q  |_______|  w
    |   |   |
    |   |   |
   [_Z_] [_Z_]`),
  // Plugged into his charging pod (the box on the right: a battery, a cable ~~~ to his back).
  cam: art(String.raw`
 n.-----.n  .--.
 /<O> <O>\  |++|
 |  (_)  |  |##|
  \'---'/   |##|
_/ZZ>o<ZZ\_ |##|
Q |  *  |~~~|[]|
  |_____|   '--'
  |  |  |
  |  |  |
 [_Z] [Z_]`),
  scare: art(String.raw`
   .--.                     .--.
  ( () )___________________( () )
   '--'/                   \'--'
      /                     \
     |    \ | /     \ | /    |
     |   -- O --   -- O --   |
     |    / | \     / | \    |
     |  *      (___)      *  |
     |   .---------------.   |
     |   |VVVVVVVVVVVVVVV|   |
     |   |               |   |
     |   |               |   |
     |   |^^^^^^^^^^^^^^^|   |
      \  '---------------'  /
       '-._______________.-'
 _/ZZZ/     ___>=o=<___     \ZZZ\_`),
};

SPRITES.mty = {
  // Monty: a glam-rock gator. A spiky mohawk, shades ([O]: the O is the glint on the lens), a huge
  // toothy grin and a spiked collar (<><>).
  body: art(String.raw`
     /\/\/\
   .-''''''-.
  /[O]=--=[O]\
 |     ..     |
 |.----------.|
 ||VVVVVVVVVV||
 |'^^^^^^^^^^'|
  \_<><><><>_/
  /|  [##]  |\
 m |________| m
   [__]  [__]`),
  // His face squashed against the little office window: shades and teeth.
  window: art(String.raw`
[O]=[O]
\VVVVVV/`),
  scare: art(String.raw`
            /\/\/\/\/\
         .-''''''''''''-.
      ./                  \.
     /  .------.  .------.  \
    |   [  O   ]==[   O  ]   |
    |   '------'  '------'   |
    |        ()    ()        |
    | .--------------------. |
    | |VVVVVVVVVVVVVVVVVVVV| |
    | |                    | |
    | |                    | |
    | |^^^^^^^^^^^^^^^^^^^^| |
     \'--------------------'/
      '-.<><><><><><><><>.-'`),
};

SPRITES.gch = {
  // Glamrock Chica: a glam chicken. A star on her crest, big lashes, a starry collar, chunky leg
  // warmers ({#}), and a slice of pizza (the pepperoni are the :).
  body: art(String.raw`
     \ * /
   .-------.
  / \O/ \O/ \
 |    /v\    |
 |    \^/    |
  \_.-----._/
  _/{*****}\_ /\
 w  |     | o/::\
    |_____|  '--'
    {#} {#}
   _{#} {#}_`),
  // On the cameras, holding the slice in front of her like a prize.
  cam: art(String.raw`
    \ * /
  .-------.
 / \O/ \O/ \
|    /v\    |
|    \^/    |
 \_.-----._/
  /{*****}\
 w |/:::\| w
   |'---'|
   {#} {#}
   {#} {#}`),
  scare: art(String.raw`
              \  *  /
           .-----------.
       .--'             '--.
      /   \|/        \|/    \
     |    (O)        (O)    |
     |  *                 *  |
     |       .-------.       |
     |      /VVVVVVVVV\      |
     |     |           |     |
     |     |           |     |
     |      \^^^^^^^^^/      |
      \      '-------'      /
       '-.________________.-'
     .-----------------------.
     |*     P A R T Y !     *|
     |_______________________|`),
};

SPRITES.rxy = {
  // Roxanne Wolf: a glam wolf. Pointed ears, a swoosh of white hair (~) over one eye's side, a
  // collar, and a red guitar with a grey neck.
  body: art(String.raw`
  /\      /\
 /  \~~~~/  \
|~~~~~~~    |
|  O     O  |
 \  .---.  /
  \ |VVV| /
   '\^^^/'
  _/'-=-'\_
 w |[###]|=====<
   |_____|
   /_/ \_\ `),
  cam: art(String.raw`
  /\     /\
 /  \~~~/  \
|~~~~~~    |
|  O    O  |
 \ .----. /
  \|VVVV|/
   \^^^^/
  _/'--'\_
 w|[###]|===<
  |_____|
  /_/ \_\ `),
  scare: art(String.raw`
     /\                    /\
    /  \                  /  \
   /    \________________/    \
   |  ~~~~~~~~~~~~~~~~        |
   | ~~~~~~~~~~~~~~~~~~       |
   |   (  O  )      (  O  )   |
   |    '---'        '---'    |
   |           (__)           |
   |       .----------.       |
   |      |VVVVVVVVVVVV|      |
   |      |            |      |
   |      |^^^^^^^^^^^^|      |
    \      '-.______.-'      /
     '-.__________________.-'`),
};

SPRITES.snm = {
  // Sun / Moon, the daycare attendant: one robot, two moods. The body is Sun: a smiling face inside a
  // ring of rays, a ruffled collar, a striped suit.
  body: art(String.raw`
    \   |   /
  \   .---.   /
    .'     '.
 --|  O   O  |--
    '. \_/ .'
  /   '---'   \
     <=====>
    / |:::| \
   o  |:::|  o
      |___|
      /   \ `),
  // Moon creeping down a hall: a floppy night cap with a pom-pom (@), a crescent of shadow ()) across
  // one side of the face, and red eyes. Far away...
  far: art(String.raw`
 .--.@
( O O)
 '---'`),
  // ...halfway...
  mid: art(String.raw`
  .---.
 .' * '.(@)
|~~~~~~~~|
| ) O  O |
| ) VVVV |
 \ )^^^^/
  '-----'`),
  // ...and right outside.
  near: art(String.raw`
    .-----.(@)
  .'  *  * '.
 /  *     *   \
|~~~~~~~~~~~~~|
| )  .-.  .-. |
| )  (O)  (O) |
|  ) '-'  '-' |
|  ) .------. |
|  ) |VVVVVV| |
 \ ) |^^^^^^|/
  '-.______.-'`),
  // The jumpscare is Moon: lights out, nap time.
  scare: art(String.raw`
             .--------.
          .-'  *    *  '-.
        .'   *      *     '.
       |~~~~~~~~~~~~~~~~~~~~|'--.(@)
      /  )                   \
     |    )    .---.   .---.  |
     |    )    ( O )   ( O )  |
     |     )   '---'   '---'  |
     |     )   .-----------.  |
     |     )   |VVVVVVVVVVV|  |
     |     )   |           |  |
     |    )    |^^^^^^^^^^^|  |
      \   )    '-----------' /
       '-.)________________.-'`),
};

SPRITES.sec = {
  // Security breach: a security robot that got "breached". A flashlight for a head-lamp, a gold
  // badge, a SECURITY sash with a glitch (#) in it, and sparks (~z) where something's come loose.
  body: art(String.raw`
      _____
   .-[=====]-.
  |  O  .  O  |
  |  .-===-.  |
   \_________/
    _|_|=|_|_
  /|  [*]    |\
 / | SECUR#TY| \
o  |_________| ~z
    | |   | |
   [__]   [__]`),
  // The flashlight in your eyes, then the face.
  scare: art(String.raw`
            \  \  |  /  /
             .=========.
            [###########]
    .-------[===========]-------.
    |                           |
    |   .-----.       .-----.   |
    |   |  O  |   %   |  O  |   |
    |   '-----'       '-----'   |
    |       .-----------.       |
    |      /=============\      |
    |     |               |     |
    |     |               |  ~z |
    |      \=============/      |
    |  %    '-----------'       |
    '---------------------------'
        [*]   BREACHED!`),
};

// ---------- the accent colors ----------
// Like art-salvage.js's accent block: the { } keeps the short name S inside it, so it can't clash with
// names in the other scripts. region(drawing, firstRow, lastRow, color, firstCol, lastCol) counts from
// 0 and includes the spaces at the start of a line. A later call paints over an earlier one.
// Each character's main color is its own CSS color (set elsewhere), so these are only the details.
{
const S = SPRITES;
// Foxy (the band's): black eyepatch, yellow eye, white teeth, grey hook, like his other drawings.
tint(tint(tint(tint(S.fox.door, '#', 'x'), 'O', 'y'), 'V^', 'w'), 'J', 'G');

// Springtrap: yellow eyes, red torn spots and wires, white teeth, grey metal skeleton.
tint(tint(tint(S.spr.body, 'O', 'y'), '%', 'r'), '~', 'r'); region(S.spr.body, 5, 6, 'w', 3, 7);
region(S.spr.body, 7, 8, 'G', 4, 7); region(S.spr.body, 10, 10, 'G', 2, 4);
tint(tint(S.spr.cam, 'O', 'y'), '%', 'r'); region(S.spr.cam, 6, 7, 'w', 2, 5); region(S.spr.cam, 8, 9, 'G', 3, 5);
tint(tint(tint(S.spr.scare, 'O', 'y'), '%', 'r'), '~', 'r'); region(S.spr.scare, 12, 14, 'w', 5, 19); region(S.spr.scare, 16, 16, 'G', 9, 13);
// Shadow Freddy: only white eyes (and white teeth in the jumpscare).
tint(S.sfr.body, 'O', 'w'); tint(S.sfr.office, 'O', 'w');
tint(S.sfr.scare, 'O', 'w'); region(S.sfr.scare, 10, 13, 'w', 8, 19);
// Phantom Chica: white eyes, an orange beak with white teeth, a white bib, black scorch marks.
tint(S.pch.body, 'O', 'w'); region(S.pch.body, 3, 5, 'o', 5, 9); tint(S.pch.body, 'v^', 'w'); region(S.pch.body, 7, 8, 'w', 5, 8); tint(S.pch.body, '%', 'x');
tint(S.pch.office, 'O', 'w'); region(S.pch.office, 3, 4, 'o', 4, 8); tint(S.pch.office, 'v^', 'w'); region(S.pch.office, 7, 8, 'w', 4, 7); tint(S.pch.office, '%', 'x');
tint(S.pch.scare, 'O', 'w'); region(S.pch.scare, 6, 11, 'o', 12, 23); region(S.pch.scare, 7, 10, 'w', 13, 21);
region(S.pch.scare, 13, 15, 'w', 5, 29); tint(S.pch.scare, '%', 'x');
// JJ: violet eyes, pink cheeks, a red and white striped dress, a red balloon on a grey string.
tint(tint(tint(tint(S.jj.body, 'O', 'v'), '*', 'p'), '=', 'r'), ':', 'w');
region(S.jj.body, 0, 2, 'r', 12, 16); region(S.jj.body, 3, 5, 'G', 13, 14);
tint(S.jj.office, 'O', 'v');
tint(tint(tint(S.jj.scare, 'O', 'v'), '*', 'p'), '=', 'r'); region(S.jj.scare, 9, 11, 'w', 13, 21);
// Phantom Foxy: black eyepatch and scorch marks, a pale yellow eye, white teeth, grey hook and smoke.
for (const d of [S.pfx.body, S.pfx.door, S.pfx.scare]) tint(tint(tint(tint(tint(tint(d, '#', 'x'), 'O', 'y'), 'V^', 'w'), 'J', 'G'), '%', 'x'), '~', 'G');
// Nedd Bear: a black hat with a pink band, green eyes, gold buttons, a red bow, pink cheeks.
region(region(S.ned.body, 0, 1, 'x'), 1, 1, 'p', 6, 10); tint(tint(S.ned.body, 'O', 'g'), 'o', 'k'); region(S.ned.body, 5, 5, 'r', 6, 10);
region(S.ned.vent, 0, 0, 'G'); tint(S.ned.vent, 'O', 'g');
region(region(S.ned.scare, 0, 1, 'x'), 1, 1, 'p', 15, 21); tint(tint(S.ned.scare, 'O', 'g'), '*', 'p');
region(S.ned.scare, 10, 12, 'w', 12, 24); region(S.ned.scare, 15, 15, 'r', 16, 20);

// Candy: yellow eyes, white whiskers, mouth and chest, white inner ears, a red bow tie, a pink nose.
tint(tint(S.cdy.body, 'O', 'y'), '=', 'w'); region(S.cdy.body, 3, 3, 'w', 6, 8); region(S.cdy.body, 5, 5, 'r', 6, 8);
region(S.cdy.body, 1, 1, 'w', 1, 3); region(S.cdy.body, 1, 1, 'w', 11, 13);
tint(tint(tint(S.cdy.scare, 'O', 'y'), '=', 'w'), 'v', 'p'); region(S.cdy.scare, 8, 11, 'w', 10, 22); region(S.cdy.scare, 14, 14, 'r');
region(S.cdy.scare, 1, 1, 'w', 5, 6); region(S.cdy.scare, 1, 1, 'w', 26, 27);
// Cindy: a red bow, black lashes, pink eyes, white whiskers and mouth, a white necklace.
region(S.cnd.body, 0, 0, 'r'); region(S.cnd.body, 2, 2, 'x', 3, 11); tint(tint(S.cnd.body, 'O', 'p'), '=', 'w');
region(S.cnd.body, 3, 3, 'w', 6, 8); region(S.cnd.body, 5, 5, 'w', 6, 8);
region(S.cnd.door, 0, 0, 'r'); region(S.cnd.door, 2, 2, 'x', 2, 7); tint(tint(S.cnd.door, 'O', 'p'), '=', 'w'); region(S.cnd.door, 5, 5, 'w', 5, 5);
region(S.cnd.scare, 0, 0, 'r', 14, 18); region(S.cnd.scare, 3, 3, 'x', 7, 25); tint(tint(tint(tint(S.cnd.scare, 'O', 'p'), '=', 'w'), '*', 'r'), 'v', 'r');
region(S.cnd.scare, 8, 11, 'w', 10, 22); region(S.cnd.scare, 1, 1, 'w', 5, 6); region(S.cnd.scare, 1, 1, 'w', 26, 27); region(S.cnd.scare, 14, 14, 'w');
// Blank: black eye holes with white pupils. Nothing else: it's blank!
tint(tint(S.blk.body, '()', 'x'), 'O', 'w'); tint(tint(S.blk.cam, '()', 'x'), 'O', 'w');
region(S.blk.scare, 5, 7, 'x', 7, 29); tint(tint(S.blk.scare, '()', 'x'), 'O', 'w');
// The Rat: red eyes, pink ears, nose and tail, white whiskers and teeth.
tint(tint(tint(tint(S.rat.body, 'O', 'r'), 'v', 'p'), 'V^', 'w'), '=', 'w'); region(S.rat.body, 1, 1, 'p', 2, 3); region(S.rat.body, 1, 1, 'p', 11, 12);
region(S.rat.body, 9, 9, 'p', 11, 11); region(S.rat.body, 10, 10, 'p', 12, 17);
tint(tint(tint(S.rat.cam, 'O', 'r'), 'V', 'w'), '~', 'p'); region(S.rat.cam, 0, 0, 'p');
tint(tint(tint(tint(S.rat.scare, 'O', 'r'), '=', 'w'), 'V^', 'w'), 'v', 'p'); region(S.rat.scare, 2, 2, 'p');
// Chester: yellow eyes, a tan (orange) muzzle with white teeth, a gold banjo with a grey neck.
tint(S.chs.body, 'O', 'y'); region(S.chs.body, 3, 5, 'o', 5, 11); region(S.chs.body, 4, 5, 'w', 7, 9);
region(S.chs.body, 7, 9, 'k', 5, 11); region(S.chs.body, 8, 8, 'G', 12, 17); region(S.chs.body, 2, 2, 'o', 1, 1); region(S.chs.body, 2, 2, 'o', 15, 15);
tint(S.chs.cam, 'O', 'y'); region(S.chs.cam, 3, 5, 'o', 3, 9); region(S.chs.cam, 4, 5, 'w', 5, 7);
region(S.chs.cam, 7, 9, 'k', 4, 8); region(S.chs.cam, 8, 8, 'G', 9, 12);
tint(S.chs.door, 'O', 'y'); region(S.chs.door, 3, 5, 'o', 2, 7); region(S.chs.door, 4, 5, 'w', 3, 6);
region(S.chs.door, 7, 9, 'k', 2, 6); region(S.chs.door, 8, 8, 'G', 7, 9);
tint(S.chs.scare, 'O', 'y'); region(S.chs.scare, 3, 3, 'x', 10, 22); region(S.chs.scare, 5, 13, 'o', 9, 23);
region(S.chs.scare, 8, 11, 'w', 12, 20); tint(S.chs.scare, 'o', 'x'); region(S.chs.scare, 4, 4, 'o', 2, 3); region(S.chs.scare, 4, 4, 'o', 29, 30);
// The Penguin: white eyes and belly, an orange beak and feet, a red bow tie.
tint(tint(S.pen.body, 'O', 'w'), 'v', 'o'); region(S.pen.body, 3, 3, 'r', 5, 7); region(S.pen.body, 4, 4, 'w', 3, 9); region(S.pen.body, 8, 8, 'o');
tint(tint(S.pen.office, 'O', 'w'), '>', 'o'); region(S.pen.office, 2, 2, 'w', 1, 3);
tint(S.pen.scare, 'O', 'w'); region(S.pen.scare, 7, 11, 'o', 10, 24); region(S.pen.scare, 8, 10, 'w', 12, 22);
region(S.pen.scare, 14, 14, 'w', 9, 25); region(S.pen.scare, 14, 14, 'r', 16, 18);

// Glamrock Freddy: yellow star eyes and lightning bolts, a pink bow tie, a yellow chest star, a grey
// microphone; his charging pod is grey with a green charge meter and a yellow spark of a cable.
region(S.gfd.body, 1, 1, 'y', 5, 11); tint(tint(tint(S.gfd.body, 'Z', 'y'), '*', 'y'), 'Q', 'G'); region(S.gfd.body, 4, 4, 'p', 7, 9);
region(S.gfd.cam, 0, 6, 'G', 12, 15); tint(tint(S.gfd.cam, '#', 'g'), '+', 'g'); region(S.gfd.cam, 5, 5, 'g', 13, 14);
region(S.gfd.cam, 1, 1, 'y', 1, 9); tint(tint(tint(tint(S.gfd.cam, 'Z', 'y'), '*', 'y'), 'Q', 'G'), '~', 'y'); region(S.gfd.cam, 4, 4, 'p', 4, 6);
region(S.gfd.scare, 4, 6, 'y', 9, 25); tint(tint(S.gfd.scare, '*', 'y'), 'Z', 'y'); region(S.gfd.scare, 9, 12, 'w', 10, 24); region(S.gfd.scare, 15, 15, 'p', 15, 19);
// Monty: a purple mohawk, black shades with a white glint, white teeth, a grey spiked collar.
region(S.mty.body, 0, 0, 'v'); region(S.mty.body, 2, 2, 'x', 3, 12); tint(S.mty.body, 'O', 'w');
region(S.mty.body, 5, 6, 'w', 3, 12); region(S.mty.body, 7, 7, 'G', 4, 11); region(S.mty.body, 8, 8, 'v', 6, 9);
region(S.mty.window, 0, 0, 'x'); tint(S.mty.window, 'O', 'w'); region(S.mty.window, 1, 1, 'w', 1, 6);
region(S.mty.scare, 0, 0, 'v'); region(S.mty.scare, 3, 5, 'x', 8, 25); tint(S.mty.scare, 'O', 'w');
region(S.mty.scare, 8, 11, 'w', 7, 26); region(S.mty.scare, 13, 13, 'G', 9, 24);
// Glamrock Chica: yellow stars, black lashes, violet eyes, an orange beak, a gold pizza with red
// pepperoni, sky blue leg warmers.
tint(S.gch.body, '*', 'y'); region(S.gch.body, 2, 2, 'x', 4, 10); tint(S.gch.body, 'O', 'v'); region(S.gch.body, 3, 4, 'o', 6, 8);
region(S.gch.body, 6, 8, 'k', 13, 16); tint(S.gch.body, ':', 'r'); region(S.gch.body, 9, 10, 'c', 4, 10);
tint(S.gch.cam, '*', 'y'); region(S.gch.cam, 2, 2, 'x', 3, 9); tint(S.gch.cam, 'O', 'v'); region(S.gch.cam, 3, 4, 'o', 5, 7);
region(S.gch.cam, 7, 8, 'k', 4, 8); tint(S.gch.cam, ':', 'r'); region(S.gch.cam, 9, 10, 'c');
region(S.gch.scare, 0, 0, 'y'); region(S.gch.scare, 3, 3, 'x', 10, 23); tint(S.gch.scare, 'O', 'v');
region(S.gch.scare, 6, 11, 'o', 12, 23); region(S.gch.scare, 7, 10, 'w', 13, 21); region(S.gch.scare, 13, 15, 'w', 5, 29); tint(S.gch.scare, '*', 'y');
// Roxanne Wolf: white hair, green eyes, a black nose, white teeth, a violet collar, a red guitar with
// a grey neck.
tint(tint(S.rxy.body, '~', 'w'), 'O', 'g'); region(S.rxy.body, 4, 4, 'x', 4, 8); region(S.rxy.body, 5, 6, 'w', 5, 7);
region(S.rxy.body, 7, 7, 'v', 4, 8); region(S.rxy.body, 8, 8, 'r', 4, 8); region(S.rxy.body, 8, 8, 'G', 10, 15);
tint(tint(S.rxy.cam, '~', 'w'), 'O', 'g'); region(S.rxy.cam, 5, 6, 'w', 4, 7);
region(S.rxy.cam, 7, 7, 'v', 4, 7); region(S.rxy.cam, 8, 8, 'r', 3, 7); region(S.rxy.cam, 8, 8, 'G', 9, 12);
tint(tint(S.rxy.scare, '~', 'w'), 'O', 'g'); region(S.rxy.scare, 7, 7, 'x', 15, 18); region(S.rxy.scare, 9, 11, 'w', 11, 22);
// Sun: orange rays, blue eyes, a red collar, gold stripes.
region(S.snm.body, 0, 0, 'o'); region(S.snm.body, 1, 1, 'o', 0, 4); region(S.snm.body, 1, 1, 'o', 12, 16);
region(S.snm.body, 3, 3, 'o', 0, 2); region(S.snm.body, 3, 3, 'o', 14, 15); region(S.snm.body, 5, 5, 'o', 0, 4); region(S.snm.body, 5, 5, 'o', 12, 16);
tint(S.snm.body, 'O', 'b'); region(S.snm.body, 6, 6, 'r'); region(S.snm.body, 7, 9, 'k', 7, 9);
// Moon: a blue night cap with a white band, yellow stars and pom-pom, a black crescent of shadow,
// red eyes, white teeth. (The shadow is tinted first, so the pom-pom's ) can be painted yellow after.)
tint(S.snm.far, ')', 'x'); region(S.snm.far, 0, 0, 'b'); tint(tint(S.snm.far, '@', 'y'), 'O', 'r');
tint(S.snm.mid, ')', 'x'); region(S.snm.mid, 0, 1, 'b'); tint(S.snm.mid, '*', 'y'); region(S.snm.mid, 1, 1, 'y', 8, 10);
region(S.snm.mid, 2, 2, 'w'); tint(tint(S.snm.mid, 'O', 'r'), 'V^', 'w');
tint(S.snm.near, ')', 'x'); region(S.snm.near, 0, 2, 'b'); region(S.snm.near, 0, 0, 'y', 11, 13); tint(S.snm.near, '*', 'y');
region(S.snm.near, 3, 3, 'w'); tint(tint(S.snm.near, 'O', 'r'), 'V^', 'w');
tint(S.snm.scare, ')', 'x'); region(S.snm.scare, 0, 3, 'b'); region(S.snm.scare, 3, 3, 'w', 8, 27); tint(S.snm.scare, '*', 'y');
region(S.snm.scare, 3, 3, 'y', 33, 35); tint(S.snm.scare, 'O', 'r'); region(S.snm.scare, 9, 11, 'w', 16, 26);
// Security breach: a yellow flashlight, red eyes, a grey mouth grill, a gold badge, white SECURITY
// letters with a red glitch, sky blue sparks.
region(S.sec.body, 0, 1, 'y', 5, 11); tint(S.sec.body, 'O', 'r'); region(S.sec.body, 3, 3, 'G', 5, 11); region(S.sec.body, 6, 6, 'k', 6, 8);
region(S.sec.body, 7, 7, 'w', 5, 12); tint(tint(S.sec.body, '#', 'r'), '~z', 'c');
region(S.sec.scare, 0, 2, 'y'); region(S.sec.scare, 3, 3, 'G', 12, 24); region(S.sec.scare, 5, 7, 'x', 8, 28); tint(tint(S.sec.scare, 'O', 'r'), '%', 'c');
region(S.sec.scare, 9, 12, 'w', 11, 25); tint(S.sec.scare, '~z', 'c'); region(S.sec.scare, 15, 15, 'k', 8, 10); region(S.sec.scare, 15, 15, 'r', 14, 22);

// In a dark doorway (or office) only the eyes show.
S.fox.door.eyes = { at: findAll(S.fox.door, 'O'), color: 'y' };
S.pfx.door.eyes = { at: findAll(S.pfx.door, 'O'), color: 'y' };
S.cnd.door.eyes = { at: findAll(S.cnd.door, 'O'), color: 'p' };
S.chs.door.eyes = { at: findAll(S.chs.door, 'O'), color: 'y' };
S.sfr.office.eyes = { at: findAll(S.sfr.office, 'O'), color: 'w' };
}

// ======================================================================
// The salvage walk: the three new locations' rooms
// ======================================================================
// Same shape as art-salvage.js's locations (index: place):
//     [0][1][2]
//     [3][4][5]
//        [6]      6 is always the entrance
// WALK_NAMES and WALK_PROPS were made in art-salvage.js, so these only add new keys to them.
WALK_NAMES.frights = ['Security Office', 'Burnt Gallery', 'Vent Maze', 'Parts Room', 'Prize Counter', 'Puppet Display', 'Entrance'];
WALK_NAMES.candys = ['Main Hall', 'Kitchen', 'Party Room', 'Storage', 'Arcade', 'Workshop', 'Entrance'];
WALK_NAMES.plex = ['Atrium', 'Daycare', 'Roxy Raceway', 'Monty Golf', 'Fazer Blast', 'West Arcade', 'Entrance'];

// Fazbear's Frights: a horror attraction built out of burnt, rotten leftovers.
WALK_PROPS.frights = [
  // Security Office: an old monitor, a desk, a fan.
  art(String.raw`
  .------.    ___
  |::::::|   ( X )
  '--..--'    /|
.------------------.
|   [o o]   ===    |
'------------------'`),
  // Burnt Gallery: scorched posters in frames.
  art(String.raw`
.----. .----. .---.
| %% | |(oo)| |%~%|
|%o% | | %% | | % |
'----' '----' '---'
  BURNT  MEMORIES`),
  // Vent Maze: vent openings joined by pipes.
  art(String.raw`
====================
 [====]      [====]
   ||   .--.   ||
   ||==='  '===||
 [====] VENTS [====]`),
  // Parts Room: shelves of spare heads and loose wires.
  art(String.raw`
====================
 (x x) [o_o] (- -)
====================
  ~%~   [==]   %~%
====================`),
  // Prize Counter: dusty prizes nobody will ever win.
  art(String.raw`
 (@) [?] /\ [?] (@)
====================
|   PRIZE COUNTER  |
|    TICKETS: 0    |
'------------------'`),
  // Puppet Display: a puppet's mask in a glass case.
  art(String.raw`
 .----------------.
 |    .----.      |
 |   ( .  . )  ~  |
 |    \_  _/      |
 '----------------'
   DO NOT TOUCH`),
  // Entrance: the way out.
  art(String.raw`
 FAZBEAR'S FRIGHTS
   .--------.
   |  EXIT  |
 .-'--------'-.
 |  |    o |  |
 |__|______|__|`),
];

// Candy's Burgers and Fries: a diner, with burgers on every table.
WALK_PROPS.candys = [
  // Main Hall: two tables, a burger on each.
  art(String.raw`
  .--.        .--.
 (____)      (____)
.------.    .------.
|      |    |      |
'------'    '------'
 ||  ||      ||  ||`),
  // Kitchen: the grill, the fryer, the steam.
  art(String.raw`
  ~  ~  ~     |||
 .--------.  [___]
 |=GRILL==|  FRIES
.------------------.
| (@) (@)   [====] |
'------------------'`),
  // Party Room: a banner, balloons and a cake.
  art(String.raw`
  ~ PARTY  TIME ~
 ()  ()     i i i
  \  /     .-----.
   \/      |~~~~~|
   ||      |_____|`),
  // Storage: stacked boxes.
  art(String.raw`
 [====]
 [====] [====]
 [====] [====] [==]
 '-----------------'`),
  // Arcade: two cabinets and a high score nobody's beaten.
  art(String.raw`
 HI-SCORE: 999999
.-----. .-----.
|[:::]| |[:::]|
|_____| |_____|
| o + | | o + |
'-----' '-----'`),
  // Workshop: a half-built cat head on the workbench.
  art(String.raw`
  .---.      ____
 ( . . )  ~ |TOOL|
  '---'     |====|
====================
 ||              ||
 ||              ||`),
  // Entrance: the way out.
  art(String.raw`
 CANDY'S BURGERS
   .--------.
   |  EXIT  |
 .-'--------'-.
 |  |    o |  |
 |__|______|__|`),
];

// The Mega Pizzaplex: huge, shiny and full of attractions.
WALK_PROPS.plex = [
  // Atrium: a big starry fountain.
  art(String.raw`
      \  *  /
    *  .---.  *
      ( * * )
.-----'-----'-----.
|  ~  ~  ~  ~  ~  |
'-----------------'`),
  // Daycare: a slide and a ball pit.
  art(String.raw`
 .-.         o  o
 | |\      o oo o
 | | \    oo o oo
 | |  \  (o oo o)
 |_|   \_ '-----'
 DAYCARE: BE NICE`),
  // Roxy Raceway: a checkered flag and a go-kart.
  art(String.raw`
 |##  ##  ##|
 |  ##  ##  |
 |##  ##  ##|
 |      __
 |   __/  \__
    (o)----(o)`),
  // Monty Golf: a hole with its flag, and a grinning gator statue.
  art(String.raw`
    |>
    |     .vVVVv.
    |    <  oo   >
  __|__   '^^^^^'
 (_____)  ~~~~~~~
  HOLE 18  PAR 3`),
  // Fazer Blast: laser targets on the wall.
  art(String.raw`
 (@)   (@)   (@)
  |     |     |
====================
  -=>    -=>    -=>
   FAZER  BLAST!`),
  // West Arcade: a claw machine and a cabinet.
  art(String.raw`
.------.  .-----.
| \  / |  |[:::]|
|  \/  |  |_____|
| o@o  |  | o + |
|______|  |     |
'------'  '-----'`),
  // Entrance: the way out.
  art(String.raw`
 * MEGA PIZZAPLEX *
   .--------.
   |  EXIT  |
 .-'--------'-.
 |  |    o |  |
 |__|______|__|`),
];
