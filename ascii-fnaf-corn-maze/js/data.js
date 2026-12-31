/* =====================================================================
   data.js: the WORLD. The maze, its cameras, the characters, the
   nights and the ready-made challenges. Only descriptions here, no
   rules: game.js reads these to know where things are and what
   they're called.

   ASCII FNAF: Corn Maze is the owner's own game: a security office in
   the middle of a corn maze, with two doors, a window by each, the
   cameras, a fan, and a Jack in the Box behind you. Sixteen of them
   over six nights and a custom night, plus Devil Freddy, who isn't a
   threat: he stands at the entrance with the schedule.
   ===================================================================== */

// ---------- the maze ----------
// The maze is a grid of spots, 5 across and 3 down, with the entrance above it and your office below.
// Only SOME spots have a camera (owner: "the cams here are more scattered"), so most of the time you
// don't know exactly where someone is. The spots without a camera are just letters (b, c, d, ...).
//
//            gate
//   scare  b  c  d  crib
//     f    g cross i  j
//   patch  l hay  n  tractor
//         lout YOU rout
//
// 'lout' and 'rout' are right outside your left and right doors: no camera, but you see them by turning
// to that door (its doorway and window).
const ROOMS = {
  gate:    { cam: 1, key: '1', name: 'MAZE ENTRANCE' },
  scare:   { cam: 2, key: '2', name: 'SCARECROW CORNER' },
  crib:    { cam: 3, key: '3', name: 'CORN CRIB' },
  cross:   { cam: 4, key: '4', name: 'CROSSROADS' },
  patch:   { cam: 5, key: '5', name: 'PUMPKIN PATCH' },
  hay:     { cam: 6, key: '6', name: 'HAY BALES' },
  tractor: { cam: 7, key: '7', name: 'OLD TRACTOR' },
};
const CAM_ORDER = Object.keys(ROOMS);
// Which room a key opens: { '1': 'gate', ... }.
const KEY_ROOM = Object.fromEntries(CAM_ORDER.map(r => [ROOMS[r].key, r]));
// The cameras on the outer edge of the maze, where Pumpkin Bonnie's pumpkin can sit (owner: "a perimeter
// cam"), and the cameras inside it, where the Masked Plush Babies sit (every camera but the entrance).
const EDGE_CAMS = ['scare', 'crib', 'patch', 'tractor'];
const MASK_CAMS = CAM_ORDER.filter(r => r !== 'gate');

// How the spots join up: a maze, so not every spot joins its neighbours (there's corn in the way).
const LINKS = [
  ['gate', 'c'],
  ['scare', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'crib'],
  ['scare', 'f'], ['b', 'g'], ['c', 'cross'], ['d', 'i'], ['crib', 'j'],
  ['f', 'g'], ['i', 'j'],
  ['f', 'patch'], ['g', 'l'], ['cross', 'hay'], ['i', 'n'], ['j', 'tractor'],
  ['patch', 'l'], ['hay', 'n'],
  ['patch', 'lout'], ['l', 'lout'], ['n', 'rout'], ['tractor', 'rout'],
];
// The spot right outside each door, and which door a spot outside belongs to.
const DOOR_SPOT = { L: 'lout', R: 'rout' };
const sideOf = spot => spot === 'lout' ? 'L' : spot === 'rout' ? 'R' : null;
// The spots next to `spot`.
const neighbors = spot => LINKS.filter(l => l.includes(spot)).map(l => l[0] === spot ? l[1] : l[0]);
// Every spot, and how many moves apart any two are, worked out once by a "flood fill": start at one
// spot, step out to its neighbours, then theirs, counting the steps.
const SPOTS = [...new Set(LINKS.flat())];
const DIST = {};
for (const from of SPOTS) {
  DIST[from] = { [from]: 0 };
  let edge = [from];
  while (edge.length) {
    const next = [];
    for (const s of edge) for (const n of neighbors(s)) if (!(n in DIST[from])) { DIST[from][n] = DIST[from][s] + 1; next.push(n); }
    edge = next;
  }
}
// Grimm Foxy's long path to the right door (owner: "starts at the entrance and goes a long path").
const GRF_ROUTE = ['gate', 'c', 'd', 'crib', 'j', 'tractor', 'rout'];

// ---------- the office ----------
// The office is one wide room: the left wall (a window and the left door), the front (desk, monitor, fan)
// and the right wall (the right door and a window). You look around it with the mouse, like in
// Frickbears (on request); Shift turns you around to the back wall (the Jack in the Box). The `view` of a
// spot below says which of those four parts of the office it's in.
// Where a Plush Baby can pop up (owner: "any door, window, in the back, on or under the desk"), which way
// you have to face to see it, and which speaker its giggle comes from.
const PLB_SPOTS = [
  { id: 'doorL', view: 'left', pan: -0.8 }, { id: 'winL', view: 'left', pan: -0.6 },
  { id: 'doorR', view: 'right', pan: 0.8 }, { id: 'winR', view: 'right', pan: 0.6 },
  { id: 'back', view: 'back', pan: 0 }, { id: 'desk', view: 'front', pan: -0.2 }, { id: 'under', view: 'front', pan: 0.1 },
];
// The posters Vampire Helpy can turn up on (owner: "one of the posters throughout your office").
const POSTERS = [
  { id: 'frontL', view: 'front', pan: -0.5 }, { id: 'frontR', view: 'front', pan: 0.5 },
  { id: 'left', view: 'left', pan: -0.8 }, { id: 'right', view: 'right', pan: 0.8 }, { id: 'back', view: 'back', pan: 0 },
];

// ---------- the characters ----------
// Every character has:
//   id      a short code used everywhere in the code (its color --c-grf in style.css, its face in ICONS)
//   name    its full name
//   where   where it gets you, shown on the custom night screen
//   desc    how it works, in one or two sentences (the owner's rules)
//   how     what the game over screen says when it gets you (the two that never kill have none)
//   inside  true for the ones who start in the maze or the office; everyone else comes in through the
//           entrance at the time on Devil Freddy's schedule (owner)
// They're in the order they join the nights, which is also the order of the custom night cards.
const JIB = {
  id: 'jib', name: 'Jack in the Box', where: 'BEHIND YOU', inside: true,
  desc: 'Sits in his box at the back of your office. Turn around (Shift) and hold Wind to keep him wound, or he pops out.',
  how: 'popped out of his box',
};
const GRF = {
  id: 'grf', name: 'Grimm Foxy', where: 'THE RIGHT DOOR',
  desc: 'Comes in at the entrance and takes the long way round to your RIGHT door. He moves faster while you\'re not watching him on the cameras. When he runs at the door, shut it.',
  how: 'ran in through the right door',
};
const PLB = {
  id: 'plb', name: 'Plush Babies', where: 'ANYWHERE',
  desc: 'Pop up at a door, a window, behind you, on your desk or under it, with a giggle. Find them and shine the light on them to make them go away.',
  how: 'were never found',
};
const JOB = {
  id: 'job', name: 'Jack-O Bonnie', where: 'EITHER DOOR',
  desc: 'Walks up to one of your doors and makes the office hotter while it\'s open. Close the door he\'s at to make him go away.',
  how: 'cooked the office until you passed out',
};
const VHP = {
  id: 'vhp', name: 'Vampire Helpy', where: 'THE POSTERS',
  desc: 'Sometimes turns up on one of the posters around your office (front, sides or back) with a squeak. Click him to make him disappear.',
  how: 'jumped out of a poster',
};
const PKB = {
  id: 'pkb', name: 'Pumpkin Bonnie', where: 'THE EDGE OF THE MAZE', inside: true,
  desc: 'A Bonnie with a pumpkin head and a bone guitar, hiding in a pumpkin on one of the edge cameras (CAM 2, 3, 5 or 7). The pumpkin moves to another one now and then. Shine the light on it to keep him in.',
  how: 'burst out of his pumpkin',
};
const DRB = {
  id: 'drb', name: 'Dreadbear', where: 'EITHER DOOR',
  desc: 'Stomps through the maze to one of your doors, faster the more noise you make. Shut that door when he gets there.',
  how: 'stomped in through the door',
};
const SPB = {
  id: 'spb', name: 'Scrap Plushbabies', where: 'EITHER DOOR',
  desc: 'Pile up at your open doors, one at a time. Close the door on them before too many arrive, but every close costs 3% power however many there are, so let them pile up a bit.',
  how: 'piled in through the door',
};
const DKF = {
  id: 'dkf', name: 'Drawkill Freddy', where: 'EITHER SIDE',
  desc: 'Starts charging up on one side of the office (you hear it build up). When he charges, the door on that side must be shut.',
  how: 'charged right through the door',
};
const CTC = {
  id: 'ctc', name: 'Catrina Toy Chica', where: 'THE MAZE',
  desc: 'Wanders the maze, heading toward noise. When she\'s right outside a door (a guitar strum), keep quiet: doors don\'t stop her, and closing one makes noise too.',
  how: 'heard you',
};
const MPB = {
  id: 'mpb', name: 'Masked Plush Babies', where: 'THE CAMERAS', inside: true,
  desc: 'Plush babies wearing masks sit all over the cameras. When one\'s eyes start glowing and it shakes (a rattle), find it and shine the light on it.',
  how: 'took off its mask',
};
const GIF = {
  id: 'gif', name: 'Golden Ignited Freddy', where: 'THE WINDOWS',
  desc: 'Appears at the left or right window with a low hum from that side. Turn to him and flash the light.',
  how: 'climbed in through the window',
};
const PGF = {
  id: 'pgf', name: 'Purple Grimm Foxy', where: 'THE WINDOWS',
  desc: 'Goes between your two doors. You can only see him through the windows (turn to them). If he\'s at a window, shut that door before he lunges, then he goes round to the other side.',
  how: 'lunged in through the door',
};
const HGT = {
  id: 'hgt', name: 'Hard Mode Glitchtrap', where: 'THE CAMERAS',
  desc: 'Sometimes switches the camera you\'re looking at to a different one. He never attacks, but you may end up looking at the wrong place.',
};
const GHP = {
  id: 'ghp', name: 'Glitchtrap Handpuppet', where: 'THE CAMERAS',
  desc: 'Once he\'s in, you can only flip the cameras up so many more times (the Camera button counts down). After that they\'re locked for the rest of the night.',
};
const BIT = {
  id: 'bit', name: '8-bit Grimm Foxy', where: 'YOUR SCREEN',
  desc: 'Sometimes charges at your screen with a chiptune. Flash the light to make him go away. The noisier the office, the more often he comes.',
  how: 'charged out of the screen',
};
// Devil Freddy has no level: he's not a threat (owner). He stands outside the entrance (CAM 1) holding
// the schedule of everyone coming in tonight.
const DEVIL = { id: 'dvf', name: 'Devil Freddy' };
// Passing out from the heat when Jack-O Bonnie isn't to blame.
const HEATSTROKE = { id: 'heat', name: 'The heat', how: 'made you pass out' };

// Everyone with a level, in the order of the custom night cards and of the levels list.
const SETUP = [JIB, GRF, PLB, JOB, VHP, PKB, DRB, SPB, DKF, CTC, MPB, GIF, PGF, HGT, GHP, BIT];

// lv({ grf: 10, plb: 5 }) turns a list of levels by id into the full list, with 0 for everyone else.
const lv = byId => SETUP.map(c => byId[c.id] || 0);
const everyone = level => lv(Object.fromEntries(SETUP.map(c => [c.id, level])));

// ---------- the nights ----------
// The owner asked Claude to make up the order (2026-12-30). Each night brings in one or two new things to
// do: Night 1 winding, a door, the light and turning around; Night 2 the heat, clicking posters and
// shining the cameras; Night 3 noise and power; Night 4 the windows and keeping quiet; Night 5 the
// camera tricksters; Night 6 everyone. The levels are first guesses, rising a little every night.
const NIGHTS = [
  { n: 1, levels: lv({ jib: 4, grf: 5, plb: 5 }) },
  { n: 2, levels: lv({ jib: 5, grf: 6, plb: 6, job: 4, vhp: 4, pkb: 4 }) },
  { n: 3, levels: lv({ jib: 6, grf: 7, plb: 7, job: 5, vhp: 5, pkb: 5, drb: 4, spb: 4, dkf: 4 }) },
  { n: 4, levels: lv({ jib: 7, grf: 8, plb: 7, job: 6, vhp: 6, pkb: 6, drb: 5, spb: 5, dkf: 5, ctc: 4, mpb: 4, gif: 4, pgf: 4 }) },
  { n: 5, levels: lv({ jib: 8, grf: 9, plb: 8, job: 7, vhp: 7, pkb: 7, drb: 6, spb: 6, dkf: 6, ctc: 5, mpb: 5, gif: 5, pgf: 5, hgt: 4, ghp: 4, bit: 4 }) },
  { n: 6, levels: lv({ jib: 10, grf: 10, plb: 10, job: 9, vhp: 9, pkb: 9, drb: 8, spb: 8, dkf: 8, ctc: 7, mpb: 7, gif: 7, pgf: 7, hgt: 6, ghp: 6, bit: 6 }) },
];
// Who is new on night number n (on Night 1, everyone), and who left since the night before.
const newOn = n => SETUP.filter((c, i) => NIGHTS[n - 1].levels[i] > 0 && (n === 1 || NIGHTS[n - 2].levels[i] === 0));
const goneOn = n => n === 1 ? [] : SETUP.filter((c, i) => NIGHTS[n - 1].levels[i] === 0 && NIGHTS[n - 2].levels[i] > 0);
// A one-line tip for each new character, shown on the night card when they first appear.
const TIPS = {
  jib: 'turn around (Shift), hold Wind (W)', grf: 'shut the RIGHT door when he runs; watch him to slow him',
  plb: 'find it, shine the light (F)', job: 'close the door he\'s at; the fan (X) cools you',
  vhp: 'click him on the poster', pkb: 'shine his pumpkin on the edge cameras', drb: 'shut his door; noise speeds him up',
  spb: 'close the door on the pile (costs 3%)', dkf: 'shut the door on the side he charges from',
  ctc: 'outside a door? keep QUIET', mpb: 'glowing on a camera? shine it', gif: 'at a window? flash him',
  pgf: 'check the windows, shut that door', hgt: 'he changes your camera', ghp: 'only so many camera flips left',
  bit: 'flash the light',
};

// ---------- challenges ----------
// Ready-made custom nights: one click sets every level. Surviving a night set up EXACTLY like one earns it a ✓.
//   v      its version. RAISE IT whenever an update makes that challenge harder (by itself, or because
//          a character in it got stronger): the ✓ is saved as "name v1", so a new version needs
//          beating again. Only raise the ones a change actually affects.
// Like the other expanded games (the owner's rule for this series), they range from about as hard as
// Night 4 to harder than Night 6: each themed one pushes its theme high with a crowd behind it.
// The list is in rough order of difficulty, easiest first, and All 20 must stay last (the maximum).
// No two challenges may have exactly the same levels, or the second could never be matched.
// History: every challenge went to v2 on 2026-12-31, when the office became one wide room you look around
// with the mouse and the flashlight started needing aiming (both take a little longer than before).
const PRESETS = [
  { name: 'Back to work', v: 2, levels: lv({ jib: 8, grf: 8, plb: 8, job: 7, vhp: 7, pkb: 7, drb: 6, spb: 6, dkf: 6, ctc: 5, mpb: 5, gif: 5, pgf: 5 }) },
  { name: 'Door duty', v: 2, levels: lv({ grf: 15, drb: 15, job: 14, spb: 14, dkf: 14, pgf: 12, jib: 8, plb: 8 }) },
  { name: 'Window shopping', v: 2, levels: lv({ gif: 16, pgf: 16, dkf: 14, ctc: 12, plb: 10, jib: 8, grf: 8 }) },
  { name: 'Plush pile', v: 2, levels: lv({ plb: 16, spb: 16, mpb: 16, jib: 10, vhp: 10, grf: 8, pkb: 8 }) },
  { name: 'Quiet please', v: 2, levels: lv({ ctc: 16, drb: 16, bit: 15, job: 12, jib: 10, grf: 8, plb: 8 }) },
  { name: 'Pumpkin patch', v: 2, levels: lv({ pkb: 16, mpb: 15, ghp: 12, hgt: 12, grf: 10, jib: 8, vhp: 8 }) },
  { name: 'Glitched', v: 2, levels: lv({ hgt: 16, ghp: 15, bit: 15, vhp: 14, pkb: 10, mpb: 10, jib: 8, grf: 8 }) },
  { name: 'Fox hunt', v: 2, levels: lv({ grf: 18, pgf: 18, bit: 18, gif: 12, drb: 10, jib: 8, plb: 8 }) },
  { name: 'Everyone at 10', v: 2, levels: everyone(10) },
  { name: 'Night 7', v: 2, levels: lv({ jib: 13, grf: 13, plb: 13, job: 12, vhp: 12, pkb: 12, drb: 12, spb: 12, dkf: 12, ctc: 11, mpb: 11, gif: 11, pgf: 11, hgt: 10, ghp: 10, bit: 10 }) },
  { name: 'Everyone at 15', v: 2, levels: everyone(15) },
  { name: 'All 20', v: 2, levels: everyone(20) },
];

// One line of flavour text per challenge, shown under the list when it's picked.
const FLAVOR = {
  'Back to work': 'About as busy as Thursday. The corn is taller than you remember.',
  'Door duty': 'Everyone wants to come in. Nobody knocks.',
  'Window shopping': 'Don\'t look out the window. Actually, do.',
  'Plush pile': 'So soft. So many. So many eyes.',
  'Quiet please': 'Shhh. She can hear you breathing.',
  'Pumpkin patch': 'Keep the light on the pumpkin. And on the other pumpkin.',
  'Glitched': 'The cameras are lying to you.',
  'Fox hunt': 'Three foxes, and none of them are friendly.',
  'Everyone at 10': 'About as bad as Saturday.',
  'Night 7': 'Saturday, but worse. There\'s always a Night 7.',
  'Everyone at 15': 'Nobody is taking it easy now.',
  'All 20': 'Everyone, at their worst. Good luck getting out of the maze.',
};

// The name a beaten challenge is saved under: its name plus its version, like "Door duty v1".
const clearKey = p => `${p.name} v${p.v || 1}`;

// The points a challenge is worth: all its levels added up.
const presetPoints = p => p.levels.reduce((total, level) => total + level, 0);
