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
  // Added 2026-12-15 (on request: "add a few more cameras so everyone doesn't have to start at the
  // stage"). Each is joined to the dining area, as far from your office as the stage, so the walks
  // that start here take as many steps as from the stage.
  backstage: { cam: 8, name: 'BACKSTAGE' },
  kitchen:   { cam: 9, name: 'KITCHEN' },
  party:     { cam: 10, name: 'PARTY ROOM' },
};
// Which room each number key opens: 1 to 9, then 0 for CAM 10.
const CAM_ORDER = ['stage', 'dining', 'cove', 'whall', 'ehall', 'arcade', 'prize', 'backstage', 'kitchen', 'party'];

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
  desc: 'Crawls through the vents at a medium speed. Lure him away with sounds, or turn the heater on to drive him back. If he reaches your office vent, put the mask on until he leaves.',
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
// What Cupcake.toy says when voices are switched off: the computer reads one of these out loud
// (text-to-speech, sfx.cupcakeTalk in sound.js) instead of playing the owner's recordings. On request,
// 2026-12-14 ("when you turn off voices .toy uses tts"). Written by Claude in the "helpful desk buddy"
// spirit, since Claude can't hear what the recordings say.
const CUPCAKE_LINES = [
  'Hi! I am your helpful desk buddy!',
  'Reminder: the doors use power. So does breathing. Just kidding!',
  'Have you tried turning the animatronics off and on again?',
  'I am always listening. Always.',
  'Fun fact: nobody has ever finished this shift. Good luck!',
  'Your posture is terrible. Also, something is in the hall.',
  'Would you like a cupcake? I am a cupcake. Never mind.',
  'Beep boop. Everything is fine.',
];
const BB = {
  id: 'bb', name: 'BB', where: 'THE VENTS', price: 8,
  desc: 'A little gremlin child. Crawls the vents slowly, and the heater drives him back. When he pops out of your vent, put the mask on quickly, or he might get you, or just run off with your flashlight for a couple of hours.',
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
  desc: 'Slowly walks to one of your doors, faster while you watch him on camera. His clanking comes from his side once he\'s in a hall, and a loud CLANG means he\'s in the doorway: shut that door.',
};
const GOLDEN_FREDDY = {
  id: 'gfr', name: 'Golden Freddy', where: 'YOUR OFFICE', price: 5,
  desc: 'Sometimes he\'s sitting in your office when you put the monitor down. Put the mask on, fast.',
  how: 'was sitting in your office',
};

// ---------- the second three locations (2026-12-14) ----------
// On request, in one message: Fazbear's Fright, Candy's Burgers and Fries and the Mega Pizzaplex, six
// animatronics each, with the owner's mechanics. Prices marked "Claude's" weren't given by the owner.
// Their rules are in threats2.js, their drawings in art-salvage2.js.

// Fazbear's Fright: the horror attraction, with its phantoms.
const SPRINGTRAP = {
  id: 'spr', name: 'Springtrap', where: 'ANY CAMERA, THEN YOUR OFFICE', price: 20,   // Claude's price
  desc: 'Creeps toward your office one room at a time: backstage, the dining area, then one of the halls. Find him on the cameras and use the controlled shock on his camera to send him back a room.',
  how: 'climbed out of the hall',
};
const SHADOW_FREDDY = {
  id: 'sfr', name: 'Shadow Freddy', where: 'YOUR OFFICE', price: 15,   // Claude's price
  desc: 'Sometimes he slumps in your office, and darkness creeps in from the edges of the view. Shine the flashlight on him to push the darkness back until he fades. If it covers everything, he gets you.',
  how: 'swallowed you in the dark',
};
const PHANTOM_CHICA = {
  id: 'pch', name: 'Phantom Chica', where: 'YOUR OFFICE', price: 10,   // Claude's price
  desc: 'When you put the monitor down she may be standing in your office, with 1 to 3 shadow cupcakes hidden around it. Click them all in time. If you don\'t, she jumps at you: you lose 10% power and the fan breaks for a while.',
};
const JJ = {
  id: 'jj', name: 'JJ', where: 'UNDER YOUR DESK', price: 6,   // Claude's price
  desc: 'Sometimes hides under your desk (look for her eyes). Click her before she gets bored, or she jams both doors open for a while.',
};
const PHANTOM_FOXY = {
  id: 'pfx', name: 'Phantom Foxy', where: 'EITHER DOOR', price: 12,   // Claude's price
  desc: 'You\'ll hear him running. He shows up rushing in a doorway, and a shut door won\'t stop him. Shine the flashlight into that doorway until he\'s gone, before the running stops. If he gets you, the cameras go down for a while and you lose 7% power.',
};
const NEDD_BEAR = {
  id: 'ned', name: 'Nedd Bear', where: 'THE VENTS', price: 8,   // Claude's price
  desc: 'Races through the vents, and the mask does nothing against him. But he can\'t resist an audio lure: keep pulling him away from your vent with sounds.',
  how: 'came out of the vent',
};

// Candy's Burgers and Fries: a diner full of robot cats (and friends).
const CANDY = {
  id: 'cdy', name: 'Candy', where: 'YOUR OFFICE', price: 15,   // Claude's price
  desc: 'A countdown on your desk. When it hits 0, the monitor must be DOWN and the mask OFF, or he gets you.',
  how: 'caught you hiding',
};
const CINDY = {
  id: 'cnd', name: 'Cindy', where: 'EITHER DOOR', price: 8,   // Claude's price
  desc: 'Walks to one of your doors with loud footsteps from that side. When she\'s in the doorway, shut that door on her.',
};
const BLANK = {
  id: 'blk', name: 'Blank', where: 'BEHIND YOU', price: 10,   // Claude's price
  // Moved from CAM 2 to the back of the office with the turn-around (2026-12-15).
  desc: 'Stands behind you, slowly scribbling all over himself. Turn around (Shift) and hold the mouse button down while you rub over each scribble to wipe it off. If he covers himself completely, he gets you.',
  how: 'finished his drawing',
};
const THE_RAT = {
  id: 'rat', name: 'The Rat', where: 'THE VENTS', price: 12,   // Claude's price
  desc: 'Crawls through the vents (RT on the VENTS tab) toward your office, and the mask does nothing against him. Audio lures scare him: he scurries one room AWAY from the sound, so play one on your side of him to chase him back. The heater doesn\'t bother him.',
  how: 'scurried into your office',
};
const CHESTER = {
  id: 'chs', name: 'Chester', where: 'RIGHT DOOR', price: 15,   // the owner's price
  desc: 'Hurries down the east side to your right door, but he can\'t move while you watch him on camera. When he\'s in the doorway, shut the door on him.',
};
const PENGUIN = {
  id: 'pen', name: 'The Penguin', where: 'YOUR DESK', price: 10,   // Claude's price
  desc: 'Hates it when you use one thing for too long without a break: a door, the monitor, the flashlight, the fan or the mask. It squeaks as a warning, then jumps at you and switches that thing off for a bit. It doesn\'t mind when you have no choice (a door with someone at it, the mask with someone in your office).',
};

// The Mega Pizzaplex: the glam rock band and the daycare.
const GLAMROCK_FREDDY = {
  id: 'gfd', name: 'Glamrock Freddy', where: 'ANY CAMERA', price: 8,   // the owner's price
  desc: 'Every so often he plugs himself in to charge somewhere in the building, draining your power fast (you\'ll hear the hum, and the usage meter jumps). Find him on the cameras and shock him to unplug him.',
};
const MONTY = {
  id: 'mty', name: 'Monty', where: 'THE WINDOW', price: 8,   // the owner's price
  desc: 'Walks up to the window in your office. When you see him there, put the mask on until he leaves.',
  how: 'came through the window',
};
const GLAMROCK_CHICA = {
  id: 'gch', name: 'Glamrock Chica', where: 'ANY CAMERA, THEN YOUR OFFICE', price: 12,   // Claude's price
  desc: 'Heads for your office, and doors don\'t stop her. Find her on the cameras, then go to a camera NEXT TO hers and press Pizza: she goes there for a snack instead.',
  how: 'came in looking for pizza',
};
const ROXY = {
  id: 'rxy', name: 'Roxy', where: 'ANY CAMERA, THEN YOUR OFFICE', price: 14,   // Claude's price
  desc: 'Moves toward your office whenever you\'re not watching her, and never goes back. Watching her on camera keeps her still.',
  how: 'won the race to your office',
};
const SUN_MOON = {
  id: 'snm', name: 'Sun & Moon', where: 'EITHER HALL', price: 10,   // the owner's price
  desc: 'Moon wanders down one of the halls toward your office, a step at a time. Shine the flashlight on him on the camera to send him back to the daycare.',
  how: 'put you to bed',
};
const SECURITY = {
  id: 'sec', name: 'Security', where: 'THE CAMERAS', price: 5,   // the owner's price ("bro got breached")
  desc: 'It\'s been breached: every so often it switches the camera you\'re watching to the one next door. Annoying, never deadly.',
};

// Flipside (2026-12-15): the owner's 7th location, a glitched world you go deeper into. Its rules are in
// threats3.js. Prices are Claude's (the owner: "you pick them").
const RWQ = {
  id: 'rwq', name: 'RWQFSFASXC', where: 'THE WHOLE SCREEN', price: 14,   // Claude's price
  desc: 'Every so often the screen goes dark for a while: use the flashlight to see. He never gets you himself, but everyone else might.',
};
const TOY_FOXY = {
  id: 'tfx', name: 'Toy Foxy', where: 'A HALL, THEN YOUR OFFICE', price: 12,   // Claude's price
  desc: 'Turns up on a camera next to your office (a ! shows on its map button). Shock her: she runs to another camera. Shock her there, and once more, and she leaves. Too slow and she comes in.',
  how: 'pounced on you',
};
const WATERMELON_CHICA = {
  id: 'wmc', name: 'Watermelon Chica', where: 'EITHER DOOR', price: 10,   // Claude's price
  desc: 'Stands in a doorway and blocks the door: every time you shut it, it bounces back up. Shut it 3 times and she gives up. Too slow and she gets you.',
};
const VIRTUA_FREDDY = {
  id: 'vfr', name: 'Virtua Freddy', where: 'ANY CAMERA', price: 16,   // Claude's price
  desc: 'Every so often something on one of the cameras looks off. Find it and click it to make it disappear. Leave it long enough and he gets you.',
  how: 'glitched out of the cameras',
};
const MAGIC_RAINBOW = {
  id: 'cmr', name: 'Chica\'s Magic Rainbow', where: 'ANYWHERE', price: 11,   // Claude's price
  desc: 'Sometimes appears (on the cameras or in the office) and chases your mouse, a little slower than you can move it. If she catches it, she gets you. Keep away until she gives up.',
  how: 'caught your cursor',
};
const MALHARE = {
  id: 'mhr', name: 'Mal-hare', where: 'THE CAMERAS', price: 9,   // Claude's price
  desc: 'Slows the cameras down: every time you raise the monitor or switch camera, the picture takes a moment to come through. Never deadly.',
};

// The secret route's four hidden friends (2026-12-15, the owner's design, see "The secret route" in
// CLAUDE.md). They're NOT in SETUP: they never show up on the custom night or in challenges, only on a
// run where you found them (salvage.js). Their rules are in threats3.js.
const WHITE_RABBIT = {
  id: 'wrb', name: 'The White Rabbit', where: 'YOUR CLOCK', price: 15,   // the secret friends' prices are Claude's
  desc: `A keeper of time. A timer runs on your screen: when it reaches 0, he gets you. Click it to put a token in: +${WRB_ADD} seconds.`,
  how: 'ran out of time for you',
};
const NIGHTMARIONETTE = {
  id: 'nmr', name: 'Nightmarionette', where: 'ONE CAMERA', price: 20,
  desc: 'Hides on one of the cameras. Stay on his camera a few seconds and he comes a stage closer; leave it in time and nothing happens. Five stages and he gets you.',
  how: 'pulled your strings',
};
const SCRAP_TRAP = {
  id: 'sct', name: 'Scrap Trap', where: 'THE VENTS', price: 20,
  desc: 'Crawls through the vents toward you. The mask and lures do nothing: only the heater drives him back.',
  how: 'climbed out of your vent',
};
const OLD_MAN = {
  id: 'omc', name: 'Old Man Consequences', where: 'OVER YOUR SCREEN', price: 25,
  desc: 'Every so often his fishing game pops up: catch the fish in time, or everything you have switches off for a while.',
};
const SECRETS = [WHITE_RABBIT, NIGHTMARIONETTE, SCRAP_TRAP, OLD_MAN];
// The Angel: only on Night 6, at the end of a secret route.
const ANGEL = {
  id: 'ang', name: 'The Angel', where: 'EVERYWHERE',
  desc: 'Keeps time the way it is. Fill the timeline meter to make a new one without Freddy\'s, while she attacks you in every way she can.',
  how: 'kept time the way it is',
};

// Everything with a level, in the order of the saved `levels` list.
// NEW CHARACTERS GO AT THE END, so levels saved by older versions still line up.
const SETUP = [FREDDY, BONNIE, CHICA, FOXY, PUPPET,
  TOY_FREDDY, TOY_BONNIE, TOY_CHICA, CUPCAKE_TOY, BB, MANGLE,
  CIRCUS_BABY, FUNTIME_FREDDY, BALLORA, FUNTIME_FOXY, LOLBIT, BONNET,
  WITHERED_FREDDY, WITHERED_BONNIE, WITHERED_CHICA, WITHERED_FOXY, ENDO, GOLDEN_FREDDY,
  SPRINGTRAP, SHADOW_FREDDY, PHANTOM_CHICA, JJ, PHANTOM_FOXY, NEDD_BEAR,
  CANDY, CINDY, BLANK, THE_RAT, CHESTER, PENGUIN,
  GLAMROCK_FREDDY, MONTY, GLAMROCK_CHICA, ROXY, SUN_MOON, SECURITY,
  RWQ, TOY_FOXY, WATERMELON_CHICA, VIRTUA_FREDDY, MAGIC_RAINBOW, MALHARE,
  // The secret friends joined the custom night on request (2026-12-15, "have the secret ending guys unlock
  // in custom night"). Like everyone else, each one unlocks once you win a night with them on it, so in
  // practice on a secret route run. They're still never salvaged, and on a run their level comes from
  // runSecretLevels (salvage.js), not from the story nights.
  ...SECRETS];
// Everyone except the secret friends: who the "Everyone at" challenges and All 20 mean (they were made
// before the friends could be on a custom night, and must stay the same so their ✓s still count).
const MAIN_CAST = SETUP.filter(c => !SECRETS.includes(c));
// The band: the five who are there every night (the story nights only ever use them).
const BAND = [FREDDY, BONNIE, CHICA, FOXY, PUPPET];
// Look a character up by its id: byId.tfr is TOY_FREDDY.
const byId = Object.fromEntries([...SETUP, ...SECRETS, ANGEL].map(c => [c.id, c]));

// The salvage locations (on request, 2026-12-02; three more on 2026-12-14). A run visits RUN_LOCATIONS of
// them, picked at random, one before each of Nights 2 to 5 (salvage.js). Each is also a group on the title
// and the custom night screen.
// `rooms` is the room each member always stands in on a walk, in the same order as `members`: rooms[0]
// is the first member's room. The numbers are that location's WALK_NAMES (0 to 5; 6 is the entrance),
// picked to suit each one (Withered Foxy in Pirate Cove, Ballora in her gallery...). Before 2026-12-15 they
// were shuffled into random rooms every visit; the owner asked for "each animatronic always appears in a
// set room".
const LOCATIONS = [
  { id: 'toys', name: 'New Freddy Fazbear\'s', members: [TOY_FREDDY, TOY_BONNIE, TOY_CHICA, CUPCAKE_TOY, BB, MANGLE], rooms: [3, 1, 0, 2, 4, 5] },
  { id: 'circus', name: 'Circus Baby\'s Entertainment and Rentals', members: [CIRCUS_BABY, FUNTIME_FREDDY, BALLORA, FUNTIME_FOXY, LOLBIT, BONNET], rooms: [5, 3, 1, 2, 4, 0] },
  { id: 'pizza', name: 'Freddy Fazbear\'s Pizza', members: [WITHERED_FREDDY, WITHERED_BONNIE, WITHERED_CHICA, WITHERED_FOXY, ENDO, GOLDEN_FREDDY], rooms: [1, 3, 5, 2, 0, 4] },
  { id: 'frights', name: 'Fazbear\'s Fright', members: [SPRINGTRAP, SHADOW_FREDDY, PHANTOM_CHICA, JJ, PHANTOM_FOXY, NEDD_BEAR], rooms: [3, 0, 1, 4, 5, 2] },
  { id: 'candys', name: 'Candy\'s Burgers and Fries', members: [CANDY, CINDY, BLANK, THE_RAT, CHESTER, PENGUIN], rooms: [0, 2, 5, 3, 1, 4] },
  { id: 'plex', name: 'Mega Pizzaplex', members: [GLAMROCK_FREDDY, MONTY, GLAMROCK_CHICA, ROXY, SUN_MOON, SECURITY], rooms: [0, 3, 5, 2, 1, 4] },
  // Flipside (2026-12-15): never a run's first location, and always the last on a secret route (salvage.js).
  { id: 'flip', name: 'Flipside', members: [RWQ, TOY_FOXY, WATERMELON_CHICA, VIRTUA_FREDDY, MAGIC_RAINBOW, MALHARE], rooms: [5, 1, 3, 2, 0, 4] },
];
// How many locations one run visits: one before each of Nights 2, 3, 4 and 5 (on request, 2026-12-14:
// "4 random, before Nights 2-5"). With six locations, every run is a different mix.
const RUN_LOCATIONS = 4;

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
  // The second three locations (guesses too, until the owner records them).
  spr: 'A rotten rabbit suit with something still inside it. It smells like an old attic. It is smiling.',
  sfr: 'Not a suit: a shadow on the wall shaped like a bear. When you move the light, it doesn\'t move with it.',
  pch: 'Burnt and see-through in places. A cupcake made of soot sits in her hand. It crumbles when you look at it.',
  jj: 'Small, with a balloon and a big bow. She\'s halfway under a table, giggling at nothing.',
  pfx: 'Charred grey, one arm gone and his legs with it: his feet just hang there under him, a little off the floor.',
  ned: 'A round, brown bear in a little hat. He\'s pressed against a vent cover, listening.',
  cdy: 'A wide blue robot cat in a red tie, very polite. There\'s a stopwatch in his paw. It\'s counting.',
  cnd: 'Candy\'s twin sister: magenta, with long lashes and a pink bow tie, and heavy, heavy feet. The floor is cracked where she stood.',
  blk: 'A blank template animatronic: no snout, no ears, cracked white plastic covered in crayon drawings, and most of one arm gone. Someone left a box of crayons next to him.',
  rat: 'A faded brown rat in torn cloth, with no eyes at all and broken buck teeth. The wheels on his feet still spin.',
  chs: 'A chimp in green overalls with a banjo and a huge grin. He freezes the moment the light lands on him. Every time.',
  pen: 'A little penguin in a tuxedo and a red bow tie, with a stopwatch on its belly. It\'s timing how long you\'ve been holding that flashlight.',
  gfd: 'A glam rock bear with face paint and a lightning bolt on his chest, plugged into a charging station. The power meter is climbing.',
  mty: 'A green glam gator with a red mohawk, star shades and a spiked collar, leaning on the glass like he owns the place.',
  gch: 'A glam chicken with a guitar, a bow in her hair and a slice of pizza in her pocket. She\'ll trade it for nothing.',
  rxy: 'A grey glam wolf with silver hair, a keytar and a trophy that says FASTEST. She hates it when you\'re looking.',
  snm: 'A daycare robot with a sun for a face. Lights off, and its face turns into a moon.',
  sec: 'A robot with a camera for a head, a red body and wires where its hands should be. It keeps changing the channel.',
  // Flipside (2026-12-15)
  rwq: 'The shadow of a toy rabbit, pitch black except for two white eyes and a white grin. It flickers when you look at it.',
  tfx: 'A shiny white fox with a pink muzzle, pink lipstick and a pink bow tie, all in one piece. For now.',
  wmc: 'Chica, but green and striped like a watermelon rind from her leafy head to her pink feet. She\'s leaning on the door frame like she owns it.',
  vfr: 'A see-through green hologram of a little Freddy in a top hat, flickering at the edges. Something about him looks off.',
  cmr: 'A smiling rainbow resting on two little clouds, with rosy cheeks and buck teeth. Its eyes follow your hand, wherever it goes.',
  mhr: 'A slim golden rabbit in a purple vest and bow tie, grinning with his buck teeth. Your camera footage of him is always a little late.',
  // The secret route's hidden friends (salvage.js): found, not salvaged.
  wrb: 'A little white rabbit with hollow black eyes. Somewhere close by, something is ticking. Loudly.',
  nmr: 'A tall, thin nightmare of a puppet, all claws and stripes. It\'s been waiting behind that door a long time.',
  sct: 'A rotten rabbit in a boxy new mask, one arm ending at the elbow and a wire where an ear was. It squeezed into the dark on purpose.',
  omc: 'A red, crocodile-like old man on the shore of a black lake, holding a fishing rod far bigger than he is. "Took you long enough."',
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
// The same level for everyone in a list (everyone but the secret friends, MAIN_CAST, if no list is given).
const everyone = (level, who = MAIN_CAST) => lv(Object.fromEntries(who.map(c => [c.id, level])));
// Two level lists combined: each character gets the higher of its two levels. higher(everyone(10),
// everyone(20, BAND)) is everyone at 10 except the band at 20.
const higher = (a, b) => a.map((level, i) => Math.max(level, b[i]));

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
// The list is in rough order of difficulty, easiest first, and the last one must stay the maximum (Down the rabbit hole since 2026-12-15; All 20 before that).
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
  // The second three locations (2026-12-14), each at 12, then two mixes.
  { name: 'Fright night', v: 1, levels: everyone(12, LOCATIONS[3].members) },
  { name: 'Burger time', v: 4, levels: everyone(12, LOCATIONS[4].members) },
  { name: 'Superstar daycare', v: 1, levels: everyone(12, LOCATIONS[5].members) },
  { name: 'Phantom zone', v: 1, levels: lv({ sfr: 15, pch: 15, jj: 15, pfx: 15, gfr: 15 }) },
  { name: 'Don\'t look away', v: 1, levels: lv({ chs: 15, rxy: 15, end: 15, pen: 15 }) },
  { name: 'Flip side', v: 1, levels: everyone(12, LOCATIONS[6].members) },   // Flipside (2026-12-15)
  { name: '5/20', v: 1, levels: everyone(20, BAND) },
  // Steps between 5/20 (100 points) and Everyone at 10 (410), added on request 2026-12-15 ("decrease the
  // gap", "mainly from 5/20 to everyone at 10"), about 50 points apart.
  { name: 'Old friends', v: 1, levels: everyone(14, [...BAND, ...LOCATIONS[0].members]) },                       // 154
  { name: 'Everyone at 5', v: 5, levels: everyone(5) },                                                          // 205
  { name: 'Old and new', v: 1, levels: everyone(15, [...BAND, ...LOCATIONS[0].members, ...LOCATIONS[2].members]) }, // 255
  { name: 'After hours', v: 4, levels: everyone(17, [...LOCATIONS[3].members, ...LOCATIONS[4].members, ...LOCATIONS[5].members]) }, // 306
  { name: 'The first week', v: 1, levels: everyone(15, [...BAND, ...LOCATIONS[0].members, ...LOCATIONS[1].members, ...LOCATIONS[2].members]) }, // 345
  // The Everyone ones and All 20 now include the 18 new animatronics too, so they got harder: v3 / v2.
  // Every challenge with the Rat went up one more version when he was reworked into a vent crawler
  // (2026-12-15): Burger time, Everyone at 5, After hours, Everyone at 10, New crowd, Everyone at 15,
  // Last call and All 20. Then once more when Flipside added six characters (2026-12-15): Everyone at
  // 5, 10 and 15, New crowd, Last call and All 20.
  // And once more when Blank moved behind you with the turn-around (2026-12-15): Burger time,
  // Everyone at 5, After hours, Everyone at 10, New crowd, Everyone at 15, Last call and All 20.
  // And again when the Rat became immune to the heater (2026-12-16): the same eight, and Down the
  // rabbit hole.
  { name: 'Everyone at 10', v: 7, levels: everyone(10) },
  { name: 'New crowd', v: 5, levels: higher(everyone(10), everyone(15, [...LOCATIONS[3].members, ...LOCATIONS[4].members, ...LOCATIONS[5].members])) }, // 500
  { name: 'Everyone at 15', v: 7, levels: everyone(15) },
  { name: 'Last call', v: 5, levels: higher(everyone(17), everyone(20, BAND)) },                                // 712
  { name: 'All 20', v: 6, levels: everyone(20) },
  // The new maximum (2026-12-15): All 20 plus the four secret friends at 20. It stays locked until all
  // four are unlocked, like any challenge with someone locked in it.
  { name: 'Down the rabbit hole', v: 2, levels: everyone(20, SETUP) },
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
  'Fright night': 'The attraction is open. Something in it never closed.',
  'Burger time': 'Fries are cold, the cats are not.',
  'Superstar daycare': 'Glitter, guitars, and lights out at the daycare.',
  'Phantom zone': 'None of them are really there. All of them can still get you.',
  'Don\'t look away': 'Watch them, or they move. Watch too long, and the Penguin minds.',
  '5/20': 'The band, at their worst. GG.',
  'Old friends': 'The band and the toys, catching up after hours.',
  'Everyone at 5': 'All forty-seven of them, barely awake. Barely.',
  'Old and new': 'The originals, the shiny new models and the worn-out old ones, all on one shift.',
  'After hours': 'The Fright, Candy\'s and the Pizzaplex, all at once and all wide awake.',
  'The first week': 'Everyone from the first three locations, plus the band. Remember them?',
  'New crowd': 'Everyone at 10, but the newest faces want it more.',
  'Last call': 'Everyone at 17, and the band at full volume.',
  'Everyone at 10': 'Every single one of them, half awake.',
  'Everyone at 15': 'Nobody is taking it easy now.',
  'All 20': 'All forty-seven. Good luck.',
  'Down the rabbit hole': 'Everyone, at their worst, and four friends who were never supposed to be found.',
  'Flip side': 'Nothing on this side is quite right. Least of all them.',
};

// ---------- SP characters (custom night only) ----------
// Like Five Nights at Frickbear's 3's SP characters (on request, 2026-12-15: "add sp characters like in
// frickbears, they should only be in custom night"): a supercharged version of a character that changes
// the rules of the whole night. Switched on with the SP button on that character's custom night card
// (saved as 'sp'), only on the custom night, only while that character is above level 0. SP is just
// for fun: it adds no points. The owner picked who gets one and Bonnet's, Shadow Freddy's and Endo-01's
// rules; the others follow Frickbears 3 (BB, Toy Freddy) or swap in for Frickbears characters that
// aren't in this game (Ballora for Music Man, Lolbit for LolzHax).
const SP = {
  bnt: 'Boop her nose and she instantly starts walking across again from the other side.',
  sfr: 'He\'s in your office all night long: the dark never stops creeping in, and he never leaves.',
  end: 'Everyone walking the halls looks like Endo-01 on the cameras.',
  bb: 'He sits in your office all night, holding your flashlight. No light tonight.',
  tfr: 'Beat his high score on all four arcade games, not just one.',
  bal: 'All sound is off for the night. You\'ll have to watch for everything.',
  lol: 'Every hour, three random characters who were off switch on, at her level.',
};

// The name a beaten challenge is saved under: its name plus its version, like "Warm-up v1".
const clearKey = p => `${p.name} v${p.v || 1}`;

// The points a challenge is worth: all its levels added up.
const presetPoints = p => p.levels.reduce((total, level) => total + level, 0);
