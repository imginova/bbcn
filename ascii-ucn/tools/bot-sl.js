/* =====================================================================
   tools/bot-sl.js: teaches the test bot (tools/bot.js) how to handle
   the Sister Location characters (js/chars-sl.js): Circus Baby,
   Ballora, Funtime Freddy, Funtime Foxy, Bonnet and Lolbit.

   Each BOT_JOBS.<id> looks at one character and returns what a player
   would do about it right now, using only what a player could notice:
   a sound, the office (monitor down) or the camera being watched.
   ===================================================================== */

// Circus Baby: you hear each of her steps, from her side (the giggle when she reaches the hall), so a
// careful player knows roughly where she is. Check that camera first, then the other two on her way,
// and SHOCK the one she's on. Each shock sends her back a stage, which is a new job, so the bot follows
// her back to the start.
BOT_JOBS.cbb = (me, B) => {
  if (me.stage === 0) return null;
  const route = CBB_ROOMS[me.side];
  const guess = route[me.stage - 1];
  const order = [guess, ...route.filter(r => r !== guess).reverse()];
  return {
    key: `cbb${me.uid}-${me.side}-${me.stage}`,
    urgency: [0, 20, 10, 4][me.stage],
    steps: () => order.flatMap(room => [
      ...B.toCam(room), B.wait(0.25),
      // Only shock when she's on the picture you're looking at.
      B.until(() => G.shockCool <= 0 || me.stage === 0 || CBB_ROOMS[me.side][me.stage - 1] !== G.camRoom, 3),
      B.act(() => { if (me.stage > 0 && CBB_ROOMS[me.side][me.stage - 1] === G.camRoom && G.shockCool <= 0) camShock(); }),
    ]),
  };
};

// Ballora: you hear her music from one side, getting louder: shut that door before it's loudest and keep
// it shut until it gets quieter. With SP Ballora the night is silent, but a banner over the view (office
// and monitor) says which side her music comes from, so she's noticed the same way.
BOT_JOBS.bal = (me, B) => {
  if (me.state !== 'come' && me.state !== 'peak') return null;
  const key = `bal${me.uid}-${me.side}`;
  // Once the door is shut there's nothing to DO, only to keep it shut (the `shut` flag stops anyone
  // opening it), so the job gets a low urgency and the bot is free for other things meanwhile.
  if (G.doors[me.side]) return { key: key + '-keep', shut: me.side, urgency: 40, now: true, steps: () => [B.door(me.side, true)] };
  return {
    key, shut: me.side,
    urgency: me.state === 'peak' ? 0 : me.t,
    steps: () => [B.door(me.side, true)],
  };
};

// Funtime Freddy: you hear his line (and read the caption): shut his side for the Bon-Bon line, the
// other side for the surprise line, and keep it shut until he's gone.
BOT_JOBS.ffr = (me, B) => {
  if (me.state !== 'talk') return null;
  return {
    key: `ffr${me.uid}-${me.target}`, shut: me.target,
    urgency: me.t,
    steps: () => [B.door(me.target, true), B.until(() => me.state !== 'talk' || me.done, 6)],
  };
};

// Funtime Foxy (reworked like ASCII FNAF 2's): the only way to know the next show's time is to read the
// sign on CAM 7. So: if the bot hasn't read the current sign yet, check CAM 7 when there's time; once it
// knows the time (B.ffxKnown), be on CAM 7 a few seconds before it and stay until the applause.
BOT_JOBS.ffx = (me, B) => {
  if (me.show === null) return null;
  B.ffxKnown = B.ffxKnown || {};
  if (viewing('aud')) B.ffxKnown[me.uid] = me.show;   // reading the sign
  if (B.ffxKnown[me.uid] !== me.show) {
    return { key: `ffx${me.uid}-read-${me.show}`, urgency: 12, steps: () => [...B.toCam('aud'), B.wait(0.4)] };
  }
  const left = (me.show - G.t) / G.timeMult;   // real seconds until the show
  if (left > 6) return null;                    // not yet: the clock says there's time
  return {
    key: `ffx${me.uid}-show-${me.show}`,
    urgency: left - 1.5,
    steps: () => { const show = me.show; return [...B.toCam('aud'), B.until(() => me.show !== show || me.done || G.over, 12)]; },
  };
};

// Bonnet: you hear her beep-beep as she starts running: lower the monitor and click her nose before
// she gets across. (Each run is a new job: SP Bonnet turns round after every boop.)
BOT_JOBS.bnt = (me, B) => {
  if (!me.run) return null;
  const left = me.dir > 0 ? (OFFICE_W - me.x) / me.speed : (me.x + 5) / me.speed;
  return {
    key: `bnt${me.uid}-${me.dir}`,
    urgency: left - 1.2,   // minus about the time to lower the monitor and aim at her nose

    steps: () => [...B.toOffice(), ...B.click(me, 'nose')],
  };
};

// Lolbit: her LOL screen covers the view and blocks clicks, so type L, O, L straight away.
BOT_JOBS.lol = (me, B) => {
  if (me.state !== 'up') return null;
  return {
    key: `lol${me.uid}-up`,
    urgency: 1.5,
    steps: () => ['l', 'o', 'l'].map(k => B.act(() => { if (me.state === 'up') me.def.key(me, k); })),
  };
};

// Bidybab: you hear her squeaking, but not where: check one of her two cameras (a guess), then the other
// if she isn't there, and click her as fast as a person can (about 7 clicks a second).
BOT_JOBS.bid = (me, B) => {
  if (!me.room) return null;
  const guess = pick(BIDY_ROOMS);
  const order = guess === me.room ? [guess] : [guess, me.room];
  return {
    key: `bid${me.uid}-${me.room}`,
    urgency: me.t - 3,
    steps: () => [
      ...order.flatMap(room => [...B.toCam(room), B.wait(0.3)]),
      B.aim(),
      // (Each click is an `until` that's done at once, not an `act`: acts wait the profile's `gap` after them,
      // which is right for separate actions but far too slow for clicking one thing over and over.)
      ...Array.from({ length: bidyClicks(me.lv) }, () => [B.until(() => { if (me.room) me.def.press(me, 'bid'); return true; }), B.wait(0.15)]).flat(),
    ],
  };
};
