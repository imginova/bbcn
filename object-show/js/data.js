/* =====================================================================
   data.js: everything the game KNOWS but never changes while playing:
   the stats, the mini-games, the personalities, the big catalogue of
   objects (and who likes or hates whom), and lists of words and titles.

   Want a new object? Add a line to OBJECT_LINES below. Want a new
   rivalry? Add it to PAIRS. Nothing else needs changing.
   ===================================================================== */

// ----- The five stats -----
// `id` is the short name the code uses; `name` is what the player sees.
const STATS = [
  { id: 'str', name: 'Strength', short: 'STR', desc: 'Pushing, climbing, mashing.' },
  { id: 'spd', name: 'Speed',    short: 'SPD', desc: 'Running, dodging, typing.' },
  { id: 'smt', name: 'Smarts',   short: 'SMT', desc: 'Memory and quizzes.' },
  { id: 'cha', name: 'Charm',    short: 'CHA', desc: 'Making friends, fans and talent shows.' },
  { id: 'lck', name: 'Luck',     short: 'LCK', desc: 'Timing, and things going your way.' },
];

// ----- The mini-games ("kinds" of challenge) -----
// `stats` lists the stat (or stats) each one uses: with two, your stat for
// it is the average of both. `social: true` marks the challenges where
// contestants deal with each other directly, so what they think of each
// other matters (see simScore in cast.js). `field: true` marks the top-down
// games where you walk around, and `plat: true` the side-view platformers
// (both matter for which twists a challenge can get, see TWISTS in
// minigames.js). The host's line is read out before it starts.
const KINDS = {
  timing: { name: 'Bullseye',             stats: ['lck'], host: 'Stop the marker in the zone. Five rounds, each faster than the last!' },
  typing: { name: 'Spelling Bee',         stats: ['spd'], host: 'Type five phrases faster than everyone else!' },
  memory: { name: 'Recall',               stats: ['smt'], host: 'Watch the arrows, then repeat them back. It gets longer every round!' },
  mash:   { name: 'Tower Climb',          stats: ['str'], host: 'Mash to climb the tower. Ten seconds. Go go go!' },
  dodge:  { name: 'Falling Junk',         stats: ['spd'], field: true, host: 'Dodge the junk falling from the sky. Three hits and you\'re out!' },
  arena:  { name: 'King of the Platform', stats: ['str'], social: true, field: true, host: 'Push everyone else off the platform. It shrinks, so don\'t get comfy!' },
  race:   { name: 'Obstacle Course',      stats: ['spd'], social: true, field: true, host: 'First to the finish line wins. Shoving is allowed!' },
  quiz:   { name: 'Pop Quiz',             stats: ['smt'], host: 'Five questions. Answer fast for bonus points!' },
  talent: { name: 'Talent Show',          stats: ['cha'], host: 'Hit the notes to the beat and wow the judges!' },
  // Challenges where contestants deal with each other directly (interact.js).
  potato:    { name: 'Hot Potato',        stats: ['spd', 'lck'], social: true, host: 'Pass the potato before it blows! Whoever\'s holding it when it goes off is out.' },
  dodgeball: { name: 'Dodgeball',         stats: ['str', 'spd'], social: true, field: true, host: 'Throw, dodge, survive. Get hit and you\'re out!' },
  tug:       { name: 'Tug of War',        stats: ['str', 'smt'], social: true, host: 'Three one-on-one duels. Pull the flag to your side!' },
  legs:      { name: 'Three-Legged Race', stats: ['spd', 'cha'], social: true, host: 'Pick a partner and race together. You\'ll need to be in sync!' },
  // Creative challenges, scored by judges with their own tastes (creative.js).
  art:     { name: 'ASCII Art Contest', stats: ['cha', 'smt'], creative: true, host: 'Draw something amazing for our judges. You\'ll get a theme!' },
  slogan:  { name: 'Slogan Writing',    stats: ['cha', 'smt'], creative: true, host: 'Write a slogan that sells our very silly product!' },
  cook:    { name: 'Cooking Contest',   stats: ['smt', 'lck'], creative: true, host: 'Four ingredients, one dish. Impress the judges!' },
  fashion: { name: 'Fashion Show',      stats: ['cha', 'spd'], creative: true, host: 'Dress up, then strut the runway like you mean it!' },
  // Platformers, seen from the side (platform.js).
  platrace: { name: 'Platform Race',    stats: ['spd', 'str'], plat: true, social: true, host: 'Run, jump, and don\'t fall in the pits! First to the flag wins.' },
  tower:    { name: 'Climb the Tower',  stats: ['str', 'spd'], plat: true, host: 'Jump up the tower. Highest climber when time runs out wins!' },
  lava:     { name: 'Lava Rising',      stats: ['spd', 'smt'], plat: true, host: 'The floor is lava, and it\'s RISING. Keep climbing!' },
  coins:    { name: 'Coin Grab',        stats: ['spd', 'lck'], plat: true, social: true, host: 'Grab as many coins as you can. Bumping is allowed!' },
  // Party games (party.js).
  chairs: { name: 'Musical Chairs',     stats: ['spd', 'str'], field: true, social: true, host: 'When the music stops, grab a chair. No chair? You\'re out!' },
  tag:    { name: 'Tag',                stats: ['spd', 'smt'], field: true, social: true, host: 'Don\'t be IT! Least time as IT wins.' },
  simon:  { name: 'Simon Says',         stats: ['smt', 'cha'], host: 'Simon says... listen carefully!' },
  guess:  { name: 'Guess the Number',   stats: ['smt', 'lck'], social: true, host: 'Three duels. Find the secret number before your rival does!' },
};
const KIND_ORDER = Object.keys(KINDS);
// The stats a challenge uses, as short names: "STR + SPD".
const kindStatText = (kind, long) => KINDS[kind].stats.map(id => { const s = STATS.find(x => x.id === id); return long ? s.name : s.short; }).join(' + ');

// ----- Personalities -----
// These steer what computer objects do between challenges (the weights
// for talk / drama / ally / campaign) and how they vote:
//   heart: how much their feelings decide their vote
//   brain: how much they vote out strong players ("threats") late in the game
//   loyal: how closely they follow their alliance's plan
//   chaos: how random their vote is
const PERSONALITIES = {
  friendly: { name: 'Friendly',    desc: 'Gets along with everyone.',          talk: 5, drama: 0.3, ally: 2, campaign: 1, heart: 1.0, brain: 0.3, loyal: 1.0, chaos: 0.6, talkGain: 1.3 },
  sneaky:   { name: 'Sneaky',      desc: 'Plays the long game.',               talk: 2, drama: 1,   ally: 4, campaign: 1, heart: 0.5, brain: 1.4, loyal: 0.6, chaos: 0.5, talkGain: 0.9 },
  dramatic: { name: 'Dramatic',    desc: 'Lives for the camera.',              talk: 2, drama: 4,   ally: 1, campaign: 3, heart: 1.2, brain: 0.4, loyal: 0.7, chaos: 1.0, talkGain: 1.0 },
  shy:      { name: 'Shy',         desc: 'Quiet, but very loyal once won over.', talk: 1, drama: 0.2, ally: 1, campaign: 0.3, heart: 1.0, brain: 0.5, loyal: 1.5, chaos: 0.6, talkGain: 0.7 },
  leader:   { name: 'Leader',      desc: 'Takes charge and builds a team.',    talk: 3, drama: 1,   ally: 4, campaign: 1, heart: 0.8, brain: 1.0, loyal: 1.2, chaos: 0.4, talkGain: 1.0 },
  goofy:    { name: 'Goofy',       desc: 'Here for a good time.',              talk: 4, drama: 0.6, ally: 1, campaign: 2, heart: 0.8, brain: 0.2, loyal: 0.8, chaos: 1.6, talkGain: 1.2 },
  hothead:  { name: 'Hothead',     desc: 'Quick to anger, quick to forgive.',  talk: 2, drama: 3,   ally: 1, campaign: 1, heart: 1.4, brain: 0.3, loyal: 0.9, chaos: 1.0, talkGain: 1.1 },
  knowall:  { name: 'Know-it-all', desc: 'Is right. About everything.',        talk: 2, drama: 2,   ally: 2, campaign: 1, heart: 0.7, brain: 1.3, loyal: 0.8, chaos: 0.4, talkGain: 0.8 },
  loyal:    { name: 'Loyal',       desc: 'Sticks by friends no matter what.',  talk: 3, drama: 0.4, ally: 3, campaign: 0.5, heart: 1.2, brain: 0.4, loyal: 1.8, chaos: 0.3, talkGain: 1.0 },
  chaotic:  { name: 'Chaotic',     desc: 'Nobody knows what it will do next.', talk: 2, drama: 2,   ally: 1, campaign: 2, heart: 0.6, brain: 0.3, loyal: 0.4, chaos: 2.5, talkGain: 1.0 },
};
const PERSONALITY_ORDER = Object.keys(PERSONALITIES);

// How the viewers at home feel about each personality, before anything
// even happens: [love, hate, how they'd describe it]. Viewer votes are
// mostly about personality and behavior, not challenge results (viewers.js).
// Dramatic and chaotic objects are "great TV": loved AND hated.
const VIEWER_APPEAL = {
  friendly: [22, 4, 'everyone\'s friend'],
  sneaky:   [8, 16, 'a schemer'],
  dramatic: [24, 20, 'great TV, love them or hate them'],
  shy:      [14, 2, 'quiet and sweet'],
  leader:   [14, 10, 'bossy but dependable'],
  goofy:    [26, 5, 'the funny one'],
  hothead:  [16, 18, 'a ticking time bomb'],
  knowall:  [6, 20, 'an annoying know-it-all'],
  loyal:    [20, 4, 'loyal to the end'],
  chaotic:  [22, 16, 'pure chaos'],
};

// Catchphrases computer objects can get, by personality.
const CATCHPHRASES = {
  friendly: ['Group hug!', 'We got this, team!', 'Everyone\'s a winner to me!'],
  sneaky:   ['Trust me.', 'Nothing personal.', 'All according to plan.'],
  dramatic: ['I can\'t BELIEVE this!', 'Cameras on me, please.', 'This is MY moment!'],
  shy:      ['Um... hi.', 'Is it my turn?', 'Sorry, sorry!'],
  leader:   ['Follow me!', 'Here\'s the plan.', 'Nobody gets left behind.'],
  goofy:    ['Wheeeee!', 'Did somebody say snacks?', 'Oops, my bad!'],
  hothead:  ['Say that again!', 'Oh, it is ON.', 'Don\'t test me!'],
  knowall:  ['Actually...', 'As I predicted.', 'Elementary.'],
  loyal:    ['I\'ve got your back.', 'Friends first.', 'Never leaving you behind.'],
  chaotic:  ['Why not?', 'Let\'s see what this button does!', 'Rules are suggestions.'],
};

// ----- Colors -----
// Names of the color classes in style.css (.o-red and so on).
const COLORS = ['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan', 'blue', 'indigo', 'purple', 'pink', 'brown', 'grey', 'white'];
const TEAM_COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'cyan', 'pink']; // up to 8 teams

// ----- Traits ("tags") -----
// Every object has a few traits. Each trait makes some mini-games easier
// (+1) or harder (-1); an object's STRENGTHS and WEAKNESSES are worked out by
// adding these up (see kindsFor in cast.js). `label` is how the trait reads
// in sentences and in the Pop Quiz ("Which of these is ___?").
const TAGS = {
  heavy:      { label: 'heavy',          kinds: { arena: 1, mash: 1, tug: 1, chairs: 1, dodge: -1, race: -1, dodgeball: -1, tower: -1, lava: -1 } },
  light:      { label: 'light',          kinds: { dodge: 1, dodgeball: 1, tower: 1, arena: -1, tug: -1 } },
  round:      { label: 'round',          kinds: { race: 1, timing: -1 } },
  sharp:      { label: 'sharp',          kinds: { timing: 1, arena: 1 } },
  paper:      { label: 'made of paper',  kinds: { typing: 1, quiz: 1, art: 1, arena: -1 } },
  school:     { label: 'school supplies', kinds: { quiz: 1, memory: 1, slogan: 1, guess: 1, simon: 1 } },
  electronic: { label: 'electronic',     kinds: { memory: 1, typing: 1, dodge: -1 } },
  bouncy:     { label: 'bouncy',         kinds: { dodge: 1, race: 1, dodgeball: 1, platrace: 1, lava: 1 } },
  fancy:      { label: 'fancy',          kinds: { talent: 1, fashion: 1, mash: -1 } },
  musical:    { label: 'musical',        kinds: { talent: 1, timing: 1, slogan: 1 } },
  food:       { label: 'food',           kinds: { talent: 1, cook: 1, race: -1 } },
  tiny:       { label: 'tiny',           kinds: { dodge: 1, potato: 1, mash: -1, arena: -1, tug: -1 } },
  big:        { label: 'big',            kinds: { mash: 1, arena: 1, tug: 1, dodge: -1 } },
  soft:       { label: 'soft',           kinds: { arena: -1, talent: 1 } },
  fragile:    { label: 'easy to break',  kinds: { arena: -1, mash: -1, talent: 1 } },
  fire:       { label: 'on fire',        kinds: { race: 1, potato: -1, quiz: -1 } },
  cold:       { label: 'cold',           kinds: { memory: 1, race: -1 } },
  water:      { label: 'wet',            kinds: { dodge: 1, typing: -1 } },
  tool:       { label: 'a tool',         kinds: { mash: 1, timing: 1 } },
  time:       { label: 'good with time', kinds: { timing: 1, memory: 1 } },
  sporty:     { label: 'sports gear',    kinds: { race: 1, dodge: 1, dodgeball: 1, legs: 1, tag: 1, platrace: 1, quiz: -1 } },
  wheels:     { label: 'on wheels',      kinds: { race: 2, dodge: -1, legs: -1 } },
  lazy:       { label: 'comfy',          kinds: { race: -1, mash: -1, legs: -1 } },
  loud:       { label: 'loud',           kinds: { talent: 1, memory: -1 } },
  wood:       { label: 'made of wood',   kinds: { mash: 1, typing: -1 } },
  metal:      { label: 'made of metal',  kinds: { arena: 1, talent: -1, fashion: -1 } },
  kitchen:    { label: 'from the kitchen', kinds: { timing: 1, cook: 1 } },
  inflatable: { label: 'full of air',    kinds: { dodge: 1, arena: -1 } },
  clothing:   { label: 'something you wear', kinds: { talent: 1, fashion: 1, arena: -1 } },
  toy:        { label: 'a toy',          kinds: { talent: 1, art: 1, quiz: -1 } },
  bright:     { label: 'bright',         kinds: { talent: 1 } },
  plant:      { label: 'a plant',        kinds: { talent: 1, race: -1 } },
  magnetic:   { label: 'magnetic',       kinds: { arena: 1, typing: -1 } },
};
const TAG_ORDER = Object.keys(TAGS);

// Traits that clash or click. Two objects with these traits start out
// liking (+) or disliking (-) each other by this much (out of 100).
// Sharing any trait also adds a little (see startingRelation in cast.js).
const TAG_FEUDS = [
  ['fire', 'water', -30], ['fire', 'cold', -30], ['fire', 'paper', -25], ['fire', 'wood', -20],
  ['electronic', 'water', -25], ['sharp', 'inflatable', -35], ['sharp', 'soft', -10],
  ['heavy', 'fragile', -15], ['magnetic', 'metal', 25], ['magnetic', 'electronic', -20],
  ['food', 'kitchen', 10], ['school', 'paper', 10], ['sporty', 'lazy', -15],
  ['musical', 'loud', 10], ['fancy', 'toy', -5], ['plant', 'water', 15], ['cold', 'food', 5],
];

// Famous pairs: best friends (+) and rivals (-), by object name.
const PAIRS = [
  ['Lock', 'Key', 50], ['Salt', 'Pepper', 50], ['Cup', 'Saucer', 45], ['Peanut Butter', 'Jelly', 50],
  ['Fork', 'Knife', 30], ['Spoon', 'Bowl', 35], ['Toothbrush', 'Toothpaste', 40], ['Shoe', 'Sock', 35],
  ['Pencil', 'Eraser', -30], ['Hammer', 'Nail', -40], ['Rock', 'Scissors', -30], ['Scissors', 'Paper', -30],
  ['Paper', 'Rock', -30], ['Baseball Bat', 'Baseball', -25], ['Match', 'Candle', 30], ['Lamp', 'Lightbulb', 35],
  ['Remote', 'TV', 30], ['Cookie', 'Milk', 40], ['Battery', 'Flashlight', 35], ['Pen', 'Pencil', -20],
  ['Clock', 'Hourglass', 20], ['Magnet', 'Paperclip', 30], ['Dice', 'Coin', 25], ['Pillow', 'Alarm Clock', -35],
  ['Soap', 'Sponge', 30], ['Mop', 'Bucket', 35], ['Cheese', 'Mousetrap', -40], ['Needle', 'Balloon', -45],
  ['Toaster', 'Bread', 30], ['Fan', 'Candle', -20], ['Teapot', 'Cup', 25], ['Crayon', 'Marker', -15],
  ['Guitar', 'Drum', 25], ['Microphone', 'Trumpet', -15], ['Crown', 'Trophy', -25], ['Mirror', 'Crown', 20],
  ['Glue', 'Tape', -20], ['Envelope', 'Stamp', 40], ['Robot', 'Calculator', 30], ['Ice Cube', 'Soda Can', 25],
  ['Umbrella', 'Water Bottle', -15], ['Fire Hydrant', 'Match', -30], ['Anvil', 'Feather', -10], ['Pizza', 'Burger', -20],
  ['Teddy Bear', 'Pillow', 35], ['Telescope', 'Globe', 30], ['Compass', 'Globe', 25], ['Skateboard', 'Shoe', 20],
  ['Notebook', 'Pen', 30], ['Ruler', 'Pencil', 20], ['Kite', 'Balloon', 25], ['Cactus', 'Balloon', -40],
];

// ----- The object catalogue -----
// One object per line:  Name | symbol | color | traits | stats | quirk
// The five stat digits are Strength, Speed, Smarts, Charm, Luck (1-9).
// Each season every object's stats wobble by up to 1, so no two seasons
// are quite the same. Symbols must all be different.
const OBJECT_LINES = `
Pencil|✎|yellow|school sharp wood|45855|Always has a point.
Eraser|▭|pink|school soft tiny|34666|Fixes everyone's mistakes but its own.
Book|▤|blue|school paper|33946|Has read the whole rulebook. Twice.
Ball|●|red|round bouncy sporty|58365|Never stops bouncing.
Cup|∪|white|fragile kitchen|34566|Sees itself as half full.
Saucer|⊖|white|fragile kitchen round|35456|Goes everywhere Cup goes.
Lightbulb|☼|yellow|electronic fragile bright|24865|Full of bright ideas.
Match|¡|orange|fire wood tiny|37453|Short fuse, shorter temper.
Candle|î|white|fire fancy|23575|Very calming. Until it isn't.
Ice Cube|◫|cyan|cold tiny water|44544|Cool under pressure.
Water Bottle|ϴ|blue|water|45546|Stays hydrated. Keeps reminding you to.
Rock|▲|grey|heavy|91335|Strong and silent. Mostly silent.
Paper|▯|white|paper light|15645|Covers rock. Fears scissors.
Scissors|✂|grey|sharp metal tool|66546|Cuts to the chase.
Coin|¢|yellow|metal round tiny|36469|Heads it wins, tails you lose.
Dice|⚄|red|toy|44459|Leaves everything to chance.
Lock|Ω|grey|metal heavy|73646|Keeps every secret.
Key|ƙ|yellow|metal tiny|46655|Opens doors. Maybe hearts.
Clock|◷|white|time|45755|Always on time. Always.
Hourglass|⋈|brown|time fragile|24745|Patient. Painfully patient.
Magnet|∩|red|magnetic metal|64465|Very attractive personality.
Paperclip|§|grey|metal tiny school|35655|Holds everything together.
Battery|▮|lime|electronic|65544|Never runs out of energy.
Flashlight|⊳|yellow|electronic tool|45555|Shines in a crisis.
Remote|▥|grey|electronic|35745|Thinks it's in control.
TV|▣|indigo|electronic big loud|42575|Loves being watched.
Phone|☎|teal|electronic loud|34765|Never puts itself down.
Laptop|⊏|grey|electronic|24855|Has 47 tabs open.
Fan|✣|cyan|electronic|45645|A big fan of everyone.
Toaster|▦|grey|electronic kitchen|54465|Pops off at the worst times.
Bread|⌓|brown|food soft|34556|Rises to every occasion.
Donut|◎|pink|food round|35475|Has a hole in its plan.
Cookie|❂|brown|food round|34565|Crumbles under pressure.
Milk|ũ|white|food water|35556|Good for your bones.
Pizza|◭|orange|food|43575|Everyone wants a slice.
Cheese|◮|yellow|food|34465|Full of holes, full of jokes.
Apple|ó|red|food round|45556|Keeps the doctor away.
Banana|☽|yellow|food|35565|Slippery in every way.
Carrot|▼|orange|food sharp|45555|Sees everything coming.
Egg|ɵ|white|food fragile round|23655|Cracks jokes. Cracks easily.
Salt|∴|white|food tiny|45546|Always a little salty.
Pepper|∵|grey|food tiny|45555|Spices things up.
Peanut Butter|≡|brown|food|54465|Sticks with its friends.
Jelly|≋|purple|food soft bouncy|25555|Wobbly but loyal.
Fork|ψ|grey|sharp metal kitchen|55555|Always takes a stab at it.
Knife|†|grey|sharp metal kitchen|66435|Edgy.
Spoon|ϕ|grey|metal kitchen round|35565|Stirs the pot.
Bowl|◡|white|kitchen round|44555|Open-minded.
Teapot|ʘ|green|kitchen fancy fragile|34665|Short and stout.
Frying Pan|Ø|grey|metal heavy kitchen|73545|Hits hard.
Toothbrush|ǂ|cyan|tool|35565|A very clean fighter.
Toothpaste|∞|white|soft|34565|Squeezes out of tight spots.
Soap|◊|pink|water soft bouncy|36556|Slippery when wet.
Sponge|░|yellow|soft water|36565|Absorbs everything you say.
Mop|Ψ|blue|tool water|55455|Cleans up messes. Makes them too.
Bucket|Ʊ|red|heavy|64455|Kicks things.
Broom|Ϯ|brown|tool wood|56455|Sweeps the competition.
Hammer|Т|brown|tool heavy metal|83445|Nails every challenge.
Nail|ı|grey|sharp metal tiny|46446|Tough as nails. Obviously.
Screw|ʒ|grey|metal tiny sharp|45545|A little twisted.
Wrench|ɤ|orange|tool metal|74445|Throws itself into things.
Ruler|═|yellow|school wood|35855|Rules with an iron ruler.
Crayon|Δ|purple|school toy|34475|Colors outside the lines.
Marker|‼|green|school|35665|Leaves a permanent impression.
Pen|∫|blue|school sharp|35755|Mightier than the sword.
Notebook|▧|teal|school paper|24865|Takes notes on everyone.
Backpack|Ѣ|indigo|clothing|65455|Carries the team.
Sock|ʟ|white|clothing soft|25555|Lost its other half.
Shoe|⌐|brown|clothing sporty|56455|Kicks it up a notch.
Hat|∏|indigo|clothing fancy|34665|Very cool. Ask it.
Glasses|ɷ|purple|fragile school|24865|Sees right through you.
Crown|♛|yellow|fancy metal|45585|Thinks it already won.
Trophy|Ϋ|yellow|fancy metal|45577|Born to win.
Diamond|◆|cyan|fancy|75485|Unbreakable. And it knows it.
Balloon|○|red|inflatable light|16466|Floats above the drama.
Bubble|°|cyan|inflatable light tiny water|15466|Pops up everywhere.
Pillow|▬|white|soft lazy|24565|Sleeps through the challenges.
Blanket|▓|purple|soft lazy|34655|Comforts everyone.
Alarm Clock|◶|red|time loud electronic|45645|Wakes everyone up. Loudly.
Guitar|♪|orange|musical wood|34575|Strums up support.
Drum|♫|red|musical loud|64465|Marches to its own beat.
Trumpet|♭|yellow|musical loud metal|35565|Toots its own horn.
Microphone|♮|grey|musical electronic loud|35575|Just wants the spotlight.
Baseball Bat|ɩ|brown|sporty wood heavy|74445|Swings for the fences.
Baseball|⊗|white|sporty round bouncy|57365|Gets hit a lot.
Football|ɸ|brown|sporty|66455|Runs plays.
Skateboard|⊷|green|wheels sporty|47465|Rolls with it.
Toy Car|Ѫ|red|wheels toy metal|57455|Zooms first, thinks later.
Bicycle|∾|blue|wheels sporty metal|57455|Keeps its balance.
Robot|Ж|grey|electronic metal toy|64755|BEEP. BOOP. Wins.
Teddy Bear|ʕ|brown|soft toy|34585|Hugs it out.
Yo-yo|ɞ|lime|toy round bouncy|46456|Keeps coming back.
Kite|◈|pink|light toy|26566|Goes wherever the wind blows.
Plant|♣|green|plant|34665|Grows on you.
Flower|✿|pink|plant fragile fancy|24575|Pretty, and it knows it.
Cactus|‡|green|plant sharp|55445|Prickly at first.
Leaf|♠|green|plant light|25555|Turns over a new leaf every episode.
Pinecone|♦|brown|plant wood|45455|Tough on the outside.
Umbrella|☂|purple|tool|45655|Always prepared.
Snowglobe|☃|cyan|fragile cold fancy|24665|A little world in its head.
Mirror|◐|white|fragile fancy|34595|Loves itself.
Lamp|Ť|yellow|electronic bright|45555|The light of the party.
Fire Hydrant|Ĥ|red|metal water heavy|72455|Cool head, red hot body.
Trash Can|Ü|grey|metal heavy|64435|Not trash. Probably.
Cardboard Box|□|brown|paper|45455|Thinks outside itself.
Envelope|✉|white|paper light|25665|Full of secrets to deliver.
Stamp|▪|red|paper tiny|25565|Sticks to the plan.
Tape|⊚|grey|tool|35555|Sticky situation expert.
Glue|Ǫ|white|soft|35565|Gets attached easily.
Needle|¦|grey|sharp tiny metal|36556|A real point-maker.
Button|∷|purple|tiny round clothing|35575|Cute as a button.
Piñata|☆|pink|toy fancy|45466|Hides candy inside.
Mousetrap|⊓|brown|wood sharp|55555|Snaps without warning.
Gift|¤|red|fancy paper|35567|Full of surprises.
Sandwich|☰|orange|food|44565|Stacks up well.
Ice Cream|∇|pink|food cold|25575|Cool and sweet. Melts under pressure.
Popcorn|⁂|yellow|food light|36565|Pops off.
Taco|◠|orange|food|35565|Falls apart easily.
Burger|☷|orange|food big|55465|Has many layers.
Soda Can|Ū|red|food metal water|45565|Fizzy personality.
Thermometer|ℓ|red|fragile|34755|Takes everyone's temperature.
Calculator|±|grey|electronic school|24945|Counts the votes before they're cast.
Globe|⊕|blue|school round|34855|Knows where everyone stands.
Telescope|⊸|indigo|school|25855|Sees the big picture.
Compass|✛|red|tool sharp|45755|Always finds its way.
Anvil|▀|grey|heavy metal|94235|Drops in unannounced.
Feather|ʃ|white|light|17555|Barely there. Hard to catch.
Rubber Duck|ð|yellow|toy water bouncy|35576|Quack.
Paintbrush|♯|orange|tool fancy|35665|Makes everything art.
Bell|◬|yellow|musical metal loud|45565|Rings true.
Chess Piece|♞|white|toy school|45755|Thinks three moves ahead.
Light Switch|⊡|white|electronic|35555|On. Off. On. Off.
Plug|╦|grey|electronic|45555|Gets everyone connected.
Bandage|×|pink|soft|34665|Helps everyone heal.
`;

// Turn the lines above into objects the code can use.
const OBJECTS = OBJECT_LINES.trim().split('\n').map(line => {
  const [name, sym, color, tags, digits, quirk] = line.split('|');
  const d = digits.split('').map(Number);
  return { name, sym, color, tags: tags.split(' '), stats: { str: d[0], spd: d[1], smt: d[2], cha: d[3], lck: d[4] }, quirk };
});

// ----- The host -----
const HOST = { name: 'Megaphone', sym: '◁' };

// ----- Words and names -----
const TEAM_ADJ = ['Mighty', 'Soggy', 'Sparkly', 'Angry', 'Fuzzy', 'Crispy', 'Wobbly', 'Shiny', 'Grumpy', 'Speedy', 'Sneaky', 'Fancy', 'Toasty', 'Squeaky', 'Lucky', 'Spicy'];
const TEAM_NOUN = ['Waffles', 'Bolts', 'Socks', 'Noodles', 'Thumbtacks', 'Rockets', 'Pickles', 'Crayons', 'Gadgets', 'Pebbles', 'Sprinkles', 'Doorknobs', 'Marbles', 'Pretzels', 'Sporks', 'Buttons'];
const ALLIANCE_NAMES = ['The Inner Circle', 'Team Trust', 'The Shelf', 'The Junk Drawer', 'The Toolbox', 'Pantry Pact', 'The Lost & Found', 'The Back Row', 'Desk Club', 'The Recyclables', 'Night Light Crew', 'The Couch Cushions', 'Secret Society', 'The Spare Parts'];

// Episode titles, picked at random (never twice in a season if it can help it).
const EP_TITLES = [
  'Get a Grip', 'Pushing Buttons', 'Rock Bottom', 'Snap Decisions', 'On Thin Ice', 'Bounce Back', 'Sharp Turns',
  'A Recipe for Disaster', 'Battery Not Included', 'Some Assembly Required', 'Handle With Care', 'Fragile Egos',
  'Lights, Camera, Elimination', 'Out of Order', 'Batteries Low', 'Spring Cleaning', 'Lost and Found', 'Paper Thin',
  'Hot Under the Collar', 'Breaking Point', 'Two Sides of the Coin', 'Sticky Situations', 'Rolling With It',
  'Screws Loose', 'Pop Goes the Contestant', 'Spare Parts', 'Out of the Box', 'Losing My Marbles', 'Crunch Time',
  'Stirring the Pot', 'Hang in There', 'The Last Straw', 'Under Pressure', 'Full Steam Ahead', 'Shape Up',
  'Keep It Together', 'Melting Point', 'Off the Shelf', 'Wired', 'Tipping Point', 'Junk Food for Thought',
  'Dust Bunnies', 'Plugged In', 'Tied Up in Knots', 'Charging Ahead',
];

// Phrases for the Spelling Bee (all lowercase, letters and spaces only).
const TYPE_PHRASES = [
  'recycle bin', 'elimination', 'immunity', 'object show', 'vote me', 'final two', 'alliance', 'rejoin',
  'challenge', 'the host is watching', 'push them off', 'save me please', 'team spirit', 'big comeback',
  'sharp pencil', 'bouncy ball', 'falling junk', 'tower climb', 'stay out of the bin', 'popcorn time',
  'shiny trophy', 'no hard feelings', 'what a twist', 'see you in the finale', 'spare parts',
];

// What objects chat about, and the mean things they say in drama.
const TALK_TOPICS = ['snacks', 'the last challenge', 'who might go home', 'their favorite color', 'the host\'s haircut', 'life in the junk drawer', 'strategy', 'old cartoons', 'the weather', 'being recycled', 'their dreams', 'the best way to bounce'];
const INSULTS = ['"You\'re just dead weight!"', '"Nobody even likes you."', '"You only won by luck."', '"Get out of my spotlight!"', '"You\'re so last episode."', '"Even a paperclip is smarter than you."', '"I\'d vote for you to leave."', '"Nice try, nobody."'];

// ----- Dialogue: what you can say when you talk to someone -----
// `base` is how much more they like you when it goes well. Each personality
// multiplies it (REACTIONS below): 1.5 means they love that kind of line, 0.5
// means meh, below 0 means it annoys them. `you` are lines you might say;
// {topic}, {about} and {object} are filled in when you say them.
const DIALOGUE = {
  smalltalk:  { name: 'Small talk',     hint: 'Safe, small gain',               base: 6,  you: ['So... how about {topic}?', 'Crazy day, huh? Anyway, {topic}...', 'Can we talk about {topic} for a sec?'] },
  compliment: { name: 'Compliment',     hint: 'Most objects like it',           base: 10, you: ['You were amazing in that last challenge!', 'Honestly? You\'re the coolest one here.', 'Has anyone told you you\'re a really great {object}?'] },
  joke:       { name: 'Tell a joke',    hint: 'Goofy and chaotic ones love it', base: 12, you: [] }, // lines come from JOKES
  advice:     { name: 'Ask for advice', hint: 'Leaders and know-it-alls love it', base: 9, you: ['How do you stay so calm out there?', 'Any tips for the next challenge?', 'What would you do if you were me?'] },
  strategy:   { name: 'Talk strategy',  hint: 'Learn who they\'re after',       base: 8,  you: ['So... who do you think should go next?', 'Let\'s be real. Who\'s the biggest threat here?', 'If you had to vote right now, who would it be?'] },
  gossip:     { name: 'Gossip',         hint: 'Bond over someone (risky!)',     base: 11, you: ['Can you believe what {about} did?', 'Is it just me, or is {about} kind of annoying?', 'Don\'t tell anyone, but I don\'t trust {about}.'] },
  apologize:  { name: 'Apologize',      hint: 'Fixes it if they\'re mad at you', base: 0, you: ['Hey... I\'m sorry about before.', 'I was out of line. My bad.', 'Can we start over?'] },
  brag:       { name: 'Brag',           hint: '+fans, but most find it annoying', base: 6, you: ['Did you see me out there? I\'m kind of a big deal.', 'Face it, I\'m winning this whole thing.', 'My fans are going to LOVE this episode.'] },
};
const DIALOGUE_ORDER = Object.keys(DIALOGUE);

const JOKES = [
  'Why did the eraser quit? It got rubbed the wrong way!',
  'What do you call a sad cup? A tea-r jerker!',
  'Why was the calculator so good at the show? It could always count on its friends!',
  'Why did the pencil win? It was the only one with a point!',
  'What did the stapler say to the paper? "I think we should stick together."',
  'Why don\'t rocks ever lose? They take everything for granite!',
  'Why did the lamp leave the party? It was feeling a little light-headed!',
];

// How each personality reacts to each kind of line (anything missing is 1).
const REACTIONS = {
  friendly: { compliment: 1.3, joke: 1.2, advice: 1.1, strategy: 0.6, gossip: 0.4, brag: 0.4 },
  sneaky:   { compliment: 0.6, joke: 0.7, advice: 0.9, strategy: 1.6, gossip: 1.4, brag: -0.4 },
  dramatic: { compliment: 1.6, joke: 0.8, advice: 0.7, strategy: 0.7, gossip: 1.6, brag: -0.6 },
  shy:      { compliment: 1.2, joke: 0.9, advice: 1.2, strategy: 0.5, gossip: 0.3, brag: -0.5 },
  leader:   { compliment: 0.9, joke: 0.7, advice: 1.4, strategy: 1.5, gossip: 0.5, brag: -0.3 },
  goofy:    { compliment: 1.0, joke: 1.7, advice: 0.6, strategy: 0.3, gossip: 0.9, brag: 0.6 },
  hothead:  { compliment: 1.1, joke: 0.8, advice: 0.6, strategy: 0.9, gossip: 1.2, brag: -0.8 },
  knowall:  { compliment: 0.8, joke: -0.4, advice: 1.7, strategy: 1.2, gossip: 0.7, brag: -0.8 },
  loyal:    { compliment: 1.1, joke: 1.0, advice: 1.0, strategy: 1.0, gossip: -0.5, brag: 0.3 },
  chaotic:  { compliment: 0.8, joke: 1.4, advice: 0.5, strategy: 0.8, gossip: 1.5, brag: 1.0 },
};

// What they say back, by how it went.
const REPLIES = {
  love: ['"Ha! I like you."', '"You get me. You really get me."', '"Okay, you\'re officially cool."', '"Best thing I\'ve heard all day!"'],
  like: ['"Heh, nice."', '"Thanks, that\'s sweet."', '"Fair point."', '"Yeah, I can see that."'],
  meh:  ['"Uh-huh."', '"Okay...?"', '"Sure. Whatever."', '"Mm."'],
  hate: ['"Ugh. Please stop."', '"Was that supposed to be funny?"', '"Wow. No."', '"Can you not?"'],
};

// Where eliminated objects go, and what they say on the way.
const BIN = 'the Recycle Bin';
const EXIT_LINES = ['"I\'ll be BACK!"', '"This is so unfair!"', '"Tell my fans I love them!"', '"Nooooooo!"', '"Worth it."', '"At least I tried!"', '"You\'ll all regret this!"', '"See you in the rejoin!"'];
