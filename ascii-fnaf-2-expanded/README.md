# ASCII FNAF 2: Expanded

A fan game in the style of Five Nights at Freddy's, drawn in ASCII art and played in the browser. It's the second game's pizzeria with **eighteen** characters: no doors this time, just a flashlight with a battery that runs down, a Freddy mask, a Bonnie mask, a vent cover, twelve cameras with an audio lure, and a music box. There are **six nights**, with new characters joining each night, then a **custom night** where every character gets its own level from 0 to 20. The rules for each character are in the game's **How to play**.

It's the second of the expanded FNAF series (after [ASCII FNAF 1: Expanded](../ascii-fnaf-1-expanded/)), with its own saves.

> **A fan game.** ASCII FNAF 2: Expanded is not affiliated with Scott Cawthon or Five Nights at Freddy's. The characters belong to their creator. The game is free and must stay free: no price, no ads, no donations. All the drawings and sounds were made from scratch for this game.

## Playing it

- **On your computer:** double-click `index.html`. No installing, no internet needed (except for the fonts).
- **Online:** https://imginova.github.io/bbcn/ascii-fnaf-2-expanded/ (once it's merged into `main`)

## How the code is organized

The game is split into files by job, the same way as FNAF 1: Expanded (whose code it started from). Every file starts with a comment that explains what it's for, and the code is commented for learning.

| File | Its job |
|---|---|
| `index.html` | The page's structure: screens, buttons and empty boxes the game draws into. Also the How to play text |
| `style.css` | How everything looks: the colors, one color per character, the masks, fonts, layout |
| `js/helpers.js` | Tiny tools: `$`, `store` (saving in the browser), `pick`, `rand`, `byLevel` |
| `js/config.js` | **The numbers to tweak**: the battery, timings and how hard each level is |
| `js/data.js` | The cameras and how the rooms join up, the 18 characters, the six nights, Shadow BB's out-of-place things and the challenges |
| `js/sound.js` | Every sound effect, generated in code (there are no sound files) |
| `js/art.js` | The ASCII pictures: the rooms, the vent maps, the office with its hallway and vents, and every character's drawings |
| `js/game.js` | The rules: what each character does, the masks, lights, vent cover, audio lure, winning and losing |
| `js/render.js` | Draws the night onto the screen (never changes the rules) |
| `js/screens.js` | Switching screens, the list of nights, the custom night grid, the pause panel, the win and game over screens |
| `js/input.js` | Mouse and keyboard controls |
| `js/main.js` | The game loop and start-up |

The scripts are loaded in that order at the bottom of `index.html`, and **the order matters**: each file can use what the files above it made.

## Changing things

- **Make something easier or harder:** change its numbers in `js/config.js`. Many are written as `byLevel(level, at1, at20)`: the value at level 1 and the value at level 20.
- **Change who is on a night, or how hard:** edit `NIGHTS` in `js/data.js`. Each night is a list of levels by character, like `lv({ tfr: 5, tbn: 5, pup: 3 })`.
- **Add a challenge:** add a line to `PRESETS` in `js/data.js`, and a line of flavour text to `FLAVOR`.
- **Made a challenge harder?** Raise its `v` in `PRESETS` (for example `v: 1` to `v: 2`), so its ✓ has to be earned again. Only do this for the challenges your change actually affects.
