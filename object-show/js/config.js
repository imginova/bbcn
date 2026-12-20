/* =====================================================================
   config.js: the TUNING numbers. Most balance changes happen here.

   Nothing in this file does anything by itself; the other files read
   these values. Changing one number here changes it everywhere.
   ===================================================================== */

// ----- Season size -----
const CAST_MIN = 12;
const CAST_MAX = 50;
const CAST_DEFAULT = 16;

// ----- Stats -----
// Every stat goes from 1 to 10. A STRENGTH (the mini-game an object is good
// at) counts as +2 to the stat that mini-game uses; a WEAKNESS counts as -2.
// So "effective" stats can reach 12 or drop to -1.
const STAT_MIN = 1;
const STAT_MAX = 10;
// Your object's five stats can add up to at most this many points, so you
// can't max everything (on request). The computer objects' stats add up to
// about 20-30, so 30 makes you a strong but fair contestant.
const STAT_BUDGET = 30;
const GOOD_BONUS = 2;
const BAD_PENALTY = 2;

// ----- Simulated scores -----
// When the computer plays a mini-game for an object (every object except you,
// and everyone while you're fast-forwarding), its score out of 100 is:
//   SIM_BASE + stat x SIM_PER_STAT + a random wobble of about +/- SIM_NOISE
// Luck shifts the wobble a little: lucky objects have better bad days.
const SIM_BASE = 20;
const SIM_PER_STAT = 5.5;
const SIM_NOISE = 12;

// ----- Social -----
const ACTIONS_PER_EP = 3;      // things you can do between challenges each episode (was 2; 3 since dialogue choices)
const AI_ACTION_CHANCE = 0.35; // chance that each computer object does something social each episode
const ALLIANCE_MAX = 5;        // biggest an alliance can get
const NEWS_SHOWN = 8;          // how many gossip lines the episode recap shows (yours always show)

// ----- Off screen (drama.js) -----
const EVENTS_MIN = 1;          // random events per episode: at least this many...
const EVENTS_EXTRA = 0.6;      // ...plus one more this often...
const EVENTS_BIG_CAST = 20;    // ...plus one more while at least this many are left
const EVENT_ON_YOU = 0.25;     // chance an event that can happen to anyone picks you
const CONFESSIONALS = 3;       // confessional clips per episode
const ENCOUNTER_CHANCE = 0.65; // chance someone comes up to you between challenges
const HURT = 2;                // a hurt stat counts this much lower for one episode
const PRACTICE = 1;            // practicing together counts this much higher for one episode

// ----- What the viewers remember (viewers.js) -----
// Everything that happens on the show can become a MOMENT for an object:
// viewers loved it, hated it, or both. Recent moments count most: each
// episode ago, a moment counts MOMENT_FADE times as much (0.75 = a quarter
// less every episode).
const MOMENT_FADE = 0.75;
const MOMENT_WEIGHT = 3;       // a moment's love/hate counts this many fans/haters while it's fresh
const MOMENT_KEEP = 14;        // moments remembered per object (older ones are forgotten)
const BORING_HATE = 10;        // no moments for a while: "who even is that?"
// Viewers vote mostly on personality, not on challenges (on request): each
// personality starts with its own love and hate (VIEWER_APPEAL in data.js),
// Charm adds love, and how an object BEHAVES makes most of the moments.
// Winning a challenge is only a small moment, and losing one isn't one.
const CHARM_LOVE = 2;          // love per point of Charm
const CHALLENGE_LOVE = 2;      // a challenge win's moment (a fight or going viral is 4 to 8)
const UNDERDOG_LOVE = 5;       // per time up for elimination, if never won a challenge
// Viewers get bored of the same thing over and over (on request): doing the
// same move REPEAT_LIMIT times within your last REPEAT_WINDOW moves earns
// REPEAT_HATERS haters (more each time you keep going).
const REPEAT_WINDOW = 5;
const REPEAT_LIMIT = 3;
const REPEAT_HATERS = 3;
// Moves that never bore anyone, however often you do them (on request: small talk).
const REPEAT_FREE = ['say:smalltalk'];
// POPULAR FRIENDS (on request): every object you were friendly with in the
// last PAL_EPS episodes, who likes you at least PAL_LIKE, sends PAL_SHARE of
// their own viewer love your way in viewer votes; only PAL_UP of that if
// they're up for elimination too. At most PAL_MAX in all.
const PAL_EPS = 3;
const PAL_LIKE = 10;
const PAL_SHARE = 0.15;
const PAL_UP = 0.35;
const PAL_MAX = 40;
// ...and of objects who only ever hang out with the same one or two others:
// CLIQUE_MIN_ACTS moves aimed at others in the last CLIQUE_EPS episodes, all
// at CLIQUE_MAX_PEOPLE objects or fewer, earns CLIQUE_HATERS haters.
const CLIQUE_EPS = 3;
const CLIQUE_MIN_ACTS = 5;
const CLIQUE_MAX_PEOPLE = 2;
const CLIQUE_HATERS = 4;
const ACTS_KEEP = 20;          // moves remembered per object

// ----- Fans and haters -----
// Viewers count as two numbers per object: FANS (want to save you) and HATERS
// (want you gone). "Vote to save" only looks at fans; "Viewer vote to
// eliminate" mostly looks at haters. So drama is risky in one mode and safe
// in the other.
const FANS_START = 20;         // plus 4 per point of Charm
const HATERS_START = 12;
const VOTE_SCALE = 9;          // turns fans/haters into vote counts that look like a real show

// ----- Teams -----
// Bigger casts can have more teams (on request). "Auto" gives about one
// team per TEAM_AUTO_SIZE objects; the most you can pick is one team per
// TEAM_MIN_SIZE objects, up to TEAM_COUNT_MAX.
const TEAM_COUNT_MIN = 2;
const TEAM_COUNT_MAX = 8;
const TEAM_AUTO_SIZE = 6;
const TEAM_MIN_SIZE = 4;
const teamCountMax = size => clamp(Math.floor(size / TEAM_MIN_SIZE), TEAM_COUNT_MIN, TEAM_COUNT_MAX);
const teamCountAuto = size => clamp(Math.round(size / TEAM_AUTO_SIZE), TEAM_COUNT_MIN, teamCountMax(size));
// TEAM SPIRIT: a team whose members like each other plays better together.
// Its score gets (average feeling between teammates) x TEAM_SPIRIT, kept
// between -TEAM_SPIRIT_MAX and +TEAM_SPIRIT_MAX points.
const TEAM_SPIRIT = 0.12;
const TEAM_SPIRIT_MAX = 6;
// From episode 3 on, before the merge, each episode has this chance of the
// host shuffling everyone into new teams.
const TEAM_SHUFFLE_CHANCE = 0.2;
// Forming teams by walking to a base (teamform.js): how long it lasts.
const TEAMFORM_TIME = 40;

// ----- Challenges where contestants deal with each other -----
// In those (`social` in KINDS), a computer-played score gets the object's
// popularity (how much the others like it, -100 to 100) x SOCIAL_SIM.
const SOCIAL_SIM = 0.12;
const FRIEND = 40;             // liking someone this much: you won't push, throw at or pass the potato to them

// ----- Creative challenges (creative.js) -----
// Three judges each give 0-10: the host plus two guest judges (eliminated
// contestants, or famous objects from outside the show). Each has a taste.
// A judge who knows you leans by (how they feel about you) x JUDGE_BIAS:
// up to +/-4 points from a best friend or an enemy.
const JUDGE_BIAS = 0.04;
const CREATIVE_TIME = 75;      // seconds to make your piece (Cooking: 45)

// ----- Twists (minigames.js) -----
const TWIST_CHANCE = 0.4;      // how often a challenge comes with a twist
const TWIST_SPEED = 1.4;       // Speed Round: everything runs this much faster
const TWIST_SIGHT = 6;         // Blackout: how far you can see (in steps)
const GUESS_TURN = 15;         // Guess the Number: seconds to make each guess

// ----- Elimination -----
const UP_MIN = 2;              // solo format: how many objects are up for elimination
const UP_MAX = 5;
const UP_DEFAULT = 3;
const REVEAL_STEP = 700;       // milliseconds between vote reveals
const FF_STEP = 650;           // milliseconds between fast-forwarded episodes
