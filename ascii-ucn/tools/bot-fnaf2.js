/* =====================================================================
   tools/bot-fnaf2.js: teaches the test bot (tools/bot.js) how a careful
   player handles the FNAF 2 characters (js/chars-fnaf2.js).

   Each BOT_JOBS.<id>(me, B) looks at one character and returns what a
   player would do about it right now (see "jobs" in tools/bot.js). They
   only react to what a player could notice: a sound, the office (with
   the monitor down), a banner over the view, or the camera the bot is
   looking at. Where a player would have to search (Shadow Freddy's dark
   camera, coins for Toy Freddy), the bot searches too.

   Toy Bonnie, Toy Chica and Mangle need no job of their own: the shared
   jobs already run the heater, the audio lure and the vent door. (Luring
   Toy Bonnie first to save the heater's power was tried: it got in the
   way of the vent door and lost more nights.)
   Shadow Bonnie never gets you, so he needs none either.

   Everything sits inside { ... } so its names stay out of the shared
   global scope (only the BOT_JOBS entries are added).
   ===================================================================== */
{
  // When the bot last went looking for coins for Toy Freddy (per instance), so it doesn't sweep
  // the cameras non-stop.
  const lastSweep = new WeakMap();

  // A step that picks up every coin on the camera the bot is looking at, moving the mouse to each one.
  const grabCoins = B => {
    let at = 0;
    return B.until(() => {
      if (!onCams()) return true;
      const i = G.camCoins.findIndex(k => k.room === G.camRoom);
      if (i < 0) return true;
      if (!at) at = G.real + B.p.aim * rand(0.8, 1.3);
      if (G.real >= at) { collectCoin(i); at = 0; }
      return false;
    }, 6);
  };
  // Steps that go through every camera (starting from the one on screen) and grab the coins on each.
  // `stop()` true ends the sweep early (the steps after it are dropped).
  const coinSweep = (B, stop) => {
    const start = Math.max(0, CAM_ORDER.indexOf(G.camRoom));
    const rooms = [...CAM_ORDER.slice(start), ...CAM_ORDER.slice(0, start)];
    const steps = [];
    for (const room of rooms) {
      steps.push(B.act(() => { if (!stop()) { if (G.mask) toggleMask(); setCam(room); } }), B.wait(0.3), grabCoins(B));
      // Done already? Drop the rest of the sweep.
      const check = B.until(() => { if (stop()) steps.length = steps.indexOf(check) + 1; return true; }, 0);
      steps.push(check);
    }
    return steps;
  };

  // ---------- Toy Freddy ----------
  // You hear him come in, read his caption and see his box: pay him. Without enough coins, sweep the
  // cameras for coins first, then pay. While he's away, a careful player who knows he's coming keeps
  // a few coins saved: a coin sweep at most every 10 seconds while there aren't enough. (With a sweep
  // only every 25 s the bot lost to him 5/10 (average) and 9/10 (beginner): coins only stay 14 s.)
  BOT_JOBS.tfr = (me, B) => {
    if (me.state === 'ask') {
      if (G.coins >= me.cost) return { key: `tfr${me.uid}-pay`, urgency: me.t, steps: () => B.click(me, 'pay') };
      return { key: `tfr${me.uid}-coins`, urgency: me.t, steps: () => {
        const steps = coinSweep(B, () => G.coins >= me.cost || me.state !== 'ask');
        steps.push(...B.click(me, 'pay'));
        return steps;
      } };
    }
    const need = me.sp ? tfrSpCost(me.visits + 1) : TFR_COST;
    if (G.coins >= need || G.real - (lastSweep.get(me) || -99) < 10) return null;
    return { key: `tfr${me.uid}-save`, urgency: 40, steps: () => {
      lastSweep.set(me, G.real);
      return coinSweep(B, () => G.coins >= need || me.state === 'ask');
    } };
  };

  // ---------- BB and JJ ----------
  // You hear the laugh (or the giggle) at the end of the ducts: put the mask on until they crawl back.
  for (const id of ['bb', 'jj']) BOT_JOBS[id] = (me, B) => {
    if (!isEnd('duct', me.room) || !me.cued) return null;
    return { key: `${id}${me.uid}-mask`, mask: true, urgency: reactWindow(me.lv) - me.endT,
      steps: () => [B.mask(true), B.until(() => !isEnd('duct', me.room) || me.done, 4)] };
  };

  // ---------- The Puppet ----------
  // A careful player winds the box before the warning: they know about how long it lasts, so once it's
  // been a while (about 60% left) they go to CAM 6 and wind it, more urgently the longer it's been.
  // The chime and banner below 35% are the reminder. Already looking at CAM 6 (the bar is on screen)?
  // Wind it up whenever it isn't nearly full. If winding can't work because Phantom Chica switched the
  // sound system off (the REBOOT SOUND button shows), reboot it first.
  BOT_JOBS.pup = (me, B) => {
    if (me.out) return null;
    const left = me.wind / pupDrain(me.lv);   // about how many seconds it has left
    if (sysOff('sound')) {
      if (me.wind >= 60 || !G.soundOff || G.rebootT > 0) return null;   // 8-bit Baby on it: her own job moves her
      return { key: `pup${me.uid}-reboot`, urgency: left, steps: () => [B.act(rebootSound)] };
    }
    if (viewing('prize') && me.wind < 85) return { key: `pup${me.uid}-topup`, urgency: Math.min(left, 20), now: true, steps: () => [B.aim(), ...B.wind()] };
    if (me.wind >= 60) return null;
    return { key: `pup${me.uid}-wind`, urgency: left, steps: () => [...B.toCam('prize'), B.aim(), ...B.wind()] };
  };

  // ---------- Withered Bonnie ----------
  // You hear his groan and see him in the office: mask on, and keep it on until he's gone.
  BOT_JOBS.wbn = (me, B) => me.present ? { key: `wbn${me.uid}-mask`, mask: true, urgency: me.left,
    steps: () => [B.mask(true), B.until(() => !me.present || me.done, 6)] } : null;

  // ---------- Withered Freddy ----------
  // He makes no sound, so the bot only knows what it SEES: him in a doorway while the monitor is down,
  // or his hall camera suddenly empty while it's looking at it. With the monitor up and no sign, a careful
  // player glances at the office every few seconds (a new job every 4 s while the monitor is up).
  BOT_JOBS.wfr = (me, B) => {
    const mem = (B.wfr = B.wfr || {});
    if (me.side) {
      const hall = HALL_OF[me.side];
      if (!G.cam || viewing(hall)) mem[me.uid] = true;   // noticed
      if (mem[me.uid]) return { key: `wfr${me.uid}-door-${me.side}`, shut: me.side, urgency: wfrWindow(me.lv) - me.doorT,
        steps: () => [B.door(me.side, true), B.until(() => !me.side || me.done, 6)] };
    } else mem[me.uid] = false;
    if (G.cam && !me.mimic) return { key: `wfr${me.uid}-glance-${Math.floor(G.real / 4)}`, urgency: 6, steps: () => [...B.toOffice(), B.wait(0.3)] };
    return null;
  };

  // ---------- Shadow Freddy ----------
  // The blinking symbol says he's out (not where). Go through the cameras; on the one that's black,
  // sweep the flashlight across it until he shows up in the beam, then hold the light on him.
  BOT_JOBS.sfr = (me, B) => {
    if (me.state !== 'on') return null;
    const room0 = me.room;
    // A careful player knows the search itself takes a while (about a second a camera), so it counts as
    // urgent well before his time is nearly up.
    return { key: `sfr${me.uid}-${room0}`, urgency: me.t - 12, steps: () => {
      const start = Math.max(0, CAM_ORDER.indexOf(G.camRoom));
      const rooms = [...CAM_ORDER.slice(start), ...CAM_ORDER.slice(0, start)];
      const gone = () => me.done || me.state !== 'on' || me.room !== room0;
      const steps = [];
      for (const room of rooms) {
        steps.push(B.act(() => { if (!gone()) { if (G.mask) toggleMask(); setCam(room); } }), B.wait(0.3));
        // Is this the black camera? Then sweep it. (Only what's on screen: the picture is black.)
        const spots = [[3, 6], [3, 15], [3, 24], [3, 33], [7, 33], [7, 24], [7, 15], [7, 6]];
        let k = 0, next = 0, found = 0;
        const sweep = B.until(() => {
          if (gone() || !viewing(room)) { flashKey = false; if (gone()) steps.length = steps.indexOf(sweep) + 1; return true; }
          if (me.room !== room) return true;      // a normal picture: try the next camera
          if (sysOff('light')) return false;      // no flashlight (BB took it): wait for it
          // Can you see any part of him in the beam?
          const seen = [0, 1, 2].some(dr => [0, 1, 2, 3, 4].some(dc => lit('feed', me.r + dr, me.c + dc)));
          if (seen && !found) found = G.real + B.p.aim * rand(0.8, 1.3);   // spotted: move onto him
          if (found && G.real >= found) { aim.where = 'feed'; aim.r = me.r + 1; aim.c = me.c + 2; flashKey = true; return false; }
          if (!found && G.real >= next) {
            const [r, c] = spots[k++ % spots.length];
            aim.where = 'feed'; aim.r = r; aim.c = c; flashKey = true;
            next = G.real + B.p.aim * 0.6 * rand(0.8, 1.3);   // a quick sweep, a bit faster than a careful aim
          }
          return false;
        }, 30);
        steps.push(sweep);
      }
      return steps;
    } };
  };
}
