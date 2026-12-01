/* =====================================================================
   data.js: the WORLD. Rooms, cameras, the characters, the story nights,
   the phone calls and the ready-made challenges. Only descriptions
   here, no rules: game.js reads these to know where things are and
   what they're called.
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
  route: ['stage', 'dining', 'arcade', 'whall', 'L'],   // the last step is the doorway he ends up at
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

// Everything with a level, in the order of the saved `levels` list.
// NEW CHARACTERS GO AT THE END, so levels saved by older versions still line up.
const SETUP = [FREDDY, BONNIE, CHICA, FOXY, PUPPET];

// lv({ fre: 10, bon: 5 }) turns a list of levels by id into the full list, with 0 for everyone else.
const lv = byId => SETUP.map(c => byId[c.id] || 0);
const everyone = level => lv(Object.fromEntries(SETUP.map(c => [c.id, level])));

// ---------- the story: Nights 1 to 5 ----------
// Played in order. Each night sets everyone's level (like a challenge you can't change) and starts
// with a phone call that explains what's new. After Night 5 come the salvage locations (on their way).
const NIGHTS = [
  lv({ bon: 2, chi: 2, pup: 1 }),                              // Night 1: Bonnie, Chica and the music box
  lv({ bon: 4, chi: 4, fox: 3, pup: 3 }),                      // Night 2: Foxy wakes up
  lv({ fre: 3, bon: 6, chi: 6, fox: 5, pup: 5 }),              // Night 3: Freddy joins in
  lv({ fre: 6, bon: 9, chi: 9, fox: 8, pup: 7 }),              // Night 4
  lv({ fre: 10, bon: 12, chi: 12, fox: 11, pup: 10 }),         // Night 5
];

// The phone call at the start of each night. Each call is a list of lines, shown one at a time as
// subtitles. If its recording exists (call_night1, call_night2... in voice/, see VOICE-SCRIPT.md), it
// plays too, and the lines are spread over its length. Without one, each line stays up long enough
// to read.
const CALLS = [
  [
    'Hey hey! Welcome to your first night. Yeah, this building has been here since day one.',
    'The band still walks around at night. Totally normal. Probably a gamer thing.',
    'Bonnie likes the left door. Shut it and KEEP it shut until you hear him bonk off. He\'s stubborn.',
    'Chica goes for the right door... usually. Sometimes she cuts across to the left. Watch the cams.',
    'Oh, and the music box on CAM 7. Tap Wind now and then. Trust me on that one.',
    'Doors, cams and the flashlight all eat power, so don\'t go crazy. Good luck, gamer!',
  ],
  [
    'Hey, you made it! Night two. Easy mode is over.',
    'Foxy is awake now. He\'s in Pirate Cove, CAM 3. Shine your flashlight on the curtain to push him back.',
    'If he makes a run for it, slam the left door. He\'ll bang on it, and that costs power.',
    'Keep winding that music box. I can\'t stress that enough.',
    'Alright, I\'m gonna go play some ranked. Later!',
  ],
  [
    'Night three! Okay, the big guy is up. Freddy.',
    'Listen for the laugh. It comes from the side he\'s heading to, and it gets louder as he gets closer.',
    'Here\'s the thing: the door doesn\'t stop him. It just slows him down. He WILL get in.',
    'When he\'s in the office, put the mask on and keep it on till he leaves. Don\'t ask me why that works.',
    'Anyway. GG, see you tomorrow. Hopefully.',
  ],
  [
    'Uh, hey. Night four. They\'ve been really... active lately.',
    'Quick tips: Bonnie needs the door shut longer than you think. Chica fakes left. Foxy hates the light.',
    'And Freddy? Shut the door to buy time, then mask up. Don\'t panic.',
    'If I don\'t call tomorrow... it\'s probably just lag.',
  ],
  [
    '...Hello? Hello hello? Final night.',
    'No tips tonight. You know the controls. You\'ve got the skills.',
    'Just survive till six. For the high score.',
    '...Is that a laugh I hear on my end? Uh. Gotta go!',
  ],
];

// ---------- challenges (custom night) ----------
// Ready-made nights: one click sets every level. Surviving a night set up EXACTLY like one earns it a ✓.
//   v      its version. RAISE IT whenever an update makes that challenge harder (by itself, or because
//          a character in it got stronger): the ✓ is saved as "name v1", so a new version needs
//          beating again. Only raise the ones a change actually affects.
// The list is in rough order of difficulty, easiest first, and 5/20 must stay last (the maximum).
// No two challenges may have exactly the same levels, or the second could never be matched.
const PRESETS = [
  { name: 'Warm-up', v: 1, levels: lv({ bon: 3, chi: 3, pup: 3, fox: 2 }) },
  { name: 'Band practice', v: 1, levels: lv({ bon: 12, chi: 12 }) },
  { name: 'Pirate\'s life', v: 1, levels: lv({ fox: 18, pup: 12 }) },
  { name: 'Bear hug', v: 1, levels: lv({ fre: 16, bon: 6, chi: 6 }) },
  { name: 'Everyone at 10', v: 1, levels: everyone(10) },
  { name: 'Everyone at 15', v: 1, levels: everyone(15) },
  { name: '5/20', v: 1, levels: everyone(20) },
];

// One line of flavour text per challenge, shown under the list when it's picked.
const FLAVOR = {
  'Warm-up': 'A practice round. Close the doors, wind the box.',
  'Band practice': 'Two band members, two doors, one of them lying about which.',
  'Pirate\'s life': 'Keep the light on the cove and the box wound.',
  'Bear hug': 'The door only slows him down.',
  'Everyone at 10': 'The whole band, half awake.',
  'Everyone at 15': 'Nobody is taking it easy now.',
  '5/20': 'Everyone, at their worst. GG.',
};

// The name a beaten challenge is saved under: its name plus its version, like "Warm-up v1".
const clearKey = p => `${p.name} v${p.v || 1}`;

// The points a challenge is worth: all its levels added up.
const presetPoints = p => p.levels.reduce((total, level) => total + level, 0);
