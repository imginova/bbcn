/* =====================================================================
   chars-fnaf2.js: the characters from Five Nights at Freddy's 2:
   Toy Freddy, Toy Bonnie, Toy Chica, Mangle, BB, JJ, the Puppet,
   Withered Bonnie, Shadow Freddy and Shadow Bonnie.

   Each one is a defChar({...}) (see the top of game.js for what every
   part means): its looks, its rules, and how it's drawn.

   Five of them crawl: Toy Bonnie, Toy Chica, BB and JJ through the LEFT
   ducts (the audio lure and the heater work on them), and Mangle through
   the RIGHT vent (the vent door and the controlled shock). They move
   with crawl() from game.js; the helpers just below handle the end of
   the ducts.
   ===================================================================== */

// ---------- duct crawlers: shared by Toy Bonnie, Toy Chica, BB and JJ ----------
// Their face, peeking out of the duct opening in the office (DUCT_SPOT, "[###]") once they reach the end.
// A Mimic copy shows the Mimic's face there instead.
function ductFace(me, g, face) {
  if (isEnd('duct', me.room)) write(g, DUCT_SPOT[0], DUCT_SPOT[1] + 1, me.mimic ? 'o_O' : face, charCls(me));
}
// The Stats rows every duct crawler shares (for the info box's Stats view): how it moves and what the
// lure and the heater do to it. `c` is its defChar.
const ductStats = (c, lv) => [
  ['Moves through the ducts', `a ${pct(lv / 20)} chance every ${secs(c.every)}`],
  c.lure < 0 ? ['Audio lure pushes it away', `${pct(-c.lure)} of the time`] : ['Audio lure fools it', c.lure >= 1 ? 'always' : `${pct(c.lure)} of the time`],
  ...(c.lure > 0 ? [['A lure in its own room holds it', `${pct(c.lure * LURE_HOLD)} of its moves`]] : []),
  ['Heater pushes it back', c.heat ? 'yes' : 'no'],
];
// Toy Bonnie and Toy Chica: they climb in a moment after reaching the end.
const toyStats = (c, lv) => [...ductStats(c, lv), ['Climbs in after reaching the end', secs(ductWindow(lv))]];
// BB and JJ: they wait at the end for the mask.
const babyStats = (c, lv) => [...ductStats(c, lv), ['Time to put the mask on', secs(reactWindow(lv))]];
// Toy Bonnie and Toy Chica: crawl, and climb in at the end (ductEnd in game.js: the heater can still
// push them back out in time). Being pushed back out of the end counts as the end of one attack, so a
// Mimic copy leaves then (there's no coin for it: the ducts have no door to bang on).
function toyDuct(me, dt) {
  crawl(me, dt);
  if (isEnd('duct', me.room)) me.atEnd = true;
  else if (me.atEnd) { me.atEnd = false; endCycle(me); }
  ductEnd(me, dt);
}
// BB and JJ don't climb in. At the end of the ducts they make a sound and wait: put the mask on before
// reactWindow runs out and they crawl back to the start (a coin). Too slow and they jumpscare you (no
// death) and `breakIt` happens: BB takes the flashlight, JJ the doors. `cue` plays their sound.
const BABY_BREAK = 15;   // seconds the flashlight (BB) or the doors (JJ) stay broken
function babyDuct(me, dt, cue, breakIt) {
  crawl(me, dt);
  if (!isEnd('duct', me.room)) { me.cued = false; return; }
  if (!me.cued) { me.cued = true; me.endT = 0; cue(me); }   // just got here (the lure or a move)
  if (G.mask) {
    // Fooled by the mask: back to the start of the ducts.
    sfx.tone(300, 0.4, { type: 'triangle', vol: 0.12, slide: -150, pan: -0.6 });
    crawlBack(me);
    me.cued = false;
    fended(me);
    return;
  }
  me.endT += dt;   // timing YOU, so plain dt
  if (me.endT <= reactWindow(me.lv)) return;
  miniScare(me);
  breakIt();
  crawlBack(me);
  me.cued = false;
  endCycle(me);
}

// ---------- Toy Freddy ----------
// Every so often he walks into the office and asks for 5 Fazcoins "for gaming". Pay him with the button
// before tfrWindow runs out, or he gets you. (His SP version comes every in-game hour instead, and each
// visit costs 5 coins more than the last.)
const tfrWait = lv => [byLevel(lv, 70, 35), byLevel(lv, 100, 55)];   // seconds between visits
const tfrWindow = lv => byLevel(lv, 25, 15);                          // seconds to pay him
const TFR_COST = 5;
// SP: the first hourly visit costs TFR_SP_START, and each one after costs TFR_SP_RISE more: 3, 4, 5, 6, 7.
// (It was 5, 10, 15, 20, 25 at first, then 5 to 9, until the bot tests showed Pay Up still couldn't be
// afforded: 2026-12-22.) His normal visits still cost TFR_COST.
const TFR_SP_START = 3;
const TFR_SP_RISE = 1;
const tfrSpCost = visit => TFR_SP_START + (visit - 1) * TFR_SP_RISE;
const TFR_ASKS = [
  'Hey, buddy! Got 5 Fazcoins? It\'s for gaming!',
  'I\'m 5 coins short of a new game. Help a bear out?',
  'Quick, 5 Fazcoins! My match starts any second!',
  'Spare some coins for gaming? Just 5. Pretty please?',
];
const TFR_SPOT = [1, 11];   // where he leans over the desk (he's exactly as wide as the monitor)
defChar({
  id: 'tfr', name: 'Toy Freddy', game: 'FNAF 2', color: '#b8723c',
  icon: [' [_] ', '(o^o)', '@>=<@'], iconAccent: [' xxx', ' b b', 'rxxxr'],
  where: 'In your office',
  desc: 'Now and then he walks into your office and asks for 5 Fazcoins "for gaming". Press "Give 5 coins" before his time runs out (it works with the monitor up too), so keep some coins saved. Without them, he gets you.',
  sp: 'He comes every in-game hour, and each visit costs 1 coin more than the last (3, 4, 5, 6, 7).',
  noCoins: true,   // paying him isn't fending him off, so no Fazcoin back
  line: 'No coins, no game. And now it\'s game over for you.',
  stats: lv => [
    ['Visits', `${secsRange(tfrWait(lv))} apart`],
    ['Asks for', `${TFR_COST} Fazcoins`],
    ['Time to pay him', secs(tfrWindow(lv))],
    ['SP: price each hour', `${tfrSpCost(1)} to ${tfrSpCost(NIGHT_HOURS - 1)} Fazcoins`],
  ],
  art: {
    office: accent(art(String.raw`
      ___
    _|___|_
(@)         (@)
/   o     o   \
|  @   ^   @  |
|    .___.    |
\    \___/    /
 \___________/
/_____>=<_____\ `), String.raw`
      xxx
    xxxxxxx

    b     b
   r       r



      xxx`),
  },
  scare: accent(art(String.raw`
          _______
         |       |
       __|_______|__
   .-.               .-.
  ( @ )   _______   ( @ )
   '-'   /       \   '-'
        | (O) (O) |
        | @  ^  @ |
        |  .___.  |
        |  |___|  |
         \_______/
           >===<`), String.raw`
          xxxxxxx
         xxxxxxxxx
       xxxxxxxxxxxxx



           b   b
          r     r



           xxxxx`),
  init(me) {
    me.state = 'wait';     // 'wait' or 'ask'
    me.t = waitFor(me, ...tfrWait(me.lv));
    me.cost = TFR_COST;
    me.visits = 0;         // SP: how many times he's come
    me.hourSeen = 0;       // SP: the last hour he came in
    me.tickT = 0;
  },
  update(me, dt) {
    if (me.state === 'wait') {
      if (me.sp) {
        // SP: once at the start of every hour from 1 AM, each visit 5 coins dearer.
        const h = hourOf(G.t);
        if (h > me.hourSeen && h < NIGHT_HOURS) { me.hourSeen = h; me.visits++; tfrAsk(me, tfrSpCost(me.visits)); }
        return;
      }
      me.t -= dt * G.pace;
      if (me.t <= 0) tfrAsk(me, TFR_COST);
      return;
    }
    // Asking: the time limit times YOU, so it uses plain dt. A tick each second for the last 5.
    me.t -= dt;
    if (me.t < 5) {
      me.tickT -= dt;
      if (me.tickT <= 0) { me.tickT = 1; sfx.tone(1000, 0.05, { type: 'square', vol: 0.1 }); }
    }
    if (me.t <= 0) lose(me);
  },
  office(me, g) {
    if (me.state === 'ask') sprite(g, ...TFR_SPOT, look(me, me.def.art.office), charCls(me));
  },
  overlay(me) {
    if (me.state !== 'ask') return '';
    const enough = G.coins >= me.cost;
    // A small box out of the way of the captions (bottom) and other characters' boxes (middle): top left
    // in the office, top right on the monitor (over the map, so the camera picture and the Wind and
    // Shock buttons under it stay clear).
    const where = G.cam ? 'left:auto;right:6px;top:60px;transform:none' : 'left:6px;top:60px;transform:none';
    return `<div class="pop ${charCls(me)}" style="${where};padding:5px 10px;gap:4px;font-size:12px">` +
      `<b>${me.mimic ? 'THE MIMIC' : 'TOY FREDDY'} WANTS ${me.cost} FAZCOINS · ${Math.ceil(me.t)}s</b>` +
      `<button type="button" data-uid="${me.uid}" data-tag="pay"${enough ? '' : ' disabled'}>Give ${me.cost} coins (you have ${G.coins})</button></div>`;
  },
  press(me, tagName) {
    if (tagName !== 'pay' || me.state !== 'ask') return;
    if (G.coins < me.cost) { sfx.deny(); note(`YOU NEED ${me.cost} FAZCOINS`); return; }
    G.coins -= me.cost;
    sfx.buy();
    say(me, pick(['Thanks, pal! Back to my game!', 'Sweet! Game on!', 'You\'re the best! See you later!']), 330);
    me.state = 'wait';
    me.t = rand(...tfrWait(me.lv));
    endCycle(me);   // paying him isn't fending him off, so no coin back
    dirty = true;
  },
});
// Toy Freddy walks in (heavy steps and a cheerful little jingle) and asks for `cost` coins.
function tfrAsk(me, cost) {
  me.state = 'ask';
  me.cost = cost;
  me.t = tfrWindow(me.lv);
  me.tickT = 0;
  sfx.step(1, 'R', 90);
  [523, 659, 784].forEach((f, i) => sfx.tone(f, 0.12, { type: 'square', vol: 0.1, delay: 0.3 + i * 0.1 }));
  say(me, cost !== TFR_COST ? `It's ${cost} Fazcoins this time. Games aren't cheap, you know!` : pick(TFR_ASKS), 330);
  dirty = true;
}

// ---------- Toy Bonnie ----------
// Fast through the ducts, and nearly always fooled by the audio lure. The heater pushes him back.
defChar({
  id: 'tbo', name: 'Toy Bonnie', game: 'FNAF 2', color: '#5aa8ff',
  icon: ['/\\ /\\', '(^o^)', ' >=< '], iconAccent: ['', ' g g', ' rrr'],
  where: 'Left ducts',
  desc: 'Crawls fast through the left ducts (B on the duct map). He nearly always falls for the audio lure, and the heater pushes him back. If he reaches the end, he climbs in a moment later unless the heater pushes him back out.',
  line: 'Surprise! The ducts lead right to you.',
  stats: lv => toyStats(CHAR.tbo, lv),
  noCoins: true,   // nothing to bang on in the ducts, so no Fazcoin (this makes the Stats view say so)
  // (lure 1 until the lure stopped running out, 2026-12-24: at 1 a lure left on his room would hold him all night.)
  sys: 'duct', every: 3, letter: 'B', lure: 0.8, heat: true, shock: 0,
  scare: accent(art(String.raw`
     /\         /\
    /  \       /  \
    |   \_____/   |
    /             \
   |   (^)   (^)   |
   |  *    o    *  |
   |    \_____/    |
    \             /
     '-----------'
         >w<`), String.raw`




        g     g
      r         r



         rrr`),
  init(me) { crawlStart(me); me.atEnd = false; },
  update(me, dt) { toyDuct(me, dt); },
  office(me, g) { ductFace(me, g, '^o^'); },
});

// ---------- Toy Chica ----------
// Medium speed through the ducts, and only sometimes fooled by the lure. The heater pushes her back.
defChar({
  id: 'tch', name: 'Toy Chica', game: 'FNAF 2', color: '#ffc94a',
  icon: [' \\|/ ', '(^>^)', '|PTY|'], iconAccent: ['', ' bob'],
  where: 'Left ducts',
  desc: 'Crawls through the left ducts at a medium pace (C on the duct map). She only sometimes follows the audio lure; the heater always pushes her back. If she reaches the end, she climbs in a moment later unless the heater pushes her back out.',
  line: 'The party\'s in YOUR office now!',
  stats: lv => toyStats(CHAR.tch, lv),
  noCoins: true,   // like Toy Bonnie: no Fazcoin
  sys: 'duct', every: 5, letter: 'C', lure: 0.5, heat: true, shock: 0,
  scare: accent(art(String.raw`
        \  |  /
      .---------.
     /  ^     ^  \
    |     /\      |
    |     \/      |
     \  '-----'  /
      '---------'
      | PARTY!! |
      '---------'`), String.raw`


        b     b
          oo
          oo`),
  init(me) { crawlStart(me); me.atEnd = false; },
  update(me, dt) { toyDuct(me, dt); },
  office(me, g) { ductFace(me, g, '^>^'); },
});

// ---------- Mangle ----------
// Fast through the RIGHT vent. The controlled shock's wind-up slows her down and pulls her in more than
// anyone else (shock 1.6). Her radio static crackles when she's close.
defChar({
  id: 'man', name: 'Mangle', game: 'FNAF 2', color: '#f4eef6',
  icon: ['_/\\_ ', '(o-0)~', ' \\/\\/'], iconAccent: [' pp', '    y'],
  where: 'Right vent',
  desc: 'Crawls fast through the right vent (M on the vent map); you hear her radio static when she\'s close. Like in Ultimate Custom Night, a VENT SNARE in a room she steps into catches her and sends her back. A shut vent door doesn\'t send her away: she waits behind it (the door keeps costing power) and gives up after 8 seconds. The controlled shock\'s wind-up slows her and pulls her in more than anyone.',
  line: 'kkzzt... found... you... kkzzt',
  stats: lv => [
    ['Moves through the vent', `a ${pct(lv / 20)} chance every ${secs(CHAR.man.every)}`],
    ['Vent snare', 'catches her'],
    ['Waits behind the shut vent door', secs(VENT_GIVE_UP)],
    ['Controlled shock slows and pulls her', `${CHAR.man.shock} times as much as usual`],
    ['Time to shut the vent door', secs(reactWindow(lv))],
  ],
  sys: 'vent', every: 3, letter: 'M', lure: 0, heat: false, shock: 1.6, snare: true, waits: true,
  scare: accent(art(String.raw`
          _/\_
    .o   /    \   0.
    | \_( o  -0)_/ |
    |   /\/\/\/\   |
     \_/ |    | \_/
      ~~ |/\/\| ~~
         '----'
    ~  ~  krrzzt  ~  ~`), String.raw`
          pppp
     y            y
              y`),
  init(me) { crawlStart(me); me.staticT = 0; },
  update(me, dt) {
    const arrived = crawl(me, dt);
    // Radio static from the right when she's 2 rooms or less from the end.
    if (MAPS.vent.rooms[me.room].dist <= 2) {
      me.staticT -= dt;
      if (me.staticT <= 0) {
        me.staticT = rand(1.5, 2.5);
        sfx.noise(0.35, { vol: 0.12, freq: 2500, type: 'highpass', pan: 0.6 });
        sfx.tone(rand(300, 900), 0.2, { type: 'square', vol: 0.03, slide: rand(-200, 200), pan: 0.6 });
      }
    }
    ventEnd(me, dt, arrived);
  },
  office(me, g) {
    // Her face in the open vent (VENT_SPOT, "[   ]") once she's at the end.
    if (isEnd('vent', me.room) && !G.ventDoor) write(g, VENT_SPOT[0], VENT_SPOT[1] + 1, me.mimic ? 'o_O' : 'o-0', charCls(me));
  },
});

// ---------- BB ----------
// Medium speed through the ducts; the lure and the heater both work on him. At the end he doesn't kill
// you: you hear him, and you must put the mask on quickly. Too slow and he steals your flashlight for a
// while. (His SP version keeps it all night.)
defChar({
  id: 'bb', name: 'BB', game: 'FNAF 2', color: '#f2b48a',
  icon: [' -+- ', '(^_^)', ' /#\\ '], iconAccent: [' brb', '', '  r'],
  where: 'Left ducts',
  desc: 'Crawls through the left ducts (b on the duct map). Like in Frickbears 3, he\'s unlikely to be fooled by the audio lure, but the heater pushes him back. When he reaches the end you hear him laugh: put the mask on quickly and he crawls back. Too slow, and he jumpscares you and steals your flashlight for 15 seconds. He never kills.',
  sp: 'He keeps your flashlight all night, from the very start.',
  line: 'Hi! Can I keep your flashlight?',
  stats: lv => [
    ...babyStats(CHAR.bb, lv),
    ['If you\'re too slow', `no flashlight for ${BABY_BREAK} s`],
  ],
  // (lure 0.6 until 2026-12-24, when the lure was made like Frickbears 3's, where BB is "unlikely to be
  // fooled by the audio lure".)
  sys: 'duct', every: 5, letter: 'b', lure: 0.25, heat: true, shock: 0,
  scare: accent(art(String.raw`
          --+--
         _.---._
       .'       '.
      /  ^     ^  \
     |   .-----.   |
     |   \_____/   |
      \           /
       '._HELLO_.'
         /[###]\ `), String.raw`
          bbrbb
         bbbbbbb






         rrrrrrr`),
  init(me) { crawlStart(me); me.cued = false; },
  nightStart(me) { if (me.sp) breakSys('light', 9999); },
  update(me, dt) {
    babyDuct(me, dt, bbLaugh, () => { breakSys('light', BABY_BREAK); note('BB STOLE YOUR FLASHLIGHT', 3); });
  },
  office(me, g) { ductFace(me, g, '^_^'); },
  // Taking SP BB out with a death coin gives the flashlight back.
  removed(me) { if (me.sp) G.broken.light = 0; },
});
// BB's laugh from the duct (the left side): three bouncy "ha"s.
function bbLaugh(me) {
  for (let i = 0; i < 3; i++) sfx.tone(520 - i * 30, 0.09, { type: 'square', vol: 0.14, slide: 120, delay: i * 0.13, pan: -0.6 });
  say(me, 'Hi!', 620);
}

// ---------- JJ ----------
// The same as BB, but too slow means she breaks your doors: both fly open and won't shut for a while.
defChar({
  id: 'jj', name: 'JJ', game: 'FNAF 2', color: '#f7b8c8',
  icon: [' -+- ', '(^u^)', ' /#\\ '], iconAccent: [' vvv', ' m m', '  p'],
  where: 'Left ducts',
  desc: 'Crawls through the left ducts (j on the duct map). Like in Frickbears 3, she\'s the easiest to lure (a lure played right on her room holds her more often than anyone), but the heater does nothing to her. When she reaches the end you hear her giggle: put the mask on quickly and she crawls back. Too slow, and she jumpscares you and breaks your doors for 15 seconds (both fly open). She never kills.',
  line: 'Hee hee! Doors are no fun anyway.',
  stats: lv => [
    ...babyStats(CHAR.jj, lv),
    ['If you\'re too slow', `your doors break for ${BABY_BREAK} s`],
  ],
  // (She was pushed AWAY by the lure until 2026-12-24; in Frickbears 3 she's "extremely susceptible to the
  // audio lure" and "completely immune to the heater", so now she's that.)
  sys: 'duct', every: 5, letter: 'j', lure: 1, heat: false, shock: 0,
  scare: accent(art(String.raw`
          --+--
         _.---._
       .'       '.
      /  ^     ^  \
     | o .-----. o |
     |   \_____/   |
      \           /
       '._ HEE _.'
         /[###]\ `), String.raw`
          vvvvv
         vvvvvvv

         m     m
       b         b



         ppppppp`),
  init(me) { crawlStart(me); me.cued = false; },
  update(me, dt) {
    babyDuct(me, dt, jjGiggle, () => { breakSys('doors', BABY_BREAK); note('JJ BROKE YOUR DOORS', 3); });
  },
  office(me, g) { ductFace(me, g, '^u^'); },
});
// JJ's giggle from the duct: higher than BB's, trilling up.
function jjGiggle(me) {
  for (let i = 0; i < 4; i++) sfx.tone(780 + i * 60, 0.07, { type: 'triangle', vol: 0.15, slide: 160, delay: i * 0.1, pan: -0.6 });
  say(me, 'Hee hee!', 760);
}

// ---------- The Puppet ----------
// The music box in the Prize corner (CAM 6) runs down all night. One press of Wind (or W on CAM 6)
// winds it all the way up. Below PUP_LOW a chime warns you; when it's empty his tune plays and he gets
// you PUP_DELAY seconds later. The Mimic can't copy him, and he gives no coins.
const pupDrain = lv => byLevel(lv, 0.8, 3.2);   // % per second (about 2 minutes from full at level 1)
const PUP_LOW = 35;
const PUP_DELAY = 4.5;
const PUP_FACE = accent(art(String.raw`
( @  @ )`), String.raw`
  r  r`);
defChar({
  id: 'pup', name: 'The Puppet', game: 'FNAF 2', color: '#f2f2f2',
  icon: ['.---.', '(o o)', '(@v@)'], iconAccent: ['', '', ' rrr'],
  where: 'Prize corner (CAM 6)',
  desc: 'His music box on CAM 6 (Prize corner) runs down all night. Go there and press Wind (or W) once to wind it all the way up. A chime warns you when it\'s low. If it runs out, his tune plays and he comes for you. Winding needs the sound system.',
  line: 'You stopped the music. I never stop.',
  stats: lv => [
    ['Music box runs down', `${pupDrain(lv).toFixed(1)}% a second (full to empty in ${secs(100 / pupDrain(lv))})`],
    ['Warning chime below', `${PUP_LOW}%`],
    ['After it runs out, he comes in', secs(PUP_DELAY)],
  ],
  mimic: false,
  noCoins: true,
  scare: accent(art(String.raw`
       .---------.
      /           \
     |  ( )   ( )  |
     |   \     /   |
     |  (@)   (@)  |
     |     ___     |
     |    /   \    |
      \   '---'   /
       '---------'
        | | | | |`), String.raw`



         v     v
        rrr   rrr

          rrrrr
          rrrrr`),
  init(me) { me.wind = 100; me.out = false; me.outT = 0; me.warnT = 0; },
  update(me, dt) {
    if (me.out) {
      me.outT -= dt;
      if (me.outT <= 0) lose(me);
      return;
    }
    me.wind -= pupDrain(me.lv) * dt * G.pace;
    if (me.wind < PUP_LOW) {
      me.warnT -= dt;
      if (me.warnT <= 0) {
        me.warnT = 4;
        sfx.tone(1568, 0.25, { type: 'triangle', vol: 0.12 });
        sfx.tone(1175, 0.3, { type: 'triangle', vol: 0.12, delay: 0.2 });
      }
    }
    if (me.wind <= 0) {
      me.wind = 0;
      me.out = true;
      me.outT = PUP_DELAY;
      pupTune();
      dirty = true;
    }
  },
  wind(me, room) {
    if (room !== 'prize' || me.out) return false;
    me.wind = 100;
    me.warnT = 0;
    for (let i = 0; i < 3; i++) sfx.tone(2300, 0.025, { vol: 0.06, delay: i * 0.05 });
    return true;
  },
  buttons(me) { return viewing('prize') && !me.out && !me.mimic ? [{ label: 'Wind the music box <kbd>W</kbd>', tag: 'wind' }] : []; },
  press(me, tagName) { if (tagName === 'wind') windHere(); },
  cam(me, room, g) {
    if (room !== 'prize') return;
    // How wound the box is, inside its drawing (the box's inside is row 7, columns 12 to 29).
    const n = Math.ceil(me.wind / 10);
    write(g, 7, 15, bar(n, 10), me.wind < PUP_LOW ? 'alert' : 'c-pup');
    if (me.out) sprite(g, 4, 16, PUP_FACE, charCls(me));
  },
  office(me, g) {
    // Out of the box: his face on your monitor.
    if (me.out) sprite(g, SCREEN_SPOT[0], SCREEN_SPOT[1], PUP_FACE, charCls(me));
  },
  overlay(me) {
    if (me.out) return `<div class="ring ${charCls(me)}" style="top:58px">♪ THE MUSIC BOX HAS STOPPED ♪</div>`;
    if (me.wind < PUP_LOW) return `<div class="ring ${charCls(me)}" style="top:58px">♪ THE MUSIC BOX IS RUNNING DOWN · wind it</div>`;
    return '';
  },
});
// The box running out: a tinny tune that speeds up and gets louder, right before the Puppet comes.
function pupTune() {
  const notes = [659, 587, 523, 587, 659, 659, 659, 587, 587, 659, 784, 784];
  let t = 0;
  notes.forEach((freq, i) => {
    sfx.tone(freq, 0.3, { type: 'triangle', vol: 0.1 + i * 0.02, delay: t });
    t += 0.42 - i * 0.022;   // each gap a little shorter than the last
  });
}

// ---------- Withered Bonnie ----------
// Like ASCII Nights' Withered Bonnie: his timer counts down all the time, but with the monitor up it
// can't reach 0, so he only appears once you flip it down. Then put the mask on in time and keep it on
// for WBN_MASK_HOLD seconds. Taking it off too early starts the count again (with a fresh chance to react).
const wbnWait = lv => [byLevel(lv, 30, 12), byLevel(lv, 54, 22)];
const WBN_MASK_HOLD = 2.0;
const WBN_SPOT = [3, 13];   // leaning over the desk
defChar({
  id: 'wbn', name: 'Withered Bonnie', game: 'FNAF 2', color: '#7d93c9',
  icon: [' |\\  ', '(  o#)', ' |vv| '], iconAccent: ['', '    r'],
  where: 'In your office',
  desc: 'Every so often he appears in your office, but only once the monitor is down. Put the mask on quickly and keep it on for 2 seconds; take it off too soon and he stays.',
  line: 'I don\'t need a face to find you.',
  stats: lv => [
    ['Comes back every', secsRange(wbnWait(lv))],
    ['Time to put the mask on', secs(reactWindow(lv))],
    ['Keep the mask on for', secs(WBN_MASK_HOLD)],
  ],
  art: {
    office: accent(art(String.raw`
  /\
 |  |   /\
 |  |  |  |
 /  '--'  \
|  ()      |
|    ######|
|   |/\/\/||
 \________/`), String.raw`




   rr`),
  },
  scare: accent(art(String.raw`
     /\
    |  |      /\
    |  |     |  |
    |  |     |  |
     \  \___/  /
     /         \
    |   (o)     |
    |      #####|
    |    |\/\/\/|
    |    |/\/\/\|
     \_________/`), String.raw`






         r`),
  init(me) {
    me.present = false;
    me.t = waitFor(me, ...wbnWait(me.lv));
    me.maskT = 0;
    me.left = 0;     // seconds left to put the mask on
  },
  update(me, dt) {
    if (!me.present) {
      me.t -= dt * G.pace;
      if (me.t <= 0 && !G.cam) {
        me.present = true;
        me.maskT = 0;
        me.left = reactWindow(me.lv);
        // A low, rattling groan.
        sfx.noise(0.9, { vol: 0.35, freq: 500 });
        sfx.tone(48, 0.9, { type: 'sawtooth', vol: 0.3, slide: 18 });
        sfx.tone(96, 0.6, { type: 'square', vol: 0.08, delay: 0.2 });
        dirty = true;
      }
      return;
    }
    if (G.mask) {
      me.maskT += dt;
      if (me.maskT >= WBN_MASK_HOLD) {
        me.present = false;
        me.t = rand(...wbnWait(me.lv));
        sfx.tone(110, 0.6, { type: 'sine', vol: 0.25, slide: -70 });
        fended(me);
        dirty = true;
      }
      return;
    }
    // Mask off. Took it off too early? Then the count starts again, with a fresh chance to react.
    if (me.maskT > 0) { me.maskT = 0; me.left = reactWindow(me.lv); }
    me.left -= dt;
    if (me.left <= 0) lose(me);
  },
  office(me, g) { if (me.present) sprite(g, ...WBN_SPOT, look(me, me.def.art.office), charCls(me)); },
});

// ---------- Withered Freddy ----------
// Added on request (2026-12-23): "can be seen walking through the left and right side going between
// doors, close the door on the side he goes to when he tries to get in, there is no audio cue".
// He paces between the West hall (CAM 4) and the East hall (CAM 5), crossing the Dining area (CAM 2).
// From a hall, a move can take him into that side's doorway instead: shut that door in time and keep it
// shut until the BONK, like the FNAF 1 walkers. At first he made no sound at all; then, on request
// (2026-12-23: "add stepping sounds to Withered Freddy when he moves"), every move got a soft, deep,
// dragging footstep (wfrStep): from his hall's side, from the middle in the Dining area, and loudest from
// that side when he steps into a doorway. His steps are quieter than the other walkers' and there's no
// arrival creak, so he keeps WFR_EXTRA more seconds in the doorway.
const WFR_PATH = ['whall', 'dining', 'ehall'];
const WFR_EVERY = 6;          // seconds between move chances
const WFR_DOOR = 0.5;         // the chance a move from a hall goes to that side's door (else he crosses)
const WFR_EXTRA = 1;          // extra seconds in the doorway, because his steps are soft
const WFR_PITCH = 62;         // his footstep: lower than everyone else's
// One footstep. `pos` is where he just stepped to on WFR_PATH, or a side ('L' / 'R') for a doorway.
// The quiet "progress" values keep him softer than the other walkers (see sfx.step in sound.js); a
// second, scraping step just after makes it sound like he drags a foot.
function wfrStep(pos) {
  const side = pos === 'L' || pos === 0 ? 'L' : pos === 'R' || pos === 2 ? 'R' : null;
  const progress = pos === 'L' || pos === 'R' ? 0.6 : side ? 0.25 : 0.1;
  sfx.step(progress, side, WFR_PITCH);
  sfx.noise(0.18, { vol: 0.06 + 0.15 * progress, freq: 220, pan: sfx.panOf(side) * 0.6, delay: 0.18 });
}
const WFR_SLOTS = { whall: [4, 14], dining: [6, 32], ehall: [4, 13] };
const wfrWindow = lv => reactWindow(lv) + WFR_EXTRA;
defChar({
  id: 'wfr', name: 'Withered Freddy', game: 'FNAF 2', color: '#9b6a3a',
  icon: [' [_] ', '(o-O)', ' >#< '], iconAccent: [' xxx', ' b r', ' xxx'],
  where: 'Either door',
  desc: 'Paces back and forth between the West hall (CAM 4) and the East hall (CAM 5), through the Dining area; from the office you see him through the window on his side. Sometimes he steps into the doorway on his side instead: shut that door and keep it shut until the BONK. Listen for his soft, dragging footsteps: they come from his side, and are loudest when he steps into a doorway.',
  line: 'You heard me coming. You still didn\'t move.',
  stats: lv => [
    ['Moves', `a ${pct(lv / 20)} chance every ${secs(WFR_EVERY)}`],
    ['A move from a hall goes to the door', pct(WFR_DOOR) + ' of the time'],
    ['Time to shut the door', secs(wfrWindow(lv))],
    ['Sound', 'a soft, dragging step each move'],
  ],
  art: {
    cam: accent(art(String.raw`
 [_]
(o-O)
 >#<`), String.raw`
 xxx
 b r
 xxx`),
    // 9 wide, so it fits inside the doorway's frame: torn ears, one eye hanging, wires in the jaw.
    door: accent(art(String.raw`
  [___]
 _|___|_
/ _     \
| O   . |
|  /^\  |
| |#v#| |
 \_____/
   >#<`), String.raw`
  xxxxx
 xxxxxxx

  b   r



   xxx`),
  },
  scare: accent(art(String.raw`
        _______
       |    _  |
     __|_______|__
  .-.             .-.
 ( # )  _______  (   )
  '-'  / _     \  '-'
      |  O   .  |
      |   /^\   |
      |  .___.  |
      |  |#v#|  |
       \ '---' /
        \_#___/
          >#<`), String.raw`
        xxxxxxx
       xxxxxxxxx
     xxxxxxxxxxxxx



         b   r





          xxx`),
  init(me) {
    me.pos = pick([0, 2]);     // where on WFR_PATH he is (0 = West hall, 2 = East hall)
    me.side = null;            // 'L' or 'R' while he's in a doorway
    me.moveT = 0;
    me.doorT = 0;
    me.bonkT = 0;
  },
  update(me, dt) {
    if (!me.side) {
      me.moveT += dt * G.pace;
      if (me.moveT < WFR_EVERY) return;
      me.moveT = 0;
      if (!chance(me)) return;
      if (me.pos !== 1 && Math.random() < WFR_DOOR) {
        me.side = me.pos === 0 ? 'L' : 'R';
        me.doorT = 0;
        me.bonkT = 0;
      } else me.pos = me.pos === 1 ? pick([0, 2]) : 1;
      wfrStep(me.side || me.pos);
      dirty = true;
      return;
    }
    // In the doorway: the same rules as the FNAF 1 walkers (shut it, keep it shut until the BONK).
    if (doorShut(me.side)) {
      me.bonkT += dt;
      if (me.bonkT >= BONK_DELAY) {
        sfx.bonk(me.side);
        fended(me);
        me.pos = me.side === 'L' ? 0 : 2;   // back into his hall
        me.side = null;
        dirty = true;
      }
      return;
    }
    if (me.bonkT > 0) { lose(me); return; }
    me.doorT += dt;
    if (me.doorT > wfrWindow(me.lv)) lose(me);
  },
  cam(me, room, g) {
    if (!me.side && WFR_PATH[me.pos] === room) sprite(g, ...WFR_SLOTS[room], look(me, me.def.art.cam, 'cam'), charCls(me));
  },
  door(me, side, g) {
    if (me.side === side && !doorShut(side)) sprite(g, 3, 1, look(me, me.def.art.door), charCls(me));
  },
  // The office windows (on request, 2026-12-23: "have Withered Freddy walk between the windows"): while
  // he's in a hall you see him through that side's window, so he walks from one window to the other as
  // he crosses (out of sight while he's in the Dining area in the middle).
  office(me, g) {
    if (me.side || me.pos === 1) return;
    const [wr, wc] = WINDOW_SPOTS[me.pos === 0 ? 'L' : 'R'];
    sprite(g, wr, wc, look(me, me.def.art.cam), charCls(me));
  },
});

// ---------- Shadow Freddy ----------
// Now and then he covers one camera in darkness. A blinking symbol says he's out there, but not where.
// On his camera the picture is black except where the flashlight shines; shine the light on him for
// SFR_SHINE seconds and the camera slowly comes back (a coin). Not in time: he gets you. He never comes
// while Shadow Bonnie's darkness is on. (His SP version never leaves: clear a camera and he covers another.)
// (Eased after the bot tests, 2026-12-22: searching 12 cameras takes a person about 12 seconds, too
// long on busy nights. The wait was 50-75 s at level 1 and 22-35 s at level 20; the time to find him
// was 30 s at level 1 and 18 s at level 20.)
const sfrWait = lv => [byLevel(lv, 60, 30), byLevel(lv, 90, 45)];
const sfrWindow = lv => byLevel(lv, 40, 26);   // seconds to find him and light him up
const SFR_SHINE = 1.5;
defChar({
  id: 'sfr', name: 'Shadow Freddy', game: 'FNAF 2', color: '#6b3fa0',
  icon: [' [_] ', '(o^o)', ' >=< '], iconAccent: [' xxx', ' w w', ' xxx'],
  where: 'One of the cameras',
  desc: 'Sometimes he covers one camera in darkness, and a blinking red symbol shows he\'s out there (but not which camera). Find the black camera and shine the flashlight on him until the picture comes back. If you take too long, he gets you. Never at the same time as Shadow Bonnie.',
  // (His SP version, there all night covering one camera after another, was removed on request,
  // 2026-12-25. A saved SP switch for him stays saved but does nothing.)
  line: 'You looked everywhere except in the dark.',
  stats: lv => [
    ['Covers a camera every', secsRange(sfrWait(lv))],
    ['Time to find him and light him up', secs(sfrWindow(lv))],
    ['Keep the light on him for', secs(SFR_SHINE)],
  ],
  layer: 10,   // drawn last, so his darkness covers everyone else on that camera
  art: {
    cam: accent(art(String.raw`
 [_]
(o^o)
/>=<\ `), String.raw`
 xxx
 w w
 xxx`),
  },
  init(me) {
    me.state = 'wait';    // 'wait' or 'on' (covering a camera)
    me.t = waitFor(me, ...sfrWait(me.lv));
    me.room = null;
    me.r = 0; me.c = 0;   // where he sits in the camera picture
    me.shine = 0;
    me.beepT = 0;         // the rising beep while you light him up
    me.pulseT = 0;        // the low pulse in his last 5 seconds
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      if (G.dark) { me.t = 3; return; }   // Shadow Bonnie's darkness: try again a bit later
      sfrCover(me);
      return;
    }
    // He steps aside while Shadow Bonnie's darkness is on.
    if (G.dark) { me.state = 'wait'; me.t = 3; me.room = null; dirty = true; return; }
    // Being lit up on his camera: the picture slowly comes back.
    if (viewing(me.room) && lit('feed', me.r + 1, me.c + 2)) {
      me.shine += dt;
      me.beepT -= dt;
      if (me.beepT <= 0) { me.beepT = 0.25; sfx.tone(200 + 600 * me.shine / SFR_SHINE, 0.08, { type: 'sine', vol: 0.08 }); }
      if (me.shine >= SFR_SHINE) {
        sfx.tone(90, 0.7, { type: 'sine', vol: 0.2, slide: 260 });
        fended(me);
        me.state = 'wait'; me.room = null; me.t = rand(...sfrWait(me.lv));
        dirty = true;
        return;
      }
    } else me.shine = Math.max(0, me.shine - dt * 0.5);   // let go and the dark creeps back
    // The clock times YOU, so plain dt. A low pulse each second for the last 5.
    me.t -= dt;
    if (me.t < 5) {
      me.pulseT -= dt;
      if (me.pulseT <= 0) { me.pulseT = 1; sfx.tone(55, 0.4, { type: 'sine', vol: 0.3 }); }
    }
    if (me.t <= 0) lose(me);
  },
  cam(me, room, g) {
    if (me.state !== 'on' || room !== me.room) return;
    sprite(g, me.r, me.c, look(me, me.def.art.cam, 'cam'), charCls(me));
    // Black out every cell the flashlight isn't on. As you shine him, more and more of the picture comes
    // back (sfrSpeck gives each cell its own fixed number from 0 to 1, so they come back in a set order).
    const back = me.shine / SFR_SHINE;
    for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) {
      if (!lit('feed', r, c) && sfrSpeck(r, c) >= back) g[r][c] = { ch: ' ', cls: '' };
    }
  },
  overlay(me) {
    // A blinking symbol in the top left corner, under the Mimic's tag (it says he's out, never where).
    if (me.state !== 'on') return '';
    return `<div class="ring alert" style="top:28px;left:4px;transform:none;font-size:16px;padding:1px 8px">◐</div>`;
  },
});
// Shadow Freddy covers a camera: any room except the one you're looking at (and not `not`, or one
// another Shadow Freddy already covers).
function sfrCover(me, not) {
  const taken = G.insts.filter(o => o.id === 'sfr' && o.state === 'on' && o !== me).map(o => o.room);
  const options = CAM_ORDER.filter(r => r !== not && !taken.includes(r) && !(G.cam && G.camRoom === r));
  me.room = pick(options.length ? options : CAM_ORDER);
  me.r = Math.floor(rand(2, 7));
  me.c = Math.floor(rand(4, 30));
  me.state = 'on';
  me.t = sfrWindow(me.lv);
  me.shine = 0;
  me.beepT = 0;
  me.pulseT = 0;
  // A deep, breathy hum: something's gone dark somewhere.
  sfx.tone(70, 1.2, { type: 'sine', vol: 0.25, slide: -20 });
  sfx.noise(0.8, { vol: 0.1, freq: 300 });
  dirty = true;
}
// A fixed "random" number from 0 to 1 for each cell of a camera picture.
const sfrSpeck = (r, c) => ((r * 7 + c * 13) % 23) / 23;

// ---------- Shadow Bonnie ----------
// Every so often the office and the cameras go dark (G.dark: render.js draws the darkness, with a hole
// where the flashlight shines). He never kills. Nightmare BB hides while it's dark, and Shadow Freddy
// waits until it's over.
const sbnWait = lv => [byLevel(lv, 60, 25), byLevel(lv, 90, 40)];
const sbnTime = lv => byLevel(lv, 10, 20);   // how long the darkness lasts
const SBN_SP_EYES = 8;   // SP: his eyes move this often in the all-night blackout
// Where his white eyes can be in the dark office, if your light finds them: [row, column] of the left eye.
const SBN_EYES = [[3, 4], [3, 30], [12, 6], [12, 26], [1, 16], [14, 12]];
defChar({
  id: 'sbn', name: 'Shadow Bonnie', game: 'FNAF 2', color: '#0a0a0a', outline: true,
  icon: ['/\\ /\\', '(o o)', ' VVV '], iconAccent: ['', ' w w', ' www'],
  where: 'Everywhere',
  desc: 'Every so often the office and the cameras go dark for a while: hold the flashlight to see what it lights. He never gets you himself, but everyone else is harder to spot. Shadow Freddy never comes while it\'s dark.',
  // Added on request, 2026-12-25 ("sp rwq which causes blackout for the whole night").
  sp: 'RWQFSFASXC: one blackout for the whole night. The office and the cameras stay dark from 12 AM to 6 AM, so the flashlight is the only way to see anything (and Shadow Freddy never comes).',
  // The Mimic copies attacks, and he has none (on request, 2026-12-24: "use common sense" about who
  // the Mimic can copy).
  mimic: false,
  line: 'You never saw me. That was the point.',
  stats: lv => [
    ['Darkness comes every', secsRange(sbnWait(lv))],
    ['Darkness lasts', secs(sbnTime(lv))],
  ],
  noCoins: true,
  scare: accent(art(String.raw`
     /\         /\
    /  \       /  \
    |   \_____/   |
    /             \
   |   (^)   (^)   |
   |  *    o    *  |
   |    \_____/    |
    \             /
     '-----------'
         >w<`), String.raw`




        w     w
           w
        wwwwwww


         www`),
  init(me) {
    me.dark = false;
    me.t = waitFor(me, ...sbnWait(me.lv));
    me.eyes = SBN_EYES[0];
    // SP (his name is RWQFSFASXC): one blackout for the whole night, from 12 AM to 6 AM. His eyes move to
    // a new spot every SBN_SP_EYES seconds.
    if (me.sp) { me.dark = true; me.t = SBN_SP_EYES; me.eyes = pick(SBN_EYES); }
  },
  update(me, dt) {
    if (me.sp) {
      me.t -= dt;
      if (me.t <= 0) { me.t = SBN_SP_EYES; me.eyes = pick(SBN_EYES); dirty = true; }
      sbnSetDark();
      return;
    }
    me.t -= me.dark ? dt : dt * G.pace;
    if (me.t <= 0) {
      if (me.dark) {
        me.dark = false;
        me.t = rand(...sbnWait(me.lv));
        sfx.tone(60, 0.5, { type: 'sawtooth', vol: 0.12, slide: 180 });
        endCycle(me);
      } else if (G.dark || G.insts.some(o => o.id === 'sfr' && o.state === 'on' && !o.done)) {
        me.t = 3;   // someone else's darkness first: try again a bit later
      } else {
        me.dark = true;
        me.t = sbnTime(me.lv);
        me.eyes = pick(SBN_EYES);
        sfx.tone(240, 0.8, { type: 'sawtooth', vol: 0.15, slide: -200 });
        sfx.noise(0.3, { vol: 0.2, freq: 400 });
      }
      dirty = true;
    }
    sbnSetDark();
  },
  office(me, g) {
    // Only his eyes, somewhere in the dark office (you'll only see them if your light finds them).
    if (me.dark) write(g, me.eyes[0], me.eyes[1], me.mimic ? 'o O' : 'O O', charCls(me) + ' acc-white');
  },
  removed(me) { me.dark = false; sbnSetDark(); },
  copyEnd(me) { me.dark = false; me.done = true; sbnSetDark(); },   // (an SP Mimic copy's blackout ends with it)
});
// The darkness is on while any Shadow Bonnie (or a Mimic copy of him) still in play has it on.
function sbnSetDark() {
  const dark = live().some(o => o.id === 'sbn' && o.dark);
  if (dark !== G.dark) { G.dark = dark; dirty = true; }
}
