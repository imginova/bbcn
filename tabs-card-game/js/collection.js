/* =====================================================================
   collection.js: your cards, your deck, crowns and packs.

   Everything here is saved in the browser with `store` (helpers.js):
     crowns      what you spend on packs (earned from matches)
     collection  how many of each card you own, like { peasant: 7 }
     decks       your saved decks, each { id, name, cards: [card ids] }
     activeDeck  the id of the deck you battle with
     deck        a copy of the active deck's cards (the only deck older
                 versions knew about, kept so they still work)
     stats       matches won, lost and packs opened

   Never throw saved things away: a card id this version doesn't know
   (from a newer or older version) stays in the collection and in your
   decks; it is only skipped when building a deck to play with.
   ===================================================================== */

const save = { crowns: 0, collection: {}, decks: [], activeDeck: null, stats: {} };

function loadSave() {
  save.crowns = store.get('crowns', START_CROWNS);
  save.collection = store.get('collection', null);
  if (!save.collection) {
    // First visit: you own exactly the starter deck.
    save.collection = {};
    for (const id of STARTER_DECK) save.collection[id] = (save.collection[id] || 0) + 1;
    store.set('collection', save.collection);
  }
  // Saved decks. A save from before there were several decks has only
  // `deck`: it becomes your first deck, "My deck".
  const decks = store.get('decks', null);
  save.decks = Array.isArray(decks) ? decks.filter(d => d && Array.isArray(d.cards)) : [];
  if (!save.decks.length) {
    save.decks = [{ id: newDeckId(), name: 'My deck', cards: (store.get('deck', null) || STARTER_DECK).slice() }];
  }
  save.activeDeck = store.get('activeDeck', null);
  if (!deckById(save.activeDeck)) save.activeDeck = save.decks[0].id;
  save.stats = Object.assign({ wins: 0, losses: 0, packs: 0 }, store.get('stats', {}));
}

function saveAll() {
  store.set('crowns', save.crowns);
  store.set('collection', save.collection);
  store.set('decks', save.decks);
  store.set('activeDeck', save.activeDeck);
  store.set('deck', activeDeck().cards);
  store.set('stats', save.stats);
}

const owned = id => save.collection[id] || 0;

// ---------- decks ----------

// A new, unique id for a deck, like "d1k3x9a".
const newDeckId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const deckById = id => save.decks.find(d => d.id === id);
const activeDeck = () => deckById(save.activeDeck) || save.decks[0];

// The cards of a deck you can actually play with: only cards this version
// knows, that you own, within the copy limit.
function playableCards(cards) {
  const count = {};
  return cards.filter(id => {
    if (!CARDS[id]) return false;
    count[id] = (count[id] || 0) + 1;
    return count[id] <= Math.min(owned(id), copyLimit(id));
  });
}

// What's wrong with a deck, or '' if it can battle.
function deckProblemFor(cards) {
  const n = playableCards(cards).length;
  if (n < DECK_MIN) return `Needs at least ${DECK_MIN} cards (it has ${n}).`;
  if (n > DECK_MAX) return `Can hold at most ${DECK_MAX} cards.`;
  return '';
}

// The active deck, the one "Battle the bot" uses.
const playableDeck = () => playableCards(activeDeck().cards);
const deckProblem = () => deckProblemFor(activeDeck().cards);

// Can one more copy of a card go into these cards?
const canAddCard = (cards, id) =>
  playableCards(cards).length < DECK_MAX && cards.filter(d => d === id).length < Math.min(owned(id), copyLimit(id));

// Save a deck: a new one (no id) or changes to an old one. Returns its id,
// or null if every deck slot is full.
function storeDeck(id, name, cards) {
  const d = deckById(id);
  if (d) Object.assign(d, { name, cards: cards.slice() });
  else {
    if (save.decks.length >= DECK_SLOTS) return null;
    id = newDeckId();
    save.decks.push({ id, name, cards: cards.slice() });
  }
  saveAll();
  return id;
}

// Delete a deck (you always keep at least one). If it was the active
// deck, your first deck becomes active.
function deleteDeck(id) {
  if (save.decks.length <= 1) return false;
  save.decks = save.decks.filter(d => d.id !== id);
  if (!deckById(save.activeDeck)) save.activeDeck = save.decks[0].id;
  saveAll();
  return true;
}

function setActiveDeck(id) {
  if (!deckById(id)) return;
  save.activeDeck = id;
  saveAll();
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
