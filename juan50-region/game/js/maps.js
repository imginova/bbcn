// maps.js: every place you can walk, as ASCII grids, plus who stands where.
// Tiles:  # tree   . ground   ; tall grass (wild Pokemon)   , flowers   ~ water   = fence
//         ^ roof   X wall   D door   S sign   | indoor wall   _ floor   % table/counter
//         B bookshelf   E exit mat (indoors)
// People: each NPC has a position, a letter to draw, the way they face, and what they say.
// Trainers see 4 tiles in the way they face and walk up to battle you.

const TOWN_NAMES = { dawnvale: "Dawnvale Town", pebblebrook: "Pebblebrook", breezeport: "Breezeport City" };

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
    ],
    signs: { "11,4": "BREEZEPORT CITY\nThe city of sea winds.", "11,9": "BREEZEPORT GYM\nLeader: Aron, the gust that never stops!" },
    npcs: [
      { id: "worker", x: 10, y: 1, ch: "w", name: "Worker", dir: "down", say: ["The road north is being rebuilt after a storm.", "Strange storms lately... Come back later!"] },
      { id: "worker2", x: 11, y: 1, ch: "w", name: "Worker", dir: "down", say: ["Sorry, no one gets through until we're done."] },
      { id: "sailor", x: 18, y: 13, ch: "s", name: "Sailor", dir: "left", say: ["Folks say a gang in raincoats was asking about the weather.", "Weird, right?"] },
      { id: "bzbo", x: 21, y: 9, ch: "s", name: "Sailor Bo", dir: "left", trainer: "bzbo" },
      { id: "bzpip", x: 2, y: 8, ch: "k", name: "Schoolkid Pip", dir: "right", trainer: "bzpip" },
    ],
  },

  center: {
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
    warps: [{ x: 5, y: 6, to: "breezeport", tx: 4, ty: 5 }, { x: 6, y: 6, to: "breezeport", tx: 4, ty: 5 }],
    npcs: [
      { id: "nurse", x: 5, y: 1, ch: "N", name: "Nurse", dir: "down", script: "heal" },
      { id: "pc", x: 10, y: 1, ch: "=", name: "PC", dir: "down", script: "pc" },
    ],
  },

  mart: {
    name: "Poke Mart", indoor: true,
    grid: [
      "||||||||||",
      "|________|",
      "|%%%%____|",
      "|________|",
      "|________|",
      "||||EE||||",
    ],
    warps: [{ x: 4, y: 5, to: "breezeport", tx: 19, ty: 5 }, { x: 5, y: 5, to: "breezeport", tx: 19, ty: 5 }],
    npcs: [{ id: "clerk", x: 2, y: 1, ch: "$", name: "Clerk", dir: "down", script: "shop", arg: "breeze" }],
  },

  breezehouse: {
    name: "House", indoor: true,
    grid: [
      "||||||||||",
      "|B__%%__B|",
      "|________|",
      "|________|",
      "|________|",
      "||||EE||||",
    ],
    warps: [{ x: 4, y: 5, to: "breezeport", tx: 4, ty: 13 }, { x: 5, y: 5, to: "breezeport", tx: 4, ty: 13 }],
    npcs: [{ id: "oldman", x: 6, y: 2, ch: "O", name: "Old man", dir: "down", script: "giftItem", arg: "oldmanGift" }],
  },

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
    intro: "I'm Aron! The wind is on my side, two birds at a time. Let's go!", lose: "What a gust! You earned the Gust Badge!" },
};

// Avery's teams: the starter that beats yours, plus Pokemon from the final team (see ../GYMS.md).
const AVERY_STARTER = { charmander: "totodile", totodile: "treecko", treecko: "charmander" };
function averyTeam(stage, playerStarter) {
  const st = AVERY_STARTER[playerStarter] || "totodile";
  if (stage === 1) return [[st, 4]];
  if (stage === 2) return [[st, 8], ["wattrel", 7]];
  return [[st, 5]];
}

const SHOPS = {
  pebble: ["Poke Ball", "Potion", "Antidote", "Paralyze Heal"],
  breeze: ["Poke Ball", "Great Ball", "Potion", "Super Potion", "Antidote", "Paralyze Heal", "Burn Heal", "Awakening", "Ice Heal", "Full Heal"],
};
