// rules.js: the fixed rules of Pokemon battles that don't come from the downloaded data.
// The type chart, which moves count as contact/punch/slicing/sound/pulse, how each
// Pokemon evolves, the items that do something in battle, and the level caps.

// Type chart: TYPE_CHART[attacking][defending] = damage multiplier (missing = 1).
const TYPE_CHART = {
  Normal: { Rock: .5, Ghost: 0, Steel: .5 },
  Fire: { Fire: .5, Water: .5, Grass: 2, Ice: 2, Bug: 2, Rock: .5, Dragon: .5, Steel: 2 },
  Water: { Fire: 2, Water: .5, Grass: .5, Ground: 2, Rock: 2, Dragon: .5 },
  Electric: { Water: 2, Electric: .5, Grass: .5, Ground: 0, Flying: 2, Dragon: .5 },
  Grass: { Fire: .5, Water: 2, Grass: .5, Poison: .5, Ground: 2, Flying: .5, Bug: .5, Rock: 2, Dragon: .5, Steel: .5 },
  Ice: { Fire: .5, Water: .5, Grass: 2, Ice: .5, Ground: 2, Flying: 2, Dragon: 2, Steel: .5 },
  Fighting: { Normal: 2, Ice: 2, Poison: .5, Flying: .5, Psychic: .5, Bug: .5, Rock: 2, Ghost: 0, Dark: 2, Steel: 2, Fairy: .5 },
  Poison: { Grass: 2, Poison: .5, Ground: .5, Rock: .5, Ghost: .5, Steel: 0, Fairy: 2 },
  Ground: { Fire: 2, Electric: 2, Grass: .5, Poison: 2, Flying: 0, Bug: .5, Rock: 2, Steel: 2 },
  Flying: { Electric: .5, Grass: 2, Fighting: 2, Bug: 2, Rock: .5, Steel: .5 },
  Psychic: { Fighting: 2, Poison: 2, Psychic: .5, Dark: 0, Steel: .5 },
  Bug: { Fire: .5, Grass: 2, Fighting: .5, Poison: .5, Flying: .5, Psychic: 2, Ghost: .5, Dark: 2, Steel: .5, Fairy: .5 },
  Rock: { Fire: 2, Ice: 2, Fighting: .5, Ground: .5, Flying: 2, Bug: 2, Steel: .5 },
  Ghost: { Normal: 0, Psychic: 2, Ghost: 2, Dark: .5 },
  Dragon: { Dragon: 2, Steel: .5, Fairy: 0 },
  Dark: { Fighting: .5, Psychic: 2, Ghost: 2, Dark: .5, Fairy: .5 },
  Steel: { Fire: .5, Water: .5, Electric: .5, Ice: 2, Rock: 2, Steel: .5, Fairy: 2 },
  Fairy: { Fire: .5, Fighting: 2, Poison: .5, Dragon: 2, Dark: 2, Steel: .5 },
};
function typeMult(atkType, defTypes) {
  let m = 1;
  for (const t of defTypes) { const row = TYPE_CHART[atkType] || {}; if (t in row) m *= row[t]; }
  return m;
}

// Physical moves that DON'T touch the target (everything else physical is "contact").
const NON_CONTACT = new Set(["Earthquake", "Bulldoze", "Rock Slide", "Rock Throw", "Rock Tomb", "Stone Edge", "Rock Blast",
  "Icicle Crash", "Icicle Spear", "Ice Shard", "Bullet Seed", "Pin Missile", "Seed Bomb", "Smack Down", "Poison Sting",
  "Fling", "Explosion", "Self-Destruct", "Bone Club", "Magnitude", "Sand Tomb", "Mud Shot", "Avalanche", "Salt Cure",
  "Gigaton Hammer", "Glaive Rush", "Fell Stinger", "Twister", "Freeze-Dry", "Make It Rain", "Electro Shot", "Spit Up",
  "Ancient Power", "Present"]);
// Contact moves that are special (rare); kept for completeness.
const SPECIAL_CONTACT = new Set(["Grass Knot", "Petal Dance", "Draining Kiss", "Wring Out", "Electro Drift"]);
const PUNCH = new Set(["Fire Punch", "Ice Punch", "Thunder Punch", "Mach Punch", "Bullet Punch", "Drain Punch", "Mega Punch",
  "Dynamic Punch", "Focus Punch", "Shadow Punch", "Power-Up Punch", "Hammer Arm", "Double Iron Bash", "Rage Fist", "Sky Uppercut"]);
const SLICING = new Set(["Slash", "Leaf Blade", "Night Slash", "Psycho Cut", "Sacred Sword", "Aqua Cutter", "Air Cutter",
  "Air Slash", "X-Scissor", "Fury Cutter", "Cross Poison", "Solar Blade", "Bitter Blade", "Kowtow Cleave", "Razor Leaf",
  "Cut", "Aerial Ace"]);
const SOUND = new Set(["Hyper Voice", "Growl", "Roar", "Snarl", "Bug Buzz", "Uproar", "Perish Song", "Screech", "Supersonic",
  "Sing", "Disarming Voice", "Metal Sound", "Confide", "Boomburst", "Overdrive", "Torch Song"]);
const PULSE = new Set(["Water Pulse", "Dark Pulse", "Dragon Pulse", "Aura Sphere", "Heal Pulse", "Terrain Pulse", "Origin Pulse"]);
const POWDER = new Set(["Spore", "Sleep Powder", "Stun Spore", "Poison Powder", "Rage Powder", "Cotton Spore", "Magic Powder"]);
// Moves that hit twice or more with a fixed count (PokeAPI gives min/max hits too).
const PROTECT_MOVES = new Set(["Protect", "Detect", "Spiky Shield"]);
const RECOIL = { "Flare Blitz": 1 / 3, "Brave Bird": 1 / 3, "Double-Edge": 1 / 3, "Head Smash": 1 / 2, "Wave Crash": 1 / 3,
  "Take Down": 1 / 4, "Wild Charge": 1 / 4, "Submission": 1 / 4, "Wood Hammer": 1 / 3, "Volt Tackle": 1 / 3 };
// Moves whose user must recharge or charge.
const RECHARGE = new Set(["Hyper Beam", "Giga Impact"]);
const CHARGE = { "Solar Beam": "sun", "Solar Blade": "sun", "Electro Shot": "rain", "Sky Attack": null, "Dig": null,
  "Phantom Force": null, "Bounce": null };

// How each Pokemon evolves. level: at that level. item: use the item on it.
// hold: level up while holding it. knows: level up knowing that move. Special cases noted.
const EVOLUTIONS = {
  charmander: [{ to: "charmeleon", level: 16 }], charmeleon: [{ to: "charizard", level: 36 }],
  totodile: [{ to: "croconaw", level: 18 }], croconaw: [{ to: "feraligatr", level: 30 }],
  treecko: [{ to: "grovyle", level: 16 }], grovyle: [{ to: "sceptile", level: 36 }],
  foongus: [{ to: "amoonguss", level: 39 }],
  dratini: [{ to: "dragonair", level: 30 }], dragonair: [{ to: "dragonite", level: 55 }],
  gible: [{ to: "gabite", level: 24 }], gabite: [{ to: "garchomp", level: 48 }],
  bidoof: [{ to: "bibarel", level: 15 }],
  rookidee: [{ to: "corvisquire", level: 18 }], corvisquire: [{ to: "corviknight", level: 38 }],
  wattrel: [{ to: "kilowattrel", level: 25 }],
  tinkatink: [{ to: "tinkatuff", level: 24 }], tinkatuff: [{ to: "tinkaton", level: 38 }],
  aipom: [{ to: "ambipom", knows: "Double Hit" }],
  sneasel: [{ to: "weavile", hold: "Razor Claw" }],
  meltan: [{ to: "melmetal", item: "Metal Coat" }],
  litten: [{ to: "torracat", level: 17 }], torracat: [{ to: "incineroar", level: 34 }],
  gastly: [{ to: "haunter", level: 25 }], haunter: [{ to: "gengar", level: 40 }],
  flittle: [{ to: "espathra", level: 35 }],
  duraludon: [{ to: "archaludon", item: "Metal Alloy" }],
  wingull: [{ to: "pelipper", level: 25 }],
  larvesta: [{ to: "volcarona", level: 59 }],
  impidimp: [{ to: "morgrem", level: 32 }], morgrem: [{ to: "grimmsnarl", level: 42 }],
  mankey: [{ to: "primeape", level: 28 }], primeape: [{ to: "annihilape", rageFist: 20 }],
  gimmighoul: [{ to: "gholdengo", item: "Gimmighoul Coins" }],
  "nidoran-f": [{ to: "nidorina", level: 16 }], nidorina: [{ to: "nidoqueen", item: "Moon Stone" }],
  "nidoran-m": [{ to: "nidorino", level: 16 }], nidorino: [{ to: "nidoking", item: "Moon Stone" }],
  poltchageist: [{ to: "sinistcha", item: "Unremarkable Teacup" }],
  poipole: [{ to: "naganadel", knows: "Dragon Pulse" }],
  "darumaka-galar": [{ to: "darmanitan-galar", item: "Ice Stone" }],
  tyrogue: [{ to: "hitmonlee", level: 20, stat: "atk" }, { to: "hitmonchan", level: 20, stat: "def" }, { to: "hitmontop", level: 20, stat: "even" }],
  pawmi: [{ to: "pawmo", level: 18 }], pawmo: [{ to: "pawmot", steps: 1000 }],
  nacli: [{ to: "naclstack", level: 24 }], naclstack: [{ to: "garganacl", level: 38 }],
  larvitar: [{ to: "pupitar", level: 30 }], pupitar: [{ to: "tyranitar", level: 55 }],
  ralts: [{ to: "kirlia", level: 20 }], kirlia: [{ to: "gardevoir", level: 30 }, { to: "gallade", item: "Dawn Stone", gender: "M" }],
  porygon: [{ to: "porygon2", hold: "Up-Grade" }], porygon2: [{ to: "porygon-z", hold: "Dubious Disc" }],
  caterpie: [{ to: "metapod", level: 10 }], metapod: [{ to: "butterfree", level: 23 }],
  venipede: [{ to: "whirlipede", level: 22 }], whirlipede: [{ to: "scolipede", level: 30 }],
  swinub: [{ to: "piloswine", level: 33 }], piloswine: [{ to: "mamoswine", knows: "Ancient Power" }],
  clauncher: [{ to: "clawitzer", level: 37 }],
  poliwag: [{ to: "poliwhirl", level: 25 }], poliwhirl: [{ to: "politoed", hold: "King's Rock" }, { to: "poliwrath", item: "Water Stone" }],
  "basculin-white-striped": [{ to: "basculegion-male", recoil: 294, gender: "M" }, { to: "basculegion-female", recoil: 294, gender: "F" }],
  drilbur: [{ to: "excadrill", level: 31 }],
  greavard: [{ to: "houndstone", level: 30 }],
  "geodude-alola": [{ to: "graveler-alola", level: 25 }], "graveler-alola": [{ to: "golem-alola", item: "Thunder Stone" }],
  magikarp: [{ to: "gyarados", level: 20 }],
  pichu: [{ to: "pikachu", friendship: 160 }], pikachu: [{ to: "raichu", item: "Thunder Stone" }],
  sprigatito: [{ to: "floragato", level: 16 }], floragato: [{ to: "meowscarada", level: 36 }],
  cottonee: [{ to: "whimsicott", item: "Sun Stone" }],
  zorua: [{ to: "zoroark", level: 30 }],
  hatenna: [{ to: "hattrem", level: 26 }], hattrem: [{ to: "hatterene", level: 36 }],
  girafarig: [{ to: "farigiraf", knows: "Twin Beam" }],
  snorunt: [{ to: "glalie", level: 42 }, { to: "froslass", item: "Dawn Stone", gender: "F" }],
  charcadet: [{ to: "armarouge", item: "Auspicious Armor" }, { to: "ceruledge", item: "Malicious Armor" }],
  rockruff: [{ to: "lycanroc-midday", level: 25, time: "day" }, { to: "lycanroc-midnight", level: 25, time: "night" }],
  frigibax: [{ to: "arctibax", level: 35 }], arctibax: [{ to: "baxcalibur", level: 54 }],
};

// Level caps: your Pokemon stop gaining EXP at the cap for the next major battle.
// Index = badges won (8 = after Gym 8, before Avery's final battle and Victory Road).
const LEVEL_CAPS = [20, 26, 30, 38, 40, 53, 58, 65, 65, 73];
function levelCap(badges, league) { return league ? 73 : LEVEL_CAPS[Math.min(badges, LEVEL_CAPS.length - 1)]; }

// How smart trainers are, by how many badges you have (index = badges). Trainers get smarter
// slowly, and the full Run & Bun-style AI ("smart") only starts around the halfway point:
// from 4 badges on (Gym 5, the rest of the game and the League). A trainer's own `ai` in
// maps.js wins over this (Route 1 and Route 2 trainers are set to "random").
const AI_BY_BADGES = ["sloppy", "sloppy", "average", "average"];
const aiForBadges = badges => AI_BY_BADGES[badges] || "smart";

// Things you can buy or find, and what they do outside battle.
const BAG_ITEMS = {
  "Poke Ball": { kind: "ball", rate: 1, price: 200, desc: "A ball for catching wild Pokemon." },
  "Great Ball": { kind: "ball", rate: 1.5, price: 600, desc: "A better ball: catches more easily than a Poke Ball." },
  "Ultra Ball": { kind: "ball", rate: 2, price: 800, desc: "A very good ball for catching wild Pokemon." },
  "Potion": { kind: "heal", hp: 20, price: 200, desc: "Restores 20 HP." },
  "Super Potion": { kind: "heal", hp: 60, price: 700, desc: "Restores 60 HP." },
  "Hyper Potion": { kind: "heal", hp: 120, price: 1500, desc: "Restores 120 HP." },
  "Antidote": { kind: "cure", cures: ["psn", "tox"], price: 200, desc: "Cures poison." },
  "Paralyze Heal": { kind: "cure", cures: ["par"], price: 300, desc: "Cures paralysis." },
  "Burn Heal": { kind: "cure", cures: ["brn"], price: 300, desc: "Cures a burn." },
  "Awakening": { kind: "cure", cures: ["slp"], price: 250, desc: "Wakes a sleeping Pokemon." },
  "Ice Heal": { kind: "cure", cures: ["frz"], price: 250, desc: "Thaws a frozen Pokemon." },
  "Full Heal": { kind: "cure", cures: ["psn", "tox", "par", "brn", "slp", "frz"], price: 400, desc: "Cures any status condition." },
  "Revive": { kind: "revive", price: 2000, desc: "Revives a fainted Pokemon with half its HP." },
};

// Newer moves PokeAPI has no effect data for, filled in by hand from their official effects.
const MOVE_FIX = {
  "Aqua Cutter": { crit: 1 }, "Armor Cannon": { cat: "damage-raise", stats: [["defense", -1], ["special-defense", -1]], statCh: 100 },
  "Axe Kick": { ail: "confusion", ailCh: 30 }, "Bitter Blade": { drain: 50 }, "Flower Trick": { alwaysCrit: true },
  "Lumina Crash": { cat: "damage-lower", stats: [["special-defense", -2]], statCh: 100 },
  "Make It Rain": { cat: "damage-raise", stats: [["special-attack", -1]], statCh: 100 },
  "Matcha Gotcha": { drain: 50, ail: "burn", ailCh: 20 }, "Twin Beam": { minH: 2, maxH: 2 },
  "Electro Shot": { chargeBoost: ["special-attack", 1] }, "Salt Cure": { saltCure: true },
};

// Moves this game adds for move tutors (see TUTORS in maps.js and ../TUTORS.md). They aren't in
// the downloaded move list, so each one gets its numbers here: `move` is what MOVES holds
// (type, power, and so on) and `meta` is its side effects, in the same shape as MOVE_META.
const NEW_MOVES = {
  "Upper Hand": {
    move: { type: "Fighting", category: "Physical", power: 65, accuracy: 100, pp: 15, priority: 3, target: "selected-pokemon",
      effect: "Only works if the target is about to use a priority attack. Makes it flinch." },
    meta: { cat: "damage", flinch: 100 } },
  "Chilling Water": {
    move: { type: "Water", category: "Special", power: 50, accuracy: 100, pp: 20, priority: 0, target: "selected-pokemon",
      effect: "Lowers the target's Attack by one stage." },
    meta: { cat: "damage-lower", stats: [["attack", -1]], statCh: 100 } },
  "Trailblaze": {
    move: { type: "Grass", category: "Physical", power: 50, accuracy: 100, pp: 20, priority: 0, target: "selected-pokemon",
      effect: "Raises the user's Speed by one stage." },
    meta: { cat: "damage-raise", stats: [["speed", 1]], statCh: 100 } },
};
const BLANK_META = { cat: "damage", ail: "none", ailCh: 0, crit: 0, drain: 0, flinch: 0, heal: 0, minH: null, maxH: null,
  minT: null, maxT: null, statCh: 0, stats: [], target: "selected-pokemon" };
for (const [name, { move, meta }] of Object.entries(NEW_MOVES)) {
  MOVES[name] = move;
  MOVE_META[name] = { ...BLANK_META, ...meta, target: move.target };
}

// Natures are all neutral in this game, IVs are 31 and EVs are 0, so stats match the teambuilder.
const IV = 31;
