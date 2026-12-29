// battle.js: the battle engine. It knows nothing about the screen: the screen gives it
// everyone's choices for a turn, and it plays the turn and writes what happened into
// a log that the screen shows one line at a time.
// Trainer battles are doubles (two Pokemon out per side), wild battles are singles.

const STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"];
const STAGE_NAME = { attack: "atk", defense: "def", "special-attack": "spa", "special-defense": "spd", speed: "spe", accuracy: "acc", evasion: "eva" };
const STAT_LABEL = { atk: "Attack", def: "Defense", spa: "Sp. Atk", spd: "Sp. Def", spe: "Speed", acc: "accuracy", eva: "evasiveness" };
const STATUS_LABEL = { brn: "burned", par: "paralyzed", psn: "poisoned", tox: "badly poisoned", slp: "asleep", frz: "frozen" };
const AILMENT_CODE = { burn: "brn", paralysis: "par", poison: "psn", sleep: "slp", freeze: "frz" };

const rnd = n => Math.floor(Math.random() * n);
const chance = pct => Math.random() * 100 < pct;
function meta(name) { return Object.assign({}, MOVE_META[name] || {}, MOVE_FIX[name] || {}); }

// ---------- setting up ----------
function newBattle(opts) {
  const B = {
    kind: opts.kind, trainer: opts.trainer || null, cap: opts.cap, expShare: opts.expShare !== false,
    turn: 0, log: [], over: false, winner: -1, caught: null, ran: false,
    field: { weather: "", wTurns: 0, terrain: "", tTurns: 0, trickRoom: 0 },
    participants: new Set(), expQueue: [], fainted: [0, 0],
  };
  const slots = opts.kind === "wild" ? 1 : 2;
  B.sides = [
    { name: "you", isPlayer: true, party: opts.player, active: [], slots, tailwind: 0, reflect: 0, screen: 0, veil: 0, megaUsed: false },
    { name: opts.trainer ? opts.trainer.name : "wild", isPlayer: false, party: opts.foes, active: [], slots, tailwind: 0, reflect: 0, screen: 0, veil: 0, megaUsed: false },
  ];
  for (const side of B.sides) {
    side.party.forEach(m => resetVolatile(m));
    for (let i = 0; i < side.party.length && side.active.length < side.slots; i++) {
      if (side.party[i].hp > 0) side.active.push(i);
    }
    while (side.active.length < side.slots) side.active.push(-1);
  }
  if (opts.kind === "wild") blog(B, `A wild ${monName(B.sides[1].party[0])} appeared!`);
  else blog(B, `${B.trainer.title} ${B.trainer.name} wants to battle!`);
  for (const s of [1, 0]) for (let k = 0; k < B.sides[s].slots; k++) {
    const m = slotMon(B, s, k);
    if (!m) continue;
    if (s === 0) blog(B, `Go! ${monName(m)}!`);
    else if (B.kind !== "wild") blog(B, `${B.trainer.name} sent out ${monName(m)}!`);
  }
  allActive(B).forEach(a => { if (a.side === 0) B.participants.add(a.mon.id); });
  speedSorted(B).forEach(a => onEntry(B, a.side, a.slot));
  return B;
}
function resetVolatile(m) {
  m.b = { st: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 }, turns: 0, protect: 0, protected: false,
    flinch: false, confused: 0, taunt: 0, encore: 0, encoreMove: "", choice: "", lock: "", lockTurns: 0, charging: "",
    recharge: false, sub: 0, seeded: false, yawn: 0, helped: false, followMe: false, charged: false, typeOverride: null,
    mega: null, toxic: 0, lastMove: "", hitThisTurn: false, movedThisTurn: false, saltCure: false, flashFire: false, lastDamageTaken: 0 };
}

// ---------- looking things up ----------
function slotMon(B, s, k) { const i = B.sides[s].active[k]; return i >= 0 ? B.sides[s].party[i] : null; }
function allActive(B) {
  const out = [];
  for (let s = 0; s < 2; s++) for (let k = 0; k < B.sides[s].slots; k++) { const m = slotMon(B, s, k); if (m && m.hp > 0) out.push({ side: s, slot: k, mon: m }); }
  return out;
}
function whereIs(B, mon) {
  for (let s = 0; s < 2; s++) for (let k = 0; k < B.sides[s].slots; k++) if (slotMon(B, s, k) === mon) return { side: s, slot: k };
  return null;
}
function sideOf(B, mon) { return B.sides[0].party.includes(mon) ? 0 : 1; }
function displayName(B, mon) { return (sideOf(B, mon) === 1 ? (B.kind === "wild" ? "The wild " : "The foe's ") : "") + monName(mon); }
function typesOf(mon) {
  if (mon.b && mon.b.typeOverride) return mon.b.typeOverride;
  if (mon.b && mon.b.mega) return MEGA[mon.b.mega].types;
  return SPECIES[mon.slug].types;
}
function abilityOf(mon) { return mon.b && mon.b.mega ? MEGA[mon.b.mega].ability : mon.ability; }
function hasAbility(mon, name, user) {
  if (user && user !== mon && ["Mold Breaker", "Teravolt", "Turboblaze"].includes(abilityOf(user))) {
    if (["Levitate", "Water Absorb", "Volt Absorb", "Flash Fire", "Lightning Rod", "Multiscale", "Sturdy", "Armor Tail",
      "Thick Fat", "Good as Gold", "Shell Armor", "Purifying Salt", "Inner Focus", "Clear Amulet"].includes(name)) return false;
  }
  return abilityOf(mon) === name;
}
function itemOf(mon) { return mon.item || ""; }
function rawStats(mon) { return statsOf(mon.slug, mon.level, mon.b && mon.b.mega); }
function isGrounded(mon) { return !typesOf(mon).includes("Flying") && abilityOf(mon) !== "Levitate" && itemOf(mon) !== "Air Balloon"; }
function stageMult(st) { return st >= 0 ? (2 + st) / 2 : 2 / (2 - st); }

// A battle stat with stages, items, abilities and weather applied.
function stat(B, mon, key, opts = {}) {
  const i = STAT_KEYS.indexOf(key);
  let v = rawStats(mon)[i];
  const st = opts.ignoreStages ? 0 : mon.b.st[key];
  if (!(opts.crit && st < 0 && (key === "atk" || key === "spa")) && !(opts.crit && st > 0 && (key === "def" || key === "spd"))) v *= stageMult(st);
  const ab = abilityOf(mon), item = itemOf(mon), w = B.field.weather;
  if (key === "atk") {
    if (item === "Choice Band") v *= 1.5;
    if (ab === "Guts" && mon.status) v *= 1.5;
    if (ab === "Huge Power" || ab === "Pure Power") v *= 2;
  }
  if (key === "spa" && item === "Choice Specs") v *= 1.5;
  if (key === "spd") { if (item === "Assault Vest") v *= 1.5; if (w === "sand" && typesOf(mon).includes("Rock")) v *= 1.5; }
  if (key === "def" && w === "snow" && typesOf(mon).includes("Ice")) v *= 1.5;
  if ((key === "def" || key === "spd") && item === "Eviolite" && EVOLUTIONS[mon.slug]) v *= 1.5;
  if (key === "spe") {
    if (item === "Choice Scarf") v *= 1.5;
    if ((ab === "Swift Swim" && w === "rain") || (ab === "Chlorophyll" && w === "sun") || (ab === "Sand Rush" && w === "sand") || (ab === "Slush Rush" && w === "snow")) v *= 2;
    if (mon.status === "par") v *= 0.5;
    if (B.sides[sideOf(B, mon)].tailwind > 0) v *= 2;
  }
  return Math.floor(v);
}
function speedSorted(B) {
  const list = allActive(B).map(a => ({ ...a, spe: stat(B, a.mon, "spe") + Math.random() / 10 }));
  list.sort((x, y) => B.field.trickRoom ? x.spe - y.spe : y.spe - x.spe);
  return list;
}

// ---------- the log ----------
// Each line carries a snapshot of everyone's HP so the screen can move the HP bars line by line.
function blog(B, text) {
  const snap = [0, 1].map(s => B.sides[s].active.map(i => {
    const m = i >= 0 ? B.sides[s].party[i] : null;
    return m ? { id: m.id, name: monName(m), slug: m.slug, level: m.level, hp: m.hp, max: maxHp(m), status: m.status, mega: !!m.b.mega, gender: m.gender } : null;
  }));
  B.log.push({ text, snap });
}

// ---------- damage ----------
function movePower(B, user, target, name) {
  const mv = MOVES[name];
  let p = mv.power || 0;
  const us = rawStats(user);
  switch (name) {
    case "Rage Fist": p = Math.min(350, 50 + 50 * (user.rageFists || 0)); break;
    case "Last Respects": p = Math.min(5050, 50 + 50 * B.fainted[sideOf(B, user)]); break;
    case "Electro Ball": { const r = stat(B, user, "spe") / Math.max(1, stat(B, target, "spe")); p = r >= 4 ? 150 : r >= 3 ? 120 : r >= 2 ? 80 : r >= 1 ? 60 : 40; break; }
    case "Gyro Ball": p = Math.min(150, Math.floor(25 * stat(B, target, "spe") / Math.max(1, stat(B, user, "spe"))) + 1); break;
    case "Flail": case "Reversal": { const r = Math.floor(48 * user.hp / maxHp(user)); p = r < 2 ? 200 : r < 5 ? 150 : r < 10 ? 100 : r < 17 ? 80 : r < 33 ? 40 : 20; break; }
    case "Stored Power": p = 20 + 20 * Object.values(user.b.st).filter(v => v > 0).reduce((a, c) => a + c, 0); break;
    case "Acrobatics": if (!itemOf(user)) p *= 2; break;
    case "Facade": if (user.status) p *= 2; break;
    case "Hex": if (target.status) p *= 2; break;
    case "Venoshock": if (target.status === "psn" || target.status === "tox") p *= 2; break;
    case "Brine": if (target.hp * 2 <= maxHp(target)) p *= 2; break;
    case "Knock Off": if (itemOf(target) && !MEGA[itemOf(target)]) p = Math.floor(p * 1.5); break;
    case "Assurance": if (target.b.hitThisTurn) p *= 2; break;
    case "Payback": case "Avalanche": if (target.b.movedThisTurn) p *= 2; break;
    case "Weather Ball": if (B.field.weather) p *= 2; break;
    case "Terrain Pulse": if (B.field.terrain && isGrounded(user)) p *= 2; break;
    case "Spit Up": p = 100 * (user.b.stock || 0); break;
    case "Fling": p = 30; break;
    case "Heavy Slam": { const r = (SPECIES[user.slug].meta.weightHg || 100) / Math.max(1, SPECIES[target.slug].meta.weightHg || 100); p = r >= 5 ? 120 : r >= 4 ? 100 : r >= 3 ? 80 : r >= 2 ? 60 : 40; break; }
  }
  return p;
}
function moveType(B, user, name) {
  let t = MOVES[name].type;
  const ab = abilityOf(user);
  if (t === "Normal") {
    const skin = { Galvanize: "Electric", Pixilate: "Fairy", Refrigerate: "Ice", Aerilate: "Flying", Dragonize: "Dragon" }[ab];
    if (skin) t = skin;
  }
  if (name === "Weather Ball") t = { rain: "Water", sun: "Fire", sand: "Rock", snow: "Ice" }[B.field.weather] || "Normal";
  if (name === "Terrain Pulse" && isGrounded(user)) t = { electric: "Electric", grassy: "Grass", misty: "Fairy", psychic: "Psychic" }[B.field.terrain] || "Normal";
  return t;
}
function isContact(name) { const mv = MOVES[name]; return mv.category === "Physical" ? !NON_CONTACT.has(name) : SPECIAL_CONTACT.has(name); }
function effectiveness(B, user, target, name, type) {
  let eff = typeMult(type, typesOf(target));
  if (eff === 0 && typesOf(target).includes("Ghost") && (type === "Normal" || type === "Fighting") && hasAbility(user, "Scrappy")) {
    eff = typeMult(type, typesOf(target).filter(t => t !== "Ghost"));
  }
  if (type === "Ground" && (hasAbility(target, "Levitate", user) || itemOf(target) === "Air Balloon")) eff = 0;
  if (name === "Freeze-Dry" && typesOf(target).includes("Water")) eff *= 4;
  return eff;
}

// The damage formula. opts: crit, roll (0..15), spread, ai (skip randomness for AI scoring).
function calcDamage(B, user, target, name, opts = {}) {
  const mv = MOVES[name];
  if (!mv || mv.category === "Status") return { dmg: 0, eff: 1 };
  const type = moveType(B, user, name);
  const eff = effectiveness(B, user, target, name, type);
  if (eff === 0) return { dmg: 0, eff: 0 };
  // Fixed-damage moves
  if (name === "Night Shade" || name === "Seismic Toss") return { dmg: user.level, eff: 1 };
  if (name === "Super Fang") return { dmg: Math.max(1, Math.floor(target.hp / 2)), eff: 1 };
  if (name === "Endeavor") return { dmg: Math.max(0, target.hp - user.hp), eff: 1 };
  const physical = mv.category === "Physical";
  let power = movePower(B, user, target, name);
  const uab = abilityOf(user), titem = itemOf(target), uitem = itemOf(user);
  // Power modifiers
  let pm = 1;
  if (uab === "Technician" && power <= 60) pm *= 1.5;
  if (uab === "Tough Claws" && isContact(name)) pm *= 1.3;
  if (uab === "Iron Fist" && PUNCH.has(name)) pm *= 1.2;
  if (uab === "Sharpness" && SLICING.has(name)) pm *= 1.5;
  if (uab === "Mega Launcher" && PULSE.has(name)) pm *= 1.5;
  if (uab === "Sheer Force" && hasSecondary(name)) pm *= 1.3;
  if (["Galvanize", "Pixilate", "Refrigerate", "Aerilate", "Dragonize"].includes(uab) && mv.type === "Normal") pm *= 1.2;
  if (user.b.charged && type === "Electric") pm *= 2;
  if (user.b.helped) pm *= 1.5;
  if (uitem === "Muscle Band" && physical) pm *= 1.1;
  if (uitem === "Wise Glasses" && !physical) pm *= 1.1;
  if (uitem === "Punching Glove" && PUNCH.has(name)) pm *= 1.1;
  if (TYPE_ITEM[uitem] === type) pm *= 1.2;
  if (user.b.flashFire && type === "Fire") pm *= 1.5;
  const grounded = isGrounded(user);
  if (B.field.terrain === "electric" && grounded && type === "Electric") pm *= 1.3;
  if (B.field.terrain === "grassy" && grounded && type === "Grass") pm *= 1.3;
  if (B.field.terrain === "psychic" && grounded && type === "Psychic") pm *= 1.3;
  if (B.field.terrain === "misty" && isGrounded(target) && type === "Dragon") pm *= 0.5;
  if (B.field.terrain === "grassy" && (name === "Earthquake" || name === "Bulldoze") && isGrounded(target)) pm *= 0.5;
  if (hasAbility(target, "Thick Fat", user) && (type === "Fire" || type === "Ice")) pm *= 0.5;
  if (hasAbility(target, "Purifying Salt", user) && type === "Ghost") pm *= 0.5;
  power = Math.max(1, Math.floor(power * pm));
  // Attack and defense
  const atkKey = name === "Body Press" ? "def" : physical ? "atk" : "spa";
  const defKey = physical || name === "Psyshock" ? "def" : "spd";
  const atkMon = name === "Foul Play" ? target : user;
  let atk = stat(B, atkMon, atkKey, { crit: opts.crit, ignoreStages: hasAbility(target, "Unaware", user) });
  let def = stat(B, target, defKey, { crit: opts.crit, ignoreStages: hasAbility(user, "Unaware") });
  if (name === "Body Press") atk = stat(B, user, "def", { crit: opts.crit });
  let dmg = Math.floor(Math.floor(Math.floor(2 * user.level / 5 + 2) * power * atk / Math.max(1, def)) / 50) + 2;
  // Final modifiers, in the official order
  if (opts.spread) dmg = Math.floor(dmg * 0.75);
  const w = B.field.weather;
  if ((w === "rain" && type === "Water") || (w === "sun" && type === "Fire")) dmg = Math.floor(dmg * 1.5);
  if ((w === "rain" && type === "Fire") || (w === "sun" && type === "Water")) dmg = Math.floor(dmg * 0.5);
  if (opts.crit) dmg = Math.floor(dmg * 1.5);
  if (!opts.ai) dmg = Math.floor(dmg * (85 + (opts.roll ?? rnd(16))) / 100);
  else dmg = Math.floor(dmg * (85 + (opts.roll ?? 7)) / 100);
  const stab = typesOf(user).includes(type);
  if (stab) dmg = Math.floor(dmg * (uab === "Adaptability" ? 2 : 1.5));
  dmg = Math.floor(dmg * eff);
  if (user.status === "brn" && physical && uab !== "Guts" && name !== "Facade") dmg = Math.floor(dmg * 0.5);
  // Screens, abilities, items
  const tSide = B.sides[sideOf(B, target)];
  if (!opts.crit && uab !== "Infiltrator") {
    if (tSide.veil || (physical && tSide.reflect) || (!physical && tSide.screen)) dmg = Math.floor(dmg * (B.kind === "wild" ? 0.5 : 2732 / 4096));
  }
  if (hasAbility(target, "Multiscale", user) && target.hp === maxHp(target)) dmg = Math.floor(dmg * 0.5);
  if (uab === "Tinted Lens" && eff < 1) dmg *= 2;
  if (uitem === "Expert Belt" && eff > 1) dmg = Math.floor(dmg * 1.2);
  if (uitem === "Life Orb") dmg = Math.floor(dmg * 1.3);
  if (eff > 1 && RESIST_BERRY[titem] === type && !opts.ai) dmg = Math.floor(dmg * 0.5);
  if (titem === "Chilan Berry" && type === "Normal" && !opts.ai) dmg = Math.floor(dmg * 0.5);
  return { dmg: Math.max(1, dmg), eff, type };
}
const TYPE_ITEM = { "Charcoal": "Fire", "Mystic Water": "Water", "Miracle Seed": "Grass", "Magnet": "Electric", "Never-Melt Ice": "Ice",
  "Black Belt": "Fighting", "Poison Barb": "Poison", "Soft Sand": "Ground", "Sharp Beak": "Flying", "Twisted Spoon": "Psychic",
  "Silver Powder": "Bug", "Hard Stone": "Rock", "Spell Tag": "Ghost", "Dragon Fang": "Dragon", "Black Glasses": "Dark",
  "Metal Coat": "Steel", "Silk Scarf": "Normal", "Fairy Feather": "Fairy" };
const RESIST_BERRY = { "Occa Berry": "Fire", "Passho Berry": "Water", "Wacan Berry": "Electric", "Rindo Berry": "Grass", "Yache Berry": "Ice",
  "Chople Berry": "Fighting", "Kebia Berry": "Poison", "Shuca Berry": "Ground", "Coba Berry": "Flying", "Payapa Berry": "Psychic",
  "Tanga Berry": "Bug", "Charti Berry": "Rock", "Kasib Berry": "Ghost", "Haban Berry": "Dragon", "Colbur Berry": "Dark",
  "Babiri Berry": "Steel", "Roseli Berry": "Fairy" };
function hasSecondary(name) {
  const m = meta(name);
  return (m.ailCh > 0 && m.ail && m.ail !== "none") || m.flinch > 0 || (m.cat === "damage-lower" && m.statCh > 0) || (m.cat === "damage-raise" && m.statCh > 0 && m.stats.every(s => s[1] > 0));
}

// ---------- targets ----------
function targetsFor(B, userPos, name, chosen) {
  const t = MOVES[name].target;
  const foes = allActive(B).filter(a => a.side !== userPos.side);
  const ally = allActive(B).filter(a => a.side === userPos.side && a.slot !== userPos.slot);
  switch (t) {
    case "all-opponents": return foes;
    case "all-other-pokemon": return allActive(B).filter(a => !(a.side === userPos.side && a.slot === userPos.slot));
    case "random-opponent": return foes.length ? [foes[rnd(foes.length)]] : [];
    case "ally": return ally;
    case "user": case "user-or-ally": case "users-field": case "user-and-allies": case "entire-field": case "opponents-field": case "all-allies": return [];
    default: {
      // A single target. If it fainted, hit the other foe instead.
      let tgt = chosen ? allActive(B).find(a => a.side === chosen.side && a.slot === chosen.slot) : null;
      if (!tgt) tgt = foes[0];
      if (tgt && tgt.side !== userPos.side) {
        // Follow Me / Rage Powder pull single-target attacks to themselves.
        const puller = foes.find(f => f.mon.b.followMe);
        if (puller && !(name === "Rage Powder")) tgt = puller;
        const type = moveType(B, slotMon(B, userPos.side, userPos.slot), name);
        if (type === "Electric") { const rod = foes.find(f => abilityOf(f.mon) === "Lightning Rod"); if (rod) tgt = rod; }
      }
      return tgt ? [tgt] : [];
    }
  }
}

// ---------- status and stats ----------
function canStatus(B, target, code, user) {
  if (target.hp <= 0 || target.status) return false;
  const types = typesOf(target);
  if (hasAbility(target, "Purifying Salt", user) || (user && user !== target && hasAbility(target, "Good as Gold", user) && false)) return false;
  if (B.field.terrain === "misty" && isGrounded(target)) return false;
  if (code === "brn" && types.includes("Fire")) return false;
  if (code === "par" && types.includes("Electric")) return false;
  if ((code === "psn" || code === "tox") && (types.includes("Poison") || types.includes("Steel"))) return false;
  if (code === "frz" && (types.includes("Ice") || B.field.weather === "sun")) return false;
  if (code === "slp" && B.field.terrain === "electric" && isGrounded(target)) return false;
  if (code === "slp" && (hasAbility(target, "Vital Spirit", user) || hasAbility(target, "Insomnia", user))) return false;
  if (code === "par" && hasAbility(target, "Limber", user)) return false;
  return true;
}
function setStatus(B, target, code, user) {
  if (!canStatus(B, target, code, user)) return false;
  target.status = code;
  if (code === "slp") target.sleep = 1 + rnd(3);
  if (code === "tox") target.b.toxic = 0;
  blog(B, `${displayName(B, target)} is ${STATUS_LABEL[code]}!`);
  // Synchronize-style abilities and Lum Berry
  if (itemOf(target) === "Lum Berry") { target.status = ""; target.item = ""; blog(B, `${displayName(B, target)}'s Lum Berry cured it!`); }
  return true;
}
function changeStat(B, mon, key, amount, byFoe) {
  if (mon.hp <= 0) return;
  if (byFoe && amount < 0) {
    if (itemOf(mon) === "Clear Amulet" || ["Clear Body", "White Smoke", "Full Metal Body"].includes(abilityOf(mon))) { blog(B, `${displayName(B, mon)}'s stats can't be lowered!`); return; }
    if (abilityOf(mon) === "Mirror Armor" && byFoe.mon) { changeStat(B, byFoe.mon, key, amount, null); return; }
    if (key === "acc" && abilityOf(mon) === "Keen Eye") return;
  }
  if (abilityOf(mon) === "Simple") amount *= 2;
  const before = mon.b.st[key];
  mon.b.st[key] = Math.max(-6, Math.min(6, before + amount));
  const diff = mon.b.st[key] - before;
  if (diff === 0) { blog(B, `${displayName(B, mon)}'s ${STAT_LABEL[key]} won't go any ${amount > 0 ? "higher" : "lower"}!`); return; }
  const word = Math.abs(diff) >= 3 ? "drastically" : Math.abs(diff) === 2 ? "sharply" : "";
  blog(B, `${displayName(B, mon)}'s ${STAT_LABEL[key]} ${diff > 0 ? "rose" : "fell"}${word ? " " + word : ""}!`);
  if (byFoe && diff < 0) {
    if (abilityOf(mon) === "Defiant") changeStat(B, mon, "atk", 2, null);
    if (abilityOf(mon) === "Competitive") changeStat(B, mon, "spa", 2, null);
    if (itemOf(mon) === "White Herb") { for (const k in mon.b.st) if (mon.b.st[k] < 0) mon.b.st[k] = 0; mon.item = ""; blog(B, `${displayName(B, mon)}'s White Herb restored its stats!`); }
    if (itemOf(mon) === "Eject Pack") mon.b.ejectPack = true;
  }
}
function damage(B, mon, amount, why) {
  if (mon.hp <= 0) return 0;
  const dealt = Math.min(mon.hp, Math.max(1, Math.floor(amount)));
  mon.hp -= dealt;
  if (why) blog(B, why);
  return dealt;
}
function heal(B, mon, amount, why) {
  if (mon.hp <= 0 || mon.hp >= maxHp(mon)) return;
  mon.hp = Math.min(maxHp(mon), mon.hp + Math.max(1, Math.floor(amount)));
  if (why) blog(B, why);
}

// ---------- switching in ----------
function onEntry(B, s, k) {
  const m = slotMon(B, s, k);
  if (!m || m.hp <= 0) return;
  const ab = abilityOf(m), name = displayName(B, m);
  const setWeather = (w, label) => { if (B.field.weather === w) return; B.field.weather = w; B.field.wTurns = itemOf(m) === WEATHER_ROCK[w] ? 8 : 5; blog(B, `${name}'s ${ab}: ${label}`); };
  const setTerrain = (t, label) => { if (B.field.terrain === t) return; B.field.terrain = t; B.field.tTurns = itemOf(m) === "Terrain Extender" ? 8 : 5; blog(B, `${name}'s ${ab}: ${label}`); };
  switch (ab) {
    case "Intimidate":
      blog(B, `${name}'s Intimidate!`);
      allActive(B).filter(a => a.side !== s).forEach(a => {
        if (["Inner Focus", "Scrappy", "Own Tempo", "Oblivious"].includes(abilityOf(a.mon))) { blog(B, `${displayName(B, a.mon)}'s ${abilityOf(a.mon)} kept its Attack up!`); return; }
        changeStat(B, a.mon, "atk", -1, { mon: m });
        if (abilityOf(a.mon) === "Rattled") changeStat(B, a.mon, "spe", 1, null);
      });
      break;
    case "Drizzle": setWeather("rain", "It started to rain!"); break;
    case "Drought": setWeather("sun", "The sunlight turned harsh!"); break;
    case "Sand Stream": setWeather("sand", "A sandstorm kicked up!"); break;
    case "Snow Warning": setWeather("snow", "It started to snow!"); break;
    case "Electric Surge": setTerrain("electric", "An electric current ran across the battlefield!"); break;
    case "Grassy Surge": setTerrain("grassy", "Grass grew to cover the battlefield!"); break;
    case "Misty Surge": setTerrain("misty", "Mist swirled around the battlefield!"); break;
    case "Psychic Surge": setTerrain("psychic", "The battlefield got weird!"); break;
    case "Hospitality": {
      const ally = allActive(B).find(a => a.side === s && a.slot !== k);
      if (ally) heal(B, ally.mon, maxHp(ally.mon) / 4, `${name}'s Hospitality: ${displayName(B, ally.mon)} drank its tea and felt better!`);
      break;
    }
  }
}
const WEATHER_ROCK = { rain: "Damp Rock", sun: "Heat Rock", sand: "Smooth Rock", snow: "Icy Rock" };

function switchIn(B, s, k, partyIdx, passStats) {
  const side = B.sides[s];
  const old = slotMon(B, s, k);
  if (old) {
    if (abilityOf(old) === "Regenerator" && old.hp > 0) old.hp = Math.min(maxHp(old), old.hp + Math.floor(maxHp(old) / 3));
    const keep = passStats ? old.b.st : null;
    const mega = old.b.mega;
    resetVolatile(old);
    old.b.mega = mega;
    if (old.hp > 0) blog(B, s === 0 ? `${monName(old)}, come back!` : `${B.trainer ? B.trainer.name : ""} withdrew ${monName(old)}!`);
    side.active[k] = partyIdx;
    const nm = side.party[partyIdx];
    resetVolatile(nm);
    if (keep) nm.b.st = { ...keep };
  } else side.active[k] = partyIdx;
  const nm = side.party[partyIdx];
  blog(B, s === 0 ? `Go! ${monName(nm)}!` : `${B.trainer.name} sent out ${monName(nm)}!`);
  if (s === 0) B.participants.add(nm.id);
  onEntry(B, s, k);
}

// ---------- running a turn ----------
// choices[side][slot] = {type:"move", move, target:{side,slot}, mega, pivotTo, reviveIdx}
//   | {type:"switch", to} | {type:"item", name, on} | {type:"ball", name} | {type:"run"}
function runTurn(B, playerChoices) {
  B.log = [];
  B.turn++;
  const choices = [playerChoices, aiChoices(B)];
  for (let s = 0; s < 2; s++) for (let k = 0; k < B.sides[s].slots; k++) { const m = slotMon(B, s, k); const c = choices[s][k]; if (m) m.b.plannedCategory = c && c.type === "move" ? MOVES[c.move].category : null; }
  for (const a of allActive(B)) { a.mon.b.hitThisTurn = false; a.mon.b.movedThisTurn = false; a.mon.b.helped = false; a.mon.b.followMe = false; a.mon.b.protected = false; }
  B.sides.forEach(sd => { sd.wideGuard = false; sd.quickGuard = false; });

  // Build the action list.
  const actions = [];
  for (let s = 0; s < 2; s++) for (let k = 0; k < B.sides[s].slots; k++) {
    const c = choices[s][k];
    const mon = slotMon(B, s, k);
    if (!c || !mon || mon.hp <= 0) continue;
    let pri = 0;
    if (c.type === "run") pri = 9; else if (c.type === "switch") pri = 8; else if (c.type === "item" || c.type === "ball") pri = 7;
    else {
      pri = MOVES[c.move].priority || 0;
      if (abilityOf(mon) === "Prankster" && MOVES[c.move].category === "Status") pri += 1;
      if (abilityOf(mon) === "Gale Wings" && moveType(B, mon, c.move) === "Flying" && mon.hp === maxHp(mon)) pri += 1;
    }
    mon.b.plannedPriority = c.type === "move" ? pri : 0;   // Upper Hand checks this
    actions.push({ s, k, mon, c, pri });
  }
  // Mega Evolution happens before anyone moves.
  for (const a of actions) {
    if (a.c.type === "move" && a.c.mega && !B.sides[a.s].megaUsed && MEGA[itemOf(a.mon)] && MEGA[itemOf(a.mon)].base === a.mon.slug) {
      B.sides[a.s].megaUsed = true;
      a.mon.b.mega = itemOf(a.mon);
      blog(B, `${displayName(B, a.mon)}'s ${itemOf(a.mon)} is reacting! It Mega Evolved into ${MEGA[itemOf(a.mon)].name}!`);
      onEntry(B, a.s, a.k);
    }
  }
  const order = () => actions.sort((x, y) => (y.pri - x.pri) || ((B.field.trickRoom && x.pri < 7 ? -1 : 1) * (stat(B, y.mon, "spe") - stat(B, x.mon, "spe"))) || (Math.random() - 0.5));
  order();

  for (const a of actions) {
    if (B.over) break;
    if (a.mon.hp <= 0 || whereIs(B, a.mon) === null) continue;
    const pos = whereIs(B, a.mon);
    if (a.c.type === "run") {
      if (B.kind === "wild") { blog(B, "Got away safely!"); B.ran = true; B.over = true; B.winner = 0; }
      continue;
    }
    if (a.c.type === "switch") { switchIn(B, pos.side, pos.slot, a.c.to); continue; }
    if (a.c.type === "item") { useBattleItem(B, a); continue; }
    if (a.c.type === "ball") { throwBall(B, a.c.name); continue; }
    doMove(B, a.mon, pos, a.c);
    a.mon.b.movedThisTurn = true;
    checkFaints(B);
  }
  if (!B.over) endOfTurn(B);
  checkFaints(B);
  return B;
}

function useBattleItem(B, a) {
  const it = BAG_ITEMS[a.c.name];
  const target = B.sides[0].party[a.c.on];
  blog(B, `You used a ${a.c.name}.`);
  if (it.kind === "heal") heal(B, target, it.hp, `${monName(target)} recovered HP.`);
  else if (it.kind === "cure") { if (it.cures.includes(target.status)) { target.status = ""; blog(B, `${monName(target)} was cured.`); } else blog(B, "It had no effect."); }
  else if (it.kind === "revive") { if (target.hp <= 0) { target.hp = Math.floor(maxHp(target) / 2); target.status = ""; blog(B, `${monName(target)} was revived!`); } else blog(B, "It had no effect."); }
}

function throwBall(B, ballName) {
  const target = slotMon(B, 1, 0);
  blog(B, `You threw a ${ballName}!`);
  if (B.kind !== "wild") { blog(B, "The trainer blocked the ball! Don't be a thief!"); return; }
  const M = maxHp(target), H = target.hp;
  const rate = SPECIES[target.slug].meta.captureRate || 45;
  const ball = (BAG_ITEMS[ballName] || {}).rate || 1;
  const st = target.status === "slp" || target.status === "frz" ? 2.5 : target.status ? 1.5 : 1;
  const a = ((3 * M - 2 * H) * rate * ball * st) / (3 * M);
  const shakeOdds = a >= 255 ? 1 : 65536 / Math.pow(255 / a, 3 / 16) / 65536;
  let shakes = 0;
  while (shakes < 4 && Math.random() < shakeOdds) shakes++;
  if (shakes >= 4) { blog(B, `Gotcha! ${monName(target)} was caught!`); giveExp(B, target); B.caught = target; B.over = true; B.winner = 0; return; }
  blog(B, ["Oh no! It broke free!", "Aww! It appeared to be caught!", "Aargh! Almost had it!", "Gah! It was so close, too!"][shakes]);
}

// ---------- using a move ----------
function doMove(B, user, pos, c) {
  const b = user.b;
  let name = c.move;
  if (b.recharge) { b.recharge = false; blog(B, `${displayName(B, user)} must recharge!`); return; }
  if (b.lock) name = b.lock;
  if (b.charging) name = b.charging;
  if (b.encore > 0 && b.encoreMove) name = b.encoreMove;
  if (b.flinch) { b.flinch = false; blog(B, `${displayName(B, user)} flinched and couldn't move!`); return; }
  if (user.status === "slp") {
    if (user.sleep > 0) { user.sleep--; blog(B, `${displayName(B, user)} is fast asleep.`); if (!["Sleep Talk", "Snore"].includes(name)) return; }
    else { user.status = ""; blog(B, `${displayName(B, user)} woke up!`); }
  }
  if (user.status === "frz") {
    if (chance(20) || ["Flare Blitz", "Fire Wheel", "Scald", "Flame Wheel"].includes(name)) { user.status = ""; blog(B, `${displayName(B, user)} thawed out!`); }
    else { blog(B, `${displayName(B, user)} is frozen solid!`); return; }
  }
  if (b.confused > 0) {
    b.confused--;
    if (b.confused === 0) blog(B, `${displayName(B, user)} snapped out of its confusion!`);
    else {
      blog(B, `${displayName(B, user)} is confused!`);
      if (chance(33)) {
        const atk = stat(B, user, "atk"), def = stat(B, user, "def");
        const d = Math.floor(Math.floor(Math.floor(2 * user.level / 5 + 2) * 40 * atk / def) / 50) + 2;
        damage(B, user, d, "It hurt itself in its confusion!");
        return;
      }
    }
  }
  if (user.status === "par" && chance(25)) { blog(B, `${displayName(B, user)} is paralyzed! It can't move!`); return; }
  const mv = MOVES[name];
  if (!mv) return;
  if (b.taunt > 0 && mv.category === "Status") { blog(B, `${displayName(B, user)} can't use ${name} after the taunt!`); return; }
  const slot = user.moves.find(m => m.name === name);
  if (slot && !b.charging && !b.lock) { if (slot.pp <= 0) { blog(B, "There's no PP left for this move!"); return; } slot.pp--; }
  // Choice items lock you into the first move
  if (["Choice Band", "Choice Specs", "Choice Scarf"].includes(itemOf(user)) && !b.choice) b.choice = name;
  // Protean (Gen 7 rules, see DEX.md): becomes the move's type before every move.
  const mtype = moveType(B, user, name);
  if (abilityOf(user) === "Protean" || abilityOf(user) === "Libero") {
    const t = typesOf(user);
    if (!(t.length === 1 && t[0] === mtype)) { b.typeOverride = [mtype]; blog(B, `${displayName(B, user)}'s Protean: it became the ${mtype} type!`); }
  }
  blog(B, `${displayName(B, user)} used ${name}!`);
  b.lastMove = name;
  const m = meta(name);

  // Two-turn moves
  if (CHARGE.hasOwnProperty(name) && !b.charging) {
    if (m.chargeBoost) changeStat(B, user, STAGE_NAME[m.chargeBoost[0]], m.chargeBoost[1], null);
    const skip = CHARGE[name] && B.field.weather === CHARGE[name];
    if (!skip) {
      if (itemOf(user) === "Power Herb") { user.item = ""; blog(B, `${displayName(B, user)} became fully charged due to its Power Herb!`); }
      else { b.charging = name; blog(B, `${displayName(B, user)} is charging up!`); return; }
    }
  } else if (b.charging) b.charging = "";

  // Moves with their own rules
  if (specialMove(B, user, pos, name, c)) return;

  const targets = targetsFor(B, pos, name, c.target);
  if (mv.category !== "Status" && !targets.length) { blog(B, "But there was no target..."); return; }
  if (mv.category === "Status") { statusMove(B, user, pos, name, targets, m); finishMove(B, user, name); return; }

  // Fake Out and First Impression only work on the first turn out
  if ((name === "Fake Out" || name === "First Impression") && b.turns > 0) { blog(B, "But it failed!"); return; }
  if (name === "Sucker Punch") {
    const t = targets[0];
    const tc = t && t.mon.b.plannedCategory;
    if (!t || t.mon.b.movedThisTurn || tc === "Status" || !tc) { blog(B, "But it failed!"); return; }
  }
  // Upper Hand only works against a foe that's about to use a priority attack (like Fake Out).
  if (name === "Upper Hand") {
    const t = targets[0];
    const tb = t && t.mon.b;
    if (!t || tb.movedThisTurn || !tb.plannedCategory || tb.plannedCategory === "Status" || !(tb.plannedPriority > 0)) { blog(B, "But it failed!"); return; }
  }
  const spread = targets.length > 1;
  let anyHit = false, totalDealt = 0;
  for (const t of targets) {
    const tgt = t.mon;
    if (tgt.hp <= 0) continue;
    if (protectedFrom(B, user, t, name, spread)) continue;
    if (!hits(B, user, tgt, name)) { blog(B, `${displayName(B, tgt)} avoided the attack!`); continue; }
    if (absorbs(B, user, tgt, name, mtype)) continue;
    // Prankster status moves and priority into Psychic Terrain are handled in statusMove/protectedFrom.
    const hitsN = hitCount(user, name, m);
    let dealtThis = 0, lastEff = 1, crits = 0;
    for (let h = 0; h < hitsN && tgt.hp > 0 && user.hp > 0; h++) {
      const critStage = (m.crit || 0) + (["Scope Lens", "Razor Claw"].includes(itemOf(user)) ? 1 : 0) + (b.focus ? 2 : 0);
      const crit = !hasAbility(tgt, "Shell Armor", user) && !hasAbility(tgt, "Battle Armor", user) && (m.alwaysCrit || chance([100 / 24, 12.5, 50, 100][Math.min(3, critStage)]));
      let { dmg, eff } = calcDamage(B, user, tgt, name, { crit, spread });
      if (eff === 0) { blog(B, `It doesn't affect ${displayName(B, tgt)}...`); break; }
      if (abilityOf(user) === "Parental Bond" && hitsN === 1) { /* handled below */ }
      if (eff > 1 && RESIST_BERRY[itemOf(tgt)] === mtype) { blog(B, `${displayName(B, tgt)}'s ${itemOf(tgt)} weakened the attack!`); tgt.item = ""; }
      // Focus Sash
      if (dmg >= tgt.hp && tgt.hp === maxHp(tgt) && itemOf(tgt) === "Focus Sash") { dmg = tgt.hp - 1; tgt.item = ""; tgt.b.sashed = true; }
      if (dmg >= tgt.hp && tgt.hp === maxHp(tgt) && hasAbility(tgt, "Sturdy", user)) { dmg = tgt.hp - 1; tgt.b.sturdied = true; }
      if (tgt.b.sub > 0 && !SOUND.has(name)) {
        tgt.b.sub -= dmg; blog(B, "The substitute took damage for it!");
        if (tgt.b.sub <= 0) { tgt.b.sub = 0; blog(B, `${displayName(B, tgt)}'s substitute faded!`); }
        continue;
      }
      const dealt = damage(B, tgt, dmg, null);
      dealtThis += dealt; lastEff = eff; if (crit) crits++;
      tgt.b.hitThisTurn = true; tgt.b.lastDamageTaken = dealt;
      if (crit) blog(B, "A critical hit!");
      blog(B, `${displayName(B, tgt)} took ${dealt} damage.`);
      if (tgt.b.sashed) { blog(B, `${displayName(B, tgt)} hung on using its Focus Sash!`); tgt.b.sashed = false; }
      if (tgt.b.sturdied) { blog(B, `${displayName(B, tgt)} endured the hit!`); tgt.b.sturdied = false; }
      afterHit(B, user, tgt, name, mtype, dealt);
      if (abilityOf(user) === "Parental Bond" && h === 0 && hitsN === 1 && tgt.hp > 0 && !spread) {
        const second = Math.max(1, Math.floor(calcDamage(B, user, tgt, name, { spread }).dmg / 4));
        const d2 = damage(B, tgt, second, `The parent and child attacked together! ${displayName(B, tgt)} took ${Math.min(second, tgt.hp + second)} more.`);
        dealtThis += d2;
      }
    }
    if (dealtThis > 0) {
      anyHit = true; totalDealt += dealtThis;
      if (hitsN > 1) blog(B, `It hit ${hitsN} times!`);
      if (lastEff > 1) blog(B, "It's super effective!");
      else if (lastEff < 1) blog(B, "It's not very effective...");
      secondaryEffects(B, user, t, name, m);
      if (tgt.hp <= 0) onKO(B, user, tgt);
      if (itemOf(tgt) === "Eject Button" && tgt.hp > 0 && sideOf(B, tgt) !== sideOf(B, user)) tgt.b.ejectButton = true;
      if (itemOf(tgt) === "Red Card" && tgt.hp > 0 && user.hp > 0 && sideOf(B, tgt) !== sideOf(B, user)) {
        tgt.item = ""; blog(B, `${displayName(B, tgt)} held up its Red Card!`); forceSwitch(B, user);
      }
    }
  }
  if (anyHit) {
    if (name === "Rage Fist") user.rageUses = (user.rageUses || 0) + 1; // Primeape evolves after 20 of these
    // Self effects after a hit
    if (m.cat === "damage-raise" && m.stats.length && chance(m.statCh || 100)) m.stats.forEach(([s, v]) => changeStat(B, user, STAGE_NAME[s], v, null));
    if (m.drain > 0) heal(B, user, totalDealt * m.drain / 100, `${displayName(B, user)} drained energy!`);
    if (m.drain < 0 || RECOIL[name]) {
      const frac = RECOIL[name] || -m.drain / 100;
      if (!["Rock Head", "Magic Guard"].includes(abilityOf(user))) {
        const r = damage(B, user, totalDealt * frac, `${displayName(B, user)} was hurt by recoil!`);
        user.recoil = (user.recoil || 0) + r;
      }
    }
    if (itemOf(user) === "Life Orb" && abilityOf(user) !== "Sheer Force" && user.hp > 0) damage(B, user, maxHp(user) / 10, `${displayName(B, user)} lost some HP from its Life Orb.`);
    if (itemOf(user) === "Shell Bell") heal(B, user, totalDealt / 8, `${displayName(B, user)} restored HP with its Shell Bell.`);
    if (RECHARGE.has(name)) b.recharge = true;
    if (["Outrage", "Thrash", "Petal Dance"].includes(name)) {
      if (!b.lock) { b.lock = name; b.lockTurns = 1 + rnd(2); }
      else if (--b.lockTurns <= 0) { b.lock = ""; b.confused = 2 + rnd(4); blog(B, `${displayName(B, user)} became confused due to fatigue!`); }
    }
    // Pivot moves switch the user out after hitting
    if (["U-turn", "Volt Switch", "Flip Turn"].includes(name) && user.hp > 0) pivot(B, user, pos, c);
    if (name === "Dragon Tail" || name === "Circle Throw") targets.forEach(t => { if (t.mon.hp > 0) forceSwitch(B, t.mon); });
  }
  if (user.b.charged && mtype === "Electric") user.b.charged = false;
  finishMove(B, user, name);
}
function finishMove(B, user, name) { user.b.turnsUsed = (user.b.turnsUsed || 0) + 1; }
function hitCount(user, name, m) {
  if (name === "Triple Kick" || name === "Triple Axel") return 3;
  if (!m.maxH) return 1;
  if (m.minH === m.maxH) return m.maxH;
  if (abilityOf(user) === "Skill Link") return m.maxH;
  if (itemOf(user) === "Loaded Dice") return 4 + rnd(2);
  const r = rnd(100);
  return r < 35 ? 2 : r < 70 ? 3 : r < 85 ? 4 : 5;
}
function hits(B, user, tgt, name) {
  const acc = MOVES[name].accuracy;
  if (acc == null) return true;
  if (abilityOf(user) === "No Guard" || abilityOf(tgt) === "No Guard") return true;
  if (name === "Hurricane" || name === "Thunder") { if (B.field.weather === "rain") return true; if (B.field.weather === "sun") return chance(50); }
  if (name === "Blizzard" && B.field.weather === "snow") return true;
  const stage = Math.max(-6, Math.min(6, user.b.st.acc - (hasAbility(user, "Unaware") ? 0 : tgt.b.st.eva)));
  let a = acc * (stage >= 0 ? (3 + stage) / 3 : 3 / (3 - stage));
  if (itemOf(user) === "Wide Lens") a *= 1.1;
  if (abilityOf(user) === "Compound Eyes") a *= 1.3;
  if (hasAbility(tgt, "Sand Veil", user) && B.field.weather === "sand") a *= 0.8;
  if (hasAbility(tgt, "Snow Cloak", user) && B.field.weather === "snow") a *= 0.8;
  return chance(a);
}
function protectedFrom(B, user, t, name, spread) {
  const tgt = t.mon, tSide = B.sides[t.side];
  const mv = MOVES[name];
  const fromFoe = sideOf(B, user) !== t.side;
  if (tgt.b.protected && fromFoe && !["Feint"].includes(name)) {
    blog(B, `${displayName(B, tgt)} protected itself!`);
    if (tgt.b.spiky && isContact(name)) damage(B, user, maxHp(user) / 8, `${displayName(B, user)} was hurt by the spiky shield!`);
    return true;
  }
  if (fromFoe && spread && tSide.wideGuard && mv.category !== "Status") { blog(B, `Wide Guard protected ${displayName(B, tgt)}!`); return true; }
  const pri = (mv.priority || 0) + (abilityOf(user) === "Prankster" && mv.category === "Status" ? 1 : 0);
  if (fromFoe && pri > 0) {
    if (tSide.quickGuard) { blog(B, `Quick Guard protected ${displayName(B, tgt)}!`); return true; }
    if (B.field.terrain === "psychic" && isGrounded(tgt)) { blog(B, `${displayName(B, tgt)} is protected by the Psychic Terrain!`); return true; }
    const shield = allActive(B).find(a => a.side === t.side && ["Armor Tail", "Queenly Majesty", "Dazzling"].includes(abilityOf(a.mon)));
    if (shield && !["Mold Breaker"].includes(abilityOf(user))) { blog(B, `${displayName(B, shield.mon)}'s ${abilityOf(shield.mon)} blocked the move!`); return true; }
  }
  return false;
}
// Abilities that soak up a move's type.
function absorbs(B, user, tgt, name, type) {
  if (sideOf(B, user) === sideOf(B, tgt) && MOVES[name].category === "Status") return false;
  const n = displayName(B, tgt);
  if (type === "Water" && hasAbility(tgt, "Water Absorb", user)) { heal(B, tgt, maxHp(tgt) / 4, `${n}'s Water Absorb restored its HP!`); return true; }
  if (type === "Electric" && hasAbility(tgt, "Volt Absorb", user)) { heal(B, tgt, maxHp(tgt) / 4, `${n}'s Volt Absorb restored its HP!`); return true; }
  if (type === "Electric" && hasAbility(tgt, "Lightning Rod", user)) { blog(B, `${n}'s Lightning Rod took the attack!`); changeStat(B, tgt, "spa", 1, null); return true; }
  if (type === "Fire" && hasAbility(tgt, "Flash Fire", user)) { tgt.b.flashFire = true; blog(B, `${n}'s Flash Fire powered up its Fire moves!`); return true; }
  if (type === "Grass" && hasAbility(tgt, "Sap Sipper", user)) { changeStat(B, tgt, "atk", 1, null); return true; }
  if (POWDER.has(name) && (typesOf(tgt).includes("Grass") || itemOf(tgt) === "Safety Goggles" || hasAbility(tgt, "Overcoat", user))) { blog(B, `It doesn't affect ${n}...`); return true; }
  if (SOUND.has(name) && hasAbility(tgt, "Soundproof", user)) { blog(B, `It doesn't affect ${n}...`); return true; }
  return false;
}
function afterHit(B, user, tgt, name, type, dealt) {
  const contact = isContact(name) && itemOf(user) !== "Punching Glove";
  const tab = abilityOf(tgt);
  if (name !== "Rage Fist" && tgt.hp > 0) { /* nothing */ }
  tgt.rageFists = (tgt.rageFists || 0) + 1; // every hit taken powers up that Pokemon's Rage Fist
  if (tab === "Stamina" && tgt.hp > 0) changeStat(B, tgt, "def", 1, null);
  if (tab === "Weak Armor" && tgt.hp > 0 && MOVES[name].category === "Physical") { changeStat(B, tgt, "def", -1, null); changeStat(B, tgt, "spe", 2, null); }
  if (tab === "Justified" && type === "Dark" && tgt.hp > 0) changeStat(B, tgt, "atk", 1, null);
  if (itemOf(tgt) === "Weakness Policy" && tgt.hp > 0 && effectiveness(B, user, tgt, name, type) > 1) {
    tgt.item = ""; blog(B, `${displayName(B, tgt)}'s Weakness Policy activated!`);
    changeStat(B, tgt, "atk", 2, null); changeStat(B, tgt, "spa", 2, null);
  }
  if (contact && user.hp > 0) {
    if (["Rough Skin", "Iron Barbs"].includes(tab)) damage(B, user, maxHp(user) / 8, `${displayName(B, user)} was hurt by ${displayName(B, tgt)}'s ${tab}!`);
    if (itemOf(tgt) === "Rocky Helmet") damage(B, user, maxHp(user) / 6, `${displayName(B, user)} was hurt by the Rocky Helmet!`);
    if (tab === "Static" && chance(30)) setStatus(B, user, "par", tgt);
    if (tab === "Flame Body" && chance(30)) setStatus(B, user, "brn", tgt);
    if (tab === "Poison Point" && chance(30)) setStatus(B, user, "psn", tgt);
    if ((tab === "Gooey" || tab === "Tangling Hair")) changeStat(B, user, "spe", -1, { mon: tgt });
  }
  // Berries that trigger on low HP
  if (tgt.hp > 0 && tgt.hp * 2 <= maxHp(tgt) && itemOf(tgt) === "Sitrus Berry") { tgt.item = ""; heal(B, tgt, maxHp(tgt) / 4, `${displayName(B, tgt)} ate its Sitrus Berry and restored HP!`); }
  if (tgt.hp > 0 && tgt.hp * 4 <= maxHp(tgt) && itemOf(tgt) === "Figy Berry") { tgt.item = ""; heal(B, tgt, maxHp(tgt) / 3, `${displayName(B, tgt)} ate its Figy Berry and restored HP!`); }
}
function secondaryEffects(B, user, t, name, m) {
  const tgt = t.mon;
  if (tgt.hp <= 0 || abilityOf(user) === "Sheer Force") return;
  const shield = itemOf(tgt) === "Covert Cloak" || abilityOf(tgt) === "Shield Dust";
  if (m.ail && m.ail !== "none" && m.ailCh > 0 && !shield && chance(m.ailCh)) applyAilment(B, user, tgt, m.ail);
  if (m.flinch > 0 && !shield && !tgt.b.movedThisTurn && abilityOf(tgt) !== "Inner Focus" && chance(m.flinch)) tgt.b.flinch = true;
  if (itemOf(user) === "King's Rock" && !shield && !tgt.b.movedThisTurn && chance(10)) tgt.b.flinch = true;
  if (m.cat === "damage-lower" && m.stats.length && !shield && chance(m.statCh || 100)) m.stats.forEach(([s, v]) => changeStat(B, tgt, STAGE_NAME[s], v, { mon: user }));
  if (m.saltCure && !tgt.b.saltCure) { tgt.b.saltCure = true; blog(B, `${displayName(B, tgt)} is being salt cured!`); }
  if (name === "Knock Off" && itemOf(tgt) && !MEGA[itemOf(tgt)]) { blog(B, `${displayName(B, user)} knocked off ${displayName(B, tgt)}'s ${itemOf(tgt)}!`); tgt.item = ""; }
  if (name === "Fire Fang" || name === "Ice Fang" || name === "Thunder Fang") { /* PokeAPI covers the burn/freeze/paralysis; flinch also 10% */ if (!shield && chance(10) && !tgt.b.movedThisTurn) tgt.b.flinch = true; }
}
function applyAilment(B, user, tgt, ail) {
  const code = AILMENT_CODE[ail];
  if (code) { if (ail === "poison" && false) return; setStatus(B, tgt, code, user); return; }
  if (ail === "confusion" && !tgt.b.confused && !hasAbility(tgt, "Own Tempo", user)) { tgt.b.confused = 2 + rnd(4); blog(B, `${displayName(B, tgt)} became confused!`); }
  if (ail === "leech-seed" && !typesOf(tgt).includes("Grass") && !tgt.b.seeded) { tgt.b.seeded = true; blog(B, `${displayName(B, tgt)} was seeded!`); }
  if (ail === "yawn" && !tgt.status && !tgt.b.yawn) { tgt.b.yawn = 2; blog(B, `${displayName(B, tgt)} grew drowsy!`); }
}
function onKO(B, user, tgt) {
  const ab = abilityOf(user);
  if (user.hp <= 0) return;
  if (ab === "Moxie") changeStat(B, user, "atk", 1, null);
  if (ab === "Beast Boost") {
    const s = rawStats(user); let best = 1; for (let i = 2; i < 6; i++) if (s[i] > s[best]) best = i;
    changeStat(B, user, STAT_KEYS[best], 1, null);
  }
}

// Status moves: stat changes, ailments, healing, field effects.
function statusMove(B, user, pos, name, targets, m) {
  const t = MOVES[name].target;
  const self = ["user", "users-field", "user-and-allies", "user-or-ally", "all-allies"].includes(t);
  // Prankster status moves fail on Dark types
  const pranked = abilityOf(user) === "Prankster";
  if (m.cat === "net-good-stats" || (m.cat === "unique" && m.stats.length)) {
    if (self || !targets.length) {
      const who = t === "user-and-allies" || t === "all-allies" ? allActive(B).filter(a => a.side === pos.side).map(a => a.mon) : [user];
      who.forEach(w => m.stats.forEach(([s, v]) => changeStat(B, w, STAGE_NAME[s], v, null)));
    } else {
      for (const tg of targets) {
        if (protectedFrom(B, user, tg, name, targets.length > 1)) continue;
        if (pranked && typesOf(tg.mon).includes("Dark") && tg.side !== pos.side) { blog(B, `It doesn't affect ${displayName(B, tg.mon)}...`); continue; }
        if (!hits(B, user, tg.mon, name)) { blog(B, `${displayName(B, tg.mon)} avoided it!`); continue; }
        if (absorbs(B, user, tg.mon, name, moveType(B, user, name))) continue;
        m.stats.forEach(([s, v]) => changeStat(B, tg.mon, STAGE_NAME[s], v, tg.side !== pos.side ? { mon: user } : null));
      }
    }
    return;
  }
  if (m.cat === "ailment" || m.cat === "swagger") {
    for (const tg of targets) {
      if (protectedFrom(B, user, tg, name, targets.length > 1)) continue;
      if (pranked && typesOf(tg.mon).includes("Dark") && tg.side !== pos.side) { blog(B, `It doesn't affect ${displayName(B, tg.mon)}...`); continue; }
      if (hasAbility(tg.mon, "Good as Gold", user) && tg.side !== pos.side) { blog(B, `${displayName(B, tg.mon)}'s Good as Gold blocked it!`); continue; }
      if (!hits(B, user, tg.mon, name)) { blog(B, `${displayName(B, tg.mon)} avoided it!`); continue; }
      if (absorbs(B, user, tg.mon, name, moveType(B, user, name))) continue;
      if (name === "Thunder Wave" && effectiveness(B, user, tg.mon, name, "Electric") === 0) { blog(B, `It doesn't affect ${displayName(B, tg.mon)}...`); continue; }
      if (m.cat === "swagger") { m.stats.forEach(([s, v]) => changeStat(B, tg.mon, STAGE_NAME[s], v, null)); }
      const before = tg.mon.status;
      if (name === "Toxic") { if (!setStatus(B, tg.mon, "tox", user)) blog(B, "But it failed!"); continue; }
      applyAilment(B, user, tg.mon, m.ail);
      if (AILMENT_CODE[m.ail] && tg.mon.status === before && !(tg.mon.b.confused)) blog(B, "But it failed!");
    }
    return;
  }
  if (m.cat === "heal") {
    let amt = (m.heal || 50) / 100;
    if (["Morning Sun", "Synthesis", "Moonlight"].includes(name)) amt = B.field.weather === "sun" ? 2 / 3 : B.field.weather ? 0.25 : 0.5;
    const who = targets.length && !self ? targets.map(x => x.mon) : [user];
    who.forEach(w => { if (w.hp >= maxHp(w)) blog(B, `${displayName(B, w)}'s HP is full!`); else heal(B, w, maxHp(w) * amt, `${displayName(B, w)} restored HP!`); });
    if (name === "Life Dew") allActive(B).filter(a => a.side === pos.side && a.mon !== user).forEach(a => heal(B, a.mon, maxHp(a.mon) / 4, `${displayName(B, a.mon)} restored HP!`));
    return;
  }
  if (m.cat === "force-switch") { targets.forEach(tg => { if (!protectedFrom(B, user, tg, name, false)) forceSwitch(B, tg.mon); }); return; }
  blog(B, "But nothing happened.");
}

// Moves with their own rules. Returns true when it handled the move.
function specialMove(B, user, pos, name, c) {
  const b = user.b, side = B.sides[pos.side], foeSide = B.sides[1 - pos.side];
  const ally = allActive(B).find(a => a.side === pos.side && a.slot !== pos.slot);
  const fail = () => { blog(B, "But it failed!"); return true; };
  const setWeather = (w, label) => { if (B.field.weather === w) return fail(); B.field.weather = w; B.field.wTurns = itemOf(user) === WEATHER_ROCK[w] ? 8 : 5; blog(B, label); return true; };
  const setTerrain = (t, label) => { if (B.field.terrain === t) return fail(); B.field.terrain = t; B.field.tTurns = itemOf(user) === "Terrain Extender" ? 8 : 5; blog(B, label); return true; };
  if (PROTECT_MOVES.has(name)) {
    const ok = b.protect === 0 || chance(100 / Math.pow(3, b.protect));
    if (!ok) { b.protect = 0; return fail(); }
    b.protect++; b.protected = true; b.spiky = name === "Spiky Shield"; b.keepProtect = true;
    blog(B, `${displayName(B, user)} protected itself!`); return true;
  }
  switch (name) {
    case "Follow Me": case "Rage Powder": if (B.kind === "wild") return fail(); b.followMe = true; blog(B, `${displayName(B, user)} became the center of attention!`); return true;
    case "Helping Hand": if (!ally) return fail(); ally.mon.b.helped = true; blog(B, `${displayName(B, user)} is ready to help ${displayName(B, ally.mon)}!`); return true;
    case "Tailwind": if (side.tailwind) return fail(); side.tailwind = 4; blog(B, `The tailwind blew from behind ${pos.side === 0 ? "your" : "the foe's"} team!`);
      allActive(B).filter(a => a.side === pos.side && abilityOf(a.mon) === "Wind Power").forEach(a => { a.mon.b.charged = true; blog(B, `${displayName(B, a.mon)} is being charged by the wind!`); });
      return true;
    case "Trick Room": if (B.field.trickRoom) { B.field.trickRoom = 0; blog(B, "The twisted dimensions returned to normal!"); return true; }
      B.field.trickRoom = 5; blog(B, `${displayName(B, user)} twisted the dimensions!`);
      allActive(B).filter(a => itemOf(a.mon) === "Room Service").forEach(a => { a.mon.item = ""; changeStat(B, a.mon, "spe", -1, null); });
      return true;
    case "Wide Guard": side.wideGuard = true; blog(B, `Wide Guard protected ${pos.side === 0 ? "your" : "the foe's"} team!`); return true;
    case "Quick Guard": side.quickGuard = true; blog(B, `Quick Guard protected ${pos.side === 0 ? "your" : "the foe's"} team!`); return true;
    case "Reflect": if (side.reflect) return fail(); side.reflect = itemOf(user) === "Light Clay" ? 8 : 5; blog(B, "Reflect made the team stronger against physical moves!"); return true;
    case "Light Screen": if (side.screen) return fail(); side.screen = itemOf(user) === "Light Clay" ? 8 : 5; blog(B, "Light Screen made the team stronger against special moves!"); return true;
    case "Aurora Veil": if (side.veil || B.field.weather !== "snow") return fail(); side.veil = itemOf(user) === "Light Clay" ? 8 : 5; blog(B, "Aurora Veil made the team stronger against physical and special moves!"); return true;
    case "Rain Dance": return setWeather("rain", "It started to rain!");
    case "Sunny Day": return setWeather("sun", "The sunlight turned harsh!");
    case "Sandstorm": return setWeather("sand", "A sandstorm kicked up!");
    case "Snowscape": return setWeather("snow", "It started to snow!");
    case "Electric Terrain": return setTerrain("electric", "An electric current ran across the battlefield!");
    case "Grassy Terrain": return setTerrain("grassy", "Grass grew to cover the battlefield!");
    case "Misty Terrain": return setTerrain("misty", "Mist swirled around the battlefield!");
    case "Psychic Terrain": return setTerrain("psychic", "The battlefield got weird!");
    case "Substitute": {
      if (b.sub || user.hp <= maxHp(user) / 4) return fail();
      const cost = Math.floor(maxHp(user) / 4); user.hp -= cost; b.sub = cost; blog(B, `${displayName(B, user)} put in a substitute!`); return true;
    }
    case "Belly Drum": if (user.hp <= maxHp(user) / 2) return fail(); user.hp -= Math.floor(maxHp(user) / 2); b.st.atk = 6; blog(B, `${displayName(B, user)} cut its own HP and maximized its Attack!`); return true;
    case "Haze": allActive(B).forEach(a => { for (const k in a.mon.b.st) a.mon.b.st[k] = 0; }); blog(B, "All stat changes were eliminated!"); return true;
    case "Taunt": case "Encore": case "Disable": {
      const t = targetsFor(B, pos, name, c.target)[0]; if (!t) return fail();
      if (protectedFrom(B, user, t, name, false)) return true;
      if (abilityOf(user) === "Prankster" && typesOf(t.mon).includes("Dark")) { blog(B, `It doesn't affect ${displayName(B, t.mon)}...`); return true; }
      if (name === "Taunt") { if (t.mon.b.taunt) return fail(); t.mon.b.taunt = 3; blog(B, `${displayName(B, t.mon)} fell for the taunt!`); }
      else { if (!t.mon.b.lastMove || t.mon.b.encore) return fail(); t.mon.b.encore = 3; t.mon.b.encoreMove = t.mon.b.lastMove; blog(B, `${displayName(B, t.mon)} must do an encore!`); }
      return true;
    }
    case "Parting Shot": {
      const t = targetsFor(B, pos, name, c.target)[0];
      if (t && !protectedFrom(B, user, t, name, false)) { changeStat(B, t.mon, "atk", -1, { mon: user }); changeStat(B, t.mon, "spa", -1, { mon: user }); }
      pivot(B, user, pos, c); return true;
    }
    case "Baton Pass": pivot(B, user, pos, c, true); return true;
    case "Healing Wish": { user.hp = 0; blog(B, `${displayName(B, user)} fainted to heal the next Pokemon!`); side.healingWish = true; return true; }
    case "Memento": { const t = targetsFor(B, pos, name, c.target)[0]; user.hp = 0; blog(B, `${displayName(B, user)} fainted!`); if (t) { changeStat(B, t.mon, "atk", -2, { mon: user }); changeStat(B, t.mon, "spa", -2, { mon: user }); } return true; }
    case "Revival Blessing": {
      const party = side.party; const idx = c.reviveIdx ?? party.findIndex(m => m.hp <= 0);
      if (idx < 0 || !party[idx] || party[idx].hp > 0) return fail();
      party[idx].hp = Math.floor(maxHp(party[idx]) / 2); party[idx].status = ""; blog(B, `${monName(party[idx])} was revived!`); return true;
    }
    case "Coaching": if (!ally) return fail(); changeStat(B, ally.mon, "atk", 1, null); changeStat(B, ally.mon, "def", 1, null); return true;
    case "Ally Switch": {
      if (!ally) return fail(); const tmp = side.active[pos.slot]; side.active[pos.slot] = side.active[ally.slot]; side.active[ally.slot] = tmp;
      blog(B, `${displayName(B, user)} and ${displayName(B, ally.mon)} switched places!`); return true;
    }
    case "Stockpile": b.stock = Math.min(3, (b.stock || 0) + 1); changeStat(B, user, "def", 1, null); changeStat(B, user, "spd", 1, null); return true;
    case "Swallow": if (!b.stock) return fail(); heal(B, user, maxHp(user) * [0, .25, .5, 1][b.stock], `${displayName(B, user)} restored HP!`); b.stock = 0; return true;
    case "Shell Smash": changeStat(B, user, "def", -1, null); changeStat(B, user, "spd", -1, null); changeStat(B, user, "atk", 2, null); changeStat(B, user, "spa", 2, null); changeStat(B, user, "spe", 2, null); return true;
    case "Strength Sap": {
      const t = targetsFor(B, pos, name, c.target)[0]; if (!t) return fail();
      const amt = stat(B, t.mon, "atk"); changeStat(B, t.mon, "atk", -1, { mon: user }); heal(B, user, amt, `${displayName(B, user)} restored HP!`); return true;
    }
    case "Power Split": case "Guard Split": case "Pain Split": case "Conversion": case "Conversion 2": case "Copycat": case "Reflect Type":
    case "Trick": case "Switcheroo": case "Entrainment": case "Quash": case "After You": case "Imprison": case "Perish Song": case "Destiny Bond":
    case "Mean Look": case "Block": case "Spite": case "Endure": case "Ingrain": case "Aqua Ring": case "Magic Powder": case "Soak":
    case "Play Nice": case "Lock-On": case "Teleport": case "Splash": case "Wish": case "Safeguard": case "Mist": case "Rest": case "Sleep Talk":
    case "Focus Energy": case "Double Team": case "Minimize": case "Harden": case "Curse": case "Metal Burst": case "Counter": case "Magnet Rise":
    case "Recycle": case "Defense Curl": case "Acid Armor": case "Iron Defense": case "Cotton Guard": case "Withdraw": case "Amnesia": case "Charge":
    case "Work Up": case "Growth": case "Tickle": case "Hone Claws": case "Howl": case "Aromatic Mist": case "Psych Up": case "Power Swap": case "Guard Swap":
    case "Heal Pulse": case "Toxic Spikes": case "Stealth Rock":
      return extraStatus(B, user, pos, name, c);
  }
  return false;
}
// Status moves that need a little extra code but are rare in battle.
function extraStatus(B, user, pos, name, c) {
  const b = user.b;
  const fail = () => { blog(B, "But it failed!"); return true; };
  switch (name) {
    case "Focus Energy": if (b.focus) return fail(); b.focus = true; blog(B, `${displayName(B, user)} is getting pumped!`); return true;
    case "Rest": if (user.hp >= maxHp(user)) return fail(); user.hp = maxHp(user); user.status = "slp"; user.sleep = 2; blog(B, `${displayName(B, user)} slept and became healthy!`); return true;
    case "Endure": blog(B, `${displayName(B, user)} braced itself!`); return true;
    case "Heal Pulse": { const t = targetsFor(B, pos, name, c.target)[0]; if (!t) return fail(); heal(B, t.mon, maxHp(t.mon) * (abilityOf(user) === "Mega Launcher" ? 0.75 : 0.5), `${displayName(B, t.mon)} restored HP!`); return true; }
    case "Curse": changeStat(B, user, "spe", -1, null); changeStat(B, user, "atk", 1, null); changeStat(B, user, "def", 1, null); return true;
    case "Charge": b.charged = true; changeStat(B, user, "spd", 1, null); return true;
    case "Splash": blog(B, "But nothing happened!"); return true;
    case "Copycat": case "Teleport": case "Lock-On": case "Play Nice": return fail();
    case "Magnet Rise": b.typeOverride = b.typeOverride; blog(B, `${displayName(B, user)} levitated with electromagnetism!`); return true;
  }
  // Fall back to the downloaded stat changes, if any.
  const m = meta(name);
  if (m.stats && m.stats.length) {
    const self = ["user", "users-field", "user-and-allies", "user-or-ally", "all-allies"].includes(MOVES[name].target);
    if (self) m.stats.forEach(([s, v]) => changeStat(B, user, STAGE_NAME[s], v, null));
    else { const t = targetsFor(B, pos, name, c.target)[0]; if (t && !protectedFrom(B, user, t, name, false)) m.stats.forEach(([s, v]) => changeStat(B, t.mon, STAGE_NAME[s], v, { mon: user })); }
    return true;
  }
  return fail();
}

// Switching out mid-turn: U-turn and friends. The player picks who comes in when choosing the move.
function pivot(B, user, pos, c, pass) {
  const side = B.sides[pos.side];
  const bench = side.party.map((m, i) => i).filter(i => side.party[i].hp > 0 && !side.active.includes(i));
  if (!bench.length) return;
  const to = pos.side === 0 ? (bench.includes(c.pivotTo) ? c.pivotTo : bench[0]) : aiPickReplacement(B, 1, bench);
  switchIn(B, pos.side, pos.slot, to, pass);
}
function forceSwitch(B, mon) {
  const pos = whereIs(B, mon); if (!pos) return;
  if (B.kind === "wild") {
    if (pos.side === 1) { blog(B, `${displayName(B, mon)} fled!`); B.over = true; B.winner = 0; B.ran = true; }
    return;
  }
  const side = B.sides[pos.side];
  const bench = side.party.map((m, i) => i).filter(i => side.party[i].hp > 0 && !side.active.includes(i));
  if (!bench.length) return;
  blog(B, `${displayName(B, mon)} was dragged out!`);
  switchIn(B, pos.side, pos.slot, bench[rnd(bench.length)]);
}

// ---------- end of the turn ----------
function endOfTurn(B) {
  const f = B.field;
  if (f.weather) {
    const msg = { rain: "Rain continues to fall.", sun: "The sunlight is strong.", sand: "The sandstorm rages.", snow: "Snow continues to fall." }[f.weather];
    if (--f.wTurns <= 0) { blog(B, { rain: "The rain stopped.", sun: "The harsh sunlight faded.", sand: "The sandstorm subsided.", snow: "The snow stopped." }[f.weather]); f.weather = ""; }
    else {
      blog(B, msg);
      if (f.weather === "sand") speedSorted(B).forEach(a => {
        const t = typesOf(a.mon);
        if (!t.some(x => ["Rock", "Ground", "Steel"].includes(x)) && !["Sand Veil", "Sand Rush", "Sand Force", "Overcoat"].includes(abilityOf(a.mon)) && itemOf(a.mon) !== "Safety Goggles")
          damage(B, a.mon, maxHp(a.mon) / 16, `${displayName(B, a.mon)} is buffeted by the sandstorm!`);
      });
    }
  }
  for (const a of speedSorted(B)) {
    const m = a.mon, n = displayName(B, m), item = itemOf(m);
    if (m.hp <= 0) continue;
    if (f.terrain === "grassy" && isGrounded(m)) heal(B, m, maxHp(m) / 16, `${n} was healed by the grassy terrain.`);
    if (item === "Leftovers") heal(B, m, maxHp(m) / 16, `${n} restored a little HP using its Leftovers.`);
    if (item === "Black Sludge") { if (typesOf(m).includes("Poison")) heal(B, m, maxHp(m) / 16, `${n} restored a little HP using its Black Sludge.`); else damage(B, m, maxHp(m) / 8, `${n} was hurt by its Black Sludge!`); }
    if (m.b.seeded) {
      const d = damage(B, m, maxHp(m) / 8, `${n}'s health is sapped by Leech Seed!`);
      const foe = allActive(B).find(x => x.side !== a.side); if (foe) heal(B, foe.mon, d, null);
    }
    if (m.b.saltCure) damage(B, m, maxHp(m) / (typesOf(m).some(t => t === "Water" || t === "Steel") ? 4 : 8), `${n} is hurt by Salt Cure!`);
    if (m.status === "brn") damage(B, m, maxHp(m) / 16, `${n} is hurt by its burn!`);
    if (m.status === "psn") damage(B, m, maxHp(m) / 8, `${n} is hurt by poison!`);
    if (m.status === "tox") { m.b.toxic++; damage(B, m, maxHp(m) * m.b.toxic / 16, `${n} is hurt by poison!`); }
    if (m.b.yawn > 0 && --m.b.yawn === 0) setStatus(B, m, "slp", null);
    if (m.hp > 0 && abilityOf(m) === "Speed Boost" && m.b.turns > 0) changeStat(B, m, "spe", 1, null);
    if (m.hp > 0 && abilityOf(m) === "Moody") {
      const ks = ["atk", "def", "spa", "spd", "spe"]; const up = ks[rnd(5)]; const down = ks.filter(k => k !== up)[rnd(4)];
      changeStat(B, m, up, 2, null); changeStat(B, m, down, -1, null);
    }
    if (m.hp > 0 && !m.status) {
      if (item === "Flame Orb") setStatus(B, m, "brn", null);
      if (item === "Toxic Orb") setStatus(B, m, "tox", null);
    }
    if (m.b.taunt > 0) m.b.taunt--;
    if (m.b.encore > 0 && --m.b.encore === 0) m.b.encoreMove = "";
    if (!m.b.keepProtect) m.b.protect = 0;
    m.b.keepProtect = false;
    m.b.turns++;
  }
  for (const [i, sd] of B.sides.entries()) {
    const who = i === 0 ? "Your" : "The foe's";
    if (sd.tailwind && --sd.tailwind === 0) blog(B, `${who} tailwind petered out!`);
    if (sd.reflect && --sd.reflect === 0) blog(B, `${who} Reflect wore off!`);
    if (sd.screen && --sd.screen === 0) blog(B, `${who} Light Screen wore off!`);
    if (sd.veil && --sd.veil === 0) blog(B, `${who} Aurora Veil wore off!`);
  }
  if (f.terrain && --f.tTurns <= 0) { blog(B, "The terrain returned to normal."); f.terrain = ""; }
  if (f.trickRoom && --f.trickRoom === 0) blog(B, "The twisted dimensions returned to normal!");
  // Items that switch their holder out
  for (const a of allActive(B)) {
    if (a.mon.b.ejectButton || a.mon.b.ejectPack) {
      const side = B.sides[a.side];
      const bench = side.party.map((m, i) => i).filter(i => side.party[i].hp > 0 && !side.active.includes(i));
      const used = a.mon.b.ejectButton ? "Eject Button" : "Eject Pack";
      a.mon.b.ejectButton = a.mon.b.ejectPack = false;
      if (!bench.length) continue;
      a.mon.item = "";
      blog(B, `${displayName(B, a.mon)} is switched out with the ${used}!`);
      switchIn(B, a.side, a.slot, a.side === 0 ? bench[0] : aiPickReplacement(B, 1, bench));
    }
  }
}

// ---------- fainting and the end ----------
function checkFaints(B) {
  for (let s = 0; s < 2; s++) for (let k = 0; k < B.sides[s].slots; k++) {
    const m = slotMon(B, s, k);
    if (m && m.hp <= 0 && !m.b.faintSaid) {
      m.b.faintSaid = true; m.status = "";
      blog(B, `${displayName(B, m)} fainted!`);
      B.fainted[s]++;
      if (s === 1) giveExp(B, m);
    }
  }
  for (let s = 0; s < 2; s++) {
    if (B.sides[s].party.every(m => m.hp <= 0)) {
      B.over = true; B.winner = 1 - s;
    }
  }
}
// EXP: Pokemon that fought get it all. With the Exp. Share on (it starts on; switch it in the
// menu), the rest of your team gets half.
function giveExp(B, foeMon) {
  const base = expYield(foeMon, B.kind !== "wild");
  for (const m of B.sides[0].party) {
    if (m.hp <= 0) continue;
    const amt = B.participants.has(m.id) ? base : B.expShare ? Math.floor(base / 2) : 0;
    if (!amt) continue;
    B.expQueue.push({ mon: m, amount: amt });
  }
}
// Empty slots that need a new Pokemon after faints. Returns {player:[slots], foe handled here}.
function refillSlots(B) {
  const need = [];
  for (let s = 0; s < 2; s++) {
    const side = B.sides[s];
    for (let k = 0; k < side.slots; k++) {
      const m = slotMon(B, s, k);
      if (m && m.hp > 0) continue;
      const bench = side.party.map((x, i) => i).filter(i => side.party[i].hp > 0 && !side.active.includes(i));
      if (!bench.length) continue;
      if (s === 1) switchIn(B, 1, k, aiPickReplacement(B, 1, bench));
      else need.push(k);
    }
  }
  return need;
}
