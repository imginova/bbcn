# The Juan50 Juan

A doubles-based Pokemon fan region, and an ASCII game you can play in the browser.

## What's in this folder

- [DEX.md](DEX.md): the 151 Pokemon, with this region's stat, type, ability and evolution changes,
  the Megas, and battle rules (like Protean working the Gen 7 way).
- [MOVES.md](MOVES.md): every line's level-up moves, picked by the owner.
- [TMS.md](TMS.md): the 100 TMs and who learns each one.
- [GYMS.md](GYMS.md): the gym leaders, Elite Four, Champion and the rival's final team, made by the owner.
- [ENCOUNTERS.md](ENCOUNTERS.md): every wild Pokemon, trainer, item and shop in the game so far.
- [TUTORS.md](TUTORS.md): move tutors, the ones in the game and the plan for later splits.
- [GAME-PLAN.md](GAME-PLAN.md): how the game is being built, stage by stage.
- [game/](game/index.html): the playable game. Double-click `game/index.html` to play it, or play it
  online at https://imginova.github.io/bbcn/juan50/ once it's deployed.

## How the game's code is split

The scripts in `game/js/` load in the order listed in `game/index.html`, and each one uses names
made by the ones before it:

- `helpers.js`: small tools (finding elements, saving in the browser).
- `dex.js`, `learn.js`, `data.js`, `battledata.js`, `abilities.js`: the Pokemon, moves, learnsets, TMs,
  battle numbers and ability descriptions (the last two are generated from PokeAPI data).
- `rules.js`: the type chart, evolutions, level caps and items.
- `pokemon.js`: one Pokemon: stats, EXP, learning moves, evolving.
- `battle.js`: the battle engine (doubles for trainers, singles for wild Pokemon).
- `ai.js`: how trainers pick moves, in the style of Pokemon Run & Bun.
- `maps.js`: the ASCII maps, trainers and wild Pokemon.
- `world.js`: walking around, talking, story scripts, saving.
- `ui.js` and `battleui.js`: everything on screen, including the summary screen.
- `main.js`: starts the game and reads the keys and buttons.
