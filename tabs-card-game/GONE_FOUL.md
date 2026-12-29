# Gone Foul: the first set

A card game based on **Totally Accurate Battle Simulator** (TABS). The rules and cards are the owner's design. Cards marked **(new)** were added by Claude on request, using real TABS units; their numbers are suggestions to change freely. Anything marked **?** still needs deciding.

## How a game works

**Decks**
- A deck holds up to **50 cards**, with at most **5 copies** of a card (**3** for Legendary).
- You get new cards by **opening packs**. Everyone starts with the same basic starter deck.

**Match:** first player to win **3 rounds** wins. A draw round gives nobody a point.

**Planning phase** (players take turns)
- Both players start every round with **1000 coins**.
- You start with **5 cards** in hand and **draw 1** at the start of each of your turns. There's no hand limit. You can only draw during planning.
- Each turn you get **3 actions**. Playing a card is one action.
- Units are placed on your side of the board when played.
- **Battle action cards** must be bought during planning; they're set aside for the battle. Nothing can be bought during battle.
- You're done **the moment you reach 0 coins**, when you have no moves left, when you pass, or after your 12th planning turn. Planning ends when both players are done.

**Battle phase** (players take turns)
- On your turn you move your units and play battle action cards. Units can't be placed during battle.
- Summoned units (chickens, snakes and so on) appear as long as there's space for them.
- **Last player with units left wins the round.** If no damage is done for **15 turns**, or both sides are wiped out at once, the round is a draw.

**Speed:** a unit with no listed speed has **1**. A speed of 1.5 alternates: 1 tile, then 2, then 1, and so on.

## Damage and shields

Every attack is **arrow**, **blunt** (melee), **sharp** (melee) or **from above**.

| Attack | Blocked by a shield |
|---|---|
| Arrow | 100% |
| Blunt melee | 75% |
| Sharp melee | 50% |
| From above, or not hitting the front of the shield | 0% (full damage) |

- **Sharp:** Squire, Snake bite, Chicken (and the new Halfling, Farmer and Harvester). Other melee is blunt.
- **Only the Protector's shield can break.** It holds 20; my reading is that whatever it blocks comes off those 20. Every other shield lasts forever.

## Cards

### Common

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Peasant | Unit | 30 | HP 5 · ATK 3 · SPD 1 · blunt | |
| Squire | Unit | 100 | HP 10 · ATK 8 · SPD 1 · sharp | |
| Poacher | Unit | 125 | HP 6 · ATK 4 · SPD 1.5 · range 3, arrow | If it gets a kill, it can attack again |
| Protector | Unit | 50 | HP 5 + 20 shield · ATK 5 · SPD 1 · blunt | Its shield can break |
| Harvest | Planning action | Free | | Draw 2 |
| Bank Heist | Planning action | Free | | Gain 250 coins |
| Halfling (new) | Unit | 20 | HP 3 · ATK 2 · SPD 2 · sharp | Cheap, fast filler |
| Farmer (new) | Unit | 60 | HP 7 · ATK 4 · SPD 1 · reach 2, sharp | Pitchfork hits 2 tiles away |
| Bard (new) | Unit | 40 | HP 6 · ATK 0 · SPD 1 | Allies next to it get +1 ATK |

### Uncommon

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Bank Robbers | Unit, 1×2 | 500 | HP 20 · ATK 8 · SPD 1 | Gain 1000 coins when played. Attacks once (3×3 area), then turns into 2 Peasants |
| Archer | Unit | 175 | HP 7 · ATK 5 · SPD 1 · range 8, arrow | |
| Shield Bearer | Unit | 100 | HP 10 + shield · ATK 5 · SPD 1 · blunt | |
| Quick Draw | Planning action | 60 | | Doesn't use an action, and can be played on your opponent's planning turn too. Draw 3; you may play them right away |
| Pillage | Planning action | Free | | Steal 100 coins from the opponent |
| Hay Baler (new) | Unit | 150 | HP 8 · ATK 4 · SPD 1 · range 4, from above | Lobbed hay bales go over shields |
| Healer (new) | Unit | 200 | HP 6 · ATK 0 · SPD 1 | Each turn, heals the most hurt ally within 3 tiles by 3 |

### Rare

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Knight | Unit | 500 | HP 40 + shield · ATK 7 · SPD 1 · blunt | |
| Social Pressure | Planning action | 150 | | Discard any number of cards; the opponent discards that many at random |
| Arrow Volley | Battle action | 200 | | 10 arrow damage in a 3×3 area |
| Wheelbarrow (new) | Unit | 350 | HP 15 · ATK 8 · SPD 3 · blunt | Charge: double damage if it moved 3 tiles in a straight line this turn |
| Catapult (new) | Unit, 1×2 | 600 | HP 12 · ATK 10 · SPD 0 · range 10, from above | Can't move. Fires every other turn |

### Epic

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Chicken Man | Unit | 350 | HP 5 · ATK 0 · SPD 1 | Spawns 1–3 Chickens per turn |
| Snake Archer | Unit | 325 | HP 5 · ATK 4 · SPD 1 · range 5, arrow | Spawns a Snake where it hits |
| Fireball | Battle action | 300 | | 15 damage from above in a 3×3 area, leaving a 3×3 fire zone for 3 turns (3 damage per turn to anything inside) |
| Chicken Bomb | Battle action | 400 | | 5 damage from above on a 3×3 area plus one tile sticking out from the middle of each side (13 tiles). Each empty tile hit makes a Chicken |
| Harvester (new) | Unit | 700 | HP 30 · ATK 6 · SPD 1 · sharp | Spinning scythes: hits every enemy next to it at once |

### Legendary (max 3 copies)

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Chicken Man Man | Unit, 2×2 | 3000 | HP 100 · ATK 0 · SPD 1 | Summons 1 Chicken Man every other turn |
| Ice Giant | Unit, 2×3 | 4000 | HP 150 · ATK 15 · SPD 1 | Attacks a 2×2 area, every other turn |
| King Chicken | Unit | 500 | HP 20 · ATK 12 · SPD 3 | After each move, 3 random allied Chickens become Chicken Knights |
| Chickenification | Planning action | 1000 | | Turn one enemy unit into a Chicken |
| Pocket Chicken Man | Planning action | 300 | | A Chicken card goes into your hand each turn |
| Super Peasant (new) | Unit | 2500 | HP 5 · ATK 3 · SPD 1 · blunt | Looks like a Peasant. The first time it would die, it becomes Super Peasant instead: HP 60 · ATK 20 · SPD 4, flies over units and attacks from above |

### Tokens (made by other cards, never in a deck)

| Card | Stats | Made by |
|---|---|---|
| Chicken | Free · HP 1 · ATK 3 · SPD 3 · sharp | Chicken Man, Chicken Bomb, Pocket Chicken Man, Chickenification |
| Snake | HP 3 · ATK 2 · SPD 2 · sharp | Snake Archer |
| Chicken Knight | HP 10 + shield · ATK 5 · SPD 2 | King Chicken |
| Peasant | As the card above | Bank Robbers |

## Starter deck (suggestion)

20 commons, no frills: 5 Peasant, 4 Squire, 3 Protector, 2 Poacher, 3 Halfling, 1 Farmer, 2 Harvest.

## Decided while building the game

- **Between rounds:** a fresh start. Everyone shuffles their whole deck and draws a new 5 (owner's choice).
- **Attacking:** you pick each attack's target (owner's choice).
- **Quick Draw** can be played on your opponent's turn too (owner's buff, 2026-12-28), still only during planning.
- **Planning turn limit:** each player gets at most 12 planning turns a round; after your 12th you're done planning (owner's rule, 2026-12-28).
- **Poacher:** a kill lets it attack again, instead of moving again (owner's change, 2026-12-28). Each new kill gives one more attack, so it can keep going while it keeps killing; it still can't move after attacking (default).
- **Defaults Claude picked** (change any of them): Quick Draw doesn't use an action; a 12 × 8 board with a 3-column set-up zone per side; moves go up/down/left/right; shields face the enemy's side; Knight is blunt, Chicken Knight and King Chicken are sharp, the Ice Giant stomps from above. The full list is in `CLAUDE.md`.
