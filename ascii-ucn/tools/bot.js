/* =====================================================================
   tools/bot.js: a TEST BOT that plays nights with a person's limits,
   to check that the challenges can be beaten by a human.

   It is not part of the game (index.html doesn't load it, and it isn't
   published). Load it in the browser console on the game page:
       (0, eval)(await fetch('tools/bot.js').then(r => r.text()))
   and the plugins, one per characters file (each teaches the bot how to
   handle that file's characters):
       for (const f of BOT_PLUGINS) (0, eval)(await fetch(f).then(r => r.text()))
   then run, for example:
       botRun(PRESETS[0], 10, BOT_PROFILES.average)   -> { wins, nights, killers }
       botReport(10)                                  -> every challenge, both profiles

   How it plays like a person:
   - It only acts on things a player could notice (a sound anywhere, or
     something visible in the office or on the camera it's looking at).
     Each character's plugin decides that.
   - Each new thing takes it `react` seconds (times 0.8 to 1.5) to notice.
   - It does ONE thing at a time, with `gap` seconds between actions, and
     moving the mouse to something takes `aim` seconds.
   - It does the most urgent thing first (the one that would get it soonest).
   ===================================================================== */

const BOT_PROFILES = {
  average:  { name: 'average',  react: 0.7, gap: 0.4, aim: 0.35, ptrSpeed: 45 },
  beginner: { name: 'beginner', react: 1.1, gap: 0.6, aim: 0.55, ptrSpeed: 30 },
};
const BOT_PLUGINS = ['tools/bot-fnaf2.js', 'tools/bot-fnaf3-4.js', 'tools/bot-sl.js', 'tools/bot-ps.js'];

// ---------- jobs ----------
// BOT_JOBS[id](me, B) looks at one instance and returns what a player would do about it right now:
// null (nothing), one job, or a list of jobs. A job is:
//   key      a name for this situation, the same every frame while it lasts ('fre-door-L'), so the bot
//            can tell when it first noticed it
//   urgency  about how many seconds are left before it goes wrong (smaller = do it first)
//   steps    a function returning the list of steps to do it (built when the bot starts the job)
//   shut     optional: 'L', 'R' or 'V' (vent door): this job needs that door shut while it lasts
//   mask     optional: true while this job needs the mask on
//   now      optional: true to skip the reaction delay (a follow-up the bot is already looking at)
// The step builders below (B.toCam, B.door, B.flash...) make the steps.
const BOT_JOBS = {};

// ---------- the bot ----------
function makeBot(profile) {
  const B = {
    p: profile,
    seen: {},          // job key -> the time it becomes noticeable (first seen + reaction time)
    task: null,        // the job being done: { key, steps: [...], i, waitUntil }
    jobs: [],          // this frame's jobs from every character
  };
  const now = () => G.real;
  const jitter = () => rand(0.8, 1.3);

  // ----- step builders -----
  // Each step is { act }, { wait }, { until, max }, or { hold, flash: { where, r, c } }.
  B.act = fn => ({ act: fn });
  B.wait = secs => ({ wait: secs });
  B.until = (fn, max = 30) => ({ until: fn, max });
  B.aim = () => ({ wait: profile.aim * jitter() });
  B.toOffice = () => [B.act(() => { if (G.cam) toggleCam(); })];
  // (While a job needs the mask on, like Nightmare Freddy in the office, the bot never takes it off.)
  B.toCam = room => [B.act(() => { if (G.mask) { if (B.needsMask()) return; toggleMask(); } B.free('cams'); setCam(room); }), B.wait(0.3)];
  B.toTab = tab => [B.act(() => { if (G.mask) { if (B.needsMask()) return; toggleMask(); } B.free('cams'); setTab(tab); }), B.wait(0.25)];
  // Shut (true) or open (false) a door; opening waits while another job still needs it shut.
  B.door = (side, shut) => B.act(() => {
    if (shut && !G.doors[side]) { B.free('doors'); toggleDoor(side); }
    if (!shut && G.doors[side] && !B.needsShut(side)) toggleDoor(side);
  });
  B.ventDoor = shut => B.act(() => {
    if (shut && !G.ventDoor) { B.free('vents'); toggleVentDoor(); }
    if (!shut && G.ventDoor && !B.needsShut('V')) toggleVentDoor();
  });
  // 8-bit Baby sitting on a system you need right now: a person moves her first (click her badge, then
  // the system she goes to), which costs two mouse moves. Used inside the steps that need a system.
  B.extraWait = 0;
  B.free = sys => {
    if (G.baby !== sys) return;
    const me = inst('b8b');
    if (!me || me.cool > 0 || me.sp) return;   // (SP 8-bit Baby can't be moved)
    const to = b8Systems().filter(s => s !== sys).reduce((a, b) => botSysNeed(a) <= botSysNeed(b) ? a : b);
    me.def.press(me, 'to-' + to);
    B.extraWait += profile.aim * 2 + profile.gap;
  };
  B.mask = on => B.act(() => { if (G.cam && on) toggleCam(); if (G.mask !== on && !(on === false && B.needsMask())) toggleMask(); });
  // Click something of a character's (its press(me, tag)), after moving the mouse there.
  // (Lolbit's LOL screen covers the view, so nothing under it can be clicked: wait for it to go first.)
  const lolUp = () => live().some(m => m.id === 'lol' && m.state === 'up');
  B.click = (me, tagName) => [B.aim(), B.until(() => !lolUp() || me.id === 'lol', 8), B.act(() => { if (!me.done && me.def.press) me.def.press(me, tagName); })];
  // Hold the flashlight on a spot for `secs` (in the office or a doorway: the monitor goes down first;
  // on the camera picture: the caller raises the monitor first).
  B.flash = (where, r, c, secs) => [
    ...(where === 'feed' ? [] : B.toOffice()),
    B.act(() => { if (G.mask && !B.needsMask()) toggleMask(); }),   // the flashlight doesn't work with the mask on
    ...(G.baby === 'light' ? [B.act(() => B.free('light'))] : []),
    B.aim(),
    { hold: secs, flash: { where, r, c } },
  ];
  // Can this system be used, if 8-bit Baby is moved off it first?
  // (SP 8-bit Baby can't be moved, so a system she sits on simply can't be used.)
  const babyMovable = () => { const b = inst('b8b'); return !!b && !b.sp; };
  B.can = sys => G.baby === sys && babyMovable() ? !G.powerOut : !sysOff(sys);
  B.shock = () => [B.until(() => G.shockCool <= 0, 3), B.act(() => { B.free('cams'); camShock(); })];
  B.wind = () => [B.act(() => { B.free('sound'); windHere(); })];

  // Does any job this frame still need this door ('L', 'R', 'V') shut, or the mask on?
  B.needsShut = side => B.jobs.some(j => j.shut === side);
  // ----- the pointer (on request, 2026-12-26: "give it a pointer") -----
  // While the monitor is down the bot's pointer is over the office picture, like a person's mouse, and it
  // moves toward B.goal at the profile's `ptrSpeed` (columns a second; a row counts as 2, since rows are
  // about twice as tall). Things that go by the pointer (the Roller Foods' Burger, Fried Chicken and Soda,
  // listed by BOT_HAZARDS) can catch it, so every so often (sooner for a quicker player) it checks for
  // danger near the pointer and, if there is some, moves to the safest of a few spots it could go to.
  B.ptr = { r: 12, c: 18 };
  B.goal = { r: 12, c: 18 };
  B.ptrBusy = false;   // a job is moving the pointer to something (the Fries): don't dodge meanwhile
  B.lookT = 0;
  B.movePtr = dt => {
    if (B.ptrBusy && !(B.task && B.task.key.includes('-fries-'))) B.ptrBusy = false;   // (that job was dropped)
    if (G.cam) return;
    // A flashlight job aims the pointer itself: the pointer is wherever the light is.
    if (flashKey) { if (aim.where === 'office') { B.ptr = { r: aim.r, c: aim.c }; B.goal = { ...B.ptr }; } return; }
    B.lookT -= dt;
    if (B.lookT <= 0 && !B.ptrBusy) {
      B.lookT = profile.react * rand(0.4, 0.8);
      const hz = botHazards();
      if (hz.length && botSafety(B.ptr, hz) < 2.5 && botSafety(B.goal, hz) < 2.5) {
        let best = B.goal, bestSafe = botSafety(B.goal, hz);
        // (A person sidesteps: the spots it tries are near the pointer, so it doesn't cross the office through
        // falling drops to get somewhere safe.)
        for (let i = 0; i < 16; i++) {
          const spot = { r: clamp(B.ptr.r + rand(-3, 3), 1, OFFICE_H - 2), c: clamp(B.ptr.c + rand(-9, 9), 1, OFFICE_W - 2) };
          const safe = botSafety(spot, hz);
          if (safe > bestSafe) { best = spot; bestSafe = safe; }
        }
        B.goal = best;
      }
    }
    const dr = (B.goal.r - B.ptr.r) * 2, dc = B.goal.c - B.ptr.c, far = Math.hypot(dr, dc);
    if (far > 0.01) {
      const step = Math.min(far, profile.ptrSpeed * dt);
      B.ptr.r += dr / far * step / 2;
      B.ptr.c += dc / far * step;
    }
    aim.where = 'office';
    aim.r = B.ptr.r;
    aim.c = B.ptr.c;
  };

  B.needsMask = () => B.jobs.some(j => j.mask);

  // ----- the shared jobs (not tied to one character) -----
  function sharedJobs() {
    const jobs = [];
    // Heat: the fan on above 60%, off again below 35% (it costs power).
    if (!G.fan && G.heat > 60 && B.can('fan')) jobs.push({ key: 'fan-on', urgency: (100 - G.heat) / 4, steps: () => [B.act(() => { B.free('fan'); toggleFan(); })] });
    if (G.fan && G.heat < 35 && !(isOn('fen') && inst('fen').here)) jobs.push({ key: 'fan-off', urgency: 40, steps: () => [B.act(toggleFan)] });
    // The heater (held, like Frickbears): held while a heat-pushed duct crawler is close to an office
    // vent (you hear its clanks get loud), let go when they're all far away. It does nothing to one that
    // has already reached an office vent.
    const ducts = live().filter(me => me.def.sys === 'duct' && me.room);
    const close = ducts.some(me => me.def.heat && DUCTS[me.room].dist >= 1 && DUCTS[me.room].dist <= 2);
    if (close && !heaterKey && B.can('heater')) jobs.push({ key: 'heater-on', urgency: 2, steps: () => [B.act(() => { B.free('heater'); heaterKey = true; })] });
    if (heaterKey && !close && !isOn('rfr')) jobs.push({ key: 'heater-off', urgency: 20, steps: () => [B.act(() => { heaterKey = false; })] });
    // The audio lure (it stays on until it's moved, like Frickbears 3's): with any lure-able duct crawler
    // around, keep it at the start of the ducts. It tugs them back faster than they crawl forward, and
    // holds whoever it has pulled all the way back. (Holding one in its own room instead wasn't enough:
    // the hold only works part of the time, so it still crept forward.)
    const lureMe = ducts.find(me => me.def.lure > 0 && !isEnd('duct', me.room));
    const home = MAPS.duct.start;
    if (lureMe && (!G.lure || G.lure.room !== home) && B.can('sound')) {
      jobs.push({ key: 'lure-home', urgency: 2 + Math.min(...ducts.filter(m => m.def.lure > 0).map(m => DUCTS[m.room].dist)),
        steps: () => [...B.toTab('vents'), B.aim(), B.act(() => { B.free('sound'); if (!G.lure || G.lure.room !== home) playLure(home); })] });
    }
    // The vent door: shut when a vent crawler bangs at the end of the vent (a person hears it), open after.
    const vent = live().filter(me => me.def.sys === 'vent' && me.def.shock >= 0 && me.room && isEnd('vent', me.room));   // (not Nedd Bear: the door doesn't stop him)
    if (vent.length) jobs.push({ key: 'vent-shut', shut: 'V', urgency: 1, steps: () => [B.ventDoor(true)] });
    else if (G.ventDoor) jobs.push({ key: 'vent-open', urgency: 30, now: true, steps: () => [B.ventDoor(false)] });
    // Doors nobody needs shut any more: open them (they cost power).
    for (const side of ['L', 'R']) if (G.doors[side] && !B.needsShut(side)) jobs.push({ key: 'open-' + side, urgency: 6, now: true, steps: () => [B.door(side, false)] });
    // The mask nobody needs: take it off.
    if (G.mask && !B.needsMask()) jobs.push({ key: 'mask-off', urgency: 25, now: true, steps: () => [B.mask(false)] });
    // The shop. First keep back what Toy Freddy and Rockstar Bonnie will want (a person saves up for
    // those), then: batteries when power is getting low, and a beartrap when there's plenty left over.
    const R = isOn('rsb') && inst('rsb');
    const reserve = (isOn('tfr') ? 10 : 0) + (R && !R.paid ? guitarCost() : 0);
    const spare = G.coins - reserve;
    const nightLeft = 1 - G.t / NIGHT_LENGTH;
    if (G.power < 25 + 40 * nightLeft && spare >= priceOf('battery') && G.bought.battery < SHOP.battery.stock) jobs.push({ key: 'buy-bat', urgency: 30, steps: () => [...B.toTab('shop'), B.aim(), B.act(() => buy('battery'))] });
    else if (spare >= priceOf('beartrap') && G.power > 40 && G.bought.beartrap < SHOP.beartrap.stock) jobs.push({ key: 'buy-trap', urgency: 35, steps: () => [...B.toTab('shop'), B.aim(), B.act(() => buy('beartrap'))] });
    // The GAMES tab (Knife throw, the one that pays best): while it's still short of what it's saving
    // for (Toy Freddy and Rockstar Bonnie's guitar), play it in 5-second bursts when nothing is close,
    // like a person would. It throws when the slot coming round in front looks free, at most once per
    // `gap`. (Added when the shop prices went up the second time: without it the bot could never afford
    // the guitar, though a person playing the games easily can.)
    if (reserve > G.coins && !G.mask) jobs.push({ key: 'games-' + Math.floor(G.real / 5), urgency: 40, steps: () => {
      let next = 0;
      return [...B.toTab('games'), B.until(() => {
        const M = minigameState();
        if (!M.game) { if (G.real >= M.overUntil) startMinigame('knife'); return false; }
        if (M.held) { minigameAct('go'); return false; }
        const s = M.s;
        if (M.game === 'knife' && now() >= next) {
          const slot = Math.round(s.rot + s.dir * s.speed * 0.15 + 20) % 20;
          if (!s.knives.includes(slot)) { minigameAct('go'); next = now() + profile.gap * jitter(); }
        }
        return G.coins >= reserve;
      }, 5)];
    } });
    // A coin on the camera you're looking at: grab it.
    const coin = G.cam && G.tab === 'cams' ? G.camCoins.findIndex(k => k.room === G.camRoom) : -1;
    if (coin >= 0) jobs.push({ key: 'coin-' + G.camCoins[coin].until, urgency: 50, now: true, steps: () => [B.aim(), B.act(() => collectCoin(G.camCoins.findIndex(k => k.room === G.camRoom)))] });
    // Nothing else to do: put the monitor down (it costs power).
    if (G.cam) jobs.push({ key: 'cam-down', urgency: 60, now: true, steps: () => [B.act(() => { if (G.cam) toggleCam(); })] });
    return jobs;
  }

  // ----- every frame -----
  B.tick = dt => {
    B.movePtr(dt);
    // Collect this frame's jobs from every character, then the shared ones.
    const jobs = [];
    for (const me of live()) {
      const f = BOT_JOBS[me.id];
      if (!f) continue;
      const got = f(me, B);
      if (got) jobs.push(...[].concat(got).filter(Boolean));
    }
    B.jobs = jobs;
    jobs.push(...sharedJobs());
    // When did each one become noticeable?
    for (const j of jobs) if (!(j.key in B.seen)) B.seen[j.key] = now() + (j.now ? 0 : profile.react * rand(0.8, 1.5));
    const ready = jobs.filter(j => now() >= B.seen[j.key]).sort((a, b) => a.urgency - b.urgency);
    // Doing something: carry on with it, unless something much more urgent has come up (a person
    // drops what they're doing when Golden Freddy appears).
    // (It compares with the most urgent OTHER job, so a long task, like a camera search, can't hide
    // something about to go wrong just because the long task is also the most urgent one.)
    let j = ready[0];
    if (B.task) {
      j = ready.find(x => x.key !== B.task.key);
      if (!(j && j.urgency < 4.5 && j.urgency < B.task.urgency - 1)) { runTask(dt); return; }
      flashKey = false;
    }
    if (!j) return;
    B.task = { key: j.key, urgency: j.urgency, steps: j.steps(), i: 0, waitUntil: 0, holdUntil: 0 };
    runTask(dt);
  };

  function runTask(dt) {
    const T = B.task;
    if (now() < T.waitUntil) return;
    const s = T.steps[T.i];
    if (!s) { B.task = null; flashKey = false; delete B.seen[T.key]; return; }
    if (s.act) { B.extraWait = 0; s.act(); T.i++; T.waitUntil = now() + profile.gap * jitter() + B.extraWait; return; }
    if (s.wait !== undefined) { T.waitUntil = now() + s.wait; T.i++; return; }
    if (s.until) {
      if (!T.since) T.since = now();
      if (s.until() || now() - T.since > s.max) { T.i++; T.since = 0; }
      return;
    }
    if (s.hold !== undefined) {
      if (!T.holdUntil) T.holdUntil = now() + s.hold;
      // (r and c can be functions, to follow something that moves while the light is on it.)
      aim.where = s.flash.where;
      aim.r = typeof s.flash.r === 'function' ? s.flash.r() : s.flash.r;
      aim.c = typeof s.flash.c === 'function' ? s.flash.c() : s.flash.c;
      flashKey = true;
      if (now() >= T.holdUntil) { flashKey = false; T.holdUntil = 0; T.i++; T.waitUntil = now() + profile.gap * 0.5; }
    }
  }
  return B;
}

// ---------- running nights ----------
// Play `n` nights of a challenge with a profile, as fast as the computer can. Nothing is saved (the
// kill tally, best score and ✓s are put back afterwards), and nothing is drawn.
function botRun(preset, n, profile) {
  const backup = { ...localStorage };
  const result = { name: preset.name, profile: profile.name, wins: 0, nights: n, killers: {}, power: 0 };
  for (let k = 0; k < n; k++) {
    applyPreset(preset);
    newGame();
    sfx.silence(false);
    const B = makeBot(profile);
    let steps = 0;
    while (!G.over && steps < 20000) {
      const dt = 0.05;
      G.real += 0;                    // (update() moves the clocks)
      update(dt);
      if (G.over) break;
      B.tick(dt);
      steps++;
    }
    flashKey = false;
    if (G.t >= NIGHT_LENGTH) { result.wins++; result.power += G.power; }
    else {
      const who = (document.getElementById('loseMsg').textContent.split(' got you')[0] || '?').split('.')[0];
      result.killers[who] = (result.killers[who] || 0) + 1;
    }
    hideScare();
  }
  result.power = result.wins ? Math.round(result.power / result.wins) : 0;
  localStorage.clear();
  for (const k in backup) localStorage.setItem(k, backup[k]);
  kills = store.get('kills', {});
  return result;
}
// Every challenge (or a list of names), both profiles. Runs in small pieces so the page stays
// responsive; the results collect in window.botResults.
async function botReport(n = 10, names = null, profiles = ['average', 'beginner']) {
  window.botResults = [];
  for (const p of PRESETS) {
    if (names && !names.includes(p.name)) continue;
    for (const prof of profiles) {
      window.botResults.push(botRun(p, n, BOT_PROFILES[prof]));
      await new Promise(r => setTimeout(r, 0));
    }
  }
  window.botDone = true;
  return window.botResults;
}
// A short text table of the results.
const botTable = () => window.botResults.map(r =>
  `${r.name.padEnd(28)} ${r.profile.padEnd(9)} ${String(r.wins).padStart(2)}/${r.nights}  ${Object.entries(r.killers).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => k + ' ' + v).join(', ')}`).join('\n');

// ---------- jobs for the FNAF 1 characters and the later games (the files written first) ----------
// The walkers: in the doorway you see them (and hear them arrive): shut that door until they leave.
// Chica's cupcake: you see it (and hear its giggle): click it.
for (const id of ['fre', 'bon', 'chi']) BOT_JOBS[id] = (me, B) => {
  const jobs = [];
  if (me.route && me.step >= me.route.length) jobs.push({ key: `${id}${me.uid}-door-${me.side}`, shut: me.side, urgency: reactWindow(me.lv) - me.doorT, steps: () => [B.door(me.side, true), B.until(() => !(me.step >= me.route.length) || me.done, 6)] });
  if (me.cup) jobs.push({ key: `${id}${me.uid}-cup`, urgency: me.cup.t, steps: () => [...B.toOffice(), ...B.click(me, 'cup')] });
  return jobs;
};
// Foxy: you hear him running at the left door: shut it until the running stops. (The bot also checks
// Pirate Cove now and then, which holds him back.)
BOT_JOBS.fox = (me, B) => {
  if (me.run > 0) return { key: `fox${me.uid}-run`, shut: 'L', urgency: me.run, steps: () => [B.door('L', true), B.until(() => me.run <= 0 || me.done, 6)] };
  if (!me.mimic && me.stage >= 2) return { key: `fox${me.uid}-cove-${Math.floor(G.real / 12)}`, urgency: 12, steps: () => [...B.toCam('cove'), B.wait(0.4), B.act(() => { if (G.cam) toggleCam(); })] };
  return null;
};
// Golden Freddy: you see him when you lower the monitor: a quick tap of the mask.
BOT_JOBS.gol = (me, B) => me.active ? { key: `gol${me.uid}-${me.t > 0}`, urgency: me.t, steps: () => [B.mask(true), B.wait(0.15), B.mask(false)] } : null;
// Phone Guy: you hear it ring: raise the monitor and press MUTE.
BOT_JOBS.pho = (me, B) => me.state !== 'wait' ? { key: `pho${me.uid}-${me.state}`, urgency: me.state === 'ring' ? me.t : 8, steps: () => [B.act(() => { if (!G.cam) toggleCam(); }), B.wait(0.2), ...B.click(me, 'mute')] } : null;
// How much each system is needed tonight (a person thinks about who's on). Used to pick where to move
// 8-bit Baby: always onto the system that's needed least.
function botSysNeed(s) {
  const anyOn = ids => ids.some(isOn);
  return ({
    doors: anyOn(['fre', 'bon', 'chi', 'fox', 'nfx', 'bal', 'ffr', 'mus', 'cad', 'jac', 'wfr']) ? 10 : 2,
    cams: 9,
    vents: 8,
    sound: anyOn(['pup', 'jac', 'frg', 'tch', 'tbo', 'bb', 'jj']) ? 8 : 1,
    light: anyOn(['sun', 'sfr', 'sbn', 'nfr', 'nfx', 'joc', 'nbb', 'pfr', 'pfx']) ? 9 : 2,
    heater: anyOn(['rfr', 'tbo', 'tch', 'bb', 'jj']) ? 7 : 1,
    fan: isOn('fen') ? 9 : 3 + (G.heat > 45 ? 7 : 0),
  })[s];
}
// 8-bit Baby: besides moving her when a system is needed right now (B.free), move her off a busy
// system onto the least needed one when there's time.
BOT_JOBS.b8b = (me, B) => {
  const best = b8Systems().reduce((a, b) => botSysNeed(a) <= botSysNeed(b) ? a : b);
  if (me.sp || me.mimic || !G.baby || botSysNeed(G.baby) <= botSysNeed(best) + 1 || me.cool > 0) return null;
  return { key: `b8b-${G.baby}`, urgency: 15, steps: () => [B.aim(), B.act(() => { me.picking = true; }), B.aim(), B.act(() => me.def.press(me, 'to-' + best))] };
};
// The Flamethrower endo: you hear the whoosh: the fan on (the shared heat job handles off again).
BOT_JOBS.fen = (me, B) => me.here && !G.fan && B.can('fan') ? { key: `fen${me.uid}-fan`, urgency: 3, steps: () => [B.act(() => { B.free('fan'); toggleFan(); })] } : null;
// Glamrock Freddy: you hear him charging: go to CAM 9 and shock until he stops.
BOT_JOBS.gfr = (me, B) => me.charging ? { key: `gfr${me.uid}-charge`, urgency: Math.max(5, G.power / 2), steps: () => [...B.toCam('parts'), ...B.shock(), ...B.shock(), ...B.shock(), ...B.shock()] } : null;
// Sun & Moon: you hear the bells and see him in the dim office: shine him.
BOT_JOBS.sun = (me, B) => {
  if (me.stage < 0) return null;
  const S = MOON_STAGES[me.stage], a = me.def.art[S.pose];
  // (One key for his whole visit: once you know he's there, you don't need to notice him again each time he
  // creeps closer. The urgency leaves about 2.5 s to lower the monitor, aim and shine.)
  return { key: `sun${me.uid}-visit`, urgency: me.t + (MOON_STAGES.length - 1 - me.stage) * moonStep(me.lv) - 2.5, steps: () => B.flash('office', moonAim(me, 0), moonAim(me, 1), MOON_SHINE + 0.3) };
};
// Endo-01: you hear beeping but not where: check the four back cameras, shock the one he's on.
BOT_JOBS.en1 = (me, B) => {
  if (!me.room) return null;
  const order = [...BACK_CAMS].sort(() => Math.random() - 0.5);
  return { key: `en1${me.uid}-${me.room}`, urgency: (1 - me.wake) * endo1Wake(me.lv) - 4, steps: () => order.flatMap(room => [
    ...B.toCam(room), B.wait(0.25), B.act(() => { if (me.room === room) { G.shockCool = Math.min(G.shockCool, 0); camShock(); } }),
  ]) };
};
// Jackie: you hear her music: go to CAM 12 and wind her. The Mimic's Jackie: you hear running from
// one side: shut that door.
BOT_JOBS.jac = (me, B) => {
  if (me.mimic) return { key: `jac${me.uid}-run`, shut: me.side, urgency: me.run, steps: () => [B.door(me.side, true), B.until(() => me.done, 6)] };
  return me.unwinding ? { key: `jac${me.uid}-wind`, urgency: me.wind * jackieTime(me.lv), steps: () => [...B.toCam('toy'), ...B.wind()] } : null;
};
// Where Moon's middle is right now (0 = row, 1 = column), so the light follows him if he creeps closer.
function moonAim(me, k) {
  return () => {
    const S = MOON_STAGES[Math.max(0, Math.min(me.stage, MOON_STAGES.length - 1))], a = me.def.art[S.pose];
    return k === 0 ? S.at[0] + a.length / 2 : S.at[1] + artW(a) / 2;
  };
}

// ---------- the characters added on 2026-12-26 (in chars-later.js) ----------
// Vanny: her meter shows under the view. Take the mask off once it's well past half, even if something
// else wants it on (a person would rather risk that than be sure to lose to her).
BOT_JOBS.van = (me, B) => {
  if (!G.mask || me.meter < 0.6) return null;
  return { key: `van${me.uid}-off`, urgency: (1 - me.meter) * vanFill(me.lv) - 1, now: me.meter > 0.85, steps: () => [B.act(() => { if (G.mask) toggleMask(); })] };
};
// The Roller Foods: the Cupcake's tune at a door (shut it), and the Fries in the office (click them).
// (The Burger, the Fried Chicken and the Soda go by where the POINTER is: the bot's pointer keeps away from
// them, see B.movePtr and BOT_HAZARDS below. The Milkshake's flip doesn't bother the bot.)
BOT_JOBS.rlf = (me, B) => {
  const jobs = [], { cupcake, fries } = me.f;
  if (cupcake && cupcake.side) jobs.push({ key: `rlf${me.uid}-cup-${cupcake.side}`, shut: cupcake.side, urgency: cupcake.t, steps: () => [B.door(cupcake.side, true), B.until(() => !cupcake.side, 3)] });
  if (fries && fries.pos) jobs.push({ key: `rlf${me.uid}-fries-${fries.pos}`, urgency: fries.left - 1, steps: () => [...B.toOffice(),
    // Move the pointer onto them (the Burger, Chicken and Soda can catch it on the way), then click.
    B.act(() => { B.ptrBusy = true; B.goal = { r: fries.pos ? fries.pos[0] + 0.5 : B.ptr.r, c: fries.pos ? fries.pos[1] + 2 : B.ptr.c }; }),
    B.until(() => !fries.pos || Math.hypot((B.ptr.r - B.goal.r) * 2, B.ptr.c - B.goal.c) < 1, 3),
    ...B.click(me, 'fries'), B.act(() => { B.ptrBusy = false; })] });
  return jobs;
};
// What the pointer must keep away from: a list of { r, c, w } (a spot in the office and how close is too
// close, in columns) from each character that has them (BOT_HAZARDS[id](me)). botSafety says how far a spot
// is from the nearest one (rows count double), minus its size: below 0 is touching it.
const BOT_HAZARDS = {};
const botHazards = () => live().flatMap(me => BOT_HAZARDS[me.id] ? BOT_HAZARDS[me.id](me) : []);
const botSafety = (spot, hz) => Math.min(...hz.map(h => Math.hypot((spot.r - h.r) * 2, spot.c - h.c) - h.w));
// The Roller Foods: the Burger (all of him), the Fried Chicken (it creeps after the pointer), and each Soda
// drop plus where it will be in the next second or so (they fall).
BOT_HAZARDS.rlf = me => {
  const out = [], { burger, chicken, soda } = me.f;
  if (burger && burger.pos) out.push({ r: burger.pos[0] + 1, c: burger.pos[1] + 4, w: 6 });
  if (chicken) out.push({ r: chicken.r + 0.5, c: chicken.c + 3.5, w: 5 });
  if (soda) for (const d of soda.drops) for (let k = 0; k <= 4; k++) out.push({ r: d.r + k, c: d.c, w: 1.5 });
  return out;
};
