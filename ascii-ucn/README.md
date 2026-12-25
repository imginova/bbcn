# ASCII Custom Night: Expanded

A free FNAF fan game: an expanded Ultimate Custom Night, drawn in ASCII art, that runs in a web browser. Not affiliated with Scott Cawthon or Five Nights at Freddy's.

## How to play it

Double-click `index.html`. It opens in your browser, and that's it: there's nothing to install.

Pick each character's level on the custom night screen (or a challenge), then press **Start night** and survive from 12 AM to 6 AM. **How to play** in the game explains every control and every character.

## How the files are split

Each file has one job, so you always know where to look:

| File | Its job |
|---|---|
| `index.html` | What's on the screen: screens, buttons, empty boxes the game draws into |
| `style.css` | How it looks: colors, fonts, sizes |
| `js/helpers.js` | Tiny tools every other file uses (`$`, `store`, `pick`, `rand`, `byLevel`) |
| `js/config.js` | The numbers: night length, power, heat, the shop. **Most balance changes happen here** |
| `js/data.js` | The places: the 12 cameras, the vents and ducts, the office systems |
| `js/sound.js` | Every sound, made in code (no sound files) |
| `js/art.js` | The shared ASCII pictures (rooms, office, doors, vent maps) and the drawing tools |
| `js/game.js` | The rules everyone shares: power, heat, doors, monitor, mask, flashlight, vents, shop, winning and losing. Its top comment lists everything a character can have |
| `js/chars-fnaf1.js` | The FNAF 1 characters: their rules, drawings and sounds |
| `js/chars-fnaf2.js` | FNAF 2's |
| `js/chars-fnaf3-4.js` | FNAF 3's and FNAF 4's |
| `js/chars-sl.js` | Sister Location's |
| `js/chars-ps.js` | Pizzeria Simulator's |
| `js/chars-later.js` | Special Delivery's, Security Breach's and Secret of the Mimic's (the Mimic is last) |
| `js/challenges.js` | The challenges and their flavour text |
| `js/minigames.js` | The GAMES tab: four little games on the monitor (Lock Pick, Flappy, Motorist, Knife throw); every point earns a Fazcoin |
| `js/run.js` | Draft night, the roguelite mode: each character's rarity, the run (cards, lineup, lives, goal) and the shop between nights |
| `js/render.js` | Draws the night onto the screen |
| `js/screens.js` | The title, the custom night grid, pause, game over, How to play |
| `js/input.js` | Mouse and keyboard |
| `js/main.js` | The game loop, and starting everything up |
| `tools/build.js` | Makes the public website copy in `dist/` (not needed to play) |

## Adding a character

1. Pick the `chars-...js` file for the game it's from, and copy a character that works a bit like it.
2. Give it a new `id` (2 or 3 letters, not used by anyone else), a `name`, its `game`, a `color`, a 3-line `icon`, `where` and `desc` (the text on the custom night screen), a `scare` drawing and a `line` for the game over screen.
3. Write its rules in `init` (set up its state) and `update` (what it does every moment), and draw it with `office`, `door` or `cam`. The top comment of `js/game.js` lists every part a character can have.
4. It shows up on the custom night grid by itself, in the order its file adds it.
