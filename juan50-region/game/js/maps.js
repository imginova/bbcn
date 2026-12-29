// maps.js: every place you can walk, as ASCII grids, plus who stands where.
// Tiles:  # tree   . ground   ; tall grass (wild Pokemon)   , flowers   ~ water   = fence
//         ^ roof   X wall   D door   S sign   | indoor wall   _ floor   % table/counter
//         B bookshelf   E exit mat (indoors)   R rock wall (caves)   : cave floor (wild Pokemon)
// People: each NPC has a position, a letter to draw, the way they face, and what they say.
// Trainers see 4 tiles in the way they face and walk up to battle you.
// NPC switches: `hideFlag`/`showFlag` hide or show them by story flag, `hideBadges: 1` hides
// them once you have that many badges, and `hideBeaten` makes a trainer leave after you win.
// Items on the ground are either bag items (`item`) or TMs (`tm`, the move's name).

const TOWN_NAMES = {
  dawnvale: "Dawnvale Town", pebblebrook: "Pebblebrook", breezeport: "Breezeport City",
  mossfield: "Mossfield Town", cragspire: "Cragspire City",
};

// Every Pokemon Center and Poke Mart looks the same inside, so these make one for a town.
// `town` is the map you walk back out to, at (tx, ty), just under its door.
function pokeCenter(town, tx, ty) {
  return {
    name: "Pokemon Center", indoor: true,
    grid: [
      "||||||||||||",
      "|__________|",
      "|__%%%%%%__|",
      "|__________|",
      "|__________|",
      "|__________|",
      "|____EE____|",
      "||||||||||||",
    ],
    warps: [{ x: 5, y: 6, to: town, tx, ty }, { x: 6, y: 6, to: town, tx, ty }],
    npcs: [
      { id: "nurse", x: 5, y: 1, ch: "N", name: "Nurse", dir: "down", script: "heal" },
      { id: "pc", x: 10, y: 1, ch: "=", name: "PC", dir: "down", script: "pc" },
    ],
  };
}
function pokeMart(town, tx, ty, shop) {
  return {
    name: "Poke Mart", indoor: true,
    grid: [
      "||||||||||",
      "|________|",
      "|%%%%____|",
      "|________|",
      "|________|",
      "||||EE||||",
    ],
    warps: [{ x: 4, y: 5, to: town, tx, ty }, { x: 5, y: 5, to: town, tx, ty }],
    npcs: [{ id: "clerk", x: 2, y: 1, ch: "$", name: "Clerk", dir: "down", script: "shop", arg: shop }],
  };
}
// A small house with one person inside.
function house(name, town, tx, ty, npc) {
  return {
    name, indoor: true,
    grid: [
      "||||||||||",
      "|B__%%__B|",
      "|________|",
      "|________|",
      "|________|",
      "||||EE||||",
    ],
    warps: [{ x: 4, y: 5, to: town, tx, ty }, { x: 5, y: 5, to: town, tx, ty }],
    npcs: [npc],
  };
}

const MAPS = {
  home: {
    name: "Your house", indoor: true,
    grid: [
      "||||||||||",
      "|BB_%%__B|",
      "|________|",
      "|________|",
      "|________|",
      "||||EE||||",
    ],
    warps: [{ x: 4, y: 5, to: "dawnvale", tx: 4, ty: 5 }, { x: 5, y: 5, to: "dawnvale", tx: 4, ty: 5 }],
    npcs: [{ id: "mom", x: 2, y: 3, ch: "M", name: "Mom", dir: "down", script: "mom" }],
  },

  dawnvale: {
    name: "Dawnvale Town",
    grid: [
      "########..##########",
      "#,,..............,,#",
      "#.^^^^^......^^^^^.#",
      "#.XXXXX......XXXXX.#",
      "#.XXDXX..S...XXDXX.#",
      "#..................#",
      "#..,,,........,,,..#",
      "#.......^^^^^^.....#",
      "#.......XXXXXX.....#",
      "#.......XXXDXX.....#",
      "#...S..........~~~.#",
      "#,,............~~~.#",
      "#,,,..........,~~~.#",
      "####################",
    ],
    warps: [
      { x: 4, y: 4, to: "home", tx: 4, ty: 4 },
      { x: 15, y: 4, to: "averyhouse", tx: 4, ty: 4 },
      { x: 11, y: 9, to: "lab", tx: 5, ty: 6 },
      { x: 8, y: 0, to: "route1", tx: 9, ty: 16, gate: "needStarter" },
      { x: 9, y: 0, to: "route1", tx: 10, ty: 16, gate: "needStarter" },
    ],
    signs: { "9,4": "DAWNVALE TOWN\nWhere every breeze begins.", "4,10": "PROFESSOR CEDAR'S POKEMON LAB" },
    npcs: [{ id: "townkid", x: 6, y: 6, ch: "k", name: "Kid", dir: "left", say: ["Professor Cedar studies how Pokemon fight in pairs!", "Everyone here battles two-on-two."] }],
  },

  averyhouse: {
    name: "Avery's house", indoor: true,
    grid: [
      "||||||||||",
      "|B__%%__B|",
      "|________|",
      "|________|",
      "|________|",
      "||||EE||||",
    ],
    warps: [{ x: 4, y: 5, to: "dawnvale", tx: 15, ty: 5 }, { x: 5, y: 5, to: "dawnvale", tx: 15, ty: 5 }],
    npcs: [{ id: "averymom", x: 6, y: 2, ch: "W", name: "Avery's mom", dir: "down", say: ["Avery ran off to the lab hours ago.", "That kid has wanted a Pokemon since forever!"] }],
  },

  lab: {
    name: "Professor Cedar's Lab", indoor: true,
    grid: [
      "||||||||||||",
      "|BBBB__BBBB|",
      "|__________|",
      "|____%%%___|",
      "|__________|",
      "|__________|",
      "|__________|",
      "|____EE____|",
      "||||||||||||",
    ],
    warps: [{ x: 5, y: 7, to: "dawnvale", tx: 11, ty: 10 }, { x: 6, y: 7, to: "dawnvale", tx: 11, ty: 10 }],
    npcs: [
      { id: "cedar", x: 6, y: 2, ch: "P", name: "Prof. Cedar", dir: "down", script: "cedar" },
      { id: "avery", x: 9, y: 4, ch: "A", name: "Avery", dir: "left", script: "averyLab", hideFlag: "rival1" },
      { id: "ball1", x: 5, y: 3, ch: "o", name: "Poke Ball", dir: "down", script: "starterBall", arg: "charmander", hideFlag: "starter" },
      { id: "ball2", x: 6, y: 3, ch: "o", name: "Poke Ball", dir: "down", script: "starterBall", arg: "totodile", hideFlag: "starter" },
      { id: "ball3", x: 7, y: 3, ch: "o", name: "Poke Ball", dir: "down", script: "starterBall", arg: "treecko", hideFlag: "starter" },
    ],
  },

  route1: {
    name: "Route 1",
    grid: [
      "########..##########",
      "#;;;;;;....;;;;;;;;#",
      "#;;;;;;....;;;;;;;;#",
      "#......####........#",
      "#.....######..;;;;.#",
      "#.;;;........;;;;;.#",
      "#.;;;...S....;;;;;.#",
      "#.;;;..............#",
      "####.......#########",
      "#;;;.......;;;;;;;;#",
      "#;;;..===..;;;;;;;;#",
      "#.........,,,......#",
      "#..;;;;;...,,......#",
      "#..;;;;;...........#",
      "#........###....;;;#",
      "#.,,.....###....;;;#",
      "#.,,.............;;#",
      "#########..#########",
    ],
    warps: [
      { x: 9, y: 17, to: "dawnvale", tx: 8, ty: 1 }, { x: 10, y: 17, to: "dawnvale", tx: 9, ty: 1 },
      { x: 8, y: 0, to: "pebblebrook", tx: 8, ty: 12 }, { x: 9, y: 0, to: "pebblebrook", tx: 9, ty: 12 },
    ],
    signs: { "8,6": "ROUTE 1\nDawnvale Town - Pebblebrook" },
    encounters: { levels: [2, 4], list: [["bidoof", 30], ["rookidee", 25], ["caterpie", 20], ["pawmi", 15], ["nidoran-f", 5], ["nidoran-m", 5]] },
    npcs: [
      { id: "r1tim", x: 6, y: 9, ch: "Y", name: "Youngster Tim", dir: "right", trainer: "r1tim" },
      { id: "r1mia", x: 15, y: 13, ch: "L", name: "Lass Mia", dir: "left", trainer: "r1mia" },
      { id: "r1rosa", x: 2, y: 3, ch: "P", name: "Picnicker Rosa", dir: "right", trainer: "r1rosa" },
      { id: "r1joey", x: 17, y: 7, ch: "Y", name: "Youngster Joey", dir: "left", trainer: "r1joey" },
    ],
    items: [{ id: "r1potion", x: 17, y: 5, item: "Potion" }, { id: "r1ball", x: 2, y: 15, item: "Poke Ball", count: 2 }],
  },

  pebblebrook: {
    name: "Pebblebrook",
    grid: [
      "##########..########",
      "#,,..............,,#",
      "#..^^^^^.....%%%...#",
      "#..XXXXX...........#",
      "#..XXDXX...S.......#",
      "#..................#",
      "#.,,,..........,,,.#",
      "#..................#",
      "#....~~~~..........#",
      "#....~~~~.....,,...#",
      "#..................#",
      "#,,..............,,#",
      "#,,,...........,,,,#",
      "########..##########",
    ],
    warps: [
      { x: 5, y: 4, to: "healerhouse", tx: 4, ty: 4 },
      { x: 10, y: 0, to: "route2", tx: 9, ty: 18 }, { x: 11, y: 0, to: "route2", tx: 10, ty: 18 },
      { x: 8, y: 13, to: "route1", tx: 8, ty: 1 }, { x: 9, y: 13, to: "route1", tx: 9, ty: 1 },
    ],
    signs: { "11,4": "PEBBLEBROOK\nA quiet stop on the way to the sea." },
    triggers: [{ x: 10, y: 1, script: "averyMid" }, { x: 11, y: 1, script: "averyMid" }],
    npcs: [
      { id: "stall", x: 14, y: 1, ch: "$", name: "Shopkeeper", dir: "down", script: "shop", arg: "pebble" },
      { id: "pebkid", x: 15, y: 10, ch: "k", name: "Kid", dir: "up", say: ["The lady in the house heals Pokemon for free!", "My Bidoof loves her."] },
      { id: "avery2", x: 10, y: 2, ch: "A", name: "Avery", dir: "down", script: "averyMid", hideFlag: "rival2", showFlag: "rival1" },
    ],
  },

  healerhouse: {
    name: "Healer's house", indoor: true,
    grid: [
      "||||||||||",
      "|B__%%__B|",
      "|________|",
      "|________|",
      "|________|",
      "||||EE||||",
    ],
    warps: [{ x: 4, y: 5, to: "pebblebrook", tx: 5, ty: 5 }, { x: 5, y: 5, to: "pebblebrook", tx: 5, ty: 5 }],
    npcs: [{ id: "healer", x: 4, y: 2, ch: "H", name: "Kind lady", dir: "down", script: "heal" }],
  },

  route2: {
    name: "Route 2",
    grid: [
      "#########..#########",
      "#;;;;;;;....;;;;;;;#",
      "#;;;;;;;....;;;;;;;#",
      "#....##......##....#",
      "#....##..;;;;##....#",
      "#.;;;....;;;;...;;;#",
      "#.;;;....;;;;...;;;#",
      "#.;;;..........S;;;#",
      "#.......===........#",
      "###....;;;;;....####",
      "#;;....;;;;;....;;;#",
      "#;;..............;;#",
      "#....~~~~~~~......;#",
      "#....~~~~~~~......;#",
      "#..............,,,;#",
      "#;;;;....##....;;;;#",
      "#;;;;....##....;;;;#",
      "#..................#",
      "#,,,............,,,#",
      "#########..#########",
    ],
    warps: [
      { x: 9, y: 19, to: "pebblebrook", tx: 10, ty: 1 }, { x: 10, y: 19, to: "pebblebrook", tx: 11, ty: 1 },
      { x: 9, y: 0, to: "breezeport", tx: 11, ty: 14 }, { x: 10, y: 0, to: "breezeport", tx: 12, ty: 14 },
    ],
    signs: { "15,7": "ROUTE 2\nPebblebrook - Breezeport City" },
    encounters: { levels: [5, 8], list: [["wattrel", 20], ["venipede", 18], ["foongus", 14], ["aipom", 14], ["nidoran-f", 7], ["nidoran-m", 7], ["greavard", 10], ["pichu", 10]] },
    npcs: [
      { id: "r2leo", x: 3, y: 11, ch: "b", name: "Bug Catcher Leo", dir: "right", trainer: "r2leo" },
      { id: "r2sky", x: 14, y: 5, ch: "K", name: "Bird Keeper Sky", dir: "left", trainer: "r2sky" },
      { id: "r2dan", x: 10, y: 14, ch: "h", name: "Hiker Dan", dir: "up", trainer: "r2dan" },
      { id: "r2twins", x: 1, y: 8, ch: "t", name: "Twins Amy & May", dir: "right", trainer: "r2twins" },
      { id: "r2ned", x: 12, y: 12, ch: "f", name: "Fisher Ned", dir: "right", trainer: "r2ned" },
      { id: "r2rex", x: 12, y: 3, ch: "c", name: "Camper Rex", dir: "left", trainer: "r2rex" },
    ],
    items: [{ id: "r2ball", x: 18, y: 13, item: "Poke Ball", count: 3 }, { id: "r2super", x: 2, y: 16, item: "Super Potion" }, { id: "r2para", x: 16, y: 1, item: "Paralyze Heal" }],
  },

  breezeport: {
    name: "Breezeport City",
    grid: [
      "##########..############",
      "#,,,,..............,,,,#",
      "#.^^^^^..........^^^^^.#",
      "#.XXXXX..........XXXXX.#",
      "#.XXDXX....S.....XXDXX.#",
      "#......................#",
      "#..,,,..^^^^^^^^....,,.#",
      "#.......XXXXXXXX.......#",
      "#.......XXXXDXXX.......#",
      "#..........S...........#",
      "#.^^^^^................#",
      "#.XXXXX......~~~~~.....#",
      "#.XXDXX......~~~~~.....#",
      "#,,..........~~~~~..,,.#",
      "#,,,...................#",
      "###########..###########",
    ],
    warps: [
      { x: 4, y: 4, to: "center", tx: 5, ty: 5 }, { x: 19, y: 4, to: "mart", tx: 4, ty: 4 },
      { x: 12, y: 8, to: "gym1", tx: 6, ty: 9 }, { x: 4, y: 12, to: "breezehouse", tx: 4, ty: 4 },
      { x: 11, y: 15, to: "route2", tx: 9, ty: 1 }, { x: 12, y: 15, to: "route2", tx: 10, ty: 1 },
      { x: 10, y: 0, to: "route3", tx: 9, ty: 18 }, { x: 11, y: 0, to: "route3", tx: 10, ty: 18 },
    ],
    signs: { "11,4": "BREEZEPORT CITY\nThe city of sea winds.", "11,9": "BREEZEPORT GYM\nLeader: Aron, the gust that never stops!" },
    npcs: [
      // The workers leave once you have Aron's badge, opening the road north to Route 3.
      { id: "worker", x: 10, y: 1, ch: "w", name: "Worker", dir: "down", hideBadges: 1, say: ["The road north is being rebuilt after a storm.", "Strange storms lately... We'll be done by the time you beat the gym!"] },
      { id: "worker2", x: 11, y: 1, ch: "w", name: "Worker", dir: "down", hideBadges: 1, say: ["Sorry, no one gets through until we're done."] },
      { id: "sailor", x: 18, y: 13, ch: "s", name: "Sailor", dir: "left", say: ["Folks say a gang in raincoats was asking about the weather.", "Weird, right?"] },
      { id: "bzbo", x: 21, y: 9, ch: "s", name: "Sailor Bo", dir: "left", trainer: "bzbo" },
      { id: "bzpip", x: 2, y: 8, ch: "k", name: "Schoolkid Pip", dir: "right", trainer: "bzpip" },
    ],
  },

  // (The map names "center" and "mart" stay as they are, because old saves remember them.)
  center: pokeCenter("breezeport", 4, 5),
  mart: pokeMart("breezeport", 19, 5, "breeze"),
  breezehouse: house("House", "breezeport", 4, 13,
    { id: "oldman", x: 6, y: 2, ch: "O", name: "Old man", dir: "down", script: "giftItem", arg: "oldmanGift" }),

  gym1: {
    name: "Breezeport Gym", indoor: true,
    grid: [
      "||||||||||||||",
      "|____________|",
      "|____________|",
      "|==________==|",
      "|____________|",
      "|__=______=__|",
      "|____________|",
      "|____________|",
      "|__=______=__|",
      "|____________|",
      "|_____EE_____|",
      "||||||||||||||",
    ],
    warps: [{ x: 6, y: 10, to: "breezeport", tx: 12, ty: 9 }, { x: 7, y: 10, to: "breezeport", tx: 12, ty: 9 }],
    npcs: [
      { id: "aron", x: 6, y: 1, ch: "G", name: "Aron", dir: "down", trainer: "aron", noSight: true },
      { id: "g1ria", x: 3, y: 6, ch: "K", name: "Bird Keeper Ria", dir: "right", trainer: "g1ria" },
      { id: "g1kai", x: 10, y: 4, ch: "K", name: "Bird Keeper Kai", dir: "left", trainer: "g1kai" },
      { id: "g1lin", x: 3, y: 2, ch: "K", name: "Bird Keeper Lin", dir: "right", trainer: "g1lin" },
      { id: "g1guide", x: 9, y: 9, ch: "g", name: "Gym guide", dir: "left", say: ["Aron's birds ride the wind with Tailwind.", "Electric and Rock moves will help!", "Level cap here is 20, so train up to it."] },
    ],
  },

  // ---------- split 2: Breezeport to Brandon's gym (cap 26) ----------
  route3: {
    name: "Route 3",
    grid: [
      "#########..#########",
      "#;;;;;;;....;;;;;;;#",
      "#;;;;;;;....;;;;;;;#",
      "#.......##.........#",
      "#..,,...##...;;;;..#",
      "#..,,........;;;;..#",
      "#####.....S..;;;;..#",
      "#;;;;;.........#####",
      "#;;;;;.............#",
      "#......====........#",
      "#..............;;;;#",
      "#.;;;;.........;;;;#",
      "#.;;;;...##....;;;;#",
      "#.;;;;...##........#",
      "#..........,,,.....#",
      "#;;;..........;;;;;#",
      "#;;;.....#....;;;;;#",
      "#........#.........#",
      "#,,..............,,#",
      "#########..#########",
    ],
    warps: [
      { x: 9, y: 19, to: "breezeport", tx: 10, ty: 1 }, { x: 10, y: 19, to: "breezeport", tx: 11, ty: 1 },
      { x: 9, y: 0, to: "mossfield", tx: 9, ty: 10 }, { x: 10, y: 0, to: "mossfield", tx: 10, ty: 10 },
    ],
    signs: { "10,6": "ROUTE 3\nBreezeport City - Mossfield Town" },
    encounters: { levels: [12, 16], list: [["rockruff", 18], ["mankey", 16], ["drilbur", 14], ["cottonee", 12], ["hatenna", 10], ["impidimp", 10], ["flittle", 10], ["tinkatink", 10]] },
    npcs: [
      { id: "r3gus", x: 3, y: 17, ch: "h", name: "Hiker Gus", dir: "right", trainer: "r3gus" },
      { id: "r3ivy", x: 2, y: 10, ch: "L", name: "Lass Ivy", dir: "right", trainer: "r3ivy" },
      { id: "r3kim", x: 16, y: 14, ch: "F", name: "Battle Girl Kim", dir: "left", trainer: "r3kim" },
      { id: "r3ty", x: 17, y: 8, ch: "c", name: "Camper Ty", dir: "left", trainer: "r3ty" },
      { id: "r3nell", x: 11, y: 2, ch: "p", name: "Psychic Nell", dir: "left", trainer: "r3nell" },
    ],
    items: [
      { id: "r3brick", x: 18, y: 13, tm: "Brick Break" },
      { id: "r3sitrus", x: 1, y: 4, item: "Sitrus Berry" },
      { id: "r3great", x: 18, y: 18, item: "Great Ball", count: 2 },
    ],
  },

  mossfield: {
    name: "Mossfield Town",
    grid: [
      "#########..#########",
      "#,,..............,,#",
      "#..^^^^^....^^^^^..#",
      "#..XXXXX....XXXXX..#",
      "#..XXDXX..S.XXDXX..#",
      "#..................#",
      "#.,,,..........,,,.#",
      "#.......,,,,.......#",
      "#.......,,,,....~~.#",
      "#...............~~.#",
      "#,,...........,,,,.#",
      "#########..#########",
    ],
    warps: [
      { x: 5, y: 4, to: "mossheal", tx: 4, ty: 4 }, { x: 14, y: 4, to: "mossgift", tx: 4, ty: 4 },
      { x: 9, y: 11, to: "route3", tx: 9, ty: 1 }, { x: 10, y: 11, to: "route3", tx: 10, ty: 1 },
      { x: 9, y: 0, to: "tunnel", tx: 11, ty: 15 }, { x: 10, y: 0, to: "tunnel", tx: 12, ty: 15 },
    ],
    signs: { "10,4": "MOSSFIELD TOWN\nSoft moss, hard rocks. Granite Tunnel lies north." },
    triggers: [{ x: 9, y: 1, script: "averyMoss" }, { x: 10, y: 1, script: "averyMoss" }],
    npcs: [
      { id: "avery3", x: 9, y: 2, ch: "A", name: "Avery", dir: "down", script: "averyMoss", hideFlag: "rival3", showFlag: "rival2" },
      { id: "mosshiker", x: 3, y: 9, ch: "h", name: "Hiker", dir: "right", script: "giftItem", arg: "mossBulldoze" },
      { id: "mosskid", x: 12, y: 6, ch: "k", name: "Kid", dir: "left", say: ["I saw people in raincoats go into the tunnel.", "It hasn't rained here in weeks. Why the raincoats?"] },
      { id: "mossgardener", x: 17, y: 2, ch: "u", name: "Gardener", dir: "down", script: "tutor", arg: "Trailblaze" },
      { id: "mossfisher", x: 15, y: 9, ch: "u", name: "Fisher", dir: "right", script: "tutor", arg: "Chilling Water" },
    ],
  },
  mossheal: house("Healer's house", "mossfield", 5, 5,
    { id: "mosshealer", x: 4, y: 2, ch: "H", name: "Kind man", dir: "down", script: "heal" }),
  mossgift: house("House", "mossfield", 14, 5,
    { id: "granny", x: 6, y: 2, ch: "W", name: "Granny", dir: "down", script: "giftItem", arg: "mossBooster" }),

  tunnel: {
    name: "Granite Tunnel", cave: true,
    grid: [
      "RRRRRRRRRRR..RRRRRRRRRRR",
      "R:::::RRRRR..RRRRR:::::R",
      "R:::::::::::::::::::RR:R",
      "R::RR:::RRRRRR:::::::::R",
      "R::RR:::R~~~~R:::RRR:::R",
      "R:::::::R~~~~R:::RRR:::R",
      "RRRR::::RRRRRR:::::::RRR",
      "R::::::::::::::::::::::R",
      "R:::RRRRR::::RRRRRR::::R",
      "R:::R:::::::::::::R::::R",
      "R:::R::RRRR::RRR::R:RRRR",
      "R::::::RRRR::RRR:::::::R",
      "RRRR:::RRRR::RRR:::RR::R",
      "R::::::::::::::::::RR::R",
      "R::RRR:::::::::RRR:::::R",
      "R::::::::::..::::::::::R",
      "RRRRRRRRRRR..RRRRRRRRRRR",
    ],
    warps: [
      { x: 11, y: 16, to: "mossfield", tx: 9, ty: 1 }, { x: 12, y: 16, to: "mossfield", tx: 10, ty: 1 },
      { x: 11, y: 0, to: "cragspire", tx: 11, ty: 14 }, { x: 12, y: 0, to: "cragspire", tx: 12, ty: 14 },
    ],
    // In a cave, wild Pokemon live on every bit of cave floor, so they show up a bit less often per step.
    encounters: { levels: [15, 19], rate: 0.06, list: [["geodude-alola", 25], ["nacli", 20], ["gastly", 15], ["drilbur", 13], ["sableye", 12], ["zorua", 10], ["larvitar", 5]] },
    npcs: [
      { id: "gtmoe", x: 2, y: 13, ch: "h", name: "Hiker Moe", dir: "right", trainer: "gtmoe" },
      { id: "gtpat", x: 22, y: 9, ch: "r", name: "Ruin Maniac Pat", dir: "left", trainer: "gtpat" },
      { id: "rg1", x: 14, y: 7, ch: "?", name: "Raincoat Grunt", dir: "left", trainer: "rg1" },
      // Two grunts block the way out until you beat them, then they run off.
      { id: "rgpairA", x: 11, y: 1, ch: "?", name: "Raincoat Grunt", dir: "down", trainer: "rgpair", hideBeaten: true },
      { id: "rgpairB", x: 12, y: 1, ch: "?", name: "Raincoat Grunt", dir: "down", trainer: "rgpair", hideBeaten: true },
    ],
    items: [
      { id: "gticywind", x: 1, y: 4, tm: "Icy Wind" },
      { id: "gtleftovers", x: 22, y: 2, item: "Leftovers" },
      { id: "gtsash", x: 1, y: 9, item: "Focus Sash" },
      { id: "gtsuper", x: 22, y: 13, item: "Super Potion", count: 2 },
    ],
  },

  cragspire: {
    name: "Cragspire City",
    grid: [
      "########################",
      "#,,,,..............,,,,#",
      "#.^^^^^..........^^^^^.#",
      "#.XXXXX..........XXXXX.#",
      "#.XXDXX....S.....XXDXX.#",
      "#......................#",
      "#..,,,..^^^^^^^^....,,.#",
      "#.......XXXXXXXX.......#",
      "#.......XXXXDXXX.......#",
      "#..........S...........#",
      "#.^^^^^................#",
      "#.XXXXX.......RRR......#",
      "#.XXDXX......RRRRR.....#",
      "#,,...........RRR...,,.#",
      "#,,,...................#",
      "###########..###########",
    ],
    warps: [
      { x: 4, y: 4, to: "cragcenter", tx: 5, ty: 5 }, { x: 19, y: 4, to: "cragmart", tx: 4, ty: 4 },
      { x: 12, y: 8, to: "gym2", tx: 6, ty: 9 }, { x: 4, y: 12, to: "craghouse", tx: 4, ty: 4 },
      { x: 11, y: 15, to: "tunnel", tx: 11, ty: 1 }, { x: 12, y: 15, to: "tunnel", tx: 12, ty: 1 },
    ],
    signs: { "11,4": "CRAGSPIRE CITY\nBuilt on stone, standing strong.", "11,9": "CRAGSPIRE GYM\nLeader: Brandon, the unbreakable wall!" },
    npcs: [
      { id: "cragman", x: 12, y: 1, ch: "m", name: "Man", dir: "down", say: ["A rockslide closed the road north last night.", "Funny... it was pouring rain up there, and only up there."] },
      { id: "cragkid", x: 20, y: 9, ch: "k", name: "Kid", dir: "left", say: ["Brandon's Pokemon hold berries that soften super effective hits.", "Hit them twice, or hit them with a spread move!"] },
      { id: "cragbelt", x: 7, y: 13, ch: "u", name: "Black Belt", dir: "up", script: "tutor", arg: "Upper Hand" },
    ],
  },
  cragcenter: pokeCenter("cragspire", 4, 5),
  cragmart: pokeMart("cragspire", 19, 5, "crag"),
  craghouse: house("House", "cragspire", 4, 13,
    { id: "climber", x: 6, y: 2, ch: "C", name: "Climber", dir: "down", script: "giftItem", arg: "cragHelmet" }),

  gym2: {
    name: "Cragspire Gym", indoor: true,
    grid: [
      "||||||||||||||",
      "|____________|",
      "|_RR______RR_|",
      "|____________|",
      "|___RR__RR___|",
      "|____________|",
      "|_RR______RR_|",
      "|____________|",
      "|____RRRR____|",
      "|____________|",
      "|_____EE_____|",
      "||||||||||||||",
    ],
    warps: [{ x: 6, y: 10, to: "cragspire", tx: 12, ty: 9 }, { x: 7, y: 10, to: "cragspire", tx: 12, ty: 9 }],
    npcs: [
      { id: "brandon", x: 6, y: 1, ch: "G", name: "Brandon", dir: "down", trainer: "brandon", noSight: true },
      { id: "g2rocco", x: 2, y: 3, ch: "h", name: "Hiker Rocco", dir: "right", trainer: "g2rocco" },
      { id: "g2bea", x: 11, y: 5, ch: "h", name: "Hiker Bea", dir: "left", trainer: "g2bea" },
      { id: "g2flint", x: 2, y: 7, ch: "T", name: "Ace Trainer Flint", dir: "right", trainer: "g2flint" },
      { id: "g2guide", x: 9, y: 9, ch: "g", name: "Gym guide", dir: "left", say: ["Brandon's wall: Wide Guard blocks spread moves, Protect blocks the rest.", "Water, Grass, Fighting and Ground moves crack rock!", "Level cap here is 26, so train up to it."] },
    ],
  },
};

// Trainers. Every trainer battle is doubles. `team` uses the teambuilder's format.
// `ai` is how smart they are (see ai.js): "random" picks any move that does something,
// "sloppy" thinks but makes mistakes, "average" makes small mistakes, "smart" is the full
// Run & Bun-style AI. Leaving it out uses AI_BY_BADGES in rules.js, so trainers get smarter
// as you collect badges and only reach "smart" around the halfway point (Gym 5 on).
const TRAINERS = {
  r1tim: { title: "Youngster", name: "Tim", money: 16, ai: "random", team: [["bidoof", 3], ["rookidee", 3]],
    intro: "Hey! My Pokemon and I just learned double battles!", lose: "Two at once is hard..." },
  r1mia: { title: "Lass", name: "Mia", money: 16, ai: "random", team: [["caterpie", 4], ["pawmi", 4]],
    intro: "You look new. Let's battle!", lose: "Aww, my bugs!" },
  r1rosa: { title: "Picnicker", name: "Rosa", money: 16, ai: "random", team: [["pawmi", 5], ["nidoran-f", 5]],
    intro: "A battle makes a picnic better!", lose: "Time for a snack break..." },
  r1joey: { title: "Youngster", name: "Joey", money: 16, ai: "random", team: [["rookidee", 5], ["bidoof", 6]],
    intro: "My Bidoof is in the top percentage of Bidoof!", lose: "Not the top percentage after all..." },
  r2leo: { title: "Bug Catcher", name: "Leo", money: 16, ai: "random", team: [["venipede", 8], ["caterpie", 8]],
    intro: "My bugs are ready to crawl all over you!", lose: "Squashed..." },
  r2sky: { title: "Bird Keeper", name: "Sky", money: 24, ai: "random", team: [["rookidee", 9], ["wattrel", 9]],
    intro: "The Breezeport Gym uses birds like mine. Practice on us!", lose: "You'll do fine against Aron." },
  r2dan: { title: "Hiker", name: "Dan", money: 32, ai: "random", team: [["nacli", 10], ["geodude-alola", 10]],
    intro: "Rocks beat birds, you know. Watch!", lose: "Hah! Good one." },
  r2twins: { title: "Twins", name: "Amy & May", money: 16, ai: "random", team: [["pichu", 10], ["pichu", 10]],
    intro: "AMY: Two of us! MAY: Two Pichu! BOTH: Double battle!", lose: "BOTH: Aww, we lost together." },
  r2ned: { title: "Fisher", name: "Ned", money: 24, ai: "random", team: [["wingull", 11], ["magikarp", 11]],
    intro: "Nothing's biting today. You'll do!", lose: "The one that got away..." },
  r2rex: { title: "Camper", name: "Rex", money: 24, ai: "random", team: [["nidoran-m", 11], ["aipom", 12]],
    intro: "Nobody gets to Breezeport without beating me!", lose: "Fine, go on through." },
  bzbo: { title: "Sailor", name: "Bo", money: 32, team: [["wingull", 13], ["nacli", 13]],
    intro: "Ahoy! Test your crew against mine!", lose: "You've got sea legs!" },
  bzpip: { title: "Schoolkid", name: "Pip", money: 24, team: [["pawmi", 13], ["pichu", 13], ["bidoof", 13]],
    intro: "I studied double battles all week. Three Pokemon, ready!", lose: "Back to studying..." },
  g1ria: { title: "Bird Keeper", name: "Ria", money: 24, team: [["rookidee", 14], ["wattrel", 14]],
    intro: "Aron's wind will blow you away, but first, me!", lose: "Blown away..." },
  g1kai: { title: "Bird Keeper", name: "Kai", money: 24, team: [["wingull", 15], ["rookidee", 15]],
    intro: "Feel the sea breeze!", lose: "The wind died down." },
  g1lin: { title: "Bird Keeper", name: "Lin", money: 24, team: [["wattrel", 16], ["rookidee", 16]],
    intro: "Only the strongest winds reach Aron!", lose: "Go on. Aron is waiting." },
  aron: { title: "Leader", name: "Aron", money: 100, gym: 1, badge: "Gust Badge", tm: "Aerial Ace",
    team: [
      { species: "wattrel", level: 18, ability: "Wind Power", item: "", moves: ["Thunder Shock", "Air Slash", "Tailwind", "Thunder Wave"] },
      { species: "corvisquire", level: 20, ability: "Unnerve", item: "Sharp Beak", moves: ["Pluck", "Reflect", "Protect", "Roost"] },
    ],
    intro: "I'm Aron! The wind is on my side, two birds at a time. Let's go!", lose: "What a gust! You earned the Gust Badge!",
    next: ["ARON: The workers just finished the road north. Take Route 3 to Mossfield Town,", "then Granite Tunnel to Cragspire City. Brandon's Rock gym is there!"] },

  // Split 2: Route 3, Granite Tunnel and the Cragspire Gym. Levels climb from 17 to 24,
  // so a team that left Breezeport around Lv 18-20 reaches Brandon near the cap of 26.
  r3gus: { title: "Hiker", name: "Gus", money: 32, team: [["geodude-alola", 17], ["nacli", 17]],
    intro: "These hills made my Pokemon rock solid!", lose: "Crumbled like gravel..." },
  r3ivy: { title: "Lass", name: "Ivy", money: 16, team: [["cottonee", 17], ["hatenna", 18]],
    intro: "Aren't my Pokemon fluffy? They bite, though!", lose: "Not so fluffy after all." },
  r3kim: { title: "Battle Girl", name: "Kim", money: 24, team: [["mankey", 18], ["tyrogue", 18]],
    intro: "Fists up! Two on two!", lose: "Good punches!" },
  r3ty: { title: "Camper", name: "Ty", money: 24, team: [["rockruff", 19], ["drilbur", 18]],
    intro: "My Rockruff and I dig for rocks all day!", lose: "Back to digging..." },
  r3nell: { title: "Psychic", name: "Nell", money: 24, team: [["flittle", 19], ["ralts", 19]],
    intro: "I knew you would come this way.", lose: "I didn't see that coming." },
  gtmoe: { title: "Hiker", name: "Moe", money: 32, team: [["geodude-alola", 20], ["drilbur", 20], ["nacli", 21]],
    intro: "Watch your step in the dark! And watch my Pokemon!", lose: "I'll stick to the rocks." },
  gtpat: { title: "Ruin Maniac", name: "Pat", money: 32, team: [["sableye", 21], ["gastly", 21]],
    intro: "I found ghosts in these old tunnels. Want to meet them?", lose: "Spooky... and strong!" },
  rg1: { title: "Raincoat", name: "Grunt", money: 30, team: [["poliwag", 21], ["wingull", 21]],
    intro: "Hey! Nobody's supposed to see us down here. Scram!", lose: "Ugh! Don't tell anyone about the rain machine." },
  rgpair: { title: "Raincoat", name: "Grunts", money: 30, tm: "Rain Dance", gift: "Damp Rock",
    team: [["foongus", 22], ["wingull", 22], ["poliwag", 22]],
    intro: "A kid, down here?! The boss wants rain over the whole region. Out of our way!", lose: "Retreat! Take your junk, kid!" },
  g2rocco: { title: "Hiker", name: "Rocco", money: 32, team: [["nacli", 22], ["rockruff", 23]],
    intro: "Brandon's wall starts with me!", lose: "A crack in the wall!" },
  g2bea: { title: "Hiker", name: "Bea", money: 32, team: [["geodude-alola", 23], ["drilbur", 23]],
    intro: "Rock and ground, side by side!", lose: "Rubble..." },
  g2flint: { title: "Ace Trainer", name: "Flint", money: 40, team: [["naclstack", 24], ["rockruff", 24]],
    intro: "Get past me, and Brandon is all yours.", lose: "Go on. Brandon won't break so easily." },
  brandon: { title: "Leader", name: "Brandon", money: 100, gym: 2, badge: "Crag Badge", tm: "Rock Slide",
    team: [
      { species: "naclstack", level: 25, ability: "Purifying Salt", item: "Passho Berry", moves: ["Salt Cure", "Wide Guard", "Rock Slide", "Protect"] },
      { species: "graveler-alola", level: 25, ability: "Sturdy", item: "Shuca Berry", moves: ["Thunder Punch", "Smack Down", "Stomping Tantrum", "Protect"] },
      { species: "lycanroc-midnight", level: 26, ability: "Vital Spirit", item: "Life Orb", moves: ["Extreme Speed", "Helping Hand", "Brick Break", "Rock Slide"] },
    ],
    intro: "I'm Brandon. My Pokemon are a wall, and walls don't break. Show me what you've got!", lose: "You broke through... You earned the Crag Badge!",
    next: ["BRANDON: The road north is closed by a rockslide for now.", "That rain up there... I don't like it. Come back when it's cleared."] },
};

// Move tutors (owner's request): people who teach moves the game has nowhere else, for money,
// as often as you like. `learners` names lines by their last evolution, like TMS.md does, so
// earlier evolutions can learn it too. The full plan for later splits is in ../TUTORS.md.
// A new move also needs its numbers in NEW_MOVES (rules.js).
const TUTORS = {
  "Trailblaze": { who: "GARDENER", price: 1000,
    learners: ["Sceptile", "Meowscarada", "Sinistcha", "Whimsicott", "Amoonguss", "Tinkaton", "Ambipom"],
    hello: ["Moss grows fastest where something keeps moving.", "I teach Trailblaze: a Grass hit that makes your Pokemon faster."] },
  "Chilling Water": { who: "FISHER", price: 1000,
    learners: ["Feraligatr", "Pelipper", "Politoed", "Poliwrath", "Clawitzer", "Gyarados", "Basculegion", "Bibarel"],
    hello: ["This pond is cold enough to take the fight out of anyone.", "I teach Chilling Water: a Water hit that always lowers the foe's Attack."] },
  "Upper Hand": { who: "BLACK BELT", price: 1500,
    learners: ["Hitmontop", "Hitmonchan", "Hitmonlee", "Annihilape", "Pawmot", "Lycanroc", "Hawlucha", "Gallade"],
    hello: ["Fast moves like Fake Out and Extreme Speed? Beat them to it!", "I teach Upper Hand. It goes first and makes the foe flinch,", "but only works if that foe was about to use a priority attack."] },
};

// Gifts people hand you once (the flag with the same name remembers it). `item` can be a
// function, so a gift can depend on your starter. `tm` gives a TM instead.
const STARTER_BOOSTER = { charmander: "Charcoal", totodile: "Mystic Water", treecko: "Miracle Seed" };
const GIFTS = {
  oldmanGift: { who: "OLD MAN", item: "Super Potion", count: 2,
    give: ["Heading to the gym? Take these, youngster."],
    after: ["Aron's birds fly fast with Tailwind. Slow them down, or hit them hard first!"] },
  mossBulldoze: { who: "HIKER", tm: "Bulldoze",
    give: ["Going to Cragspire? Brandon's rocks hate Ground moves.", "Bulldoze hits both foes and slows them down. Take it!"],
    after: ["Bulldoze hits your partner too, unless it flies or floats. Careful!"] },
  mossBooster: { who: "GRANNY", item: () => STARTER_BOOSTER[G.starter] || "Hard Stone",
    give: ["Oh, what a lovely partner you have! Let it hold this.", "It powers up moves of its type."],
    after: ["Give held items from the Bag. Every Pokemon can hold one."] },
  cragHelmet: { who: "CLIMBER", item: "Rocky Helmet",
    give: ["I climb these cliffs with my Pokemon. Rocks hit back, you know.", "This Rocky Helmet hurts anyone who touches its holder. Here!"],
    after: ["Rocky Helmet is great against punchers and Extreme Speed users."] },
};

// Avery's teams: the starter that beats yours, plus Pokemon from the final team (see ../GYMS.md).
const AVERY_STARTER = { charmander: "totodile", totodile: "treecko", treecko: "charmander" };
function averyTeam(stage, playerStarter) {
  const st = AVERY_STARTER[playerStarter] || "totodile";
  if (stage === 1) return [[st, 4]];
  if (stage === 2) return [[st, 8], ["wattrel", 7]];
  // Halfway to Gym 2 (Mossfield): the starter has evolved, and Aipom joins as the next basic.
  if (stage === 3) return [[AVERY_EVOLVED[st], 21], ["wattrel", 20], ["aipom", 20]];
  return [[st, 5]];
}
const AVERY_EVOLVED = { charmander: "charmeleon", totodile: "croconaw", treecko: "grovyle" };

const SHOPS = {
  pebble: ["Poke Ball", "Potion", "Antidote", "Paralyze Heal"],
  breeze: ["Poke Ball", "Great Ball", "Potion", "Super Potion", "Antidote", "Paralyze Heal", "Burn Heal", "Awakening", "Ice Heal", "Full Heal"],
  crag: ["Poke Ball", "Great Ball", "Super Potion", "Hyper Potion", "Revive", "Antidote", "Paralyze Heal", "Burn Heal", "Awakening", "Full Heal"],
};
