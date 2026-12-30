/* =====================================================================
   data.js: the WORLD. Rooms, cameras, the characters, the nights and
   the ready-made challenges. Only descriptions here, no rules: game.js
   reads these to know where things are and what they're called.

   ASCII FNAF 1: Expanded is the first game's pizzeria with more of
   them in it: the owner's roster of 13, added a few at a time over
   six nights, then a custom night.
   ===================================================================== */

// ---------- rooms and cameras ----------
// The first game's map. Each room has its camera number and the name shown on the feed, and `key` is
// the key that opens it (1 to 9, then 0 for CAM 10 and - for CAM 11). The cameras are simply numbered
// 1 to 11 (on request, not the first game's 1A, 1B...). The kitchen's camera is broken: sound only,
// like the real game (Sparky lives there).
const ROOMS = {
  stage:     { cam: 1,  key: '1', name: 'SHOW STAGE' },
  dining:    { cam: 2,  key: '2', name: 'DINING AREA' },
  cove:      { cam: 3,  key: '3', name: 'PIRATE COVE' },
  whall:     { cam: 4,  key: '4', name: 'WEST HALL' },
  wcorner:   { cam: 5,  key: '5', name: 'W. HALL CORNER' },
  supply:    { cam: 6,  key: '6', name: 'SUPPLY CLOSET' },
  ehall:     { cam: 7,  key: '7', name: 'EAST HALL' },
  ecorner:   { cam: 8,  key: '8', name: 'E. HALL CORNER' },
  backstage: { cam: 9,  key: '9', name: 'BACKSTAGE' },
  kitchen:   { cam: 10, key: '0', name: 'KITCHEN' },
  restrooms: { cam: 11, key: '-', name: 'RESTROOMS' },
};
const CAM_ORDER = Object.keys(ROOMS);
// Which room a key opens: { '1': 'stage', '2': 'dining', ... }.
const KEY_ROOM = Object.fromEntries(CAM_ORDER.map(r => [ROOMS[r].key, r]));

// How the rooms join up, for anyone who wanders (Purple Freddy, Sugar). 'office' is you: the West Hall
// corner leads to your LEFT door and the East Hall corner to your RIGHT door.
const LINKS = [
  ['stage', 'dining'], ['dining', 'cove'], ['dining', 'backstage'], ['dining', 'restrooms'],
  ['dining', 'kitchen'], ['dining', 'whall'], ['dining', 'ehall'], ['restrooms', 'kitchen'],
  ['kitchen', 'ehall'], ['whall', 'supply'], ['whall', 'wcorner'], ['ehall', 'ecorner'],
  ['wcorner', 'office'], ['ecorner', 'office'],
];
// The rooms next to `room`.
const neighbors = room => LINKS.filter(l => l.includes(room)).map(l => l[0] === room ? l[1] : l[0]);
// How many moves apart two rooms are, worked out once for every pair by a "flood fill": start at one
// room, then step out to its neighbours, then theirs, counting the steps.
const DIST = {};
for (const from of [...CAM_ORDER, 'office']) {
  DIST[from] = { [from]: 0 };
  let edge = [from];
  while (edge.length) {
    const next = [];
    for (const r of edge) for (const n of neighbors(r)) if (!(n in DIST[from])) { DIST[from][n] = DIST[from][r] + 1; next.push(n); }
    edge = next;
  }
}
// Which door each corner leads to.
const CORNER_SIDE = { wcorner: 'L', ecorner: 'R' };

// ---------- the characters ----------
// Every character has:
//   id    a short code used everywhere in the code (for its color --c-bon in style.css, and its face in ICONS in art.js)
//   name  its full name
//   where where it gets you, shown on the custom night screen
//   desc  how it works, in one or two sentences (the owner's rules)
//   how   what the game over screen says when it gets you (when it doesn't come through a door)
// They're in the order they join the nights, which is also the order of the custom night cards.
const BONNIE = {
  id: 'bon', name: 'Bonnie', where: 'LEFT DOOR',
  desc: 'Walks from the stage to your left door, with a footstep each time he moves. Shut the left door while he\'s in the doorway and he goes straight back to the stage.',
  // Where he can go next from each room ('door' is your doorway). He picks at random where there's a choice.
  next: { stage: ['dining'], dining: ['backstage', 'whall'], backstage: ['whall'], whall: ['supply', 'wcorner'], supply: ['wcorner'], wcorner: ['door'] },
  side: 'L', pitch: 120,
};
const CHICA = {
  id: 'chi', name: 'Chica', where: 'RIGHT DOOR',
  desc: 'Walks from the stage to your right door, with a footstep each time she moves. Shut the right door while she\'s in the doorway and she goes straight back to the stage.',
  next: { stage: ['dining'], dining: ['restrooms', 'kitchen'], restrooms: ['kitchen', 'ehall'], kitchen: ['ehall'], ehall: ['ecorner'], ecorner: ['door'] },
  side: 'R', pitch: 170,
};
const PHONE = {
  id: 'phg', name: 'Phone Guy', where: 'YOUR EARS',
  desc: 'Calls you now and then. When the phone rings, raise the monitor and press MUTE (or press N with the monitor up). If you don\'t, his call plays (as captions) and drowns out every other sound until it ends.',
};
const FREDDY = {
  id: 'fre', name: 'Freddy', where: 'RIGHT DOOR',
  desc: 'Only moves when the office is hot: from 75° he has a small chance each second, from 100° a much bigger one. Stage, dining area, East Hall, its corner, then your right door, and he never goes back. Keep the fan on, and shut the right door when he\'s there. He also comes when the power runs out.',
  route: ['stage', 'dining', 'ehall', 'ecorner'],   // 4 moves from your office (owner); the 4th is the doorway
  side: 'R',
};
const HBONNIE = {
  id: 'hbn', name: 'Hallucination Bonnie', where: 'YOUR HEAD',
  desc: 'Now and then the hallucinations start flashing. Turn the fan on to clear them. Too slow, and he jumpscares you: the camera drops and the office gets 10° hotter.',
  how: 'got inside your head',
};
const FOXY = {
  id: 'fox', name: 'Foxy', where: 'LEFT DOOR',
  desc: 'Gets ready in Pirate Cove (CAM 3) while nobody is watching it. Watch the cove to push him back. If he runs, shut the left door: blocking him costs 5% power, so try not to need to.',
  side: 'L',
};
const ENDO = {
  id: 'end', name: 'Endo-01', where: 'EITHER DOOR',
  desc: 'Turns up in one of your doorways with a burst of static. Look at which one and shut that door in time (or just shut both).',
};
const CUPCAKE = {
  id: 'cup', name: 'Cupcake', where: 'ANYWHERE',
  desc: 'Makes a noise when he shows up, whether the camera is up or down. He hides in one of a few places in your office or on the cameras: find him and click him before time runs out (70 seconds minus 3 per level).',
  how: 'was never found',
};
const DFOXY = {
  id: 'dfx', name: 'Dark Foxy', where: 'LEFT DOOR',
  desc: 'Looks a lot like Foxy, but darker, with hollow white eyes. Sometimes he\'s the one in Pirate Cove, and he charges if you look at him too long. See him on the cove? Change cameras. Blocking him costs 5% power too.',
  side: 'L',
};
const SUGAR = {
  id: 'sug', name: 'Sugar', where: 'EITHER SIDE',
  desc: 'Hates the cameras: Sugar always moves away from the camera you\'re looking at, and heads for your office while the camera is down. Doors don\'t stop Sugar. A meow means Sugar is in a hall corner, one move from you.',
  how: 'curled up in your office',
};
const GOLDEN = {
  id: 'gol', name: 'Golden Freddy', where: 'YOUR OFFICE',
  desc: 'Can be sitting in your office when you flip the camera down (never twice in a row). Flip it straight back up.',
  how: 'was sitting in your office',
};
const PFREDDY = {
  id: 'pfr', name: 'Purple Freddy', where: 'THE CAMERAS',
  desc: 'Wanders from room to room on the cameras. Stay on his camera too long and he jumpscares you: the camera drops and the office gets 10° hotter.',
  how: 'stared back',
};
const SPARKY = {
  id: 'spk', name: 'Sparky', where: 'THE KITCHEN',
  desc: 'You\'ll hear banging from the kitchen. Go to the kitchen camera (CAM 10, sound only) and give him a controlled shock to make him go away.',
  how: 'came out of the kitchen',
};
// Everyone with a level, in the order of the custom night cards and of the levels list.
const SETUP = [BONNIE, CHICA, PHONE, FREDDY, HBONNIE, FOXY, ENDO, CUPCAKE, DFOXY, SUGAR, GOLDEN, PFREDDY, SPARKY];

// lv({ bon: 10, chi: 5 }) turns a list of levels by id into the full list, with 0 for everyone else.
const lv = byId => SETUP.map(c => byId[c.id] || 0);
const everyone = level => lv(Object.fromEntries(SETUP.map(c => [c.id, level])));

// ---------- the nights ----------
// Who is on each night (the owner's order) and how active they are (Claude's first guess at the levels:
// everyone gets a bit busier each night). Night 5 takes Cupcake, Freddy and Hallucination Bonnie out and
// adds Purple Freddy and Sparky; Night 6 has everyone. After Night 6 comes the custom night.
const NIGHTS = [
  { n: 1, levels: lv({ bon: 5, chi: 5, phg: 10 }) },
  { n: 2, levels: lv({ bon: 5, chi: 5, phg: 10, fre: 4, hbn: 4 }) },
  { n: 3, levels: lv({ bon: 7, chi: 7, phg: 12, fre: 6, hbn: 6, fox: 4, end: 4, cup: 4 }) },
  { n: 4, levels: lv({ bon: 9, chi: 9, phg: 12, fre: 8, hbn: 8, fox: 6, end: 6, cup: 6, dfx: 4, sug: 4, gol: 4 }) },
  { n: 5, levels: lv({ bon: 11, chi: 11, phg: 14, fox: 8, end: 8, dfx: 6, sug: 6, gol: 6, pfr: 5, spk: 5 }) },
  { n: 6, levels: lv({ bon: 13, chi: 13, phg: 15, fre: 10, hbn: 10, fox: 10, end: 10, cup: 8, dfx: 8, sug: 8, gol: 8, pfr: 8, spk: 8 }) },
];
// Who is new on night number n (on Night 1, everyone), and who left since the night before.
const newOn = n => SETUP.filter((c, i) => NIGHTS[n - 1].levels[i] > 0 && (n === 1 || NIGHTS[n - 2].levels[i] === 0));
const goneOn = n => n === 1 ? [] : SETUP.filter((c, i) => NIGHTS[n - 1].levels[i] === 0 && NIGHTS[n - 2].levels[i] > 0);

// ---------- Phone Guy's calls ----------
// Written for this game (nothing is copied from the real calls). The first call of each night tells you
// about whoever is new; after that he calls with shorter messages (OTHER_CALLS, picked at random).
const FIRST_CALLS = {
  1: ['Hey! First night, right? Good. I worked this shift before you.',
    'Bonnie and Chica wander around at night. Bonnie likes the left door, Chica the right.',
    'Watch them on the cameras. When one is in your doorway, shut that door.',
    'Doors, cameras and the fan all use power, so don\'t leave them on for nothing.',
    'And sorry about the calls. Raise your monitor and hit MUTE if you need me to be quiet.'],
  2: ['Hey, you made it! Okay, two new things tonight.',
    'It gets hot in that office. Freddy only moves when it\'s hot, so use the fan.',
    'He comes down the East Hall to your right door, and he never turns around.',
    'If you start seeing things flashing... that\'s Bonnie, sort of. Turn on the fan.',
    'The fresh air clears your head. Don\'t ask me how. Talk soon.'],
  3: ['Night three. You\'re doing great, honestly.',
    'Check on Pirate Cove now and then. Foxy gets restless when nobody\'s watching.',
    'If he runs, the left door. It costs some power when he hits it, though.',
    'There\'s an old endoskeleton that shows up in the doorways with static. Shut that door.',
    'And if you hear a little cupcake noise, find him and click him. Seriously.'],
  4: ['Hey. So. Some new faces tonight.',
    'If Foxy in the cove looks darker than usual, with white eyes, look away. Fast.',
    'There\'s a cat. Sugar. Sugar runs away from whatever camera you look at.',
    'Use that. Look between Sugar and your office and Sugar backs off. The doors won\'t help.',
    'And if a golden bear is sitting in your office when you look up... put the camera back up.'],
  5: ['Night five. A few of them took the night off, believe it or not.',
    'But there\'s a purple Freddy walking around on the cameras. Don\'t stare at him.',
    'And something got into the kitchen. If you hear banging in there, go to camera ten.',
    'The camera\'s broken, but the shock button works. Shock it until it stops.',
    'Almost done with the week. Hang in there.'],
  6: ['Okay. Tonight... everyone is here. All of them.',
    'You know all their tricks by now. Fan for Freddy, cove for Foxy, doors for the rest.',
    'Keep an eye on the power. And on the heat.',
    'I won\'t keep you. Just... good luck.'],
};
const OTHER_CALLS = [
  ['Just checking in. Still there? Good.', 'Watch that power meter.'],
  ['Hey, quick one. It\'s getting warm in there, isn\'t it?', 'Keep the fan going when you can.'],
  ['Did you hear that? No? Okay. Never mind.', 'Carry on.'],
  ['Hey, me again. Remember to check the cove.', 'That\'s all. Bye.'],
  ['Hello? Sorry, wrong button.', 'Well, since I\'m here: shut those doors when you need to.'],
  ['They say the old pizzeria had a dog once. Lived in the kitchen.', 'Probably just a story.'],
];
const CUSTOM_CALL = ['Custom night, huh? You picked all this yourself.', 'Can\'t say I\'d have done that.', 'Good luck.'];

// ---------- Cupcake's hiding places ----------
// `where` is 'office' or a camera room; r and c are the row and column of his top-left corner in that picture.
const CUP_SPOTS = [
  { where: 'office', r: 9, c: 4 }, { where: 'office', r: 3, c: 46 }, { where: 'office', r: 16, c: 48 },
  { where: 'stage', r: 11, c: 47 }, { where: 'dining', r: 10, c: 6 }, { where: 'supply', r: 9, c: 40 },
  { where: 'restrooms', r: 10, c: 25 }, { where: 'backstage', r: 9, c: 8 },
];

// ---------- challenges ----------
// Ready-made custom nights: one click sets every level. Surviving a night set up EXACTLY like one earns it a ✓.
//   v      its version. RAISE IT whenever an update makes that challenge harder (by itself, or because
//          a character in it got stronger): the ✓ is saved as "name v1", so a new version needs
//          beating again. Only raise the ones a change actually affects.
// They range from about as hard as Night 4 to harder than Night 6 (on request): the first ones have
// about as many characters and levels as Night 4 (11 on, levels adding up to about 76), the themed ones
// in the middle push their theme high with a crowd behind it, Everyone at 10 is about Night 6 (all 13,
// about 129), and the last ones go well past it.
// The list is in rough order of difficulty, easiest first, and All 20 must stay last (the maximum).
// No two challenges may have exactly the same levels, or the second could never be matched.
const PRESETS = [
  { name: 'Back to work', v: 1, levels: lv({ bon: 10, chi: 10, phg: 12, fre: 8, hbn: 8, fox: 8, end: 6, cup: 6, sug: 5, gol: 5 }) },
  { name: 'Classic crew', v: 1, levels: lv({ fre: 15, bon: 15, chi: 15, fox: 15, gol: 10, phg: 10, end: 8 }) },
  { name: 'Ring ring', v: 1, levels: lv({ phg: 20, bon: 14, chi: 14, end: 12, fox: 10, sug: 10, cup: 8 }) },   // you can't hear a thing
  { name: 'Heat wave', v: 1, levels: lv({ fre: 20, hbn: 18, pfr: 15, bon: 10, chi: 10, phg: 10, fox: 10, gol: 8, sug: 8 }) },   // everything about the heat
  { name: 'Fox den', v: 1, levels: lv({ fox: 18, dfx: 18, bon: 12, chi: 12, sug: 10, end: 10, phg: 10, gol: 6 }) },   // watch the cove, don't watch the cove
  { name: 'Uninvited', v: 1, levels: lv({ end: 16, gol: 16, cup: 16, bon: 12, chi: 12, fox: 10, pfr: 10, phg: 10, hbn: 8, dfx: 8, spk: 8 }) },
  { name: 'Pets', v: 1, levels: lv({ sug: 18, spk: 18, fox: 12, dfx: 12, bon: 12, chi: 12, cup: 10, phg: 10 }) },   // a cat and a dog
  { name: 'Seeing things', v: 1, levels: lv({ hbn: 18, pfr: 18, gol: 16, fre: 14, bon: 12, chi: 12, end: 10, phg: 12, fox: 8 }) },
  { name: 'Everyone at 10', v: 1, levels: everyone(10) },
  { name: 'Night 7', v: 1, levels: lv({ bon: 15, chi: 15, phg: 16, fre: 13, hbn: 13, fox: 13, end: 13, cup: 12, dfx: 12, sug: 12, gol: 12, pfr: 12, spk: 12 }) },
  { name: 'Everyone at 15', v: 1, levels: everyone(15) },
  { name: 'All 20', v: 1, levels: everyone(20) },
];

// One line of flavour text per challenge, shown under the list when it's picked.
const FLAVOR = {
  'Back to work': 'About as busy as Thursday. You remember Thursday.',
  'Classic crew': 'Just like the good old days, but angrier.',
  'Ring ring': 'He will not stop calling. Listen with your eyes.',
  'Heat wave': 'Somebody turned the heating all the way up.',
  'Fox den': 'Watch him. Don\'t watch him. Which one is it?',
  'Uninvited': 'Nobody asked them to come.',
  'Pets': 'A cat, a dog, and two foxes. Who let them in?',
  'Seeing things': 'Was that really there?',
  'Everyone at 10': 'About as bad as Saturday.',
  'Night 7': 'Saturday, but worse. There\'s always a Night 7.',
  'Everyone at 15': 'Nobody is taking it easy now.',
  'All 20': 'Everyone, at their worst. Good luck.',
};

// The name a beaten challenge is saved under: its name plus its version, like "Pets v1".
const clearKey = p => `${p.name} v${p.v || 1}`;

// The points a challenge is worth: all its levels added up.
const presetPoints = p => p.levels.reduce((total, level) => total + level, 0);
