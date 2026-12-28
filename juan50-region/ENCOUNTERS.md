# The Juan50 Juan: encounters

Every wild Pokemon and every trainer battle in the game so far (Stage 1: Dawnvale Town to Aron's
gym). The numbers come straight from `game/js/maps.js`; when that file changes, update this one.

- **Wild battles** are singles. Each step in tall grass (`;`) has a 10% chance to start one.
  A wild Pokemon's level is picked at random from its area's range.
- **Trainer battles** are doubles (except the first rival battle, where you only have your starter).
  Trainers spot you from up to 4 tiles away in the direction they face.
- **Level cap:** 20 until you beat Aron. Your Pokemon stop gaining EXP at the cap.
- **Exp. Share:** on from the start. Pokemon that didn't battle still get half EXP. Switch it off in
  the menu (Esc, M or the MENU button).

## How smart trainers are

| AI | Who | How it picks moves |
|---|---|---|
| Random | Route 1 trainers, Avery's first battle | Any move that does something (it skips moves that would fail, like a Ground move on a flying Pokemon) |
| Sloppy | Route 2 trainers | Thinks like the full AI, but adds a random 0-7 to every move's score and only notices its strongest move half the time. Sends replacements in team order |
| Average | Gym trainers, Avery's second battle | The middle level: thinks like the full AI with a random 0-3 added to every score, so it makes small, rarer mistakes. Always notices its strongest move and picks the best replacement |
| Smart | Gym leaders and everyone from Gym 2 on | The full Run & Bun-style AI: scores every move against every target, goes for knockouts, picks the best replacement |

## Wild Pokemon

### Route 1 (levels 2-4)

| Pokemon | Chance |
|---|---|
| Bidoof | 30% |
| Rookidee | 25% |
| Caterpie | 20% |
| Pawmi | 15% |
| Nidoran F | 5% |
| Nidoran M | 5% |

### Route 2 (levels 5-8)

| Pokemon | Chance |
|---|---|
| Wattrel | 20% |
| Venipede | 18% |
| Foongus | 14% |
| Aipom | 14% |
| Greavard | 10% |
| Pichu | 10% |
| Nidoran F | 7% |
| Nidoran M | 7% |

## Trainers, in the order you meet them

| Where | Trainer | AI | Team | Prize |
|---|---|---|---|---|
| Professor's lab | Rival Avery (1st) | Random | Avery's starter Lv 4 (singles) | $160 |
| Route 1 | Youngster Tim | Random | Bidoof Lv 3, Rookidee Lv 3 | $48 |
| Route 1 | Lass Mia | Random | Caterpie Lv 4, Pawmi Lv 4 | $64 |
| Pebblebrook, north exit | Rival Avery (2nd) | Average | Avery's starter Lv 8, Wattrel Lv 7 | $320 |
| Route 2 | Bug Catcher Leo | Sloppy | Venipede Lv 7, Caterpie Lv 7 | $112 |
| Route 2 | Bird Keeper Sky | Sloppy | Rookidee Lv 8, Wattrel Lv 8 | $192 |
| Route 2 | Hiker Dan | Sloppy | Nacli Lv 9, Alolan Geodude Lv 9 | $288 |
| Breezeport Gym | Bird Keeper Ria | Average | Rookidee Lv 12, Wattrel Lv 12 | $288 |
| Breezeport Gym | Bird Keeper Kai | Average | Wingull Lv 13, Rookidee Lv 13 | $312 |
| Breezeport Gym | **Leader Aron** | Smart | The owner's team from the teambuilder: Wattrel Lv 18, Corvisquire Lv 20 | $2000, Gust Badge, TM Aerial Ace |

**Avery's starter** is the one strong against yours: you pick Charmander → Avery has Totodile;
Totodile → Treecko; Treecko → Charmander.

Prize money is the trainer's base pay times the level of their highest-level Pokemon.

## Gifts and items on the ground

| Where | Item |
|---|---|
| Your house | 1 Potion (in your bag at the start) |
| Professor's lab, after the first rival battle | 5 Poke Balls, 2 Potions |
| Route 1 | Potion, 2 Poke Balls |
| Route 2 | 3 Poke Balls, Super Potion, Paralyze Heal |
| Breezeport, old man's house | 2 Super Potions |

## Shops

| Shop | Sells |
|---|---|
| Pebblebrook stall | Poke Ball, Potion, Antidote, Paralyze Heal |
| Breezeport Poke Mart | Poke Ball, Great Ball, Potion, Super Potion, Antidote, Paralyze Heal, Burn Heal, Awakening, Ice Heal, Full Heal |

Free healing: your mom at home, the kind lady in Pebblebrook, and the Breezeport Pokemon Center.
