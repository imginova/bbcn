/* =====================================================================
   chars-sl.js: the characters from Five Nights at Freddy's: Sister
   Location: Circus Baby, Ballora, Funtime Freddy, Funtime Foxy,
   Bonnet and Lolbit.

   Each one is a defChar({...}) (see the top of game.js for what every
   part means): its looks, its rules, and how it's drawn.

   Their drawings come from your other games: Funtime Freddy, Funtime
   Foxy's jumpscare, Bonnet and Lolbit from ASCII Nights, and Circus
   Baby, Ballora and Funtime Foxy on the stage from ASCII FNAF 2.
   ===================================================================== */

// ---------- a small drawing helper for this file ----------
// slPaint(drawing, chars, color, firstRow, lastRow): adds `color` (an ACCENT letter, see art.js) to the
// drawing's accent mask on every character in `chars`, only in rows firstRow to lastRow. With chars = null
// it colors every character that isn't a space (good for a whole outfit or hat). Returns the drawing.
function slPaint(lines, chars, color, r1 = 0, r2 = 99) {
  const old = lines.accent || [];
  lines.accent = lines.map((line, i) => Array.from(line).map((ch, k) =>
    i >= r1 && i <= r2 && ch !== ' ' && (chars === null || chars.includes(ch)) ? color : ((old[i] || '')[k] || ' ')).join(''));
  return lines;
}

// ---------- Circus Baby ----------
// She comes toward one door in three stages you can see on the cameras: the Funtime auditorium (CAM 7),
// the Dining area (CAM 2), then that side's hall (CAM 4 or 5). Her next move after the hall gets you.
// The SHOCK button on the camera she's on sends her back one stage (a Fazcoin each time).
const CBB_ROOMS = { L: ['aud', 'dining', 'whall'], R: ['aud', 'dining', 'ehall'] };
// Where she stands on each camera, [row, column] of her top left. Each side has its own spots, so the
// picture also hints which way she's heading.
const CBB_SLOTS = {
  L: { aud: [4, 6], dining: [5, 2], whall: [5, 8] },
  R: { aud: [4, 25], dining: [5, 30], ehall: [5, 27] },
};
const CBB_EVERY = 8;        // seconds between her move chances
defChar({
  id: 'cbb', name: 'Circus Baby', game: 'Sister Location', color: '#f3dccf',
  icon: ['@@ @@', '(o.o)', ' |=| '], iconAccent: ['oo oo', ' grg', '  r'],
  where: 'Either door (on the cameras)',
  desc: 'Comes toward the left or right door in three stages: the Funtime auditorium (CAM 7), the Dining area (CAM 2), then the West or East hall. Her next move after the hall gets you. Find her and press SHOCK on her camera to send her back one stage.',
  line: 'I only wanted to come a little closer.',
  stats: lv => [
    ['Moves', `a ${pct(lv / 20)} chance every ${secs(CBB_EVERY)}`],
    ['Stages to your door', '3 (CAM 7, CAM 2, then a hall)'],
    ['A shock on her camera', 'sends her back one stage'],
  ],
  art: {
    cam: slPaint(slPaint(slPaint(art(String.raw`
@@ _ @@
 (* *)
 \ - /
 /|=|\ `), '@', 'o'), '*', 'g'), null, 'r', 3, 3),
  },
  scare: slPaint(slPaint(slPaint(art(String.raw`
  @@@@@               @@@@@
 @@@@@@@   _______   @@@@@@@
  @@@@@  /         \  @@@@@
        |   *   *   |
        |     .     |
        |   \___/   |
         \_________/
          |=======|
         /|   o   |\
        / |   o   | \ `), '@', 'o'), '*', 'g'), null, 'r', 7, 9),
  init(me) {
    me.side = pick(['L', 'R']);
    me.stage = 0;              // 0 = not on her way yet, 1 to 3 = the rooms of CBB_ROOMS
    me.t = waitFor(me, 6, 14); // seconds until her next move chance
  },
  update(me, dt) {
    me.t -= dt * G.pace;
    if (me.t > 0) return;
    me.t = CBB_EVERY;
    if (!chance(me)) return;
    if (me.stage >= 3) { lose(me); return; }
    me.stage++;
    dirty = true;
    if (me.stage === 3) {
      // In the hall: a footstep at the door, then a little giggle that warns her next move is the last.
      sfx.arrive(me.side, 180);
      sfx.tone(880, 0.12, { type: 'triangle', vol: 0.12, slide: 200, delay: 0.5, pan: sfx.panOf(me.side) });
      sfx.tone(1100, 0.15, { type: 'triangle', vol: 0.1, slide: -150, delay: 0.65, pan: sfx.panOf(me.side) });
    } else {
      sfx.step(me.stage / 3, me.side, 150);
    }
  },
  shocked(me, room) {
    if (me.stage === 0 || CBB_ROOMS[me.side][me.stage - 1] !== room) return;
    me.stage--;
    me.t = CBB_EVERY;                // she needs a moment to recover
    if (me.stage === 0) me.side = pick(['L', 'R']);   // back at the start: her next trip can go either way
    sfx.tone(600, 0.35, { type: 'sawtooth', vol: 0.1, slide: -400 });   // a sad little whine
    fended(me);
    dirty = true;
  },
  cam(me, room, g) {
    if (me.stage === 0 || CBB_ROOMS[me.side][me.stage - 1] !== room) return;
    sprite(g, ...CBB_SLOTS[me.side][room], look(me, me.def.art.cam, 'cam'), charCls(me));
  },
});

// ---------- Ballora ----------
// You never see her: you HEAR her music-box tune from the side she's coming from. It gets louder while
// she comes (`come`), plays its loudest for BAL_PEAK seconds (`peak`), then fades away (`leave`).
// The door on her side must be shut by the time it's loudest and stay shut until it gets quieter.
// With SP Ballora every sound is off, so then her music shows as notes in her doorway instead.
const ballWait = lv => [byLevel(lv, 40, 15), byLevel(lv, 60, 25)];
const ballCome = lv => byLevel(lv, 8, 5);   // seconds from the first note to the loudest part
const BAL_PEAK = 3;          // seconds at the loudest
const BAL_LEAVE = 3;         // seconds of fading away
const BAL_NOTE = 0.32;       // seconds between notes
// Her tune: a slow, swaying music-box melody (just notes we made up, as pitches in Hz).
const BAL_TUNE = [659, 784, 988, 784, 698, 880, 1047, 880, 659, 784, 988, 1175, 1047, 880, 784, 698];
// Where the music notes show in the doorway (SP Ballora only): [row, column, the note]. More show the
// closer she is. They're ASCII so they line up: d and b look like little notes.
const BAL_NOTES = [[7, 4, 'd'], [4, 7, 'b'], [10, 2, '~'], [2, 3, 'd'], [12, 7, 'b'], [6, 9, '~'], [9, 6, 'd'], [13, 3, 'b']];
// Is an SP Ballora on tonight? Then the whole night is silent (see startNight in game.js), so every
// Ballora, a Mimic copy too, shows her music instead.
const ballSilent = () => G.insts.some(m => m.id === 'bal' && m.sp);
defChar({
  id: 'bal', name: 'Ballora', game: 'Sister Location', color: '#e2d6f5',
  icon: [' ~~~ ', '(- -)', ' /|\\ '], iconAccent: [' bbb', ' v v', ' vvv'],
  where: 'Either door (heard, never seen)',
  desc: 'Invisible. You hear music from the side she\'s coming from, getting louder. Shut that door by the time it\'s loudest and keep it shut until it gets quieter. Open during the loudest part means she gets you. Shutting early is fine.',
  line: 'You should have listened to the music.',
  stats: lv => [
    ['Comes every', secsRange(ballWait(lv))],
    ['Music builds up for', secs(ballCome(lv)) + ' (shut the door by then)'],
    ['Loudest part', secs(BAL_PEAK) + ' (keep it shut)'],
    ['Fades away for', secs(BAL_LEAVE)],
  ],
  sp: 'Every sound is off for the night; you see Ballora\'s music in the doorway instead.',
  scare: slPaint(slPaint(slPaint(art(String.raw`
            .-~~~~~~~~~-.
          .'  ~~~~~~~~~  '.
         /   .---------.   \
        |   /  -     -  \   |
        |   |     __    |   |
        |   \  '-----'  /   |
         \   '---------'   /
          '.             .'
            '-._______.-'
               /|   |\ `), null, 'b', 0, 1), '-', 'v', 3, 3), null, 'v', 9, 9),
  init(me) {
    me.state = 'wait';       // 'wait', 'come', 'peak' or 'leave'
    me.t = waitFor(me, ...ballWait(me.lv));
    me.side = 'L';
    me.noteT = 0;
    me.step = 0;             // which note of the tune is next
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.state = 'come';
      me.side = pick(['L', 'R']);
      me.t = ballCome(me.lv);
      me.noteT = 0;
      dirty = true;
      return;
    }
    // From here on she's timing YOU, so plain dt.
    me.t -= dt;
    me.noteT -= dt;
    if (me.noteT <= 0) {
      me.noteT = BAL_NOTE;
      sfx.tone(BAL_TUNE[me.step++ % BAL_TUNE.length], 0.3, { type: 'triangle', vol: ballVolume(me), pan: sfx.panOf(me.side) });
      dirty = true;          // the SP notes change with her
    }
    if (me.state === 'come' && me.t <= 0) { me.state = 'peak'; me.t = BAL_PEAK; }
    if (me.state === 'peak') {
      if (!doorShut(me.side)) { lose(me); return; }   // open at the loudest, or opened too soon
      if (me.t <= 0) { me.state = 'leave'; me.t = BAL_LEAVE; }
      return;
    }
    if (me.state === 'leave' && me.t <= 0) {
      fended(me);
      me.state = 'wait';
      me.t = rand(...ballWait(me.lv));
      dirty = true;
    }
  },
  overlay(me) {
    // SP Ballora only: a small banner at the top of the view, in the office AND on the monitor, saying
    // which side the music comes from. It gets brighter as she comes (opacity goes up with the volume)
    // and says LOUDEST at the loudest part. Added in tuning: with every sound off, the doorway notes alone
    // could only be seen with the monitor down, so she was too easy to miss.
    if (!ballSilent() || me.state === 'wait') return '';
    const where = me.side === 'L' ? 'LEFT' : 'RIGHT';
    const text = me.state === 'peak' ? `d b MUSIC FROM THE ${where}: LOUDEST! d b`
      : me.state === 'leave' ? `~ music from the ${where.toLowerCase()}, fading ~` : `~ music from the ${where} ~`;
    const glow = me.state === 'peak' ? 1 : Math.max(0.35, ballVolume(me) / 0.18);
    return `<div class="ring ${charCls(me)}" style="opacity:${glow.toFixed(2)}">${text}</div>`;
  },
  door(me, side, g, now) {
    // SP Ballora only: her music as notes in her doorway (drawn over a shut door too, so you know she's
    // still there). More notes the louder it is; at the loudest they all show and blink.
    if (!ballSilent() || me.state === 'wait' || side !== me.side) return;
    const share = me.state === 'peak' ? 1 : ballVolume(me) / 0.3;
    const count = Math.max(1, Math.round(share * BAL_NOTES.length));
    const cls = charCls(me) + (me.state === 'peak' ? ' alert' : share < 0.4 ? ' dim' : '');
    for (const [r, c, ch] of BAL_NOTES.slice(0, count)) {
      // The notes bob up and down a little, so they look like they're floating.
      write(g, r + (Math.floor(now / 400 + c) % 2), c, ch, cls);
    }
  },
});
// How loud her music is right now (0.04 when she starts coming, up to 0.3 at the loudest).
function ballVolume(me) {
  if (me.state === 'come') return 0.04 + 0.14 * (1 - me.t / ballCome(me.lv));
  if (me.state === 'peak') return 0.3;
  if (me.state === 'leave') return 0.03 + 0.12 * Math.max(0, me.t / BAL_LEAVE);
  return 0;
}

// ---------- Funtime Freddy ----------
// He turns up at the end of the West or East hall (a little fanfare from that side) with BonBon on his
// hand. After a while he says one of two lines (the owner chose these two lines as the cues):
//   "Bon-Bon, go get him!"         -> shut HIS side's door (BonBon hops off his hand and runs there)
//   "Let's give him a surprise!"   -> shut the OTHER door
// within the reaction window. The right door shut: a coin and he goes away for a while. Too slow: he gets you.
const ffrWait = lv => [byLevel(lv, 40, 15), byLevel(lv, 60, 25)];
const ffrTalk = lv => byLevel(lv, 9, 5);   // seconds in the hall before he speaks
// Time to shut the right door after he speaks. Tuning: was reactWindow(lv); now 1 s more, because you
// have to read his line and work out which door it means (the test bot lost to him on crowded nights).
const ffrWindow = lv => reactWindow(lv) + 1;
// West hall: bottom right, clear of Freddy, Bonnie, Foxy running and Circus Baby (it was [7, 21], which
// clipped Bonnie's mouth). East hall: bottom left, under Chica's spot.
const FFR_SLOTS = { whall: [7, 29], ehall: [7, 6] };
const FFR_LINES = { bonbon: 'Bon-Bon, go get him!', surprise: 'Let\'s give him a surprise!' };
defChar({
  id: 'ffr', name: 'Funtime Freddy', game: 'Sister Location', color: '#ffd6e8',
  icon: ['[_] ^', '(o^o)', ' >=<b'], iconAccent: ['xxx B', ' b b', ' xxxB'],
  where: 'Either door (from a hall)',
desc: 'Picks the West or East hall (listen for his fanfare from that side) and waits at the end of it with BonBon on his hand. When he says "Bon-Bon, go get him!", shut the door on HIS side. When he says "Let\'s give him a surprise!", shut the OTHER door. Be quick.',
  line: 'Surprise! Did you pick the wrong door?',
  stats: lv => [
    ['Comes back every', secsRange(ffrWait(lv))],
    ['Waits in the hall before he speaks', secs(ffrTalk(lv))],
    ['Time to shut the right door', secs(ffrWindow(lv))],
  ],
  mimic: false,
  art: {
    cam: slPaint(slPaint(art(String.raw`
 [_]
(o^o)
/|=|\ `), null, 'x', 0, 0), 'o', 'b', 1, 1),
    bonbon: slPaint(art(String.raw`
/\/\
(oo)`), null, 'B'),
    // BonBon in his side's doorway, after "Bon-Bon, go get him!".
    door: slPaint(art(String.raw`
 /\  /\
(  oo  )
 ( -- )`), null, 'B'),
  },
  scare: accent(art(String.raw`
       _____
      |_____|
   .-'       '-.
  /   O     O   \
 |       ^       |
 |   \_______/   |
  \             /
   '-----------'   /\/\
    |   O     O   |      __
    |      w      |     /  )
    |  |\/\/\/\|  |____/__/
     \___*___*___/   ====#`), String.raw`
       xxxxx
      xxxxxxx

      b     b



                   BBBB
        xxx        BBBB`),
  init(me) {
    me.state = 'wait';        // 'wait', 'hall' (there, quiet) or 'talk' (said his line: shut a door!)
    me.t = waitFor(me, ...ffrWait(me.lv));
    me.side = 'L';
    me.kind = null;           // 'bonbon' or 'surprise', once he has spoken
    me.target = null;         // the door to shut
  },
  update(me, dt) {
    if (me.state === 'wait') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.state = 'hall';
      me.side = pick(['L', 'R']);
      me.t = ffrTalk(me.lv);
      // His cue: a jaunty little fanfare and a low chuckle, from his side.
      const pan = sfx.panOf(me.side);
      [523, 659, 784].forEach((f, i) => sfx.tone(f, 0.12, { type: 'square', vol: 0.12, delay: i * 0.12, pan }));
      sfx.tone(130, 0.4, { type: 'sawtooth', vol: 0.15, slide: -40, delay: 0.45, pan });
      dirty = true;
      return;
    }
    if (me.state === 'hall') {
      me.t -= dt * G.pace;
      if (me.t > 0) return;
      me.state = 'talk';
      me.kind = pick(['bonbon', 'surprise']);
      me.target = me.kind === 'bonbon' ? me.side : otherSide(me.side);
      me.t = ffrWindow(me.lv);
      say(me, FFR_LINES[me.kind], 320);
      dirty = true;
      return;
    }
    // He has spoken: the right door shut sends him away; running out of time gets you.
    if (doorShut(me.target)) {
      sfx.bonk(me.target);
      fended(me);
      me.state = 'wait';
      me.t = rand(...ffrWait(me.lv));
      me.kind = me.target = null;
      dirty = true;
      return;
    }
    me.t -= dt;
    if (me.t <= 0) lose(me);
  },
  cam(me, room, g) {
    if (me.state === 'wait' || room !== HALL_OF[me.side]) return;
    const [r, c] = FFR_SLOTS[room];
    sprite(g, r, c, me.def.art.cam, charCls(me));
    if (me.kind !== 'bonbon') sprite(g, r, c + 5, me.def.art.bonbon, charCls(me));   // BonBon on his hand
  },
  door(me, side, g) {
    if (me.state === 'talk' && me.kind === 'bonbon' && side === me.side && !doorShut(side)) {
      sprite(g, 6, 2, me.def.art.door, charCls(me));
    }
  },
});

// ---------- Funtime Foxy ----------
// The sign on CAM 7 (the Funtime auditorium) says when the next show is. When the clock reaches that
// hour, you must be watching CAM 7: then the show is pushed back a few hours (a coin). If you're not
// watching, he gets you. A little jingle plays FFX_WARN seconds before showtime.
// The first show and the push-back depend on his level, and a show at 6 AM or later never comes.
const ffxFirst = lv => clamp(Math.round(byLevel(lv, 5, 1)), 1, NIGHT_HOURS - 1);
const ffxPush = lv => Math.max(1, Math.round(byLevel(lv, 3, 1)));
const FFX_WARN = 6;
const FFX_SPOT = [4, 15];   // where he stands on the stage, between Circus Baby's two spots
defChar({
  id: 'ffx', name: 'Funtime Foxy', game: 'Sister Location', color: '#ffb0c8',
  icon: ['/\\_/\\', '(* *)', '<SHO>'], iconAccent: ['', ' k k'],
  where: 'CAM 7 (the show)',
  desc: 'The sign on CAM 7 (Funtime auditorium) shows when his next show is. Be watching CAM 7 when the clock reaches that hour (a jingle plays just before): the show is pushed back a few hours. If you\'re not watching, he gets you.',
  line: 'You missed the show. Now YOU are the show.',
  stats: lv => [
    ['First show', hourLabel(ffxFirst(lv))],
    ['Watching puts the show off by', `${ffxPush(lv)} hour${ffxPush(lv) === 1 ? '' : 's'}`],
    ['Warning jingle', secs(FFX_WARN) + ' before the show'],
  ],
  mimic: false,
  art: {
    cam: slPaint(slPaint(slPaint(art(String.raw`
/\     /\
| \___/ |
( *   * )
 \  v  /
  '---'`), null, 'p', 0, 0), '*', 'k'), 'v', 'p'),
  },
  scare: accent(art(String.raw`
   /\               /\
  /  \_____________/  \
  |    *         *    |
  |   (O)       (O)   |
  |         ^         |
  |   \___________/   |
   \     SHOWTIME    /
    '---------------'`), String.raw`



       k         k`),
  init(me) {
    // The hour of the next show (1 = 1 AM), or null for no more shows. It's always at least an hour after
    // NOW: SP Lolbit can switch him on in the middle of the night, and a show at the hour he arrived
    // would have got you straight away with no warning (found by the test bot).
    const first = Math.max(ffxFirst(me.lv), hourOf(G.t) + 1);
    me.show = first < NIGHT_HOURS ? first : null;
    me.warned = false;
  },
  update(me, dt) {
    if (me.show === null) return;
    // Real seconds left until the show (the Time faster item makes the clock run faster).
    const left = (me.show * HOUR_SECONDS - G.t) / G.timeMult;
    if (!me.warned && left <= FFX_WARN) {
      me.warned = true;
      // "It's almost showtime": a rising little jingle.
      [784, 988, 1175, 1568].forEach((f, i) => sfx.tone(f, 0.12, { type: 'triangle', vol: 0.14, delay: i * 0.1 }));
      dirty = true;
    }
    if (hourOf(G.t) < me.show) return;
    if (!viewing('aud')) { lose(me); return; }
    // You were watching: the show is put off.
    const next = me.show + ffxPush(me.lv);
    me.show = next < NIGHT_HOURS ? next : null;
    me.warned = false;
    sfx.tone(392, 0.3, { type: 'square', vol: 0.12, slide: -150 });
    note(me.show === null ? 'NO MORE SHOWS TONIGHT' : `THE SHOW IS PUT OFF TILL ${hourLabel(me.show)}`);
    fended(me);
    dirty = true;
  },
  cam(me, room, g) {
    if (room !== 'aud') return;
    sprite(g, ...FFX_SPOT, me.def.art.cam, charCls(me));
    // The sign replaces the FUNTIME SHOW! banner (its inside is row 2, columns 4 to 32).
    const text = me.show === null ? 'NO MORE SHOWS TONIGHT' : `SHOWTIME: ${hourLabel(me.show)}`;
    const pad = Math.floor((29 - text.length) / 2);
    write(g, 2, 4, ' '.repeat(29), 'dim');
    write(g, 2, 4 + pad, text, charCls(me) + (me.warned ? ' alert' : ''));
  },
});

// ---------- Bonnet ----------
// Now and then she runs along the office floor from one side to the other. Lower the monitor and click
// her nose (boop!) before she gets across, or she gets you. The cells around her nose are clickable
// too, since she's moving. SP Bonnet: every boop starts her straight back across from the other side.
const bntWait = lv => [byLevel(lv, 45, 14), byLevel(lv, 70, 24)];
const bntTime = lv => byLevel(lv, 7, 4);   // seconds to run all the way across
const BNT_ROWS = [13, 14];                 // she runs along the floor, on one of these rows
defChar({
  id: 'bnt', name: 'Bonnet', game: 'Sister Location', color: '#ff8fd0',
  spNoCoins: true,   // SP boops give no coin (see the Stats table)
  icon: ['(\\_/)', '(o*o)', ' v v '], iconAccent: ['', ' g g'],
  where: 'Across the office floor',
  desc: 'Runs across the office floor now and then (you hear a little beep-beep from the side she comes from). Lower the monitor and click her nose before she reaches the other side.',
  line: 'Boop! Too slow!',
  stats: lv => [
    ['Runs across every', secsRange(bntWait(lv))],
    ['Time to boop her nose', secs(bntTime(lv)) + ' (all the way across)'],
  ],
  sp: 'Booping her nose starts her straight back across from the other side.',
  layer: 7,   // on top of Helpy and the clowns, so her nose can always be clicked (was 2)
  art: {
    office: slPaint(art(String.raw`
(\_/)
(o*o)`), 'o', 'g', 1, 1),
  },
  scare: accent(art(String.raw`
    (\     /)
    ( \___/ )
   /         \
  |  O  *  O  |
  |   \___/   |
   \_________/
     >=====<`), String.raw`



     g     g`),
  init(me) {
    me.run = false;
    me.t = waitFor(me, ...bntWait(me.lv));
    me.x = 0; me.y = BNT_ROWS[0]; me.dir = 1; me.speed = 0;
  },
  update(me, dt) {
    if (!me.run) {
      me.t -= dt * G.pace;
      if (me.t <= 0) bonnetStart(me, pick([1, -1]));
      return;
    }
    // Running times YOU, so plain dt.
    me.x += me.dir * me.speed * dt;
    dirty = true;
    if ((me.dir > 0 && me.x >= OFFICE_W) || (me.dir < 0 && me.x <= -5)) lose(me);
  },
  office(me, g) {
    if (!me.run) return;
    const r = me.mimic ? BNT_ROWS[0] : me.y, c = Math.round(me.x);
    const lines = look(me, me.def.art.office);
    sprite(g, r, c, lines, charCls(me));
    if (me.mimic) { tag(g, r, c, lines.length, artW(lines), hit(me, 'nose')); return; }
    // Her nose glows, and it and the cells around it are what you click.
    if (g[r + 1] && g[r + 1][c + 2]) g[r + 1][c + 2] = { ch: '*', cls: charCls(me) + ' cupcake' };
    tag(g, r, c + 1, 2, 3, hit(me, 'nose'));
  },
  press(me, tagName) {
    if (tagName !== 'nose' || !me.run || G.cam) return;
    // Boop! A honk.
    sfx.tone(440, 0.15, { type: 'square', vol: 0.2, slide: 220 });
    sfx.tone(660, 0.15, { type: 'square', vol: 0.12, delay: 0.02 });
    if (me.sp && !me.mimic) { bonnetStart(me, -me.dir); return; }   // SP: straight back across (no coin)
    me.run = false;
    me.t = rand(...bntWait(me.lv));
    fended(me);
    dirty = true;
  },
});
// Bonnet starts a run in direction dir (1 = left to right, -1 = right to left), just outside that side.
function bonnetStart(me, dir) {
  me.run = true;
  me.dir = dir;
  me.x = dir > 0 ? -5 : OFFICE_W;
  me.y = pick(BNT_ROWS);
  me.speed = (OFFICE_W + 5) / bntTime(me.lv);   // all the way across, plus her own width
  const pan = dir > 0 ? -0.7 : 0.7;
  sfx.tone(988, 0.1, { type: 'square', vol: 0.12, pan });
  sfx.tone(1319, 0.12, { type: 'square', vol: 0.12, delay: 0.1, pan });
  dirty = true;
}

// ---------- Lolbit ----------
// Every so often she gets ready, and the next time you raise the monitor her LOL screen covers the view.
// Type L, O, L (or tap the letters on it) to get rid of it. A wrong letter starts the word again. She
// never gets you, but nothing under the screen can be clicked while it's up.
// SP Lolbit: every new hour, three characters who are off tonight switch on at her level.
const lolbitWait = lv => [byLevel(lv, 50, 15), byLevel(lv, 75, 28)];
const LOL_WORD = 'lol';
const LOL_TAGS = ['l', 'o', 'l2'];   // the three buttons on the screen
const LOL_SP_COUNT = 3;
defChar({
  id: 'lol', name: 'Lolbit', game: 'Sister Location', color: '#ffb36b',
  icon: ['/\\_/\\', '(o o)', ' LOL '], iconAccent: ['', '', ' vvv'],
  where: 'Your screen',
  desc: 'Sometimes, when you raise the monitor, a big LOL screen covers the view. Type L, O, L (or tap the letters) to get rid of it. A wrong letter starts the word again. She never gets you, but you can\'t click anything under it.',
  line: 'LOL',
  stats: lv => [
    ['LOL screen gets ready every', secsRange(lolbitWait(lv))],
    ['Shows up', 'the next time you raise the monitor'],
    ['To get rid of it', 'type L, O, L (a wrong letter starts again)'],
    ['SP: switched on each hour', `${LOL_SP_COUNT} characters who are off`],
  ],
  mimic: false,
  sp: 'Every new hour, three random characters who are off tonight switch on at her level.',
  layer: 5,
  art: {
    face: art(String.raw`
   /\         /\
  /  \_______/  \
 |   (o)   (o)   |
 |       v       |
  \  \_______/  /
   '-----------'`),
  },
  init(me) {
    me.state = 'wait';       // 'wait', 'ready' (up at the next monitor raise) or 'up' (on screen)
    me.t = rand(...lolbitWait(me.lv));
    me.typed = 0;            // how many letters of LOL are typed so far
    me.hour = 0;             // SP: the last hour she switched characters on
  },
  update(me, dt) {
    if (me.sp && hourOf(G.t) > me.hour) { me.hour = hourOf(G.t); lolbitWakeOthers(me); }
    if (me.state !== 'wait') return;
    me.t -= dt * G.pace;
    if (me.t <= 0) me.state = 'ready';
  },
  camUp(me) {
    if (me.state !== 'ready') return;
    me.state = 'up';
    me.typed = 0;
    // A silly, glitchy laugh.
    [523, 784, 523].forEach((f, i) => sfx.tone(f, 0.1, { type: 'square', vol: 0.14, delay: i * 0.11 }));
    sfx.noise(0.25, { vol: 0.15, freq: 3000, type: 'highpass', delay: 0.35 });
    dirty = true;
  },
  key(me, k) {
    if (me.state !== 'up' || (k !== 'l' && k !== 'o')) return false;
    lolbitType(me, k);
    return true;
  },
  press(me, tagName) {
    if (me.state === 'up' && LOL_TAGS.includes(tagName)) lolbitType(me, tagName === 'o' ? 'o' : 'l');
  },
  overlay(me) {
    if (me.state !== 'up') return '';
    const g = blank(artW(me.def.art.face), me.def.art.face.length);
    sprite(g, 0, 0, me.def.art.face, '');
    const keys = LOL_TAGS.map((t, i) =>
      `<button type="button" data-uid="${me.uid}" data-tag="${t}"${i < me.typed ? ' class="done"' : ''}>${LOL_WORD[i].toUpperCase()}</button>`).join('');
    return `<div class="lolbit"><pre>${toHtml(g)}</pre><p class="lol-word">LOL</p>` +
      `<div class="lol-keys">${keys}</div><p class="lol-hint">type L O L</p></div>`;
  },
});
// A letter typed or tapped while the LOL screen is up. The right next letter moves on; a wrong one starts
// the word again (an L can still be the first letter of the new try).
function lolbitType(me, letter) {
  if (letter !== LOL_WORD[me.typed]) {
    me.typed = letter === LOL_WORD[0] ? 1 : 0;
    sfx.deny();
    dirty = true;
    return;
  }
  me.typed++;
  sfx.tone(600 + me.typed * 200, 0.05, { type: 'square', vol: 0.1 });
  if (me.typed === LOL_WORD.length) {
    me.state = 'wait';
    me.t = rand(...lolbitWait(me.lv));
    sfx.tone(900, 0.2, { type: 'triangle', vol: 0.12, slide: -700 });   // gone: a fizzle down
    fended(me);
  }
  dirty = true;
}
// SP Lolbit: switch on up to three characters who are off tonight, at her level. (Not the Mimic: it
// would only be copying.) They join like anyone else, so the crowd slows everyone down a little more.
function lolbitWakeOthers(me) {
  const off = CHARS.filter(c => c.id !== 'mim' && !isOn(c.id) && !G.removed.includes(c.id));
  const picked = [];
  while (picked.length < LOL_SP_COUNT && off.length) picked.push(off.splice(Math.floor(Math.random() * off.length), 1)[0]);
  if (!picked.length) return;
  for (const c of picked) {
    const added = spawn(c, me.level);
    if (c.nightStart) c.nightStart(added);
  }
  G.pace = crowdPace(G.insts.filter(m => !m.mimic).length);
  note(`LOLBIT SWITCHED ON: ${picked.map(c => c.name.toUpperCase()).join(', ')}`, 4);
  [523, 784, 523].forEach((f, i) => sfx.tone(f, 0.1, { type: 'square', vol: 0.14, delay: i * 0.11 }));
}
