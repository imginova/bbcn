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
     botMemory   the cards the bot has seen you play, { seen: { id: weight } },
                 so it can build decks that counter you

   Never throw saved things away: a card id this version doesn't know
   (from a newer or older version) stays in the collection and in your
   decks; it is only skipped when building a deck to play with.
   ===================================================================== */

const save = { crowns: 0, collection: {}, decks: [], activeDeck: null, stats: {}, memory: { seen: {} } };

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
  const mem = store.get('botMemory', null);
  save.memory = mem && mem.seen && typeof mem.seen === 'object' ? mem : { seen: {} };
}

function saveAll() {
  store.set('crowns', save.crowns);
  store.set('collection', save.collection);
  store.set('decks', save.decks);
  store.set('activeDeck', save.activeDeck);
  store.set('deck', activeDeck().cards);
  store.set('stats', save.stats);
  store.set('botMemory', save.memory);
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

// One random card of a rolled rarity, from one set (or from every set if
// `set` is left out, like for the bot's deck).
function rollCard(atLeast, set) {
  const rarity = rollRarity(atLeast);
  return pick(SET_CARDS.filter(id => CARDS[id].rarity === rarity && (!set || CARDS[id].set === set)));
}

// Buy and open a pack of one set (owner's choice: you pick which set's
// pack): 10 cards, the last one Rare or better.
function openPack(set = 'gone_foul') {
  if (save.crowns < PACK_PRICE) return null;
  save.crowns -= PACK_PRICE;
  const cards = [];
  for (let i = 0; i < PACK_SIZE; i++) cards.push(rollCard(i === PACK_SIZE - 1 ? PACK_LAST : null, set));
  for (const id of cards) save.collection[id] = owned(id) + 1;
  save.stats.packs++;
  saveAll();
  return cards;
}

// ---------- the bot's deck ----------

// How hard the bot counters you: 0 on your first match, full (1) after
// BOT_COUNTER_WINS wins (owner's choice: it grows with your wins).
const botStrength = () => Math.min(1, save.stats.wins / BOT_COUNTER_WINS);

// The bot's deck: the starter deck plus extra cards, more of them for
// every match you've won. At strength 0 the extras are random pack cards.
// As it gets stronger it swaps starter cards out and picks extras that
// counter the cards it remembers you playing (counterScore in bot.js).
function botDeck() {
  const s = botStrength();
  const memory = armyProfile(Object.entries(save.memory.seen).map(([id, w]) => ({ id, w })));
  const deck = shuffle(STARTER_DECK.slice()).slice(Math.round(s * 12));
  // Never more than 30 cards, so the counters actually get drawn.
  const size = Math.min(30, STARTER_DECK.length + Math.min(BOT_EXTRA_MAX, 6 + save.stats.wins * BOT_EXTRA_PER_WIN));
  let tries = 0;
  while (deck.length < size && tries++ < 500) {
    let id;
    if (Math.random() >= s) id = rollCard(null);
    else {
      // A smart pick: the best counter, with a little luck so decks vary.
      // It keeps a sensible mix: about 60% units, 15% battle cards and 25%
      // planning cards, picking whichever kind the deck is shortest of.
      const share = { unit: 0.6, battle: 0.15, planning: 0.25 };
      const have = t => deck.filter(d => CARDS[d].type === t).length;
      const type = Object.keys(share).sort((a, b) => (have(a) - share[a] * (deck.length + 1)) - (have(b) - share[b] * (deck.length + 1)))[0];
      const pool = SET_CARDS.filter(c => CARDS[c].type === type && deck.filter(d => d === c).length < copyLimit(c));
      const score = {};
      for (const c of pool) score[c] = counterScore(c, memory) + Math.random() * 25 - (CARDS[c].cost > START_COINS ? 15 : 0);
      id = pool.sort((a, b) => score[b] - score[a])[0];
    }
    if (id && deck.filter(d => d === id).length < copyLimit(id)) deck.push(id);
  }
  return deck;
}

// After a match, the bot remembers the cards you played. Older matches
// fade (BOT_MEMORY_FADE), so if you change decks it notices.
function rememberPlayer(S) {
  const seen = save.memory.seen;
  for (const id of Object.keys(seen)) {
    seen[id] *= BOT_MEMORY_FADE;
    if (seen[id] < 0.05) delete seen[id];
  }
  for (const [id, n] of Object.entries(S.played[0] || {})) seen[id] = +((seen[id] || 0) + n).toFixed(2);
}

// Crowns for a finished match (and the bot remembers what you played).
function matchReward(S) {
  const won = S.winner === 0;
  const crowns = (won ? REWARD_WIN : REWARD_LOSS) + S.score[0] * REWARD_ROUND;
  save.crowns += crowns;
  if (won) save.stats.wins++; else save.stats.losses++;
  rememberPlayer(S);
  saveAll();
  return crowns;
}
