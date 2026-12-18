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
const ACTIONS_PER_EP = 2;      // things you can do between challenges each episode
const AI_ACTION_CHANCE = 0.35; // chance that each computer object does something social each episode
const ALLIANCE_MAX = 5;        // biggest an alliance can get
const NEWS_SHOWN = 8;          // how many gossip lines the episode recap shows (yours always show)

// ----- Fans and haters -----
// Viewers count as two numbers per object: FANS (want to save you) and HATERS
// (want you gone). "Vote to save" only looks at fans; "Viewer vote to
// eliminate" mostly looks at haters. So drama is risky in one mode and safe
// in the other.
const FANS_START = 20;         // plus 4 per point of Charm
const HATERS_START = 12;
const VOTE_SCALE = 9;          // turns fans/haters into vote counts that look like a real show

// ----- Teams -----
const TEAM_COUNT_MIN = 2;
const TEAM_COUNT_MAX = 4;

// ----- Elimination -----
const UP_MIN = 2;              // solo format: how many objects are up for elimination
const UP_MAX = 5;
const UP_DEFAULT = 3;
const REVEAL_STEP = 700;       // milliseconds between vote reveals
const FF_STEP = 650;           // milliseconds between fast-forwarded episodes
