# The Juan50 Juan: move tutors

Move tutors teach moves the game has nowhere else: signature moves of Pokemon that aren't in
the dex (including Let's Go exclusives) and ordinary moves the dex never learns. Picked by the
owner on 2026-12-28 from Claude's suggestions.

**Rules (owner's choices):**

- A tutor charges money for each lesson, and teaches as often as you like. Stronger moves cost more.
- Only the Pokemon listed can learn a tutor move, plus their earlier evolutions (lines are named
  by their last evolution, the same way [TMS.md](TMS.md) does).
- Tutors are added as each split is built. **Split N** is the road to Gym N.

In the game, tutors live in `TUTORS` in `game/js/maps.js`, and every new move needs its numbers
in `NEW_MOVES` in `game/js/rules.js` (moves with an unusual rule also need a few lines in
`game/js/battle.js`). Keep this file in step with them.

## Built

| Split | Where | Move | What it does | Price | Who can learn it |
|---|---|---|---|---|---|
| 2 | Mossfield, gardener | Trailblaze | Grass, 50 power physical, raises the user's Speed | $1000 | Sceptile, Meowscarada, Sinistcha, Whimsicott, Amoonguss, Tinkaton, Ambipom |
| 2 | Mossfield, fisher by the pond | Chilling Water | Water, 50 power special, always lowers the target's Attack | $1000 | Feraligatr, Pelipper, Politoed, Poliwrath, Clawitzer, Gyarados, Basculegion, Bibarel |
| 2 | Cragspire, black belt | Upper Hand | Fighting, 65 power physical, +3 priority. Only works if the target is about to use a priority attack; makes it flinch | $1500 | Hitmontop, Hitmonchan, Hitmonlee, Annihilape, Pawmot, Lycanroc, Hawlucha, Gallade |

## Planned for later splits

Prices are a first guess that grows with prize money; change them freely.

| Split | Move | From | What it does | Price | Who can learn it |
|---|---|---|---|---|---|
| 3 | Lunge | Not in the dex's learnsets | Bug, 80 power physical, always lowers Attack | $2000 | Heracross, Pinsir, Scolipede, Volcarona, Butterfree |
| 3 | Drum Beating | Rillaboom | Grass, 80 power physical, always lowers Speed | $2000 | Sceptile, Meowscarada, Sinistcha, Tinkaton |
| 3 | Jet Punch | Palafin | Water, 60 power physical, +1 priority | $2000 | Feraligatr, Poliwrath, Clawitzer, Hitmonchan |
| 4 | Sizzly Slide | Let's Go Eevee | Fire, 90 power physical, always burns | $3000 | Incineroar, Ceruledge, Galarian Darmanitan, Charizard, Torkoal |
| 4 | Sappy Seed | Let's Go Eevee | Grass, 100 power physical, also plants Leech Seed | $3000 | Sceptile, Meowscarada, Sinistcha, Amoonguss |
| 4 | Psychic Fangs | Not in the dex's learnsets | Psychic, 85 power physical, breaks Reflect and Light Screen | $3000 | Farigiraf, Lycanroc, Gyarados, Garchomp, Incineroar |
| 4 | Esper Wing | Hisuian Braviary | Psychic, 80 power special, high crit chance, always raises Speed | $3000 | Espathra, Farigiraf, Hatterene, Indeedee |
| 5 | Splishy Splash | Let's Go Pikachu | Water, 90 power special, hits both foes, 30% paralysis | $4000 | Politoed, Pelipper, Clawitzer, Gyarados |
| 5 | Torch Song | Skeledirge | Fire, 80 power special, always raises Sp. Atk | $4000 | Armarouge, Volcarona, Torkoal, Charizard, Incineroar |
| 5 | Kowtow Cleave | Kingambit | Dark, 85 power physical, never misses | $4000 | Weavile, Absol, Zoroark, Gallade, Ceruledge, Incineroar |
| 5 | Tidy Up | Maushold | Raises Attack and Speed, clears hazards and Substitutes | $4000 | Ambipom, Kangaskhan, Bibarel, Indeedee, Porygon |
| 5 | Ice Spinner | Not in the dex's learnsets | Ice, 80 power physical, removes any terrain | $4000 | Weavile, Baxcalibur, Mamoswine, Glalie, Hitmontop |
| 6 | Freezy Frost | Let's Go Eevee | Ice, 100 power special, clears every stat change on the field | $5000 | Froslass, Glalie, Baxcalibur, Mamoswine, Weavile |
| 6 | Dragon Darts | Dragapult | Dragon, 50 power hit twice; in doubles it hits each foe once | $5000 | Garchomp, Dragonite, Archaludon, Baxcalibur |
| 7 | Sparkly Swirl | Let's Go Eevee | Fairy, 120 power special, cures your whole team's status | $6000 | Whimsicott, Hatterene, Gardevoir, Tinkaton |
| 7 | Victory Dance | Quaquaval | Raises Attack, Defense and Speed by one each | $6000 | Flamigo, Hawlucha, Annihilape, Hitmonlee, Meowscarada |
| 7 | Bolt Beak | Dracozolt | Electric, 85 power physical, double power if the user moves first | $6000 | Kilowattrel, Pawmot, Raichu |
| 7 | Fishious Rend | Dracovish | Water, 85 power physical, double power if the user moves first | $6000 | Feraligatr, Basculegion, Gyarados |

## Suggested but not picked

Zippy Zap, Buzzy Buzz, Floaty Fall, Glitzy Glow, Baddy Bad, Snipe Shot, Pyro Ball, Aqua Step,
Scale Shot, and the four storm moves (Wildbolt, Bleakwind, Sandsear and Springtide Storm; the
owner had no preference, so they're left out for now).
