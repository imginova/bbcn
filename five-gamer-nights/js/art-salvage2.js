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

   Every character is now drawn to look like the real one from its game
   (the owner asked for them to be "more accurate"): Springtrap's bent ear
   and the holes in his suit, Candy's bow tie, Monty's star sunglasses and
   so on. They're still hand-made ASCII drawings, drawn from memory of what
   the characters look like, not copied from anyone else's ASCII art.
   Where we weren't sure of a fan-game character's exact look (Blank, the
   Rat, Chester, the Penguin, Nedd Bear), the drawing keeps its first idea.
   Full-size characters, not chibi, funny but still a little creepy.

   The usual rules: plain ASCII only, and a drawing can't END with \
   right before the closing backtick (those lines get a space after it).
   ===================================================================== */

// ---------- menu icons ----------
// Tiny 3-line faces, every line exactly 5 characters. Normal strings, so a backslash is typed \\.
Object.assign(ICONS, {
  // Fazbear's Frights
  spr: ['|| _/', '(o%o)', '[WWW]'],      // Springtrap: one ear up, one bent, a rotten hole, a wide metal grin
  sfr: ['n.-.n', '(o o)', '\\vvv/'],     // Shadow Freddy: a dark bear shape with white eyes and teeth
  pch: [' \\|/ ', '(o%o)', '%\\v/%'],    // Phantom Chica: burnt all over, jaw hanging open
  jj: ['@.~.@', '(o o)', '*\\u/*'],      // JJ: purple hair with a curl each side, rosy cheeks, a smile
  pfx: ['/%_/\\', '(# o)', 'J\\vv/'],    // Phantom Foxy: a burnt ear, eyepatch, hook
  ned: ['n[=]n', '(o.-)', ' >x< '],      // Nedd Bear: a little hat, a wink, a bow
  // Candy's Burgers and Fries
  cdy: ['/\\_/\\', '(o.o)', '=>o<='],    // Candy: pointed cat ears, a pink nose, whiskers, a bow tie
  cnd: ['/>8<\\', '(o o)', '=\\w/='],    // Cindy: a bow between her cat ears, whiskers, a cat mouth
  blk: ['/\\_/\\', '(o o)', '(   )'],    // Blank: nothing but eye holes
  rat: ['()_()', '(o o)', '=\\v/='],     // the Rat: round ears, whiskers, one sharp tooth
  chs: ['.---.', '(o o)', '(\\_/)'],     // Chester: a big chimp muzzle and a grin
  pen: [' .-. ', '(o>o)', '/(_)\\'],     // the Penguin: a beak and a white belly
  // the Pizzaplex
  gfd: ['n[=]n', '(o.o)', '*>o<*'],      // Glamrock Freddy: ears and a little top hat, star shoulders, bow tie
  mty: ['/\\/\\/', '*o-o*', 'vVVVv'],    // Monty: a spiky mohawk, star shades, a mouth full of teeth
  gch: [' \\|/ ', '(o>o)', '*>o<*'],     // Glamrock Chica: a feather tuft, a beak, pink cheeks and a bow tie
  rxy: ['/\\~/\\', '{o o}', '{\\v/}'],   // Roxanne Wolf: wolf ears, long white hair down both sides
  snm: ['\\\\^//', '<o o>', '/\\_/\\'],  // Sun: a grinning face in a ring of rays
  sec: ['_[*]_', '|o o|', 'o|#|>'],      // Security: a cap with a badge, a glitched chest, a flashlight
});
// Their accent masks (see "accent colors" in art.js).
Object.assign(ICON_ACCENTS, {
  spr: ['', ' wxw ', ' www '],           // pale white eyes, a dark rotten hole, white teeth
  sfr: ['', ' w w ', ' www '],           // white glowing eyes and teeth
  pch: ['', ' wxw ', 'xooox'],           // white eyes, a scorch mark, an orange beak, burnt black cheeks
  jj: ['', ' b b ', 'p r p'],            // blue eyes, pink cheeks, a red smile
  pfx: [' x   ', ' x w ', 'G ww '],       // a burnt ear, black eyepatch, pale eye, grey hook, white teeth
  ned: [' xxx ', ' g   ', ' rrr '],      // black hat, green eye, red bow
  cdy: ['', ' ypy ', 'wrrrw'],           // yellow eyes, a pink nose, white whiskers, a red bow tie
  cnd: [' rrr ', ' p p ', 'w w w'],      // red bow, pink eyes, white whiskers
  blk: ['', 'xw wx', ''],                // black eye holes with white pupils
  rat: ['pp pp', ' r r ', 'w w w'],      // pink ears, red eyes, white whiskers and tooth
  chs: ['', ' y y ', ' www '],           // yellow eyes, white grin
  pen: ['', ' wow ', ' www '],           // white eyes, orange beak, white belly
  gfd: [' xcx ', ' b b ', 'ypppy'],      // black hat with a sky blue band, blue eyes, yellow stars, pink bow tie
  mty: ['vvvvv', 'pwpwp', 'wwwww'],      // purple mohawk, pink star shades with a white glint, white teeth
  gch: [' www ', ' vov ', 'ppppp'],      // white tuft, violet eyes, orange beak, pink cheeks and bow tie
  rxy: ['  w  ', 'wy yw', 'w x w'],      // white hair, yellow eyes, a black nose
  snm: ['ooooo', 'ob bo', 'orrro'],      // orange rays, blue eyes, a red grin
  sec: ['bbkbb', ' r r ', '  r y'],      // blue cap, gold badge, red eyes, a red glitch, a yellow flashlight
});

// The band's Foxy (art.js) rushing into the left doorway, drawn like the real Foxy: tall pointy
// ears, an eyepatch over his right eye ([##]), a long snout with the jaw dropped open and full of
// teeth, a torn chest (%) with the metal showing, the hook (J), ragged brown shorts ([====]) and
// bare metal legs (I) where the suit has fallen off.
SPRITES.fox.door = art(String.raw`
 /\    /\
/ |\__/| \
|[##] (O)|
| ._\/_. |
 \|VVVV|/
  |    |
  |^^^^|
 .'%--%'.
J/|% .. |\
  |____| \
  [=/\=]
   I  I
  _I  I_`);

// ======================================================================
// Fazbear's Frights: The Horror Attraction
// ======================================================================
SPRITES.spr = {
  // Springtrap, like the real one: a rotten green-yellow rabbit suit. One ear stands up, the other is
  // bent and snapped over (/_/), holes everywhere (%), pale pinpoint eyes, a wide grin of metal teeth
  // (W) with the dead man's own teeth (m) behind them, and wires (~) hanging out of a big hole in his
  // chest where you can see what's inside ((##)).
  body: art(String.raw`
  .-.    __
  | |   /_/
  |%|  //
 _| |_//__
/  O  %  O\
| .-'v'-. |
| |WWWWW| |
 \'mmmmm'/
 .'%(##)~'.
/ |~(##)% |\
  |_|  |_| `),
  // Standing on the cameras, arms hanging, very still.
  cam: art(String.raw`
 .-.   __
 | |  /_/
 |%| //
.| |//_.
/ O % O \
|.-'v'-.|
||WWWWW||
 \mmmmm/
.'%(#)~'.
/|~(##)%|\
 |_|  |_|`),
  // That grin, much too close. The snapped ear flops over the top, wires hang off his chin.
  scare: art(String.raw`
      .--.          ____
      |  |         /___/
      |%%|        //
      |  |       //
   ___|  |______//___
  /  %               \
 |                %   |
 |   .---.    .---.   |
 |  (  O  )  (  O  )  |
 |   '---' vv '---'   |
 | %~%             %  |
 |  .---------------. |
 |  |WWWWWWWWWWWWWWW| |
 |  |   mmmmmmmmm   | |
 |  |MMMMMMMMMMMMMMM| |
  \ '---------------' /
   '-.~_%(###)_%_~.-' `),
};

SPRITES.sfr = {
  // Shadow Freddy, like the real one: a dark purple Freddy slumped against the wall like an empty
  // suit, head tipped over to one side, legs sticking out in front. His body is a bear-shaped patch of
  // dark (~ are the smoky wisps: dots read as static); only his white eyes and his white teeth (vvvv) really show.
  body: art(String.raw`
    .-------.n
  n/ O    O  \
  |   (__)    |
   \ \vvvv/  /
    '-.__.-'
 .--'~~~~~~'--.
/ ~~~~~~~~~~~ \
| ~~~~~~~~~~~ |
 \_~~~~~~~~~~_/
 (___)    (___)`),
  // Slumped in your office, right where you'd never put a bear.
  office: art(String.raw`
  .------.n
n/ O   O  \
|  (__)    |
 \ \vvv/  /
  '-.__.-'
.-'~~~~~~'-.
/ ~~~~~~~~ \
| ~~~~~~~~ |
(__)    (__)`),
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
  // Phantom Chica, like the real one: the old Chica, burnt (% are scorch marks), with tiny white
  // pinpoint eyes, her lower beak hanging down off its hinge (the teeth drop below her face) and her
  // LET'S EAT bib still hopeful.
  body: art(String.raw`
     \|/
  .-------.
 / O  %  O \
|  .-----.  |
|% |vvvvv| %|
 \_\     /_/
    \^^^/
 .-'-----'-.
/%|LET'S EAT|\
 |_%______%_|
   |_|  |_|`),
  // Standing in your office. Was she always there?
  office: art(String.raw`
    \|/
 .-------.
/ O  %  O \
| .-----. |
|%|vvvvv|%|
 \_\   /_/
    \^/
.-'-----'-.
/|LET'S EAT|\
 |_%____%_|`),
  scare: art(String.raw`
              \  |  /
           .-----------.
       .--'             '--.
      /                     \
     |    (O)        (O)    |
     | %%                    |
     |       .-------.    %  |
     |      /VVVVVVVVV\      |
      \  % |           |    /
       '-._|           |__.-'
           |           |
            \^^^^^^^^^/
             '-------'
     .-----------------------.
     |%    LET'S EAT!!!     %|
     |_______________________|`),
};

SPRITES.jj = {
  // JJ, like the real one: Balloon Boy's little sister. A big round head with purple hair (~) and a
  // curl (@) on each side, big blue eyes, rosy cheeks (*), a little smile, a striped shirt and a red
  // balloon on a string.
  body: art(String.raw`
 .-~~~~~-.   .-.
@/ ~~~~~ \@ (   )
 | O   O |  '-'
 | * u * |    |
  \_____/     |
 .-'=:='-.   /
/ |:=:=:| \_/
w |=:=:=|
  |:=:=:|
  /_____\
   (_) (_)`),
  // Hiding under your desk: only the top of her purple hair and her eyes peek out.
  office: art(String.raw`
@.~~~~~~.@
 |O    O| `),
  scare: art(String.raw`
  .-.                         .-.
 ( @ )  .~~~~~~~~~~~~~~~~~.  ( @ )
  '-' .-'~~~~~~~~~~~~~~~~~'-. '-'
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
  // Phantom Foxy, like the real one: Foxy burnt to a crisp (% are scorch marks and holes). One ear
  // burnt half away, the eyepatch ([##]), one glowing eye, his long jaw dropped open with teeth
  // missing, the hook (J), his torn brown shorts ([==]) and bare metal legs (I).
  body: art(String.raw`
   /\      /%
  / |\____/% \
 | [##]   (O) |
 |  %   \__   |
 |  .--------.
  \ |VV V VVV>
   \|^ ^^^ ^/
  .-'---%----'-.
 J  |  %   %  | \
    [==%=/\===]
     I       I`),
  // Rushing into a doorway, mid-run.
  door: art(String.raw`
 /\    /%
/ |\__/% \
|[##] (O)|
| %_\/_. |
 \|V V%|/
  |    |
  |^ ^^|
 .'%--%'.
J/|%  % |\
  |_%__| \
  [=%/\]
   I  I
  _I  I_`),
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
  // Nedd Bear: a scruffy brown bear with a little hat (pink band) and a bow, a pale snout with a
  // stitched smile, and a pale tummy patch.
  body: art(String.raw`
      _____
    _|_____|_
  n(  O   O  )n
   ( .-(_)-. )
   ( '\_v_/' )
    '.>-o-<.'
   _/(.---.)\_
  (_ ( ::: ) _)
     ('---')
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
  // Candy, like the real one: a blue robot cat. Pointed cat ears, a white muzzle with a pink nose and
  // white whiskers (=), a red bow tie (>o<) and a white tummy patch.
  body: art(String.raw`
  /\       /\
 /  \_____/  \
|   (O) (O)   |
|=  .-'v'-.  =|
 \  '-\w/-'  /
  '-._____.-'
   .-'>o<'-.
  / |.---.| \
 o  |(   )|  o
    |'---'|
   (__) (__)`),
  scare: art(String.raw`
    /\                     /\
   /  \___________________/  \
  /                           \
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
  // Cindy, like the real one: Candy's pink sister. Pointed cat ears with a red bow (>8<) between them,
  // long lashes (\O/), the same white muzzle and whiskers, and a little dress.
  body: art(String.raw`
  /\  >8<  /\
 /  \_____/  \
|  \O/   \O/  |
|=  .-'v'-.  =|
 \  '-\w/-'  /
  '-._____.-'
   .-'-o-'-.
  / /=====\ \
 o /  : :  \ o
  /_________\
    (_) (_)`),
  // Standing in a doorway.
  door: art(String.raw`
 /\_>8<_/\
|        |
|\O/  \O/|
|= .v. =|
 \ \w/ /
  '---'
 .-'o'-.
/ /===\ \
o/ : : \o
 /_____\
  |   |
 (_) (_)`),
  scare: art(String.raw`
    /\        >=8=<        /\
   /  \___________________/  \
  /                           \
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
  // Glamrock Freddy, like the real one: a rock-star bear with a little black top hat ([=]), blue eyes,
  // a pink bow tie (>o<), big shoulder pads covered in stars (*) with a lightning bolt (Z) on each, a
  // lightning bolt on his chest, star-studded boots, and a microphone (Q) in his hand.
  body: art(String.raw`
     _[=]_
   n.-----.n
   / O   O \
   |  (_)  |
   \'-===-'/
 /**Z\ >o< /Z**\
 |  |   Z   |  |
 Q  |_______|  w
    |   |   |
   [*_]   [_*]`),
  // Plugged into his charging pod (the box on the right: a battery, a cable ~~~ to his back).
  cam: art(String.raw`
   _[=]_    .--.
 n.-----.n  |++|
 / O   O \  |##|
 |  (_)  |  |##|
  \'-=-'/   |##|
/*Z\>o</Z*\ |##|
Q |  Z  |~~~|[]|
  |_____|   '--'
  |  |  |
 [*_] [_*]`),
  // The top hat, the eyebrows (___), the bow tie and the starry shoulder pads, much too close.
  scare: art(String.raw`
             .-------.
   .--.      |       |      .--.
  ( () )_____|=======|______( () )
   '--'/                    \'--'
      /                     \
     |     ___       ___     |
     |    ( O )     ( O )    |
     |     '-'       '-'     |
     |  *      (___)      *  |
     |   .---------------.   |
     |   |VVVVVVVVVVVVVVV|   |
     |   |               |   |
     |   |^^^^^^^^^^^^^^^|   |
      \  '---------------'  /
       '-._______________.-'
 _/*Z*/     ___>=o=<___     \*Z*\_`),
};

SPRITES.mty = {
  // Montgomery Gator, like the real one: a green glam-rock gator with a spiky purple mohawk, pink
  // star-shaped sunglasses (*O*: the O is the glint on the lens), a long snout full of teeth, a spiked
  // collar (<><>), a spiked wristband and his bass guitar ((@)===).
  body: art(String.raw`
     /\/\/\
   .-''''''-.
  /*O*=--=*O*\
 |     ..     |
 |.----------.|
 ||VVVVVVVVVV||
 |'^^^^^^^^^^'|
  \_<><><><>_/
 <>|  (@)===|=<
   |________|
   [__]  [__]`),
  // His face squashed against the little office window: star shades and teeth.
  window: art(String.raw`
*O*=*O*
\VVVVVV/`),
  scare: art(String.raw`
            /\/\/\/\/\
         .-''''''''''''-.
      ./                  \.
     /   \ | /      \ | /   \
    |   -- O --====-- O --   |
    |    / | \      / | \    |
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
  // Glamrock Chica, like the real one: a glam chicken with a white feather tuft on top, big lashes
  // over violet eyes, pink cheeks (*), an orange beak, a pink bow tie (>o<), chunky pink leg warmers
  // ({#}), and a slice of pizza (the pepperoni are the :) because she can never resist food.
  body: art(String.raw`
     \\|//
   .-------.
  / \O/ \O/ \
 | *  /v\  * |
 |    \^/    |
  \_.-----._/
  _/  >o< \_ /\
 w  |     | o/::\
    |_____|  '--'
    {#} {#}
   _{#}_{#}_`),
  // On the cameras, holding the slice in front of her like a prize.
  cam: art(String.raw`
    \\|//
  .-------.
 / \O/ \O/ \
| *  /v\  * |
|    \^/    |
 \_.-----._/
  /  >o<  \
 w |/:::\| w
   |'---'|
   {#} {#}
   {#} {#}`),
  scare: art(String.raw`
              \  |  /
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
            |\       /|
     ~~~~~~~| >=(o)=< |~~~~~~~
            |/       \|`),
};

SPRITES.rxy = {
  // Roxanne Wolf, like the real one: a purple-grey glam wolf with tall pointed ears, long white hair
  // (~) swooshed over one side of her face, yellow eyes, red stripes on her cheeks (=), a black nose, a
  // collar, and her keytar (a keyboard you wear like a guitar: [|||||] keys and a neck ===<).
  body: art(String.raw`
  /\      /\
 /  \~~~~/  \
|~~~~~~~    |
|  O     O  |
 \ = .v. = /
  \ |VVV| /
   '\^^^/'
  _/'-=-'\_
 w=[|||||||]===<
   |_____|
   /_/ \_\ `),
  cam: art(String.raw`
  /\     /\
 /  \~~~/  \
|~~~~~~    |
|  O    O  |
 \ =.v.= /
  \|VVVV|/
   \^^^^/
  _/'--'\_
 w=[|||||]==<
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
   |  ===      (__)      ===  |
   |       .----------.       |
   |      |VVVVVVVVVVVV|      |
   |      |            |      |
   |      |^^^^^^^^^^^^|      |
    \      '-.______.-'      /
     '-.__________________.-'`),
};

SPRITES.snm = {
  // Sun / Moon, the daycare attendant, like the real one: one tall, thin robot, two moods. The body
  // is Sun: a round face with a wide grin, blue eyes and a big ring of pointy orange rays all the way
  // round (the spikes), a red zigzag ruffle at the neck, a long skinny jester suit with a red stripe
  // down the middle, and pom-poms (@) on his wrists and toes. His arms and legs are as thin as sticks.
  body: art(String.raw`
   \  \ | /  /
 -._.'^^^^^'._.-
  -|  O   O  |-
 <  \ \___/ /  >
  -._'-----'_.-
   / /\/\/\/\ \
  @  |\ || /|  @
     | \||/ |
     |__||__|
     /  ||  \
   _@        @_`),
  // Moon creeping down a hall: his long floppy night cap with a pom-pom (@) at the end, stars on the
  // cap, a crescent of shadow ()) down one side of his face (he's the moon, after all), and red eyes.
  // Far away...
  far: art(String.raw`
 .--.@
( O O)
 '---'`),
  // ...halfway...
  mid: art(String.raw`
 .----.
/ * .--'(@)
| ) O  O |
| )  ..  |
| ) VVVV |
 \ )^^^^/
  '-----'`),
  // ...and right outside, the cap flopping over to one side.
  near: art(String.raw`
   .-----.
 .' *  * '-.
/ *   .---'-(@)
| )  .-.  .-. |
| ) ( O )( O )|
|  ) '-'  '-' |
|  )         /
|  ) .------.|
|  ) |VVVVVV||
 \  )|^^^^^^|/
  '-.______.-'`),
  // The jumpscare is Moon: lights out, nap time. The starry cap droops off to the right.
  scare: art(String.raw`
            .---------.
         .-'  *     *  '-.
       .'  *    *        '---.
      |  )           .--------'-.(@)
     /  )                    \
    |   )     .---.   .---.   |
    |    )    ( O )   ( O )   |
    |    )    '---'   '---'   |
    |    )  .-------------.   |
    |    )  |VVVVVVVVVVVVV|   |
    |    )  |             |   |
    |   )   |^^^^^^^^^^^^^|   |
     \  )   '-------------'  /
      '-)__________________.-'`),
};

SPRITES.sec = {
  // Security, like the Pizzaplex's security bots: a skinny staff robot in a blue security cap with a
  // gold badge on the front ([*]), a round head with a mouth grill (===), a thin neck, a uniform with
  // another badge and SECURITY across the chest (with a glitch, #, because this one got "breached"),
  // sparks (~z) where something's come loose, and a big flashlight ([]>) in his hand.
  body: art(String.raw`
     .-[*]-.
  ._|_______|_.
    | O   O |~z
    |  ===  |
     '-----'
   .--'|=|'--.
  /|  [*]    |\
 / |SECUR#TY | \
o  |_________|[]>
   | |     | |
  [__]    [__]`),
  // The flashlight in your eyes, then the face under the security cap.
  scare: art(String.raw`
           \   \  |  /   /
             .=========.
        ____[###########]____
    .--'----[===========]----'--.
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
// Foxy (the band's): black eyepatch and torn spots, yellow eye, white teeth, grey hook and metal legs,
// brown-gold shorts.
tint(tint(tint(tint(tint(S.fox.door, '#%', 'x'), 'O', 'y'), 'V^', 'w'), 'J', 'G'), 'I', 'G'); region(S.fox.door, 10, 10, 'k');

// Springtrap: pale white eyes, dark rotten holes, white teeth (metal and human), grey wires, and the
// red of what's inside showing through the hole in his chest.
for (const d of [S.spr.body, S.spr.cam]) tint(tint(tint(tint(tint(d, 'O', 'w'), '%', 'x'), '~', 'G'), 'Wm', 'w'), '()#', 'r');
tint(tint(tint(tint(S.spr.scare, 'O', 'w'), '%', 'x'), '~', 'G'), 'WmM', 'w'); region(S.spr.scare, 16, 16, 'r', 9, 13);
// Shadow Freddy: only white eyes and white teeth.
tint(tint(S.sfr.body, 'O', 'w'), 'v', 'w'); tint(tint(S.sfr.office, 'O', 'w'), 'v', 'w');
tint(S.sfr.scare, 'O', 'w'); region(S.sfr.scare, 10, 13, 'w', 8, 19);
// Phantom Chica: white eyes, an orange beak hanging open with white teeth, a white bib, black scorch marks.
tint(S.pch.body, 'O', 'w'); region(S.pch.body, 3, 6, 'o', 3, 9); tint(S.pch.body, 'v^', 'w'); region(S.pch.body, 8, 8, 'w', 3, 11); tint(S.pch.body, '%', 'x');
tint(S.pch.office, 'O', 'w'); region(S.pch.office, 3, 6, 'o', 2, 8); tint(S.pch.office, 'v^', 'w'); region(S.pch.office, 8, 8, 'w', 2, 10); tint(S.pch.office, '%', 'x');
tint(S.pch.scare, 'O', 'w'); region(S.pch.scare, 6, 12, 'o', 11, 23); tint(S.pch.scare, 'V^', 'w');
region(S.pch.scare, 13, 15, 'w', 5, 29); tint(S.pch.scare, '%', 'x');
// JJ: purple hair (her own color), blue eyes, pink cheeks and a red smile, a pink and
// white striped shirt, a red balloon on a grey string.
tint(tint(tint(tint(tint(S.jj.body, 'O', 'b'), '*', 'p'), 'u', 'r'), '=', 'p'), ':', 'w');
region(S.jj.body, 0, 2, 'r', 11, 16); region(S.jj.body, 3, 5, 'G', 13, 14);
tint(S.jj.office, 'O', 'b');
tint(tint(tint(S.jj.scare, 'O', 'b'), '*', 'p'), '=', 'p'); region(S.jj.scare, 9, 11, 'w', 13, 21);
// Phantom Foxy: black eyepatch and scorch marks, a pale yellow eye, white teeth, grey hook, smoke and
// metal legs, brown-gold shorts.
for (const d of [S.pfx.body, S.pfx.door, S.pfx.scare]) tint(tint(tint(tint(tint(tint(tint(d, '#', 'x'), 'O', 'y'), 'V^', 'w'), 'J', 'G'), '%', 'x'), '~', 'G'), 'I', 'G');
region(S.pfx.body, 9, 9, 'k'); tint(S.pfx.body, '%', 'x'); region(S.pfx.door, 10, 10, 'k'); tint(S.pfx.door, '%', 'x');
// Nedd Bear: a black hat with a pink band, green eyes, a tan (gold) snout and tummy, a red bow.
region(region(S.ned.body, 0, 1, 'x'), 1, 1, 'p', 6, 10); tint(S.ned.body, 'O', 'g');
region(S.ned.body, 3, 4, 'k', 5, 11); region(S.ned.body, 6, 8, 'k', 6, 10); region(S.ned.body, 5, 5, 'r', 6, 10);
region(S.ned.vent, 0, 0, 'G'); tint(S.ned.vent, 'O', 'g');
region(region(S.ned.scare, 0, 1, 'x'), 1, 1, 'p', 15, 21); tint(tint(S.ned.scare, 'O', 'g'), '*', 'p');
region(S.ned.scare, 10, 12, 'w', 12, 24); region(S.ned.scare, 15, 15, 'r', 16, 20);

// Candy: yellow eyes, a white muzzle with a pink nose, white whiskers, a red bow tie, a white tummy.
region(S.cdy.body, 3, 4, 'w', 4, 10); tint(tint(tint(S.cdy.body, 'O', 'y'), '=', 'w'), 'v', 'p');
region(S.cdy.body, 6, 6, 'r', 6, 8); region(S.cdy.body, 7, 9, 'w', 5, 9);
region(S.cdy.scare, 7, 12, 'w', 9, 23); tint(tint(tint(S.cdy.scare, 'O', 'y'), '=', 'w'), 'v', 'p'); region(S.cdy.scare, 14, 14, 'r');
// Cindy: a red bow, black lashes, pink eyes, a white muzzle with a red nose, white whiskers, a white
// necklace.
region(S.cnd.body, 0, 0, 'r', 5, 9); region(S.cnd.body, 2, 2, 'x', 3, 11); region(S.cnd.body, 3, 4, 'w', 4, 10);
tint(tint(tint(S.cnd.body, 'O', 'p'), '=', 'w'), 'v', 'r'); region(S.cnd.body, 6, 6, 'w', 6, 8);
region(S.cnd.door, 0, 0, 'r', 4, 6); region(S.cnd.door, 2, 2, 'x', 1, 8); region(S.cnd.door, 3, 4, 'w', 3, 5);
tint(tint(tint(S.cnd.door, 'O', 'p'), '=', 'w'), 'v', 'r'); region(S.cnd.door, 6, 6, 'w', 4, 4);
region(S.cnd.scare, 0, 0, 'r', 14, 18); region(S.cnd.scare, 3, 3, 'x', 7, 25); region(S.cnd.scare, 7, 12, 'w', 9, 23);
tint(tint(tint(tint(S.cnd.scare, 'O', 'p'), '=', 'w'), '*', 'r'), 'v', 'r'); region(S.cnd.scare, 14, 14, 'w');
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

// Glamrock Freddy: a black top hat with a sky blue band, blue eyes, black eyebrows, yellow stars, sky
// blue lightning bolts, a pink bow tie, a grey microphone; his charging pod is grey with a green charge
// meter and a yellow spark of a cable.
region(S.gfd.body, 0, 0, 'x'); tint(tint(tint(tint(S.gfd.body, 'O', 'b'), 'Z', 'c'), '*', 'y'), 'Q', 'G'); region(S.gfd.body, 5, 5, 'p', 7, 9);
region(S.gfd.cam, 0, 7, 'G', 12, 15); tint(tint(S.gfd.cam, '#', 'g'), '+', 'g'); region(S.gfd.cam, 6, 6, 'g', 13, 14);
region(S.gfd.cam, 0, 0, 'x', 3, 7); tint(tint(tint(tint(tint(S.gfd.cam, 'O', 'b'), 'Z', 'c'), '*', 'y'), 'Q', 'G'), '~', 'y'); region(S.gfd.cam, 5, 5, 'p', 4, 6);
region(S.gfd.scare, 0, 2, 'x', 13, 21); region(S.gfd.scare, 2, 2, 'c', 14, 20); region(S.gfd.scare, 5, 5, 'x');
tint(tint(tint(S.gfd.scare, 'O', 'b'), '*', 'y'), 'Z', 'c'); region(S.gfd.scare, 10, 12, 'w', 9, 25); region(S.gfd.scare, 15, 15, 'p', 15, 19);
// Monty: a purple mohawk, pink star shades with a white glint, black nostrils, white teeth, a grey spiked
// collar and wristband, a purple bass.
region(S.mty.body, 0, 0, 'v'); region(S.mty.body, 2, 2, 'p', 3, 12); tint(S.mty.body, 'O', 'w'); region(S.mty.body, 3, 3, 'x', 7, 8);
region(S.mty.body, 5, 6, 'w', 3, 12); region(S.mty.body, 7, 7, 'G', 4, 11); region(S.mty.body, 8, 8, 'G', 1, 2); region(S.mty.body, 8, 8, 'v', 6, 14);
region(S.mty.window, 0, 0, 'p'); tint(S.mty.window, 'O', 'w'); region(S.mty.window, 1, 1, 'w', 1, 6);
region(S.mty.scare, 0, 0, 'v'); region(S.mty.scare, 3, 5, 'p', 8, 25); tint(S.mty.scare, 'O', 'w'); region(S.mty.scare, 6, 6, 'x', 13, 20);
region(S.mty.scare, 8, 11, 'w', 7, 26); region(S.mty.scare, 13, 13, 'G', 9, 24);
// Glamrock Chica: a white tuft, black lashes, violet eyes, pink cheeks, an orange beak, a pink bow tie and
// leg warmers, a gold pizza with red pepperoni, a violet choker.
region(S.gch.body, 0, 0, 'w'); region(S.gch.body, 2, 2, 'x', 4, 10); tint(tint(S.gch.body, 'O', 'v'), '*', 'p'); region(S.gch.body, 3, 4, 'o', 6, 8);
region(S.gch.body, 6, 6, 'p', 6, 8); region(S.gch.body, 6, 8, 'k', 13, 16); tint(S.gch.body, ':', 'r'); region(S.gch.body, 9, 10, 'p', 3, 11);
region(S.gch.cam, 0, 0, 'w'); region(S.gch.cam, 2, 2, 'x', 3, 9); tint(tint(S.gch.cam, 'O', 'v'), '*', 'p'); region(S.gch.cam, 3, 4, 'o', 5, 7);
region(S.gch.cam, 6, 6, 'p', 5, 7); region(S.gch.cam, 7, 8, 'k', 4, 8); tint(S.gch.cam, ':', 'r'); region(S.gch.cam, 9, 10, 'p');
region(S.gch.scare, 0, 0, 'w'); region(S.gch.scare, 3, 3, 'x', 10, 23); tint(tint(S.gch.scare, 'O', 'v'), '*', 'p');
region(S.gch.scare, 6, 11, 'o', 12, 23); tint(S.gch.scare, 'V^', 'w'); tint(S.gch.scare, '~', 'v'); region(S.gch.scare, 13, 15, 'p', 12, 22);
// Roxanne Wolf: white hair, yellow eyes, red cheek stripes, a black nose, white teeth, a violet collar,
// a red keytar with white keys and a grey neck.
tint(tint(tint(tint(tint(S.rxy.body, '~', 'w'), 'O', 'y'), '=', 'r'), 'v', 'x'), 'V^', 'w');
region(S.rxy.body, 7, 7, 'v', 4, 8); region(S.rxy.body, 8, 8, 'r', 2, 10); region(S.rxy.body, 8, 8, 'w', 4, 10); region(S.rxy.body, 8, 8, 'G', 11, 15);
tint(tint(tint(tint(tint(S.rxy.cam, '~', 'w'), 'O', 'y'), '=', 'r'), 'v', 'x'), 'V^', 'w');
region(S.rxy.cam, 7, 7, 'v', 4, 7); region(S.rxy.cam, 8, 8, 'r', 2, 9); region(S.rxy.cam, 8, 8, 'w', 4, 8); region(S.rxy.cam, 8, 8, 'G', 10, 12);
tint(tint(tint(S.rxy.scare, '~', 'w'), 'O', 'y'), '=', 'r'); region(S.rxy.scare, 7, 7, 'x', 15, 18); region(S.rxy.scare, 9, 11, 'w', 11, 22);
// Sun: an orange ring of rays (the spikes on top too), blue eyes, a red grin, a red zigzag ruffle,
// a red stripe down his suit and red pom-poms.
region(S.snm.body, 0, 0, 'o'); region(S.snm.body, 1, 1, 'o', 1, 3); region(S.snm.body, 1, 1, 'o', 6, 10); region(S.snm.body, 1, 1, 'o', 13, 15);
region(S.snm.body, 2, 2, 'o', 2, 2); region(S.snm.body, 2, 2, 'o', 14, 14); region(S.snm.body, 3, 3, 'o', 1, 1); region(S.snm.body, 3, 3, 'o', 15, 15);
region(S.snm.body, 4, 4, 'o', 2, 4); region(S.snm.body, 4, 4, 'o', 12, 14); tint(S.snm.body, 'O', 'b'); region(S.snm.body, 3, 3, 'r', 6, 10);
region(S.snm.body, 5, 5, 'r', 5, 12); region(S.snm.body, 6, 9, 'r', 8, 9); tint(S.snm.body, '@', 'r');
// Moon: a blue night cap with yellow stars and a yellow pom-pom, a black crescent of shadow, red eyes,
// white teeth. (The shadow is painted first, so the pom-pom's ) can be painted yellow after. In near and
// scare the shadow is painted by column instead, so the ) of his eye rings stays his own color.)
tint(S.snm.far, ')', 'x'); region(S.snm.far, 0, 0, 'b'); tint(tint(S.snm.far, '@', 'y'), 'O', 'r');
tint(S.snm.mid, ')', 'x'); region(S.snm.mid, 0, 1, 'b'); tint(S.snm.mid, '*', 'y'); region(S.snm.mid, 1, 1, 'y', 8, 10);
tint(tint(S.snm.mid, 'O', 'r'), 'V^', 'w');
region(S.snm.near, 0, 2, 'b'); region(S.snm.near, 2, 2, 'y', 12, 14); tint(S.snm.near, '*', 'y');
region(S.snm.near, 3, 4, 'x', 2, 2); region(S.snm.near, 5, 8, 'x', 3, 3); region(S.snm.near, 9, 9, 'x', 4, 4); tint(tint(S.snm.near, 'O', 'r'), 'V^', 'w');
region(S.snm.scare, 0, 2, 'b'); region(S.snm.scare, 3, 3, 'b', 21, 32); region(S.snm.scare, 3, 3, 'y', 33, 35); tint(S.snm.scare, '*', 'y');
region(S.snm.scare, 3, 12, 'x', 7, 9); region(S.snm.scare, 13, 13, 'x', 8, 8); tint(S.snm.scare, 'O', 'r'); region(S.snm.scare, 9, 11, 'w', 12, 26);
// Security: a blue cap with a gold badge, red eyes, a grey mouth grill, a gold badge on his chest, white
// SECURITY letters with a red glitch, sky blue sparks, a grey flashlight with a yellow lens.
region(S.sec.body, 0, 1, 'b'); region(S.sec.body, 0, 0, 'k', 7, 9); tint(S.sec.body, 'O', 'r'); region(S.sec.body, 3, 3, 'G', 5, 11);
region(S.sec.body, 6, 6, 'k', 6, 8); region(S.sec.body, 7, 7, 'w', 4, 11); tint(tint(S.sec.body, '#', 'r'), '~z', 'c');
region(S.sec.body, 8, 8, 'G', 14, 15); region(S.sec.body, 8, 8, 'y', 16, 16);
region(S.sec.scare, 0, 1, 'y'); region(S.sec.scare, 2, 2, 'b'); region(S.sec.scare, 2, 2, 'y', 12, 24); region(S.sec.scare, 3, 3, 'b'); region(S.sec.scare, 3, 3, 'G', 12, 24); region(S.sec.scare, 5, 7, 'x', 8, 28); tint(tint(S.sec.scare, 'O', 'r'), '%', 'c');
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
