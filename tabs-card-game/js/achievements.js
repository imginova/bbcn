/* =====================================================================
   achievements.js: the achievements, and the crowns they pay.

   The list was drafted by Claude and approved by the owner (2026-12-28).
   Each achievement pays its crowns once, the moment it is earned.

   How it works: `checkAchievements(S)` looks at your saved stats, your
   collection and (during a match) S.feats, which rules.js fills in as
   things happen. Anything newly true is marked earned, its crowns are
   added, and the list of new ones goes back to screens.js to show.
   It's safe to call as often as you like: an achievement can only be
   earned once.

   Past play counts (owner's choice): when the game starts, everything
   your saved stats and cards can already prove (matches won, packs
   opened, cards owned) is earned straight away.

   Saved in the browser as `achievements`: { id: the date it was earned }.
   Never throw saved ones away, even ids this version doesn't know.
   ===================================================================== */

// The groups, in the order the Achievements screen shows them.
const ACH_GROUPS = { start: 'Getting started', progress: 'Progress', match: 'In a match' };

// Helpers for the checks below.
const feat = (S, key) => S && S.feats ? S.feats[0][key] : 0;           // your feats this match
const youWonMatch = S => !!S && S.phase === 'matchOver' && S.winner === 0;
const ownCount = ids => ids.filter(id => owned(id) > 0).length;
// Collector and Completionist are about the first set, Gone Foul, so a new
// set doesn't move the goalposts.
const GONE_FOUL_CARDS = cardsOfSet('gone_foul');
const COMMONS = GONE_FOUL_CARDS.filter(id => CARDS[id].rarity === 'common');

// A deck counts as "built by you" if it's playable and isn't the starter
// deck. Any of your saved decks counts.
function deckIsYours() {
  const sort = d => d.slice().sort().join();
  return save.decks.some(d => !deckProblemFor(d.cards) && sort(d.cards) !== sort(STARTER_DECK));
}

// Each achievement: id, name, what to do, crowns, group, a `done(S)` check,
// and for counting ones a `progress()` that gives [how many, goal].
const ACHIEVEMENTS = [
  // ---------- getting started ----------
  { id: 'first_blood', name: 'First Blood', desc: 'Win a round.', crowns: 25, group: 'start',
    // A won match means you won rounds too, so past wins count.
    done: S => (!!S && S.roundWinner === 0 && (S.phase === 'roundOver' || S.phase === 'matchOver')) || save.stats.wins >= 1 },
  { id: 'victory', name: 'Victory', desc: 'Win a match.', crowns: 50, group: 'start',
    done: () => save.stats.wins >= 1 },
  { id: 'pack_rat', name: 'Pack Rat', desc: 'Open a pack.', crowns: 25, group: 'start',
    done: () => save.stats.packs >= 1 },
  { id: 'deck_builder', name: 'Deck Builder', desc: 'Save a deck of your own (a playable one that isn\'t the starter deck).', crowns: 25, group: 'start',
    done: deckIsYours },

  // ---------- progress ----------
  { id: 'veteran', name: 'Veteran', desc: 'Win 5 matches.', crowns: 100, group: 'progress',
    done: () => save.stats.wins >= 5, progress: () => [save.stats.wins, 5] },
  { id: 'warlord', name: 'Warlord', desc: 'Win 25 matches.', crowns: 300, group: 'progress',
    done: () => save.stats.wins >= 25, progress: () => [save.stats.wins, 25] },
  { id: 'legendary_pull', name: 'Legendary Pull', desc: 'Get a Legendary card.', crowns: 100, group: 'progress',
    done: () => SET_CARDS.some(id => CARDS[id].rarity === 'legendary' && owned(id) > 0) },
  { id: 'collector', name: 'Collector', desc: 'Own every Common card in Gone Foul.', crowns: 100, group: 'progress',
    done: () => ownCount(COMMONS) === COMMONS.length, progress: () => [ownCount(COMMONS), COMMONS.length] },
  { id: 'completionist', name: 'Completionist', desc: 'Own every card in Gone Foul.', crowns: 500, group: 'progress',
    done: () => ownCount(GONE_FOUL_CARDS) === GONE_FOUL_CARDS.length, progress: () => [ownCount(GONE_FOUL_CARDS), GONE_FOUL_CARDS.length] },

  // ---------- in a match ----------
  { id: 'flawless', name: 'Flawless', desc: 'Win a match 3–0.', crowns: 150, group: 'match',
    done: S => youWonMatch(S) && S.score[1] === 0 },
  { id: 'comeback', name: 'Comeback', desc: 'Win a match after being down 0–2.', crowns: 150, group: 'match',
    done: S => youWonMatch(S) && feat(S, 'wasDown') },
  { id: 'penny_pincher', name: 'Penny Pincher', desc: 'Win a round after spending 500 coins or less.', crowns: 100, group: 'match',
    done: S => !!feat(S, 'pinch') },
  { id: 'chicken_army', name: 'Chicken Army', desc: 'Have 10 of your Chickens on the board at once.', crowns: 100, group: 'match',
    done: S => feat(S, 'chickens') >= 10 },
  { id: 'poacher_spree', name: 'Poacher Spree', desc: 'Get 3 kills with one Poacher in one turn.', crowns: 100, group: 'match',
    done: S => feat(S, 'poacherKills') >= 3 },
  { id: 'peasant_power', name: 'Peasant Power', desc: 'Win a round where every unit you placed was a Peasant.', crowns: 100, group: 'match',
    done: S => !!feat(S, 'peasantsOnly') },
  { id: 'giant_slayer', name: 'Giant Slayer', desc: 'Defeat an enemy Ice Giant.', crowns: 100, group: 'match',
    done: S => feat(S, 'giants') >= 1 },
];

// What you've earned: { id: 'YYYY-MM-DD' }. Filled by loadAchievements.
let earned = {};

function loadAchievements() {
  const saved = store.get('achievements', {});
  earned = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
}

// Check everything; earn and pay for whatever just came true.
// Returns the newly earned achievements (usually none).
function checkAchievements(S) {
  const fresh = [];
  for (const a of ACHIEVEMENTS) {
    if (earned[a.id]) continue;
    let ok = false;
    try { ok = a.done(S); } catch (e) { ok = false; }   // a broken check never stops the game
    if (!ok) continue;
    earned[a.id] = new Date().toISOString().slice(0, 10);
    save.crowns += a.crowns;
    fresh.push(a);
  }
  if (fresh.length) {
    store.set('achievements', earned);
    saveAll();
  }
  return fresh;
}

// For the Achievements screen.
const achEarnedCount = () => ACHIEVEMENTS.filter(a => earned[a.id]).length;
const achCrownsEarned = () => ACHIEVEMENTS.filter(a => earned[a.id]).reduce((sum, a) => sum + a.crowns, 0);
