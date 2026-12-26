/* =====================================================================
   tools/bot-ps.js: teaches the test bot (tools/bot.js) the Pizzeria
   Simulator characters from js/chars-ps.js.

   Each BOT_JOBS.<id>(me, B) looks at one character and returns what a
   PLAYER would do about it right now (see "jobs" in bot.js). Every job
   starts from something a person could notice: a sound, a caption,
   something in the office (monitor down), or Orville's cards (they show
   over everything). The bot's reaction delay covers the time it takes
   to hear it or read it.

   Happy Frog and Molten Freddy need almost nothing here: bot.js already
   lures duct crawlers back and shuts the vent door when a vent crawler
   clanks close.
   ===================================================================== */

// Happy Frog needs no job of her own any more: bot.js keeps the (now permanent) audio lure on the room of
// whichever lure-able duct crawler is closest, and she's first in line, since the heater does nothing
// to her.

// Orville Elephant: you hear the trumpet and see 5 cards: read them and click the highest one.
BOT_JOBS.orv = (me, B) => me.cards ? {
  // (Reading the cards and clicking takes about 1.5 s, so the urgency is the time left minus that.)
  key: `orv${me.uid}-${me.cards.join('-')}`, urgency: me.left - 1.5,
  steps: () => [B.wait(0.3), ...B.click(me, 'card' + (me.cards ? me.cards.indexOf(Math.max(...me.cards)) : 0))],
} : null;

// Rockstar Freddy: you hear his jingle and greeting: switch the heater on. Once he's gone (you hear
// him sputter off), switch it off again if no duct crawler needs it. bot.js leaves the heater alone
// while Rockstar Freddy is on tonight, so this job does the switching off.
BOT_JOBS.rfr = (me, B) => {
  // It's one key press (Q), and his RFR_WARM seconds of warming then run while you do other things, so
  // a careful player presses it straight away: a low urgency (at most 1).
  // If 8-bit Baby sits on the heater, move her off first (B.free; B.can says the heater would work then).
  if (me.here && !G.heater && B.can('heater')) return { key: `rfr${me.uid}-heat`, urgency: Math.min(1, me.t - RFR_WARM), steps: () => [B.act(() => { B.free('heater'); heaterKey = true; })] };
  const anyHere = live().some(o => o.id === 'rfr' && o.here);
  const ductClose = live().some(o => o.def.sys === 'duct' && o.def.heat && o.room && DUCTS[o.room].dist >= 1 && DUCTS[o.room].dist <= 2);
  if (!anyHere && G.heater && !ductClose && me === live().find(o => o.id === 'rfr')) {
    return { key: 'rfr-heater-off', urgency: 20, steps: () => [B.act(() => { heaterKey = false; })] };
  }
  return null;
};

// Rockstar Bonnie: a player who knows he's on saves coins for his guitar. While it isn't paid for:
// buy it as soon as there are enough coins, and otherwise look through the cameras for coins (the
// shared coin job grabs any coin on the camera being looked at). The hunt is a low-priority job, so
// every real threat still comes first; its urgency (34) is just under the beartrap's (35), because
// someone saving for a 10-30 coin guitar wouldn't spend 18 on a beartrap first.
BOT_JOBS.rsb = (me, B) => {
  if (me.paid) return null;
  if (G.coins >= guitarCost()) return { key: `rsb${me.uid}-buy`, urgency: 5, steps: () => [...B.toTab('shop'), B.aim(), B.act(() => buy('guitar'))] };
  // Sweep the cameras in order, 4 at a time, carrying on next time from where it stopped (B.psSweep).
  // On each, if a coin is in the picture, move the mouse to it and click it. (The shared coin job can't
  // do it here: it would have to wait until this job is over.)
  const coinHere = () => G.cam && G.tab === 'cams' ? G.camCoins.findIndex(k => k.room === G.camRoom) : -1;
  return { key: `rsb${me.uid}-hunt-${Math.floor(G.real / 4)}`, urgency: 34, steps: () => {
    const start = B.psSweep || 0;
    B.psSweep = (start + 4) % CAM_ORDER.length;
    return [0, 1, 2, 3].flatMap(i => {
      let aimFrom = 0;
      return [...B.toCam(CAM_ORDER[(start + i) % CAM_ORDER.length]),
        B.until(() => { if (coinHere() < 0) return true; if (!aimFrom) aimFrom = G.real; return G.real - aimFrom >= B.p.aim; }, 2),
        B.act(() => { const k = coinHere(); if (k >= 0) collectCoin(k); })];
    });
  } };
};

// Music Man: you hear cymbals from one side: shut that door and keep it shut until they stop. Then
// (the silence takes a moment to notice) open it again; if he starts again, the first job comes back.
BOT_JOBS.mus = (me, B) => {
  if (me.state === 'clash') return {
    key: `mus${me.uid}-clash-${me.side}-${me.rounds}`, shut: me.side, urgency: reactWindow(me.lv) + MUS_EXTRA - me.openT,
    steps: () => [B.door(me.side, true), B.until(() => me.state !== 'clash' || me.done, 6)],
  };
  if (me.state === 'hush' && G.doors[me.side]) return {
    key: `mus${me.uid}-hush-${me.rounds}`, urgency: 6,
    steps: () => [B.door(me.side, false)],
  };
  return null;
};

// Helpy: you hear his squeak: lower the monitor, find him in the office and click him.
BOT_JOBS.hlp = (me, B) => me.spot ? {
  key: `hlp${me.uid}-${me.at}`, urgency: me.left,
  steps: () => [...B.toOffice(), ...B.click(me, 'helpy')],
} : null;

// The clowns: you hear the honk and read the order: go to CAM 10, hold that drink's tap until the cup
// is full, then lower the monitor to hand it over.
// Fetching a drink takes about 5 seconds, so its urgency is the time left minus that: a careful player
// starts early enough to finish.
for (const id of ['lem', 'fru']) BOT_JOBS[id] = (me, B) => me.want ? {
  key: `${id}${me.uid}-want-${Math.round(me.since)}`, urgency: me.t - 5,
  steps: () => [
    ...B.toCam('kitchen'),
    // Something else already in the cup (you can see its color): pour it out first.
    ...(G.cup.fill > 0 && G.cup.liquid !== CLOWN_DRINK[me.id] ? [B.aim(), B.act(emptyCup)] : []),
    B.aim(),
    B.act(() => startPour(CLOWN_DRINK[me.id])),
    B.until(() => G.cup.fill >= 100 || !G.cam || G.camRoom !== 'kitchen', 5),
    B.act(stopPour),
    B.act(() => { if (G.cam) toggleCam(); }),
  ],
} : null;

// Candy Cadet: read his caption. One of his two orders: shut that door until he's satisfied (the
// shared job opens it again afterwards). The reaction delay is the time it takes to read the line.
BOT_JOBS.cad = (me, B) => me.order ? {
  key: `cad${me.uid}-${me.order.at}`, shut: me.order.side, urgency: me.order.t,
  steps: () => [B.door(me.order.side, true), B.until(() => !me.order || me.done, 4)],
} : null;

// Molten Freddy: bot.js shuts the vent door when vent crawlers clank close. His laugh at the end of the
// vent is a second, louder cue: shut the vent door right away.
BOT_JOBS.mol = (me, B) => isEnd('vent', me.room) && !G.ventDoor ? {
  key: `mol${me.uid}-laugh`, shut: 'V', urgency: reactWindow(me.lv) - me.endT,
  steps: () => [B.ventDoor(true)],
} : null;

// Rockstar Foxy: the bot saw Pickles' sign (it flies across everything) and remembers the number. When
// Foxy asks, it types it in and presses Enter.
BOT_JOBS.rfx = (me, B) => {
  if (me.state !== 'ask') return null;
  return {
    key: `rfx${me.uid}-ask`,
    urgency: me.t - 2,
    // It looks at what's typed already (the job can be interrupted and start again): a wrong start is
    // deleted, then each missing digit is typed quickly (an `until` done at once: acts wait the profile's
    // `gap`, too slow for typing), then Enter.
    steps: () => [B.aim(), ...Array.from({ length: 2 * RFX_DIGITS + 2 }, () => [B.until(() => {
      const want = String(me.count);
      if (me.state !== 'ask' || me.typed === want) return true;
      me.def.key(me, want.startsWith(me.typed) ? want[me.typed.length] : 'Backspace');
      return true;
    }), B.wait(0.2)]).flat(), B.act(() => { if (me.state === 'ask' && me.typed === String(me.count)) me.def.key(me, 'Enter'); })],
  };
};
// Nedd Bear: you hear him clank closer in the right vent and growl at the end. Once he's two rooms from
// the end (or at it), go to the VENTS tab and place the shock between him and the end (on him at the
// end), so he backs away from it.
BOT_JOBS.ned = (me, B) => {
  if (!me.room || MAPS.vent.rooms[me.room].dist > 2) return null;
  const atEnd = isEnd('vent', me.room);
  return {
    key: `ned${me.uid}-${me.room}`,
    urgency: atEnd ? neddWindow(me.lv) - me.endT - 4 : 6 + MAPS.vent.rooms[me.room].dist,
    steps: () => [...B.toTab('vents'), B.aim(), B.until(() => !G.vshock && G.vshockCool <= 0, 9),
      B.act(() => { B.free('vents'); if (!G.vshock) placeVentShock(isEnd('vent', me.room) ? me.room : stepRoom('vent', me.room)); }),
      B.until(() => !G.vshock, 5)],
  };
};
