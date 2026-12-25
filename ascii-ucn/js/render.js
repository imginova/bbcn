/* =====================================================================
   render.js: DRAWS the night onto the screen.

   These functions only read the game state (G) and update the page;
   they never change the rules. main.js calls renderGame() about 15
   times a second, and right away whenever `dirty` is true.
   ===================================================================== */

// Put new HTML into a page element, but only if it's different from what's already there.
// Turning HTML into page elements is the slowest part of drawing, and most redraws change nothing,
// so this skips them. `el.lastHtml` remembers what we put in last time.
function setHtml(el, html) {
  if (el.lastHtml === html) return;
  el.lastHtml = html;
  el.innerHTML = html;
}

// A bar like [|||||.....] that is `filled` out of `total` long.
const bar = (filled, total) => '[' + '|'.repeat(clamp(filled, 0, total)) + '.'.repeat(total - clamp(filled, 0, total)) + ']';

// Everyone still in play, sorted by `layer` (so the ones that should be on top are drawn last).
const byLayer = () => live().sort((a, b) => (a.def.layer || 0) - (b.def.layer || 0));

// Draw everything on the game screen: HUD, then either the office or the monitor, then the buttons.
function renderGame(now) {
  // ----- HUD -----
  $('clock').textContent = clockLabel(G.t);
  const p = Math.max(0, Math.ceil(G.power));
  $('pw').textContent = G.powerOut ? 'OUT' : p + '%';
  $('pw').classList.toggle('low', p <= 20);
  $('pwbar').textContent = bar(Math.ceil(p / 10), 10);
  const units = powerUnits();
  $('usage').textContent = '▮'.repeat(units) + '▯'.repeat(Math.max(0, 5 - units));
  $('usage').classList.toggle('low', units >= 3);
  const heat = Math.floor(G.heat);
  $('heat').textContent = heat + '%';
  $('heat').classList.toggle('low', heat >= 60);
  $('coins').textContent = G.coins;
  $('livesMeter').hidden = G.lives === 0;
  $('lives').textContent = G.lives;

  // ----- the view: office or monitor -----
  $('office').hidden = G.cam;
  $('cams').hidden = !G.cam;
  $('maskView').hidden = !G.mask || G.cam;
  if (G.cam) renderMonitor(now);
  else renderOffice(now);

  // The flashlight: a soft circle of light around the pointer (its position comes from input.js).
  $('beam').hidden = !flashOn() || !(aim.where && (G.cam ? aim.where === 'feed' : aim.where !== 'feed'));
  $('beam').style.setProperty('--x', aim.x + 'px');
  $('beam').style.setProperty('--y', aim.y + 'px');
  // Shadow Bonnie's darkness, with a hole where the flashlight shines.
  const dark = $('darkShade');
  dark.hidden = !G.dark || G.powerOut;
  dark.style.setProperty('--x', aim.x + 'px');
  dark.style.setProperty('--y', aim.y + 'px');
  dark.style.setProperty('--r', flashOn() ? '110px' : '0px');
  // The heat: a red glow from 70% up, solid by 90%.
  const glow = clamp((G.heat - HOT_WARN[0]) / (90 - HOT_WARN[0]), 0, 1);
  $('heatGlow').style.opacity = (glow * 0.6).toFixed(3);
  // Anything a character wants to show over the view (cards, a ringing phone, Lolbit's LOL...).
  setHtml($('overlay'), byLayer().map(me => me.def.overlay ? me.def.overlay(me, now) || '' : '').join(''));
  // The strip under the view: things that stay up all night and mustn't cover the picture (8-bit Baby).
  setHtml($('statusBar'), live().map(me => me.def.bar ? me.def.bar(me, now) || '' : '').join(''));
  // A short message, and the captions (what someone says).
  $('note').hidden = G.real >= G.noteUntil;
  $('note').textContent = G.note;
  setHtml($('captions'), captionsOn ? G.captions.map(c =>
    `<p><b class="${c.cls}">${escText(c.name)}:</b> ${escText(c.text)}</p>`).join('') : '');
  // A jumpscare that doesn't end the night.
  const mini = G.mini && G.real < G.mini.until ? G.mini : null;
  $('miniScare').hidden = !mini;
  if (mini) {
    const g = blank(artW(mini.lines), mini.lines.length);
    sprite(g, 0, 0, mini.lines, 'c-' + mini.id);
    setHtml($('miniScareArt'), toHtml(g));
  }

  // ----- buttons -----
  const out = G.powerOut;
  const state = (id, text, on, off) => {
    $('st' + id).textContent = text;
    $('btn' + id).classList.toggle('on', !!on);
    $('btn' + id).classList.toggle('broken', !!off);
  };
  for (const side of ['L', 'R']) {
    const off = sysOff('doors');
    state(side, out ? 'NO POWER' : off ? (G.baby === 'doors' ? '8-BIT BABY' : 'BROKEN') : G.doors[side] ? 'CLOSED' : 'OPEN', G.doors[side], off);
  }
  $('btnV').hidden = !crawlersOn('vent');
  state('V', out ? 'NO POWER' : sysOff('vents') ? offText('vents') : G.ventDoor ? 'CLOSED' : 'OPEN', G.ventDoor, sysOff('vents'));
  state('Cam', out ? 'NO POWER' : sysOff('cams') ? offText('cams') : G.mask ? 'MASK ON' : G.cam ? 'UP' : 'DOWN', G.cam, sysOff('cams'));
  state('Flash', out ? 'NO POWER' : sysOff('light') ? offText('light') : flashOn() ? 'ON' : G.mask ? 'MASK ON' : 'HOLD', flashOn(), sysOff('light'));
  state('Mask', G.mask ? 'ON' : G.cam ? 'CAM UP' : 'OFF', G.mask, false);
  state('Fan', out ? 'NO POWER' : sysOff('fan') ? offText('fan') : G.fan ? 'ON' : 'OFF', G.fan, sysOff('fan'));
  $('btnHeater').hidden = !crawlersOn('duct') && !isOn('rfr');
  state('Heater', out ? 'NO POWER' : sysOff('heater') ? offText('heater') : G.heater ? 'ON' : 'HOLD', G.heater, sysOff('heater'));
}
// Why a system is off, for its button.
const offText = name => G.baby === name ? '8-BIT BABY' : 'BROKEN';

// ---------- the office ----------
function renderOffice(now) {
  $('office').classList.toggle('dark', G.powerOut);
  for (const side of ['L', 'R']) {
    setHtml($('door' + side), toHtml(doorGrid(side, now)));
    $('door' + side).classList.toggle('lit', litDoor(side));   // style.css makes a lit doorway glow
  }
  const g = officeGrid(now);
  if (!G.powerOut) for (const me of byLayer()) if (me.def.office) me.def.office(me, g, now);
  setHtml($('officeArt'), toHtml(g));
}

// A doorway: the frame, the door if it's shut, and whoever is standing in it.
function doorGrid(side, now) {
  const g = grid(doorShut(side) ? DOOR_SHUT : DOOR_OPEN, DOOR_W, 'door');
  if (!G.powerOut) for (const me of byLayer()) if (me.def.door) me.def.door(me, side, g, now);
  return g;
}

// ---------- the monitor ----------
function renderMonitor(now) {
  const tabs = tabsOn();
  document.querySelectorAll('#tabs button').forEach(b => {
    b.hidden = !tabs.includes(b.dataset.tab);
    b.setAttribute('aria-current', String(b.dataset.tab === G.tab));
  });
  $('camPane').hidden = G.tab !== 'cams';
  $('ventPane').hidden = G.tab !== 'vents';
  $('shopPane').hidden = G.tab !== 'shop';
  $('gamePane').hidden = G.tab !== 'games';
  if (G.tab === 'cams') renderCams(now);
  if (G.tab === 'vents') renderVents();
  if (G.tab === 'shop') renderShop();
  if (G.tab === 'games') renderGamesTab();
}

function renderCams(now) {
  const room = G.camRoom;
  $('feedName').textContent = `CAM ${ROOMS[room].cam} · ${ROOMS[room].name.toUpperCase()}`;
  document.querySelectorAll('#map button[data-room]').forEach(b => b.setAttribute('aria-current', String(b.dataset.room === room)));
  setHtml($('feed'), toHtml(feedGrid(room, now)));
  $('feed').classList.toggle('shocked', G.real < G.shockFlash);
  // The buttons under the picture: the controlled shock (on nights with someone to shock), REBOOT
  // SOUND (after Phantom Chica), and whatever the characters want (Wind, MUTE...).
  const btns = [];
  if (live().some(me => me.def.shocked)) btns.push(`<button type="button" data-act="shock"${G.shockCool > 0 ? ' disabled' : ''}>Shock this cam <kbd>X</kbd></button>`);
  if (room === 'kitchen' && G.cup.fill > 0) btns.push('<button type="button" data-act="pourout">Pour out the cup</button>');
  if (G.soundOff) btns.push(`<button type="button" data-act="reboot" class="alert">${G.rebootT > 0 ? 'Rebooting...' : 'Reboot sound <kbd>T</kbd>'}</button>`);
  for (const me of byLayer()) {
    if (!me.def.buttons) continue;
    for (const b of me.def.buttons(me)) btns.push(`<button type="button" data-uid="${me.uid}" data-tag="${b.tag}" class="${b.cls || ''}">${b.label}</button>`);
  }
  setHtml($('camBtns'), btns.join(''));
}

// The camera picture of one room: the room, anyone in it, the coins, and the drink station.
function feedGrid(room, now) {
  if (G.real < G.staticUntil) {
    // Static while the camera switches: random specks.
    const g = blank(40, 11);
    for (let r = 0; r < 11; r++) for (let c = 0; c < 40; c++) if (Math.random() < 0.3) g[r][c] = { ch: pick(['.', ':', '\'', '*']), cls: 'dim' };
    return g;
  }
  const g = roomGrid(room);
  if (room === 'kitchen' && (isOn('lem') || isOn('fru') || G.insts.some(me => me.mimic && (me.id === 'lem' || me.id === 'fru')))) drawDrinks(g);
  G.camCoins.forEach((k, i) => { if (k.room === room) write(g, k.r, k.c, '($)', `coin coin-hit coin-${i}`); });
  for (const me of byLayer()) if (me.def.cam) me.def.cam(me, room, g, now);
  return g;
}
// The drink station in the Kitchen: four taps to hold, and the cup and how full it is.
function drawDrinks(g) {
  for (const [liquid, [r, c]] of Object.entries(TAP_SPOTS)) {
    const d = DRINKS[liquid], on = G.pouring === liquid;
    write(g, r, c, '.----.', `tap tap-${liquid} ${d.cls}`);
    write(g, r + 1, c, '|' + d.label.padEnd(4).slice(0, 4) + '|', `tap tap-${liquid} ${d.cls}${on ? ' pouring' : ''}`);
    write(g, r + 2, c, on ? "'-||-'" : "'-vv-'", `tap tap-${liquid} ${d.cls}`);
  }
  const cup = G.cup, fill = Math.min(5, Math.round(cup.fill / 20));
  const cls = cup.liquid ? (DRINKS[cup.liquid] ? DRINKS[cup.liquid].cls : 'drink-mixed') : 'dim';
  write(g, 4, 34, '|   |', 'dim');
  write(g, 5, 34, '|' + '~'.repeat(Math.min(3, fill)).padEnd(3) + '|', cls);
  write(g, 6, 34, "'---'", 'dim');
  write(g, 7, 33, cup.fill >= 100 ? ' FULL ' : `  ${String(Math.floor(Math.min(cup.fill, 100))).padStart(2)}% `, cup.fill >= 100 ? 'coin' : 'dim');
}

// ---------- the VENTS tab ----------
function renderVents() {
  const showVent = crawlersOn('vent'), showDuct = crawlersOn('duct');
  $('ventBox').hidden = !showVent;
  $('ductBox').hidden = !showDuct;
  if (showVent) {
    setHtml($('ventMap'), toHtml(mapGrid('vent')));
    $('ventState').textContent = sysOff('vents') ? 'VENT CONTROLS OFF'
      : G.ventTool === 'snare' ? 'click a * room: vent snare'
      : G.vshock ? 'SHOCK WINDING UP...' : G.vshockCool > 0 ? 'SHOCK RECHARGING' : 'click a room: controlled shock';
    for (const b of document.querySelectorAll('#ventTools [data-tool]')) b.classList.toggle('on', b.dataset.tool === G.ventTool);
    $('btnVentDoor').textContent = G.ventDoor ? 'Vent door: CLOSED (R)' : 'Vent door: OPEN (R)';
    $('btnVentDoor').classList.toggle('on', G.ventDoor);
  }
  if (showDuct) {
    setHtml($('ductMap'), toHtml(mapGrid('duct')));
    $('lureState').textContent = sysOff('sound') ? 'SOUND SYSTEM OFF' : G.lure ? `LURE IN ${G.lure.room.toUpperCase()}: click another room to move it` : 'click a room: audio lure';
    $('btnDuctHeater').textContent = sysOff('heater') ? 'Heater: ' + offText('heater') : G.heater ? 'Heater: ON' : 'Heater (hold Q)';
    $('btnDuctHeater').classList.toggle('on', G.heater);
  }
}

// ---------- the SHOP tab ----------
function renderShop() {
  const left = item => SHOP[item].stock - G.bought[item];
  const items = [];
  if (G.picking) {
    // Choosing who to use the death coin on: everyone still on tonight.
    // (A Mimic Ball's copy is already paid for, so it has no price and can't be cancelled.)
    const free = G.picking === 'free';
    const who = CHARS.filter(c => isOn(c.id) && !G.removed.includes(c.id));
    items.push(`<p class="coins">Use the death coin on who? (${free ? 'Mimic Ball copy: already paid' : deathCost() + ' coins'})</p><div class="who-list">` +
      who.map(c => `<button type="button" data-death="${c.id}">${iconHtml(c)}<span>${c.name}</span></button>`).join('') +
      '</div>' + (free ? '' : '<button type="button" data-shop="cancel">Cancel</button>'));
  } else {
    const row = (item, name, what, cost, stock) =>
      `<button type="button" data-shop="${item}"${G.coins < cost || stock <= 0 ? ' disabled' : ''}><span><b>${name}</b><br><span class="dim">${what}</span></span>` +
      `<span class="price">${cost} $${stock < 99 ? `<br><span class="dim">${stock} left</span>` : ''}</span></button>`;
    items.push(`<p class="coins">You have <b class="coin">${G.coins}</b> Fazcoins</p>`);
    items.push(row('death', 'Death coin', 'Take any one character out for the rest of the night', deathCost(), left('death')));
    items.push(row('battery', 'Battery pack', `+${SHOP.battery.power}% power`, priceOf('battery'), left('battery')));
    items.push(row('beartrap', 'Beartrap', 'An extra life: catches the next thing that would get you', priceOf('beartrap'), left('beartrap')));
    items.push(row('faster', 'Time faster', 'Time runs 50% faster for the rest of the night', priceOf('faster'), left('faster')));
    // The Mimic Ball: greyed out until something has been bought (its price is 1.5 times that item's).
    items.push(G.lastBought
      ? row('mimic', 'Mimic Ball', `Another ${SHOP_NAMES[G.lastBought]} (a copy of your last item, used straight away)`, priceOf('mimic'), left('mimic'))
      : `<button type="button" disabled><span><b>Mimic Ball</b><br><span class="dim">A copy of the last item you buy, for ${MIMIC_BALL_MARKUP} times its price</span></span><span class="price">? $<br><span class="dim">buy something first</span></span></button>`);
    const R = isOn('rsb') && inst('rsb');
    if (R) items.push(R.paid ? '<p class="dim">Rockstar Bonnie has his guitar back.</p>'
      : row('guitar', 'Rockstar Bonnie\'s guitar', 'Buy it back before 6 AM, or he comes for it', guitarCost(), 1));
  }
  // While Funtime Chica runs the shop, she's the one behind the counter (and the prices say so).
  const F = live().find(me => me.id === 'fch' && me.shop);
  if (F) items.unshift(`<p class="${charCls(F)}">FUNTIME CHICA'S SHOP · EVERYTHING ×${fchMarkup()} · ${F.sp ? 'ALL NIGHT' : Math.ceil(F.t) + 's'}</p>`);
  setHtml($('shopItems'), items.join(''));
  setHtml($('shopkeeper'), toHtml(F ? grid(F.def.art.shop, 11, charCls(F)) : grid(SHOPKEEPER, 11, '')));
}
// The shopkeeper on the SHOP tab: a little staff bot with a monocle.
const SHOPKEEPER = art(String.raw`
 .-------.
 | o  (@)|
 |  ___  |
 '-------'
  /|$$$|\ `);

// ---------- the GAMES tab ----------
// The list of games (the one being played is highlighted), the game's picture (minigameGrid in
// minigames.js), its score, and its buttons: Stop, plus Left / Right in Motorist for touch screens.
// The buttons carry data-mg (a game to start) or data-mgact (stop, left, right); input.js handles them.
function renderGamesTab() {
  const M = minigameState(), playing = M.game ? MINIGAMES[M.game] : null;
  setHtml($('mgList'), MINIGAME_ORDER.map(id => {
    const best = M.best[id] ? ` <span class="dim">best ${M.best[id]}</span>` : '';
    return `<button type="button" data-mg="${id}" aria-current="${M.game === id}">${MINIGAMES[id].name}${best}</button>`;
  }).join(''));
  $('mgName').textContent = playing ? playing.name : 'FAZ-GAMES';
  // While playing: the score, the coins this run has paid, and the long-run bonus (with how many more
  // points, or rounds, until the next step up, if there is one).
  if (playing) {
    const bonus = minigameBonus(M.s);
    const left = M.s.rounds !== undefined ? 'next round' : `${bonus * MG_BONUS_EVERY - M.s.score} more`;
    const next = bonus < MG_BONUS_MAX ? ` (x${bonus + 1}: ${left})` : '';
    $('mgScore').textContent = `SCORE ${M.s.score} · +${M.s.coins || 0} $ · x${bonus}${next}`;
  } else $('mgScore').textContent = `${G.coins} $`;
  setHtml($('mgArt'), toHtml(minigameGrid()));
  const btns = [];
  if (M.game === 'drive') btns.push('<button type="button" data-mgact="left">&lt;- Left</button>', '<button type="button" data-mgact="right">Right -&gt;</button>');
  if (playing) btns.push('<button type="button" data-mgact="stop">Stop <kbd>Backspace</kbd></button>');
  setHtml($('mgBtns'), btns.join(''));
  $('mgHelp').textContent = playing && M.held ? 'Paused: Enter or click to carry on · Backspace: stop'
    : playing ? playing.help + ' · Backspace: stop' : `Pick a game. Every point earns a Fazcoin, and each ${MG_BONUS_EVERY} points in one run (each log in Knife throw) adds 1 to the bonus, up to x${MG_BONUS_MAX}.`;
}
