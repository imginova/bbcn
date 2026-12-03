/* =====================================================================
   data.js: the WORLD. Rooms, cameras, the characters, the story nights
   and the ready-made challenges. Only descriptions here, no rules:
   game.js reads these to know where things are and what they're called.
   ===================================================================== */

// ---------- rooms and cameras ----------
// Each room has its camera number and the name shown on the feed.
const ROOMS = {
  stage:  { cam: 1, name: 'SHOW STAGE' },
  dining: { cam: 2, name: 'DINING AREA' },
  cove:   { cam: 3, name: 'PIRATE COVE' },
  whall:  { cam: 4, name: 'WEST HALL' },
  ehall:  { cam: 5, name: 'EAST HALL' },
  arcade: { cam: 6, name: 'ARCADE' },
  prize:  { cam: 7, name: 'PRIZE CORNER' },
};
// Which room each number key (1 to 7) opens.
const CAM_ORDER = ['stage', 'dining', 'cove', 'whall', 'ehall', 'arcade', 'prize'];

// ---------- the characters ----------
// Every character has:
//   id    a short code used everywhere in the code (for its color --c-fre in style.css, its face in
//         ICONS in art.js, and its voice lines: fre_kill1 and so on, see VOICE-SCRIPT.md)
//   name  its full name
//   where where it gets you, shown on the custom night screen
//   desc  how it works, in one or two sentences
// They're in the order of the roster, which is also the order of the custom night cards.
const FREDDY = {
  id: 'fre', name: 'Freddy', where: 'EITHER DOOR, THEN YOUR OFFICE',
  desc: 'Walks down either hall, laughing as he moves: the side of the laugh is the door he\'s going to, and the louder it is, the closer he is. A shut door only slows him down. Once he\'s in your office, put the mask on and keep it on until he leaves.',
  // The rooms he passes through on his way to each door (step 0, 1 and 2; step 3 is the doorway).
  routes: { L: ['stage', 'dining', 'whall'], R: ['stage', 'dining', 'ehall'] },
  how: 'got into your office',
};
const BONNIE = {
  id: 'bon', name: 'Bonnie', where: 'LEFT DOOR',
  desc: 'Walks down the west side to the left door. Shut it, and keep it shut until you hear him bonk off: he\'s stubborn, so that takes a few seconds. Open it too soon and he\'s still there.',
  // The last step is the doorway he ends up at. He used to go through the arcade (CAM 6) too; on request
  // (2026-12-02: "have left door animatronics not go to the arcade") he goes straight to the west hall.
  route: ['stage', 'dining', 'whall', 'L'],
};
const CHICA = {
  id: 'chi', name: 'Chica', where: 'RIGHT DOOR (MOSTLY)',
  desc: 'Walks down the east hall to the right door. Sometimes it\'s a fake-out: she crosses over to the west hall and comes to the LEFT door instead. Watch the cameras and listen to which side her steps come from.',
  // Her two ways in: the usual one, and the fake-out (CHICA_FAKE in config.js says how often).
  routes: { R: ['stage', 'dining', 'ehall', 'R'], L: ['stage', 'dining', 'ehall', 'whall', 'L'] },
};
const FOXY = {
  id: 'fox', name: 'Foxy', where: 'LEFT DOOR',
  desc: 'Gets ready in Pirate Cove (CAM 3), one stage at a time. Keep the flashlight on the cove to push him back one stage at a time. If he runs, shut the left door: his bang costs some power.',
};
const PUPPET = {
  id: 'pup', name: 'The Puppet', where: 'CAM 7',
  desc: 'Waits in the music box on CAM 7. One tap of Wind fills it all the way. When it gets low, a ♪! shows on the Camera button and on CAM 7\'s map button.',
  how: 'got out of the music box',
};


// ---------- the salvage locations' animatronics ----------
// Between the story nights you visit three wrecked locations and salvage animatronics there (salvage.js). Every one
// you salvage joins your nights from then on. Each has, on top of the fields above:
//   price  what it's worth when salvaged, in dollars (the owner's prices), spent in the Mendo shop
// Their rules are in threats.js, their drawings in art-salvage.js.

// New Freddy Fazbear's: the toys, built like Funko Snaps (the owner's direction), each a bit different.
const TOY_FREDDY = {
  id: 'tfr', name: 'Toy Freddy', where: 'ARCADE (CAM 6)', price: 20,
  desc: 'Sits in the arcade on CAM 6 with four games and a high score on each. Beat his high score on at least one game before 6 AM, or he gets you when the clock hits it.',
  how: 'was never beaten',
};
const TOY_BONNIE = {
  id: 'tbo', name: 'Toy Bonnie', where: 'THE VENTS', price: 7,
  desc: 'Crawls through the vents at a medium speed; the heater slows him down. Lure him away with sounds. If he reaches your office vent, put the mask on until he leaves.',
  how: 'climbed out of the vent',
};
const TOY_CHICA = {
  id: 'tch', name: 'Toy Chica', where: 'YOUR OFFICE', price: 13,
  desc: 'Every so often her toy cupcakes pop up around your office. Click every one of them before she comes looking for them.',
  how: 'came for her cupcakes',
};
const CUPCAKE_TOY = {
  id: 'cpt', name: 'Cupcake.toy', where: 'YOUR DESK', price: 3,
  desc: 'Sits on your desk and talks to you through the night, like a helpful (?) office assistant. Harmless. Probably.',
};
const BB = {
  id: 'bb', name: 'BB', where: 'THE VENTS', price: 8,
  desc: 'A little gremlin child. Crawls the vents slowly, and the heater hardly bothers him. When he pops out of your vent, put the mask on quickly, or he might get you, or just run off with your flashlight for a couple of hours.',
  how: 'got out of the vent',
};
const MANGLE = {
  id: 'mng', name: 'Mangle', where: 'ANY CAMERA, THEN YOUR OFFICE', price: 12,   // the owner gave no price: $12 is Claude's
  desc: 'Turns up on one of the cameras and heads for your office fast. Find her and use the controlled shock on her camera.',
  how: 'crawled into your office',
};

// Circus Baby's Entertainment and Rentals.
const CIRCUS_BABY = {
  id: 'bab', name: 'Circus Baby', where: 'WEST HALL (CAM 4)', price: 8,
  desc: 'Comes down the west hall toward your office in three steps (soft beeps as she moves). Use the controlled shock on CAM 4 to send her back a step. After the third step, her next one is into your office.',
  how: 'came out of the west hall',
};
const FUNTIME_FREDDY = {
  id: 'ffr', name: 'Funtime Freddy', where: 'EITHER DOOR', price: 20,
  desc: 'Moves between the two halls and talks (read his words at the top of the screen). "Bon-Bon, go get \'em!" means Bon-Bon is coming to the door on HIS side; "Let\'s give \'em a surprise!" means the OTHER door. Shut it in time.',
  how: 'sent Bon-Bon',
};
const BALLORA = {
  id: 'bal', name: 'Ballora', where: 'EITHER DOOR', price: 10,
  desc: 'Dances toward one of your doors to a music box song that comes from her side and gets louder as she gets closer. Shut that door before she gets there.',
};
const FUNTIME_FOXY = {
  id: 'ffx', name: 'Funtime Foxy', where: 'LEFT DOOR', price: 17,
  desc: 'A SHOWTIME countdown on your desk. When it hits 0, the left door had better be shut. There is no other warning.',
};
const LOLBIT = {
  id: 'lol', name: 'Lolbit', where: 'YOUR SCREEN', price: 10,
  desc: 'Pops up over part of your screen, and you can\'t click anything under it until you type L, O, L.',
};
const BONNET = {
  id: 'bnt', name: 'Bonnet', where: 'ACROSS YOUR OFFICE', price: 10,
  desc: 'Small and quick-ish: walks across your office. If she makes it to the other side, she gets you. Click her nose to send her back, but she dodges the mouse.',
  how: 'made it across your office',
};

// Freddy Fazbear's Pizza: the withered band and friends.
const WITHERED_FREDDY = {
  id: 'wfr', name: 'Withered Freddy', where: 'EITHER DOOR', price: 22,
  desc: 'Paces between your two doors (only his footsteps give him away). When he tries to get in, the door on his side must be shut.',
};
const WITHERED_BONNIE = {
  id: 'wbo', name: 'Withered Bonnie', where: 'YOUR OFFICE', price: 10,
  desc: 'Turns up in your office when his timer runs out. Having the monitor up doesn\'t slow the timer, but he can\'t come in until you put it down. Then put the mask on until he leaves.',
  how: 'was in your office',
};
const WITHERED_CHICA = {
  id: 'wch', name: 'Withered Chica', where: 'THE VENTS', price: 8,
  desc: 'Tries to crawl through the vents but gets stuck, and while she\'s stuck the fan doesn\'t work. Click her vent on the vent map to set her free. She never attacks.',
};
const WITHERED_FOXY = {
  id: 'wfx', name: 'Withered Foxy', where: 'THE VENTS', price: 9,
  desc: 'Races through the vents very fast. When he gets to your office there\'s a sound: put the mask on until he makes another sound and leaves. Audio lures stall him really well.',
  how: 'came out of the vent',
};
const ENDO = {
  id: 'end', name: 'Endo-01', where: 'EITHER DOOR', price: 11,
  desc: 'Slowly walks to one of your doors, faster while you watch him on camera. When you see him in the doorway, shut that door.',
};
const GOLDEN_FREDDY = {
  id: 'gfr', name: 'Golden Freddy', where: 'YOUR OFFICE', price: 5,
  desc: 'Sometimes he\'s sitting in your office when you put the monitor down. Put the mask on, fast.',
  how: 'was sitting in your office',
};

// Everything with a level, in the order of the saved `levels` list.
// NEW CHARACTERS GO AT THE END, so levels saved by older versions still line up.
const SETUP = [FREDDY, BONNIE, CHICA, FOXY, PUPPET,
  TOY_FREDDY, TOY_BONNIE, TOY_CHICA, CUPCAKE_TOY, BB, MANGLE,
  CIRCUS_BABY, FUNTIME_FREDDY, BALLORA, FUNTIME_FOXY, LOLBIT, BONNET,
  WITHERED_FREDDY, WITHERED_BONNIE, WITHERED_CHICA, WITHERED_FOXY, ENDO, GOLDEN_FREDDY];
// The band: the five who are there every night (the story nights only ever use them).
const BAND = [FREDDY, BONNIE, CHICA, FOXY, PUPPET];
// Look a character up by its id: byId.tfr is TOY_FREDDY.
const byId = Object.fromEntries(SETUP.map(c => [c.id, c]));

// The salvage locations (on request, 2026-12-02), visited in a random order between the story nights (after
// Nights 1, 2 and 3; at first they all came after Night 5). Each is also
// a group on the title and the custom night screen.
const LOCATIONS = [
  { id: 'toys', name: 'New Freddy Fazbear\'s', members: [TOY_FREDDY, TOY_BONNIE, TOY_CHICA, CUPCAKE_TOY, BB, MANGLE] },
  { id: 'circus', name: 'Circus Baby\'s Entertainment and Rentals', members: [CIRCUS_BABY, FUNTIME_FREDDY, BALLORA, FUNTIME_FOXY, LOLBIT, BONNET] },
  { id: 'pizza', name: 'Freddy Fazbear\'s Pizza', members: [WITHERED_FREDDY, WITHERED_BONNIE, WITHERED_CHICA, WITHERED_FOXY, ENDO, GOLDEN_FREDDY] },
];

// The salvage text (on request: "add salvage text"): shown on the walk screen when your flashlight finds
// an animatronic, like the notes in FNAF 6's salvage. The owner asked for their personalities to come
// from their recorded kill lines; Claude can't hear recordings, so for now these are guesses from the
// owner's designs ("guess for now"), to be rewritten once the owner types the lines out.
const SALVAGE_TEXT = {
  tfr: 'A sticky note on his chest: "TF - #1 ON EVERY CABINET. FOREVER." His hand is still on a joystick.',
  tbo: 'Shiny, blue and very pleased with himself. A tiny mirror is taped inside his guitar case.',
  tch: 'Clutching a toy cupcake so tight her fingers creak. The bib says LET\'S PARTY; the look says DON\'T TOUCH IT.',
  cpt: 'A little cupcake toy with a speaker inside. The label: "Your helpful desk buddy! Always listening!"',
  bb: 'Small, grinning, and still holding a balloon. There\'s a flashlight battery in his pocket that isn\'t his.',
  mng: 'A heap of white and pink parts, and two heads. A radio somewhere inside is still playing static.',
  bab: 'Calm and quiet, hands folded. Her face plates are shut. A tag reads: "Please be gentle. She is kind."',
  ffr: 'Bon-Bon is still on his hand, smiling. Funtime Freddy\'s mic is switched on. Nobody switched it on.',
  bal: 'Frozen mid-twirl, arms up, eyes closed. Somewhere very faint, a music box is playing.',
  ffx: 'A showman\'s pose and a stopwatch built into the chest, still counting down from something.',
  lol: 'Small, round, and smug. Her screen says "lol". Then it says it again.',
  bnt: 'Tiny, pink and very quick-looking. Her nose looks extremely boopable. She knows it.',
  wfr: 'Torn suit, heavy and slow. His top hat is still on. Footprints lead from both doors to here.',
  wbo: 'No face: just a jaw and a nest of wires. One wire is still twitching.',
  wch: 'Wedged in the doorway, jaw hanging open. She clearly didn\'t fit. The fan behind her is bent.',
  wfx: 'Torn sail, sharp hook, and dust on everything but his feet. He has been running somewhere.',
  end: 'A bare endoskeleton, standing very still. Its head is turned toward you. Wasn\'t it facing the wall?',
  gfr: 'An empty gold suit slumped against the wall. When you look back, it\'s still slumped. Probably.',
};

// The groups the characters belong to, shown as a heading over their faces on the title and over
// their cards on the custom night screen. "In this building since day 1" is the owner's name for the
// band (not a tagline for the game); the others are the salvage locations.
const GROUPS = [
  { name: 'In this building since day 1', members: BAND },
  ...LOCATIONS.map(l => ({ name: l.name, members: l.members })),
];

// lv({ fre: 10, bon: 5 }) turns a list of levels by id into the full list, with 0 for everyone else.
const lv = levelsById => SETUP.map(c => levelsById[c.id] || 0);
// The same level for everyone in a list (all of SETUP if no list is given).
const everyone = (level, who = SETUP) => lv(Object.fromEntries(who.map(c => [c.id, level])));

// ---------- difficulty ----------
// Picked on the title screen (on request: "3 difficulties that change animatronic levels and how many
// salvages are needed"). `mul` multiplies every level on the story nights (not the custom
// night, where you set the levels yourself); `quota` is how many animatronics you must salvage at each
// location before you can leave (the owner's numbers: 1, 2 and 3).
const DIFFICULTIES = [
  { id: 'easy', name: 'Easy', mul: 0.75, quota: 1 },
  { id: 'normal', name: 'Normal', mul: 1, quota: 2 },
  { id: 'hard', name: 'Hard', mul: 1.3, quota: 3 },
];

// ---------- the story: Nights 1 to 5 ----------
// Played in order. Each night sets everyone's level (like a challenge you can't change). There are no
// phone calls (the owner took them out: players know how this works). Between Nights 1 to 4 come the salvage
// locations (salvage.js).
//   levels  everyone's level at 12 AM
//   wake    level changes during the night, by hour: { 2: { fox: 1 } } means "at 2 AM Foxy goes to
//           level 1". Like FNAF, the night gets busier as it goes. The owner asked for every character
//           to be active on Night 1, at least by the end of it, so the ones that start at 0 wake up later.
// EVERYONE GOES UP EVERY NIGHT (on request, 2026-12-03: "make sure animatronic ai goes up every night"):
// each character starts a night higher than they finished the night before, on every difficulty. Easy
// multiplies levels by 0.75 and rounds (scaleLevel in salvage.js), which can turn a rise of 1 into no
// rise at all (2 and 3 both become 2), so the steps here are big enough to survive that. If you change
// these numbers, check all three difficulties. (Salvaged animatronics go up by SALVAGE_RISE each night.)
const NIGHTS = [
  { levels: lv({ bon: 2, chi: 2, pup: 1 }),                    // Night 1: Bonnie, Chica and the music box...
    wake: { 2: { fox: 1 }, 3: { fre: 2, bon: 3, chi: 3 }, 4: { pup: 2, fox: 2 }, 5: { fre: 3 } } },   // ...then Foxy, then Freddy
  { levels: lv({ fre: 4, bon: 4, chi: 4, fox: 4, pup: 4 }),    // Night 2: everyone from the start...
    wake: { 4: { fre: 5, bon: 5, chi: 5, fox: 5 } } },         // ...and busier from 4 AM
  { levels: lv({ fre: 6, bon: 7, chi: 7, fox: 6, pup: 6 }) },  // Night 3
  { levels: lv({ fre: 8, bon: 9, chi: 9, fox: 8, pup: 8 }) },  // Night 4
  { levels: lv({ fre: 10, bon: 12, chi: 12, fox: 11, pup: 10 }) },   // Night 5
];

// ---------- challenges (custom night) ----------
// Ready-made nights: one click sets every level. Surviving a night set up EXACTLY like one earns it a ✓.
//   v      its version. RAISE IT whenever an update makes that challenge harder (by itself, or because
//          a character in it got stronger): the ✓ is saved as "name v1", so a new version needs
//          beating again. Only raise the ones a change actually affects.
// The custom night opens after Night 5, so on request ("make the custom night challenges be generally
// harder than the main game because it is for after you beat the game") every challenge is harder than
// Night 5. That made Warm-up, Band practice, Pirate's life, Bear hug and the Everyone ones v2; 5/20 (the
// band at 20) didn't change, so it kept v1 and its ✓.
// The list is in rough order of difficulty, easiest first, and All 20 must stay last (the maximum).
// No two challenges may have exactly the same levels, or the second could never be matched.
const PRESETS = [
  { name: 'Warm-up', v: 2, levels: everyone(12, BAND) },
  { name: 'Band practice', v: 2, levels: lv({ fre: 10, bon: 18, chi: 18 }) },
  { name: 'Pirate\'s life', v: 2, levels: lv({ fox: 16, pup: 14, mng: 12, ffx: 12, wfx: 12 }) },
  { name: 'Bear hug', v: 2, levels: lv({ fre: 18, tfr: 12, ffr: 12, wfr: 12, gfr: 12 }) },
  { name: 'New & improved', v: 1, levels: everyone(12, LOCATIONS[0].members) },
  { name: 'Under the big top', v: 1, levels: everyone(12, LOCATIONS[1].members) },
  { name: 'Back to basics', v: 1, levels: everyone(12, LOCATIONS[2].members) },
  { name: 'Vent party', v: 1, levels: lv({ tbo: 15, bb: 15, wch: 15, wfx: 15 }) },
  { name: '5/20', v: 1, levels: everyone(20, BAND) },
  { name: 'Everyone at 10', v: 2, levels: everyone(10) },
  { name: 'Everyone at 15', v: 2, levels: everyone(15) },
  { name: 'All 20', v: 1, levels: everyone(20) },
];

// One line of flavour text per challenge, shown under the list when it's picked.
const FLAVOR = {
  'Warm-up': 'The whole band, wide awake. You beat the week; this is the warm-up now.',
  'Band practice': 'Two band members, two doors, one of them lying about which. Freddy\'s listening in.',
  'Pirate\'s life': 'Every fox in the building, and the box still needs winding.',
  'Bear hug': 'Five bears. Not one of them is cuddly.',
  'New & improved': 'Shiny, new and very, very friendly.',
  'Under the big top': 'Showtime, every time.',
  'Back to basics': 'The old crew, and they\'ve seen better days.',
  'Vent party': 'Keep the heater warm and your mask close.',
  '5/20': 'The band, at their worst. GG.',
  'Everyone at 10': 'Every single one of them, half awake.',
  'Everyone at 15': 'Nobody is taking it easy now.',
  'All 20': 'All twenty-three. Good luck.',
};

// The name a beaten challenge is saved under: its name plus its version, like "Warm-up v1".
const clearKey = p => `${p.name} v${p.v || 1}`;

// The points a challenge is worth: all its levels added up.
const presetPoints = p => p.levels.reduce((total, level) => total + level, 0);
