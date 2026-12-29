# The good, the bad, and the old: the second set

The owner's second set for TABS Card Battle, added on 2026-12-29. It's "more of the same": no new gimmicks for the game as a whole, though some cards do new things. The numbers are the owner's. Where the owner's list didn't say something, Claude filled the gap with a simple default (marked **default**); change any of them.

Packs: on the Packs screen you pick which set's pack to open (owner's choice). Decks can mix cards from both sets. The rules are in [`GONE_FOUL.md`](GONE_FOUL.md).

## Cards

### Common

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Raptor | Unit, 2×1 | **125** (200) | HP **6** (3) · ATK 5 · SPD 3 · sharp (default) | |
| Spear Thrower | Unit | 150 | HP 3 · ATK 10 · SPD 1 (default) · range 4, arrow (default: spears count as arrows) | |
| Holy Light | Battle action | **100** (200) | | Heal every ally in a 3×3 area by **8** (5) (aimed like Fireball) |
| Skeleton Warrior | Unit | 80 | HP 3 + 10 shield · ATK 4 · SPD 1 · sharp (default) | Its shield can break, like the Protector's (default) |
| Shadow Walker | Unit | 175 | HP 3 · ATK 5 · SPD 1 · sharp (default) | When the battle starts, it teleports next to a random enemy and hits it for 7. Shields don't stop that hit (default) |

### Uncommon

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Flag Bearer | Unit | **175** (350) | HP **8** (5) · ATK 4 · SPD 2 · blunt (default) | Allies within 2 tiles get +1 attack and move 1 tile further. Several Flag Bearers add up, like Bards (default) |
| Boxer | Unit | **150** (375) | HP **10** (5) · ATK **6** (5) · SPD 1 · blunt | No ability (owner's choice) |
| Wall | Planning action | **50** (100) | | Build a 1×3 wall anywhere between the two zones; it never breaks (owner's choices). It blocks walking, arrows and bullets, but not attacks from above or flying units (default). Walls are cleared each round, like units (default) |

### Rare

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Head Count | Planning action | Free (default: no cost was given) | | Gain 10 coins for every unit on the board, both sides' (default) |
| Valkyrie | Unit | **250** (500) | HP **18** (6) · ATK **8** (6) · SPD 3 · sharp (default) | Flies over units and walls (default, like the TABS Valkyrie) |
| Musketeer | Unit | 300 | HP 4 · ATK 30 · SPD 1 · range 8, bullet | Bullets go straight through shields (owner's choice). Fires every third turn |

### Epic

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Time Dilation | Battle action | **100** (250) | | Your opponent throws away 2 of their battle action cards, at random (default reading of "discard 2 random cards on the battle field"). Not aimed: press Play |
| Hands of Fate | Battle action | **200** (1000) | | For the rest of the battle, all your units have a shield that never breaks, even ones that appear later (default). Not aimed |
| Cursed Sword | Battle action | **100** (500) | | For their next **3** (2) turns, every enemy does half damage (rounded down) (default reading of "half as strong"). Not aimed |

### Legendary (max 3 copies)

| Card | Type | Cost | Stats | Ability |
|---|---|---|---|---|
| Dark Peasant | Unit | 1500 | HP 15 + shield · ATK 10 · SPD 1 · range 2, blunt (default) | Attacks from outside the 3×3 around it (arrows, bullets, battle cards, fire) do no damage to its side's units inside it; up-close attacks still work (default reading of "everything and projectiles going through stop"). Chicken Bombs make no Chickens there. The 3×3 is outlined on the board |
| Chrono Mancer | Unit | 1750 | HP 8 · ATK 11 · SPD 2 · range 1, blunt (default) | A unit it hits can't move on its next turn; it can still attack (owner: "stops units from moving for a turn") |
| Void Monarch | Unit | **600** (1250) | HP **40** (10) · ATK **14** (10) · SPD 3 · sharp (default) | Teleports: moves through units and walls (default: it jumps like a flying unit) |
| Super Boxer | Unit | **450** (750) | HP **35** (15) · ATK **12** (7) · SPD 2 · blunt | No ability (owner's choice) |
| Transmutation | Planning action (default) | 500 | | Turns every Peasant you have on the board into a random Rare-or-better 1-tile unit, from either set (default: big units wouldn't fit a Peasant's tile) |

## How strong the cards measure, and the buffs (2026-12-29)

The game's bot played matches with random 25-card decks drawn from both sets. For each card: how often a player won the rounds where only they played it, compared with the average card (about 53.6%). Bots aren't people: cards that need good timing (Hands of Fate, Cursed Sword, Time Dilation, Wall) may be better in your hands than here.

With the owner's original numbers (1,878 matches), most of the set was weaker than Gone Foul: Hands of Fate −36, Cursed Sword −29, Super Boxer −28, Valkyrie −24, Boxer −17, Void Monarch −14, Flag Bearer and Time Dilation −12, Wall −11, Holy Light −10, Raptor −7. Claude suggested buffs for those 11, tested them over 3 rounds (about 1,800 matches each), and the owner said "apply all". The bold numbers in the tables above are the buffs; the owner's originals are in brackets.

| Card | Before | After the buffs |
|---|---|---|
| Hands of Fate | −36 | −7 |
| Cursed Sword | −29 | −4 |
| Super Boxer | −28 | −9 |
| Valkyrie | −24 | −8 |
| Boxer | −17 | −5 |
| Void Monarch | −14 | −13 (the bot teleports it into the middle of the enemy army; a person may do better) |
| Flag Bearer | −12 | −6 |
| Time Dilation | −12 | −5 |
| Wall | −11 | −9 (rarely played, so a rough number) |
| Holy Light | −10 | −8 |
| Raptor | −7 | −5 |

Unchanged and already fine: Head Count +2, Spear Thrower 0, Musketeer 0, Dark Peasant −1, Chrono Mancer −1, Transmutation −2, Shadow Walker −4, Skeleton Warrior −4. The set as a whole stays a little below Gone Foul, and Bank Robbers is still the strongest card (+30; money cards are strong on purpose).
