/* =====================================================================
   tools/bot-fnaf3-4.js: teaches the test bot (tools/bot.js) how a
   careful player handles the FNAF 3 and FNAF 4 characters
   (js/chars-fnaf3-4.js).

   Like every bot plugin, each job only reacts to what a player could
   notice: a sound, something in the office while the monitor is down,
   or something on the camera the bot is looking at. Phantom Chica's
   cupcakes are SEARCHED for, one camera at a time.

   Springtrap needs no job of his own: the shared vent door job
   (bot.js) already shuts the vent door when he bangs at the end.

   What the bot remembers between frames lives in B.f34 (B is one
   night's bot), so this file adds no top-level names.
   ===================================================================== */

// ---------- Phantom Freddy ----------
// You hear his breath from one side and see him forming in that window: shine the window until he's
// gone (PFR_FADE seconds of light at most).
BOT_JOBS.pfr = (me, B) => {
  if (me.state !== 'form') return null;
  const [wr, wc] = WINDOW_SPOTS[me.side];
  return { key: `pfr${me.uid}-${me.side}`, urgency: (1 - me.form) * pfrFormTime(me.lv) - 1.5,   // - 1.5: time to aim and shine
    steps: () => [...B.flash('office', wr + 1, wc + 2.5, me.form * PFR_FADE + 0.4), B.until(() => me.state !== 'form' || me.done, 1)] };
};

// ---------- Phantom Chica ----------
// You hear her and see her in the office (and the cupcake counter): search the cameras one by one, in
// camera order, and click a cupcake whenever the camera you're on shows one. Each camera is one short
// job, so more urgent things can still come first between cameras.
BOT_JOBS.pch = (me, B) => {
  const mem = (B.f34 = B.f34 || {});
  const key = 'pch' + me.uid;
  // After her jumpscare the sound system is off (you saw the jumpscare and the note): press T to reboot
  // it, soon, because the music boxes (the Puppet, Jackie) can't be wound until it's back.
  const reboot = G.soundOff && G.rebootT <= 0 && !me.mimic
    ? { key: 'pch-reboot', urgency: 2.5, steps: () => [B.act(rebootSound)] } : null;
  if (me.state !== 'cups' || !me.cups.length) { delete mem[key]; return reboot; }
  const m = mem[key] = mem[key] || { looked: [] };
  // Every camera checked and some still missing (it can't happen, but just in case): start over.
  if (m.looked.length >= CAM_ORDER.length) m.looked = [];
  const room = CAM_ORDER.find(r => !m.looked.includes(r));
  // Urgency: the time left once the unchecked cameras (about 1.8 s each) are searched, plus 8 because
  // failing her doesn't kill you, so anything deadly that's close comes first.
  const left = CAM_ORDER.length - m.looked.length;
  // Never below 2.5, so Nightmare BB's jobs (1.9 and 1) still come before raising the monitor.
  return [reboot, { key: `pch${me.uid}-look-${room}`, urgency: Math.max(2.5, me.t - left * 1.8 + 8), now: m.looked.length > 0,
    steps: () => [
      ...B.toCam(room),
      B.act(() => { if (!m.looked.includes(room)) m.looked.push(room); }),
      // Looking over the picture (and moving the mouse to the cupcake, if there's one).
      B.aim(),
      B.act(() => { if (viewing(room) && me.cups.includes(room)) me.def.press(me, 'cup-' + room); }),
    ] }];
};

// ---------- the Crying Child ----------
// You hear him sob and see him and the cake in the office: click the cake, then him.
BOT_JOBS.cry = (me, B) => {
  if (me.state !== 'here') return null;
  // Urgency: his time left, minus about 2.5 s to lower the monitor and make both clicks.
  return { key: `cry${me.uid}-${me.at}`, urgency: me.t - 2.5,
    steps: () => [...B.toOffice(), ...(me.holding ? [] : B.click(me, 'cake')), ...B.click(me, 'child')] };
};

// ---------- Nightmare Freddy ----------
// You hear each Freddle's jingle and see them on the desk: while you're at it, shine EVERY Freddle on
// the desk, oldest first (a person sweeps along the desk instead of making one trip per Freddle).
// Nightmare Freddy (ASCII Nights' rules): Freddles land with a jingle. Two on the desk: clear them before a
// third makes him come (the third brings a growl, and then only nfrArrive seconds are left). Once he's in:
// the mask on, and keep it on for the rest of the night (the job never ends, so `mask: true` holds it).
BOT_JOBS.nfr = (me, B) => {
  if (me.present) return { key: `nfr${me.uid}-in`, mask: true, urgency: Math.max(0, me.deadline - G.real), steps: () => [B.mask(true)] };
  const here = [0, 1, 2].filter(i => me.freddles[i]);
  if (!here.length) return null;
  const spot = i => [NFR_SPOTS[i][0], NFR_SPOTS[i][1] + 1.5];   // + 1.5: the middle of the 4-wide Freddle
  // Urgency: with all three there, the time before he comes minus about 3 s to lower the monitor, aim and
  // shine; with fewer, it can wait a while (but not forever: the next one could be the third).
  const urgency = here.length === 3 ? nfrArrive(me.lv) - me.fullT - 3 : here.length === 2 ? 8 : 20;
  return { key: `nfr${me.uid}-desk`, urgency,
    steps: () => {
      const order = [0, 1, 2].filter(i => me.freddles[i]);
      return [
        ...B.flash('office', ...spot(order[0]), NFR_SHINE + 0.15),
        // The others: just move the light along the desk.
        ...order.slice(1).flatMap(i => [B.aim(), { hold: NFR_SHINE + 0.15, flash: { where: 'office', r: spot(i)[0], c: spot(i)[1] } }]),
      ];
    } };
};

// ---------- Nightmare Foxy ----------
// Outside: you hear his footsteps reach a door: shut it until the BONK. (The side is in the sound: they
// always alternate, and the footsteps are panned.) Inside: every creep scrapes, so you know how close
// he is: shine him back to the far stage.
BOT_JOBS.nfx = (me, B) => {
  if (!me.inside) {
    if (me.step < NFX_STEPS) return null;
    return { key: `nfx${me.uid}-door-${me.side}`, shut: me.side, urgency: reactWindow(me.lv) - me.doorT,
      steps: () => [B.door(me.side, true), B.until(() => me.step < NFX_STEPS || me.inside || me.done, 6), B.door(me.side, false)] };   // open it again right after the BONK (doors cost power)
  }
  if (me.stage < 2) return null;
  const S = NFX_NEAR[Math.min(3, me.stage)];
  return { key: `nfx${me.uid}-in-${me.stage}`, urgency: (4 - me.stage) * NFX_CREEP - 1.5,
    steps: () => B.flash('office', ...S.aim, NFX_PUSH + 0.15) };
};

// ---------- Jack-O Bonnie ----------
// You see him forming on the left of the office (once he's a bit visible, and only with the monitor
// down), or hear his music once he's over halfway: mask on until he's gone.
BOT_JOBS.job = (me, B) => {
  const mem = (B.f34 = B.f34 || {});
  const key = 'job' + me.uid;
  if (me.state !== 'form') { delete mem[key]; return null; }
  if ((!G.cam && me.form > 0.15) || me.form > 0.5) mem[key] = true;
  if (!mem[key]) return null;
  const speed = 0.5 + 1.5 * heatFrac();
  return { key: `job${me.uid}-mask`, mask: true, urgency: (1 - me.form) * jobFormTime(me.lv) / speed,
    steps: () => [B.mask(true), B.until(() => me.state !== 'form' || me.done, 12)] };
};

// ---------- Jack-O Chica ----------
// No sound at all: you only see the fog when you look at the office (monitor down). Sweep the
// flashlight over the thickest patches, a few spots per job, staying away from a sleeping Nightmare
// BB (shining him asleep is deadly).
BOT_JOBS.joc = (me, B) => {
  const mem = (B.f34 = B.f34 || {});
  const key = 'joc' + me.uid;
  if (!me.foggy) { delete mem[key]; return null; }
  if (G.cam) return null;          // the fog can't be seen from the cameras
  const cells = OFFICE_W * OFFICE_H;
  const mean = me.fog.flat().reduce((a, b) => a + b, 0) / cells;
  const urgency = me.state === 'roll' ? (JOC_FULL - mean) / (jocFill(me.lv) * 1.2) : 20 + (JOC_FULL - mean) * 20;
  const started = mem[key];
  mem[key] = true;
  return { key: `joc${me.uid}-sweep`, urgency, now: !!started, steps: () => {
    // Pick the 3 spots where the light would clear the most VISIBLE fog (a person aims at what they
    // see), using a copy of the fog so each spot counts only what the earlier ones leave.
    const fog = me.fog.map(row => row.map(f => f >= JOC_SHOW ? f : 0));
    const bb = isOn('nbb') && !G.dark && inst('nbb') && !inst('nbb').awake;
    const covers = (r, c, rr, cc) => ((rr - r) / BEAM_R) ** 2 + ((cc - c) / BEAM_C) ** 2 <= 1;
    const steps = [];
    for (let n = 0; n < 3; n++) {
      let best = null;
      for (let r = 1; r < OFFICE_H; r += 2) for (let c = 2; c < OFFICE_W; c += 3) {
        if (bb && ((r - NBB_AIM[0]) / BEAM_R) ** 2 + ((c - NBB_AIM[1]) / BEAM_C) ** 2 <= 4) continue;   // well clear of BB
        let sum = 0, most = 0;
        for (let rr = Math.max(0, r - 3); rr <= r + 3 && rr < OFFICE_H; rr++) for (let cc = Math.max(0, c - 5); cc <= c + 5 && cc < OFFICE_W; cc++) {
          if (covers(r, c, rr, cc)) { sum += fog[rr][cc]; most = Math.max(most, fog[rr][cc]); }
        }
        if (!best || sum > best.sum) best = { r, c, sum, most };
      }
      if (!best || best.sum <= 0) break;
      for (let rr = 0; rr < OFFICE_H; rr++) for (let cc = 0; cc < OFFICE_W; cc++) if (covers(best.r, best.c, rr, cc)) fog[rr][cc] = 0;
      steps.push(...B.flash('office', best.r, best.c, Math.min(0.6, best.most / JOC_CLEAR + 0.1)));
    }
    return steps;
  } };
};

// ---------- Nightmare BB ----------
// He sits in the office in plain sight. A careful player who has him on tonight takes a moment to
// glance at him every time the monitor goes down (the "glance" job: it just waits one reaction time
// before anything raises the monitor again). If he's awake (you see it, and hear his giggle), shine
// him before raising the monitor.
BOT_JOBS.nbb = (me, B) => {
  const mem = (B.f34 = B.f34 || {});
  if (mem.nbbCam && !G.cam) mem.nbbDown = G.real;   // the monitor just went down
  mem.nbbCam = G.cam;
  if (G.dark || G.cam) return null;
  const down = mem.nbbDown || 0;
  // The glance: one reaction time looking at him, once per lowering. Urgency 1.9: it comes before most
  // things that would raise the monitor, but something about to strike (a Golden Freddy) can still
  // interrupt it. (A B.until step, so there is no pause after it.)
  if (mem.nbbGlanced !== down) return { key: `nbb${me.uid}-glance-${down}`, urgency: 1.9, now: true, steps: () => {
    const until = G.real + B.p.react * rand(0.8, 1.3);
    return [B.until(() => {
      if (G.real < until) return false;
      mem.nbbGlanced = down;      // done looking
      return true;
    }, 3)];
  } };
  // After the glance you know if he's awake (`now`: the glance was the noticing). Urgency 1: before
  // anything that raises the monitor (he only gets you then). But if Golden Freddy is slumped in the
  // office too (seen in the same glance), his mask tap comes first: BB waits (urgency 3), and the
  // monitor can't go up with the mask on anyway.
  const golden = live().some(o => o.id === 'gol' && o.active);
  if (me.awake) return { key: `nbb${me.uid}-awake-${down}`, urgency: golden ? 3 : 1, now: true,
    steps: () => B.flash('office', ...NBB_AIM, NBB_SHINE + 0.15) };
  return null;
};

// ---------- Phantom Foxy ----------
// You see him (and hear the static) when you lower the monitor: shine him until he fades.
BOT_JOBS.pfx = (me, B) => me.here && !G.dark ? { key: `pfx${me.uid}-here`, urgency: me.left - 1, now: !G.cam,
  steps: () => [...B.flash('office', ...PFX_AIM, PFX_SHINE + 0.2), B.until(() => !me.here || me.done, 1)] } : null;

// ---------- Phantom Puppet ----------
// You see his face on the camera you're looking at (and heard his hum): look away straight away, to
// the next camera along (or lower the monitor if that's what the bot was doing anyway).
BOT_JOBS.ppu = (me, B) => {
  if (!me.room || !viewing(me.room) || me.lookT <= 0) return null;
  return { key: `ppu${me.uid}-away-${me.room}`, urgency: ppuLook(me.lv) - me.lookT - 0.5, now: true,
    steps: () => [B.act(() => { if (viewing(me.room)) toggleCam(); })] };
};

// Nightmarionne: a player sees him on the camera and leaves it before a stage goes up (switching to the
// next thing, or lowering the monitor). He's only a job while you're on his camera.
BOT_JOBS.nma = (me, B) => {
  if (!viewing(me.room)) return null;
  return {
    key: `nma${me.uid}-${me.room}-${me.stage}`,
    urgency: nmaDwell(me.lv) - me.watch - 0.5,
    steps: () => [B.act(() => { if (viewing(me.room)) toggleCam(); })],
  };
};
