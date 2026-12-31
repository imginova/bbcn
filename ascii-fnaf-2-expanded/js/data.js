/* =====================================================================
   data.js: the WORLD. Rooms, cameras, the vents, the characters, the
   nights and the ready-made challenges. Only descriptions here, no
   rules: game.js reads these to know where things are and what
   they're called.

   ASCII FNAF 2: Expanded is the second game's pizzeria with the
   owner's roster of 18: the toys, the withered ones, and a few more
   strange things, over six nights and a custom night.
   ===================================================================== */

// ---------- rooms and cameras ----------
// The second game's twelve cameras, numbered 1 to 12 (like FNAF 2, and like FNAF 1: Expanded's plain
// numbers). `key` is the key that opens it: 1 to 9, then 0 for CAM 10, - for CAM 11 and = for CAM 12.
// CAM 5 and CAM 6 aren't rooms: they show the two air vents as maps, with who is in each section.
const ROOMS = {
  party1:  { cam: 1,  key: '1', name: 'PARTY ROOM 1' },
  party2:  { cam: 2,  key: '2', name: 'PARTY ROOM 2' },
  party3:  { cam: 3,  key: '3', name: 'PARTY ROOM 3' },
  party4:  { cam: 4,  key: '4', name: 'PARTY ROOM 4' },
  ventL:   { cam: 5,  key: '5', name: 'LEFT AIR VENT' },
  ventR:   { cam: 6,  key: '6', name: 'RIGHT AIR VENT' },
  main:    { cam: 7,  key: '7', name: 'MAIN HALL' },
  parts:   { cam: 8,  key: '8', name: 'PARTS & SERVICE' },
  stage:   { cam: 9,  key: '9', name: 'SHOW STAGE' },
  game:    { cam: 10, key: '0', name: 'GAME AREA' },
  prize:   { cam: 11, key: '-', name: 'PRIZE CORNER' },
  kids:    { cam: 12, key: '=', name: "KID'S COVE" },
};
const CAM_ORDER = Object.keys(ROOMS);
// Which room a key opens: { '1': 'party1', ... }.
const KEY_ROOM = Object.fromEntries(CAM_ORDER.map(r => [ROOMS[r].key, r]));
// The two vent cameras, by side.
const VENT_CAM = { L: 'ventL', R: 'ventR' };
const isVentCam = room => room === 'ventL' || room === 'ventR';
// The rooms with a real picture (everything but the vent maps): where the audio lure works, and where
// Shadow BB can hide things.
const LURE_ROOMS = CAM_ORDER.filter(r => !isVentCam(r));

// How the rooms join up, for the withered ones who walk to you. 'hall' is the dark hallway right in
// front of your office (you see it from the office, no camera), and 'office' is you.
const LINKS = [
  ['stage', 'game'], ['game', 'kids'], ['game', 'prize'], ['game', 'main'], ['parts', 'main'],
  ['main', 'party3'], ['main', 'party4'], ['party3', 'party1'], ['party4', 'party2'],
  ['party1', 'hall'], ['party2', 'hall'], ['hall', 'office'],
];
// The rooms next to `room`.
const neighbors = room => LINKS.filter(l => l.includes(room)).map(l => l[0] === room ? l[1] : l[0]);
// How many moves apart two rooms are, worked out once for every pair by a "flood fill": start at one
// room, then step out to its neighbours, then theirs, counting the steps.
const WALK_ROOMS = [...LURE_ROOMS, 'hall', 'office'];
const DIST = {};
for (const from of WALK_ROOMS) {
  DIST[from] = { [from]: 0 };
  let edge = [from];
  while (edge.length) {
    const next = [];
    for (const r of edge) for (const n of neighbors(r)) if (!(n in DIST[from])) { DIST[from][n] = DIST[from][r] + 1; next.push(n); }
    edge = next;
  }
}

// ---------- the characters ----------
// Every character has:
//   id    a short code used everywhere in the code (for its color --c-tfr in style.css, and its face in ICONS in art.js)
//   name  its full name
//   where where it gets you, shown on the custom night screen
//   desc  how it works, in one or two sentences (the owner's rules)
//   how   what the game over screen says when it gets you
// They're in the order they join the nights, which is also the order of the custom night cards.
const TFREDDY = {
  id: 'tfr', name: 'Toy Freddy', where: 'THE HALLWAY',
  desc: 'Leaves the stage and turns up in the hallway. Shine a light down the hallway to see who it is, and put on the FREDDY mask until he leaves. The Bonnie mask does nothing.',
  how: 'came out of the hallway',
};
const TBONNIE = {
  id: 'tbn', name: 'Toy Bonnie', where: 'THE HALLWAY',
  desc: 'Leaves the stage and turns up in the hallway. Shine a light down the hallway to see who it is, and put on the BONNIE mask until he leaves. The Freddy mask does nothing.',
  how: 'came out of the hallway',
};
const PUPPET = {
  id: 'pup', name: 'The Puppet', where: 'THE PRIZE CORNER',
  desc: 'Waits in the music box in the prize corner (CAM 11). Hold Wind to keep it wound. It\'s more forgiving than usual: it unwinds slowly and winds fast.',
  how: 'got out of the music box',
};
const TCHICA = {
  id: 'tch', name: 'Toy Chica', where: 'EITHER VENT',
  desc: 'Crawls through one of the air vents (watch CAM 5 and 6). At the LEFT vent: shine its light and wear the FREDDY mask. At the RIGHT vent: shine its light and wear the BONNIE mask. You do have to shine the light.',
  how: 'climbed out of the vent',
};
const BB = {
  id: 'bb', name: 'Balloon Boy', where: 'UNDER THE DESK',
  desc: 'Hides under your desk with a giggle. Put on either mask until he leaves, or he takes your flashlight for a while.',
};
const WFREDDY = {
  id: 'wfr', name: 'Withered Freddy', where: 'THE HALLWAY',
  desc: 'Walks slowly from Parts & Service to your office. The audio lure (on the cameras) pulls him to its room, but only holds him a short time. Nothing else stops him: keep luring him away.',
  how: 'walked into your office',
};
const MANGLE = {
  id: 'mng', name: 'Mangle', where: 'EITHER VENT',
  desc: 'Crawls into one of the vents (they can\'t switch vents). When they reach the end, DON\'T shine that vent for more than a second, or they get in and hang from your ceiling until they get you. Leave them be and they crawl away with a clatter.',
  how: 'finally let go of the ceiling',
};
const WFOXY = {
  id: 'wfx', name: 'Withered Foxy', where: 'THE HALLWAY',
  desc: 'Appears at the far end of the hallway and comes closer a step at a time. Keep shining a light down the hallway to push him back.',
  how: 'ran out of the hallway',
};
const WCHICA = {
  id: 'wch', name: 'Withered Chica', where: 'THE HALLWAY',
  desc: 'Walks fast from Parts & Service to your office. The audio lure pulls her to its room and holds her a long time. Nothing else stops her: keep luring her away.',
  how: 'walked into your office',
};
const GTFREDDY = {
  id: 'gtf', name: 'Golden Toy Freddy', where: 'YOUR OFFICE',
  desc: 'Can be sitting in your office when you take a mask OFF (never twice in a row). Flip the camera up to make him go away.',
  how: 'was sitting in your office',
};
const ENDO = {
  id: 'en2', name: 'Endo-02', where: 'EITHER VENT',
  desc: 'Always somewhere in the vents, and the only one who can switch vents. Track them on CAM 5 and 6, and slide the vent cover over their vent when they try to get in. The cover only fits one vent at a time.',
  how: 'climbed out of the vent',
};
const JJ = {
  id: 'jj', name: 'JJ', where: 'UNDER THE DESK',
  desc: 'Hides under your desk. Shine the flashlight on her (aim it under the desk), or she takes both your masks for a while.',
};
const WBONNIE = {
  id: 'wbn', name: 'Withered Bonnie', where: 'YOUR OFFICE',
  desc: 'Appears in your office for a few seconds. DON\'T put on a mask while he\'s there, or he takes it for the rest of the night.',
};
const SFREDDY = {
  id: 'sfr', name: 'Shadow Freddy', where: 'YOUR OFFICE',
  desc: 'Appears somewhere in your office. Keep the flashlight on him until he fades.',
  how: 'faded into you',
};
const MMM = {
  id: 'mmm', name: 'Mini Music Man', where: 'THE CAMERAS',
  desc: 'Sometimes starts following you from camera to camera. While he follows you, DON\'T look at the vent cameras (CAM 5, 6) or the main hall (CAM 7), or he gets into your office. Go to the prize corner (CAM 11) to send him back.',
  how: 'followed you all the way home',
};
const SBB = {
  id: 'sbb', name: 'Shadow BB', where: 'THE CAMERAS',
  desc: 'Leaves something out of place on one of the cameras: a party hat in the wrong room, an endoskeleton where it shouldn\'t be... Find it and click it before he gets you.',
  how: 'was never found',
};
const WGFREDDY = {
  id: 'wgf', name: 'Withered Golden Freddy', where: 'YOUR OFFICE',
  desc: 'Can be sitting in your office when you flip the camera DOWN (never twice in a row). Put on a mask quickly, for a moment.',
  how: 'was sitting in your office',
};
const RWQ = {
  // RWQFSFASXC is Shadow Bonnie's official name (owner).
  id: 'rwq', name: 'RWQFSFASXC', where: 'YOUR OFFICE',
  desc: 'Shadow Bonnie, by his official name. Now and then he appears in your office: type his whole name, R-W-Q-F-S-F-A-S-X-C, before time runs out. A wrong letter starts you over.',
  how: 'was not typed in time',
};
// Everyone with a level, in the order of the custom night cards and of the levels list.
const SETUP = [TFREDDY, TBONNIE, PUPPET, TCHICA, BB, WFREDDY, MANGLE, WFOXY, WCHICA, GTFREDDY,
  ENDO, JJ, WBONNIE, SFREDDY, MMM, SBB, WGFREDDY, RWQ];

// lv({ tfr: 10, tbn: 5 }) turns a list of levels by id into the full list, with 0 for everyone else.
const lv = byId => SETUP.map(c => byId[c.id] || 0);
const everyone = level => lv(Object.fromEntries(SETUP.map(c => [c.id, level])));

// ---------- the nights ----------
// The owner asked Claude to make up the order (2026-12-30). Each night brings in one or two new tools:
// Night 1 the masks and the music box, Night 2 the vent lights and the audio lure, Night 3 Mangle's
// "don't shine", Night 4 the vent cover and aiming the flashlight, Night 5 the strange ones, Night 6
// everyone. The levels are first guesses, rising a little every night.
// Night 3 was eased on 2026-12-31 (on request: the owner got stuck on it). It had raised everyone from
// Night 2 by two levels AND brought in four new ones at 4. Now Night 2's six only go up by one, and the
// four new ones start low (2 or 3) so there's time to learn them. It was
// lv({ tfr: 8, tbn: 8, pup: 7, tch: 6, bb: 6, wfr: 6, mng: 4, wfx: 4, wch: 4, gtf: 4 }).
const NIGHTS = [
  { n: 1, levels: lv({ tfr: 5, tbn: 5, pup: 3 }) },
  { n: 2, levels: lv({ tfr: 6, tbn: 6, pup: 5, tch: 4, bb: 4, wfr: 4 }) },
  { n: 3, levels: lv({ tfr: 7, tbn: 7, pup: 6, tch: 5, bb: 5, wfr: 5, mng: 2, wfx: 3, wch: 2, gtf: 2 }) },
  { n: 4, levels: lv({ tfr: 9, tbn: 9, pup: 8, tch: 8, bb: 7, wfr: 7, mng: 6, wfx: 6, wch: 6, gtf: 6, en2: 4, jj: 4, wbn: 4, sfr: 4 }) },
  { n: 5, levels: lv({ tfr: 10, tbn: 10, pup: 9, tch: 9, bb: 8, wfr: 8, mng: 8, wfx: 8, wch: 8, gtf: 7, en2: 6, jj: 6, wbn: 6, sfr: 6, mmm: 4, sbb: 4, wgf: 4, rwq: 4 }) },
  { n: 6, levels: lv({ tfr: 12, tbn: 12, pup: 10, tch: 10, bb: 10, wfr: 10, mng: 10, wfx: 10, wch: 10, gtf: 8, en2: 8, jj: 8, wbn: 8, sfr: 8, mmm: 7, sbb: 7, wgf: 7, rwq: 7 }) },
];
// Who is new on night number n (on Night 1, everyone), and who left since the night before.
const newOn = n => SETUP.filter((c, i) => NIGHTS[n - 1].levels[i] > 0 && (n === 1 || NIGHTS[n - 2].levels[i] === 0));
const goneOn = n => n === 1 ? [] : SETUP.filter((c, i) => NIGHTS[n - 1].levels[i] === 0 && NIGHTS[n - 2].levels[i] > 0);
// A one-line tip for each new character, shown on the night card when they first appear.
const TIPS = {
  tfr: 'Freddy mask', tbn: 'Bonnie mask', pup: 'wind the box on CAM 11', tch: 'shine the vent, left = Freddy mask, right = Bonnie mask',
  bb: 'either mask', wfr: 'audio lure, short', mng: 'don\'t shine their vent', wfx: 'shine the hallway', wch: 'audio lure, long',
  gtf: 'mask off? camera up', en2: 'vent cover (Q / E)', jj: 'aim the flashlight under the desk', wbn: 'NO mask', sfr: 'aim the flashlight at him',
  mmm: 'following? go to CAM 11', sbb: 'click what\'s out of place', wgf: 'camera down? mask on', rwq: 'type his name',
};

// ---------- Shadow BB's out-of-place things ----------
// Which room it can be in (any camera with a picture), where in the picture, and what it looks like.
// (owner: "a party hat in the bathroom, endo in party room, random vent door in the middle of a vent")
const SBB_THINGS = [
  { room: 'party1', r: 9, c: 44, lines: [' .-. ', '(O O)', ' ### '], what: 'an endoskeleton head' },
  { room: 'party2', r: 4, c: 10, lines: ['[=#=]', '[=#=]'], what: 'a vent door on the wall' },
  { room: 'party3', r: 10, c: 30, lines: [' /\\ ', '/__\\'], what: 'a party hat on the floor' },
  { room: 'party4', r: 3, c: 46, lines: [' .-. ', '(O O)', ' ### '], what: 'an endoskeleton head' },
  { room: 'main', r: 9, c: 8, lines: [' /\\ ', '/__\\'], what: 'a party hat' },
  { room: 'parts', r: 2, c: 26, lines: [' ( ) ', '  |  '], what: 'a balloon' },
  { room: 'stage', r: 11, c: 50, lines: ['[=#=]', '[=#=]'], what: 'a vent door' },
  { room: 'game', r: 3, c: 6, lines: [' .-. ', '(O O)', ' ### '], what: 'an endoskeleton head' },
  { room: 'prize', r: 10, c: 6, lines: [' /\\ ', '/__\\'], what: 'a party hat' },
  { room: 'kids', r: 4, c: 44, lines: ['[=#=]', '[=#=]'], what: 'a vent door' },
];

// ---------- challenges ----------
// Ready-made custom nights: one click sets every level. Surviving a night set up EXACTLY like one earns it a ✓.
//   v      its version. RAISE IT whenever an update makes that challenge harder (by itself, or because
//          a character in it got stronger): the ✓ is saved as "name v1", so a new version needs
//          beating again. Only raise the ones a change actually affects.
// Like FNAF 1: Expanded's (the owner's rule for this series), they range from about as hard as Night 4
// to harder than Night 6: each themed one pushes its theme high with a crowd behind it.
// The list is in rough order of difficulty, easiest first, and All 20 must stay last (the maximum).
// No two challenges may have exactly the same levels, or the second could never be matched.
const PRESETS = [
  { name: 'Back to work', v: 1, levels: lv({ tfr: 10, tbn: 10, pup: 8, tch: 8, bb: 8, wfr: 8, mng: 6, wfx: 6, wch: 6, en2: 5, jj: 5 }) },
  { name: 'Toy box', v: 1, levels: lv({ tfr: 15, tbn: 15, tch: 15, bb: 12, jj: 12, mng: 10, pup: 8, gtf: 8 }) },
  { name: 'Out of order', v: 1, levels: lv({ wfr: 15, wch: 15, wfx: 15, wbn: 12, wgf: 10, pup: 8, tfr: 8, tbn: 8 }) },   // the withered ones
  { name: 'Ventilation', v: 1, levels: lv({ tch: 18, mng: 18, en2: 18, tfr: 8, tbn: 8, pup: 8, bb: 8, wfx: 6 }) },
  { name: 'Under the desk', v: 1, levels: lv({ bb: 18, jj: 18, wbn: 12, sfr: 12, tfr: 10, tbn: 10, pup: 8, wfr: 8 }) },
  { name: 'Golden hour', v: 1, levels: lv({ gtf: 18, wgf: 18, wbn: 12, tfr: 10, tbn: 10, tch: 8, pup: 8, wfx: 8 }) },
  { name: 'Mask swap', v: 1, levels: lv({ tfr: 18, tbn: 18, tch: 18, wbn: 15, bb: 10, gtf: 10, wgf: 10, jj: 8 }) },
  { name: 'Shadows', v: 1, levels: lv({ sfr: 18, sbb: 18, rwq: 15, mmm: 12, tfr: 10, tbn: 10, pup: 8, wfr: 8, wch: 8 }) },
  { name: 'Everyone at 10', v: 1, levels: everyone(10) },
  { name: 'Night 7', v: 1, levels: lv({ tfr: 14, tbn: 14, pup: 12, tch: 12, bb: 12, wfr: 12, mng: 12, wfx: 12, wch: 12, gtf: 10, en2: 10, jj: 10, wbn: 10, sfr: 10, mmm: 10, sbb: 10, wgf: 10, rwq: 10 }) },
  { name: 'Everyone at 15', v: 1, levels: everyone(15) },
  { name: 'All 20', v: 1, levels: everyone(20) },
];

// One line of flavour text per challenge, shown under the list when it's picked.
const FLAVOR = {
  'Back to work': 'About as busy as Thursday. You remember Thursday.',
  'Toy box': 'Shiny, new, and very interested in you.',
  'Out of order': 'They were supposed to be scrapped.',
  'Ventilation': 'Something is always crawling around up there.',
  'Under the desk': 'Don\'t look down. Actually, do look down.',
  'Golden hour': 'Was he there a second ago?',
  'Mask swap': 'Freddy, Bonnie, Freddy, nothing, Bonnie...',
  'Shadows': 'Some of these shouldn\'t exist at all.',
  'Everyone at 10': 'About as bad as Saturday.',
  'Night 7': 'Saturday, but worse. There\'s always a Night 7.',
  'Everyone at 15': 'Nobody is taking it easy now.',
  'All 20': 'Everyone, at their worst. Good luck.',
};

// The name a beaten challenge is saved under: its name plus its version, like "Toy box v1".
const clearKey = p => `${p.name} v${p.v || 1}`;

// The points a challenge is worth: all its levels added up.
const presetPoints = p => p.levels.reduce((total, level) => total + level, 0);
