// world.js: the game's state and everything that happens while walking around:
// moving, bumping into walls, talking, trainers spotting you, wild Pokemon in the grass,
// the story scripts, healing, shops, and saving.

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SOLID = new Set(["#", "~", "=", "^", "X", "S", "|", "%", "B", "R", " "]);
const SAVE_KEY = "j50:save";

// The whole saved game.
let G = null;
function newGame() {
  G = {
    map: "home", x: 5, y: 2, dir: "down", party: [], box: [], bag: { "Potion": 1 }, tms: [], money: 3000,
    badges: 0, flags: {}, beaten: {}, items: {}, starter: "", heal: { map: "home", x: 4, y: 2 }, steps: 0, playTime: 0,
  };
}
function saveGame() {
  try {
    const clean = JSON.parse(JSON.stringify(G, (k, v) => k === "b" ? undefined : v));
    store.set(SAVE_KEY, clean);
    return true;
  } catch (e) { return false; }
}
// Abilities a species no longer has, and what an old save's Pokemon gets instead.
const ABILITY_RENAMES = { aipom: { "Pickup": "Run Away" } };
function loadGame() {
  const s = store.get(SAVE_KEY, null);
  if (!s || !s.party) return false;
  G = s;
  // Fix Pokemon saved before an ability was removed (for example a Pickup Aipom becomes Run Away).
  for (const m of [...G.party, ...(G.box || [])]) {
    const fix = ABILITY_RENAMES[m.slug];
    if (fix && fix[m.ability]) m.ability = fix[m.ability];
  }
  return true;
}
const cap = () => levelCap(G.badges, G.flags.league);

// ---------- the map ----------
function curMap() { return MAPS[G.map]; }
function tileAt(map, x, y) { const row = map.grid[y]; return row && x >= 0 && x < row.length ? row[x] : " "; }
function npcVisible(n) {
  if (n.hideFlag && G.flags[n.hideFlag]) return false;
  if (n.showFlag && !G.flags[n.showFlag]) return false;
  if (n.hideBadges && G.badges >= n.hideBadges) return false;
  if (n.hideBeaten && G.beaten[n.trainer]) return false;
  return true;
}
function npcsHere() { return (curMap().npcs || []).filter(npcVisible); }
function itemsHere() { return (curMap().items || []).filter(it => !G.items[it.id]); }
function blocked(x, y) {
  const map = curMap();
  if (SOLID.has(tileAt(map, x, y))) return true;
  if (npcsHere().some(n => n.x === x && n.y === y)) return true;
  if (itemsHere().some(it => it.x === x && it.y === y)) return true;
  return false;
}

// ---------- moving ----------
let busy = false;    // true while a script or walk animation runs
function tryMove(dir) {
  if (busy) return;
  G.dir = dir;
  const [dx, dy] = DIRS[dir];
  const nx = G.x + dx, ny = G.y + dy;
  const map = curMap();
  const warp = (map.warps || []).find(w => w.x === nx && w.y === ny);
  if (warp) {
    if (warp.gate && !gateOpen(warp.gate)) return;
    changeMap(warp.to, warp.tx, warp.ty);
    return;
  }
  if (blocked(nx, ny)) { draw(); return; }
  G.x = nx; G.y = ny; G.steps++;
  G.party.forEach(m => { m.steps = (m.steps || 0) + 1; if (G.steps % 128 === 0) m.friendship = Math.min(255, (m.friendship || 70) + 1); });
  draw();
  const trig = (map.triggers || []).find(t => t.x === nx && t.y === ny);
  if (trig) { runScript(trig.script); return; }
  if (checkTrainerSight()) return;
  // Wild Pokemon live in tall grass (;) and on cave floor (:). A map can set its own chance per step.
  const wildTile = [";", ":"].includes(tileAt(map, nx, ny));
  if (wildTile && map.encounters && Math.random() < (map.encounters.rate || 0.1)) startWild(map.encounters);
}
function changeMap(to, x, y) {
  G.map = to; G.x = x; G.y = y;
  showPlaceName(MAPS[to].name);
  draw();
  if (to === "lab" && !G.flags.intro) runScript("labIntro");
  else checkTrainerSight();
}
function gateOpen(gate) {
  if (gate === "needStarter" && !G.flags.starter) {
    say(["PROF. CEDAR: Wait! Don't go into the grass without a Pokemon!", "Come to my lab, it's the big building in town."]);
    return false;
  }
  return true;
}

// ---------- talking ----------
function interact() {
  if (busy) return;
  const [dx, dy] = DIRS[G.dir];
  let fx = G.x + dx, fy = G.y + dy;
  const map = curMap();
  // Talk across a counter
  if (tileAt(map, fx, fy) === "%" && !npcsHere().some(n => n.x === fx && n.y === fy)) { fx += dx; fy += dy; }
  const npc = npcsHere().find(n => n.x === fx && n.y === fy);
  if (npc) { talkTo(npc); return; }
  const it = itemsHere().find(i => i.x === G.x + dx && i.y === G.y + dy);
  if (it) {
    G.items[it.id] = true;
    if (it.tm) { giveTM(it.tm, [`You found ${tmLabel(it.tm)} ${it.tm}!`]); draw(); return; }
    addItem(it.item, it.count || 1);
    say([`You found ${it.count > 1 ? it.count + " " : "a "}${it.item}${it.count > 1 ? "s" : ""}!`]);
    draw(); return;
  }
  const sign = map.signs && map.signs[`${G.x + dx},${G.y + dy}`];
  if (sign) say(sign.split("\n"));
}
function talkTo(npc) {
  // Turn to face the player
  const opp = { up: "down", down: "up", left: "right", right: "left" };
  npc.dir = opp[G.dir];
  draw();
  if (npc.trainer) {
    const t = TRAINERS[npc.trainer];
    if (G.beaten[npc.trainer]) { say([`${t.title.toUpperCase()} ${t.name.toUpperCase()}: ${t.lose}`]); return; }
    startTrainer(npc.trainer);
    return;
  }
  if (npc.script) { runScript(npc.script, npc.arg, npc); return; }
  if (npc.say) say(npc.say.map((l, i) => (i === 0 ? npc.name.toUpperCase() + ": " : "") + l));
}
function addItem(name, n) { G.bag[name] = (G.bag[name] || 0) + n; }
// Adds a TM (you keep it forever and can use it again and again) and says so.
function giveTM(move, lines, then) {
  if (!G.tms.includes(move)) G.tms.push(move);
  say([...lines, `${move}: ${moveInfo(move)}`, "TMs can be used again and again. Find them in the Bag."], then);
}

// ---------- trainers spotting you ----------
function checkTrainerSight() {
  const map = curMap();
  for (const n of npcsHere()) {
    if (!n.trainer || n.noSight || G.beaten[n.trainer]) continue;
    const [dx, dy] = DIRS[n.dir];
    for (let d = 1; d <= 4; d++) {
      const x = n.x + dx * d, y = n.y + dy * d;
      if (x === G.x && y === G.y) {
        busy = true;
        showSpotted(n, () => walkTrainerTo(n, d - 1, () => { busy = false; startTrainer(n.trainer); }));
        return true;
      }
      if (SOLID.has(tileAt(map, x, y)) || npcsHere().some(o => o !== n && o.x === x && o.y === y)) break;
    }
  }
  return false;
}
function walkTrainerTo(n, steps, done) {
  const [dx, dy] = DIRS[n.dir];
  let i = 0;
  const step = () => {
    if (i >= steps) { done(); return; }
    n.x += dx; n.y += dy; i++; draw();
    setTimeout(step, 140);
  };
  step();
}

// ---------- battles ----------
function buildTeam(team) {
  return team.map(e => Array.isArray(e) ? createMon(e[0], e[1]) : createMon(e.species, e.level, { ability: e.ability, item: e.item, moves: e.moves }));
}
function startTrainer(id, after) {
  const t = TRAINERS[id];
  const intro = `${t.title.toUpperCase()} ${t.name.toUpperCase()}: ${t.intro}`;
  // A copy of the trainer, with how smart they are filled in (their own `ai`, or the badge ramp).
  const trainer = { ...t, ai: t.ai || aiForBadges(G.badges) };
  say([intro], () => beginBattle({ kind: "trainer", trainerId: id, trainer, foes: buildTeam(t.team), after }));
}
function startAvery(stage, intro, after) {
  const team = buildTeam(averyTeam(stage, G.starter));
  const t = { title: "Rival", name: "Avery", money: 40, ai: stage <= 2 ? "random" : aiForBadges(G.badges) };
  say(intro, () => beginBattle({ kind: "trainer", trainerId: "avery" + stage, trainer: t, foes: team, story: stage === 1, after }));
}
function startWild(enc) {
  let total = enc.list.reduce((a, c) => a + c[1], 0), r = Math.random() * total, slug = enc.list[0][0];
  for (const [s, w] of enc.list) { if ((r -= w) < 0) { slug = s; break; } }
  const lv = enc.levels[0] + rnd(enc.levels[1] - enc.levels[0] + 1);
  beginBattle({ kind: "wild", foes: [createMon(slug, lv)] });
}
// After any battle: EXP, money, badges, whiting out. Called by the battle screen.
function battleFinished(info, B) {
  const won = B.winner === 0;
  const lines = [];
  if (info.kind === "trainer" && won) {
    const t = info.trainer;
    const top = Math.max(...B.sides[1].party.map(m => m.level));
    const pay = t.money * top;
    G.money += pay;
    G.beaten[info.trainerId] = true;
    lines.push(`You defeated ${t.title} ${t.name}!`, `You got $${pay} for winning.`);
    if (t.lose) lines.push(`${t.name.toUpperCase()}: ${t.lose}`);
    if (t.gym) {
      G.badges = Math.max(G.badges, t.gym);
      lines.push(`You received the ${t.badge}!`, `The level cap is now ${cap()}.`);
    }
    // Rewards some trainers hand over: a TM (`tm`) and a held item (`gift`).
    if (t.tm && !G.tms.includes(t.tm)) { G.tms.push(t.tm); lines.push(`You got ${tmLabel(t.tm)} ${t.tm}! TMs can be used again and again.`); }
    if (t.gift) { addItem(t.gift, 1); lines.push(`You got a ${t.gift}!`); }
    if (t.next) lines.push(...t.next);
  }
  if (B.caught) {
    const m = B.caught;
    delete m.b;
    m.status = m.status === "" ? "" : m.status;
    if (G.party.length < 6) { G.party.push(m); lines.push(`${monName(m)} joined your team!`); }
    else { G.box.push(m); lines.push(`Your team is full, so ${monName(m)} was sent to the PC.`); }
  }
  G.party.forEach(m => { delete m.b; });
  const lost = !won && !B.ran;
  if (lost && !info.story) {
    const lostMoney = Math.floor(G.money / 2);
    G.money -= lostMoney;
    lines.push("You have no more Pokemon that can fight!", `You panicked and dropped $${lostMoney}...`, "...", "You hurried back to safety.");
    say(lines, () => { G.party.forEach(healMon); changeMap(G.heal.map, G.heal.x, G.heal.y); if (info.after) info.after(false); });
    return;
  }
  if (info.story && !won) { G.party.forEach(healMon); }
  say(lines.length ? lines : [""], () => { if (info.after) info.after(won); });
}

// ---------- story scripts ----------
function runScript(name, arg, npc) {
  const S = SCRIPTS[name];
  if (S) S(arg, npc);
}
const SCRIPTS = {
  mom() {
    if (!G.flags.starter) { say(["MOM: Professor Cedar called! He's waiting for you at his lab.", "It's the big building in the middle of town."]); return; }
    say(["MOM: You look tired. Take a rest!"], () => {
      G.party.forEach(healMon); G.heal = { map: "home", x: 2, y: 4 };
      say(["Your Pokemon are fully healed!", "MOM: Come back any time!"]);
    });
  },
  labIntro() {
    G.flags.intro = true;
    say(["PROF. CEDAR: There you are! Welcome to the lab.",
      "In this region, Pokemon battle side by side, two at a time.",
      "Every trainer needs a partner to start. Three are waiting on the table.",
      "AVERY: Finally! I've been waiting forever. You pick first, I'll pick second!",
      "PROF. CEDAR: Go on, choose one of the Poke Balls on the table."]);
  },
  cedar() {
    if (!G.flags.starter) { say(["PROF. CEDAR: Pick one of the three Poke Balls on the table!"]); return; }
    say(["PROF. CEDAR: Route 1 is north of town. Pebblebrook is past it, then Route 2 and Breezeport City.",
      "Aron runs the gym there. Win two-on-two battles and you'll be ready!"]);
  },
  starterBall(slug) {
    if (G.flags.starter) return;
    const sp = SPECIES[slug];
    say([`It's ${sp.name}, the ${sp.types.join("/")} type Pokemon. Take this one?`], () => {
      choose(["Yes", "No"], i => {
        if (i !== 0) return;
        const m = createMon(slug, 5, { ability: sp.abilities[0].name });
        G.party.push(m); G.starter = slug; G.flags.starter = true; draw();
        const rival = SPECIES[AVERY_STARTER[slug]].name;
        say([`You received ${sp.name}!`, `AVERY: Then I'll take ${rival}! It's strong against yours. Hehe.`,
          "AVERY: Come on, let's battle right now!"], () => {
          startAvery(1, ["AVERY: Ready? Here I go!"], () => {
            G.flags.rival1 = true; G.party.forEach(healMon); addItem("Poke Ball", 5); addItem("Potion", 2); draw();
            say(["AVERY: Whoa, what a battle! I'm heading to Pebblebrook. Catch you there!",
              "PROF. CEDAR: Wonderful! Take these: 5 Poke Balls and 2 Potions.",
              "Catch a second Pokemon soon. Two-on-two battles are much easier with a partner!",
              "Your team shares EXP, too: Pokemon that didn't battle still get half. You can switch the Exp. Share off in the menu.",
              "Your Pokemon can't grow past the level cap until you beat the next gym. Right now it's " + cap() + "."]);
          });
        });
      }, { cancel: 1 });
    });
  },
  averyMid() {
    if (G.flags.rival2 || !G.flags.rival1) return;
    busy = true;
    const avery = MAPS.pebblebrook.npcs.find(n => n.id === "avery2");
    avery.dir = "down";
    showSpotted(avery, () => {
      busy = false;
      startAvery(2, ["AVERY: Hey! I've been training on Route 1. You too?", "AVERY: Two-on-two this time. Let's see how strong you got!"], won => {
        if (!won) return;
        G.flags.rival2 = true; draw();
        say(["AVERY: Argh, you're good! I'll beat you in Breezeport, just watch!", "AVERY: Oh, and the lady in that house heals Pokemon for free."]);
      });
    });
  },
  // The third rival battle, at the top of Mossfield Town, halfway to Gym 2.
  averyMoss() {
    if (G.flags.rival3 || !G.flags.rival2) return;
    busy = true;
    const avery = MAPS.mossfield.npcs.find(n => n.id === "avery3");
    avery.dir = "down";
    showSpotted(avery, () => {
      busy = false;
      startAvery(3, ["AVERY: There you are! Did you see the people in raincoats?", "AVERY: Whatever. My partner evolved, and I caught an Aipom. Three on three!"], won => {
        if (!won) return;
        G.flags.rival3 = true; draw();
        say(["AVERY: No way! Even with three...", "AVERY: I'm going to check out that tunnel. Those raincoat people are up to something.",
          "AVERY: The man in the house on the left heals Pokemon. See you in Cragspire!"]);
      });
    });
  },
  heal(arg, npc) {
    const who = npc ? npc.name.toUpperCase() : "NURSE";
    say([`${who}: Let me heal your Pokemon for you.`], () => {
      G.party.forEach(healMon);
      G.heal = { map: G.map, x: G.x, y: G.y };
      say(["Your Pokemon are fully healed!", `${who}: Take care out there!`]);
    });
  },
  pc() { openPC(); },
  shop(arg) { openShop(SHOPS[arg]); },
  // A move tutor (TUTORS in maps.js): pay to teach a move, as often as you like.
  tutor(move) {
    const t = TUTORS[move];
    const ask = () => {
      say([`${t.who}: Teaching ${move} costs $${t.price}. You have $${G.money}.`], () => choose([`Yes ($${t.price})`, "No"], i => {
        if (i !== 0) return say([`${t.who}: Come back any time.`]);
        if (G.money < t.price) return say([`${t.who}: You don't have enough money. Come back with $${t.price}.`]);
        const able = G.party.filter(m => canLearnTutor(m.slug, move));
        if (!able.length) return say([`${t.who}: None of your Pokemon can learn ${move}.`, `It's for: ${t.learners.join(", ")}.`]);
        openParty(j => {
          const m = G.party[j];
          if (!canLearnTutor(m.slug, move)) return say([`${monName(m)} can't learn ${move}.`], ask);
          teachMove(m, move, false, learned => {
            if (!learned) return ask();
            G.money -= t.price; draw();
            say([`You paid $${t.price}.`, `${t.who}: Nicely done!`]);
          });
        }, `Teach ${move} to which Pokemon?`, () => say([`${t.who}: Come back any time.`]));
      }, { cancel: 1, info: () => esc(moveInfo(move)) }));
    };
    say([t.who + ": " + t.hello[0], ...t.hello.slice(1), `${move}: ${moveInfo(move)}`], ask);
  },
  // Someone hands you a gift once (GIFTS in maps.js), then gives a tip after that.
  giftItem(arg) {
    const g = GIFTS[arg];
    const talk = lines => lines.map((l, i) => (i === 0 ? g.who + ": " : "") + l);
    if (G.flags[arg]) { say(talk(g.after)); return; }
    G.flags[arg] = true;
    if (g.tm) { say(talk(g.give), () => giveTM(g.tm, [`You received ${tmLabel(g.tm)} ${g.tm}!`])); return; }
    const item = typeof g.item === "function" ? g.item() : g.item, n = g.count || 1;
    addItem(item, n);
    say([...talk(g.give), `You received ${n > 1 ? n + " " + item + "s" : "a " + item}!`]);
  },
};
