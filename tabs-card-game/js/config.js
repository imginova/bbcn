/* =====================================================================
   config.js: the numbers to tweak.

   Most balance changes happen here or in cards.js (each card's own
   numbers). Values marked "default" were Claude's choice where the
   owner's rules didn't say; change them freely.
   ===================================================================== */

// ---------- the board ----------
// 12 columns by 8 rows. You set up on the left, the bot on the right.
const BOARD_W = 12;
const BOARD_H = 8;
const ZONE_W = 3;            // each side places units in its own 3 columns (default)

// ---------- a match ----------
const START_COINS = 1000;    // every round, both players start with this many coins
const START_HAND = 5;        // cards in hand at the start of a round
const ACTIONS = 3;           // actions per planning turn (playing a card is one action)
const WINS_NEEDED = 3;       // first to 3 round wins takes the match
const NO_DAMAGE_LIMIT = 15;  // 15 turns in a row with no damage = a draw round
// A battle that reaches 60 turns (30 each) is a draw. Some battles would
// otherwise never end: a Healer keeping a unit alive against Chickens deals
// damage every turn, so the no-damage rule never kicks in. In 1,900 test
// battles half ended within 11 turns and 9 in 10 within 35 (default).
const BATTLE_TURN_LIMIT = 60;
const BATTLE_CARDS_PER_TURN = 1;  // battle action cards you may play per battle turn (default)
const PLAN_TURN_CAP = 12;    // each player gets at most 12 planning turns a round (owner's rule)

// ---------- shields ----------
// How much of a hit to the FRONT of a shield it blocks, by damage type.
// "above" (thrown over, dropped from the sky) always gets past.
// Bullets (Musketeer) go straight through (owner's choice).
const SHIELD_BLOCK = { arrow: 1, blunt: 0.75, sharp: 0.5, above: 0, bullet: 0 };

// ---------- decks ----------
const DECK_MAX = 50;
const DECK_MIN = 20;         // so a round never runs out of cards straight away (default)
const COPY_MAX = 5;          // copies of one card in a deck
const LEGEND_MAX = 3;        // copies of one Legendary card
const DECK_SLOTS = 12;       // how many decks you can save (default)

// ---------- packs and crowns ----------
// Crowns are what you earn from matches and spend on packs. They are not
// the same as the 1000 coins you spend inside a round. (All defaults.)
const START_CROWNS = 200;    // enough for 2 packs on your first visit
const PACK_PRICE = 100;
const PACK_SIZE = 10;        // owner's choice
const PACK_LAST = 'rare';    // the last card of a pack is at least this rare (owner's choice)
const REWARD_WIN = 150;      // crowns for winning a match
const REWARD_LOSS = 50;      // crowns for losing one
const REWARD_ROUND = 20;     // extra crowns per round you won

// The chance of each rarity for one card in a pack (they add up to 100).
// The last card of every pack skips the rarities below PACK_LAST.
const RARITY_ODDS = { common: 58, uncommon: 26, rare: 10, epic: 4.5, legendary: 1.5 };

// ---------- the bot ----------
const BOT_STEP_MS = 420;     // pause between the bot's actions, so you can follow them
const BOT_EXTRA_PER_WIN = 4; // the bot's deck gets 4 more pack cards for every match you've won
const BOT_EXTRA_MAX = 30;
// The bot counters you harder as you win (owner's choice): its counter
// strength goes from 0 (your first match) to full after this many wins.
const BOT_COUNTER_WINS = 8;
const BOT_MEMORY_FADE = 0.8;  // each match, older memories of your cards count 80% as much
