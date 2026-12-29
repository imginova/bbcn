# TABS Card Battle

An unofficial fan card game based on **Totally Accurate Battle Simulator**. Not affiliated with Landfall. Build an army with 1000 coins, then fight it out turn by turn against a computer bot. First to win 3 rounds wins the match.

## How to play it

Double-click `index.html` to open it in your browser. No installing needed.

- **Battle the bot** starts a match. The bot remembers the cards you play and counters them harder the more you win.
- **Decks** shows your saved decks (up to 12). Edit one or make a new one: click your cards to add them, and click a row in the deck list to take a card out. A deck needs 20 to 50 cards. The **active** deck is the one you battle with.
- **Collection** shows every card in both sets: the ones you own (and how many) and the ones you haven't found yet, by rarity then set.
- **Open packs** spends crowns on 10 new cards (the last one Rare or better). You earn crowns by playing matches and from achievements.
- **Achievements** lists feats that pay extra crowns, like winning a round with only Peasants.
- **How to play** explains the rules.

Your cards, decks and crowns are saved in your browser.

## The files, and what each one does

| File | Its job |
|---|---|
| `index.html` | What's on the page: the screens and buttons |
| `style.css` | How it looks: colors, fonts, the board |
| `GONE_FOUL.md` | The first card set and the rules, written out |
| `GOOD_BAD_OLD.md` | The second card set, The good, the bad, and the old |
| `js/helpers.js` | Tiny tools every other file uses |
| `js/config.js` | Numbers to tweak: board size, coins, pack prices |
| `js/cards.js` | Every card, its numbers, and the numbers inside each ability |
| `js/rules.js` | The rules of a match (it never touches the page) |
| `js/bot.js` | The computer opponent, and how it counters your cards |
| `js/collection.js` | Your cards, saved decks, crowns, packs and the bot's deck |
| `js/achievements.js` | The achievements and the crowns they pay |
| `js/render.js` | Draws the board, your hand and the cards |
| `js/screens.js` | Switching screens and the flow of a match |
| `js/input.js` | What happens when you click |
| `js/main.js` | Starts everything |

**Want to change a card?** Its numbers are in `js/cards.js`. Change one, save, and reload the page.
