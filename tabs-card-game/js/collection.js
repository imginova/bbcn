/* =====================================================================
   collection.js: your cards, your deck, crowns and packs.

   Everything here is saved in the browser with `store` (helpers.js):
     crowns      what you spend on packs (earned from matches)
     collection  how many of each card you own, like { peasant: 7 }
     deck        the card ids in your deck
     stats       matches won, lost and packs opened

   Never throw saved things away: a card id this version doesn't know
   (from a newer or older version) stays in the collection; it is only
   skipped when building a deck to play with.
   ===================================================================== */

const save = { crowns: 0, collection: {}, deck: [], stats: {} };

function loadSave() {
  save.crowns = store.get('crowns', START_CROWNS);
  save.collection = store.get('collection', null);
  if (!save.collection) {
    // First visit: you own exactly the starter deck.
    save.collection = {};
    for (const id of STARTER_DECK) save.collection[id] = (save.collection[id] || 0) + 1;
    store.set('collection', save.collection);
  }
  save.deck = store.get('deck', null) || STARTER_DECK.slice();
  save.stats = Object.assign({ wins: 0, losses: 0, packs: 0 }, store.get('stats', {}));
}

function saveAll() {
  store.set('crowns', save.crowns);
  store.set('collection', save.collection);
  store.set('deck', save.deck);
  store.set('stats', save.stats);
}

const owned = id => save.collection[id] || 0;
const inDeck = id => save.deck.filter(d => d === id).length;

// The deck to play with: only cards this version knows and you own.
function playableDeck() {
  const count = {};
  return save.deck.filter(id => {
    if (!CARDS[id]) return false;
    count[id] = (count[id] || 0) + 1;
    return count[id] <= Math.min(owned(id), copyLimit(id));
  });
}

// What's wrong with your deck, or '' if it's fine.
function deckProblem() {
  const n = playableDeck().length;
  if (n < DECK_MIN) return `Your deck needs at least ${DECK_MIN} cards (it has ${n}).`;
  if (n > DECK_MAX) return `Your deck can hold at most ${DECK_MAX} cards.`;
  return '';
}

// Add or remove one copy of a card. Returns false if it isn't allowed.
function deckAdd(id) {
  if (save.deck.length >= DECK_MAX || inDeck(id) >= Math.min(owned(id), copyLimit(id))) return false;
  save.deck.push(id);
  saveAll();
  return true;
}
function deckRemove(id) {
  const i = save.deck.lastIndexOf(id);
  if (i < 0) return false;
  save.deck.splice(i, 1);
  saveAll();
  return true;
}

// ---------- packs ----------

// Roll one card's rarity. `atLeast` leaves out everything less rare:
// 'rare' means only Rare, Epic or Legendary can come up.
function rollRarity(atLeast) {
  const floor = atLeast ? RARITIES.indexOf(atLeast) : 0;
  const pool = Object.entries(RARITY_ODDS).filter(([r]) => RARITIES.indexOf(r) >= floor);
  let roll = Math.random() * pool.reduce((sum, [, w]) => sum + w, 0);
  for (const [r, w] of pool) { roll -= w; if (roll < 0) return r; }
  return pool[pool.length - 1][0];
}

function rollCard(atLeast) {
  const rarity = rollRarity(atLeast);
  return pick(SET_CARDS.filter(id => CARDS[id].rarity === rarity));
}

// Buy and open a pack: 10 cards, the last one Rare or better.
function openPack() {
  if (save.crowns < PACK_PRICE) return null;
  save.crowns -= PACK_PRICE;
  const cards = [];
  for (let i = 0; i < PACK_SIZE; i++) cards.push(rollCard(i === PACK_SIZE - 1 ? PACK_LAST : null));
  for (const id of cards) save.collection[id] = owned(id) + 1;
  save.stats.packs++;
  saveAll();
  return cards;
}

// The bot's deck: the starter deck plus some pack cards, more of them
// for every match you've won, so it keeps up with you (default).
function botDeck() {
  const deck = STARTER_DECK.slice();
  const extra = Math.min(BOT_EXTRA_MAX, 6 + save.stats.wins * BOT_EXTRA_PER_WIN);
  let tries = 0;
  while (deck.length < STARTER_DECK.length + extra && tries++ < 500) {
    const id = rollCard(null);
    if (deck.filter(d => d === id).length < copyLimit(id) && deck.length < DECK_MAX) deck.push(id);
  }
  return deck;
}

// Crowns for a finished match.
function matchReward(S) {
  const won = S.winner === 0;
  const crowns = (won ? REWARD_WIN : REWARD_LOSS) + S.score[0] * REWARD_ROUND;
  save.crowns += crowns;
  if (won) save.stats.wins++; else save.stats.losses++;
  saveAll();
  return crowns;
}
