/* =====================================================================
   chars-ps.js: the characters from Freddy Fazbear's Pizzeria
   Simulator: Happy Frog, Orville Elephant, Rockstar Freddy, Rockstar
   Bonnie, Music Man, Helpy, the Lemonade and Fruit Punch Clowns,
   Candy Cadet and Molten Freddy.

   Each one is a defChar({...}) (see the top of game.js for what every
   part means): its looks, its rules, and how it's drawn.

   Happy Frog (left ducts) and Molten Freddy (right vent) are crawlers:
   they use crawlStart / crawl from game.js to move. Both clowns share
   the helpers in their section, because they work the same way and
   only want different drinks.
   ===================================================================== */

// Some of these characters SAY something you need to read (the clowns' orders, Candy Cadet's two
// special lines, Rockstar Bonnie's reminder). If captions are switched off (the CC button), the words
// would never show, so psSay() also puts them in the short message at the top of the view then.
function psSay(me, text, pitch) {
  say(me, text, pitch);
  if (!captionsOn) note(`${nameOf(me).toUpperCase()}: ${text}`, 3.5);
}

// ---------- Happy Frog ----------
// A duct crawler (left side). The audio lure is the only thing that works on her (the heater does nothing).
// At the end of the ducts she peeks out of the duct opening in your office (see office() below).
// A Mimic copy only gets one try: it gives up after FROG_COPY_TIME seconds, or as soon as a lure has
// pulled it all the way back to the start of the ducts.
const FROG_COPY_TIME = 30;
// At the end of the ducts she waits a little longer than the other duct crawlers before climbing in
// (ductWindow + FROG_END_EXTRA), because the lure, the only thing that works on her, tugs more slowly
// than the heater pushes. Added after the test bot: with plain ductWindow an average player won 7/10.
const FROG_END_EXTRA = 1.5;
// The lure: she uses the shared rule (crawl in game.js) with her `lure` of 1: tugged toward it, and held
// part of the time while it plays in her room (0.7 was too weak: the test bot won 2 of 6 at level 20). (She used to stop and follow a playing lure, a 50% step
// each tick; that would have frozen her all night once the lure stopped running out, 2026-12-24.)
defChar({
  id: 'frg', name: 'Happy Frog', game: 'Pizzeria Simulator', color: '#7fd36b',
  // Her numbers for the Stats view of the info box (lv is her effective level).
  stats: lv => [
    ['Moves through the ducts', `a ${pct(lv / 20)} chance every ${secs(CHAR.frg.every)}`],
    ['Audio lure fools her', `${pct(CHAR.frg.lure)} of the time`],
    ['A lure in her own room holds her', `${pct(CHAR.frg.lure * LURE_HOLD)} of her moves`],
    ['Heater pushes her back', 'no'],
    ['Time at the end before she climbs in', secs(ductWindow(lv) + FROG_END_EXTRA)],
  ],
  icon: ['(o)(o)', '(\\__/)', ' >=< '], iconAccent: [' w  w', '', ' ppp'],
  where: 'Left ducts',
  desc: 'Crawls through the left ducts toward your office. The audio lure is the only thing that works on her: it usually fools her, and played right on her room it often holds her still. The heater does nothing to her. If she reaches the end, she climbs in after a moment.',
  line: 'Ribbit! Nobody ever said this frog was friendly.',
  sys: 'duct', every: 5, letter: 'H', lure: 1, heat: false, shock: 0,
  art: {
    // Peeking out of the duct opening in the office.
    peek: art(String.raw`
(o o)`),
  },
  scare: accent(art(String.raw`
     .---.       .---.
    ( (o) )     ( (o) )
   .-'---'-------'---'-.
  /                     \
 |  @   \_________/   @  |
 |       \_______/       |
  \                     /
   '-------------------'
          ( >=< )`), String.raw`

       w           w


    p                 p



            ppp`),
  init(me) { crawlStart(me); me.copyT = FROG_COPY_TIME; },
  update(me, dt) {
    crawl(me, dt);
    if (me.mimic) {
      me.copyT -= dt * G.pace;
      if (me.room !== MAPS.duct.start) me.wentOut = true;
      // Lured all the way back home (after leaving it), or out of time: the copy's one attack is over.
      if (me.copyT <= 0 || (me.wentOut && me.room === MAPS.duct.start)) { endCycle(me); return; }
    }
    // Like ductEnd() in game.js, with her extra moment (see FROG_END_EXTRA).
    if (!isEnd('duct', me.room)) return;
    me.endT += dt;
    if (me.endT > ductWindow(me.lv) + FROG_END_EXTRA) lose(me);
  },
  office(me, g) {
    if (isEnd('duct', me.room)) sprite(g, DUCT_SPOT[0] + 1, DUCT_SPOT[1], look(me, me.def.art.peek), charCls(me));
  },
});

// ---------- Orville Elephant ----------
// Every so often he shows 5 cards (over the office and the monitor alike). Click the HIGHEST card
// before the time runs out. The right card is a Fazcoin; the wrong one, or no card in time, gets you.
const orvWait = lv => [byLevel(lv, 45, 18), byLevel(lv, 65, 28)];
// Seconds to pick a card. (Tuning round: 7 -> 8 s at level 1 and 4 -> 5 s at level 20, for busy nights.)
const orvTime = lv => byLevel(lv, 8, 5);
const ORV_CARDS = 5;
const ORV_FACE = accent(art(String.raw`
  _|=|_
((o _ o))
   ) (`), String.raw`
  vvvvv
  b   b`);
defChar({
  id: 'orv', name: 'Orville Elephant', game: 'Pizzeria Simulator', color: '#ff9a3c',
  stats: lv => [
    ['Time between card tricks', secsRange(orvWait(lv))],
    ['Cards', `${ORV_CARDS}, each a different number from 1 to 20`],
    ['Time to pick the highest', secs(orvTime(lv))],
  ],
  icon: [' _|=|_ ', '((o o))', '  ) (  '], iconAccent: [' vvvvv', '  b b'],
  where: 'Over your view',
  desc: 'Now and then he trumpets and shows you 5 cards, wherever you\'re looking. Click the card with the highest number before the time runs out. The right card earns a Fazcoin; the wrong card, or being too slow, and he gets you.',
  line: 'And for my next trick... you vanish!',
  layer: 6,
  scare: accent(art(String.raw`
          _______
         |       |
       __|_______|__
  .--. /           \ .--.
 /    |  (o)   (o)  |    \
|     |      _      |     |
 \    |\    | |    /|    /
  '--' '.   | |   .' '--'
         '--| |--'
            | |
        (@) \_/`), String.raw`
          vvvvvvv
         vvvvvvvvv
       vvvvvvvvvvvvv

          b     b





         r`),
  init(me) {
    me.cards = null;        // the 5 numbers while they're shown
    me.t = waitFor(me, ...orvWait(me.lv));
  },
  update(me, dt) {
    if (!me.cards) {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      // Two Orvilles (the real one and a Mimic copy) never show their cards at the same time, so one
      // set of cards can't hide the other.
      if (G.insts.some(o => o !== me && o.id === 'orv' && o.cards && !o.done)) { me.t = 1; return; }
      // 5 different numbers: shuffle 1-20 and keep the first 5.
      const deck = Array.from({ length: 20 }, (_, i) => i + 1);
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      me.cards = deck.slice(0, ORV_CARDS);
      me.left = orvTime(me.lv);
      // His cue: an elephant's trumpet, rising.
      sfx.tone(260, 0.5, { type: 'sawtooth', vol: 0.2, slide: 380 });
      sfx.tone(390, 0.5, { type: 'square', vol: 0.08, slide: 500, delay: 0.05 });
      dirty = true;
      return;
    }
    me.left -= dt;
    if (me.left <= 0) lose(me);
  },
  overlay(me) {
    if (!me.cards) return '';
    const face = toHtml((() => { const g = blank(artW(ORV_FACE), ORV_FACE.length); sprite(g, 0, 0, look(me, ORV_FACE), charCls(me)); return g; })());
    const btns = me.cards.map((n, i) => `<button type="button" data-uid="${me.uid}" data-tag="card${i}">[ ${String(n).padStart(2)} ]</button>`).join('');
    const total = orvTime(me.lv);
    // On the right side of the view (not the middle), so it never covers Toy Freddy's box at the top left.
    return `<div class="pop ${charCls(me)}" style="left:auto;right:6px;transform:translateY(-50%)"><pre class="art">${face}</pre><b>PICK THE HIGHEST CARD!</b>` +
      `<div class="row">${btns}</div><span>${bar(Math.ceil(me.left / total * 10), 10)}</span></div>`;
  },
  press(me, tagName) {
    if (!me.cards || !tagName.startsWith('card')) return;
    const chosen = me.cards[Number(tagName.slice(4))];
    if (chosen !== Math.max(...me.cards)) { lose(me); return; }
    me.cards = null;
    me.t = rand(...orvWait(me.lv));
    sfx.tone(523, 0.12, { type: 'triangle', vol: 0.15 });
    sfx.tone(784, 0.25, { type: 'triangle', vol: 0.15, delay: 0.1 });
    fended(me);
    dirty = true;
  },
});

// ---------- Rockstar Freddy ----------
// He comes into the office (a robotic jingle and a greeting). Turn the HEATER on: once it has been on
// for RFR_WARM seconds in total, he overheats and leaves (a Fazcoin). If he's still there when his time
// runs out, he gets you.
const rfrWait = lv => [byLevel(lv, 45, 20), byLevel(lv, 65, 30)];
// How long he stays before he attacks. (Tuning round: 14 -> 16 s at level 1 and 9 -> 12 s at level 20,
// because on busy nights the test bot often got to the heater just too late.)
const rfrTime = lv => byLevel(lv, 16, 12);
const RFR_WARM = 3;                              // seconds of heater it takes to send him off
// Where he stands in the office: over the poster and the monitor, like the other bears at the desk. (It
// was [3, 21], over the vent, the fan and the right window.)
const RFR_SPOT = [0, 9];
const RFR_HELLO = ['Greetings, friend! Do you mind if I stay a while?', 'Hello there! What a lovely chilly room.',
  'Good evening! I do love a cool office.'];
defChar({
  id: 'rfr', name: 'Rockstar Freddy', game: 'Pizzeria Simulator', color: '#b8783f',
  stats: lv => [
    ['Time between visits', secsRange(rfrWait(lv))],
    ['Heater time to send him off', `${secs(RFR_WARM)} in total`],
    ['Time before he attacks', secs(rfrTime(lv))],
  ],
  icon: [' _|_ ', '(o^o)', ' >*< '], iconAccent: [' xxx', ' b b', '  k'],
  where: 'In your office',
  desc: 'Walks into your office with a cheerful jingle. Turn the heater on (Q) and keep it on until he overheats and leaves. The bar at the top of the view shows how warm he is. Too slow, and he gets you.',
  line: 'You should have turned up the heat a little sooner, friend.',
  art: {
    office: accent(art(String.raw`
    _|_
  _|___|_
 /       \
|  o   o  |
|    ^    |
|  \___/  |
 \___*___/
  /|   |\ `), String.raw`
    xxx
  xxxxxxx

   b   b


     k`),
  },
  scare: accent(art(String.raw`
          _______
         |       |
       __|_______|__
  .-.               .-.
 (   )  _________  (   )
  '-'  /         \  '-'
      |  (O) (O)  |
      |     ^     |
      |  |VVVVV|  |
      |  |^^^^^|  |
       \____*____/
      [INSERT COIN]`), String.raw`
          xxxxxxx
         xxxxxxxxx
       xxxxxxxxxxxxx



          b   b



            k
      kkkkkkkkkkkkk`),
  init(me) {
    me.here = false;
    me.t = waitFor(me, ...rfrWait(me.lv));
  },
  update(me, dt) {
    if (!me.here) {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.here = true;
      me.t = rfrTime(me.lv);
      me.warm = 0;
      // His cue: a bright little robot jingle, then his greeting.
      [523, 659, 784, 659].forEach((f, i) => sfx.tone(f, 0.12, { type: 'square', vol: 0.1, delay: i * 0.12 }));
      psSay(me, pick(RFR_HELLO), 300);
      dirty = true;
      return;
    }
    if (G.heater && !sysOff('heater')) {
      me.warm += dt;
      if (me.warm >= RFR_WARM) {
        // Overheated: a sputter going down, and he's off.
        sfx.tone(600, 0.6, { type: 'sawtooth', vol: 0.12, slide: -450 });
        sfx.noise(0.4, { vol: 0.15, freq: 2500, type: 'highpass' });
        psSay(me, 'Oh my, too warm... I must be going!', 300);
        me.here = false;
        me.t = rand(...rfrWait(me.lv));
        fended(me);
        dirty = true;
        return;
      }
    }
    me.t -= dt;
    if (me.t <= 0) lose(me);
  },
  office(me, g) {
    if (!me.here) return;
    sprite(g, RFR_SPOT[0], RFR_SPOT[1], look(me, me.def.art.office), charCls(me));
  },
  // How warm he is: a small banner in the top-right corner of the view (in the office and on the
  // monitor), clear of the phone's banner, Toy Freddy's box and Orville's cards, and off the office
  // picture so the bar doesn't cover anyone.
  overlay(me) {
    if (!me.here) return '';
    return `<div class="ring ${charCls(me)}" style="top:4px;left:auto;right:6px;transform:none">ROCKSTAR FREDDY · HOLD THE HEATER (Q) ${bar(Math.floor(me.warm / RFR_WARM * 6), 6)}</div>`;
  },
});

// ---------- Rockstar Bonnie ----------
// His guitar has been taken away. Buy it back in the SHOP (guitarCost() in game.js: 23 to 68 coins by
// his level). He reminds you at 3 AM and 5 AM; if it still isn't paid for at 5:59 AM, he gets you.
// He has no other attack, so the Mimic can't copy him.
const RSB_DEADLINE = NIGHT_LENGTH - 1;   // one second before 6 AM
defChar({
  id: 'rsb', name: 'Rockstar Bonnie', game: 'Pizzeria Simulator', color: '#9fd0ff',
  // His price uses his REAL level (like guitarCost() in game.js), not the effective one; at OFF the info
  // box shows level 10's numbers.
  stats: () => [
    ['Guitar price', `${Math.round(byLevel(levels.rsb || 10, ...GUITAR_PRICE))} Fazcoins`],
    ['Reminders', '3 AM and 5 AM'],
    ['Deadline', '5:59 AM'],
  ],
  icon: ['/\\ /\\', '(o o)', ' * * '], iconAccent: ['', ' g g', ' k k'],
  where: 'The SHOP',
  desc: 'His guitar has been taken away, and he wants it back. Buy it in the SHOP (23 to 68 Fazcoins, more at higher levels) before 6 AM. He reminds you at 3 AM and 5 AM. If it isn\'t paid for by then, he comes for it.',
  line: 'No guitar, no encore. Not for you, anyway.',
  mimic: false,
  noCoins: true,
  // His jumpscare from ASCII Nights: light blue, green eyes, gold star buttons and a red guitar.
  scare: accent(art(String.raw`
     /\         /\
    |  |       |  |
    |  |       |  |
     \  \_____/  /
     /           \
    |   O     O   |      __
    |      w      |     /  )
    |  |\/\/\/\|  |____/__/
     \___*___*___/   ====#`), String.raw`





        g     g          rr
                        r  r
                       rrrr
         k   k`),
  init(me) {
    me.paid = false;   // set by buy('guitar') in game.js
    me.warned = 0;     // the last hour he reminded you at
    // Where the clock was last frame: he attacks only as the clock CROSSES 5:59, so after a beartrap
    // catches him (which starts him over) he doesn't come straight back.
    me.lastT = G ? G.t : 0;
  },
  update(me) {
    const before = me.lastT;
    me.lastT = G.t;
    // (An SP Mimic copy wants the same guitar: once it's paid for, the copy is happy too.)
    if (me.paid || (me.mimic && inst('rsb') && inst('rsb').paid)) return;
    const hour = hourOf(G.t);
    if ((hour === 3 || hour === 5) && me.warned !== hour) {
      me.warned = hour;
      // A sour little guitar riff, then the reminder.
      [196, 247, 233, 185].forEach((f, i) => sfx.tone(f, 0.22, { type: 'sawtooth', vol: 0.12, delay: i * 0.18 }));
      psSay(me, `Where is my guitar?! Buy it back in the SHOP: ${guitarCost()} coins.`, 420);
    }
    if (before < RSB_DEADLINE && G.t >= RSB_DEADLINE) lose(me);
  },
});

// ---------- Rockstar Foxy ----------
// (Added on request, 2026-12-26, the owner's design.) Now and then his parrot Pickles flies across the
// view holding some dabloons, with the number on a sign. A while later Rockstar Foxy comes into the
// office and asks how many dabloons Pickles was holding: type the number (or tap it in) and press Enter
// (or OK) in time. The right number sends him off with a Fazcoin; a wrong one, or no answer, and he gets you.
const rfxWait = lv => [byLevel(lv, 45, 18), byLevel(lv, 70, 30)];
const rfxMax = lv => Math.round(byLevel(lv, 9, 30));                    // the most dabloons Pickles can hold
const rfxGap = lv => [byLevel(lv, 6, 15), byLevel(lv, 12, 30)];         // seconds from Pickles to Foxy
const rfxTime = lv => byLevel(lv, 12, 8);                               // seconds to answer
const PICKLES_FLY = 3.5;                                                // seconds Pickles takes to cross
const RFX_DIGITS = 2;                                                   // the most digits an answer can have
defChar({
  id: 'rfx', name: 'Rockstar Foxy', game: 'Pizzeria Simulator', color: '#e8503a',
  icon: [' /\_ ', '(o -)>', ' /~\ '], iconAccent: ['', '  y'],
  where: 'Your screen, then your office',
  desc: 'Now and then his parrot Pickles flies across your screen holding some dabloons, with the number on a sign: remember it. A while later Rockstar Foxy comes into your office and asks how many dabloons Pickles was holding. Type the number (or tap it in) and press Enter before he loses patience. Get it wrong and he gets you.',
  line: 'Yarr, that be the wrong number, matey!',
  stats: lv => [
    ['Pickles flies by every', secsRange(rfxWait(lv))],
    ['Dabloons Pickles can hold', `1 to ${rfxMax(lv)}`],
    ['Foxy asks', `${secsRange(rfxGap(lv))} later`],
    ['Time to answer', secs(rfxTime(lv))],
  ],
  layer: 6,
  art: {
    pickles: art(String.raw`
  __
 (o >
 /|)
  "`),
    office: art(String.raw`
  /\_
 (o -)>
 /|~|\ `),
  },
  scare: accent(art(String.raw`
       /\      __
      /  \____/  |
     |  (o)  (-)  |
     |      >     |___
     |   \_____/  |   >
      \__________/
     __/ |~~~~| \__
    YARR, MATEY!`), String.raw`

           y`),
  init(me) {
    me.state = 'wait';   // 'wait', 'fly' (Pickles crossing), 'gap' (remember it) or 'ask' (Foxy is here)
    me.t = waitFor(me, ...rfxWait(me.lv));
    me.count = 0;        // how many dabloons Pickles holds this time
    me.typed = '';       // what you've typed so far
    me.dir = 1;
  },
  update(me, dt) {
    if (me.state === 'wait' || me.state === 'gap') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      if (me.state === 'wait') {
        me.state = 'fly';
        me.t = PICKLES_FLY;
        me.count = 1 + Math.floor(Math.random() * rfxMax(me.lv));
        me.dir = pick([1, -1]);
        // A squawk from the side he flies in from.
        sfx.tone(1400, 0.12, { type: 'sawtooth', vol: 0.1, slide: 600, pan: -0.7 * me.dir });
        sfx.tone(1700, 0.1, { type: 'sawtooth', vol: 0.08, slide: -500, delay: 0.14, pan: -0.7 * me.dir });
      } else {
        me.state = 'ask';
        me.t = rfxTime(me.lv);
        me.typed = '';
        say(me, 'Ahoy! How many dabloons was Pickles holding?', 260);
      }
      dirty = true;
      return;
    }
    me.t -= dt;   // Pickles' flight and Foxy's patience run in YOUR seconds
    if (me.state === 'fly') {
      dirty = true;
      if (me.t <= 0) { me.state = 'gap'; me.t = rand(...rfxGap(me.lv)); }
      return;
    }
    if (me.t <= 0) lose(me);   // 'ask': too slow
  },
  key(me, k) {
    if (me.state !== 'ask') return false;
    if (k >= '0' && k <= '9' && k.length === 1) rfxType(me, k);
    else if (k === 'Backspace') rfxType(me, 'del');
    else if (k === 'Enter') rfxType(me, 'ok');
    else return false;
    return true;
  },
  press(me, tagName) { if (me.state === 'ask') rfxType(me, tagName); },
  office(me, g) {
    if (me.state === 'ask') sprite(g, 3, 1, look(me, me.def.art.office), charCls(me));
  },
  overlay(me) {
    if (me.state === 'fly') {
      // Pickles crosses the whole view; the sign under him shows the number.
      const done = 1 - me.t / PICKLES_FLY;
      const left = me.dir > 0 ? -12 + done * 112 : 100 - done * 112;
      const bird = me.mimic ? look(me, me.def.art.pickles) : me.def.art.pickles;
      return `<div class="pickles ${charCls(me)}" style="left:${left.toFixed(1)}%"><pre>${escText(bird.join('\n'))}</pre>` +
        `<b>[ ${me.count} ]</b></div>`;
    }
    if (me.state !== 'ask') return '';
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map(t =>
      `<button type="button" data-uid="${me.uid}" data-tag="${t}">${t === 'del' ? '&larr;' : t.toUpperCase()}</button>`).join('');
    return `<div class="rfx-ask ${charCls(me)}"><p>HOW MANY DABLOONS?</p><p class="rfx-typed">${me.typed || '_'}</p>` +
      `<div class="rfx-keys">${keys}</div><p class="rfx-time">${Math.ceil(me.t)}</p></div>`;
  },
});
// A digit, del or ok, typed or tapped while Rockstar Foxy is asking.
function rfxType(me, k) {
  if (k === 'del') me.typed = me.typed.slice(0, -1);
  else if (k === 'ok') {
    if (!me.typed) { sfx.deny(); return; }
    if (Number(me.typed) !== me.count) { lose(me); return; }
    say(me, 'Arr, ye be an honest one!', 260);
    me.state = 'wait';
    me.t = rand(...rfxWait(me.lv));
    fended(me);
  } else if (me.typed.length < RFX_DIGITS) {
    me.typed += k;
    sfx.tone(500 + Number(k) * 60, 0.05, { type: 'square', vol: 0.08 });
  }
  dirty = true;
}

// ---------- Music Man ----------
// He clashes his cymbals at one door (you hear it from that side). Shut that door and keep it shut
// until the clashing stops (MUS_HUSH seconds), then open it and listen: if he starts again, repeat.
// When opening the door stays quiet, he's gone (a Fazcoin). He needs more rounds at higher levels.
// Leaving the door open while he clashes for longer than the reaction window gets you.
const musWait = lv => [byLevel(lv, 40, 18), byLevel(lv, 60, 28)];
const musRounds = lv => Math.max(1, Math.round(byLevel(lv, 1, 3)));
const MUS_HUSH = 1.5;        // seconds the door must stay shut for him to stop (one round)
const MUS_CLASH = 0.45;      // seconds between clashes
const MUS_GIVE_UP = 8;       // done, but the door stays shut: he wanders off after this long anyway
// How long the door can stay open while he clashes: the reaction window plus MUS_EXTRA. (Tuning round:
// it was the plain reaction window; on busy nights the test bot was often just too late.)
const MUS_EXTRA = 1;
defChar({
  // Checked against the official design (2026-12-22, on request): a big black spider-like animatronic on six
  // legs, with a white face, a huge grin, rosy cheeks and gold cymbals. Black is drawn with a thin white
  // outline (outline: true) so it shows on the dark screen.
  id: 'mus', name: 'Music Man', game: 'Pizzeria Simulator', color: '#0a0a0a', outline: true,
  stats: lv => [
    ['Time between visits', secsRange(musWait(lv))],
    ['Rounds to send him away', String(musRounds(lv))],
    ['Door shut each round', secs(MUS_HUSH)],
    ['Time to shut the door', secs(reactWindow(lv) + MUS_EXTRA)],
  ],
  icon: ['O\\_/O', '(o o)', '/|^|\\'], iconAccent: ['k   k', ' w w'],
  where: 'Either door',
  desc: 'Clashes his cymbals at one door: listen for which side. Shut that door and keep it shut until the clashing stops, then open it and listen. If he starts again, shut it again; when it stays quiet, he\'s gone. Leave the door open while he\'s clashing for too long, and he gets you.',
  line: 'Crash! Bang! That was the big finale.',
  scare: accent(art(String.raw`
 =O=                     =O=
   \\                   //
    \\   .---------.   //
     \\ /           \ //
      \|  (o)   (o)  |/
       |  @       @  |
       |   \_____/   |
       |   |VVVVV|   |
        \  '-----'  /
     /\  '---------'  /\
    /  \/   |   |   \/  \
   /   /    |   |    \   \ `), String.raw`
 kkk                     kkk



           w     w
          r       r
           wwwwwww
            wwwww`),
  init(me) {
    me.state = 'wait';     // 'wait', 'clash' (clashing at me.side) or 'hush' (stopped behind the shut door)
    me.t = waitFor(me, ...musWait(me.lv));
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.side = pick(['L', 'R']);
      me.rounds = musRounds(me.lv);
      musClash(me);
      return;
    }
    if (me.state === 'clash') {
      me.clashT -= dt;
      if (me.clashT <= 0) {
        me.clashT = MUS_CLASH;
        musCymbal(me.side, doorShut(me.side) ? 0.35 : 1);   // muffled through a shut door
      }
      if (doorShut(me.side)) {
        me.openT = 0;
        me.shutT += dt;
        if (me.shutT >= MUS_HUSH) { me.rounds--; me.state = 'hush'; me.hushT = 0; dirty = true; }
      } else {
        me.shutT = 0;
        me.openT += dt;
        if (me.openT > reactWindow(me.lv) + MUS_EXTRA) lose(me);
      }
      return;
    }
    // Hushed behind the shut door. Opening it tells you whether he's still there.
    me.hushT += dt;
    if (!doorShut(me.side)) {
      if (me.rounds > 0) musClash(me);
      else musDone(me);
    } else if (me.rounds <= 0 && me.hushT > MUS_GIVE_UP) musDone(me);
  },
  // (He never shows in the doorway, on request: the cymbals from that side are the only cue.)
});
// He starts (or starts again) clashing at his door, with a fresh reaction window.
function musClash(me) {
  me.state = 'clash';
  me.clashT = 0;
  me.openT = 0;
  me.shutT = 0;
  dirty = true;
}
// He's gone: back to waiting, and a Fazcoin.
function musDone(me) {
  me.state = 'wait';
  me.t = rand(...musWait(me.lv));
  fended(me);
  dirty = true;
}
// One cymbal crash from a door's side: a bright burst of hiss and a ringing metal note.
function musCymbal(side, loud = 1) {
  const pan = sfx.panOf(side);
  sfx.noise(0.35, { vol: 0.32 * loud, freq: 6000, type: 'highpass', pan });
  sfx.tone(1450, 0.3, { type: 'square', vol: 0.05 * loud, slide: -200, pan });
  sfx.tone(2170, 0.25, { type: 'triangle', vol: 0.06 * loud, pan });
}

// ---------- Helpy ----------
// He pops up somewhere in the office with a squeaky pop. Click him before he's gone. Miss him, and he
// blasts an air horn: a small scare and the monitor drops (no death). He can't be mimicked.
const helpyWait = lv => [byLevel(lv, 40, 15), byLevel(lv, 60, 25)];
const helpyTime = lv => byLevel(lv, 3.5, 2.2);   // seconds to click him
// Where he can pop up in the office: [row, column] of his top left (he's 5 wide and 3 tall).
// (Chosen to hide as few other characters as possible: the top corners and the right end of the desk.
// They were 8 spots, several over the duct, the fan, Nightmare Foxy and the Crying Child.)
const HELPY_SPOTS = [[0, 0], [0, 31], [9, 31]];
defChar({
  id: 'hlp', name: 'Helpy', game: 'Pizzeria Simulator', color: '#e6e6ee',
  stats: lv => [
    ['Time between visits', secsRange(helpyWait(lv))],
    ['Time to click him', secs(helpyTime(lv))],
    ['If you miss', 'an air horn knocks the monitor down (no death)'],
  ],
  // His official look (from the owner's picture, 2026-12-22): a white bear with a purple muzzle, purple
  // insides to his ears and a purple belly, pink cheeks, blue eyes, a black bow tie and black buttons.
  icon: [' n_n ', '(o.o)', ' >=< '], iconAccent: [' v v', ' bvb', ' xxx'],
  where: 'In your office',
  desc: 'Pops up somewhere in your office with a squeak. Click him quickly. If you miss him, he blasts an air horn at you: a scare that knocks the monitor down. He never kills you.',
  line: 'HONK! Just helping!',
  mimic: false,
  layer: 5,
  art: {
    office: accent(art(String.raw`
 n_n
(o.o)
 >=<`), String.raw`
 v v
 bvb
 xxx`),
  },
  scare: accent(art(String.raw`
    .-.           .-.
   ( v )_________( v )
    '-'/         \'-'
      | (O)   (O) |
      |@   .-.   @|
      |   (_v_)   |
       \_________/
        |  >=<  |
  HONK!  \__o__/  HONK!`), String.raw`

     v             v

         b     b
       p   vvv   p
          vvxvv

           xxx
  kkkkk     x     kkkkk`),
  init(me) {
    me.spot = null;   // where he is while he's out
    me.t = rand(...helpyWait(me.lv));
  },
  update(me, dt) {
    if (!me.spot) {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.spot = pick(HELPY_SPOTS);
      me.at = G.real;   // when he popped up
      me.left = helpyTime(me.lv);
      // His cue: a pop and a squeak.
      sfx.noise(0.06, { vol: 0.3, freq: 1800 });
      sfx.tone(1200, 0.12, { type: 'triangle', vol: 0.15, slide: 900, delay: 0.05 });
      dirty = true;
      return;
    }
    me.left -= dt;
    if (me.left > 0) return;
    // Missed him: the air horn.
    me.spot = null;
    me.t = rand(...helpyWait(me.lv));
    sfx.tone(440, 0.8, { type: 'sawtooth', vol: 0.22 });
    sfx.tone(554, 0.8, { type: 'sawtooth', vol: 0.18 });
    sfx.tone(659, 0.8, { type: 'square', vol: 0.08 });
    miniScare(me);
    lowerCam();
    dirty = true;
  },
  office(me, g) {
    if (me.spot) sprite(g, me.spot[0], me.spot[1], look(me, me.def.art.office), `${charCls(me)} ${hit(me, 'helpy')}`);
  },
  press(me, tagName) {
    if (tagName !== 'helpy' || !me.spot) return;
    me.spot = null;
    me.t = rand(...helpyWait(me.lv));
    sfx.tone(900, 0.1, { type: 'triangle', vol: 0.15, slide: -500 });
    fended(me);
    dirty = true;
  },
});

// ---------- the Lemonade Clown and the Fruit Punch Clown ----------
// Now and then one of them comes into the office and asks for its drink. Go to CAM 10 (Kitchen), hold
// the right tap until the cup is FULL, then lower the monitor: the clown takes the cup. The right drink
// is a Fazcoin; the wrong drink (or a mixed one) gets you, and so does taking too long. A cup that
// isn't full yet isn't handed over. Neither clown can be mimicked.
const clownWait = lv => [byLevel(lv, 50, 22), byLevel(lv, 75, 35)];
const clownTime = lv => byLevel(lv, 25, 15);    // seconds to bring the drink
// Which drink each clown wants (the names of the taps in DRINKS, art.js).
const CLOWN_DRINK = { lem: 'lemonade', fru: 'punch' };
const CLOWN_APART = 6;   // seconds: see clownUpdate()
// Where each one waits in the office (kept apart: lemonade on the floor at the bottom left, punch on the
// right end of the desk). These are the spots that hide the fewest other characters; the office is
// crowded on big nights. (They were [9, 1] and [9, 27], over Jack-O Bonnie and Chica's cupcakes.)
const CLOWN_SPOTS = { lem: [13, 0], fru: [10, 28] };
const CLOWN_ASK = {
  lem: ['A glass of lemonade, please! Nice and sour!', 'Lemonade time! Fill me up!', 'I\'m thirsty! Lemonade, quick quick!'],
  fru: ['Fruit punch, please! The red one!', 'Punch! I want punch! Fill the cup!', 'One fruit punch for me, thank you!'],
};
const CLOWN_HURRY = { lem: 'Still waiting for that lemonade...', fru: 'Where is my fruit punch?!' };
// Their drawings, checked against the official designs (2026-12-22, on request). The Fruit Punch Clown:
// red curly hair, an orange hat with a flower on top, and a body that IS a fruit punch dispenser, with an
// orange tap and a purple valve. The Lemonade Clown (from the owner's picture): orange curly hair, a small
// purple hat with a pink ball on top, a white face with a red nose and a big red grin, and a body that's
// a big bowl of lemonade in a purple-and-orange striped tub. Small office drawings (3 lines by 5, to fit
// the crowded office), then the jumpscares.
const CLOWN_OFFICE = {
  fru: accent(art(String.raw`
 _*_
@(o)@
 [=]`), String.raw`
 opo
 www
  o`),
  lem: accent(art(String.raw`
 _o_
@(o)@
 (~)`), String.raw`
 vpv
owwwo
 vyv`),
};
const CLOWN_SCARE = {
  fru: accent(art(String.raw`
          .-*-.
        _/_____\_
   @@@ (  O   O  ) @@@
  @@@@ |    ^    | @@@@
   @@   \ \___/ /   @@
         '-----'
        .=======.
        | PUNCH |
        |  [o]  |
        '==|v|=='`), String.raw`
          oopoo
        ooooooooo
          w   w
            r




           ooo
            v`),
  lem: accent(art(String.raw`
           _o_
         _(___)_
   @@@  (  O   O  )  @@@
  @@@@  |   (@)   |  @@@@
   @@    \ \VVV/ /    @@
          '-----'
     .---------------.
     |~~~~~~~~~~~~~~~|
     \|||||||*|||||||/
      '-------------'`), String.raw`
           vpv
         vvvvvvv
   ooo               ooo
  oooo      rrr      oooo
   oo      r   r      oo

     vvvvvvvvvvvvvvvvv
     vyyyyyyyyyyyyyyyv
     vvovovovrovovovov
      vvvvvvvvvvvvvvv`),
};

function clownInit(me) {
  me.want = false;
  me.t = rand(...clownWait(me.lv)) * 0.7;   // the first visit comes a little sooner
}
function clownUpdate(me, dt) {
  if (!me.want) {
    me.t -= dt * G.pace;
    if (me.t > 0) return;
    // The two clowns never ask at once: while the other one is still waiting for its drink, this one
    // comes CLOWN_APART seconds later. (Added in the tuning round: two orders at the same moment, each
    // needing a trip to the Kitchen, were too much on busy nights.)
    if (live().some(o => o !== me && CLOWN_DRINK[o.id] && o.want)) { me.t = CLOWN_APART; return; }
    me.want = true;
    me.since = G.real;          // when it started waiting (the first one waiting takes a wrong cup)
    me.t = clownTime(me.lv);
    me.hurried = false;
    // Its cue: a squeaky honk-honk, then the order.
    sfx.tone(700, 0.12, { type: 'square', vol: 0.12, slide: 300 });
    sfx.tone(700, 0.12, { type: 'square', vol: 0.12, slide: 300, delay: 0.18 });
    psSay(me, pick(CLOWN_ASK[me.id]), me.id === 'lem' ? 800 : 650);
    dirty = true;
    return;
  }
  me.t -= dt;
  if (!me.hurried && me.t < clownTime(me.lv) / 2) {
    me.hurried = true;
    sfx.tone(700, 0.12, { type: 'square', vol: 0.12, slide: 300 });
    psSay(me, CLOWN_HURRY[me.id], me.id === 'lem' ? 800 : 650);
  }
  if (me.t <= 0) lose(me);
}
// The monitor went down: hand a FULL cup to a waiting clown. (Both clowns get this call, but whichever
// takes the cup empties it, so the other one finds nothing to take.)
function clownCamDown(me) {
  if (!me.want || G.cup.fill < 100) return;
  const waiting = live().filter(o => CLOWN_DRINK[o.id] && o.want).sort((a, b) => a.since - b.since);
  // The clown the drink is right for takes it; if it's right for nobody, the first one waiting does.
  const taker = waiting.find(o => CLOWN_DRINK[o.id] === G.cup.liquid) || waiting[0];
  if (taker !== me) return;
  const right = CLOWN_DRINK[me.id] === G.cup.liquid;
  emptyCup();
  if (!right) { lose(me); return; }
  me.want = false;
  me.t = rand(...clownWait(me.lv));
  // A happy slurp.
  sfx.noise(0.3, { vol: 0.2, freq: 900 });
  sfx.tone(500, 0.2, { type: 'sine', vol: 0.15, slide: 300, delay: 0.3 });
  psSay(me, 'Ahh, delicious! Thank you!', me.id === 'lem' ? 800 : 650);
  fended(me);
}
// The clowns' rows for the Stats view of the info box.
const clownStats = (lv, drink) => [
  ['Drink', drink],
  ['Time between visits', secsRange(clownWait(lv))],
  ['Time to bring a full cup', secs(clownTime(lv))],
  ['The other clown', `never asks at the same time (comes ${secs(CLOWN_APART)} later)`],
];
function clownOffice(me, g) {
  if (!me.want) return;
  const [r, c] = CLOWN_SPOTS[me.id];
  sprite(g, r, c, look(me, me.def.art.office), charCls(me));
}

defChar({
  id: 'lem', name: 'Lemonade Clown', game: 'Pizzeria Simulator', color: '#f4f1ff',
  stats: lv => clownStats(lv, 'lemonade (the LEMON tap)'),
  icon: [' _o_ ', '@(o)@', ' (~) '], iconAccent: [' vpv', 'owwwo', ' vyv'],
  where: 'In your office, then CAM 10',
  desc: 'Comes into your office and asks for lemonade. Go to CAM 10 (Kitchen), hold the LEMON tap until the cup is full, then lower the monitor to hand it over. The wrong drink, or taking too long, and the clown gets you.',
  line: 'That was NOT lemonade.',
  mimic: false,
  layer: 2,
  art: { office: CLOWN_OFFICE.lem },
  scare: CLOWN_SCARE.lem,
  init: clownInit,
  update: clownUpdate,
  camDown: clownCamDown,
  office: clownOffice,
});
defChar({
  id: 'fru', name: 'Fruit Punch Clown', game: 'Pizzeria Simulator', color: '#ff4a6e',
  stats: lv => clownStats(lv, 'fruit punch (the PUNCH tap)'),
  icon: [' _*_ ', '@(o)@', ' [=] '], iconAccent: [' opo', ' www', '  o'],
  where: 'In your office, then CAM 10',
  desc: 'Comes into your office and asks for fruit punch. Go to CAM 10 (Kitchen), hold the PUNCH tap until the cup is full, then lower the monitor to hand it over. The wrong drink, or taking too long, and the clown gets you.',
  line: 'You call THAT a fruit punch?',
  mimic: false,
  layer: 2,
  art: { office: CLOWN_OFFICE.fru },
  scare: CLOWN_SCARE.fru,
  init: clownInit,
  update: clownUpdate,
  camDown: clownCamDown,
  office: clownOffice,
});

// ---------- Candy Cadet ----------
// He sits on the office floor and talks all night (captions). Most of it is harmless chatter, but two
// lines are orders: "It was downright terrible" means shut the RIGHT door, and "He left us" means shut
// the LEFT door, before the time runs out. Shut in time: a Fazcoin. Not in time: he gets you.
// None of the harmless lines contain "left" or "right", so only the two orders do.
const cadetTalk = lv => [byLevel(lv, 10, 6), byLevel(lv, 15, 9)];    // seconds between lines
const cadetOrderOdds = lv => byLevel(lv, 0.15, 0.4);                 // the chance a line is an order
const cadetWindow = lv => reactWindow(lv) + 1.5;                     // a little extra time to read it
const CADET_ORDERS = [
  { text: 'It was downright terrible.', side: 'R' },
  { text: 'He left us.', side: 'L' },
];
const CADET_CHATTER = [
  'Beep boop. Would you like a gumdrop?',
  'Once upon a time there were five little candies.',
  'My wheels are squeaky today.',
  'Sugar levels: optimal.',
  'Have you heard the one about the lollipop?',
  'I count my coins every night. Still seven.',
  'The end. Or is it? Beep.',
  'Peppermint is my favourite. Do not tell the others.',
  'A story for you: the jellybean who could not sleep.',
  'Insert a coin for a sweet surprise.',
  'Bzzt. Sorry, a crumb got in my gears.',
  'Meow. That is a joke. I am a robot.',
];
// His drawing on the office floor. His bright parts keep changing color, so there are three copies of
// the same drawing with different accent masks, and office() cycles through them.
const CADET_ART = ['p c k', 'c k p', 'k p c'].map(cols => {
  const [a, b, d] = cols.split(' ');
  return accent(art(String.raw`
 /\_/\
[o . o]
 |[$]|`), `
 ${a}   ${a}
 ${b}   ${b}
   ${d}`);
});
const CADET_SPOT = [13, 29];   // the floor at the bottom right (was [13, 15], over Nightmare Foxy)
defChar({
  id: 'cad', name: 'Candy Cadet', game: 'Pizzeria Simulator', color: '#ff7fd8',
  stats: lv => [
    ['Time between lines', secsRange(cadetTalk(lv))],
    ['Lines that are orders', pct(cadetOrderOdds(lv))],
    ['Time to shut the door', secs(cadetWindow(lv))],
  ],
  icon: ['/\\_/\\', '[o.o]', '|[$]|'], iconAccent: ['p   p', ' c c', '  k'],
  where: 'Your office floor',
  desc: 'Talks all night (read the captions). Most of it is harmless, but two lines are orders: "It was downright terrible" means shut the RIGHT door, and "He left us" means shut the LEFT door, quickly. Shut it in time for a Fazcoin; too slow, and he gets you.',
  line: 'And that is the end of the story. Your story.',
  mimic: false,
  art: { office: CADET_ART[0] },
  scare: accent(art(String.raw`
       /\         /\
      /  \_______/  \
     |   [O]   [O]   |
     |       ^       |
     |    \_____/    |
      \_____________/
         |  .---.  |
         |  | $ |  |
         |  '---'  |
        (O)-------(O)`), String.raw`
       pp         pp

          c     c




              k

        GGG       GGG`),
  init(me) {
    me.order = null;   // { side, t } while one of his orders is waiting
    me.t = rand(4, 8);
  },
  update(me, dt) {
    if (me.order) {
      if (doorShut(me.order.side)) {
        me.order = null;
        sfx.tone(1047, 0.08, { type: 'square', vol: 0.08 });
        sfx.tone(1319, 0.12, { type: 'square', vol: 0.08, delay: 0.08 });
        fended(me);
        return;
      }
      me.order.t -= dt;
      if (me.order.t <= 0) lose(me);
      return;
    }
    me.t -= dt * G.pace;
    if (me.t > 0) return;
    me.t = rand(...cadetTalk(me.lv));
    if (Math.random() < cadetOrderOdds(me.lv)) {
      const o = pick(CADET_ORDERS);
      me.order = { side: o.side, t: cadetWindow(me.lv), at: G.real };   // at: when he said it
      psSay(me, o.text, 700);
    } else {
      psSay(me, pick(CADET_CHATTER), 700);
    }
  },
  office(me, g, now) {
    sprite(g, CADET_SPOT[0], CADET_SPOT[1], CADET_ART[Math.floor(now / 400) % 3], charCls(me));
  },
});

// ---------- Molten Freddy ----------
// A very fast crawler in the right vent. When he reaches the end he LAUGHS: shut the vent door (R)
// before the reaction window runs out. The vent door sends him back with a bang (and a Fazcoin), and
// the controlled shock works on him as usual. His eyes glint in the vent opening while he waits there.
defChar({
  // Checked against the official design (2026-12-22, on request): a mass of stripped grey wires with
  // Funtime Freddy's melted white faceplates and glowing eyes.
  id: 'mol', name: 'Molten Freddy', game: 'Pizzeria Simulator', color: '#9ea0ab',
  stats: lv => [
    ['Moves through the vent', `a ${pct(lv / 20)} chance every ${secs(CHAR.mol.every)}`],
    ['Time to shut the vent door after his laugh', secs(reactWindow(lv))],
    ['Controlled shock slows and pulls him', 'yes (normal strength)'],
  ],
  icon: ['\\|/\\|/', '(o.O)', '/~|~\\'], iconAccent: ['', 'wbwbw'],
  where: 'Right vent',
  desc: 'Races up the right vent, very fast. When he reaches the end, he laughs: shut the vent door (R) right away. The controlled shock on the VENTS tab also sends him back.',
  line: 'Ha ha ha! Did you hear me coming? You did. You just weren\'t fast enough.',
  sys: 'vent', every: 2, letter: 'F', lure: 0, heat: false, shock: 1,
  scare: accent(art(String.raw`
   \ | /  \ | /   \ | /
  ~~\|/~~~~\|/~~~~\|/~~
   .-'-------------'-.
  /   ~~  _____  ~~   \
 |  ~  ( O )  ( o )  ~ |
 |    ~   \___/    ~   |
 |  ~ |\/\/\/\/\/| ~   |
  \~~ |/\/\/\/\/\| ~~ /
   '~-.___________.-~'
    / /| | | | | |\ \
   ~ ~ ~ ~ ~ ~ ~ ~ ~`), String.raw`



          wwwww
       wwbww  wwbww
          wwwww`),
  init(me) { crawlStart(me); },
  update(me, dt) {
    const arrived = crawl(me, dt);
    if (arrived === 'arrived') {
      // His laugh: a bouncing "ha-ha-ha" going down, from the right.
      [0, 1, 2, 3].forEach(i => {
        sfx.tone(520 - i * 50, 0.13, { type: 'sawtooth', vol: 0.18, slide: -120, delay: 0.25 + i * 0.16, pan: 0.6 });
        sfx.noise(0.1, { vol: 0.1, freq: 1500, delay: 0.25 + i * 0.16, pan: 0.6 });
      });
    }
    ventEnd(me, dt, arrived);
  },
  office(me, g) {
    if (isEnd('vent', me.room) && !G.ventDoor) write(g, VENT_SPOT[0], VENT_SPOT[1] + 1, 'o.O', charCls(me));
  },
});

// ---------- Funtime Chica ----------
// Added on request (2026-12-23): "takes over the shop and increases prices". Every so often she takes
// over the SHOP for FCH_STAY seconds (with a line, so you know): while she runs it, every price is
// fchMarkup() times higher (rounded up). She never attacks, so the only way round her is to buy before
// she comes or wait until she's gone. Her markup uses her REAL level, like Rockstar Bonnie's price:
// 1.05 times at level 1, double at level 20, 2.5 times at X.
const FCH_STAY = 40;
const fchWait = lv => [byLevel(lv, 50, 20), byLevel(lv, 80, 35)];
const fchMarkup = () => Math.round((1 + (levels.fch === LEVEL_X ? 30 : levels.fch || 10) / 20) * 100) / 100;
defChar({
  id: 'fch', name: 'Funtime Chica', game: 'Pizzeria Simulator', color: '#ff8fc8',
  icon: ['[=][=]', '(>v<)', '/|$|\\'], iconAccent: ['kk  kk', ' yyy'],
  where: 'The SHOP',
  desc: 'Every so often she takes over the SHOP for 40 seconds ("My shop now!"). While she runs it, every price goes up: a little at low levels, double at level 20. She never attacks: buy what you need before she comes, or wait until she leaves.',
  // Added on request, 2026-12-25.
  sp: 'She runs the shop all night, so every price is marked up from 12 AM to 6 AM.',
  line: 'Strike a pose! ...and pay up, superstar.',
  stats: () => [
    ['Prices while she runs the shop', `×${fchMarkup()}`],
    ['Takes over the shop for', secs(FCH_STAY)],
    ['Comes back every', secsRange(fchWait(effLevel(levels.fch || 10)))],
  ],
  mimic: false, noCoins: true,
  art: {
    // Behind the shop counter (11 wide): sunglasses pushed up, beak, the cash box.
    shop: accent(art(String.raw`
  [=] [=]
 .-------.
 | >   < |
 |  \v/  |
 '-------'
  /|$$$|\ `), String.raw`
  kkk kkk

   p   p
    yyy`),
  },
  scare: accent(art(String.raw`
      [==]   [==]
     .-----------.
    /  ___   ___  \
   |  ( > ) ( < )  |
   |      ___      |
   |      \v/      |
    \     '-'     /
     '-----------'
      /|  $$$  |\
     / |  $$$  | \ `), String.raw`
      kkkk   kkkk



          yyy
          yyy`),
  init(me) {
    me.shop = false;
    me.t = waitFor(me, ...fchWait(me.lv));
    if (me.sp) me.shop = true;   // SP: she runs the shop from 12 AM to 6 AM
  },
  update(me, dt) {
    if (me.sp) return;
    me.t -= dt * G.pace;
    if (me.t > 0) return;
    me.shop = !me.shop;
    me.t = me.shop ? FCH_STAY : rand(...fchWait(me.lv));
    if (me.shop) {
      psSay(me, 'This is MY shop now! Prices just went up, superstar!', 620);
      sfx.tone(880, 0.12, { type: 'square', vol: 0.1 });
      sfx.tone(1320, 0.18, { type: 'square', vol: 0.1, delay: 0.12 });
    } else note('FUNTIME CHICA LEFT THE SHOP');
    dirty = true;
  },
  removed(me) { me.shop = false; },
  copyEnd(me) { me.shop = false; },   // (an SP Mimic copy leaving the shop)
});

// ---------- Nedd Bear ----------
// (Added on request, 2026-12-26, the owner's design.) Crawls through the right vent (N on the vent map),
// but the vent door doesn't stop him: he backs away from the controlled shock instead. While it winds up,
// he moves away from it (a NEGATIVE `shock`, see crawl() in game.js), even out of the end of the vent.
// So place the shock on his far side, between him and you, or right on him when he's at the end.
const neddWindow = lv => byLevel(lv, 10, 7);   // seconds at the end of the vent before he climbs in
defChar({
  id: 'ned', name: 'Nedd Bear', game: 'Pizzeria Simulator', color: '#c08a5a',
  icon: [' n_n ', '(o.o)', ' (")'], iconAccent: ['', ' r r'],
  where: 'Right vent',
  desc: 'Crawls through the right vent (N on the vent map), and the vent door doesn\'t stop him. He backs away from the controlled shock while it winds up, so place it between him and the end of the vent, or right on him once he\'s at the end, and he goes back the other way. Pushing him out of the end gets you a Fazcoin.',
  line: 'Nedd don\'t like doors. Nedd likes YOU.',
  stats: lv => [
    ['Moves through the vent', `a ${pct(lv / 20)} chance every ${secs(CHAR.ned.every)}`],
    ['Vent door', 'doesn\'t stop him'],
    ['Backs away from the shock', `within ${VSHOCK_SLOW_RANGE} rooms, a ${pct(VSHOCK_PUSH)} chance a second`],
    ['Time at the end before he climbs in', secs(neddWindow(lv))],
  ],
  sys: 'vent', every: 4, letter: 'N', lure: 0, heat: false, shock: -1,
  scare: accent(art(String.raw`
       n_____n
      /       \
     |  O   O  |
     |    v    |
     |  \___/  |
      \_______/
      /|     |\
     (_|_____|_)`), String.raw`

        r   r`),
  init(me) { crawlStart(me); me.growlT = 0; },
  update(me, dt) {
    crawl(me, dt);
    if (!isEnd('vent', me.room)) { me.endT = 0; return; }
    // At the end: a low growl from the right every second or so, and no door can stop him.
    me.growlT -= dt;
    if (me.growlT <= 0) { me.growlT = 1.1; sfx.tone(rand(70, 90), 0.45, { type: 'sawtooth', vol: 0.12, pan: 0.6 }); }
    me.endT += dt;
    if (me.endT > neddWindow(me.lv)) lose(me);
  },
  office(me, g) {
    if (isEnd('vent', me.room)) write(g, VENT_SPOT[0], VENT_SPOT[1] + 1, me.mimic ? 'o_O' : 'o.o', charCls(me));
  },
});
