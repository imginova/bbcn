# The Juan50 Juan: game plan

**Stage 1 is built** (2026-12-27): `juan50-region/game/`, private link
https://claude.ai/artifact/3GdDMQDY3mXdXWwFJ8EUwn. Trainer AI is modeled on Pokemon Run & Bun
(every move scored against every target, highest score wins). Trainers get smarter slowly as you collect badges
(AI_BY_BADGES in rules.js): random on Routes 1-2, sloppy up to Gym 2, average for Gyms 3-4, and the full AI only from
Gym 5 (the halfway point) on. Stage 1 has 18 trainer battles (Aron included) so the level curve reaches him; the full list is in
[ENCOUNTERS.md](ENCOUNTERS.md). The Exp. Share is on from the start and can be switched off in the menu.

**Split 2 is built** (2026-12-28): after Aron's badge the Breezeport workers leave, opening
Route 3 → Mossfield Town (Avery's third battle, halfway) → Granite Tunnel (a cave, with the
weather villains' first appearance: "Raincoat Grunts" until the team gets a name) → Cragspire
City and Brandon's Rock gym (cap 26). Strong TMs and held items start here (Brick Break,
Bulldoze, Icy Wind, Rain Dance, Rock Slide; Sitrus Berry, a starter type booster, Leftovers,
Focus Sash, Damp Rock, Rocky Helmet). Cragspire's road north is closed by a rockslide until split 3.

A playable ASCII Pokemon game in the browser, built in stages. Decisions so far:
large region, top-down ASCII map, a weather-controlling villain team, trainer battles
in doubles and wild battles in singles, on the public website as well as a private link.

## Stage 1: the opening (first playable version)

- **Start town:** your room, mom, the professor, and the starter pick (Charmander,
  Totodile or Treecko).
- **First rival battle with Avery:** one Pokemon each (you only have your starter), so this
  one is singles. Doubles start once you have two Pokemon.
- **Route 1 and Route 2:** tall grass with early wild Pokemon, a few trainers who spot you
  and walk over, items on the ground.
- **Second rival battle with Avery halfway to Gym 1** (owner's request), between Route 1
  and Route 2: Avery's starter plus Wattrel, the first of the "basic" Pokemon from the final team.
- **Level caps** for every part of the game (owner's request): your Pokemon stop gaining EXP
  at the cap, which is the highest level in the next major battle. The cap goes up as you win.
  Caps from the teams so far: 20 before Gym 1, 26, 30, 38, 40, 53, 58, 65 before Gym 8 and
  Avery's final battle, then 73 for the Elite Four and Champion.
- **Gym 1 town:** Pokemon Center (heal), Poke Mart (Poke Balls, Potions), and Aron's gym.
- **Battles:** real doubles and singles. Official damage formula with your region's stats,
  types, STAB, crits, accuracy, priority, Speed order, status conditions, stat stages,
  spread moves, Protect, Fake Out, Tailwind, Follow Me, weather and terrain, held items,
  Mega Evolution, catching, EXP, leveling up, learning moves, evolving.
- **Protean works like Gen 7** (from DEX.md's Battle rules).
- **Saving** in the browser.

## Later stages

2. The rest of the map up to Gym 4, with the villain team's first appearances.
3. Up to Gym 8 and the villain story's end.
4. Victory Road, Avery's final battle, the Elite Four and the Champion.
5. Post-game, if wanted.

Each stage gets the routes, trainers, wild Pokemon and TM locations for its part of the map,
and the earlier rival battles, worked backwards from Avery's final team.

## How it's built

- Its own folder: `juan50-region/game/`, split into files by job (map, battle, data, screens),
  with the same beginner-friendly comments as the other bbcn games, and it works when
  `index.html` is double-clicked.
- Pokemon, moves, learnsets and TMs come from the same data as the teambuilder.
  Moves need more detail for battles (stat changes, status chances, healing and so on),
  so that gets downloaded once from PokeAPI.
- Lands on the public site through a pull request, like ASCII Custom Night.

## Still to decide

- The region's name (and town names; Claude can suggest some).
- The villain team's name and look.

## Lines not in any major battle (good for the villains, routes and trainers)

Amoonguss, Torkoal, Indeedee (F), Pelipper, Nidoqueen, Nidoking, Hawlucha, Pawmot,
Tyranitar, Scolipede, Mamoswine, Houndstone, Armarouge/Ceruledge, Baxcalibur.
