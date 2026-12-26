/* =====================================================================
   chars-fnaf3-4.js: the characters from Five Nights at Freddy's 3 and 4.

   FNAF 3: Springtrap, Phantom Freddy and Phantom Chica.
   FNAF 4: the Crying Child, Nightmare Freddy, Nightmare Foxy,
           Jack-O Bonnie, Jack-O Chica and Nightmare BB.

   Each one is a defChar({...}) (see the top of game.js for what every
   part means): its looks, its rules, and how it's drawn.

   Most of them live in your OFFICE, so they draw themselves into the
   office grid (36 wide, 16 tall: see OFFICE_ART in art.js) and are
   beaten with the flashlight, the mask or a click. lit('office', r, c)
   in game.js tells us if the flashlight is shining on a row and column.
   ===================================================================== */

// ---------- shared by the ghosts that FORM bit by bit ----------
// A "random" number from 0 to 1 for each spot in a picture, but always the SAME number for the same
// spot. Math.sin of a big messy number jumps around wildly, and keeping only the part after the decimal
// point (x - Math.floor(x)) gives a number from 0 to 1. Because it's worked out from r and c, a spot
// never changes its number, so a ghost fills in steadily instead of flickering.
function formNoise(r, c) {
  const x = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
// Draw only part of a drawing: `amount` 0 shows none of it, 1 shows all of it. Each character of the
// drawing appears once `amount` passes its formNoise number. Under halfway it's drawn in the dim
// color, like a ghost; from halfway on, in `cls` (and its accent colors). Cells that something else
// already colored (the fan, the vent door, the duct, anyone drawn earlier) are left alone, so the
// ghost stays BEHIND them.
function formingSprite(g, r, c, lines, cls, amount) {
  if (amount <= 0) return;
  lines.forEach((line, i) => {
    const row = g[r + i];
    if (!row) return;
    const first = line.search(/\S/), last = line.trimEnd().length - 1;
    if (first < 0) return;
    const mask = (lines.accent && lines.accent[i]) || '';
    for (let k = first; k <= last; k++) {
      const cell = row[c + k];
      if (!cell || cell.cls || formNoise(r + i, c + k) > amount) continue;
      const extra = ACCENT[mask[k]];
      row[c + k] = { ch: line[k], cls: amount < 0.5 ? 'dim' : extra ? `${cls} ${extra}` : cls };
    }
  });
}

// ======================= FNAF 3 =======================

// ---------- Springtrap ----------
// A slow crawler in the RIGHT vent. The controlled shock's wind-up barely slows or pulls him
// (shock: 0.4), so you have to place the shock right on his room. The vent door works as usual.
defChar({
  id: 'spr', name: 'Springtrap', game: 'FNAF 3', color: '#8f9a4e',
  icon: [' |\\ |', '(o#o)', ' |W| '], iconAccent: ['', ' w w'],
  where: 'Right vent',
  desc: 'Crawls slowly through the right vent toward your office. Shut the vent door when he reaches the end, or zap his vent room with the controlled shock. The shock\'s wind-up barely slows him or pulls him in, so aim it right at his room.',
  line: 'I always come back.',
  // The numbers for the Stats info box (lv is the effective level).
  stats: lv => [
    ['Moves through the vent', `a ${pct(lv / 20)} chance every ${secs(CHAR.spr.every)}`],
    ['Moves to reach the vent door', String(VENTS[MAPS.vent.start].dist)],
    ['Time to shut the vent door', secs(reactWindow(lv))],
    ['Shock wind-up slows / pulls him', `${pct(CHAR.spr.shock)} as much as others`],
  ],
  sys: 'vent', letter: 'S', every: 8, lure: 0, heat: false, shock: 0.4,
  scare: accent(art(String.raw`
     |\          /|
     | \        / |
      \ \______/ /
      /          \
     |  (o)  ##   |
     |   ##  (o)  |
     | |\/\/\/\/| |
     | |/\/\/\/\| |
      \__________/
       ||| || |||`), String.raw`




         w   GG
         GG   w`),
  init(me) { crawlStart(me); },
  update(me, dt) {
    const arrived = crawl(me, dt);
    ventEnd(me, dt, arrived);
  },
  // At the end of the vent with the vent door open: his pinprick eyes in the vent opening.
  office(me, g) {
    if (isEnd('vent', me.room) && !G.ventDoor) write(g, VENT_SPOT[0], VENT_SPOT[1] + 1, 'o o', charCls(me) + ' blink');
  },
});

// ---------- Phantom Freddy ----------
// He slowly forms in one of the two office windows. Shining the flashlight on that window makes him
// fade away again (a coin once he's gone). If he forms all the way, he jumpscares you: you live, but
// the fan breaks for PFR_BREAK seconds and the monitor drops. Either way, after a wait he does the
// same at the OTHER window.
const pfrFormTime = lv => byLevel(lv, 14, 8);    // seconds from nothing to fully formed
const pfrWait = lv => [byLevel(lv, 35, 15), byLevel(lv, 50, 24)];   // between visits
const PFR_FADE = 1.2;      // seconds of steady light to fade him from fully formed to nothing
const PFR_BREAK = 10;      // how long the fan stays broken after his jumpscare
defChar({
  id: 'pfr', name: 'Phantom Freddy', game: 'FNAF 3', color: '#a99d74',
  icon: [' [_] ', '(.#.)', ' >=< '], iconAccent: ['', ' w w'],
  where: 'The office windows',
  desc: 'Slowly forms in one of your two office windows, with a faint breath from that side. Shine the flashlight on him until he fades away. If he forms all the way he jumpscares you: you live, but the fan breaks for 10 seconds and the monitor drops. Next time he picks the other window.',
  line: 'Burnt, but never gone.',
  mimic: false,   // (the phantoms and the Crying Child: only SP Mimic copies them, on request, 2026-12-25)
  stats: lv => [
    ['Comes back every', secsRange(pfrWait(lv))],
    ['Forms fully in', secs(pfrFormTime(lv))],
    ['Light to fade him (at most)', secs(PFR_FADE)],
    ['Fan broken after his jumpscare', secs(PFR_BREAK)],
  ],
  art: {
    // Fits a window exactly (6 wide, 3 tall): a burnt top hat, pinprick eyes, a scorched grin.
    office: accent(art(String.raw`
 _[]_
(.  .)
 \vv/`), String.raw`

 w  w`),
  },
  scare: accent(art(String.raw`
        _______
       |  _#   |
     __|_______|__
  .-.             .-.
 ( # )  _______  (   )
  '-'  / #     \  '-'
      |  .   .  |
      |  # ^    |
      |  .___.  |
      |  |v#v|  |
       \ '---' /
        \_____/
          >#<`), String.raw`






         w   w`),
  init(me) {
    me.side = pick(['L', 'R']);
    me.state = 'wait';           // 'wait' or 'form'
    me.t = waitFor(me, 12, 25);
    me.form = 0;                 // how formed he is: 0 = not there, 1 = fully there
    me.warned = false;
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.state = 'form';
      me.form = 0.02;
      me.warned = false;
      // A faint breath from that window's side, and a low note: he's starting to form.
      const pan = sfx.panOf(me.side) * 0.7;
      sfx.noise(1.4, { vol: 0.12, freq: 500, pan });
      sfx.tone(70, 1.6, { type: 'sine', vol: 0.2, slide: -15, pan });
      dirty = true;
      return;
    }
    const [wr, wc] = WINDOW_SPOTS[me.side];
    if (lit('office', wr + 1, wc + 2.5)) {
      me.form -= dt / PFR_FADE;
      if (me.form <= 0) {
        sfx.tone(300, 0.6, { type: 'sine', vol: 0.12, slide: -220, pan: sfx.panOf(me.side) * 0.7 });
        fended(me);
        pfrNext(me);
      }
    } else {
      me.form += dt / pfrFormTime(me.lv);
      // Most of the way there: a crackle of static from his side, a last warning.
      if (me.form >= 0.7 && !me.warned) { me.warned = true; sfx.noise(0.5, { vol: 0.12, freq: 3000, type: 'highpass', pan: sfx.panOf(me.side) * 0.7 }); }
      if (me.form >= 1) {
        miniScare(me);
        breakSys('fan', PFR_BREAK);
        lowerCam();
        note('THE FAN IS BROKEN');
        endCycle(me);
        pfrNext(me);
      }
    }
    dirty = true;
  },
  office(me, g) {
    if (me.state !== 'form') return;
    const [wr, wc] = WINDOW_SPOTS[me.side];
    formingSprite(g, wr, wc, look(me, me.def.art.office), charCls(me), me.form);
  },
});
// Done at one window: wait, then the other one.
function pfrNext(me) {
  me.state = 'wait';
  me.form = 0;
  me.side = otherSide(me.side);
  me.t = rand(...pfrWait(me.lv));
  dirty = true;
}

// ---------- Phantom Chica ----------
// She appears in the office, and 5 shadow cupcakes turn up on 5 different cameras (each camera has one
// fixed hiding spot). Find them all on the cameras and click them in time. If you don't, she jumpscares
// you: you live, but the sound system switches off (no music boxes, no audio lure) until you press
// REBOOT SOUND on the cameras.
// Seconds to find all the cupcakes. (Was 50 to 32: eased to 60 to 40 after the test bot, searching 12
// cameras on busy nights like Springtrapped, kept running out of time.)
const pchTime = lv => byLevel(lv, 60, 40);
const pchWait = lv => [byLevel(lv, 45, 20), byLevel(lv, 65, 32)];
const PCH_CUPS = 5;
// Where the shadow cupcake hides on each camera: [row, column] in the camera picture (it's 3 wide).
// All in rows 1 to 5, because the captions cover the bottom rows, and on cells no other character draws
// on (checked by rendering every camera through whole nights with everyone else on). In the Kitchen it's
// to the right of the DRINK STATION sign, above the cup, since the taps fill the rest.
const PCH_SPOTS = {
  stage: [3, 31], dining: [3, 17], cove: [4, 35], whall: [3, 31], ehall: [2, 29], prize: [3, 30],
  aud: [4, 34], back: [5, 30], parts: [3, 20], kitchen: [2, 35], storage: [4, 26], toy: [3, 31],
};
defChar({
  id: 'pch', name: 'Phantom Chica', game: 'FNAF 3', color: '#b7c48f',
  icon: [' \\|/ ', '(.>.)', ' {V} '], iconAccent: ['', ' w w'],
  where: 'Office, then the cameras',
  desc: 'Appears at the top of your office, and 5 shadow cupcakes {^} hide on 5 different cameras. Find them all on the cameras and click them before time runs out. If you don\'t, she jumpscares you and the sound system switches off (no music boxes, no audio lure) until you press REBOOT SOUND on the cameras.',
  // Each camera has ONE spot for a shadow cupcake (PCH_SPOTS), so a Mimic copy's cupcakes would land
  // right on top of hers (on request, 2026-12-24: "use common sense" about who the Mimic can copy).
  mimic: false,
  line: 'You missed one. You always miss one.',
  stats: lv => [
    ['Comes back every', secsRange(pchWait(lv))],
    ['Shadow cupcakes to find', `${PCH_CUPS}, on different cameras`],
    ['Time to click them all', secs(pchTime(lv))],
    ['If you don\'t', 'the sound system turns off until you reboot it'],
  ],
  art: {
    // Peering down over the poster at the top of the office.
    office: accent(art(String.raw`
   \ | /
  .-----.
 / .   . \
 |  /\   |`), String.raw`


   w   w`),
  },
  scare: accent(art(String.raw`
       \ | /
     .-------.
    /  .   .  \
   |     /\    |
   |    /  \   |
   |    \__/   |
    \  #####  /
     '-------'
     | #E##!# |
     '--------'`), String.raw`


       w   w`),
  init(me) {
    me.state = 'wait';           // 'wait' or 'cups'
    me.t = waitFor(me, 20, 40);
    me.cups = [];                // the cameras that still have a cupcake
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      // Pick 5 different cameras: shuffle a copy of the list and take the first 5 (skipping cameras another
      // Phantom Chica, an SP Mimic copy, already has a cupcake on: each camera has only one spot).
      const busy = G.insts.filter(o => o !== me && o.id === 'pch' && !o.done).flatMap(o => o.cups || []);
      me.cups = CAM_ORDER.filter(r => !busy.includes(r)).sort(() => Math.random() - 0.5).slice(0, PCH_CUPS);
      me.state = 'cups';
      me.t = pchTime(me.lv);
      // A warbling, glitchy hum: she's here.
      for (let i = 0; i < 4; i++) sfx.tone(330 - i * 40, 0.3, { type: 'triangle', vol: 0.12, slide: -60, delay: i * 0.18 });
      sfx.noise(0.8, { vol: 0.1, freq: 2500, type: 'highpass' });
      dirty = true;
      return;
    }
    me.t -= dt;
    if (me.t > 0) return;
    // Too slow: the jumpscare, and the sound system goes off.
    miniScare(me);
    G.soundOff = true;
    G.lure = null;
    note('THE SOUND SYSTEM IS OFF: REBOOT IT ON THE CAMERAS', 3.5);
    pchDone(me);
    endCycle(me);
  },
  office(me, g) { if (me.state === 'cups') sprite(g, 0, 13, look(me, me.def.art.office), charCls(me)); },
  cam(me, room, g) {
    if (me.state !== 'cups' || !me.cups.includes(room)) return;
    const [r, c] = PCH_SPOTS[room];
    write(g, r, c, '{^}', `${charCls(me)} acc-black ${hit(me, 'cup-' + room)}`);
  },
  press(me, tagName) {
    if (me.state !== 'cups' || !tagName.startsWith('cup-')) return;
    const room = tagName.slice(4);
    if (!me.cups.includes(room)) return;
    me.cups = me.cups.filter(x => x !== room);
    sfx.tone(700, 0.1, { type: 'triangle', vol: 0.15, slide: -400 });
    if (!me.cups.length) {
      sfx.tone(220, 0.5, { type: 'sine', vol: 0.15, slide: -150, delay: 0.1 });
      pchDone(me);
      fended(me);
    }
    dirty = true;
  },
  // How many cupcakes are left, and how long you have, at the top of the view.
  overlay(me) {
    if (me.state !== 'cups') return '';
    return `<div class="ring ${charCls(me)}" style="top: 82px">SHADOW CUPCAKES: ${me.cups.length} LEFT · ${Math.ceil(me.t)}s</div>`;
  },
});
function pchDone(me) {
  me.state = 'wait';
  me.cups = [];
  me.t = rand(...pchWait(me.lv));
  dirty = true;
}

// ---------- Phantom Foxy ----------
// Added on request (2026-12-23): "can appear when flipping down the camera, shine him or you will be
// jumpscared and door system will be disabled". Each time you lower the monitor there's a chance he's
// crouching in front of your desk (a crackle of static). Shine the flashlight on him for PFX_SHINE
// seconds before pfxWindow runs out and he fades (a coin). Too slow: he jumpscares you (you live) and
// the doors break for PFX_BREAK seconds (both fly open). He hides during Shadow Bonnie's blackout.
const PFX_WAKE = 0.4;       // each time you lower the monitor: level / 20 times this that he's there
const PFX_SHINE = 0.5;      // seconds of light to make him fade
const PFX_BREAK = 10;       // seconds the doors stay broken after his jumpscare
const pfxWindow = lv => reactWindow(lv) + 0.5;
const pfxRest = lv => [byLevel(lv, 25, 10), byLevel(lv, 40, 18)];   // he can't come back sooner than this
const PFX_SPOT = [11, 20];  // crouched in front of the desk, on the right
const PFX_AIM = [12, 23];   // the middle of him, for the flashlight
defChar({
  id: 'pfx', name: 'Phantom Foxy', game: 'FNAF 3', color: '#b86a4a',
  icon: [' /\\_/\\', '( o .)>', ' /|_|\\'], iconAccent: ['', '  w'],
  where: 'Your office',
  desc: 'Sometimes when you lower the monitor he\'s crouching in front of your desk, with a crackle of static. Shine the flashlight on him quickly until he fades. Too slow, and he jumpscares you: you live, but your doors break for 10 seconds (both fly open).',
  line: 'Yarr... the fire took my ship, not my speed.',
  mimic: false,   // (the phantoms and the Crying Child: only SP Mimic copies them, on request, 2026-12-25)
  stats: lv => [
    ['There when you lower the monitor', `a ${pct(lv / 20 * PFX_WAKE)} chance each time`],
    ['Time to shine him', secs(pfxWindow(lv))],
    ['Light to make him fade', secs(PFX_SHINE)],
    ['Doors broken after his jumpscare', secs(PFX_BREAK)],
  ],
  art: {
    // Burnt and crouching: torn ears, one eye out, his hook.
    office: accent(art(String.raw`
 /\_/\
( o .)>
 /|_|\ `), String.raw`

  w`),
  },
  scare: accent(art(String.raw`
      /\         /\
     /  \_______/  \
    |   .       .   |
    |  (o)     ( )  |
    |       ^       |
     \  /\/\/\/\/  /
      \ \/\/\/\/\ /    _
       '---------'   _| |
          |   |     (_  )
          |###|       ||`), String.raw`



       w`),
  init(me) {
    me.here = false;
    me.restT = waitFor(me, 8, 16);   // he can't turn up until this runs out
    me.left = 0;
    me.shineT = 0;
  },
  camDown(me) {
    if (G.dark || me.here || me.restT > 0 || !chance(me, me.mimic ? 4 : PFX_WAKE)) return;
    me.here = true;
    me.left = pfxWindow(me.lv);
    me.shineT = 0;
    sfx.noise(0.5, { vol: 0.18, freq: 2500, type: 'highpass' });
    sfx.tone(140, 0.5, { type: 'sawtooth', vol: 0.08, slide: -40 });
    dirty = true;
  },
  update(me, dt) {
    if (!me.here) { me.restT -= dt * G.pace; return; }
    if (G.dark) return;   // hiding in the blackout: the clock waits too
    if (lit('office', ...PFX_AIM)) {
      me.shineT += dt;
      if (me.shineT >= PFX_SHINE) {
        me.here = false;
        me.restT = rand(...pfxRest(me.lv));
        sfx.tone(320, 0.5, { type: 'sine', vol: 0.12, slide: -220 });
        fended(me);
        dirty = true;
      }
      return;
    }
    me.shineT = 0;
    me.left -= dt;   // timing YOU, so plain dt
    if (me.left > 0) return;
    me.here = false;
    me.restT = rand(...pfxRest(me.lv));
    miniScare(me);
    breakSys('doors', PFX_BREAK);
    note('THE DOORS ARE BROKEN');
    endCycle(me);
  },
  office(me, g) {
    if (!me.here || G.dark) return;
    formingSprite(g, ...PFX_SPOT, look(me, me.def.art.office), charCls(me), 1 - me.shineT / PFX_SHINE * 0.6);
  },
});

// ---------- Phantom Puppet ----------
// Added on request (2026-12-23): "can appear in any camera, and being on that camera with the Phantom
// Puppet [too long]: jumpscare". Every so often his face drifts onto one camera (not the one you're
// on) with a low hum, and stays there for a while before he fades. Looking at that camera is fine for a
// moment, but staying on it for more than ppuLook seconds in a row gets you a jumpscare (you live), and
// the cameras break for PPU_BREAK seconds. Switching away in time, once you've seen him, earns a coin
// when he fades.
const ppuWait = lv => [byLevel(lv, 30, 12), byLevel(lv, 50, 22)];
const PPU_STAY = 15;        // seconds he stays on his camera
const ppuLook = lv => byLevel(lv, 2.5, 1.2);   // seconds in a row you can look at him
const PPU_BREAK = 10;       // seconds the cameras stay broken after his jumpscare
const PPU_SPOT = [1, 19];   // near the top middle of the camera picture, drawn over the room
defChar({
  id: 'ppu', name: 'Phantom Puppet', game: 'FNAF 3', color: '#d9d2e6', layer: 5,
  icon: ['  ___ ', ' /o o\\', ' |\\_/|'], iconAccent: ['', '  v v'],
  where: 'Any camera',
  desc: 'Every so often his face drifts onto one of the cameras, with a low hum. Don\'t stay on that camera: looking at him for more than a moment gets you a jumpscare (you live), and the cameras break for 10 seconds. Look away in time and you get a coin when he fades.',
  line: 'Look away. Look away. Look away.',
  mimic: false,   // (the phantoms and the Crying Child: only SP Mimic copies them, on request, 2026-12-25)
  stats: lv => [
    ['Comes back every', secsRange(ppuWait(lv))],
    ['Stays on his camera', secs(PPU_STAY)],
    ['You can look at him for', secs(ppuLook(lv))],
    ['Cameras broken after his jumpscare', secs(PPU_BREAK)],
  ],
  art: {
    cam: accent(art(String.raw`
  ____
 /o  o\
 |\__/|
  \__/`), String.raw`

  v  v`),
  },
  scare: accent(art(String.raw`
        ________
      .'        '.
     /  ##    ##  \
    |  #()#  #()#  |
    |   v      v   |
    |   v  __  v   |
     \  .'    '.  /
      '.\______/.'
        |      |
        '------'`), String.raw`


          v    v


    v      v`),
  init(me) {
    me.room = null;              // the camera he's on (null = not out)
    me.t = waitFor(me, ...ppuWait(me.lv));
    me.lookT = 0;
    me.seen = false;
  },
  update(me, dt) {
    if (!me.room) {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.room = pick(CAM_ORDER.filter(r => !(G.cam && r === G.camRoom)));
      me.t = PPU_STAY;
      me.lookT = 0;
      me.seen = false;
      sfx.tone(55, 1.5, { type: 'sine', vol: 0.18, slide: 8 });
      dirty = true;
      return;
    }
    if (viewing(me.room) && G.real >= G.staticUntil) {
      me.seen = true;
      me.lookT += dt;
      if (me.lookT >= ppuLook(me.lv)) {
        miniScare(me);
        breakSys('cams', PPU_BREAK);
        note('THE CAMERAS ARE DOWN');
        ppuGone(me);
        endCycle(me);
      }
      return;
    }
    me.lookT = 0;
    me.t -= dt * G.pace;
    if (me.t <= 0) {
      if (me.seen) fended(me); else endCycle(me);
      ppuGone(me);
    }
  },
  cam(me, room, g) {
    if (me.room === room) sprite(g, ...PPU_SPOT, look(me, me.def.art.cam, 'cam'), charCls(me));
  },
});
function ppuGone(me) {
  me.room = null;
  me.t = rand(...ppuWait(me.lv));
  dirty = true;
}

// ======================= FNAF 4 =======================

// ---------- the Crying Child ----------
// Sometimes when you lower the monitor, he and a piece of cake appear at two random spots in the office.
// Click the cake to pick it up, then click him to give it to him. Too slow and he gets you.
// Seconds to hand over the cake. (Was 8 to 5: eased to 9 to 6 after the test bot ran out of time on
// crowded nights like Nightmares Attack.)
const cryTime = lv => byLevel(lv, 9, 6);
const cryWait = lv => [byLevel(lv, 30, 12), byLevel(lv, 45, 20)];
const CRY_CHANCE = 0.7;         // each time you lower the monitor: level / 20 times this that he appears
// Where he and the cake can turn up: [row, column] of their top left (both are 5 wide).
const CRY_SPOTS = [[1, 9], [1, 23], [6, 5], [6, 21], [13, 13], [13, 24]];
const CRY_HAND = [14, 0];        // the cake "in your hands", at the bottom left of the office
defChar({
  id: 'cry', name: 'Crying Child', game: 'FNAF 4', color: '#9fd3ff',
  icon: [' ___ ', '(;_;)', ' /|\\ '], iconAccent: ['', ' b b'],
  where: 'In your office',
  desc: 'Sometimes when you lower the monitor, he appears in your office with a piece of cake somewhere nearby. Click the cake to pick it up, then click him to give it to him, before he stops crying and gets you.',
  line: 'You were supposed to share.',
  mimic: false,   // (the phantoms and the Crying Child: only SP Mimic copies them, on request, 2026-12-25)
  stats: lv => [
    ['Rests between visits', secsRange(cryWait(lv))],
    ['Then appears when you lower the monitor', `a ${pct(lv / 20 * CRY_CHANCE)} chance each time`],
    ['Time to give him the cake', secs(cryTime(lv))],
  ],
  art: {
    office: accent(art(String.raw`
 ___
(;_;)
 /|\ `), String.raw`

 b b`),
    cake: accent(art(String.raw`
 .i.
[###]`), String.raw`
  y
 ppp`),
  },
  scare: accent(art(String.raw`
        _______
      .'       '.
     /  ;     ;  \
    |   ;     ;   |
    |      _      |
    |    /   \    |
     \   '---'   /
      '._______.'
       /|     |\ `), String.raw`


        b     b
        b     b`),
  init(me) {
    me.state = 'wait';           // 'wait' or 'here'
    me.t = waitFor(me, 15, 30);  // he can only turn up once this runs out
    me.holding = false;          // you picked up the cake
  },
  camDown(me) {
    if (me.state !== 'wait' || me.t > 0) return;
    if (!me.mimic && !chance(me, CRY_CHANCE)) return;
    // Two different spots: one for him, one for the cake.
    // (Skipping spots another Crying Child, an SP Mimic copy, is using.)
    const busy = G.insts.filter(o => o !== me && o.id === 'cry' && o.state === 'here' && !o.done).flatMap(o => [o.at, o.cakeAt]);
    const spots = CRY_SPOTS.filter(s => !busy.includes(s)).sort(() => Math.random() - 0.5);
    me.at = spots[0];
    me.cakeAt = spots[1];
    me.state = 'here';
    me.holding = false;
    me.t = cryTime(me.lv);
    // Sobbing: little wobbly notes sliding down.
    for (let i = 0; i < 3; i++) sfx.tone(620 - i * 30, 0.35, { type: 'sine', vol: 0.12, slide: -160, delay: i * 0.4 });
    dirty = true;
  },
  update(me, dt) {
    if (me.state === 'wait') { me.t -= dt * G.pace; return; }
    me.t -= dt;
    if (me.t <= 0) lose(me);
  },
  office(me, g) {
    if (me.state !== 'here') return;
    sprite(g, ...me.at, look(me, me.def.art.office), `${charCls(me)} ${hit(me, 'child')}`);
    // The cake: where it lies, or glowing in your hands once you've picked it up.
    if (me.holding) sprite(g, ...CRY_HAND, me.def.art.cake, `${charCls(me)} cupcake`);
    else sprite(g, ...me.cakeAt, me.def.art.cake, `${charCls(me)} cupcake ${hit(me, 'cake')}`);
  },
  press(me, tagName) {
    if (me.state !== 'here') return;
    if (tagName === 'cake' && !me.holding) {
      me.holding = true;
      sfx.tone(880, 0.12, { type: 'triangle', vol: 0.15 });
    } else if (tagName === 'child') {
      if (!me.holding) { sfx.deny(); return; }   // he wants the cake first
      sfx.tone(660, 0.15, { type: 'triangle', vol: 0.15 });
      sfx.tone(990, 0.3, { type: 'triangle', vol: 0.15, delay: 0.12 });
      me.state = 'wait';
      me.holding = false;
      me.t = rand(...cryWait(me.lv));
      fended(me);
    }
    dirty = true;
  },
});

// ---------- Nightmare Freddy ----------
// Done the way ASCII Nights does it (on request, 2026-12-22): Freddles (tiny Freddy toys) turn up on the
// front of your desk one at a time. Keep the flashlight on a Freddle for NFR_SHINE seconds to send it off.
// If all three sit on the desk for nfrArrive seconds, Nightmare Freddy himself comes: put the mask on
// within the reaction window, and he NEVER leaves, so keep the mask on for the rest of the night (that's
// the owner's design in ASCII Nights). Taking it off is deadly. So keep those Freddles off the desk!
// (A power-out clears him, as in ASCII Nights. A Mimic copy only brings Freddles once, and if it does
// come in, it leaves after NFR_COPY_HOLD seconds of mask: a copy only gets one attack.)
const nfrGap = lv => byLevel(lv, 24, 9);                      // about this many seconds between new Freddles...
const nfrWait = lv => nfrGap(lv) * rand(0.7, 1.3);           // ...give or take 30%
const nfrArrive = lv => byLevel(lv, 8, 4);                    // all three on the desk this long: he comes
const NFR_SHINE = 0.5;
const NFR_COPY_HOLD = 3;
const NFR_SPOTS = [[11, 11], [11, 17], [11, 23]];             // the left end of each 4-wide Freddle
const NFR_SPOT = [2, 10];                                     // where he looms over everything once he's in
defChar({
  id: 'nfr', name: 'Nightmare Freddy', game: 'FNAF 4', color: '#b35c3a',
  icon: ['@   @', '(0^0)', '|vVv|'], iconAccent: ['', ' o o'],
  where: 'Your desk',
  desc: 'Freddles (oo) turn up on the front of your desk with a little jingle. Shine the flashlight on each one for a moment to send it off. If all three sit there too long, he comes: put the mask on, and he never leaves, so you have to keep the mask on for the rest of the night (no cameras!). Taking it off gets you. Keep those Freddles off the desk!',
  line: 'My little ones were only keeping you company.',
  stats: lv => [
    ['A new Freddle every', secsRange([nfrGap(lv) * 0.7, nfrGap(lv) * 1.3])],
    ['All three on the desk: he comes after', secs(nfrArrive(lv))],
    ['Time to put the mask on', secs(reactWindow(lv))],
    ['Once he\'s in', 'keep the mask on for the rest of the night'],
    ['Light to send a Freddle off', secs(NFR_SHINE)],
  ],
  art: {
    freddle: '(oo)',
    // Looming over everything once he's in your office (ASCII Nights' drawing).
    office: accent(art(String.raw`
(@)         (@)
 \ _________ /
 / /0\   /0\ \
|      ^      |
| |\/\/\/\/\| |
| |/\/\/\/\/| |
 \___________/`), String.raw`


    o     o`),
  },
  scare: accent(art(String.raw`
   (@)               (@)
    \\  ___________  //
     \ /           \ /
      | /0\     /0\ |
      |      ^      |
      | |\/\/\/\/\| |
      | |/\/\/\/\/| |
      |  \_______/  |
       \___________/
         (oo)   (oo)`), String.raw`



         o       o`),
  init(me) {
    me.freddles = [null, null, null];   // each spot: null, or { shine }
    me.t = waitFor(me, 8, 16);
    me.fullT = 0;        // how long all three have sat on the desk
    me.present = false;  // he's in your office
    me.maskT = 0;        // how long the mask has been on since he came (more than 0 = it went on)
    me.deadline = 0;     // the reaction window to put the mask on
  },
  update(me, dt) {
    if (me.present) {
      // A power-out clears him (as in ASCII Nights).
      if (G.powerOut) { me.present = false; me.freddles = [null, null, null]; dirty = true; return; }
      if (G.mask) {
        me.maskT += dt;
        // A Mimic copy only gets one attack: it leaves after a while under the mask.
        if (me.mimic && me.maskT >= NFR_COPY_HOLD) { me.present = false; fended(me); dirty = true; }
      } else if (me.maskT > 0 || G.real >= me.deadline) lose(me);   // took the mask off, or never put it on
      return;
    }
    // The light shooing Freddles away: each one needs its own steady light.
    me.freddles.forEach((f, i) => {
      if (!f) return;
      const [r, c] = NFR_SPOTS[i];
      if (lit('office', r, c + 1.5)) {   // + 1.5: the middle of the 4-wide Freddle
        f.shine += dt;
        if (f.shine >= NFR_SHINE) {
          me.freddles[i] = null;
          sfx.tone(1200, 0.12, { type: 'triangle', vol: 0.12, slide: -900 });
          dirty = true;
          if (me.freddles.every(x => !x)) fended(me);   // the desk is clear
        }
      } else f.shine = 0;
    });
    if (G.over || me.done) return;
    // All three on the desk: he's on his way (a low growl the moment the third one lands is the warning).
    if (me.freddles.every(Boolean)) {
      me.fullT += dt;
      if (me.fullT >= nfrArrive(me.lv)) {
        me.present = true;
        me.fullT = 0;
        me.maskT = 0;
        me.deadline = G.real + reactWindow(me.lv);
        me.freddles = [null, null, null];
        sfx.tone(70, 1.2, { type: 'sawtooth', vol: 0.3, slide: -20 });
        sfx.noise(0.8, { vol: 0.3, freq: 400 });
        dirty = true;
        return;
      }
    } else me.fullT = 0;
    // A Mimic copy only brings one Freddle.
    if (me.mimic && me.brought) return;
    me.t -= dt * G.pace;
    if (me.t > 0) return;
    me.t = nfrWait(me.lv);
    const free = [0, 1, 2].filter(i => !me.freddles[i]);
    if (!free.length) return;
    me.freddles[pick(free)] = { shine: 0 };
    me.brought = true;
    // A little three-note jingle.
    [880, 1046, 932].forEach((f, i) => sfx.tone(f, 0.08, { type: 'triangle', vol: 0.12, slide: -100, delay: i * 0.08 }));
    // The third one: a low growl, because he's on his way.
    if (me.freddles.every(Boolean)) sfx.tone(140, 0.5, { type: 'sawtooth', vol: 0.15, slide: -50, delay: 0.3 });
    dirty = true;
  },
  office(me, g) {
    if (me.present) { sprite(g, ...NFR_SPOT, look(me, me.def.art.office), charCls(me)); return; }
    const full = me.freddles.every(Boolean);
    me.freddles.forEach((f, i) => {
      if (!f) return;
      const [r, c] = NFR_SPOTS[i];
      const text = me.mimic ? '(oO)' : me.def.art.freddle;   // a Mimic copy's Freddle has odd eyes
      write(g, r, c, text, charCls(me) + (full ? ' blink' : ''));   // all three blink: he's coming
    });
  },
});

// ---------- Nightmare Foxy ----------
// He walks to the doors in turn: left, then right, then left... He's never seen on the cameras or in
// the doorway; his footsteps (louder and further to that side as he gets closer) are the only warning.
// When he arrives, shut that door and keep it shut until the BONK (a coin). If you're too slow, or open
// it before the BONK, he gets into your office and stays there for the rest of the night, creeping
// closer. Shining the flashlight on him pushes him back; let him get too close and he gets you.
const NFX_STEPS = 4;       // footsteps from far away to the doorway
const NFX_EVERY = 6;       // seconds between move chances on the way
const NFX_CREEP = 5;       // inside: seconds between chances to creep closer
const NFX_PUSH = 0.8;      // inside: seconds of steady light to push him back one stage
// Inside your office, stage by stage (the same drawings as ASCII Nights): which drawing, its top-left
// [row, column], and `aim`, the middle of the drawing (where the flashlight has to be).
const NFX_NEAR = {
  1: { lines: art(String.raw`
/\_/\
(o o)
 vvv`), at: [12, 16], aim: [13, 18] },
  2: { lines: art(String.raw`
 /\_/\
( O O )
 \VVV/
 /   \ `), at: [10, 15], aim: [11.5, 18] },
  3: { lines: art(String.raw`
  /\     /\
 /  \___/  \
|  (O) (O)  |
|   VVVVV   |
 \  ^^^^^  /
  '-------'`), at: [8, 12], aim: [10.5, 18] },
};
NFX_NEAR[1].lines.accent = ['', ' o o'];
NFX_NEAR[2].lines.accent = ['', '  o o'];
NFX_NEAR[3].lines.accent = ['', '', '    o   o'];
defChar({
  id: 'nfx', name: 'Nightmare Foxy', game: 'FNAF 4', color: '#d1304a',
  icon: ['/\\_/\\', '(O O)', 'J VVV'], iconAccent: ['', ' o o'],
  where: 'Left door, then right, then left...',
  desc: 'Walks to the doors in turn: left, right, left... He can\'t be seen on the cameras or in the doorway, so listen for his footsteps. When they reach a door, shut it and keep it shut until the BONK. If he gets in, he stays in your office all night, creeping closer: keep shining the flashlight on him to push him back.',
  line: 'You heard me coming. You just didn\'t listen.',
  stats: lv => [
    ['Footsteps to a door', `${NFX_STEPS}, a ${pct(lv / 20)} chance every ${secs(NFX_EVERY)}`],
    ['Time to shut the door', secs(reactWindow(lv))],
    ['Inside: creeps closer', `a ${pct(lv / 20)} chance every ${secs(NFX_CREEP)}`],
    ['Light to push him back a step', secs(NFX_PUSH)],
  ],
  mimic: false,
  scare: accent(art(String.raw`
   /\               /\
  /  \_____________/  \
 |   ___       ___     |
 |  (_O_)     (_O_)    |
 |         ^           |
 |  VVVVVVVVVVVVVVVVV  |
 |  ^^^^^^^^^^^^^^^^^  |
J \___________________/`), String.raw`



      o         o`),
  init(me) {
    me.side = 'L';           // he always starts with the left door
    me.step = 0;             // footsteps taken (NFX_STEPS = in the doorway)
    me.moveT = 0;
    me.doorT = 0;            // how long he's stood in the open doorway
    me.bonkT = 0;            // how long the door has been shut on him
    me.inside = false;
    me.stage = 0;            // inside: 1 far ... 3 very close
    me.creepT = 0;
    me.pushT = 0;
  },
  update(me, dt) {
    if (me.inside) {
      const S = NFX_NEAR[me.stage];
      if (lit('office', ...S.aim)) {
        me.pushT += dt;
        if (me.pushT >= NFX_PUSH) {
          me.pushT = 0;
          if (me.stage > 1) {
            me.stage--;
            nfxShove();
            dirty = true;
          }
        }
      } else me.pushT = 0;
      me.creepT -= dt * G.pace;
      if (me.creepT > 0) return;
      me.creepT = NFX_CREEP * rand(0.8, 1.2);
      if (!chance(me)) return;
      me.stage++;
      dirty = true;
      if (me.stage > 3) { lose(me); return; }
      // A scrape across the floor: he's a step closer.
      sfx.noise(0.35, { vol: 0.3, freq: 900 });
      sfx.tone(90, 0.3, { type: 'sawtooth', vol: 0.12, slide: -30 });
      return;
    }
    if (me.step < NFX_STEPS) {
      me.moveT += dt * G.pace;
      if (me.moveT < NFX_EVERY) return;
      me.moveT = 0;
      if (!chance(me)) return;
      me.step++;
      sfx.step(me.step / NFX_STEPS, me.side, 65);
      me.doorT = 0;
      me.bonkT = 0;
      return;
    }
    // In the doorway (unseen): shut the door within the reaction window and keep it shut until the BONK.
    if (doorShut(me.side)) {
      me.bonkT += dt;
      if (me.bonkT >= BONK_DELAY) {
        sfx.bonk(me.side);
        fended(me);
        me.side = otherSide(me.side);   // next time, the other door
        me.step = 0;
        me.moveT = 0;
      }
      return;
    }
    me.doorT += dt;
    if (me.bonkT > 0 || me.doorT > reactWindow(me.lv)) nfxGetsIn(me);
  },
  office(me, g) {
    if (!me.inside) return;
    const S = NFX_NEAR[Math.min(3, me.stage)];
    sprite(g, ...S.at, S.lines, charCls(me) + (me.pushT > 0 ? ' blink' : ''));
  },
});
// Too slow at the door: he's inside now, and stays for the rest of the night.
function nfxGetsIn(me) {
  me.inside = true;
  me.stage = 1;
  me.creepT = NFX_CREEP;
  me.pushT = 0;
  // A soft, heavy thud: he slipped in.
  sfx.tone(55, 0.3, { type: 'sine', vol: 0.5, slide: -15 });
  sfx.noise(0.2, { vol: 0.25, freq: 300 });
  dirty = true;
}
// Pushed back by the light: a shove and a growl.
function nfxShove() {
  sfx.noise(0.2, { vol: 0.3, freq: 700 });
  sfx.tone(140, 0.2, { type: 'sawtooth', vol: 0.1, slide: -60 });
}

// ---------- Jack-O Bonnie ----------
// He slowly forms in your office, faster the hotter it is. When he's more than halfway there, menacing
// low music plays, louder and quicker the closer he is. With the mask on he fades away again (a coin
// once he's gone). If he forms all the way, he gets you.
const jobFormTime = lv => byLevel(lv, 55, 32);   // seconds to form fully at medium heat
const jobWait = lv => [byLevel(lv, 35, 15), byLevel(lv, 55, 25)];
const JOB_FADE = 3;        // seconds of mask to fade him from fully formed to nothing
const JOB_SPOT = [6, 1];   // standing on the left of the office, in front of the desk (behind the duct)
// His music: four low notes, round and round.
const JOB_TUNE = [55, 65.4, 58.3, 49];
defChar({
  id: 'job', name: 'Jack-O Bonnie', game: 'FNAF 4', color: '#ff7a1a',
  icon: ['/\\ /\\', '(^ ^)', ' VVV '], iconAccent: ['', ' y y', ' yyy'],
  where: 'In your office',
  desc: 'Slowly forms on the left of your office, faster the hotter it is. Once he\'s more than halfway there, menacing music plays. Put the mask on and keep it on: he fades away. If he forms all the way, he gets you.',
  line: 'You let it get far too warm in here.',
  stats: lv => [
    ['Comes back every', secsRange(jobWait(lv))],
    // His speed is 0.5 (cold) to 2 (hot) times the usual, as in update() below.
    ['Forms fully in', `${secs(jobFormTime(lv) / 2)} (hot) to ${secs(jobFormTime(lv) / 0.5)} (cold)`],
    ['Mask to fade him (at most)', secs(JOB_FADE)],
  ],
  mimic: false,
  layer: -1,
  art: {
    // 7 lines tall (rows 6 to 12 at JOB_SPOT), so he stays above Nightmare BB and the Lemonade Clown on
    // the floor.
    office: accent(art(String.raw`
 /\   /\
 | |_| |
/       \
| /\ /\ |
|  ___  |
| |VVV| |
 \_____/`), String.raw`



  yy yy

  yyyyy`),
  },
  scare: accent(art(String.raw`
     /\         /\
    /  \       /  \
    |   \_____/   |
    /             \
   |   /\     /\   |
   |  /__\   /__\  |
   |               |
   |  |\/\/\/\/\|  |
   |  |/\/\/\/\/|  |
    \_____________/`), String.raw`




       yy     yy
      yyyy   yyyy

       yyyyyyyyy
       yyyyyyyyy`),
  init(me) {
    me.state = 'wait';           // 'wait' or 'form'
    me.t = rand(15, 35);
    me.form = 0;
    me.musicT = 0;
    me.note = 0;
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t <= 0) { me.state = 'form'; me.form = 0; dirty = true; }
      return;
    }
    if (G.mask) {
      me.form -= dt / JOB_FADE;
      if (me.form <= 0) {
        sfx.tone(200, 0.6, { type: 'sine', vol: 0.12, slide: -150 });
        me.state = 'wait';
        me.form = 0;
        me.t = rand(...jobWait(me.lv));
        fended(me);
        dirty = true;
        return;
      }
    } else {
      // Hot: up to twice as fast. Cold: half as fast.
      me.form += dt / jobFormTime(me.lv) * (0.5 + 1.5 * heatFrac());
      if (me.form >= 1) { lose(me); return; }
    }
    // The music, once he's over halfway: louder and quicker the closer he is.
    if (me.form > 0.5) {
      me.musicT -= dt;
      if (me.musicT <= 0) {
        const near = (me.form - 0.5) / 0.5;
        me.musicT = 0.7 - 0.3 * near;
        const f = JOB_TUNE[me.note++ % JOB_TUNE.length];
        sfx.tone(f, 0.6, { type: 'sawtooth', vol: 0.05 + 0.15 * near });
        sfx.tone(f * 2, 0.4, { type: 'triangle', vol: 0.03 + 0.06 * near });
      }
    }
    dirty = true;
  },
  office(me, g) {
    if (me.state === 'form') formingSprite(g, ...JOB_SPOT, look(me, me.def.art.office), charCls(me), me.form);
  },
});

// ---------- Jack-O Chica ----------
// Every so often she visits your office, silently (no sound at all), and fog rolls in for the whole
// visit. Shining the flashlight clears the fog wherever it shines. Each visit has an INVISIBLE timer
// (jocStay; on request, 2026-12-25: "if the office isn't covered by fog when an invisible timer stops
// you're good to go, but if the screen is fogged up at any time before that you die"): if the office
// fills up with fog before it runs out, she gets you; if not, she leaves, the fog goes with her, and
// that's a coin. The fog is only in the office, not on the cameras.
// (Before, the fog rolled in for 12 to 18 s and then stayed until you had cleared every patch.)
// Seconds a visit lasts (the invisible timer). Uncleared fog fills the office in about 31 s at level 1
// and 28 s at level 20 (jocFill), always about 3 s before the visit ends, so at every level you have to
// clear some. (40 to 30 at first: too hard for the test bot even at level 5. Then the fog took up to 37 s,
// longer than the visit: up to level 12 she could never get you, even if you ignored her. Fixed
// 2026-12-26 by the second curve in jocFill, which only changes levels below 15.)
const jocStay = lv => byLevel(lv, 34, 31);
// Fog added per second (1 = a full cell). Below level 15 the second curve is the faster one: it fills the
// office about 3 s before the visit ends, so ignoring her always gets you; from 15 up the first is faster.
const jocFill = lv => 1 / Math.min(byLevel(lv, 55, 30), byLevel(lv, 44, 34));
const jocWait = lv => [byLevel(lv, 45, 20), byLevel(lv, 65, 32)];
const JOC_CLEAR = 2.5;     // fog cleared per second where the flashlight shines
const JOC_FULL = 0.8;      // she gets you when the office is this full on average
const JOC_SHOW = 0.2;      // fog thinner than this isn't drawn (and counts as cleared)
defChar({
  id: 'joc', name: 'Jack-O Chica', game: 'FNAF 4', color: '#ffae2b',
  icon: [' \\|/ ', '(^>^)', '{VVV}'], iconAccent: ['', ' yoy', ' yyy'],
  where: 'Fog in your office',
  desc: 'Every so often she visits your office, and fog silently rolls in the whole time (it doesn\'t show on the cameras). Sweep the flashlight over it to thin it out. She stays for a while (there\'s no countdown on screen): if the office never fills up with fog before she leaves, the fog goes with her and you get a coin. If it fills up first, she gets you.',
  line: 'It was warm and cozy in the fog.',
  stats: lv => [
    ['Visits every', secsRange(jocWait(lv))],
    ['Each visit lasts (no countdown shown)', secs(jocStay(lv))],
    // Cells fill at about 1.2 times jocFill on average (see me.speed in init).
    ['Uncleared, the office fills up in', `about ${secs(JOC_FULL / (jocFill(lv) * 1.2))}`],
  ],
  layer: 40,      // the fog is drawn over everyone else
  scare: accent(art(String.raw`
         \ | /
       .-------.
      / /\   /\ \
     |  ''   ''  |
     |     /\    |
     |     \/    |
      \ VVVVVVV /
       '-------'
     |LET'S EAT!!|
     '-----------'`), String.raw`


        yy   yy
        yy   yy
           oo
           oo
        yyyyyyy`),
  init(me) {
    me.state = 'wait';           // 'wait' or 'roll' (she's visiting: the fog is rolling in)
    me.t = waitFor(me, 15, 35);  // (while rolling: the invisible timer, seconds left of her visit)
    me.fog = [];                 // how thick the fog is in each office cell, 0 to 1
    me.speed = [];               // each cell fills at its own speed, so the fog comes in patches
    for (let r = 0; r < OFFICE_H; r++) {
      me.fog.push(new Array(OFFICE_W).fill(0));
      me.speed.push(Array.from({ length: OFFICE_W }, () => 0.4 + r / OFFICE_H + Math.random() * 0.6));   // thicker near the floor
    }
    me.foggy = false;            // is any fog showing?
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t <= 0) { me.state = 'roll'; me.t = jocStay(me.lv); }
      return;
    }
    // She's visiting. The invisible timer runs out: she leaves, the fog goes with her, and that's a coin
    // (and a Mimic copy's one attack is over).
    me.t -= dt;   // timing YOU, so plain dt
    if (me.t <= 0) {
      me.state = 'wait';
      me.t = rand(...jocWait(me.lv));
      for (const row of me.fog) row.fill(0);
      me.foggy = false;
      fended(me);
      dirty = true;
      return;
    }
    const fill = jocFill(me.lv) * dt;
    let total = 0;
    me.foggy = false;
    for (let r = 0; r < OFFICE_H; r++) for (let c = 0; c < OFFICE_W; c++) {
      let f = me.fog[r][c] + fill * me.speed[r][c];
      if (f > 0 && lit('office', r, c)) f -= JOC_CLEAR * dt;
      f = clamp(f, 0, 1);
      me.fog[r][c] = f;
      total += f;
      if (f >= JOC_SHOW) me.foggy = true;
    }
    // The office has filled up with fog before her visit ended: she gets you.
    if (total / (OFFICE_W * OFFICE_H) >= JOC_FULL) { lose(me); return; }
    dirty = true;
  },
  office(me, g) {
    let total = 0;
    for (let r = 0; r < OFFICE_H; r++) for (let c = 0; c < OFFICE_W; c++) {
      const f = me.fog[r][c];
      total += f;
      if (f < JOC_SHOW || !g[r] || !g[r][c]) continue;
      // Thicker fog, denser characters. Anything clickable under it stays clickable (its "hit" classes
      // are kept), it's just hidden.
      const ch = f < 0.4 ? '.' : f < 0.6 ? ':' : f < 0.8 ? '%' : '#';
      const keep = (g[r][c].cls.match(/hit h-\S+/) || [''])[0];
      g[r][c] = { ch, cls: (f < 0.6 ? 'dim' : 'acc-grey') + (keep ? ' ' + keep : '') };
    }
    // Thick fog: her glowing eyes show through it.
    if (total / (OFFICE_W * OFFICE_H) >= JOC_FULL * 0.6) write(g, 7, 15, 'O     O', charCls(me) + ' acc-yellow');
  },
});

// ---------- Nightmare BB ----------
// He sits asleep on the office floor all night. When you lower the monitor, there's a chance he wakes
// up (a giggle). Shine the flashlight on him before you raise the monitor again, and he goes back to
// sleep (a coin). Raise it while he's awake and he gets you. But shining on him while he's ASLEEP for
// more than a moment (NBB_DOZE seconds: he grumbles at once, as a warning) also gets you. During Shadow
// Bonnie's blackout he hides: he isn't drawn, can't wake and can't be shone on.
const NBB_SHINE = 0.3;     // seconds of light to send him back to sleep
const NBB_DOZE = 0.6;      // seconds of light on him ASLEEP before he gets you
const NBB_WAKE = 0.45;     // each time you lower the monitor: level / 20 times this that he wakes
const nbbRest = lv => [byLevel(lv, 20, 8), byLevel(lv, 32, 14)];   // asleep at least this long after
const NBB_SPOT = [13, 5];  // on the floor, left of the desk
const NBB_AIM = [14, 8];   // the middle of him, for the flashlight
defChar({
  id: 'nbb', name: 'Nightmare BB', game: 'FNAF 4', color: '#9a8f86',
  icon: [' _+_ ', '(O O)', '/VVV\\'], iconAccent: ['  r', ' y y'],
  where: 'Your office floor',
  desc: 'Sits asleep on your office floor. Sometimes when you lower the monitor he wakes up with a giggle: shine the flashlight on him before you raise the monitor again. But never shine on him while he\'s asleep (he grumbles as a warning). He hides during Shadow Bonnie\'s blackout.',
  line: 'Shh. I was only resting my eyes.',
  stats: lv => [
    ['Wakes when you lower the monitor', `a ${pct(lv / 20 * NBB_WAKE)} chance each time`],
    ['Sleeps at least', `${secsRange(nbbRest(lv))} after you shine him`],
    ['Light to put him back to sleep', secs(NBB_SHINE)],
    ['Light on him asleep gets you after', secs(NBB_DOZE)],
  ],
  mimic: false,
  art: {
    asleep: accent(art(String.raw`
  _+_
 (- -)
 /vvv\ `), String.raw`
   r`),
    awake: accent(art(String.raw`
  _+_
 (O O)
 /VVV\ `), String.raw`
   r
  y y`),
  },
  scare: accent(art(String.raw`
         _ + _
       .-'###'-.
      /  #####  \
     |  (O) (O)  |
     |     ^     |
     |  VVVVVVV  |
     |  ^^^^^^^  |
      \_________/
       /|#####|\
      / |#####| \ `), String.raw`
           r


         y   y`),
  init(me) {
    me.awake = false;
    me.restT = rand(10, 20);     // he can't wake until this runs out
    me.shineT = 0;               // light on him while awake
    me.dozeT = 0;                // light on him while asleep
  },
  camDown(me) {
    // (NBB_WAKE was 0.6; eased to 0.45 after the test bot struggled on crowded nights.)
    if (G.dark || me.awake || me.restT > 0 || !chance(me, NBB_WAKE)) return;
    me.awake = true;
    me.shineT = 0;
    // A low, warped giggle.
    for (let i = 0; i < 3; i++) sfx.tone(260 - i * 25, 0.12, { type: 'square', vol: 0.12, slide: -60, delay: i * 0.13 });
    dirty = true;
  },
  camUp(me) { if (me.awake && !G.dark) lose(me); },
  update(me, dt) {
    if (!me.awake) me.restT -= dt * G.pace;
    if (G.dark) { me.shineT = me.dozeT = 0; return; }
    if (!lit('office', ...NBB_AIM)) { me.shineT = me.dozeT = 0; return; }
    if (me.awake) {
      me.shineT += dt;
      if (me.shineT >= NBB_SHINE) {
        me.awake = false;
        me.restT = rand(...nbbRest(me.lv));
        sfx.tone(300, 0.4, { type: 'sine', vol: 0.12, slide: -200 });
        fended(me);
        dirty = true;
      }
      return;
    }
    // Asleep and in the light: a grumble straight away (move the light!), then he gets you.
    if (me.dozeT === 0) sfx.tone(80, 0.4, { type: 'sawtooth', vol: 0.18, slide: 20 });
    me.dozeT += dt;
    if (me.dozeT >= NBB_DOZE) lose(me);
  },
  office(me, g) {
    if (G.dark) return;
    sprite(g, ...NBB_SPOT, me.awake ? me.def.art.awake : me.def.art.asleep, charCls(me) + (me.awake ? ' blink' : ''));
  },
});

// ---------- Nightmarionne ----------
// (Added on request, 2026-12-26, the owner's design.) He sits on one of the cameras. Stay on his camera
// for nmaDwell seconds without switching and he moves up a stage; switch away (or lower the monitor)
// before that and nothing happens. Five stages and he gets you. Stages never go back down. He moves to
// another camera every so often (nmaMove), so he can turn up wherever you need to look.
const nmaDwell = lv => byLevel(lv, 5, 2.5);
const nmaMove = lv => [byLevel(lv, 25, 15), byLevel(lv, 40, 25)];
const NMA_STAGES = 5;
const NMA_SPOT = [1, 30];   // his top left on every camera (top right corner, out of everyone's way)
defChar({
  id: 'nma', name: 'Nightmarionne', game: 'FNAF 4', color: '#d8d8e8',
  icon: [' .-. ', '(@ @)', ' |||'], iconAccent: ['', ' r r'],
  where: 'One of the cameras',
  desc: 'Sits on one of the cameras and moves to another now and then. Stay on his camera for a few seconds without switching and he moves up a stage (you hear a low chime); switch away in time and nothing happens. Five stages and he gets you, and his stages never go back down.',
  noCoins: true,
  line: 'You looked for too long.',
  stats: lv => [
    ['Seconds on his camera for a stage', secs(nmaDwell(lv))],
    ['Stages before he gets you', String(NMA_STAGES)],
    ['Moves to another camera every', secsRange(nmaMove(lv))],
  ],
  art: {
    cam: accent(art(String.raw`
 .-.
(@ @)
 \=/
 |||`), String.raw`

 r r`),
  },
  scare: accent(art(String.raw`
        .-----.
       / _   _ \
      | (@) (@) |
      |  \___/  |
       \ |||||/
     /\_\_____/_/\
    /  |  | |  |  \
   /   |  | |  |   \
       |  | |  |`), String.raw`

         r   r`),
  init(me) {
    me.room = pick(CAM_ORDER);
    me.stage = 0;
    me.watch = 0;                       // seconds you've been on his camera this time
    me.moveT = rand(...nmaMove(me.lv));
  },
  update(me, dt) {
    if (viewing(me.room)) {
      me.watch += dt;
      if (me.watch >= nmaDwell(me.lv)) {
        me.watch = 0;
        me.stage++;
        // A low chime, lower with every stage.
        sfx.tone(330 - me.stage * 40, 0.8, { type: 'sine', vol: 0.12 + me.stage * 0.03 });
        sfx.tone(495 - me.stage * 60, 0.8, { type: 'sine', vol: 0.06, delay: 0.05 });
        dirty = true;
        if (me.stage >= NMA_STAGES) { lose(me); return; }
      }
    } else me.watch = 0;
    me.moveT -= dt * G.pace;
    if (me.moveT > 0) return;
    me.moveT = rand(...nmaMove(me.lv));
    // A Mimic copy only does one "visit": once it would move on, it's gone.
    if (me.mimic) { endCycle(me); return; }
    me.room = pick(CAM_ORDER.filter(r => r !== me.room && !(G.cam && r === G.camRoom)));
    me.watch = 0;
    dirty = true;
  },
  cam(me, room, g, now) {
    if (me.room !== room) return;
    sprite(g, ...NMA_SPOT, look(me, me.def.art.cam, 'cam'), charCls(me));
    // His stage under him: * for each one, and the eyes blink red while you're filling the next.
    write(g, NMA_SPOT[0] + 4, NMA_SPOT[1], '*'.repeat(me.stage) + '.'.repeat(NMA_STAGES - me.stage), charCls(me));
    if (me.watch > 0 && Math.floor(now / 250) % 2) write(g, NMA_SPOT[0] + 1, NMA_SPOT[1] + 1, '@ @', 'alert');
  },
});
