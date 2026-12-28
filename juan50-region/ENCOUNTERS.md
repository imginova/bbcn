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

Trainers get smarter slowly as you collect badges. The full AI only starts around the halfway
point. A trainer can also be set by hand (`ai` in `game/js/maps.js`); otherwise the badge count
decides (`AI_BY_BADGES` in `game/js/rules.js`).

| AI | How it picks moves |
|---|---|
| Random | Any move that does something (it skips moves that would fail, like a Ground move on a flying Pokemon) |
| Sloppy | Thinks like the full AI, but adds a random 0-7 to every move's score and only notices its strongest move half the time. Sends replacements in team order |
| Average | Thinks like the full AI with a random 0-3 added to every score, so it makes small, rarer mistakes. Always notices its strongest move and picks the best replacement |
| Smart | The full Run & Bun-style AI: scores every move against every target, goes for knockouts, picks the best replacement |

| Part of the game | AI |
|---|---|
| Route 1, Route 2 and Avery's first two battles | Random |
| Breezeport, Gym 1 (Aron too) and the way to Gym 2 (0-1 badges) | Sloppy |
| Gyms 3 and 4 (2-3 badges) | Average |
| Gym 5 onward and the League (4+ badges) | Smart |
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
| Route 1 | Lass Mia | Random | Caterpie Lv 4, Pawmi Lv 4 | $64 |
| Route 1 | Youngster Tim | Random | Bidoof Lv 3, Rookidee Lv 3 | $48 |
| Route 1 | Youngster Joey | Random | Rookidee Lv 5, Bidoof Lv 6 | $96 |
| Route 1 | Picnicker Rosa | Random | Pawmi Lv 5, Nidoran F Lv 5 | $80 |
| Pebblebrook, north exit | Rival Avery (2nd) | Random | Avery's starter Lv 8, Wattrel Lv 7 | $320 |
| Route 2 | Hiker Dan | Random | Nacli Lv 10, Alolan Geodude Lv 10 | $320 |
| Route 2 | Fisher Ned | Random | Wingull Lv 11, Magikarp Lv 11 | $264 |
| Route 2 | Bug Catcher Leo | Random | Venipede Lv 8, Caterpie Lv 8 | $128 |
| Route 2 | Twins Amy & May | Random | Pichu Lv 10, Pichu Lv 10 | $160 |
| Route 2 | Bird Keeper Sky | Random | Rookidee Lv 9, Wattrel Lv 9 | $216 |
| Route 2 | Camper Rex | Random | Nidoran M Lv 11, Aipom Lv 12 | $288 |
| Breezeport City | Schoolkid Pip | Sloppy | Pawmi Lv 13, Pichu Lv 13, Bidoof Lv 13 | $312 |
| Breezeport City | Sailor Bo | Sloppy | Wingull Lv 13, Nacli Lv 13 | $416 |
| Breezeport Gym | Bird Keeper Ria | Sloppy | Rookidee Lv 14, Wattrel Lv 14 | $336 |
| Breezeport Gym | Bird Keeper Kai | Sloppy | Wingull Lv 15, Rookidee Lv 15 | $360 |
| Breezeport Gym | Bird Keeper Lin | Sloppy | Wattrel Lv 16, Rookidee Lv 16 | $384 |
| Breezeport Gym | **Leader Aron** | Sloppy | The owner's team from the teambuilder: Wattrel Lv 18, Corvisquire Lv 20 | $2000, Gust Badge, TM Aerial Ace |

**Level curve:** beating every trainer (plus a few wild battles) brings a starter to about Lv 18
and the rest of a three-Pokemon team to about Lv 14-15 before Aron, with the Exp. Share on.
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
