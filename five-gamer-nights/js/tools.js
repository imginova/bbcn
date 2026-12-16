/* =====================================================================
   tools.js: the office tools that came with the salvage locations
   (2026-12-02). Like game.js, these are RULES: they change G, and
   render.js draws the result.

     tokens       earned during a night (coins on the cameras, sending
                  someone away), spent in the SHOP tab on the monitor
     the shop     a battery pack, and the beartrap (an extra life)
     the vents    a 3 x 3 map on the VENTS tab, with the audio lure
     heat         the heater (pushes vent crawlers back), the fan, and the
                  temperature (too hot and you pass out)
     the shock    the controlled shock: zaps the camera you're on

   Tokens, the shop and the heat are on every night, the story nights
   too (on request, 2026-12-02: "have tokens and heat appear on all of
   the nights"). The monitor has tabs: CAMS (the cameras), VENTS (only
   on nights with someone in the vents) and SHOP.
   ===================================================================== */

// The heat isn't a character, but it can still "get you", so it has a name and a jumpscare like one.
const HEAT = { id: 'heat', name: 'The heat', how: 'made you pass out' };

// ---------- setting up a night ----------
// Called by newGame (game.js) once G exists: adds everything the tools need to G.
function newTools() {
  Object.assign(G, {
    tab: 'cams',                    // which monitor tab is showing: 'cams', 'vents' or 'shop'
    tokens: 0,                     // tokens tonight (can be a half: Collector and Bear change pay 1.5)
    coin: null,                     // the coin on the cameras: { room, until } or null
    coinT: rand(...COIN_WAIT),      // seconds until the next coin turns up
    stock: Object.fromEntries(SHOP.map(item => [item.id, item.stock])),   // what's left in the shop tonight
    traps: 0,                       // beartraps set (extra lives)
    deathCoins: 0,                  // death coins bought but not used yet
    gone: [],                       // ids removed with a death coin tonight
    snapUntil: 0, snapWho: '',      // the "SNAP!" message after a beartrap catches someone
    lureCd: 0, lureAt: null,        // the audio lure: seconds until the next one, and where the last one played
    heater: false, fan: false,
    temp: TEMP_START,
    shockCd: 0, zapUntil: 0,        // the shock: seconds until it's ready again, and its flash on the camera
    flashGoneUntil: 0,              // BB ran off with your flashlight until this time (seconds)
  });
}

// Is the VENTS tab part of tonight? Only with someone in the vents.
const ventsOn = () => ['tbo', 'bb', 'wfx', 'wch', 'ned', 'rat', 'sct'].some(id => G[id] && G[id].level > 0);
// Is the fan jammed by Withered Chica stuck in a vent?
const fanJammed = () => G.wch && G.wch.level > 0 && G.wch.stuck >= 0;

// ---------- each moment (called from update in game.js) ----------
function updateTools(dt) {
  G.lureCd = Math.max(0, G.lureCd - dt);
  G.shockCd = Math.max(0, G.shockCd - dt);
  // Coins on the cameras.
  if (G.coin && G.t >= G.coin.until) { G.coin = null; dirty = true; }
  G.coinT -= dt;
  if (G.coinT <= 0 && !G.coin) {
    G.coin = { room: pick(CAM_ORDER), until: G.t + COIN_STAY };
    G.coinT = rand(...COIN_WAIT);
    dirty = true;
  }
  // The temperature.
  if (G.fan && fanJammed()) { G.fan = false; sfx.fanJam(); dirty = true; }
  G.temp += (TEMP_DRIFT + (G.heater ? HEATER_HEAT : 0) - (G.fan ? FAN_COOL : 0)) * dt;
  G.temp = Math.max(TEMP_FLOOR, G.temp);
  if (G.temp >= TEMP_MAX) { sfx.faint(); lose(HEAT); }
}

// ---------- tokens ----------
// Add tokens. `kind` is 'coin' (picked up on a camera) or 'fend' (sent someone away), so the Collector
// and Bear change upgrades (salvage.js) can each make their kind pay 1.5 times as much.
function earn(kind = 'fend') {
  if (!G) return;
  const base = kind === 'coin' ? COIN_VALUE : FEND_VALUE;
  const up = kind === 'coin' ? hasUpgrade('collector') : hasUpgrade('bearchange');
  G.tokens += base * (up ? UPGRADE_MUL : 1);
  // Night 6 (threats3.js): every animatronic you fend off fills the timeline meter a little more.
  if (G.night6 && kind === 'fend') G.tl = Math.min(100, G.tl + TL_FEND);
  dirty = true;
}
// Click on a camera's coin (from clickFeed below).
function grabCoin() {
  G.coin = null;
  sfx.coin();
  earn('coin');
}

// ---------- the shop tab ----------
// What an item costs tonight (Employee discount takes 10% off, rounded up).
const priceOf = item => Math.ceil(item.cost * (hasUpgrade('discount') ? DISCOUNT_MUL : 1));
// Why item can't be bought right now, or '' if it can.
function cantBuy(item) {
  if (G.stock[item.id] <= 0) return 'Sold out';
  if (G.tokens < priceOf(item)) return 'Not enough tokens';
  return '';
}
function buyItem(id) {
  if (!ready()) return;
  const item = SHOP.find(s => s.id === id);
  if (!item || cantBuy(item)) { sfx.deny(); return; }
  G.tokens -= priceOf(item);
  G.stock[id]--;
  if (id === 'battery') G.power = Math.min(maxPower(), G.power + BATTERY_POWER);
  if (id === 'trap') G.traps++;
  if (id === 'death') G.deathCoins++;   // then pick who it's for, in the shop tab (useDeathCoin)
  sfx.buy();
  dirty = true;
}

// ---------- the death coin ----------
// Who a death coin can be used on right now: everyone on tonight (above level 0).
const coinTargets = () => SETUP.filter(c => G[c.id] && G[c.id].level > 0);
// Use a death coin on character `id`: they're sent back where they came from (whatever they were doing
// stops), then switched off (level 0) for the rest of the night. On story nights wakeUp (game.js) won't
// wake them again. A power-out still sends Freddy, as always.
function useDeathCoin(id) {
  if (!ready() || G.deathCoins <= 0 || !coinTargets().some(c => c.id === id)) { sfx.deny(); return; }
  G.deathCoins--;
  sendAway(id);
  if (id === 'lol') G.lol.up = false;   // Lolbit's box goes too
  if (id === 'wch') G.wch.stuck = -1;   // and Withered Chica gets out of the vent
  G[id].level = 0;
  G.gone.push(id);
  sfx.snap();
  dirty = true;
}

// ---------- the beartrap ----------
// Called by lose() (game.js) before anyone gets you. With a beartrap set, it catches them instead:
// they're sent back where they came from (sendAway), and the night goes on. Returns true if it did.
// It can't help in a power-out, or against the heat.
function beartrap(c, dark) {
  if (!G.traps || dark || c === HEAT) return false;
  G.traps--;
  sendAway(c.id);
  G.snapUntil = G.t + 2.5;
  G.snapWho = c.name;
  sfx.snap();
  dirty = true;
  return true;
}

// ---------- the monitor's tabs ----------
function setTab(tab) {
  if (!ready()) return;
  if (tab === 'vents' && !ventsOn()) { sfx.deny(); return; }
  if (!G.cam) { if (!powered() || G.mask || G.back || locked('cam')) { sfx.deny(); return; } G.cam = true; }   // not turned around (G.back)
  G.tab = tab;
  sfx.cam();
  dirty = true;
}

// ---------- the vents ----------
// The rooms are numbered 0 to 8, row by row: 0 is the top left (where crawlers start) and 8 the bottom
// right, the vent into your office. ventPos(8) is [2, 2] (row, column).
const VENT_END = VENT_ROWS * VENT_COLS - 1;
const ventPos = n => [Math.floor(n / VENT_COLS), n % VENT_COLS];
// How many moves apart two vent rooms are (rows apart + columns apart).
const ventSteps = (a, b) => { const [ra, ca] = ventPos(a), [rb, cb] = ventPos(b); return Math.abs(ra - rb) + Math.abs(ca - cb); };
// The vent rooms right next to room n: above, below, left and right (not off the edge of the map).
function ventNeighbours(n) {
  const [r, c] = ventPos(n), out = [];
  if (r > 0) out.push(n - VENT_COLS);
  if (r < VENT_ROWS - 1) out.push(n + VENT_COLS);
  if (c > 0) out.push(n - 1);
  if (c < VENT_COLS - 1) out.push(n + 1);
  return out;
}
// A room one move closer to your office vent (a random one if there are two).
function closerVent(n) {
  const [r, c] = ventPos(n), next = [];
  if (r < VENT_ROWS - 1) next.push(n + VENT_COLS);
  if (c < VENT_COLS - 1) next.push(n + 1);
  return next.length ? pick(next) : n;
}

// Click a vent room on the VENTS tab: frees Withered Chica if she's stuck there, otherwise plays the
// audio lure there.
function clickVent(room) {
  if (!ready()) return;
  const W = G.wch;
  if (W && W.level > 0 && W.stuck === room) { freeWChica(); return; }
  if (G.lureCd > 0) { sfx.deny(); return; }
  G.lureCd = LURE_COOLDOWN;
  G.lureAt = { room, until: G.t + 1 };
  sfx.lure();
  const stereo = hasUpgrade('stereo');
  for (const id of Object.keys(VENT_CRAWLERS)) {
    const V = G[id];
    if (!V || V.level === 0 || V.out) continue;
    if (ventSteps(V.room, room) > LURE_RANGE + (stereo ? 1 : 0)) continue;
    if (Math.random() >= VENT_CRAWLERS[id].lure * (stereo ? STEREO_MUL : 1)) continue;
    if (VENT_CRAWLERS[id].shy) {
      // The Rat runs FROM the sound: straight away from it if he can (a lure on his right sends him
      // left), so play it on your office's side of him to chase him back. Against a wall he dodges
      // to any room further from the sound instead, and in a corner with nowhere to go he stays put.
      // A lure in his own room sends him to any room next door.
      const [r, c] = ventPos(V.room), [lr, lc] = ventPos(room);
      const straight = [[r + Math.sign(r - lr), c], [r, c + Math.sign(c - lc)]]
        .filter(([sr, sc]) => (sr !== r || sc !== c) && sr >= 0 && sr < VENT_ROWS && sc >= 0 && sc < VENT_COLS)
        .map(([sr, sc]) => sr * VENT_COLS + sc);
      const away = straight.length ? straight : ventNeighbours(V.room).filter(n => ventSteps(n, room) > ventSteps(V.room, room));
      if (away.length) { V.room = pick(away); sfx.squeak(); }
    } else V.room = room;
    V.timer = crawlWait(id);   // it stops to listen (or to hide), so its countdown starts over
  }
  dirty = true;
}

// ---------- the heater and the fan ----------
function toggleHeater() {
  if (!ready()) return;
  if (!powered()) { sfx.deny(); return; }   // it uses no power, but a power-out still switches everything off
  G.heater = !G.heater;
  sfx.toggle(G.heater);
  dirty = true;
}
function toggleFan() {
  if (!ready()) return;
  // Jammed by Withered Chica, or broken for a while by Phantom Chica or the Penguin (locked, threats2.js).
  if (!powered() || fanJammed() || (!G.fan && locked('fan'))) { sfx.deny(); return; }
  G.fan = !G.fan;
  sfx.toggle(G.fan);
  dirty = true;
}

// ---------- the controlled shock ----------
// Zaps the camera you're looking at (CAMS tab only). It stops Mangle and Circus Baby (threats.js), and
// Springtrap, the Rat and Glamrock Freddy (threats2.js).
function shockCamera() {
  if (!ready()) return;
  if (!G.cam || G.tab !== 'cams' || !powered() || G.shockCd > 0) { sfx.deny(); return; }
  G.shockCd = SHOCK_COOLDOWN;
  G.power -= SHOCK_COST;
  G.zapUntil = performance.now() + 350;
  sfx.zap();
  shockThreats(G.camRoom);   // threats.js
  if (G.power <= 0) powerOutStart();
  dirty = true;
}

// ---------- clicks on the pictures ----------
// The pointer went down on the camera picture at row r, column c (input.js works those out).
function clickFeed(r, c) {
  if (!ready() || !G.cam) return;
  if (G.tab === 'vents') { const room = ventAt(r, c); if (room >= 0) clickVent(room); return; }
  if (G.tab !== 'cams' || performance.now() < G.staticUntil) return;
  if (clickFeed3(r, c)) return;   // Virtua Freddy's glitch (threats3.js)
  if (G.camRoom === 'arcade' && clickArcade(r, c)) return;   // arcade.js
  const coin = G.coin;
  if (coin && coin.room === G.camRoom) {
    const [cr, cc] = COIN_SPOTS[coin.room];
    if (Math.abs(r - cr) <= 1 && c >= cc - 1 && c <= cc + 3) grabCoin();
  }
}
// The pointer went down on the office picture at row r, column c.
function clickOffice(r, c) {
  if (!ready() || G.cam) return;
  clickOfficeThreats(r, c);   // threats.js: Toy Chica's cupcakes, Bonnet's nose
}

// The most power you can have: 100%, or 110% with the Large battery upgrade.
const maxPower = () => 100 + (hasUpgrade('battery') ? 10 : 0);
