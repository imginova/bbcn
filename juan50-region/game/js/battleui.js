// battleui.js: the battle screen. Shows both sides, asks you for each Pokemon's action,
// hands the choices to the engine (battle.js), then plays back what happened line by line.

let BI = null;   // info about the current battle: who, what kind, what happens after

function beginBattle(info) {
  BI = info;
  const B = newBattle({ kind: info.kind, trainer: info.trainer, player: G.party, foes: info.foes, cap: cap(), expShare: !G.expShareOff });
  UI.battle = B;
  playLog(B, () => askCommands(B));
}

// Plays the engine's log lines one at a time, moving the HP bars with each line.
function playLog(B, then) {
  const log = B.log; B.log = [];
  if (!log.length) { then(); return; }
  say(log.map(l => l.text), then, log.map(l => l.snap));
}

function drawBattle(snap) {
  const B = UI.battle;
  const sideHtml = s => {
    const rows = snap ? snap[s] : B.sides[s].active.map(i => {
      const m = i >= 0 ? B.sides[s].party[i] : null;
      return m ? { name: monName(m), slug: m.slug, level: m.level, hp: m.hp, max: maxHp(m), status: m.status, mega: !!(m.b && m.b.mega), gender: m.gender } : null;
    });
    return rows.map(r => {
      if (!r) return `<div class="bmon empty"></div>`;
      const sp = SPECIES[r.slug];
      const types = r.mega && B ? "" : sp.types.map(t => `<span class="type t-${t.toLowerCase()}">${t.toUpperCase()}</span>`).join("");
      const st = r.hp <= 0 ? `<span class="tag fnt">FNT</span>` : r.status ? `<span class="tag">${STATUS_TAG[r.status]}</span>` : "";
      return `<div class="bmon${r.hp <= 0 ? " fainted" : ""}">
        <div class="bname">${esc(r.name)}${r.mega ? ' <span class="tag mega">MEGA</span>' : ""} <span class="blv">Lv${r.level}</span> ${st}</div>
        <div class="bhp">HP [${hpBar(r.hp, r.max, 14)}]${s === 0 ? ` ${r.hp}/${r.max}` : ""}</div>
        <div class="btypes">${types}</div></div>`;
    }).join("");
  };
  const balls = s => B.sides[s].party.map(m => m.hp > 0 ? `<span class="ball">o</span>` : `<span class="ball out">x</span>`).join("");
  const f = B.field;
  const field = [f.weather && { rain: "RAIN", sun: "SUN", sand: "SANDSTORM", snow: "SNOW" }[f.weather], f.terrain && f.terrain.toUpperCase() + " TERRAIN",
    f.trickRoom && "TRICK ROOM", B.sides[0].tailwind && "YOUR TAILWIND", B.sides[1].tailwind && "FOE TAILWIND"].filter(Boolean).join(" | ");
  $("battle").innerHTML = `
    <div class="bside foe"><div class="bline">${B.kind === "wild" ? "WILD POKEMON" : esc(B.trainer.title + " " + B.trainer.name).toUpperCase()} ${B.kind === "wild" ? "" : balls(1)}</div>${sideHtml(1)}</div>
    <div class="bfield">${field ? esc(field) : "&nbsp;"}</div>
    <div class="bside you">${sideHtml(0)}<div class="bline">YOU ${balls(0)}</div></div>`;
}

// ---------- choosing actions ----------
function askCommands(B) {
  if (B.over) return endBattle(B);
  const slots = [];
  for (let k = 0; k < B.sides[0].slots; k++) { const m = slotMon(B, 0, k); if (m && m.hp > 0) slots.push(k); }
  const choices = [];
  const plannedSwitch = new Set();
  let megaPlanned = false;
  const ask = idx => {
    if (idx >= slots.length) { runAndShow(B, choices); return; }
    const k = slots[idx], mon = slotMon(B, 0, k);
    const back = () => { if (idx > 0) { const c = choices[slots[idx - 1]]; if (c && c.type === "switch") plannedSwitch.delete(c.to); if (c && c.mega) megaPlanned = false; ask(idx - 1); } else ask(0); };
    const opts = ["Fight", "Pokemon", "Bag", B.kind === "wild" ? "Run" : (idx > 0 ? "Back" : "Run")];
    choose(opts, i => {
      if (i === 0) pickMove(B, k, mon, megaPlanned, c => { choices[k] = c; if (c.mega) megaPlanned = true; ask(idx + 1); }, () => ask(idx));
      else if (i === 1) pickSwitch(B, plannedSwitch, `Switch ${monName(mon)} for?`, to => {
        if (to === null) return ask(idx);
        plannedSwitch.add(to); choices[k] = { type: "switch", to }; ask(idx + 1);
      });
      else if (i === 2) openBag(null, name => {
        if (!name) return ask(idx);
        const it = BAG_ITEMS[name] || {};
        if (it.kind === "ball") {
          if (B.kind !== "wild") return say(["You can't catch another trainer's Pokemon!"], () => ask(idx));
          G.bag[name]--; choices[k] = { type: "ball", name }; return runAndShow(B, choices);
        }
        if (!it.kind) return say(["You can't use that here."], () => ask(idx));
        openParty(j => {
          const target = G.party[j];
          const ok = (it.kind === "heal" && target.hp > 0 && target.hp < maxHp(target)) || (it.kind === "cure" && it.cures.includes(target.status)) || (it.kind === "revive" && target.hp <= 0);
          if (!ok) return say(["It won't have any effect."], () => ask(idx));
          G.bag[name]--; choices[k] = { type: "item", name, on: j }; ask(idx + 1);
        }, `Use ${name} on which Pokemon?`, () => ask(idx));
      });
      else if (B.kind === "wild") { choices[k] = { type: "run" }; runAndShow(B, choices); }
      else if (idx > 0) back();
      else say(["There's no running from a trainer battle!"], () => ask(idx));
    }, { title: `What will ${monName(mon)} do?`, cols: true });
  };
  ask(0);
}

function pickMove(B, k, mon, megaPlanned, done, cancel) {
  const usable = usableMoves(mon).map(m => m.name);
  const canMega = !megaPlanned && !B.sides[0].megaUsed && MEGA[itemOf(mon)] && MEGA[itemOf(mon)].base === mon.slug && !mon.b.mega;
  let mega = false;
  const show = () => {
    const opts = mon.moves.map(m => {
      const d = MOVES[m.name];
      return `${esc(m.name)} <span class="sub">${d.type} ${m.pp}/${m.max}</span>`;
    });
    if (canMega) opts.push(mega ? "[X] Mega Evolve" : "[ ] Mega Evolve");
    const disabled = mon.moves.map(m => !usable.includes(m.name));
    choose(opts, i => {
      if (canMega && i === mon.moves.length) { mega = !mega; show(); return; }
      const name = mon.moves[i].name;
      pickTarget(B, k, name, target => {
        if (target === undefined) return show();
        const c = { type: "move", move: name, target, mega };
        const bench = G.party.map((m, j) => j).filter(j => G.party[j].hp > 0 && !B.sides[0].active.includes(j));
        if (["U-turn", "Volt Switch", "Flip Turn", "Parting Shot", "Baton Pass"].includes(name) && bench.length) {
          return choose(bench.map(j => monRow(G.party[j])), j => { c.pivotTo = bench[j]; done(c); }, { title: "Who comes in after the switch?", wide: true });
        }
        if (name === "Revival Blessing") {
          const dead = G.party.map((m, j) => j).filter(j => G.party[j].hp <= 0);
          if (dead.length) return choose(dead.map(j => monRow(G.party[j])), j => { c.reviveIdx = dead[j]; done(c); }, { title: "Revive which Pokemon?", wide: true });
        }
        done(c);
      });
    }, { cancel, title: canMega ? "Pick a move (or toggle Mega Evolution)." : "Pick a move.", disabled,
      info: i => i < mon.moves.length ? esc(moveInfo(mon.moves[i].name)) : "Mega Evolve this turn (once per battle)." });
  };
  show();
}

// Who a move hits. Spread moves and self moves need no choice.
function pickTarget(B, k, name, done) {
  const t = MOVES[name].target;
  const singleTarget = !["all-opponents", "all-other-pokemon", "user", "users-field", "user-and-allies", "entire-field", "opponents-field", "ally", "all-allies", "user-or-ally", "random-opponent"].includes(t);
  if (!singleTarget) return done(null);
  const opts = [], targets = [];
  for (let j = 0; j < B.sides[1].slots; j++) { const m = slotMon(B, 1, j); if (m && m.hp > 0) { opts.push(`Foe: ${monName(m)}`); targets.push({ side: 1, slot: j }); } }
  const ally = B.sides[0].slots > 1 ? slotMon(B, 0, 1 - k) : null;
  if (ally && ally.hp > 0 && MOVES[name].category !== "Status" || (ally && ally.hp > 0 && ["Heal Pulse", "Pollen Puff", "Helping Hand"].includes(name))) { opts.push(`Ally: ${monName(ally)}`); targets.push({ side: 0, slot: 1 - k }); }
  if (targets.length <= 1) return done(targets[0] || null);
  choose(opts, i => done(targets[i]), { cancel: () => done(undefined), title: `${name}: which target?` });
}

function pickSwitch(B, planned, title, done) {
  const bench = G.party.map((m, j) => j).filter(j => G.party[j].hp > 0 && !B.sides[0].active.includes(j) && !planned.has(j));
  if (!bench.length) return say(["There's no one else who can battle!"], () => done(null));
  // Picking a Pokemon asks whether to send it out or look at its summary first, like the main games.
  const again = () => pickSwitch(B, planned, title, done);
  choose(bench.map(j => monRow(G.party[j])), i => {
    const mon = G.party[bench[i]];
    choose(["Send out", "Summary", "Back"], c => {
      if (c === 0) done(bench[i]);
      else if (c === 1) showSummary(mon, again);
      else again();
    }, { title: monName(mon), cancel: 2 });
  }, { title, wide: true, cancel: () => done(null) });
}

// ---------- playing a turn ----------
function runAndShow(B, choices) {
  runTurn(B, choices);
  playLog(B, () => afterTurn(B));
}
function afterTurn(B) {
  drainExp(B, () => {
    if (B.over) return endBattle(B);
    refillSlots(B);              // the other side sends in replacements
    const need = [];
    for (let k = 0; k < B.sides[0].slots; k++) {
      const m = slotMon(B, 0, k);
      if (m && m.hp > 0) continue;
      const bench = G.party.map((x, j) => j).filter(j => G.party[j].hp > 0 && !B.sides[0].active.includes(j));
      if (bench.length) need.push(k);
    }
    const fill = idx => {
      if (idx >= need.length) { playLog(B, () => askCommands(B)); return; }
      pickSwitch(B, new Set(), "Send out which Pokemon?", to => {
        if (to === null) return fill(idx);
        switchIn(B, 0, need[idx], to); fill(idx + 1);
      });
    };
    playLog(B, () => fill(0));
  });
}
// EXP from this turn's knockouts, with level-ups and new moves.
function drainExp(B, done) {
  const q = B.expQueue; B.expQueue = [];
  const step = i => {
    if (i >= q.length) return done();
    const { mon, amount } = q[i];
    if (mon.hp <= 0 && !B.over) return step(i + 1);
    const events = gainExp(mon, amount, cap());
    const lines = [];
    const capped = events.some(e => e.kind === "capped");
    if (!(capped && events.length === 1)) lines.push(`${monName(mon)} gained ${amount} EXP. Points!`);
    const learn = [];
    for (const e of events) {
      if (e.kind === "level") { lines.push(`${monName(mon)} grew to level ${e.level}!`); mon.leveled = true; }
      if (e.kind === "learn") learn.push(e.move);
    }
    if (capped) lines.push(`${monName(mon)} is at the level cap (Lv ${cap()}) and can't grow until you beat the next big battle.`);
    say(lines, () => learnChain(mon, learn, () => step(i + 1)));
  };
  step(0);
}

function endBattle(B) {
  drainExp(B, () => {
    // Evolutions happen after the battle
    const evos = G.party.filter(m => m.leveled && m.hp > 0).map(m => ({ m, to: evolutionFor(m, "level") })).filter(e => e.to);
    G.party.forEach(m => { delete m.leveled; });
    UI.battle = null;
    draw();
    const info = BI; BI = null;
    const next = i => {
      if (i >= evos.length) return battleFinished(info, B);
      evolveScene(evos[i].m, evos[i].to, () => next(i + 1));
    };
    next(0);
  });
}
