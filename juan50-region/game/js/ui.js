// ui.js: everything on screen. The map view, text boxes, menus, the battle screen,
// and the party, bag, summary, PC and shop menus. Menus and text boxes are "layers":
// the newest layer on top gets the button presses.

const UI = { stack: [], battle: null, place: "", placeTimer: 0 };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const topLayer = () => UI.stack[UI.stack.length - 1];

// ---------- layers ----------
// say(["line", ...], then): a text box. Each line waits for A. Lines can carry a battle snapshot.
function say(lines, then, snaps) {
  UI.stack.push({ kind: "text", lines: lines.filter(l => l !== ""), i: 0, then, snaps });
  if (!UI.stack[UI.stack.length - 1].lines.length) { UI.stack.pop(); if (then) then(); return; }
  draw();
}
// choose(["A", "B"], cb, {title, cancel, wide, info}): a menu. cancel = index B picks (or a function).
function choose(options, cb, opts = {}) {
  UI.stack.push({ kind: "menu", options, i: opts.start || 0, cb, ...opts });
  draw();
}
function handleKey(k) {
  const L = topLayer();
  if (L) {
    if (L.kind === "text") {
      if (k === "a" || k === "b") {
        L.i++;
        if (L.i >= L.lines.length) { UI.stack.pop(); draw(); if (L.then) L.then(); } else draw();
      }
      return;
    }
    if (L.kind === "menu") {
      const n = L.options.length;
      if (k === "up") L.i = (L.i - 1 + n) % n;
      else if (k === "down") L.i = (L.i + 1) % n;
      else if (k === "left" && L.cols) L.i = Math.max(0, L.i - 1);
      else if (k === "right" && L.cols) L.i = Math.min(n - 1, L.i + 1);
      else if (k === "a") { if (L.disabled && L.disabled[L.i]) return; UI.stack.pop(); draw(); L.cb(L.i); return; }
      else if (k === "b") {
        if (L.cancel === undefined) return;
        UI.stack.pop(); draw();
        if (typeof L.cancel === "function") L.cancel(); else L.cb(L.cancel);
        return;
      }
      else if (k === "x" && L.onX) { L.onX(L); }
      draw();
      return;
    }
  }
  if (UI.battle || busy) return;
  if (k in DIRS) tryMove(k);
  else if (k === "a") interact();
  else if (k === "menu") openStartMenu();
}
function clickMenu(i) {
  const L = topLayer();
  if (!L || L.kind !== "menu") return;
  if (L.disabled && L.disabled[i]) return;
  L.i = i; handleKey("a");
}

// ---------- drawing ----------
const VIEW_W = 21, VIEW_H = 13;
const TILE_VIEW = {
  "#": ["#", "t-tree"], ".": [".", "t-ground"], ";": ['"', "t-grass"], ",": ["*", "t-flower"], "~": ["~", "t-water"],
  "=": ["=", "t-fence"], "^": ["^", "t-roof"], "X": ["#", "t-wall"], "D": ["D", "t-door"], "S": ["?", "t-sign"],
  "|": ["#", "t-inwall"], "_": [".", "t-floor"], "%": ["=", "t-counter"], "B": ["B", "t-shelf"], "E": ["v", "t-mat"], " ": [" ", ""],
};
function draw() {
  const map = $("map"), battle = $("battle");
  const L = topLayer();
  if (UI.battle) {
    map.hidden = true; battle.hidden = false;
    const snap = L && L.kind === "text" && L.snaps ? L.snaps[L.i] : null;
    drawBattle(snap);
  } else {
    map.hidden = false; battle.hidden = true;
    if (G) drawMap();
  }
  drawHud();
  drawLayers();
}
function drawMap() {
  const m = curMap();
  const h = m.grid.length, w = m.grid[0].length;
  const ox = w <= VIEW_W ? -Math.floor((VIEW_W - w) / 2) : Math.max(0, Math.min(w - VIEW_W, G.x - 10));
  const oy = h <= VIEW_H ? -Math.floor((VIEW_H - h) / 2) : Math.max(0, Math.min(h - VIEW_H, G.y - 6));
  const people = {};
  for (const n of npcsHere()) people[`${n.x},${n.y}`] = n;
  const items = {};
  for (const it of itemsHere()) items[`${it.x},${it.y}`] = it;
  const out = [];
  for (let vy = 0; vy < VIEW_H; vy++) {
    let row = "";
    for (let vx = 0; vx < VIEW_W; vx++) {
      const x = ox + vx, y = oy + vy;
      if (x === G.x && y === G.y) { row += `<span class="t-player">@</span>`; continue; }
      const p = people[`${x},${y}`];
      if (p) { row += `<span class="t-npc${p.trainer && !G.beaten[p.trainer] ? " t-trainer" : ""}${p.spotted ? " t-spotted" : ""}">${esc(p.spotted ? "!" : p.ch)}</span>`; continue; }
      if (items[`${x},${y}`]) { row += `<span class="t-item">o</span>`; continue; }
      const t = y >= 0 && y < h ? tileAt(m, x, y) : " ";
      const [ch, cls] = TILE_VIEW[t] || [t, ""];
      row += cls ? `<span class="${cls}">${esc(ch)}</span>` : esc(ch);
    }
    out.push(row);
  }
  map.innerHTML = out.join("\n");
}
function drawHud() {
  if (!G) { $("hud").textContent = ""; return; }
  const place = UI.battle ? (UI.battle.kind === "wild" ? "Wild battle" : "Trainer battle") : curMap().name;
  $("hud").innerHTML = `<span>${esc(place)}</span><span>Badges ${G.badges}</span><span>Cap Lv ${cap()}</span><span>$${G.money}</span>`;
}
function drawLayers() {
  const box = $("textbox"), menu = $("menu");
  // The newest text box and the newest menu are shown.
  let text = null, mnu = null;
  for (let i = UI.stack.length - 1; i >= 0; i--) {
    const L = UI.stack[i];
    if (!text && L.kind === "text") text = L;
    if (!mnu && L.kind === "menu") mnu = L;
    if (text || mnu) break;
  }
  if (text) { box.hidden = false; box.innerHTML = `${esc(text.lines[text.i])}<span class="more">${text.i < text.lines.length - 1 || text.then ? " v" : ""}</span>`; }
  else if (mnu && mnu.title) { box.hidden = false; box.textContent = mnu.title; }
  else if (UI.place) { box.hidden = false; box.textContent = UI.place; }
  else box.hidden = true;
  if (mnu && topLayer() === mnu) {
    menu.hidden = false;
    menu.className = "menu" + (mnu.wide ? " wide" : "") + (mnu.cols ? " cols" : "");
    menu.innerHTML = mnu.options.map((o, i) =>
      `<button class="opt${i === mnu.i ? " on" : ""}${mnu.disabled && mnu.disabled[i] ? " off" : ""}" data-opt="${i}">${i === mnu.i ? "&gt; " : "&nbsp; "}${o}</button>`).join("") +
      (mnu.info ? `<div class="menu-info">${mnu.info(mnu.i)}</div>` : "");
  } else menu.hidden = true;
}
function showPlaceName(name) {
  UI.place = name; clearTimeout(UI.placeTimer);
  UI.placeTimer = setTimeout(() => { UI.place = ""; draw(); }, 1600);
}
function showSpotted(n, done) {
  n.spotted = true; draw();
  setTimeout(() => { n.spotted = false; draw(); done(); }, 650);
}

// ---------- HP bars and Pokemon rows ----------
function hpBar(hp, max, width = 12) {
  const f = Math.max(0, Math.min(width, Math.ceil(width * hp / max)));
  const cls = hp * 2 > max ? "hp-ok" : hp * 5 > max ? "hp-mid" : "hp-low";
  return `<span class="${cls}">${"#".repeat(f)}</span><span class="hp-empty">${"-".repeat(width - f)}</span>`;
}
const STATUS_TAG = { brn: "BRN", par: "PAR", psn: "PSN", tox: "TOX", slp: "SLP", frz: "FRZ" };
function monRow(m, extra = "") {
  const sp = SPECIES[m.slug];
  const st = m.hp <= 0 ? `<span class="tag fnt">FNT</span>` : m.status ? `<span class="tag">${STATUS_TAG[m.status]}</span>` : "";
  return `${esc(monName(m))}${m.gender === "M" ? " (M)" : m.gender === "F" ? " (F)" : ""} Lv${m.level} ${st}<br><span class="sub">[${hpBar(m.hp, maxHp(m), 10)}] ${m.hp}/${maxHp(m)} ${sp.types.join("/")} ${extra}</span>`;
}

// ---------- start menu ----------
function openStartMenu() {
  // Exp. Share is on unless G.expShareOff is set, so saves from before it existed have it on.
  const opts = ["Pokemon", "Bag", "Exp. Share: " + (G.expShareOff ? "OFF" : "ON"), "Save", "Close"];
  choose(opts, i => {
    if (i === 0) openParty();
    else if (i === 1) openBag();
    else if (i === 2) {
      G.expShareOff = !G.expShareOff;
      say([G.expShareOff ? "Exp. Share is off. Only Pokemon that battle get EXP." : "Exp. Share is on. Pokemon that don't battle get half EXP."]);
    }
    else if (i === 3) say([saveGame() ? "Your game was saved." : "Couldn't save: this browser blocks saving."]);
  }, { cancel: 4 });
}

// ---------- party ----------
function openParty(onPick, title, onCancel) {
  if (!G.party.length) { say(["You don't have any Pokemon yet."]); return; }
  choose(G.party.map(m => monRow(m)), i => {
    if (onPick) { onPick(i); return; }
    const m = G.party[i];
    choose(["Summary", "Move up", "Use an item", "Cancel"], j => {
      if (j === 0) showSummary(m, () => openParty());
      else if (j === 1) { if (i > 0) { [G.party[i - 1], G.party[i]] = [G.party[i], G.party[i - 1]]; } openParty(); }
      else if (j === 2) openBag(m);
      else openParty();
    }, { cancel: 3, title: monName(m) });
  }, { cancel: onCancel || (() => { }), wide: true, title: title || "Your Pokemon" });
}
function showSummary(m, back) {
  const sp = SPECIES[m.slug], st = statsOf(m.slug, m.level);
  const next = m.level >= 100 ? 0 : expForLevel(m.slug, m.level + 1) - m.exp;
  const ab = sp.abilities.find(a => a.name === m.ability);
  const lines = [
    `${monName(m)}  #${String(sp.dex).padStart(3, "0")} ${sp.name}  Lv ${m.level}  ${sp.types.join("/")}`,
    `Ability: ${m.ability}${ab && ab.hidden ? " (hidden)" : ""}   Item: ${m.item || "none"}`,
    `HP ${m.hp}/${st[0]}  Atk ${st[1]}  Def ${st[2]}  SpA ${st[3]}  SpD ${st[4]}  Spe ${st[5]}`,
    `EXP to next level: ${m.level >= cap() ? "at the level cap" : next}`,
    "Moves: " + m.moves.map(x => `${x.name} (${MOVES[x.name].type}, ${x.pp}/${x.max} PP)`).join(", "),
  ];
  say(lines, back);
}

// ---------- bag ----------
function openBag(forMon, inBattle) {
  const names = Object.keys(G.bag).filter(n => G.bag[n] > 0);
  const opts = names.map(n => `${n} x${G.bag[n]}`);
  const hasTms = !inBattle && G.tms.length;
  if (hasTms) opts.push(`TMs (${G.tms.length})`);
  opts.push("Close");
  choose(opts, i => {
    if (i === opts.length - 1) { if (inBattle) inBattle(null); return; }
    if (hasTms && i === names.length) { openTMs(); return; }
    const name = names[i], it = BAG_ITEMS[name] || {};
    if (inBattle) { inBattle(name); return; }
    if (it.kind === "ball") { say(["You can only throw a ball in battle."], () => openBag(forMon)); return; }
    const useOn = m => useItemOn(name, m, () => openBag(forMon));
    if (forMon) useOn(forMon); else openParty(j => useOn(G.party[j]), `Use ${name} on which Pokemon?`);
  }, { cancel: opts.length - 1, info: j => j < names.length ? esc((BAG_ITEMS[names[j]] || {}).desc || ITEM_INFO[names[j]] || "") : "" });
}
function useItemOn(name, m, back) {
  const it = BAG_ITEMS[name] || {};
  const done = msg => { G.bag[name]--; say([msg], back); };
  if (it.kind === "heal") { if (m.hp <= 0 || m.hp >= maxHp(m)) return say(["It won't have any effect."], back); m.hp = Math.min(maxHp(m), m.hp + it.hp); return done(`${monName(m)} recovered HP.`); }
  if (it.kind === "cure") { if (!it.cures.includes(m.status)) return say(["It won't have any effect."], back); m.status = ""; return done(`${monName(m)} was cured.`); }
  if (it.kind === "revive") { if (m.hp > 0) return say(["It won't have any effect."], back); m.hp = Math.floor(maxHp(m) / 2); return done(`${monName(m)} was revived!`); }
  const evo = evolutionFor(m, name);
  if (evo) { G.bag[name]--; return evolveScene(m, evo, back); }
  // Held items: give it to the Pokemon to hold.
  say([`Give the ${name} to ${monName(m)} to hold?`], () => choose(["Yes", "No"], j => {
    if (j !== 0) return back();
    if (m.item) addItem(m.item, 1);
    G.bag[name]--; m.item = name;
    say([`${monName(m)} is now holding the ${name}.`], back);
  }, { cancel: 1 }));
}
function openTMs() {
  const tmNum = mv => { const e = TMS.find(t => t[1] === mv); return e ? "TM" + String(e[0]).padStart(3, "0") : "TM"; };
  choose(G.tms.map(mv => `${tmNum(mv)} ${mv}`).concat(["Back"]), i => {
    if (i === G.tms.length) return openBag();
    const mv = G.tms[i];
    openParty(j => teachMove(G.party[j], mv, true, () => openTMs()), `Teach ${mv} to which Pokemon?`);
  }, { cancel: G.tms.length, info: j => j < G.tms.length ? esc(moveInfo(G.tms[j])) : "" });
}
function moveInfo(mv) { const d = MOVES[mv]; return d ? `${d.type} ${d.category} | Power ${d.power ?? "-"} | Acc ${d.accuracy ?? "-"} | ${d.effect}` : ""; }
// Teach a move, asking which move to forget if it already knows four.
function teachMove(m, mv, viaTM, done) {
  if (viaTM && !canLearnTM(m.slug, mv)) return say([`${monName(m)} can't learn ${mv}.`], done);
  if (m.moves.some(x => x.name === mv)) return say([`${monName(m)} already knows ${mv}.`], done);
  const add = () => m.moves.push({ name: mv, pp: MOVES[mv].pp, max: MOVES[mv].pp });
  if (m.moves.length < 4) { add(); return say([`${monName(m)} learned ${mv}!`], done); }
  say([`${monName(m)} wants to learn ${mv}, but it already knows four moves.`, "Forget a move to make room?"], () => {
    choose(m.moves.map(x => `${x.name} (${MOVES[x.name].type})`).concat([`Don't learn ${mv}`]), k => {
      if (k === 4) return say([`${monName(m)} did not learn ${mv}.`], done);
      const old = m.moves[k].name;
      m.moves[k] = { name: mv, pp: MOVES[mv].pp, max: MOVES[mv].pp };
      say([`1, 2, and... Poof! ${monName(m)} forgot ${old} and learned ${mv}!`], done);
    }, { cancel: 4, title: `Forget which move for ${mv}?`, info: k => k < 4 ? esc(moveInfo(m.moves[k].name)) : esc(moveInfo(mv)) });
  });
}
function evolveScene(m, to, done) {
  const oldName = monName(m);
  say([`What? ${oldName} is evolving!`], () => {
    const { newMoves } = evolveMon(m, to);
    say([`Congratulations! ${oldName} evolved into ${SPECIES[to].name}!`], () => learnChain(m, newMoves, done));
  });
}
function learnChain(m, moves, done) {
  if (!moves.length) return done();
  teachMove(m, moves[0], false, () => learnChain(m, moves.slice(1), done));
}

// ---------- PC ----------
function openPC() {
  choose(["Take a Pokemon out", "Put a Pokemon away", "Log off"], i => {
    if (i === 0) {
      if (!G.box.length) return say(["The PC box is empty."], openPC);
      if (G.party.length >= 6) return say(["Your team is full."], openPC);
      choose(G.box.map(m => monRow(m)).concat(["Back"]), j => {
        if (j < G.box.length) { G.party.push(G.box.splice(j, 1)[0]); say(["Taken out."], openPC); } else openPC();
      }, { wide: true, cancel: G.box.length });
    } else if (i === 1) {
      if (G.party.length <= 1) return say(["You need at least one Pokemon with you."], openPC);
      openParty(j => { const m = G.party.splice(j, 1)[0]; healMon(m); G.box.push(m); say([`${monName(m)} was put away.`], openPC); }, "Put which Pokemon away?");
    }
  }, { cancel: 2, title: "Pokemon Storage PC" });
}

// ---------- shop ----------
function openShop(list) {
  choose(list.map(n => `${n} - $${BAG_ITEMS[n].price}`).concat(["Done"]), i => {
    if (i === list.length) return say(["Thank you! Come again!"]);
    const name = list[i], price = BAG_ITEMS[name].price;
    choose(["1", "5", "10", "Back"], q => {
      if (q === 3) return openShop(list);
      const n = [1, 5, 10][q];
      if (G.money < price * n) return say(["You don't have enough money."], () => openShop(list));
      G.money -= price * n; addItem(name, n);
      say([`You bought ${n} ${name}${n > 1 ? "s" : ""}.`], () => openShop(list));
    }, { cancel: 3, title: `How many ${name}? You have $${G.money}.` });
  }, { cancel: list.length, title: `Welcome! You have $${G.money}.`, info: j => j < list.length ? esc(BAG_ITEMS[list[j]].desc) : "" });
}
