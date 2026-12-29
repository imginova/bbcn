# TABS Card Battle: project handoff

This file holds what a new Claude session, or a person, needs to keep working on this game. Claude Code reads `CLAUDE.md` automatically when it starts in this folder. [`README.md`](README.md) is the beginner-friendly guide, and [`GONE_FOUL.md`](GONE_FOUL.md) is the owner's card set and rules.

## What this is

**TABS Card Battle** (a working title; the owner can rename it) is a free, browser-based **card game based on Totally Accurate Battle Simulator**, started on 2026-12-28 in the `tabs-card-game/` folder of the BBCN repository (https://github.com/imginova/bbcn, public). You play a match against a computer bot: first to 3 round wins. Each round has a **planning** phase (spend 1000 coins on units, battle cards and planning cards) and a turn-based **battle** on a 12 × 8 board.

- **Look:** a dark war-table with a grassy 12 × 8 battlefield, blue for you and red for the bot, a color per rarity; Lilita One for headings and Rubik for text. Units are colored tiles with a 3-letter `tag`, HP and a shield mark. An ASCII version was tried on 2026-12-28 and undone on request the same day, so keep this look unless the owner asks.
- **Owner:** the `imginova` GitHub account (Jake Harris's son). New to programming: explain changes in plain language and avoid jargon.
- **The owner designs the cards and rules.** The first set is **Gone Foul** (`GONE_FOUL.md`). Cards marked "(new)" / `added: true` are real TABS units Claude added on request. New units must be units that exist in TABS.
- **It must say it's an unofficial fan game** ("Not affiliated with Landfall or Totally Accurate Battle Simulator", on the title screen). It stays free.
- **Public website:** https://imginova.github.io/bbcn/tabs-card-game/ (updates when a pull request is merged into `main`).
- **Private Artifact link:** https://claude.ai/artifact/CUcrFhsVHLt9hcfkFqcMP1 (only the owner and people they share it with can open it; see "Publishing" below).

## Working agreements

- **Make a plan before big features**, and ask about genuinely ambiguous design choices. When the owner's rules leave a gap, fill it with the simplest fair rule, mark it as a **default** (in a comment and in the list below), and tell the owner.
- **Commit only when asked.** After each change, ask "Commit these changes?". Commit as `imginova <107283216+imginova@users.noreply.github.com>`. No work email may appear in files or commits.
- **Never wipe saved progress.** Unknown card ids stay in the saved collection; they're only skipped when building a deck to play with (`playableDeck`).
- **After every change, republish the private Artifact link.**
- **Keep the split by job and keep the comments**, in the same beginner-friendly style. Keep `GONE_FOUL.md` in step with `cards.js`.

## Rules decided by the owner

Decks of up to 50 cards (5 copies, 3 for Legendary), cards from packs, a basic starter deck. Every round both players start with 1000 coins and a fresh shuffled deck (owner's choice: "fresh start"), 5 cards in hand, draw 1 per planning turn (only in planning), 3 actions per turn, taking turns. You're done planning the moment you reach 0 coins, have no moves, pass, or finish 12 planning turns. Battle cards must be bought in planning; units can't be placed in battle. In battle players move units and **pick each attack's target** (owner's choice). Last player with units wins the round; 15 turns without damage or both armies wiped out = draw, nobody gets a point. No ragdoll randomness or knockback. Shields block hits to their front: arrow 100%, blunt 75%, sharp 50%; from above or from the side/behind gets through; only the Protector's shield breaks. Summons appear wherever there's space. A speed of 1.5 alternates 1 and 2.

## Defaults (Claude's choices; change on request)

- Board 12 × 8, each side sets up in its own 3 columns; moves are up/down/left/right; range counts diagonals (and measures between the closest tiles of big units).
- Units face the enemy's side; a hit counts as the shield's front only if the attacker stands fully in front. Battle cards always hit from the enemy's side.
- Quick Draw doesn't use an action (default). It can also be played on the opponent's planning turn (owner's buff, 2026-12-28: `canPlay` lets it skip the whose-turn check; the bot only plays it on its own turn). 1 battle card per battle turn. Planning starter switches each round (round 1 random); whoever planned second moves first in battle. Planning turn limit: each player gets at most 12 planning turns a round (owner's rule, 2026-12-28, `PLAN_TURN_CAP`; it was a 40-turn safety net). Counted per player (default reading); the status bar shows "turn n/12".
- A Protector's shield loses whatever it blocks. Fire from Fireball burns at the start of the caster's next 3 turns. Battle cards only hit enemies.
- Damage types the owner didn't give: Knight blunt; Chicken Knight and King Chicken sharp; Ice Giant stomps from above (a 2 × 2 area with the target tile at its top-left). Catapult and Ice Giant attack every other turn (`cool`).
- Poacher (owner's change, 2026-12-28: "if it gets a kill it can attack again"; it used to move again): each kill resets `attacked` in `attack`, so kills can chain; it still can't move after attacking (default). The bot needs no change, since it attacks whenever `attackTargets` has a target.
- Chicken Man Man summons on its 1st, 3rd, 5th... turn. King Chicken knights after every move. Bank Robbers' Peasants can't act the turn they appear.
- Packs (owner's choice, 2026-12-28): **10 cards, the last one Rare or better** (`PACK_SIZE`, `PACK_LAST`); in 2000 test packs the last card was Rare 63%, Epic 27%, Legendary 10%.
- Saved decks (owner's request, 2026-12-28: "saving decks and individual decks" with "a more conventional deck making interface"; asked for the layout, they said "whatever PvZ Heroes does"): up to `DECK_SLOTS` (12, default) named decks shown as tiles; **one active deck** for battles (owner's choice), and only finished decks can be made active; unfinished decks can be saved (owner's choice). The builder has the collection on the left (cost order, rarity and type chips, search, "show cards I don't own") and the deck list on the right (cost, name, ×count; click a row to take one out), plus "Add starter cards" and Clear. The PvZ Heroes wiki pages didn't describe its deck screens, so this layout is from memory of that game and common deck builders. Deck Builder achievement: any saved deck that's playable and isn't the starter deck.
- Achievements (owner asked for "achievements that give crowns", 2026-12-28; Claude drafted the 16 and the owner approved the list): Getting started (First Blood 25, Victory 50, Pack Rat 25, Deck Builder 25), Progress (Veteran 5 wins 100, Warlord 25 wins 300, Legendary Pull 100, Collector every Common 100, Completionist every card 500), In a match (Flawless 3–0 150, Comeback from 0–2 150, Penny Pincher a round won spending ≤ 500 coins 100, Chicken Army 10 of your Chickens/Chicken Knights at once 100, Poacher Spree 3 kills in a turn 100, Peasant Power a round won with only Peasants placed 100, Giant Slayer 100). Each pays once. **Past play counts** (owner's choice): at start-up, saved stats and cards can earn them (First Blood counts from 1 match win). "Spent" counts card costs only, not coins lost to Pillage. "Deck Builder" = a playable deck that isn't the starter deck.
- Crowns: start 200, pack 100 (kept the same when packs went from 5 to 10 cards), win 150, loss 50, +20 per round won. Rarity odds in `RARITY_ODDS`. The bot's deck is the starter deck plus 6 pack cards, +4 per match you've won (max 30).
- Starter deck: 5 Peasant, 4 Squire, 3 Protector, 2 Poacher, 3 Halfling, 1 Farmer, 2 Harvest (it had 6 Peasants, over the 5-copy limit). Minimum deck size 20.

## How the code is organized

`index.html` (a page **fragment**: no doctype/html/head/body), `style.css`, and classic scripts in `js/` loaded in order, sharing the global scope (so **names must be unique across files**):

1. `helpers.js`: `$`, `store` (prefix `tabscards:`), `pick`, `randInt`, `shuffle`, `esc`.
2. `config.js`: every tunable number.
3. `cards.js`: `CARDS` (each card's numbers), `SET_CARDS`, `STARTER_DECK`, `copyLimit`.
4. `rules.js`: the match rules, with **no DOM access**, so the bot and tests use the same code. State `S`; `newMatch`, `startRound`, planning (`canPlay`, `planTargets`, `playCard`, `passPlanning`, `endPlanningTurn`), battle (`moveTargets`, `moveUnit`, `attackTargets`, `attack`, `dealDamage`, `playBattleCard`, `endBattleTurn`), `endRound`. Special abilities are found by card id in `beginBattleTurn`, `moveUnit`, `attack`, `dealDamage` and `playCard`.
5. `bot.js`: `botPlanStep` / `botBattleStep`, one move per call.
6. `collection.js`: `save` (crowns, collection, `decks` `[{ id, name, cards }]`, `activeDeck`, stats; the old `deck` key is still written as a copy of the active deck so older versions keep working, and a save with only `deck` becomes "My deck"), `playableCards`/`deckProblemFor` (and `playableDeck`/`deckProblem` for the active deck), `canAddCard`, `storeDeck`, `deleteDeck` (never the last one), `setActiveDeck`, `openPack`, `botDeck`, `matchReward`.
7. `achievements.js`: `ACHIEVEMENTS` (16, each with a `done(S)` check, some with `progress()`), `earned` (store key `achievements`, `{ id: date }`), `loadAchievements`, `checkAchievements(S)` (pays crowns, returns the new ones). In-match feats come from `S.feats[0/1]`, which `rules.js` fills in.
8. `render.js`: `ui` (selection), `S`, `cardHtml`, `renderMatch` (the board is a CSS grid of `.cell` tiles with `data-x`/`data-y`, and units are `.unit` buttons placed on top by percentage).
9. `screens.js`: `show`, the Decks screen (`renderDecks`: tiles with a cover = the priciest unit, Edit, Make active (finished decks only), Copy, Delete with a second click), the deck builder (`openBuilder`, `renderBuilder`, `builderAdd`/`builderRemove`/`builderStarter`/`builderSave`; it edits a copy in `builder`, so Cancel can throw changes away), pack and achievements screens, `checkAch` (checks and pops up a `toast`; called from `afterMove`, `runBot`, `showRoundOver`, packs, deck changes and `boot`), `startMatch`, `afterMove` (decides what happens after each move), `runBot` (bot steps on a timer), the round-over panel.
10. `input.js`: clicks and Escape.
11. `main.js`: `boot()` and the test hook `window.tabsCards`.

**To add a card:** add it to `CARDS` (and `GONE_FOUL.md`); if it does something special, add a rule by its id in `rules.js` and teach `bot.js` how much it wants it (`botWant`).

## Testing (2026-12-28)

No Node.js or Python on this Windows computer. A PowerShell `HttpListener` script (session scratchpad) served the folder at `http://127.0.0.1:8793/`, adding a doctype in front of the fragment, for the browser pane. Tested in the page with scripts: 60 bot-vs-bot matches (no errors or stuck matches); 27 rule checks (shield front/behind/arrow/above, the Protector's shield, Super Peasant, Bank Robbers, Ice Giant's area and reload, Wheelbarrow's charge, speed 1.5, Chicken Man, King Chicken, Chicken Man Man every other turn, Fireball and its fire, Chicken Bomb, Arrow Volley vs a shield, Healer, Quick Draw without actions, Pillage ending a player at 0, Pocket Chicken Man, 0 coins ending planning, Social Pressure); a round played through the real buttons; round over, match over (reward paid once), packs, deck building; phone width (375 px, no sideways scroll). **Not tested:** a person playing a whole match, touch play, balance. Achievements (2026-12-28): a fake old save (6 wins, 2 packs, an Ice Giant, an unknown card id) earned exactly First Blood, Victory, Pack Rat, Veteran and Legendary Pull (+300), kept the unknown card, and paid nothing twice on reload; every in-match feat was checked in the rules; the pop-up, Deck Builder through the + button, 30 bot matches and phone width all worked.

## Hosting

On the public site at https://imginova.github.io/bbcn/tabs-card-game/ (added 2026-12-28, on request). BBCN's `.github/workflows/deploy.yml` (at the repository root) syntax-checks this folder and runs `tools/build.js`, which copies the files into `dist/`, wraps the `index.html` fragment in a doctype skeleton and adds `?v=` fingerprints so browsers fetch changed files; the workflow then copies `dist/` to `dist/tabs-card-game` of the site. The saves use the prefix `tabscards:`, so they don't mix with the other games. **Changes go live when their pull request is merged into `main`.**

## Publishing (the private Artifact link)

Publish `file_path: index.html` with `style.css` and all 11 `js/*.js` in `files`, each mapped to the same path. From a new session, first `read` the artifact by its URL, then publish with that `url`.
