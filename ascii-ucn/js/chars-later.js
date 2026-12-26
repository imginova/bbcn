/* =====================================================================
   chars-later.js: the characters from the later games: Special
   Delivery, Security Breach and Secret of the Mimic.

   The Mimic is last: it copies the others (see the bottom of the file).
   ===================================================================== */

// ---------- 8-bit Baby (Special Delivery) ----------
// She sits on one of your systems all night, and that system doesn't work while she's on it. Click her
// (her badge in the strip under the view), then pick another system to move her to. The higher her
// level, the more often she also hops to another system on her own.
// (Default: the Mimic can't copy her, because two of her would fight over the same seat.)
const B8_HOP = lv => [byLevel(lv, 70, 30), byLevel(lv, 100, 45)];   // seconds between her own hops
const B8_MOVE_COOL = 2;   // after you move her, she can't be moved again for this long
// SP (on request, 2026-12-25: "moves quickly but can't be moved by the player"): she hops by herself
// every B8_SP_HOP seconds, onto any system but the doors (the cameras too), and her badge can't move her.
// (She could land on the doors at first, but then nothing stops a door walker and you can't move her: the
// test bot won 0 of 8 nights.)
const B8_SP_HOP = [6, 12];
// The systems she can sit on tonight: the vent controls only on nights with vent crawlers, the heater
// only when there's a heater.
const b8Systems = () => Object.keys(SYSTEMS).filter(s =>
  (s !== 'vents' || crawlersOn('vent')) && (s !== 'heater' || crawlersOn('duct') || isOn('rfr')));
function b8Sit(me, system) {
  G.baby = system;
  switchOff(system);   // whatever used that system switches off (doors fly open, the fan stops...)
  me.picking = false;
  // Her little chiptune hop.
  [523, 784, 1047].forEach((f, i) => sfx.tone(f, 0.07, { type: 'square', vol: 0.08, delay: i * 0.06 }));
  dirty = true;
}
defChar({
  id: 'b8b', name: '8-bit Baby', game: 'Special Delivery', color: '#ff6f9c',
  stats: lv => [['Hops to a new system every', secsRange(B8_HOP(lv))], ['After you move her, she stays put for', secs(B8_MOVE_COOL)]],
  icon: ['(\\/)', '[o o]', ' |=| '], iconAccent: ['rrrr', ' g g'],
  where: 'One of your systems',
  desc: 'Sits on one of your systems all night (the doors, the flashlight, the sound system, the cameras, the vent controls, the heater or the fan), and it won\'t work while she\'s there. Click her badge under the view, then pick another system to move her to. At higher levels she also hops to a new one by herself now and then.',
  sp: 'She hops onto a new system every 6 to 12 seconds (never the doors, but the cameras too), and you can\'t move her at all: work around whatever she\'s sitting on.',
  line: 'Game over! Insert another coin?',
  mimic: false,
  noCoins: true,
  scare: accent(art(String.raw`
   ###          ###
  #####  ____  #####
   ### /      \ ###
      | O    O |
      |   ..   |
      |  \__/  |
       \______/
       [######]
       [##  ##]`), String.raw`
   rrr          rrr
  rrrrr        rrrrr
   rrr          rrr
        g    g`),
  init(me) {
    me.t = rand(...(me.sp ? B8_SP_HOP : B8_HOP(me.lv)));
    me.cool = 0;
    me.picking = false;
    // A copy from SP Mimic (the only Mimic that can copy her): she hops off the system she was on and the
    // copy sits somewhere new; when the copy leaves (copyEnd), she goes back to where she was.
    if (me.mimic) { me.prevSeat = G.baby; b8Sit(me, pick(b8Systems().filter(s => s !== G.baby))); }
  },
  nightStart(me) { b8Sit(me, pick(b8Systems().filter(s => s !== 'cams' && s !== 'doors'))); },
  update(me, dt) {
    me.cool = Math.max(0, me.cool - dt);
    me.t -= dt * G.pace;
    if (me.t > 0) return;
    me.t = rand(...(me.sp ? B8_SP_HOP : B8_HOP(me.lv)));
    b8Sit(me, pick(b8Systems().filter(s => s !== G.baby && !(me.sp && s === 'doors'))));
    note(`8-BIT BABY HOPPED ONTO THE ${SYSTEMS[G.baby].toUpperCase()}`);
  },
  copyEnd(me) {
    const main = G.insts.find(o => o.id === 'b8b' && !o.mimic && !o.done);
    if (main && me.prevSeat) b8Sit(main, me.prevSeat);
  },
  // Her badge sits in the strip UNDER the view (bar), so it never covers anything in the picture (on
  // request, 2026-12-25: it used to sit in the bottom left of the view). The "move her onto..." picker
  // still pops up over the middle of the view (overlay), but only while you're choosing.
  bar(me) {
    if (!G.baby || me.mimic) return '';   // (one badge: a copy doesn't add a second)
    if (me.sp) return `<span class="b8-badge ${charCls(me)}">[o o] SP 8-BIT BABY is on the ${SYSTEMS[G.baby].toUpperCase()} · she can't be moved</span>`;
    return `<button type="button" class="b8-badge ${charCls(me)}" data-uid="${me.uid}" data-tag="open">[o o] 8-BIT BABY is on the ${SYSTEMS[G.baby].toUpperCase()} · move her</button>`;
  },
  overlay(me) {
    if (!G.baby || me.mimic || me.sp || !me.picking) return '';
    const opts = b8Systems().filter(s => s !== G.baby)
      .map(s => `<button type="button" data-uid="${me.uid}" data-tag="to-${s}">${SYSTEMS[s]}</button>`).join('');
    return `<div class="pop ${charCls(me)}"><b>Move 8-bit Baby onto...</b><div class="row">${opts}</div>` +
      `<button type="button" data-uid="${me.uid}" data-tag="close">Cancel</button></div>`;
  },
  press(me, tagName) {
    if (me.sp) { sfx.deny(); return; }   // SP: she can't be moved
    if (tagName === 'open') {
      if (me.cool > 0) { sfx.deny(); return; }
      me.picking = !me.picking;
      sfx.click();
    } else if (tagName === 'close') {
      me.picking = false;
    } else if (tagName.startsWith('to-')) {
      b8Sit(me, tagName.slice(3));
      me.cool = B8_MOVE_COOL;
    }
    dirty = true;
  },
  removed() { G.baby = null; dirty = true; },
});

// ---------- the Flamethrower endo (Special Delivery) ----------
// Now and then he comes in and heats the office up fast. While he's there the fan can't cool it at all;
// it can only slow his heat down to ENDO_FAN_SLOW of it, so keep the fan on until he leaves.
const endoWait = lv => [byLevel(lv, 60, 22), byLevel(lv, 90, 40)];
const endoStay = lv => byLevel(lv, 10, 14);
const endoHeat = lv => byLevel(lv, 4, 8);     // % per second
const ENDO_FAN_SLOW = 0.2;
defChar({
  id: 'fen', name: 'Flamethrower Endo', game: 'Special Delivery', color: '#a07050',
  stats: lv => [['Comes every', secsRange(endoWait(lv))], ['Stays', secs(endoStay(lv))], ['Heat he adds', `${endoHeat(lv).toFixed(1)}% a second (${(endoHeat(lv) * ENDO_FAN_SLOW).toFixed(1)}% with the fan on)`]],
  icon: [' .-. ', '[o o]', '/|=|\\~'], iconAccent: ['', ' b b', '     o'],
  where: 'Your office (the heat)',
  desc: 'Now and then he comes in with his flamethrower and heats the office up fast. While he\'s there the fan can\'t cool it down, only slow the heat until he leaves: keep it on. If it reaches 100% while he\'s there, he gets you.',
  line: 'Is it getting hot in here, or is it just me?',
  noCoins: true,
  scare: accent(art(String.raw`
       .-------.
      |[O_____O]|
      |  =====  |
       '-+-+-+-'
  [#]___|     |____[######>~~~~~~
  [#]   |_____|
        /     \
       /       \ `), String.raw`

        b     b


  GGG                      oooooo
  GGG`),
  init(me) {
    me.here = false;
    me.t = waitFor(me, ...endoWait(me.lv));
    me.crackleT = 0;
  },
  update(me, dt) {
    me.t -= me.here ? dt : dt * G.pace;
    if (!me.here) {
      if (me.t > 0) return;
      me.here = true;
      me.t = endoStay(me.lv);
      sfx.noise(0.9, { vol: 0.6, freq: 1200 });
      sfx.tone(90, 0.9, { type: 'sawtooth', vol: 0.15, slide: 60 });
      dirty = true;
      return;
    }
    // He's here: the fan can't cool, and his flames heat the office.
    G.fanMult = 0;
    const fanOn = G.fan && !sysOff('fan');
    heatUp(endoHeat(me.lv) * (fanOn ? ENDO_FAN_SLOW : 1) * dt);
    if (G.heat >= 100) { lose(me); return; }
    me.crackleT -= dt;
    if (me.crackleT <= 0) { me.crackleT = 0.8; for (let i = 0; i < 4; i++) sfx.noise(0.03, { vol: 0.2, freq: 3000, type: 'highpass', delay: Math.random() * 0.4 }); }
    if (me.t <= 0) {
      me.here = false;
      me.t = rand(...endoWait(me.lv));
      sfx.noise(0.6, { vol: 0.3, freq: 700 });
      endCycle(me);
      dirty = true;
    }
  },
  office(me, g, now) {
    // His flames licking up from the bottom of the office while he's here.
    if (!me.here) return;
    const flames = '^)(^^ (^)^ ^(^) )^( ^^)(^ ^(^ )^^(^ )';
    const shift = Math.floor(now / 90) % 6;
    write(g, 15, 0, (flames + flames).slice(shift, shift + 36), me.mimic ? charCls(me) : 'c-fire');
  },
});

// ---------- Glamrock Freddy (Security Breach) ----------
// Sometimes he starts charging in his pod on CAM 9 (Parts & service), which pulls extra power from the
// building. Shock him there (the SHOCK button) until he stops. (Default: he keeps charging until you do.)
const glamWait = lv => [byLevel(lv, 50, 18), byLevel(lv, 75, 32)];
const GLAM_DRAIN = 0.6;                              // extra % power per second while he charges
const glamShocks = lv => Math.round(byLevel(lv, 2, 4));   // shocks it takes to stop him
defChar({
  id: 'gfr', name: 'Glamrock Freddy', game: 'Security Breach', color: '#d8894a',
  stats: lv => [['Starts charging every', secsRange(glamWait(lv))], ['Extra power he drains', `${GLAM_DRAIN}% a second`], ['Shocks to stop him', glamShocks(lv)]],
  icon: [' [*] ', '(o^o)', ' >Z< '], iconAccent: [' xkx', ' c c', ' rkr'],
  where: 'CAM 9 (your power)',
  desc: 'Sometimes he starts charging in his pod on CAM 9 (Parts & service): you hear a rising electric hum, and your power drops faster. Go to CAM 9 and shock him (X) a few times until he stops.',
  line: 'Sorry, superstar. I needed that power more than you.',
  mimic: false,
  art: {
    pod: accent(art(String.raw`
  [*]
 (o^o)
 />Z<\
 |   |`), String.raw`
  xkx
  c c
  rkr`),
  },
  scare: accent(art(String.raw`
         _[*]_
        |_____|
   .-.  _______  .-.
  ( * )/       \( * )
   '-'|  O   O  |'-'
      |    ^    |
      |  \___/  |
       \_______/
      /  >ZZ<  \
     |  /\/\/\  |`), String.raw`
         kxkxk
        xxxxxxx

    k             k
         c   c



         rkkr
        kkkkkk`),
  init(me) {
    me.charging = false;
    me.t = waitFor(me, ...glamWait(me.lv));
    me.hits = 0;
    me.humT = 0;
  },
  update(me, dt) {
    if (!me.charging) {
      me.t -= dt * G.pace;
      if (me.t <= 0) { me.charging = true; me.hits = 0; note('YOUR POWER IS DRAINING FASTER'); dirty = true; }
      return;
    }
    if (!G.powerOut) drain(GLAM_DRAIN * dt);
    me.humT -= dt;
    if (me.humT <= 0) { me.humT = 2; sfx.tone(110, 1.6, { type: 'sawtooth', vol: 0.1, slide: 220 }); }
  },
  shocked(me, room) {
    if (room !== 'parts' || !me.charging) return;
    me.hits++;
    if (me.hits >= glamShocks(me.lv)) {
      me.charging = false;
      me.t = rand(...glamWait(me.lv));
      sfx.tone(330, 0.5, { type: 'sine', vol: 0.15, slide: -250 });
      fended(me);
    }
    dirty = true;
  },
  cam(me, room, g, now) {
    if (room !== 'parts') return;
    // In his charging pod (the box at the left of CAM 9). While charging, sparks fly around the pod.
    sprite(g, 5, 4, look(me, me.def.art.pod, 'cam'), charCls(me));
    if (me.charging) {
      write(g, 4, 3 + Math.floor(now / 120) % 6, '*', 'zap');
      write(g, 8, 15, `CHARGING ${'|'.repeat(me.hits)}${'.'.repeat(Math.max(0, glamShocks(me.lv) - me.hits))}`, 'alert');
    }
  },
});

// ---------- Sun & Moon (Security Breach) ----------
// The lights dim and Moon creeps toward you through the office in stages. Shine the flashlight on him
// for MOON_SHINE seconds in all: he turns back into Sun and leaves. If he gets all the way to you, he gets you.
const moonWait = lv => [byLevel(lv, 55, 20), byLevel(lv, 80, 36)];
// Seconds between his creeps closer. (Eased twice after the test bot: it was 4 at level 1 and 2.6 at
// level 20, then 5 and 3.6.)
const moonStep = lv => byLevel(lv, 6, 4.4);
const MOON_SHINE = 1;   // (was 1.2 before the test bot)
// Where he is at each stage: [row, column] and which drawing. He starts small at the top of the office.
const MOON_STAGES = [{ at: [0, 15], pose: 'far' }, { at: [1, 14], pose: 'mid' }, { at: [5, 12], pose: 'near' }];
defChar({
  id: 'sun', name: 'Sun & Moon', game: 'Security Breach', color: '#7f93ff',
  stats: lv => [['Comes every', secsRange(moonWait(lv))], ['Creeps closer every', secs(moonStep(lv))], ['Steps until he gets you', MOON_STAGES.length], ['Light to send him off', secs(MOON_SHINE)]],
  // Both of them: Sun's rays on the left, Moon's crescent with his nightcap on the right.
  icon: ['\\|/,o', '-O-(o', "/|\\'-"], iconAccent: ['kkk k', 'kkk r', 'kkk'],
  where: 'Your office',
  desc: 'The lights dim, you hear soft bells, and Moon creeps toward you through the office, closer every few seconds. Shine the flashlight on him until he turns back into Sun and leaves.',
  line: 'Lights out means lights OUT. Naptime!',
  // Checked against the official design (2026-12-22, on request): Moon's head is a crescent moon, half of it
  // black, with two glowing RED eyes, and he wears a nightcap with a pom-pom (no sun rays). Sun's head is
  // a big sun with yellow rays around a smiling face.
  art: {
    // Far away at the top of the office: just his crescent and a glint of red.
    far: accent(art(String.raw`
 (o`), String.raw`
  r`),
    mid: accent(art(String.raw`
 ,-.o
( (oo)
 '-'`), String.raw`
    k
   rr`),
    // Close: the crescent on the left, his face in the hollow with red eyes and a grin, and the nightcap.
    near: accent(art(String.raw`
   ,--.__o
  /  .--'
 |  ( O  O )
 |   \ VVV/
  \   '--'
   '.___.`), String.raw`
         k

      r  r
       www`),
    sun: accent(art(String.raw`
 \ | /
-(^v^)-
 / | \ `), String.raw`
 kkkkk
kkwwwkk
 kkkkk`),
  },
  scare: accent(art(String.raw`
          ___...--o
       .-'    .-'
     .'     .'
    /      /   .--.   .--.
   |      |   ( () ) ( () )
   |      |    '--'   '--'
    \      \   \VVVVVVVVV/
     '.     '.  '-------'
       '-.._  '-.___.-'`), String.raw`
                  k



                rr     rr

                wwwwwwwww`),
  init(me) {
    me.stage = -1;   // -1 = not here
    me.t = waitFor(me, ...moonWait(me.lv));
    me.shine = 0;
    me.sunT = 0;     // he's showing as Sun on his way out
  },
  update(me, dt) {
    if (me.sunT > 0) { me.sunT -= dt; if (me.sunT <= 0) dirty = true; }
    if (me.stage < 0) {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.stage = 0;
      me.t = moonStep(me.lv);
      me.shine = 0;
      [1568, 1319, 1047].forEach((f, i) => sfx.tone(f, 0.4, { type: 'sine', vol: 0.12, delay: i * 0.25 }));
      say(me, pick(['Is somebody still awake?', 'Shhh. It\'s bedtime.', 'Who left the lights on?']), 700);
      dirty = true;
      return;
    }
    // Shining him: he turns back into Sun and leaves.
    const S = MOON_STAGES[me.stage], art0 = me.def.art[S.pose];
    if (lit('office', S.at[0] + art0.length / 2, S.at[1] + artW(art0) / 2, BEAM_C + 1, BEAM_R + 1)) {
      me.shine += dt;
      if (me.shine >= MOON_SHINE) {
        me.stage = -1;
        me.sunT = 1.2;
        me.t = rand(...moonWait(me.lv));
        sfx.tone(523, 0.3, { type: 'triangle', vol: 0.15, slide: 500 });
        fended(me);
        dirty = true;
        return;
      }
    }
    me.t -= dt;
    if (me.t > 0) return;
    me.t = moonStep(me.lv);
    me.stage++;
    dirty = true;
    if (me.stage >= MOON_STAGES.length) { lose(me); return; }
    sfx.tone(196 - me.stage * 30, 0.4, { type: 'triangle', vol: 0.12 + me.stage * 0.06 });
  },
  office(me, g) {
    if (me.sunT > 0) { sprite(g, 1, 14, look(me, me.def.art.sun), me.mimic ? charCls(me) : 'acc-gold'); return; }
    if (me.stage < 0) return;
    // The office goes dim around him: every plain cell fades.
    for (const row of g) for (const cell of row) if (!cell.cls) cell.cls = 'dim';
    const S = MOON_STAGES[me.stage];
    sprite(g, S.at[0], S.at[1], look(me, me.def.art[S.pose]), charCls(me));
  },
});

// ---------- Vanny (Security Breach) ----------
// (Added on request, 2026-12-26, the owner's design; the owner chose "whole night".) She has swapped your
// mask for her own, all night. While you wear it, her meter fills; take it off and it drains at a medium
// speed. If it fills up, she gets you. So every mask job (Golden Freddy, Withered Bonnie, BB, JJ, Jack-O
// Bonnie...) still works, but you have to take the mask off again as soon as you can.
const vanFill = lv => byLevel(lv, 15, 6);   // seconds of wearing it, from empty to full
const VAN_DRAIN = 8;                        // seconds from full to empty with it off
const VAN_COPY = 25;                        // seconds a Mimic copy's mask stays
defChar({
  id: 'van', name: 'Vanny', game: 'Security Breach', color: '#f0f0f0',
  icon: ['(\ /)', '(O.O)', ' )x( '], iconAccent: ['', ' r r', '  r'],
  where: 'Your mask',
  desc: 'She has swapped your mask for her own, all night. While you wear it, her meter (under the view) fills up; take it off and it slowly drains. If it fills up, she gets you. The mask still works on everyone else, so put it on only as long as you need it.',
  noCoins: true,
  line: 'Come here, little bunny...',
  stats: lv => [
    ['Wearing her mask fills the meter in', secs(vanFill(lv))],
    ['Taking it off empties it in', secs(VAN_DRAIN)],
  ],
  scare: accent(art(String.raw`
      (\       /)
       \     //
      .-'-----'-.
     /  O     O  \
    |      x      |
     \   \___/   /
      '-._____.-'
      /  |___|  \
     hee hee hee...`), String.raw`


        r     r
              r`),
  init(me) {
    me.meter = 0;                        // 0 to 1
    me.t = me.mimic ? VAN_COPY : 0;      // a Mimic copy's mask is only there for a while
    me.warnT = 0;
  },
  update(me, dt) {
    if (me.mimic) { me.t -= dt; if (me.t <= 0) { endCycle(me); dirty = true; return; } }
    const before = me.meter;
    me.meter = G.mask ? me.meter + dt / vanFill(me.lv) : Math.max(0, me.meter - dt / VAN_DRAIN);
    if (Math.round(before * 20) !== Math.round(me.meter * 20)) dirty = true;
    // A giggle once it's more than two thirds full, faster as it fills.
    if (me.meter > 0.66 && G.mask) {
      me.warnT -= dt;
      if (me.warnT <= 0) {
        me.warnT = 1.6 - me.meter;
        sfx.tone(rand(700, 900), 0.12, { type: 'triangle', vol: 0.08, slide: 200 });
      }
    }
    if (me.meter >= 1) lose(me);
  },
  bar(me) {
    const n = 20, full = Math.min(n, Math.floor(me.meter * n));
    const cls = me.meter > 0.66 ? ' alert' : '';
    return `<span class="b8-badge ${charCls(me)}${cls}">(\ /) ${me.mimic ? 'THE MIMIC\'S' : 'VANNY\'S'} MASK [${'#'.repeat(full)}${'.'.repeat(n - full)}]</span>`;
  },
});

// ---------- Jackie (Secret of the Mimic) ----------
// Her jack-in-the-box on CAM 12 (Toy room) starts unwinding now and then: her music plays and the crank
// turns backwards. Go to CAM 12 and wind her (W or the Wind button) before she runs down; one wind stops
// it. When the MIMIC copies her, it does something else: it runs at a door, and you have to tell which
// one by the footsteps' sound (left or right speaker) and shut it before it gets in.
const jackieWait = lv => [byLevel(lv, 40, 14), byLevel(lv, 60, 26)];
// Seconds from full to empty while she unwinds. (It was 20 at level 1 and 11 at level 20 before the test bot.)
const jackieTime = lv => byLevel(lv, 24, 15);
const jackieRun = lv => byLevel(lv, 4.5, 3);    // the Mimic's run at a door
defChar({
  id: 'jac', name: 'Jackie', game: 'Secret of the Mimic', color: '#f4f1ff',
  stats: lv => [['Starts unwinding every', secsRange(jackieWait(lv))], ['Time to wind her', secs(jackieTime(lv))], ['The Mimic\'s run at a door', secs(jackieRun(lv))]],
  // Red pigtails around her white face, and her blue box with gold trim.
  icon: ['@.-.@', '(o o)', '[<><]'], iconAccent: ['r   r', '', 'kcbck'],
  where: 'CAM 12 (Toy room)',
  desc: 'Her jack-in-the-box on CAM 12 (Toy room) starts unwinding now and then: you hear her music. Go to CAM 12 and wind her (W or the Wind button) to stop it before she runs down. When the Mimic copies her, it runs at a door instead: listen for which side the running comes from and shut that door before it gets in.',
  line: 'Pop goes the night guard!',
  art: {
    // Her box on the Toy room's table: light blue with a dark blue diamond pattern, gold trim and a big
    // red bow on the lid. When she pops out (checked against the official design, 2026-12-22): a white
    // clown with red curly hair in pigtails and long orange spring-like arms.
    box: accent(art(String.raw`
   _@_
 .-----.
 |<><><|
 |><><>|
 '-----'`), String.raw`
   rrr
 kkkkkkk
 kcbcbck
 kbcbcbk
 kkkkkkk`),
    out: accent(art(String.raw`
 @(o o)@
 ~ \v/ ~
   )))
 .-----.
 |<><><|`), String.raw`
 r     r
 o  r  o
   GGG
 kkkkkkk
 kcbcbck`),
  },
  scare: accent(art(String.raw`
     @@  .-------.  @@
    @@@ /  O   O  \ @@@
     @  |    _    |  @
        \ '-----' /
   ~~~~~ '-------' ~~~~~
          )))))
          (((((
      .-------------.
      |<><><><><><><|
      |><><><><><><>|`), String.raw`
     rr             rr
    rrr    x   x    rrr
     r       r       r

   ooooo           ooooo
          GGGGG
          GGGGG
      kkkkkkkkkkkkkkk
      kcbcbcbcbcbcbck
      kbcbcbcbcbcbcbk`),
  // The Mimic's own jumpscare when it copies her (it has a unique one, on request): it bursts out of a
  // box lid it tore off her.
  mimicScare: accent(art(String.raw`
     .-----------.
   /   _       _   \
  |   (O)     (o)   |
  |   .---------.   |
  |   |VVVVVVVVV|   |
   \  '---------'  /
    '-._|#####|_.-'
   .-----------------.
   |<><><><><><><><><|`), String.raw`


       w       r




   kkkkkkkkkkkkkkkkkkk
   kcbcbcbcbcbcbcbcbck`),
  init(me) {
    if (me.mimic) {   // the Mimic's version: a run at a door
      me.side = pick(['L', 'R']);
      me.run = jackieRun(me.lv);
      me.stepT = 0;
      return;
    }
    me.unwinding = false;
    me.wind = 1;     // 1 = fully wound, 0 = run down
    me.t = rand(...jackieWait(me.lv));
    me.noteT = 0;
    me.popT = 0;
  },
  update(me, dt) {
    if (me.mimic) {
      me.run -= dt;
      me.stepT -= dt;
      if (me.stepT <= 0) { me.stepT = 0.2; sfx.runStep(me.side, 1 - me.run / jackieRun(me.lv), 450); }
      if (me.run <= 0) {
        if (doorShut(me.side)) { sfx.bang(me.side); fended(me); }
        else lose(me);
      }
      return;
    }
    if (me.popT > 0) { me.popT -= dt; if (me.popT <= 0) lose(me); return; }
    if (!me.unwinding) {
      me.t -= dt * G.pace;
      if (me.t <= 0) { me.unwinding = true; me.wind = 1; dirty = true; }
      return;
    }
    me.wind -= dt / jackieTime(me.lv);
    // Her music: a little tune that plays while she unwinds, slowing down as she runs out.
    me.noteT -= dt;
    if (me.noteT <= 0) {
      me.noteT = 0.35 + (1 - me.wind) * 0.4;
      const tune = [784, 988, 1175, 988, 784, 659];
      me.ti = ((me.ti || 0) + 1) % tune.length;
      sfx.tone(tune[me.ti], 0.3, { type: 'triangle', vol: 0.1 });
    }
    if (me.wind <= 0) {
      // POP! A moment later she gets you.
      me.unwinding = false;
      me.popT = 1;
      sfx.noise(0.3, { vol: 0.5, freq: 1500 });
      sfx.tone(300, 0.4, { type: 'square', vol: 0.2, slide: 600 });
      dirty = true;
    }
  },
  wind(me, room) {
    if (me.mimic || room !== 'toy' || !me.unwinding) return false;
    me.unwinding = false;
    me.wind = 1;
    me.t = rand(...jackieWait(me.lv));
    for (let i = 0; i < 3; i++) sfx.tone(2300, 0.025, { vol: 0.06, delay: i * 0.05 });
    fended(me);
    dirty = true;
    return true;
  },
  buttons(me) {
    return !me.mimic && viewing('toy') ? [{ label: 'Wind Jackie <kbd>W</kbd>', tag: 'wind', cls: me.unwinding ? 'alert' : '' }] : [];
  },
  press(me, tagName) { if (tagName === 'wind') windHere(); },
  cam(me, room, g) {
    if (me.mimic || room !== 'toy') return;
    const pose = me.popT > 0 ? me.def.art.out : me.def.art.box;
    sprite(g, 4, 14, look(me, pose, 'cam'), charCls(me));
    if (me.unwinding) write(g, 8, 8, `CRANK ${'|'.repeat(Math.ceil(me.wind * 10)).padEnd(10, '.')}`, me.wind < 0.3 ? 'alert' : 'dim');
  },
});

// ---------- The Mimic ----------
// Every so often it picks someone who's on tonight (and who it CAN copy: mimic is not false) and copies
// them for one attack, at the Mimic's own level. A copy is a second instance of that character with
// me.mimic = true: it follows that character's rules exactly, but it's drawn as the Mimic (see look() in
// game.js), and if it gets you, it's the Mimic's jumpscare and line. With nobody to copy it does nothing.
const mimicGap = lv => [byLevel(lv, 40, 14), byLevel(lv, 55, 22)];   // seconds between copies
const MIMIC_SWITCH = 1.5;   // the switching sound and the name on screen come this long before the copy starts
// SP Mimic (on request, 2026-12-25: "can mimic everyone even if it doesn't make sense, find a way for
// all"): it copies anyone on tonight, even the ones the Mimic normally can't (mimic: false). Some of
// those never end an "attack" on their own (the Puppet's music box, 8-bit Baby, Lolbit...), so an SP
// copy leaves after MIMIC_SP_STAY seconds at most. When a copy leaves that way, the character's
// copyEnd(me) hook (if it has one) tidies up anything the copy changed for everyone: 8-bit Baby goes back
// to her seat, a copied blackout ends, a copied Funtime Chica leaves the shop. Characters that share a
// spot pick a different one for a copy (Phantom Chica's cupcakes, the Crying Child), and Funtime Foxy's
// sign shows the next show of either.
const MIMIC_SP_STAY = 30;
defChar({
  id: 'mim', name: 'The Mimic', game: 'Secret of the Mimic', color: '#b8a98f',
  stats: lv => [['Copies someone every', secsRange(mimicGap(lv))], ['Warning before a copy', secs(MIMIC_SWITCH)], ['Copies at', 'its own level, for one attack']],
  icon: [' ,_, ', '(o_O)', '/|#|\\'], iconAccent: ['', ' w r'],
  where: 'Anyone\'s way in',
  desc: 'Every so often it copies someone who\'s on tonight, for one attack, at its own level: you hear it switch, and the screen says who it\'s copying. It acts exactly like them but looks like the Mimic. With nobody to copy, it does nothing. For a vent character, the vent door or the controlled shock both stop it.',
  sp: `It can copy anyone on tonight, even the ones the Mimic normally can't (the phantoms, the Crying Child, 8-bit Baby, Lolbit, the Puppet...). A copy that hasn't finished its attack leaves after ${MIMIC_SP_STAY} seconds.`,
  line: 'Every voice you heard tonight was mine.',
  mimic: false,
  noCoins: true,
  art: {
    // Drawings in three heights: look() in game.js picks the tallest one that fits where the copied
    // character would have been drawn.
    sizes: [
      accent(art(String.raw`
 ,_,
(o_O)
/|#|\ `), String.raw`

 w r`),
      accent(art(String.raw`
  .---.
 / o O \
|  ===  |
 \_|#|_/
  /|#|\
  ' ' '`), String.raw`

   w r`),
      // (10 wide at most, so it fits in a doorway.)
      accent(art(String.raw`
  .----.
 / O  o \
 | .--. |
 | |VV| |
  \'--'/
  _|##|_
 / |##| \
/  |##|  \
   /  \ `), String.raw`

   w  r`),
    ],
  },
  scare: accent(art(String.raw`
       .-----------.
     /   _       _   \
    |   (O)     (o)   |
    |    '       '    |
    |   .---------.   |
    |   |VVVVVVVVV|   |
    |   |^^^^^^^^^|   |
     \  '---------'  /
      '-._|#####|_.-'
         /|#####|\
        / |#####| \ `), String.raw`


        w       r`),
  init(me) {
    me.state = 'wait';
    me.t = rand(...mimicGap(me.lv)) * 0.6;   // the first copy comes a bit sooner
    me.target = null;
    me.copy = null;
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      // (SP: anyone on tonight but the Mimic itself.)
      const options = CHARS.filter(c => (c.mimic || (me.sp && c.id !== 'mim')) && isOn(c.id));
      if (!options.length) { me.t = 5; return; }   // nobody to copy: it waits
      me.target = pick(options);
      me.state = 'switch';
      me.t = MIMIC_SWITCH;
      note(`THE MIMIC IS COPYING ${me.target.name.toUpperCase()}`, 3);
      // A glitchy switching sound: notes jumping around, then a click.
      for (let i = 0; i < 6; i++) sfx.tone(200 + Math.random() * 900, 0.06, { type: 'square', vol: 0.08, delay: i * 0.07 });
      sfx.noise(0.2, { vol: 0.2, freq: 3000, type: 'highpass', delay: 0.45 });
      return;
    }
    if (me.state === 'switch') {
      me.t -= dt;
      if (me.t > 0) return;
      if (!isOn(me.target.id)) { me.state = 'wait'; me.t = 3; return; }   // taken out meanwhile
      me.copy = spawn(me.target, me.level, { mimic: true });
      me.state = 'copying';
      me.copyT = MIMIC_SP_STAY;
      return;
    }
    // SP: a copy that hasn't finished its attack leaves after MIMIC_SP_STAY seconds (see the top).
    if (me.sp && me.copy && !me.copy.done) {
      me.copyT -= dt;
      if (me.copyT <= 0) {
        if (me.copy.def.copyEnd) me.copy.def.copyEnd(me.copy);
        me.copy.done = true;
        dirty = true;
      }
    }
    // Copying: wait until the copy's one attack is over.
    if (!me.copy || me.copy.done || !G.insts.includes(me.copy)) {
      me.state = 'wait';
      me.copy = null;
      me.t = rand(...mimicGap(me.lv));
    }
  },
  overlay(me) {
    if (me.state === 'wait') return '';
    return `<div class="mimic-tag ${charCls(me)}">MIMIC: ${me.target.name.toUpperCase()}</div>`;
  },
  removed(me) {
    if (!me.copy || me.copy.done) return;
    if (me.copy.def.copyEnd) me.copy.def.copyEnd(me.copy);
    me.copy.done = true;
  },
});

// ---------- The Roller Foods (Secret of the Mimic) ----------
// (Added on request, 2026-12-26, the owner's design.) Six foods in one slot. Each in-game hour a
// different one is on, in a random order, so each turns up once a night:
//   Cupcake        dances in front of one door: shut that door quickly
//   Milkshake      now and then turns the whole picture upside down for a few seconds (harmless)
//   Burger         like UCN's Nightmarionne: turns up in the office; touch him with your pointer and he gets you
//   Fried Chicken  always creeps toward your pointer at half your average pointer speed; bumping into it costs power
//   Fries          turn up in the office: click them in time
//   Soda           drops fall down the office; 5 that touch your pointer and you're done
// SP1 to SP6 keep one of them on all night (in that order); SP7 has all six at once.
// The Mimic can't copy them. The pointer things only count in the office (with the monitor down).
const RLF_FOODS = ['cupcake', 'shake', 'burger', 'chicken', 'fries', 'soda'];
const RLF_NAMES = { cupcake: 'Cupcake', shake: 'Milkshake', burger: 'Burger', chicken: 'Fried Chicken', fries: 'Fries', soda: 'Soda' };
const cupcakeWait = lv => [byLevel(lv, 22, 8), byLevel(lv, 36, 15)];
const shakeWait = lv => [byLevel(lv, 30, 12), byLevel(lv, 45, 20)];
const shakeFlip = lv => byLevel(lv, 4, 8);                // seconds upside down
const burgerWait = lv => [byLevel(lv, 28, 10), byLevel(lv, 45, 18)];
const burgerStay = lv => byLevel(lv, 5, 8);
const BURGER_TOUCH = 0.25;                                // seconds of touching him before he gets you
const chickenCost = lv => byLevel(lv, 1, 4);              // power (%) a bump costs
const CHICKEN_AVG = 5;                                  // the Fried Chicken averages your pointer speed over about this many seconds
const CHICKEN_MIN = 1.5;                                // ...and never creeps slower than this (columns a second)
const CHICKEN_GRACE = 1;                                // seconds after the monitor comes down before it can bump you
const friesWait = lv => [byLevel(lv, 20, 8), byLevel(lv, 32, 15)];
const friesTime = lv => byLevel(lv, 8, 4);
const sodaEvery = lv => byLevel(lv, 2.2, 0.8);            // seconds between drops
const sodaSpeed = lv => byLevel(lv, 2.5, 5);              // rows a second
const SODA_HITS = 5;
const RLF_ART = {
  // The Cupcake's two dance steps.
  cupcake: [art(String.raw`
   _(*)_
  /~~~~~\
 |~~~~~~~|
  \#####/
   \###/
   /   \ `), art(String.raw`
   _(*)_
  /~~~~~\
 |~~~~~~~|
  \#####/
   \###/
    | |`)],
  burger: art(String.raw`
 .-o-o-.
(=======)
 '-----'`),
  chicken: art(String.raw`
 .--.
(####)=o`),
  fries: art(String.raw`
\|/|/
|___|`),
};
defChar({
  id: 'rlf', name: 'Roller Foods', game: 'Secret of the Mimic', color: '#ffb35c',
  mimic: false,
  spCount: 7,
  icon: [' .-. ', '(o o)', '(===)'], iconAccent: ['', '', ' rrr'],
  where: 'Everywhere (a different food each hour)',
  desc: 'Six foods in one, a different one each hour in a random order: the CUPCAKE dances at a door (shut it quickly), the MILKSHAKE flips your screen upside down for a few seconds, the BURGER turns up in the office (don\'t touch him with your pointer), the FRIED CHICKEN always creeps toward your pointer at half the speed you usually move it (bumping into it costs power), the FRIES turn up in the office (click them in time), and the SODA rains drops down the office (5 on your pointer and you\'re done).',
  sp: 'SP1 to SP6: just one food all night (1 Cupcake, 2 Milkshake, 3 Burger, 4 Fried Chicken, 5 Fries, 6 Soda). SP7: all six at once, all night.',
  line: 'Order up!',
  stats: lv => [
    ['Cupcake dances every', `${secsRange(cupcakeWait(lv))} (shut the door in ${secs(reactWindow(lv))})`],
    ['Milkshake flips the screen every', `${secsRange(shakeWait(lv))}, for ${secs(shakeFlip(lv))}`],
    ['Burger turns up every', `${secsRange(burgerWait(lv))}, for ${secs(burgerStay(lv))}`],
    ['A bump into the Fried Chicken costs', `${Math.round(chickenCost(lv) * 10) / 10}% power`],
    ['Fries turn up every', `${secsRange(friesWait(lv))} (click them in ${secs(friesTime(lv))})`],
    ['Soda drops', `one every ${secs(sodaEvery(lv))}, ${SODA_HITS} hits and you're done`],
  ],
  layer: 6,
  scare: accent(art(String.raw`
       .-o-----o-.
     .'  O     O  '.
    (===============)
    (~~~~~~~~~~~~~~~)
    (_______________)
     '-------------'
       ORDER UP!`), String.raw`

         r     r`),
  init(me) {
    // The order the foods come in, one per hour (a shuffle: swap each one with a random earlier one).
    me.order = RLF_FOODS.slice();
    for (let i = me.order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [me.order[i], me.order[j]] = [me.order[j], me.order[i]];
    }
    me.on = [];     // the foods on right now
    me.f = {};      // each food's own state
  },
  update(me, dt) {
    const want = me.sp === 7 ? RLF_FOODS : me.sp ? [RLF_FOODS[me.sp - 1]] : [me.order[Math.min(hourOf(G.t), RLF_FOODS.length - 1)]];
    if (want.join() !== me.on.join()) {
      for (const food of me.on) if (!want.includes(food)) delete me.f[food];
      for (const food of want) if (!me.f[food]) me.f[food] = rlfStart(me, food);
      me.on = want;
      G.flip = false;
      note('ROLLER FOODS: ' + want.map(f => RLF_NAMES[f].toUpperCase()).join(', '), 3);
      [523, 659, 784].forEach((f, i) => sfx.tone(f, 0.1, { type: 'triangle', vol: 0.1, delay: i * 0.1 }));
      dirty = true;
    }
    for (const food of me.on) { RLF_UPDATE[food](me, me.f[food], dt); if (G.over) return; }
  },
  door(me, side, g, now) {
    const F = me.f.cupcake;
    if (F && F.side === side && !doorShut(side)) sprite(g, 5, 2, RLF_ART.cupcake[Math.floor(now / 300) % 2], charCls(me));
  },
  office(me, g) {
    const cls = charCls(me);
    const { burger, chicken, fries, soda } = me.f;
    if (fries && fries.pos) {
      sprite(g, ...fries.pos, RLF_ART.fries, cls + ' cupcake');
      tag(g, ...fries.pos, 2, 5, hit(me, 'fries'));
    }
    if (chicken) sprite(g, Math.round(chicken.r), Math.round(chicken.c), RLF_ART.chicken, cls);
    if (burger && burger.pos) sprite(g, ...burger.pos, RLF_ART.burger, cls);
    if (soda) for (const d of soda.drops) write(g, Math.round(d.r), Math.round(d.c), 'o', 'rlf-soda');
  },
  press(me, tagName) {
    const F = me.f.fries;
    if (tagName !== 'fries' || !F || !F.pos || G.cam) return;
    sfx.tone(700, 0.08, { type: 'square', vol: 0.1, slide: 300 });
    F.pos = null;
    F.t = rand(...friesWait(me.lv));
    fended(me);
    dirty = true;
  },
  bar(me) {
    if (!me.on.length) return '';
    const soda = me.f.soda ? ` · SODA ${me.f.soda.hits}/${SODA_HITS}` : '';
    return `<span class="b8-badge ${charCls(me)}">ROLLER FOODS: ${me.on.map(f => RLF_NAMES[f].toUpperCase()).join(', ')}${soda}</span>`;
  },
  removed(me) { G.flip = false; },
  copyEnd(me) { G.flip = false; },   // (an SP Mimic copy leaving)
});
// A food's state when it comes on.
function rlfStart(me, food) {
  const lv = me.lv;
  if (food === 'cupcake') return { side: null, t: rand(...cupcakeWait(lv)), beatT: 0 };
  if (food === 'shake') return { t: rand(...shakeWait(lv)), until: 0 };
  if (food === 'burger') return { pos: null, t: rand(...burgerWait(lv)), stay: 0, touch: 0 };
  if (food === 'chicken') return { r: 12, c: pick([3, 26]), lastR: null, lastC: null, goalR: 8, goalC: 18, avg: 0, cool: 0 };
  if (food === 'fries') return { pos: null, t: rand(...friesWait(lv)), left: 0 };
  return { drops: [], hits: 0, t: 1 };   // the soda
}
// Is the pointer over the office picture (with the monitor down), within dr rows and dc columns of r, c?
const pointerAt = (r, c, dr, dc) => !G.cam && aim.where === 'office' && Math.abs(aim.r - r) <= dr && Math.abs(aim.c - c) <= dc;
// A random spot in the office for something h rows tall and w wide: [row, column] of its top left.
const rlfSpot = (h, w) => [Math.floor(rand(1, OFFICE_H - h - 1)), Math.floor(rand(2, OFFICE_W - w - 2))];
// Each food's rules, every frame while it's on (F is its state).
const RLF_UPDATE = {
  cupcake(me, F, dt) {
    if (!F.side) {
      F.t -= dt * G.pace;
      if (F.t > 0) return;
      F.side = pick(['L', 'R']);
      F.t = reactWindow(me.lv);
      dirty = true;
    }
    // Shut that door and off it dances (a coin), even if it was shut already.
    if (doorShut(F.side)) { sfx.bang(F.side); F.side = null; F.t = rand(...cupcakeWait(me.lv)); fended(me); return; }
    // A bouncy little tune from its side.
    F.beatT -= dt;
    if (F.beatT <= 0) { F.beatT = 0.3; sfx.tone(pick([523, 659, 784, 880]), 0.12, { type: 'square', vol: 0.09, pan: F.side === 'L' ? -0.8 : 0.8 }); }
    F.t -= dt;
    if (F.t <= 0) lose(me, { what: 'The Cupcake' });
  },
  shake(me, F, dt) {
    F.t -= dt * G.pace;
    if (F.t <= 0) {
      F.t = rand(...shakeWait(me.lv));
      F.until = G.real + shakeFlip(me.lv);
      sfx.noise(0.5, { vol: 0.15, freq: 600, type: 'lowpass' });   // a slurp
      sfx.tone(300, 0.4, { type: 'sine', vol: 0.1, slide: 400 });
    }
    // (Only its own flip starting or ending changes G.flip, so a Mimic copy's Milkshake doesn't undo it.)
    const flip = G.real < F.until;
    if (flip !== !!F.flipping) { F.flipping = flip; G.flip = flip; dirty = true; }
  },
  burger(me, F, dt) {
    if (!F.pos) {
      F.t -= dt * G.pace;
      if (F.t > 0) return;
      F.pos = rlfSpot(3, 9);
      F.stay = burgerStay(me.lv);
      F.touch = 0;
      sfx.tone(110, 1, { type: 'sine', vol: 0.14 });   // a low hum as he appears
      sfx.tone(988, 0.5, { type: 'triangle', vol: 0.05, delay: 0.2 });
      dirty = true;
      return;
    }
    // Touching him (the pointer anywhere on him) for BURGER_TOUCH seconds and he gets you.
    if (pointerAt(F.pos[0] + 1, F.pos[1] + 4, 1.4, 4.6)) {
      F.touch += dt;
      if (F.touch > BURGER_TOUCH) { lose(me, { what: 'The Burger' }); return; }
    } else F.touch = 0;
    F.stay -= dt;
    if (F.stay <= 0) { F.pos = null; F.t = rand(...burgerWait(me.lv)); dirty = true; }
  },
  chicken(me, F, dt) {
    F.cool = Math.max(0, F.cool - dt);
    // While the monitor is up it can't bump you, and for CHICKEN_GRACE seconds after it comes down (it may be
    // waiting right where your pointer was), so there's time to move away.
    if (G.cam) F.cool = Math.max(F.cool, CHICKEN_GRACE);
    const inOffice = !G.cam && aim.where === 'office';
    // How fast you move your pointer, on average: each frame's speed is blended into F.avg, so it follows
    // about the last CHICKEN_AVG seconds. (A row is about twice as tall as a column is wide, so rows
    // count double when measuring, and everything is in columns.)
    if (inOffice && F.lastR !== null) {
      const speed = Math.hypot((aim.r - F.lastR) * 2, aim.c - F.lastC) / dt;
      F.avg += (speed - F.avg) * Math.min(1, dt / CHICKEN_AVG);
    }
    if (inOffice) { F.lastR = aim.r; F.lastC = aim.c; F.goalR = aim.r; F.goalC = aim.c; } else F.lastR = null;
    // It always creeps toward the pointer (or where it last saw it) at half your average speed, and
    // never slower than CHICKEN_MIN.
    const dr = (F.goalR - (F.r + 0.5)) * 2, dc = F.goalC - (F.c + 3.5), far = Math.hypot(dr, dc);
    if (far > 0.01) {
      const step = Math.min(far, Math.max(CHICKEN_MIN, F.avg * 0.5) * dt);
      F.r += dr / far * step / 2;
      F.c += dc / far * step;
      dirty = true;
    }
    if (F.cool <= 0 && inOffice && pointerAt(F.r + 0.5, F.c + 3.5, 1, 4)) {
      drain(chickenCost(me.lv));
      F.cool = 1;
      sfx.tone(900, 0.15, { type: 'sawtooth', vol: 0.12, slide: -500 });   // a squawk
      note(`FRIED CHICKEN: -${Math.round(chickenCost(me.lv) * 10) / 10}% POWER`, 1.5);
      // It hops off to the far side of the office.
      F.r = clamp(OFFICE_H - 2 - aim.r, 1, OFFICE_H - 3);
      F.c = aim.c < OFFICE_W / 2 ? OFFICE_W - 10 : 2;
      dirty = true;
    }
  },
  fries(me, F, dt) {
    if (!F.pos) {
      F.t -= dt * G.pace;
      if (F.t > 0) return;
      F.pos = rlfSpot(2, 5);
      F.left = friesTime(me.lv);
      sfx.noise(0.6, { vol: 0.12, freq: 4000, type: 'highpass' });   // a sizzle
      dirty = true;
      return;
    }
    F.left -= dt;
    if (F.left <= 0) lose(me, { what: 'The Fries' });
  },
  soda(me, F, dt) {
    F.t -= dt * G.pace;
    if (F.t <= 0) { F.t = sodaEvery(me.lv); F.drops.push({ r: 0, c: Math.floor(rand(1, OFFICE_W - 1)) }); }
    if (!F.drops.length) return;
    for (const d of F.drops) d.r += sodaSpeed(me.lv) * dt;
    const before = F.drops.length;
    F.drops = F.drops.filter(d => {
      if (d.r > OFFICE_H - 1) return false;
      if (!pointerAt(d.r, d.c, 0.7, 0.9)) return true;
      F.hits++;
      sfx.tone(1200, 0.06, { type: 'sine', vol: 0.12, slide: -600 });   // plip
      return false;
    });
    dirty = true;
    if (F.drops.length !== before && F.hits >= SODA_HITS) lose(me, { what: 'The Soda' });
  },
};
